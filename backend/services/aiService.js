const fs = require('fs');
const path = require('path');
const { Blob } = require('buffer');
const env = require('../config/env');

async function predictPlantDisease(filePath, originalName, mimetype) {
  const fileBuffer = await fs.promises.readFile(filePath);
  const formData = new FormData();
  const blob = new Blob([fileBuffer], { type: mimetype || 'image/jpeg' });
  formData.append('image', blob, path.basename(originalName || 'leaf.jpg'));

  let response;
  try {
    response = await fetch(`${env.aiServiceUrl}/predict`, {
      method: 'POST',
      body: formData,
      signal: AbortSignal.timeout(env.aiTimeoutMs),
    });
  } catch (err) {
    const isTimeout = err.name === 'TimeoutError' || err.name === 'AbortError';
    return {
      status: 'MODEL_NOT_CONFIGURED',
      service_unavailable: true,
      message: isTimeout
        ? 'Python AI prediction service timed out. Please ensure ai-model/app.py is running smoothly.'
        : `Python AI prediction service is unreachable at ${env.aiServiceUrl}. Start it with "python app.py" inside ai-model/ and ensure the trained model is present.`,
      setup_instructions:
        '1. Train the MobileNetV2 model with "python ai-model/train.py" (or Google Colab).\n2. Place the saved .keras model in ai-model/model/agrocare_mobilenetv2.keras.\n3. Run "python ai-model/app.py".',
    };
  }

  let data;
  try {
    data = await response.json();
  } catch (_err) {
    const err = new Error('Unexpected non-JSON response from Python AI service.');
    err.statusCode = 502;
    throw err;
  }

  if (response.status === 400) {
    const err = new Error(data.message || 'Uploaded image failed AI service validation.');
    err.statusCode = 400;
    throw err;
  }

  if (response.status === 503 || data.status === 'MODEL_NOT_CONFIGURED') {
    return {
      status: 'MODEL_NOT_CONFIGURED',
      service_unavailable: false,
      message:
        data.message ||
        'Trained AI model is not loaded in the Python service yet. Real predictions cannot be made until a trained model is provided.',
      setup_instructions:
        '1. Download the PlantVillage dataset into ai-model/dataset/.\n2. Run "python ai-model/train.py" (or train on Google Colab).\n3. Restart "python ai-model/app.py".',
      image_quality: data.image_quality || null,
    };
  }

  if (!response.ok) {
    const err = new Error(data.message || 'AI service returned an unexpected error.');
    err.statusCode = 502;
    throw err;
  }

  return data;
}

async function checkAiHealth() {
  try {
    const response = await fetch(`${env.aiServiceUrl}/health`, {
      signal: AbortSignal.timeout(4000),
    });
    if (!response.ok) {
      return { reachable: false, model_loaded: false };
    }
    const data = await response.json();
    return { reachable: true, ...data };
  } catch (_err) {
    return { reachable: false, model_loaded: false };
  }
}

module.exports = {
  predictPlantDisease,
  checkAiHealth,
};
