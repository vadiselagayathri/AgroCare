const { validateLanguage } = require('../middleware/validate');

function resolveLanguage(req) {
  const candidate =
    req.query?.lang ||
    req.body?.language ||
    req.headers?.['x-language'] ||
    req.user?.preferred_language ||
    'en';

  return validateLanguage(candidate) || 'en';
}

async function getLocalizedDiseaseBundle(db, diseaseRow, lang) {
  if (!diseaseRow) return null;

  const [symptoms, recommendations] = await Promise.all([
    db.query(
      `SELECT s.id,
              COALESCE(ts.translated_name, s.symptom_name) AS symptom_name,
              s.symptom_name AS english_name
       FROM disease_symptoms ds
       INNER JOIN symptoms s ON s.id = ds.symptom_id
       LEFT JOIN translations ts
         ON ts.entity_type = 'symptom' AND ts.entity_id = s.id AND ts.language_code = ?
       WHERE ds.disease_id = ?
       ORDER BY s.id ASC`,
      [lang, diseaseRow.id]
    ),
    db.query(
      `SELECT id, recommendation_text, language
       FROM recommendations
       WHERE disease_id = ? AND language IN (?, 'en')
       ORDER BY FIELD(language, ?, 'en'), id ASC`,
      [diseaseRow.id, lang, lang]
    ),
  ]);

  const preferredRecs = recommendations.filter((r) => r.language === lang);
  const effectiveRecs = preferredRecs.length > 0 ? preferredRecs : recommendations;

  return {
    id: diseaseRow.id,
    crop_id: diseaseRow.crop_id,
    crop_name: diseaseRow.crop_name,
    disease_name: diseaseRow.disease_name,
    english_disease_name: diseaseRow.english_disease_name || diseaseRow.disease_name,
    model_label: diseaseRow.model_label,
    is_healthy: Boolean(diseaseRow.is_healthy),
    description: diseaseRow.description,
    causes: diseaseRow.causes,
    prevention: diseaseRow.prevention,
    symptoms,
    recommendations: effectiveRecs,
    language: lang,
  };
}

module.exports = {
  resolveLanguage,
  getLocalizedDiseaseBundle,
};
