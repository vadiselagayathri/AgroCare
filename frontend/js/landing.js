document.addEventListener('DOMContentLoaded', () => {
  window.AgroCareUI.renderNavbar('home');
  window.AgroCareUI.renderFooter();
  window.AgroCareI18n.applyTranslations();
  loadSupportedCrops();

  window.addEventListener('agrocare:languageChanged', () => {
    loadSupportedCrops();
  });
});

async function loadSupportedCrops() {
  const grid = document.getElementById('landing-crops-grid');
  if (!grid) return;

  try {
    const data = await window.AgroCareAPI.request('/crops');
    const crops = data.crops || [];
    if (crops.length === 0) {
      grid.innerHTML = '<div class="empty-state">No crops configured yet.</div>';
      return;
    }

    grid.innerHTML = crops
      .map(
        (crop) => `
      <a href="diseases.html?cropId=${crop.id}" class="card card-hover" style="text-decoration:none;">
        <div class="icon-badge">🌱</div>
        <h3>${window.AgroCareUI.escapeHtml(crop.crop_name)}</h3>
        <p>${window.AgroCareUI.escapeHtml(crop.description)}</p>
        <p style="margin-top:0.75rem; font-size:0.85rem; color:var(--forest-700); font-weight:700;">
          ${Number(crop.disease_count || 0)} records →
        </p>
      </a>
    `
      )
      .join('');
  } catch (err) {
    grid.innerHTML = `
      <div class="alert alert-warning" style="grid-column: 1 / -1;">
        Supported crop records could not be loaded from the backend API (${window.AgroCareUI.escapeHtml(err.message)}).
        Start the Node.js server and MySQL database to view live crop entries.
      </div>
    `;
  }
}
