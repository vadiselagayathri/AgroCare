const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const env = require('../config/env');

const UPLOAD_ROOT = path.resolve(__dirname, '..', env.uploadDir);
if (!fs.existsSync(UPLOAD_ROOT)) {
  fs.mkdirSync(UPLOAD_ROOT, { recursive: true });
}

const ALLOWED_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png']);
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png']);
const MAX_BYTES = env.maxFileSizeMb * 1024 * 1024;

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, UPLOAD_ROOT);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const safeExt = ALLOWED_EXTENSIONS.has(ext) ? ext : '.jpg';
    cb(null, `${Date.now()}-${crypto.randomUUID()}${safeExt}`);
  },
});

function fileFilter(_req, file, cb) {
  const ext = path.extname(file.originalname || '').toLowerCase();
  const mime = (file.mimetype || '').toLowerCase();

  if (!ALLOWED_EXTENSIONS.has(ext) || !ALLOWED_MIME_TYPES.has(mime)) {
    const err = new Error('Invalid file type. Only JPG, JPEG, and PNG plant images are allowed.');
    err.statusCode = 400;
    return cb(err, false);
  }
  return cb(null, true);
}

const uploadPlantImage = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_BYTES,
    files: 1,
  },
});

function hasValidImageMagicBytes(filePath) {
  const fd = fs.openSync(filePath, 'r');
  try {
    const header = Buffer.alloc(8);
    const bytesRead = fs.readSync(fd, header, 0, 8, 0);
    if (bytesRead < 4) return false;

    // JPEG magic bytes: FF D8 FF
    const isJpeg = header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff;
    // PNG magic bytes: 89 50 4E 47 0D 0A 1A 0A
    const isPng =
      bytesRead >= 8 &&
      header[0] === 0x89 &&
      header[1] === 0x50 &&
      header[2] === 0x4e &&
      header[3] === 0x47 &&
      header[4] === 0x0d &&
      header[5] === 0x0a &&
      header[6] === 0x1a &&
      header[7] === 0x0a;

    return isJpeg || isPng;
  } finally {
    fs.closeSync(fd);
  }
}

function verifyUploadedImage(req, res, next) {
  if (!req.file) {
    return res.status(400).json({
      success: false,
      error: 'Please select a plant leaf image (JPG, JPEG, or PNG) to analyze.',
    });
  }

  try {
    if (!hasValidImageMagicBytes(req.file.path)) {
      fs.unlink(req.file.path, () => {});
      return res.status(400).json({
        success: false,
        error: 'Uploaded file does not match valid JPEG or PNG image signature.',
      });
    }
    return next();
  } catch (err) {
    fs.unlink(req.file.path, () => {});
    return next(err);
  }
}

module.exports = {
  UPLOAD_ROOT,
  uploadPlantImage,
  verifyUploadedImage,
  hasValidImageMagicBytes,
};
