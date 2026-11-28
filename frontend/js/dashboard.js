const LANG_NAMES = {
  en: 'English',
  te: 'తెలుగు (Telugu)',
  hi: 'हिन्दी (Hindi)',
};

document.addEventListener('DOMContentLoaded', () => {
  const user = window.AgroCareAPI.requireAuth();
  if (!user) return;

  window.AgroCareUI.renderNavbar('dashboard');
  window.AgroCareUI.renderFooter();
  window.AgroCareI18n.applyTranslations();

  const greeting = document.getElementById('dash-farmer-greeting');
  if (greeting) {
    greeting.textContent = `${user.full_name} (${user.email})`;
  }

  const dashLangSelect = document.getElementById('dash-lang-select');
  if (dashLangSelect) {
    dashLangSelect.value = window.AgroCareI18n.getLang();
    dashLangSelect.addEventListener('change', (e) => {
      window.AgroCareI18n.setLang(e.target.value);
    });
  }

  loadDashboardData();

  window.addEventListener('agrocare:languageChanged', () => {
    const sel = document.getElementById('dash-lang-select');
    if (sel) sel.value = window.AgroCareI18n.getLang();
    loadDashboardData();
  });
});

async function loadDashboardData() {
  const currentLang = window.AgroCareI18n.getLang();
  const langLabel = document.getElementById('stat-selected-lang');
  if (langLabel) langLabel.textContent = LANG_NAMES[currentLang] || 'English';

  try {
    const [meRes, historyRes, healthRes] = await Promise.all([
      window.AgroCareAPI.request('/auth/me'),
      window.AgroCareAPI.request('/history'),
      window.AgroCareAPI.request('/health'),
    ]);

    document.getElementById('stat-total-analyses').textContent = String(meRes.total_analyses ?? 0);

    const aiBox = document.getElementById('stat-ai-status');
    const ai = healthRes.ai_service || {};
    if (ai.reachable && ai.model_loaded) {
      aiBox.innerHTML = `<span class="badge badge-success">Ready (${ai.num_classes || 0} classes)</span>`;
    } else if (ai.reachable && !ai.model_loaded) {
      aiBox.innerHTML = `<span class="badge badge-warning">Service Running • Model Not Trained</span>`;
    } else {
      aiBox.innerHTML = `<span class="badge badge-danger">AI Service Offline</span>`;
    }

    renderRecentHistory(historyRes.history || []);
  } catch (err) {
    if (err.status === 401) {
      window.AgroCareAPI.logout();
      return;
    }
    window.AgroCareUI.showToast(err.message, 'error');
  }
}

function renderRecentHistory(items) {
  const container = document.getElementById('recent-analyses-box');
  if (!container) return;

  if (items.length === 0) {
    container.innerHTML = `<div class="empty-state" data-i18n="empty_history">${window.AgroCareI18n.t('empty_history')}</div>`;
    return;
  }

  const recent = items.slice(0, 5);
  container.innerHTML = `
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Image</th>
            <th>Crop</th>
            <th>Disease / Status</th>
            <th>Confidence</th>
            <th>Date</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          ${recent
            .map(
              (row) => `
            <tr>
              <td><img class="thumb-img" src="${window.AGROCARE_CONFIG.ASSET_BASE}${window.AgroCareUI.escapeHtml(row.image_path)}" alt="Leaf" /></td>
              <td>${window.AgroCareUI.escapeHtml(row.crop_name || '—')}</td>
              <td>
                <strong>${window.AgroCareUI.escapeHtml(row.disease_name || row.raw_predicted_label || row.prediction_status)}</strong>
                <div><span class="badge badge-neutral">${window.AgroCareUI.escapeHtml(row.prediction_status)}</span></div>
              </td>
              <td>${window.AgroCareUI.formatConfidence(row.confidence_score)}</td>
              <td>${new Date(row.created_at).toLocaleDateString()}</td>
              <td><a href="results.html?historyId=${row.id}" class="btn btn-outline btn-sm">View</a></td>
            </tr>
          `
            )
            .join('')}
        </tbody>
      </table>
    </div>
  `;
}
