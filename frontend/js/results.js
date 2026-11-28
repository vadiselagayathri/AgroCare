document.addEventListener('DOMContentLoaded', () => {
  const user = window.AgroCareAPI.requireAuth();
  if (!user) return;

  window.AgroCareUI.renderNavbar('detection');
  window.AgroCareUI.renderFooter();
  window.AgroCareI18n.applyTranslations();

  loadResults();

  window.addEventListener('agrocare:languageChanged', () => {
    loadResults();
  });
});

async function loadResults() {
  const container = document.getElementById('results-container');
  const params = new URLSearchParams(window.location.search);
  const historyId = params.get('historyId');

  try {
    let data;
    if (historyId) {
      const res = await window.AgroCareAPI.request(`/history/${encodeURIComponent(historyId)}`);
      const rec = res.record;
      data = {
        status: rec.prediction_status,
        image_path: rec.image_path,
        confidence_score: rec.confidence_score,
        crop_name: rec.crop_name || rec.disease?.crop_name,
        disease_name: rec.disease?.disease_name || rec.raw_predicted_label,
        disease: rec.disease,
        created_at: rec.created_at,
      };
    } else {
      const cached = sessionStorage.getItem('agrocare_latest_result');
      if (!cached) {
        container.innerHTML = `
          <div class="empty-state">
            <p>No active analysis result found. Please upload a leaf image or select one from your history.</p>
            <a href="detection.html" class="btn btn-primary" style="margin-top:0.75rem;">Detect Crop Disease</a>
          </div>
        `;
        return;
      }
      data = JSON.parse(cached);
      if (data.analysis_id) {
        // Re-fetch localized details when language changes
        try {
          const fresh = await window.AgroCareAPI.request(`/history/${data.analysis_id}`);
          if (fresh.record?.disease) {
            data.disease = fresh.record.disease;
            data.crop_name = fresh.record.crop_name;
            data.disease_name = fresh.record.disease.disease_name;
          }
        } catch (_e) {}
      }
    }

    renderResultView(data);
  } catch (err) {
    container.innerHTML = `<div class="alert alert-danger">${window.AgroCareUI.escapeHtml(err.message)}</div>`;
  }
}

