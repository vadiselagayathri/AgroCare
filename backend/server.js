const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');

const env = require('./config/env');
const defaultDb = require('./config/db');
const defaultAiService = require('./services/aiService');
const { UPLOAD_ROOT } = require('./middleware/upload');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

const authRoutes = require('./routes/authRoutes');
const cropRoutes = require('./routes/cropRoutes');
const diseaseRoutes = require('./routes/diseaseRoutes');
const detectionRoutes = require('./routes/detectionRoutes');
const symptomRoutes = require('./routes/symptomRoutes');
const recommendationRoutes = require('./routes/recommendationRoutes');
const historyRoutes = require('./routes/historyRoutes');
const adminRoutes = require('./routes/adminRoutes');

function createApp(deps = {}) {
  const app = express();
  const db = deps.db || defaultDb;
  const aiService = deps.aiService || defaultAiService;

  app.locals.db = db;
  app.locals.aiService = aiService;

  app.use(
    helmet({
      contentSecurityPolicy: false, // Allow inline SVG / local assets smoothly
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  app.use(
    cors({
      origin: env.nodeEnv === 'production' ? env.frontendUrl : true,
      credentials: true,
    })
  );

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true }));

  // Serve uploaded plant images
  app.use('/uploads', express.static(UPLOAD_ROOT));

  // Health check endpoint
  app.get('/api/health', async (_req, res) => {
    let dbConnected = false;
    try {
      await db.query('SELECT 1 AS ok');
      dbConnected = true;
    } catch (_err) {
      dbConnected = false;
    }
    const aiHealth = await aiService.checkAiHealth();
    return res.status(200).json({
      success: true,
      service: 'AgroCare Backend API',
      database_connected: dbConnected,
      ai_service: aiHealth,
    });
  });

  // REST API Routes
  app.use('/api/auth', authRoutes);
  app.use('/api/crops', cropRoutes);
  app.use('/api/diseases', diseaseRoutes);
  app.use('/api/detection', detectionRoutes);
  app.use('/api/symptoms', symptomRoutes);
  app.use('/api/recommendations', recommendationRoutes);
  app.use('/api/history', historyRoutes);
  app.use('/api/admin', adminRoutes);

  // Serve Frontend Static Files
  const frontendDir = path.resolve(__dirname, '..', 'frontend');
  app.use(express.static(frontendDir));

  app.use('/api', notFoundHandler);
  app.use(errorHandler);

  return app;
}

if (require.main === module) {
  const app = createApp();
  app.listen(env.port, () => {
    console.log(`[AgroCare Backend] Server running at http://localhost:${env.port}`);
  });
}

module.exports = { createApp };
