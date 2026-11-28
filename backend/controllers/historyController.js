const defaultDb = require('../config/db');
const { resolveLanguage, getLocalizedDiseaseBundle } = require('../services/translationHelper');

function getDb(req) {
  return req.app.locals.db || defaultDb;
}

async function getUserHistory(req, res, next) {
  try {
    const db = getDb(req);
    const lang = resolveLanguage(req);

    const records = await db.query(
      `SELECT ah.id,
              ah.crop_id,
              ah.disease_id,
              ah.image_path,
              ah.confidence_score,
              ah.prediction_status,
              ah.raw_predicted_label,
              ah.created_at,
              COALESCE(tc.translated_name, c.crop_name) AS crop_name,
              COALESCE(td.translated_name, d.disease_name) AS disease_name,
              d.is_healthy
       FROM analysis_history ah
       LEFT JOIN crops c ON c.id = ah.crop_id
       LEFT JOIN diseases d ON d.id = ah.disease_id
       LEFT JOIN translations tc
         ON tc.entity_type = 'crop' AND tc.entity_id = c.id AND tc.language_code = ?
       LEFT JOIN translations td
         ON td.entity_type = 'disease' AND td.entity_id = d.id AND td.language_code = ?
       WHERE ah.user_id = ?
       ORDER BY ah.created_at DESC, ah.id DESC`,
      [lang, lang, req.user.id]
    );

    return res.status(200).json({
      success: true,
      language: lang,
      history: records,
    });
  } catch (err) {
    return next(err);
  }
}

async function getHistoryById(req, res, next) {
  try {
    const db = getDb(req);
    const lang = resolveLanguage(req);
    const historyId = Number(req.params.id);

    if (!Number.isInteger(historyId) || historyId <= 0) {
      return res.status(400).json({ success: false, error: 'Invalid history record ID.' });
    }

    const rows = await db.query(
      `SELECT ah.id,
              ah.user_id,
              ah.crop_id,
              ah.disease_id,
              ah.image_path,
              ah.confidence_score,
              ah.prediction_status,
              ah.raw_predicted_label,
              ah.created_at,
              COALESCE(tc.translated_name, c.crop_name) AS crop_name
       FROM analysis_history ah
       LEFT JOIN crops c ON c.id = ah.crop_id
       LEFT JOIN translations tc
         ON tc.entity_type = 'crop' AND tc.entity_id = c.id AND tc.language_code = ?
       WHERE ah.id = ? AND ah.user_id = ?
       LIMIT 1`,
      [lang, historyId, req.user.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Analysis record not found or access denied.',
      });
    }

    const record = rows[0];
    let disease = null;
    if (record.disease_id) {
      const diseaseRows = await db.query(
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
         WHERE d.id = ?
         LIMIT 1`,
        [lang, lang, record.disease_id]
      );
      if (diseaseRows.length > 0) {
        disease = await getLocalizedDiseaseBundle(db, diseaseRows[0], lang);
      }
    }

    return res.status(200).json({
      success: true,
      language: lang,
      record: {
        ...record,
        disease,
      },
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getUserHistory,
  getHistoryById,
};
