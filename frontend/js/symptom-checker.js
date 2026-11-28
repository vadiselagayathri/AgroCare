document.addEventListener('DOMContentLoaded', () => {
  window.AgroCareUI.renderNavbar('symptoms');
  window.AgroCareUI.renderFooter();
  window.AgroCareI18n.applyTranslations();

  const langSelect = document.getElementById('symptom-lang');
  langSelect.value = window.AgroCareI18n.getLang();
  langSelect.addEventListener('change', (e) => {
    window.AgroCareI18n.setLang(e.target.value);
  });

  document.getElementById('symptom-crop').addEventListener('change', (e) => {
    loadSymptoms(e.target.value);
  });

  document.getElementById('symptom-form').addEventListener('submit', handleSymptomCheck);

  loadCropsAndSymptoms();

  window.addEventListener('agrocare:languageChanged', () => {
    langSelect.value = window.AgroCareI18n.getLang();
    loadCropsAndSymptoms();
  });
});

async function loadCropsAndSymptoms() {
  const cropSelect = document.getElementById('symptom-crop');
  const prevCrop = cropSelect.value;

  try {
    const res = await window.AgroCareAPI.request('/crops');
    const crops = res.crops || [];
    cropSelect.innerHTML = crops
      .map((c) => `<option value="${c.id}">${window.AgroCareUI.escapeHtml(c.crop_name)}</option>`)
      .join('');
    if (prevCrop) cropSelect.value = prevCrop;
    await loadSymptoms(cropSelect.value);
  } catch (err) {
    window.AgroCareUI.showToast(err.message, 'error');
  }
}

async function loadSymptoms(cropId) {
  const checklist = document.getElementById('symptom-checklist');
  try {
    const path = cropId ? `/symptoms?cropId=${encodeURIComponent(cropId)}` : '/symptoms';
    const res = await window.AgroCareAPI.request(path);
    const symptoms = res.symptoms || [];

    if (symptoms.length === 0) {
      checklist.innerHTML = '<div class="empty-state">No symptoms listed for this crop yet.</div>';
      return;
    }

    checklist.innerHTML = symptoms
      .map(
        (s) => `
      <label class="symptom-option">
        <input type="checkbox" name="symptom_ids" value="${s.id}" />
        <span>${window.AgroCareUI.escapeHtml(s.symptom_name)}</span>
      </label>
    `
      )
      .join('');
  } catch (err) {
    checklist.innerHTML = `<div class="alert alert-danger">${window.AgroCareUI.escapeHtml(err.message)}</div>`;
  }
}

async function handleSymptomCheck(e) {
  e.preventDefault();
  const crop_id = Number(document.getElementById('symptom-crop').value);
  const language = document.getElementById('symptom-lang').value;
  const description = document.getElementById('symptom-description').value.trim();
  const symptom_ids = Array.from(document.querySelectorAll('input[name="symptom_ids"]:checked')).map((cb) =>
    Number(cb.value)
  );

  const resultsBox = document.getElementById('symptom-results');
  resultsBox.innerHTML = '<div class="card"><div class="spinner"></div></div>';

  try {
    const res = await window.AgroCareAPI.request('/symptoms/check', {
      method: 'POST',
      body: JSON.stringify({ crop_id, symptom_ids, description, language }),
    });

    const matches = res.matches || [];
    const esc = window.AgroCareUI.escapeHtml;

    if (matches.length === 0) {
      resultsBox.innerHTML = `
        <div class="alert alert-warning">${esc(res.disclaimer)}</div>
        <div class="empty-state">No close matches found for those symptoms. Try selecting additional signs or browsing the <a href="diseases.html">Disease Library</a>.</div>
      `;
      return;
    }

    resultsBox.innerHTML = `
      <div class="alert alert-info"><strong>${esc(res.disclaimer)}</strong></div>
      <div class="grid-2">
        ${matches
          .map(
            (m) => `
          <div class="card">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem;">
              <span class="badge badge-success">Match Score: ${(m.match_score * 100).toFixed(0)}%</span>
              <span class="badge badge-neutral">${m.matched_symptom_count}/${m.total_disease_symptoms} symptoms</span>
            </div>
            <h3 style="margin-top:0.75rem;">${esc(m.disease_name)}</h3>
            <p style="margin-bottom:0.75rem;">${esc(m.description)}</p>
            <p style="font-size:0.9rem;"><strong>Prevention:</strong> ${esc(m.prevention)}</p>
            ${
              m.recommendations?.[0]
                ? `<p style="font-size:0.9rem; margin-top:0.5rem;"><strong>Management:</strong> ${esc(
                    m.recommendations[0].recommendation_text
                  )}</p>`
                : ''
            }
            <a href="disease-details.html?id=${m.id}" class="btn btn-outline btn-sm" style="margin-top:0.85rem;">View Full Details</a>
          </div>
        `
          )
          .join('')}
      </div>
    `;
  } catch (err) {
    resultsBox.innerHTML = `<div class="alert alert-danger">${window.AgroCareUI.escapeHtml(err.message)}</div>`;
  }
}
