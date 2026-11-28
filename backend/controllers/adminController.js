const defaultDb = require('../config/db');
const { createValidationError, validateLanguage } = require('../middleware/validate');

function getDb(req) {
  return req.app.locals.db || defaultDb;
}

async function getStats(req, res, next) {
  try {
    const db = getDb(req);
    const [farmers, crops, diseases, analyses, statusBreakdown] = await Promise.all([
      db.query("SELECT COUNT(*) AS count FROM users WHERE role = 'farmer'"),
      db.query('SELECT COUNT(*) AS count FROM crops'),
      db.query('SELECT COUNT(*) AS count FROM diseases'),
      db.query('SELECT COUNT(*) AS count FROM analysis_history'),
      db.query(
        'SELECT prediction_status, COUNT(*) AS count FROM analysis_history GROUP BY prediction_status'
      ),
    ]);

    return res.status(200).json({
      success: true,
      stats: {
        total_farmers: Number(farmers[0]?.count || 0),
        total_crops: Number(crops[0]?.count || 0),
        total_diseases: Number(diseases[0]?.count || 0),
        total_analyses: Number(analyses[0]?.count || 0),
        status_breakdown: statusBreakdown,
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function listFarmers(req, res, next) {
  try {
    const db = getDb(req);
    const farmers = await db.query(
      `SELECT u.id, u.full_name, u.email, u.mobile, u.preferred_language, u.role, u.created_at,
              COUNT(ah.id) AS total_analyses
       FROM users u
       LEFT JOIN analysis_history ah ON ah.user_id = u.id
       GROUP BY u.id
       ORDER BY u.created_at DESC`
    );
    return res.status(200).json({ success: true, farmers });
  } catch (err) {
    return next(err);
  }
}

async function createCrop(req, res, next) {
  try {
    const db = getDb(req);
    const cropName = String(req.body?.crop_name || '').trim();
    const description = String(req.body?.description || '').trim();

    if (!cropName || !description) {
      throw createValidationError('Crop name and description are required.');
    }

    const result = await db.query(
      'INSERT INTO crops (crop_name, description) VALUES (?, ?)',
      [cropName, description]
    );
    return res.status(201).json({
      success: true,
      crop: { id: result.insertId, crop_name: cropName, description },
    });
  } catch (err) {
    return next(err);
  }
}

async function updateCrop(req, res, next) {
  try {
    const db = getDb(req);
    const cropId = Number(req.params.id);
    const cropName = String(req.body?.crop_name || '').trim();
    const description = String(req.body?.description || '').trim();

    if (!Number.isInteger(cropId) || cropId <= 0 || !cropName || !description) {
      throw createValidationError('Valid crop ID, name, and description are required.');
    }

    const result = await db.query(
      'UPDATE crops SET crop_name = ?, description = ? WHERE id = ?',
      [cropName, description, cropId]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, error: 'Crop not found.' });
    }
    return res.status(200).json({
      success: true,
      crop: { id: cropId, crop_name: cropName, description },
    });
  } catch (err) {
    return next(err);
  }
}

async function createDisease(req, res, next) {
  try {
    const db = getDb(req);
    const cropId = Number(req.body?.crop_id);
    const diseaseName = String(req.body?.disease_name || '').trim();
    const modelLabel = req.body?.model_label ? String(req.body.model_label).trim() : null;
    const description = String(req.body?.description || '').trim();
    const causes = String(req.body?.causes || '').trim();
    const prevention = String(req.body?.prevention || '').trim();
    const isHealthy = req.body?.is_healthy ? 1 : 0;

    if (!Number.isInteger(cropId) || cropId <= 0 || !diseaseName || !description || !causes || !prevention) {
      throw createValidationError(
        'crop_id, disease_name, description, causes, and prevention are required.'
      );
    }

    const result = await db.query(
      `INSERT INTO diseases (crop_id, disease_name, model_label, description, causes, prevention, is_healthy)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [cropId, diseaseName, modelLabel, description, causes, prevention, isHealthy]
    );

    const diseaseId = result.insertId;
    if (Array.isArray(req.body?.symptom_ids)) {
      for (const sid of req.body.symptom_ids) {
        const numId = Number(sid);
        if (Number.isInteger(numId) && numId > 0) {
          await db.query('INSERT IGNORE INTO disease_symptoms (disease_id, symptom_id) VALUES (?, ?)', [
            diseaseId,
            numId,
          ]);
        }
      }
    }

    if (req.body?.recommendation_text) {
      const recLang = validateLanguage(req.body?.language || 'en') || 'en';
      await db.query(
        'INSERT INTO recommendations (disease_id, recommendation_text, language) VALUES (?, ?, ?)',
        [diseaseId, String(req.body.recommendation_text).trim(), recLang]
      );
    }

    return res.status(201).json({
      success: true,
      message: 'Disease added successfully.',
      disease_id: diseaseId,
    });
  } catch (err) {
    return next(err);
  }
}

async function updateDisease(req, res, next) {
  try {
    const db = getDb(req);
    const diseaseId = Number(req.params.id);
    if (!Number.isInteger(diseaseId) || diseaseId <= 0) {
      throw createValidationError('Invalid disease ID.');
    }

    const cropId = Number(req.body?.crop_id);
    const diseaseName = String(req.body?.disease_name || '').trim();
    const modelLabel = req.body?.model_label ? String(req.body.model_label).trim() : null;
    const description = String(req.body?.description || '').trim();
    const causes = String(req.body?.causes || '').trim();
    const prevention = String(req.body?.prevention || '').trim();
    const isHealthy = req.body?.is_healthy ? 1 : 0;

    if (!Number.isInteger(cropId) || cropId <= 0 || !diseaseName || !description || !causes || !prevention) {
      throw createValidationError('All disease fields are required for update.');
    }

    const result = await db.query(
      `UPDATE diseases
       SET crop_id = ?, disease_name = ?, model_label = ?, description = ?, causes = ?, prevention = ?, is_healthy = ?
       WHERE id = ?`,
      [cropId, diseaseName, modelLabel, description, causes, prevention, isHealthy, diseaseId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, error: 'Disease not found.' });
    }

    return res.status(200).json({
      success: true,
      message: 'Disease updated successfully.',
    });
  } catch (err) {
    return next(err);
  }
}

async function deleteDisease(req, res, next) {
  try {
    const db = getDb(req);
    const diseaseId = Number(req.params.id);
    if (!Number.isInteger(diseaseId) || diseaseId <= 0) {
      throw createValidationError('Invalid disease ID.');
    }

    const result = await db.query('DELETE FROM diseases WHERE id = ?', [diseaseId]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, error: 'Disease not found.' });
    }

    return res.status(200).json({
      success: true,
      message: 'Disease deleted successfully.',
    });
  } catch (err) {
    return next(err);
  }
}

async function createSymptom(req, res, next) {
  try {
    const db = getDb(req);
    const symptomName = String(req.body?.symptom_name || '').trim();
    if (!symptomName) {
      throw createValidationError('Symptom name is required.');
    }

    const result = await db.query('INSERT INTO symptoms (symptom_name) VALUES (?)', [symptomName]);
    if (req.body?.disease_id) {
      const diseaseId = Number(req.body.disease_id);
      if (Number.isInteger(diseaseId) && diseaseId > 0) {
        await db.query('INSERT IGNORE INTO disease_symptoms (disease_id, symptom_id) VALUES (?, ?)', [
          diseaseId,
          result.insertId,
        ]);
      }
    }

    return res.status(201).json({
      success: true,
      symptom: { id: result.insertId, symptom_name: symptomName },
    });
  } catch (err) {
    return next(err);
  }
}

async function addRecommendation(req, res, next) {
  try {
    const db = getDb(req);
    const diseaseId = Number(req.body?.disease_id);
    const text = String(req.body?.recommendation_text || '').trim();
    const lang = validateLanguage(req.body?.language || 'en');

    if (!Number.isInteger(diseaseId) || diseaseId <= 0 || !text || !lang) {
      throw createValidationError('Valid disease_id, recommendation_text, and language (en/te/hi) are required.');
    }

    const result = await db.query(
      'INSERT INTO recommendations (disease_id, recommendation_text, language) VALUES (?, ?, ?)',
      [diseaseId, text, lang]
    );

    return res.status(201).json({
      success: true,
      recommendation: { id: result.insertId, disease_id: diseaseId, recommendation_text: text, language: lang },
    });
  } catch (err) {
    return next(err);
  }
}

async function upsertTranslation(req, res, next) {
  try {
    const db = getDb(req);
    const entityType = String(req.body?.entity_type || '').trim();
    const entityId = Number(req.body?.entity_id);
    const lang = validateLanguage(req.body?.language_code);
    const translatedName = String(req.body?.translated_name || '').trim();
    const translatedDescription = req.body?.translated_description
      ? String(req.body.translated_description).trim()
      : null;
    const translatedCauses = req.body?.translated_causes ? String(req.body.translated_causes).trim() : null;
    const translatedPrevention = req.body?.translated_prevention
      ? String(req.body.translated_prevention).trim()
      : null;

    if (!['crop', 'disease', 'symptom'].includes(entityType) || !Number.isInteger(entityId) || entityId <= 0 || !lang || !translatedName) {
      throw createValidationError('Valid entity_type, entity_id, language_code, and translated_name are required.');
    }

    await db.query(
      `INSERT INTO translations
       (entity_type, entity_id, language_code, translated_name, translated_description, translated_causes, translated_prevention)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         translated_name = VALUES(translated_name),
         translated_description = VALUES(translated_description),
         translated_causes = VALUES(translated_causes),
         translated_prevention = VALUES(translated_prevention)`,
      [entityType, entityId, lang, translatedName, translatedDescription, translatedCauses, translatedPrevention]
    );

    return res.status(200).json({
      success: true,
      message: 'Translation saved successfully.',
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getStats,
  listFarmers,
  createCrop,
  updateCrop,
  createDisease,
  updateDisease,
  deleteDisease,
  createSymptom,
  addRecommendation,
  upsertTranslation,
};
