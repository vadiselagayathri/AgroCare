const defaultDb = require('../config/db');
const { resolveLanguage, getLocalizedDiseaseBundle } = require('../services/translationHelper');

function getDb(req) {
  return req.app.locals.db || defaultDb;
}

async function listDiseases(req, res, next) {
  try {
    const db = getDb(req);
    const lang = resolveLanguage(req);
    const cropId = req.query.cropId ? Number(req.query.cropId) : null;
    const search = String(req.query.search || '').trim();

    const conditions = [];
    const params = [lang, lang];

    if (cropId && Number.isInteger(cropId) && cropId > 0) {
      conditions.push('d.crop_id = ?');
      params.push(cropId);
    }

    if (search) {
      const likeTerm = `%${search}%`;
      conditions.push(
        '(d.disease_name LIKE ? OR d.description LIKE ? OR c.crop_name LIKE ? OR td.translated_name LIKE ? OR tc.translated_name LIKE ?)'
      );
      params.push(likeTerm, likeTerm, likeTerm, likeTerm, likeTerm);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const diseases = await db.query(
      `SELECT d.id,
              d.crop_id,
              COALESCE(tc.translated_name, c.crop_name) AS crop_name,
              c.crop_name AS english_crop_name,
              COALESCE(td.translated_name, d.disease_name) AS disease_name,
              d.disease_name AS english_disease_name,
              COALESCE(td.translated_description, d.description) AS description,
              d.is_healthy,
              d.model_label
       FROM diseases d
       INNER JOIN crops c ON c.id = d.crop_id
       LEFT JOIN translations td
         ON td.entity_type = 'disease' AND td.entity_id = d.id AND td.language_code = ?
       LEFT JOIN translations tc
         ON tc.entity_type = 'crop' AND tc.entity_id = c.id AND tc.language_code = ?
       ${whereClause}
       ORDER BY c.crop_name ASC, d.is_healthy ASC, d.disease_name ASC`,
      params
    );

    return res.status(200).json({
      success: true,
      language: lang,
      diseases,
    });
  } catch (err) {
    return next(err);
  }
}

async function getDiseaseById(req, res, next) {
  try {
    const db = getDb(req);
    const lang = resolveLanguage(req);
    const diseaseId = Number(req.params.id);

    if (!Number.isInteger(diseaseId) || diseaseId <= 0) {
      return res.status(400).json({ success: false, error: 'Invalid disease ID.' });
    }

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
       WHERE d.id = ?
       LIMIT 1`,
      [lang, lang, diseaseId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Disease record not found.' });
    }

    const disease = await getLocalizedDiseaseBundle(db, rows[0], lang);

    return res.status(200).json({
      success: true,
      language: lang,
      disease,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listDiseases,
  getDiseaseById,
};
