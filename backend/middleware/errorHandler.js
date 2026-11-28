const multer = require('multer');
const env = require('../config/env');

function notFoundHandler(req, res) {
  return res.status(404).json({
    success: false,
    error: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

function errorHandler(err, _req, res, _next) {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        error: `Image file is too large. Maximum allowed size is ${env.maxFileSizeMb} MB.`,
      });
    }
    return res.status(400).json({
      success: false,
      error: `Upload error: ${err.message}`,
    });
  }

  if (err.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({
      success: false,
      error: 'A record with the same unique identifier already exists.',
    });
  }

  const statusCode = err.statusCode || 500;
  const safeMessage =
    statusCode >= 500 && env.nodeEnv === 'production'
      ? 'An internal server error occurred. Please try again later.'
      : err.message || 'Internal server error.';

  if (statusCode >= 500) {
    console.error('[AgroCare Error]', err);
  }

  const payload = {
    success: false,
    error: safeMessage,
  };
  if (err.details) {
    payload.details = err.details;
  }
  return res.status(statusCode).json(payload);
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
