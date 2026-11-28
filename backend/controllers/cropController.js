const defaultDb = require('../config/db');
const { resolveLanguage } = require('../services/translationHelper');

function getDb(req) {
  return req.app.locals.db || defaultDb;
}

async function listCrops(req, res, next) {
  try {
    const db = getDb(req);
    const lang = resolveLanguage(req);

    const crops = await db.query(
      `SELECT c.id,
              COALESCE(tc.translated_name, c.crop_name) AS crop_name,
              c.crop_name AS english_name,
              COALESCE(tc.translated_description, c.description) AS description,
              COUNT(d.id) AS disease_count
       FROM crops c
       LEFT JOIN translations tc
         ON tc.entity_type = 'crop' AND tc.entity_id = c.id AND tc.language_code = ?
       LEFT JOIN diseases d ON d.crop_id = c.id
       GROUP BY c.id, tc.translated_name, tc.translated_description
       ORDER BY c.id ASC`,
      [lang]
    );

    return res.status(200).json({
      success: true,
      language: lang,
      crops,
    });
  } catch (err) {
    return next(err);
  }
}

async function getCropById(req, res, next) {
  try {
    const db = getDb(req);
    const lang = resolveLanguage(req);
    const cropId = Number(req.params.id);

    if (!Number.isInteger(cropId) || cropId <= 0) {
      return res.status(400).json({ success: false, error: 'Invalid crop ID.' });
    }

    const rows = await db.query(
      `SELECT c.id,
              COALESCE(tc.translated_name, c.crop_name) AS crop_name,
              c.crop_name AS english_name,
              COALESCE(tc.translated_description, c.description) AS description
       FROM crops c
       LEFT JOIN translations tc
         ON tc.entity_type = 'crop' AND tc.entity_id = c.id AND tc.language_code = ?
       WHERE c.id = ?
       LIMIT 1`,
      [lang, cropId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Crop not found.' });
    }

    const diseases = await db.query(
      `SELECT d.id,
              COALESCE(td.translated_name, d.disease_name) AS disease_name,
              COALESCE(td.translated_description, d.description) AS description,
              d.is_healthy
       FROM diseases d
       LEFT JOIN translations td
         ON td.entity_type = 'disease' AND td.entity_id = d.id AND td.language_code = ?
       WHERE d.crop_id = ?
       ORDER BY d.id ASC`,
      [lang, cropId]
    );

    return res.status(200).json({
      success: true,
      language: lang,
      crop: rows[0],
      diseases,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listCrops,
  getCropById,
};
