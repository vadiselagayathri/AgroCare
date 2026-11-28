const defaultDb = require('../config/db');
const { resolveLanguage, getLocalizedDiseaseBundle } = require('../services/translationHelper');
const { createValidationError } = require('../middleware/validate');

function getDb(req) {
  return req.app.locals.db || defaultDb;
}

async function listSymptoms(req, res, next) {
  try {
    const db = getDb(req);
    const lang = resolveLanguage(req);
    const cropId = req.query.cropId ? Number(req.query.cropId) : null;

    let symptoms;
    if (cropId && Number.isInteger(cropId) && cropId > 0) {
      symptoms = await db.query(
        `SELECT DISTINCT s.id,
                COALESCE(ts.translated_name, s.symptom_name) AS symptom_name,
                s.symptom_name AS english_name
         FROM symptoms s
         INNER JOIN disease_symptoms ds ON ds.symptom_id = s.id
         INNER JOIN diseases d ON d.id = ds.disease_id
         LEFT JOIN translations ts
           ON ts.entity_type = 'symptom' AND ts.entity_id = s.id AND ts.language_code = ?
         WHERE d.crop_id = ?
         ORDER BY s.id ASC`,
        [lang, cropId]
      );
    } else {
      symptoms = await db.query(
        `SELECT s.id,
                COALESCE(ts.translated_name, s.symptom_name) AS symptom_name,
                s.symptom_name AS english_name
         FROM symptoms s
         LEFT JOIN translations ts
           ON ts.entity_type = 'symptom' AND ts.entity_id = s.id AND ts.language_code = ?
         ORDER BY s.id ASC`,
        [lang]
      );
    }

    return res.status(200).json({
      success: true,
      language: lang,
      symptoms,
    });
  } catch (err) {
    return next(err);
  }
}

async function checkSymptoms(req, res, next) {
  try {
    const db = getDb(req);
    const lang = resolveLanguage(req);
    const cropId = Number(req.body?.crop_id);
    const rawSymptomIds = Array.isArray(req.body?.symptom_ids) ? req.body.symptom_ids : [];
    const descriptionText = String(req.body?.description || '').trim().toLowerCase();

    if (!Number.isInteger(cropId) || cropId <= 0) {
      throw createValidationError('Please select a valid crop.');
    }

    const symptomIds = [...new Set(rawSymptomIds.map((id) => Number(id)).filter((id) => Number.isInteger(id) && id > 0))];

    if (symptomIds.length === 0 && descriptionText.length < 3) {
      throw createValidationError('Please select at least one observed symptom or describe what you see.');
    }

    const diseases = await db.query(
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
       WHERE d.crop_id = ?`,
      [lang, lang, cropId]
    );

    if (diseases.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'No disease records found for the selected crop.',
      });
    }

    const keywords = descriptionText
      .split(/[\s,.;:!?]+/)
      .filter((w) => w.length >= 3);

    const scored = [];
    for (const d of diseases) {
      const bundle = await getLocalizedDiseaseBundle(db, d, lang);
      const diseaseSymptomIds = new Set(bundle.symptoms.map((s) => s.id));

      let matchedSymptomCount = 0;
      for (const sid of symptomIds) {
        if (diseaseSymptomIds.has(sid)) {
          matchedSymptomCount += 1;
        }
      }

      const symptomCoverage =
        diseaseSymptomIds.size > 0 ? matchedSymptomCount / diseaseSymptomIds.size : 0;
      const selectionPrecision =
        symptomIds.length > 0 ? matchedSymptomCount / symptomIds.length : 0;

      let keywordHits = 0;
      if (keywords.length > 0) {
        const corpus = `${bundle.disease_name} ${bundle.description} ${bundle.causes} ${bundle.symptoms
          .map((s) => s.symptom_name)
          .join(' ')}`.toLowerCase();
        for (const word of keywords) {
          if (corpus.includes(word)) keywordHits += 1;
        }
      }

      const keywordScore = keywords.length > 0 ? keywordHits / keywords.length : 0;
      const matchScore = Number(
        (symptomCoverage * 0.55 + selectionPrecision * 0.35 + keywordScore * 0.1).toFixed(4)
      );

      if (matchedSymptomCount > 0 || keywordHits > 0) {
        scored.push({
          ...bundle,
          matched_symptom_count: matchedSymptomCount,
          total_disease_symptoms: diseaseSymptomIds.size,
          match_score: matchScore,
        });
      }
    }

    scored.sort((a, b) => b.match_score - a.match_score || b.matched_symptom_count - a.matched_symptom_count);

    return res.status(200).json({
      success: true,
      language: lang,
      crop_id: cropId,
      matches: scored,
      disclaimer:
        'Symptom matching provides preliminary agricultural possibilities only and does not guarantee a diagnosis. Consult a local agriculture expert for field confirmation.',
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listSymptoms,
  checkSymptoms,
};
