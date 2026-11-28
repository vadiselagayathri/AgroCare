let selectedFile = null;

document.addEventListener('DOMContentLoaded', () => {
  const user = window.AgroCareAPI.requireAuth();
  if (!user) return;

  window.AgroCareUI.renderNavbar('detection');
  window.AgroCareUI.renderFooter();
  window.AgroCareI18n.applyTranslations();

  checkAiAvailability();
  setupUploadHandlers();
});

async function checkAiAvailability() {
  const banner = document.getElementById('detection-status-banner');
  if (!banner) return;

  try {
    const health = await window.AgroCareAPI.request('/health');
    const ai = health.ai_service || {};
    if (!ai.reachable) {
      banner.innerHTML = `
        <strong>Python AI Service Offline:</strong> Start <code>python app.py</code> inside <code>ai-model/</code> to run predictions.
        Meanwhile, you can use the <a href="symptom-checker.html">Manual Symptom Checker</a>.
      `;
      banner.classList.remove('hidden');
    } else if (!ai.model_loaded) {
      banner.innerHTML = `
        <strong>Trained AI Model Not Configured:</strong> The Python service is running, but no trained <code>.keras</code> model was found yet.
        Train MobileNetV2 with <code>python ai-model/train.py</code> (or Colab) before running real predictions.
      `;
      banner.classList.remove('hidden');
    }
  } catch (_err) {
    // Ignore transient health errors
  }
}

function setupUploadHandlers() {
  const dropzone = document.getElementById('dropzone');
  const galleryInput = document.getElementById('gallery-input');
  const cameraInput = document.getElementById('camera-input');
  const replaceBtn = document.getElementById('replace-btn');
  const removeBtn = document.getElementById('remove-btn');
  const analyzeBtn = document.getElementById('analyze-btn');

  galleryInput.addEventListener('change', (e) => handleFileSelection(e.target.files?.[0]));
  cameraInput.addEventListener('change', (e) => handleFileSelection(e.target.files?.[0]));

  dropzone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropzone.classList.add('dragover');
  });
  dropzone.addEventListener('dragleave', () => dropzone.classList.remove('dragover'));
  dropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropzone.classList.remove('dragover');
    handleFileSelection(e.dataTransfer?.files?.[0]);
  });

  replaceBtn.addEventListener('click', () => galleryInput.click());
  removeBtn.addEventListener('click', clearSelectedFile);
  analyzeBtn.addEventListener('click', analyzeSelectedImage);
}

function showValidationError(message) {
  const errBox = document.getElementById('validation-error');
  errBox.textContent = message;
  errBox.classList.remove('hidden');
}

function clearValidationError() {
  document.getElementById('validation-error')?.classList.add('hidden');
}

function handleFileSelection(file) {
  clearValidationError();
  if (!file) return;

  const allowedTypes = window.AGROCARE_CONFIG.ALLOWED_TYPES;
  const maxBytes = window.AGROCARE_CONFIG.MAX_FILE_SIZE_MB * 1024 * 1024;
  const ext = file.name.split('.').pop()?.toLowerCase() || '';

  if (!allowedTypes.includes(file.type) && !['jpg', 'jpeg', 'png'].includes(ext)) {
    showValidationError('Invalid file format. Please upload a JPG, JPEG, or PNG plant image.');
    return;
  }

  if (file.size > maxBytes) {
    showValidationError(`File size exceeds ${window.AGROCARE_CONFIG.MAX_FILE_SIZE_MB} MB limit.`);
    return;
  }

  selectedFile = file;
  const reader = new FileReader();
  reader.onload = (ev) => {
    document.getElementById('image-preview').src = ev.target.result;
    document.getElementById('selected-file-info').textContent = `${file.name} (${(file.size / 1024).toFixed(1)} KB)`;
    document.getElementById('preview-box').classList.remove('hidden');
    document.getElementById('dropzone').classList.add('hidden');
  };
  reader.readAsDataURL(file);
}

function clearSelectedFile() {
  selectedFile = null;
  document.getElementById('gallery-input').value = '';
  document.getElementById('camera-input').value = '';
  document.getElementById('image-preview').src = '';
  document.getElementById('preview-box').classList.add('hidden');
  document.getElementById('dropzone').classList.remove('hidden');
  clearValidationError();
}

async function analyzeSelectedImage() {
  if (!selectedFile) {
    showValidationError('Please select a plant leaf image first.');
    return;
  }

  const analyzeBtn = document.getElementById('analyze-btn');
  const loadingBox = document.getElementById('loading-box');
  clearValidationError();
  analyzeBtn.disabled = true;
  loadingBox.classList.remove('hidden');

  try {
    const formData = new FormData();
    formData.append('image', selectedFile);

    const res = await window.AgroCareAPI.request('/detection/analyze', {
      method: 'POST',
      body: formData,
    });

    sessionStorage.setItem('agrocare_latest_result', JSON.stringify(res));
    window.location.href = 'results.html';
  } catch (err) {
    if (err.status === 503 && err.payload?.status === 'MODEL_NOT_CONFIGURED') {
      const box = document.getElementById('validation-error');
      box.innerHTML = `
        <strong>Model Not Configured:</strong> ${window.AgroCareUI.escapeHtml(err.message)}
        <pre style="white-space:pre-wrap; margin:0.5rem 0 0; font-size:0.85rem;">${window.AgroCareUI.escapeHtml(
          err.payload.setup_instructions || ''
        )}</pre>
      `;
      box.classList.remove('hidden');
    } else {
      showValidationError(err.message);
    }
  } finally {
    analyzeBtn.disabled = false;
    loadingBox.classList.add('hidden');
  }
}
