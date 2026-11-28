let editingDiseaseId = null;

document.addEventListener('DOMContentLoaded', () => {
  const user = window.AgroCareAPI.requireAuth({ adminOnly: true });
  if (!user) return;

  window.AgroCareUI.renderNavbar('admin');
  window.AgroCareUI.renderFooter();
  window.AgroCareI18n.applyTranslations();

  bindAdminForms();
  loadAdminDashboard();
});

function bindAdminForms() {
  document.getElementById('admin-crop-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await window.AgroCareAPI.request('/admin/crops', {
        method: 'POST',
        body: JSON.stringify({
          crop_name: document.getElementById('adm-crop-name').value.trim(),
          description: document.getElementById('adm-crop-desc').value.trim(),
        }),
      });
      e.target.reset();
      window.AgroCareUI.showToast('Crop added successfully', 'success');
      loadAdminDashboard();
    } catch (err) {
      window.AgroCareUI.showToast(err.message, 'error');
    }
  });

  document.getElementById('admin-disease-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
      crop_id: Number(document.getElementById('adm-dis-crop').value),
      disease_name: document.getElementById('adm-dis-name').value.trim(),
      model_label: document.getElementById('adm-dis-label').value.trim() || null,
      description: document.getElementById('adm-dis-desc').value.trim(),
      causes: document.getElementById('adm-dis-causes').value.trim(),
      prevention: document.getElementById('adm-dis-prevention').value.trim(),
    };

    try {
      if (editingDiseaseId) {
        await window.AgroCareAPI.request(`/admin/diseases/${editingDiseaseId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        window.AgroCareUI.showToast('Disease updated successfully', 'success');
        editingDiseaseId = null;
      } else {
        await window.AgroCareAPI.request('/admin/diseases', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        window.AgroCareUI.showToast('Disease added successfully', 'success');
      }
      e.target.reset();
      loadAdminDashboard();
    } catch (err) {
      window.AgroCareUI.showToast(err.message, 'error');
    }
  });

  document.getElementById('admin-symptom-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await window.AgroCareAPI.request('/admin/symptoms', {
        method: 'POST',
        body: JSON.stringify({
          symptom_name: document.getElementById('adm-sym-name').value.trim(),
          disease_id: document.getElementById('adm-sym-disease').value || null,
        }),
      });
      e.target.reset();
      window.AgroCareUI.showToast('Symptom added', 'success');
    } catch (err) {
      window.AgroCareUI.showToast(err.message, 'error');
    }
  });

  document.getElementById('admin-rec-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await window.AgroCareAPI.request('/admin/recommendations', {
        method: 'POST',
        body: JSON.stringify({
          disease_id: Number(document.getElementById('adm-rec-disease').value),
          language: document.getElementById('adm-rec-lang').value,
          recommendation_text: document.getElementById('adm-rec-text').value.trim(),
        }),
      });
      e.target.reset();
      window.AgroCareUI.showToast('Recommendation saved', 'success');
    } catch (err) {
      window.AgroCareUI.showToast(err.message, 'error');
    }
  });

  document.getElementById('admin-translation-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await window.AgroCareAPI.request('/admin/translations', {
        method: 'POST',
        body: JSON.stringify({
          entity_type: document.getElementById('adm-tr-type').value,
          entity_id: Number(document.getElementById('adm-tr-id').value),
          language_code: document.getElementById('adm-tr-lang').value,
          translated_name: document.getElementById('adm-tr-name').value.trim(),
          translated_description: document.getElementById('adm-tr-desc').value.trim() || null,
        }),
      });
      e.target.reset();
      window.AgroCareUI.showToast('Translation saved', 'success');
    } catch (err) {
      window.AgroCareUI.showToast(err.message, 'error');
    }
  });
}

async function loadAdminDashboard() {
  try {
    const [statsRes, farmersRes, cropsRes, diseasesRes] = await Promise.all([
      window.AgroCareAPI.request('/admin/stats'),
      window.AgroCareAPI.request('/admin/farmers'),
      window.AgroCareAPI.request('/crops'),
      window.AgroCareAPI.request('/diseases'),
    ]);

    const s = statsRes.stats;
    document.getElementById('adm-stat-farmers').textContent = s.total_farmers;
    document.getElementById('adm-stat-crops').textContent = s.total_crops;
    document.getElementById('adm-stat-diseases').textContent = s.total_diseases;
    document.getElementById('adm-stat-analyses').textContent = s.total_analyses;

    const esc = window.AgroCareUI.escapeHtml;
    const crops = cropsRes.crops || [];
    const diseases = diseasesRes.diseases || [];

    document.getElementById('adm-dis-crop').innerHTML = crops
      .map((c) => `<option value="${c.id}">${esc(c.crop_name)}</option>`)
      .join('');

    const disOptions = diseases
      .map((d) => `<option value="${d.id}">${esc(d.disease_name)} (${esc(d.crop_name)})</option>`)
      .join('');
    document.getElementById('adm-sym-disease').innerHTML = `<option value="">-- None --</option>${disOptions}`;
    document.getElementById('adm-rec-disease').innerHTML = disOptions;

    document.getElementById('admin-diseases-table').innerHTML = `
      <table>
        <thead>
          <tr><th>ID</th><th>Crop</th><th>Disease</th><th>Model Label</th><th>Actions</th></tr>
        </thead>
        <tbody>
          ${diseases
            .map(
              (d) => `
            <tr>
              <td>${d.id}</td>
              <td>${esc(d.crop_name)}</td>
              <td>${esc(d.english_disease_name || d.disease_name)}</td>
              <td><code>${esc(d.model_label || '—')}</code></td>
              <td>
                <button class="btn btn-outline btn-sm" onclick="editDisease(${d.id})">Edit</button>
                <button class="btn btn-danger btn-sm" onclick="deleteDisease(${d.id})">Delete</button>
              </td>
            </tr>
          `
            )
            .join('')}
        </tbody>
      </table>
    `;

    const farmers = farmersRes.farmers || [];
    document.getElementById('admin-farmers-table').innerHTML = `
      <table>
        <thead>
          <tr><th>ID</th><th>Full Name</th><th>Email</th><th>Mobile</th><th>Language</th><th>Role</th><th>Analyses</th></tr>
        </thead>
        <tbody>
          ${farmers
            .map(
              (f) => `
            <tr>
              <td>${f.id}</td>
              <td>${esc(f.full_name)}</td>
              <td>${esc(f.email)}</td>
              <td>${esc(f.mobile)}</td>
              <td>${esc(f.preferred_language)}</td>
              <td><span class="badge badge-neutral">${esc(f.role)}</span></td>
              <td>${f.total_analyses}</td>
            </tr>
          `
            )
            .join('')}
        </tbody>
      </table>
    `;
  } catch (err) {
    window.AgroCareUI.showToast(err.message, 'error');
  }
}

window.editDisease = async function (id) {
  try {
    const res = await window.AgroCareAPI.request(`/diseases/${id}?lang=en`);
    const d = res.disease;
    editingDiseaseId = id;
    document.getElementById('adm-dis-crop').value = d.crop_id;
    document.getElementById('adm-dis-name').value = d.english_disease_name || d.disease_name;
    document.getElementById('adm-dis-label').value = d.model_label || '';
    document.getElementById('adm-dis-desc').value = d.description;
    document.getElementById('adm-dis-causes').value = d.causes;
    document.getElementById('adm-dis-prevention').value = d.prevention;
    window.AgroCareUI.showToast(`Editing disease #${id}. Submit form to save changes.`, 'info');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } catch (err) {
    window.AgroCareUI.showToast(err.message, 'error');
  }
};

window.deleteDisease = async function (id) {
  if (!confirm(`Delete disease record #${id}?`)) return;
  try {
    await window.AgroCareAPI.request(`/admin/diseases/${id}`, { method: 'DELETE' });
    window.AgroCareUI.showToast('Disease deleted', 'success');
    loadAdminDashboard();
  } catch (err) {
    window.AgroCareUI.showToast(err.message, 'error');
  }
};
