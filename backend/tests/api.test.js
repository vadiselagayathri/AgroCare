const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { createApp } = require('../server');

// Minimal valid 1x1 PNG buffer (with PNG magic bytes)
const VALID_PNG_BYTES = Buffer.from(
  '89504e470d0a1a0a0000000d4948445200000001000000010802000000907753de0000000c4944415408d763f8cfc000000301010018dd8db00000000049454e44ae426082',
  'hex'
);

function createMockDb() {
  const users = [];
  const crops = [
    { id: 1, crop_name: 'Tomato', description: 'Solanaceous crop' },
  ];
  const diseases = [
    {
      id: 1,
      crop_id: 1,
      disease_name: 'Tomato Early Blight',
      model_label: 'Tomato___Early_blight',
      description: 'Concentric dark spots on lower leaves.',
      causes: 'Alternaria solani fungus',
      prevention: 'Crop rotation and mulching',
      is_healthy: 0,
    },
  ];
  const symptoms = [
    { id: 1, symptom_name: 'Concentric target-like brown/black leaf spots' },
  ];
  const diseaseSymptoms = [{ disease_id: 1, symptom_id: 1 }];
  const recommendations = [
    { id: 1, disease_id: 1, recommendation_text: 'Remove affected lower leaves.', language: 'en' },
    { id: 2, disease_id: 1, recommendation_text: 'కింది వ్యాధిగ్రస్త ఆకులను తొలగించండి.', language: 'te' },
  ];
  const translations = [
    {
      entity_type: 'disease',
      entity_id: 1,
      language_code: 'te',
      translated_name: 'టమాటా ముందస్తు ఆకు మాడు తెగులు',
      translated_description: 'కింది ఆకులపై వలయాల మచ్చలు.',
      translated_causes: 'ఆల్టర్నేరియా శిలీంధ్రం.',
      translated_prevention: 'పంట మార్పిడి.',
    },
  ];
  const history = [];
  let nextUserId = 1;
  let nextDiseaseId = 2;
  let nextHistoryId = 1;

  return {
    users,
    history,
    async query(sql, params = []) {
      const s = sql.replace(/\s+/g, ' ').trim();

      if (s === 'SELECT 1 AS ok') return [{ ok: 1 }];

      // Auth queries
      if (s.startsWith('SELECT id, email, mobile FROM users WHERE email = ? OR mobile = ?')) {
        return users.filter((u) => u.email === params[0] || u.mobile === params[1]);
      }
      if (s.startsWith('INSERT INTO users')) {
        const user = {
          id: nextUserId++,
          full_name: params[0],
          email: params[1],
          mobile: params[2],
          password_hash: params[3],
          preferred_language: params[4],
          role: 'farmer',
          created_at: new Date().toISOString(),
        };
        users.push(user);
        return { insertId: user.id };
      }
      if (s.includes('FROM users WHERE id = ?')) {
        return users.filter((u) => u.id === params[0]);
      }
      if (s.includes('FROM users WHERE email = ? OR mobile = ?')) {
        return users.filter((u) => u.email === params[0] || u.mobile === params[1]);
      }
      if (s.startsWith('SELECT COUNT(*) AS total_analyses FROM analysis_history')) {
        return [{ total_analyses: history.filter((h) => h.user_id === params[0]).length }];
      }
      if (s.startsWith('UPDATE users SET preferred_language = ?')) {
        const u = users.find((x) => x.id === params[1]);
        if (u) u.preferred_language = params[0];
        return { affectedRows: u ? 1 : 0 };
      }

      // Crops
      if (s.includes('FROM crops c') && s.includes('GROUP BY c.id')) {
        return crops.map((c) => ({
          id: c.id,
          crop_name: c.crop_name,
          english_name: c.crop_name,
          description: c.description,
          disease_count: diseases.filter((d) => d.crop_id === c.id).length,
        }));
      }

      // Diseases list
      if (s.includes('FROM diseases d INNER JOIN crops c') && !s.includes('WHERE d.id = ?') && !s.includes('WHERE d.model_label = ?')) {
        const lang = params[0];
        return diseases.map((d) => {
          const c = crops.find((x) => x.id === d.crop_id);
          const tr = translations.find((t) => t.entity_type === 'disease' && t.entity_id === d.id && t.language_code === lang);
          return {
            ...d,
            crop_name: c?.crop_name || 'Tomato',
            english_crop_name: c?.crop_name || 'Tomato',
            disease_name: tr?.translated_name || d.disease_name,
            english_disease_name: d.disease_name,
            description: tr?.translated_description || d.description,
          };
        });
      }

      // Disease by model_label or name
      if (s.includes('WHERE d.model_label = ? OR LOWER(d.disease_name) = LOWER(?)')) {
        const [lang, _lang2, label, name] = params;
        const found = diseases.find(
          (d) => d.model_label === label || d.disease_name.toLowerCase() === String(name).toLowerCase()
        );
        if (!found) return [];
        const tr = translations.find((t) => t.entity_type === 'disease' && t.entity_id === found.id && t.language_code === lang);
        return [
          {
            ...found,
            crop_name: 'Tomato',
            english_disease_name: found.disease_name,
            disease_name: tr?.translated_name || found.disease_name,
            description: tr?.translated_description || found.description,
            causes: tr?.translated_causes || found.causes,
            prevention: tr?.translated_prevention || found.prevention,
          },
        ];
      }

      // Disease by ID
      if (s.includes('FROM diseases d INNER JOIN crops c') && s.includes('WHERE d.id = ?')) {
        const d = diseases.find((x) => x.id === params[2]);
        return d ? [{ ...d, crop_name: 'Tomato', english_disease_name: d.disease_name }] : [];
      }

      // Disease bundle symptoms & recommendations
      if (s.includes('FROM disease_symptoms ds')) {
        const diseaseId = params[1];
        return diseaseSymptoms
          .filter((ds) => ds.disease_id === diseaseId)
          .map((ds) => symptoms.find((sym) => sym.id === ds.symptom_id))
          .filter(Boolean);
      }
      if (s.includes('FROM recommendations')) {
        const [diseaseId, lang] = params;
        return recommendations.filter((r) => r.disease_id === diseaseId && (r.language === lang || r.language === 'en'));
      }

      // Symptoms
      if (s.includes('FROM symptoms s')) {
        return symptoms;
      }

      // Symptom check diseases
      if (s.includes('WHERE d.crop_id = ?')) {
        return diseases.filter((d) => d.crop_id === params[2]).map((d) => ({ ...d, crop_name: 'Tomato' }));
      }

      // Analysis history
      if (s.startsWith('INSERT INTO analysis_history')) {
        const row = {
          id: nextHistoryId++,
          user_id: params[0],
          crop_id: params.length === 2 ? null : params[1],
          disease_id: params.length === 2 ? null : params[2],
          image_path: params.length === 2 ? params[1] : params[3],
          confidence_score: params.length === 2 ? null : params[4],
          prediction_status: params.length === 2 ? 'MODEL_NOT_CONFIGURED' : params[5],
          raw_predicted_label: params.length === 2 ? null : params[6],
          created_at: new Date().toISOString(),
        };
        history.push(row);
        return { insertId: row.id };
      }
      if (s.includes('FROM analysis_history ah') && s.includes('WHERE ah.user_id = ?')) {
        return history
          .filter((h) => h.user_id === params[2])
          .map((h) => ({ ...h, crop_name: 'Tomato', disease_name: 'Tomato Early Blight' }));
      }
      if (s.includes('FROM analysis_history ah') && s.includes('WHERE ah.id = ? AND ah.user_id = ?')) {
        const h = history.find((x) => x.id === params[1] && x.user_id === params[2]);
        return h ? [{ ...h, crop_name: 'Tomato' }] : [];
      }

      // Admin actions
      if (s.startsWith('INSERT INTO diseases')) {
        const d = {
          id: nextDiseaseId++,
          crop_id: params[0],
          disease_name: params[1],
          model_label: params[2],
          description: params[3],
          causes: params[4],
          prevention: params[5],
          is_healthy: params[6],
        };
        diseases.push(d);
        return { insertId: d.id };
      }
      if (s.startsWith('DELETE FROM diseases WHERE id = ?')) {
        const idx = diseases.findIndex((d) => d.id === params[0]);
        if (idx === -1) return { affectedRows: 0 };
        diseases.splice(idx, 1);
        return { affectedRows: 1 };
      }

      return [];
    },
  };
}

