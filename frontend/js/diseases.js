document.addEventListener('DOMContentLoaded', () => {
  window.AgroCareUI.renderNavbar('diseases');
  window.AgroCareUI.renderFooter();
  window.AgroCareI18n.applyTranslations();

  const params = new URLSearchParams(window.location.search);
  const initialCropId = params.get('cropId') || '';

  const searchInput = document.getElementById('library-search');
  const cropFilter = document.getElementById('library-crop-filter');

  let debounceTimer;
  searchInput.addEventListener('input', () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(loadDiseases, 250);
  });

  cropFilter.addEventListener('change', loadDiseases);

  loadCropsFilter(initialCropId).then(loadDiseases);

  window.addEventListener('agrocare:languageChanged', () => {
    loadCropsFilter(cropFilter.value).then(loadDiseases);
  });
});

async function loadCropsFilter(selectedCropId = '') {
  const select = document.getElementById('library-crop-filter');
  try {
    const res = await window.AgroCareAPI.request('/crops');
    const crops = res.crops || [];
    select.innerHTML =
      '<option value="">All Supported Crops</option>' +
      crops
        .map((c) => `<option value="${c.id}">${window.AgroCareUI.escapeHtml(c.crop_name)}</option>`)
        .join('');
    if (selectedCropId) select.value = selectedCropId;
  } catch (_err) {}
}

async function loadDiseases() {
  const grid = document.getElementById('diseases-grid');
  const search = document.getElementById('library-search').value.trim();
  const cropId = document.getElementById('library-crop-filter').value;

  const qs = new URLSearchParams();
  if (search) qs.set('search', search);
  if (cropId) qs.set('cropId', cropId);
  const queryStr = qs.toString() ? `?${qs.toString()}` : '';

  try {
    const res = await window.AgroCareAPI.request(`/diseases${queryStr}`);
    const diseases = res.diseases || [];

    if (diseases.length === 0) {
      grid.innerHTML = `<div class="empty-state" style="grid-column:1 / -1;">${window.AgroCareI18n.t('empty_diseases')}</div>`;
      return;
    }

    const esc = window.AgroCareUI.escapeHtml;
    grid.innerHTML = diseases
      .map(
        (d) => `
      <div class="card card-hover" style="display:flex; flex-direction:column; justify-content:space-between;">
        <div>
          <span class="badge ${d.is_healthy ? 'badge-success' : 'badge-neutral'}">${esc(d.crop_name)}</span>
          <h3 style="margin-top:0.65rem;">${esc(d.disease_name)}</h3>
          <p style="font-size:0.93rem;">${esc(d.description)}</p>
        </div>
        <div style="margin-top:1rem;">
          <a href="disease-details.html?id=${d.id}" class="btn btn-secondary btn-sm">View Symptoms & Advice →</a>
        </div>
      </div>
    `
      )
      .join('');
  } catch (err) {
    grid.innerHTML = `<div class="alert alert-danger" style="grid-column:1 / -1;">${window.AgroCareUI.escapeHtml(err.message)}</div>`;
  }
}
