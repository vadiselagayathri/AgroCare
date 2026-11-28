document.addEventListener('DOMContentLoaded', () => {
  const user = window.AgroCareAPI.requireAuth();
  if (!user) return;

  window.AgroCareUI.renderNavbar('history');
  window.AgroCareUI.renderFooter();
  window.AgroCareI18n.applyTranslations();

  loadHistory();
  window.addEventListener('agrocare:languageChanged', loadHistory);
});

async function loadHistory() {
  const container = document.getElementById('history-container');

  try {
    const res = await window.AgroCareAPI.request('/history');
    const items = res.history || [];

    if (items.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <p>${window.AgroCareUI.escapeHtml(window.AgroCareI18n.t('empty_history'))}</p>
          <a href="detection.html" class="btn btn-primary" style="margin-top:0.75rem;">Detect Crop Disease</a>
        </div>
      `;
      return;
    }

    const esc = window.AgroCareUI.escapeHtml;
    container.innerHTML = `
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Photo</th>
              <th>Crop</th>
              <th>Predicted Disease</th>
              <th>Status</th>
              <th>Confidence</th>
              <th>Date</th>
              <th>Details</th>
            </tr>
          </thead>
          <tbody>
            ${items
              .map(
                (item) => `
              <tr>
                <td><img class="thumb-img" src="${window.AGROCARE_CONFIG.ASSET_BASE}${esc(item.image_path)}" alt="Uploaded leaf" /></td>
                <td>${esc(item.crop_name || '—')}</td>
                <td><strong>${esc(item.disease_name || item.raw_predicted_label || '—')}</strong></td>
                <td><span class="badge ${item.prediction_status === 'PREDICTED' ? 'badge-success' : 'badge-warning'}">${esc(item.prediction_status)}</span></td>
                <td>${window.AgroCareUI.formatConfidence(item.confidence_score)}</td>
                <td>${new Date(item.created_at).toLocaleString()}</td>
                <td><a href="results.html?historyId=${item.id}" class="btn btn-secondary btn-sm">Open</a></td>
              </tr>
            `
              )
              .join('')}
          </tbody>
        </table>
      </div>
    `;
  } catch (err) {
    container.innerHTML = `<div class="alert alert-danger">${window.AgroCareUI.escapeHtml(err.message)}</div>`;
  }
}