async function startTestServer(aiServiceMock) {
  const db = createMockDb();
  const app = createApp({ db, aiService: aiServiceMock });
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  return {
    server,
    db,
    baseUrl: `http://127.0.0.1:${addr.port}`,
  };
}

test('End-to-end auth, RBAC, multilingual diseases, symptom check, upload validation, and history isolation', async () => {
  let aiMode = 'PREDICTED';
  const aiMock = {
    async checkAiHealth() {
      return { reachable: true, model_loaded: aiMode !== 'MODEL_NOT_CONFIGURED' };
    },
    async predictPlantDisease() {
      if (aiMode === 'MODEL_NOT_CONFIGURED') {
        return {
          status: 'MODEL_NOT_CONFIGURED',
          message: 'Model file missing',
          setup_instructions: 'Train model with train.py',
        };
      }
      return {
        status: 'PREDICTED',
        predicted_class: 'Tomato___Early_blight',
        crop_name: 'Tomato',
        disease_name: 'Tomato Early Blight',
        confidence_score: 0.91,
        top_predictions: [{ class_label: 'Tomato___Early_blight', crop_name: 'Tomato', disease_name: 'Tomato Early Blight', confidence_score: 0.91 }],
      };
    },
  };

  const { server, db, baseUrl } = await startTestServer(aiMock);

  try {
    // 1. Farmer registration
    const regRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        full_name: 'Ramesh Rao',
        email: 'ramesh@farm.in',
        mobile: '9876543210',
        password: 'Password123',
        confirm_password: 'Password123',
        preferred_language: 'te',
      }),
    });
    assert.equal(regRes.status, 201);
    const regData = await regRes.json();
    assert.ok(regData.token);
    assert.equal(regData.user.role, 'farmer');
    assert.equal(regData.user.preferred_language, 'te');

    // Verify password is hashed in DB (not plain text)
    assert.notEqual(db.users[0].password_hash, 'Password123');
    assert.ok(db.users[0].password_hash.startsWith('$2'));

    // 2. Farmer login using mobile number
    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: '9876543210', password: 'Password123' }),
    });
    assert.equal(loginRes.status, 200);
    const { token: farmerToken } = await loginRes.json();

    // 3. Farmer cannot access admin route (RBAC)
    const forbiddenAdmin = await fetch(`${baseUrl}/api/admin/diseases`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${farmerToken}`,
      },
      body: JSON.stringify({}),
    });
    assert.equal(forbiddenAdmin.status, 403);

    // 4. Multilingual disease retrieval (Telugu)
    const disTe = await fetch(`${baseUrl}/api/diseases?lang=te`);
    assert.equal(disTe.status, 200);
    const disTeJson = await disTe.json();
    assert.equal(disTeJson.diseases[0].disease_name, 'టమాటా ముందస్తు ఆకు మాడు తెగులు');

    // 5. Manual symptom check
    const symRes = await fetch(`${baseUrl}/api/symptoms/check`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ crop_id: 1, symptom_ids: [1], language: 'te' }),
    });
    assert.equal(symRes.status, 200);
    const symJson = await symRes.json();
    assert.equal(symJson.matches.length, 1);
    assert.ok(symJson.disclaimer);

    // 6. Reject invalid image (spoofed PNG header)
    const badForm = new FormData();
    badForm.append('image', new Blob(['not a real image'], { type: 'image/png' }), 'fake.png');
    const badUpload = await fetch(`${baseUrl}/api/detection/analyze`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${farmerToken}` },
      body: badForm,
    });
    assert.equal(badUpload.status, 400);

    // 7. Valid image when AI model is NOT configured returns 503 honestly
    aiMode = 'MODEL_NOT_CONFIGURED';
    const unconfForm = new FormData();
    unconfForm.append('image', new Blob([VALID_PNG_BYTES], { type: 'image/png' }), 'leaf.png');
    const unconfRes = await fetch(`${baseUrl}/api/detection/analyze`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${farmerToken}` },
      body: unconfForm,
    });
    assert.equal(unconfRes.status, 503);
    const unconfJson = await unconfRes.json();
    assert.equal(unconfJson.status, 'MODEL_NOT_CONFIGURED');

    // 8. Valid image when AI model predicts disease -> returns localized DB data + saves history
    aiMode = 'PREDICTED';
    const okForm = new FormData();
    okForm.append('image', new Blob([VALID_PNG_BYTES], { type: 'image/png' }), 'leaf.png');
    const okRes = await fetch(`${baseUrl}/api/detection/analyze?lang=te`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${farmerToken}` },
      body: okForm,
    });
    assert.equal(okRes.status, 200);
    const okJson = await okRes.json();
    assert.equal(okJson.status, 'PREDICTED');
    assert.equal(okJson.confidence_score, 0.91);
    assert.equal(okJson.disease.disease_name, 'టమాటా ముందస్తు ఆకు మాడు తెగులు');

    // 9. History isolation: another farmer cannot view farmer 1's analysis
    const farmer2Reg = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        full_name: 'Sita Devi',
        email: 'sita@farm.in',
        mobile: '9876500000',
        password: 'Password123',
        confirm_password: 'Password123',
        preferred_language: 'hi',
      }),
    });
    const { token: farmer2Token } = await farmer2Reg.json();
    const otherHist = await fetch(`${baseUrl}/api/history/${okJson.analysis_id}`, {
      headers: { Authorization: `Bearer ${farmer2Token}` },
    });
    assert.equal(otherHist.status, 404);

    // 10. Admin authentication & disease management
    // Promote user 1 in mock DB and re-login
    db.users[0].role = 'admin';
    const adminLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: 'ramesh@farm.in', password: 'Password123' }),
    });
    const { token: adminToken } = await adminLogin.json();

    const createDis = await fetch(`${baseUrl}/api/admin/diseases`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        crop_id: 1,
        disease_name: 'Tomato Septoria Leaf Spot',
        description: 'Small circular spots with dark borders.',
        causes: 'Septoria lycopersici',
        prevention: 'Sanitation and staking',
      }),
    });
    assert.equal(createDis.status, 201);
    const createdDisJson = await createDis.json();

    const delDis = await fetch(`${baseUrl}/api/admin/diseases/${createdDisJson.disease_id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(delDis.status, 200);
  } finally {
    // Cleanup any uploaded test images in backend/uploads
    for (const h of db.history) {
      const filePath = path.resolve(__dirname, '..', h.image_path.replace(/^\/+/, ''));
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    }
    server.close();
  }
});
