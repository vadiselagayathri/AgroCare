const defaultDb = require('../config/db');
const { resolveLanguage } = require('../services/translationHelper');

function getDb(req) {
  return req.app.locals.db || defaultDb;
}

async function getRecommendationsByDisease(req, res, next) {
  try {
    const db = getDb(req);
    const lang = resolveLanguage(req);
    const diseaseId = Number(req.params.diseaseId);

    if (!Number.isInteger(diseaseId) || diseaseId <= 0) {
      return res.status(400).json({ success: false, error: 'Invalid disease ID.' });
    }

    const rows = await db.query(
      `SELECT id, disease_id, recommendation_text, language
       FROM recommendations
       WHERE disease_id = ? AND language IN (?, 'en')
       ORDER BY FIELD(language, ?, 'en'), id ASC`,
      [diseaseId, lang, lang]
    );

    const preferred = rows.filter((r) => r.language === lang);
    return res.status(200).json({
      success: true,
      language: lang,
      recommendations: preferred.length > 0 ? preferred : rows,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getRecommendationsByDisease,
};
