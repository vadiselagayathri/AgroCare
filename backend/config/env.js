const path = require('path');
const dotenv = require('dotenv');

// Load backend/.env first, then fallback to project root .env
dotenv.config({ path: path.resolve(__dirname, '..', '.env') });
dotenv.config({ path: path.resolve(__dirname, '..', '..', '.env') });

const env = {
  port: Number(process.env.PORT || 5000),
  nodeEnv: process.env.NODE_ENV || 'development',
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5000',
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'agrocare_db',
  },
  jwtSecret: process.env.JWT_SECRET || 'agrocare-dev-secret-change-in-production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  maxFileSizeMb: Number(process.env.MAX_FILE_SIZE_MB || 5),
  uploadDir: process.env.UPLOAD_DIR || 'uploads',
  aiServiceUrl: (process.env.AI_SERVICE_URL || 'http://127.0.0.1:8000').replace(/\/+$/, ''),
  aiTimeoutMs: Number(process.env.AI_REQUEST_TIMEOUT_MS || 45000),
  minConfidenceThreshold: Number(process.env.MIN_CONFIDENCE_THRESHOLD || 0.65),
};

if (env.nodeEnv === 'production' && (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32)) {
  throw new Error('JWT_SECRET must be set to a strong secret (>=32 chars) in production.');
}

module.exports = env;