function renderResultView(data) {
  const container = document.getElementById('results-container');
  const esc = window.AgroCareUI.escapeHtml;
  const t = window.AgroCareI18n.t;

  const statusBadgeClass =
    data.status === 'PREDICTED'
      ? 'badge-success'
      : data.status === 'UNCERTAIN'
        ? 'badge-warning'
        : 'badge-danger';

  const confPct =
    data.confidence_score !== null && data.confidence_score !== undefined
      ? Math.round(Number(data.confidence_score) * 100)
      : 0;

  let statusAlert = '';
  if (data.status === 'UNCERTAIN') {
    statusAlert = `
      <div class="alert alert-warning">
        <strong>Uncertain Screening Result:</strong> ${esc(data.message || 'Confidence is below reliability threshold. Please retake the photo in clear daylight or use the Manual Symptom Checker.')}
      </div>
    `;
  } else if (data.status === 'UNSUPPORTED') {
    statusAlert = `
      <div class="alert alert-danger">
        <strong>Unsupported Crop / Non-Leaf Image:</strong> ${esc(data.message || 'Image did not match supported crop leaf classes reliably.')}
      </div>
    `;
  } else if (data.status === 'MODEL_NOT_CONFIGURED') {
    statusAlert = `
      <div class="alert alert-warning">
        <strong>Model Not Configured:</strong> Trained AI model was not loaded when this image was submitted.
      </div>
    `;
  }

  const disease = data.disease;
  const symptomsList = (disease?.symptoms || [])
    .map((s) => `<li>${esc(s.symptom_name)}</li>`)
    .join('');

  const recsList = (disease?.recommendations || [])
    .map((r) => `<li style="margin-bottom:0.5rem;">${esc(r.recommendation_text)}</li>`)
    .join('');

  const topCands = (data.top_predictions || [])
    .map(
      (c) => `<li>${esc(c.disease_name)} (${esc(c.crop_name)}) — <strong>${window.AgroCareUI.formatConfidence(c.confidence_score)}</strong></li>`
    )
    .join('');

  container.innerHTML = `
    ${statusAlert}
    <div class="alert alert-info">
      <strong>${esc(t('results_disclaimer'))}</strong>
    </div>

    <div class="grid-2" style="align-items:start;">
      <div class="card">
        <img src="${window.AGROCARE_CONFIG.ASSET_BASE}${esc(data.image_path)}" alt="Uploaded crop leaf" style="width:100%; max-height:360px; object-fit:contain; border-radius:12px; background:var(--cream-50);" />
        <div style="margin-top:1rem;">
          <span class="badge ${statusBadgeClass}">${esc(data.status)}</span>
          ${data.created_at ? `<span style="font-size:0.85rem; color:var(--ink-500); margin-left:0.5rem;">${new Date(data.created_at).toLocaleString()}</span>` : ''}
        </div>
        ${
          topCands
            ? `<div style="margin-top:1rem;"><strong>Top AI Candidates:</strong><ul style="margin:0.4rem 0 0; padding-left:1.25rem;">${topCands}</ul></div>`
            : ''
        }
      </div>

      <div class="card">
        <div style="margin-bottom:1rem;">
          <small style="color:var(--ink-500);">${esc(t('results_crop'))}</small>
          <h2 style="margin:0.15rem 0; color:var(--forest-900);">${esc(data.crop_name || disease?.crop_name || '—')}</h2>
        </div>

        <div style="margin-bottom:1rem;">
          <small style="color:var(--ink-500);">${esc(t('results_disease'))}</small>
          <h3 style="margin:0.15rem 0; color:var(--forest-700);">${esc(data.disease_name || disease?.disease_name || '—')}</h3>
        </div>

        <div style="margin-bottom:1.25rem;">
          <div style="display:flex; justify-content:space-between;">
            <strong>${esc(t('results_confidence'))}</strong>
            <strong>${window.AgroCareUI.formatConfidence(data.confidence_score)}</strong>
          </div>
          <div class="confidence-bar"><div class="confidence-fill" style="width:${confPct}%;"></div></div>
        </div>

        ${
          disease
            ? `
          <div style="margin-bottom:1rem;">
            <h4>${esc(t('results_additional'))}</h4>
            <p>${esc(disease.description)}</p>
          </div>
          <div style="margin-bottom:1rem;">
            <h4>${esc(t('results_symptoms'))}</h4>
            <ul>${symptomsList || '<li>See visual reference in Disease Library.</li>'}</ul>
          </div>
          <div style="margin-bottom:1rem;">
            <h4>${esc(t('results_causes'))}</h4>
            <p>${esc(disease.causes)}</p>
          </div>
          <div style="margin-bottom:1rem;">
            <h4>${esc(t('results_prevention'))}</h4>
            <p>${esc(disease.prevention)}</p>
          </div>
          <div>
            <h4>${esc(t('results_recommendations'))}</h4>
            <ul>${recsList || '<li>Consult your local KVK for region-specific guidance.</li>'}</ul>
          </div>
        `
            : `<p style="color:var(--ink-500);">No detailed disease record matched in the library. Try the <a href="symptom-checker.html">Manual Symptom Checker</a> or browse the <a href="diseases.html">Disease Library</a>.</p>`
        }

        <div style="display:flex; gap:0.75rem; flex-wrap:wrap; margin-top:1.5rem;">
          <a href="detection.html" class="btn btn-primary btn-sm">Analyze Another Image</a>
          <a href="symptom-checker.html" class="btn btn-secondary btn-sm">Manual Symptom Checker</a>
        </div>
      </div>
    </div>
  `;
}
