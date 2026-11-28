const path = require('path');
const defaultDb = require('../config/db');
const defaultAiService = require('../services/aiService');
const { resolveLanguage, getLocalizedDiseaseBundle } = require('../services/translationHelper');

function getDb(req) {
  return req.app.locals.db || defaultDb;
}

function getAiService(req) {
  return req.app.locals.aiService || defaultAiService;
}

async function findMatchingDisease(db, aiResult, lang) {
  const rawLabel = aiResult.predicted_class || '';
  const diseaseName = aiResult.disease_name || '';
  if (!rawLabel && !diseaseName) return null;

  const rows = await db.query(
    `SELECT d.id,
            d.crop_id,
            COALESCE(tc.translated_name, c.crop_name) AS crop_name,
            COALESCE(td.translated_name, d.disease_name) AS disease_name,
            d.disease_name AS english_disease_name,
            d.model_label,
            d.is_healthy,
            COALESCE(td.translated_description, d.description) AS description,
            COALESCE(td.translated_causes, d.causes) AS causes,
            COALESCE(td.translated_prevention, d.prevention) AS prevention
     FROM diseases d
     INNER JOIN crops c ON c.id = d.crop_id
     LEFT JOIN translations td
       ON td.entity_type = 'disease' AND td.entity_id = d.id AND td.language_code = ?
     LEFT JOIN translations tc
       ON tc.entity_type = 'crop' AND tc.entity_id = c.id AND tc.language_code = ?
     WHERE d.model_label = ? OR LOWER(d.disease_name) = LOWER(?)
     LIMIT 1`,
    [lang, lang, rawLabel, diseaseName]
  );

  if (rows.length === 0) return null;
  return getLocalizedDiseaseBundle(db, rows[0], lang);
}

async function analyzeImage(req, res, next) {
  try {
    const db = getDb(req);
    const aiService = getAiService(req);
    const lang = resolveLanguage(req);

    const relativeImagePath = `/uploads/${path.basename(req.file.path)}`;

    const aiResult = await aiService.predictPlantDisease(
      req.file.path,
      req.file.originalname,
      req.file.mimetype
    );

    if (aiResult.status === 'MODEL_NOT_CONFIGURED') {
      await db.query(
        `INSERT INTO analysis_history
         (user_id, crop_id, disease_id, image_path, confidence_score, prediction_status, raw_predicted_label)
         VALUES (?, NULL, NULL, ?, NULL, 'MODEL_NOT_CONFIGURED', NULL)`,
        [req.user.id, relativeImagePath]
      );

      return res.status(503).json({
        success: false,
        status: 'MODEL_NOT_CONFIGURED',
        error: aiResult.message,
        setup_instructions: aiResult.setup_instructions,
        image_path: relativeImagePath,
        image_quality: aiResult.image_quality || null,
      });
    }

    const matchedDisease =
      aiResult.status === 'PREDICTED' || aiResult.status === 'UNCERTAIN'
        ? await findMatchingDisease(db, aiResult, lang)
        : null;

    const cropId = matchedDisease ? matchedDisease.crop_id : null;
    const diseaseId = matchedDisease && aiResult.status === 'PREDICTED' ? matchedDisease.id : null;
    const confidence =
      typeof aiResult.confidence_score === 'number' ? aiResult.confidence_score : null;

    const insertRes = await db.query(
      `INSERT INTO analysis_history
       (user_id, crop_id, disease_id, image_path, confidence_score, prediction_status, raw_predicted_label)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        req.user.id,
        cropId,
        diseaseId,
        relativeImagePath,
        confidence,
        aiResult.status,
        aiResult.predicted_class || null,
      ]
    );

    return res.status(200).json({
      success: true,
      analysis_id: insertRes.insertId,
      language: lang,
      status: aiResult.status,
      confidence_score: confidence,
      predicted_class: aiResult.predicted_class || null,
      crop_name: matchedDisease?.crop_name || aiResult.crop_name || null,
      disease_name: matchedDisease?.disease_name || aiResult.disease_name || null,
      top_predictions: aiResult.top_predictions || [],
      image_path: relativeImagePath,
      image_quality: aiResult.image_quality || null,
      message: aiResult.message,
      disclaimer:
        aiResult.disclaimer ||
        'Preliminary AI screening only. Please confirm with an agricultural expert before applying treatments.',
      disease: matchedDisease,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  analyzeImage,
};
