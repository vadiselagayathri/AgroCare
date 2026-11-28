document.addEventListener('DOMContentLoaded', () => {
  window.AgroCareUI.renderNavbar('diseases');
  window.AgroCareUI.renderFooter();
  window.AgroCareI18n.applyTranslations();

  loadDiseaseDetails();

  window.addEventListener('agrocare:languageChanged', loadDiseaseDetails);
});

async function loadDiseaseDetails() {
  const container = document.getElementById('disease-detail-content');
  const params = new URLSearchParams(window.location.search);
  const diseaseId = params.get('id');

  if (!diseaseId) {
    container.innerHTML = '<div class="alert alert-warning">No disease ID specified. <a href="diseases.html">Return to Library</a></div>';
    return;
  }

  try {
    const res = await window.AgroCareAPI.request(`/diseases/${encodeURIComponent(diseaseId)}`);
    const d = res.disease;
    const esc = window.AgroCareUI.escapeHtml;
    const t = window.AgroCareI18n.t;

    document.getElementById('detail-title').textContent = d.disease_name;
    document.getElementById('detail-crop').textContent = `${t('results_crop')}: ${d.crop_name}`;

    const symptoms = (d.symptoms || []).map((s) => `<li>${esc(s.symptom_name)}</li>`).join('');
    const recs = (d.recommendations || [])
      .map((r) => `<li style="margin-bottom:0.5rem;">${esc(r.recommendation_text)}</li>`)
      .join('');

    container.innerHTML = `
      <div class="card" style="margin-bottom:1.5rem;">
        <h3>${esc(t('results_additional'))}</h3>
        <p>${esc(d.description)}</p>
      </div>

      <div class="grid-2" style="margin-bottom:1.5rem;">
        <div class="card">
          <h3>${esc(t('results_symptoms'))}</h3>
          <ul>${symptoms || '<li>No standardized symptoms linked yet.</li>'}</ul>
        </div>
        <div class="card">
          <h3>${esc(t('results_causes'))}</h3>
          <p>${esc(d.causes)}</p>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <h3>${esc(t('results_prevention'))}</h3>
          <p>${esc(d.prevention)}</p>
        </div>
        <div class="card">
          <h3>${esc(t('results_recommendations'))}</h3>
          <ul>${recs || '<li>Consult your local KVK for region-specific advice.</li>'}</ul>
        </div>
      </div>

      <div class="alert alert-info" style="margin-top:1.5rem;">
        <strong>${esc(t('results_disclaimer'))}</strong>
      </div>

      <div style="margin-top:1rem;">
        <a href="diseases.html" class="btn btn-outline btn-sm">← Back to Disease Library</a>
      </div>
    `;
  } catch (err) {
    container.innerHTML = `<div class="alert alert-danger">${window.AgroCareUI.escapeHtml(err.message)}</div>`;
  }
}
