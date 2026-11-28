const express = require('express');
const detectionController = require('../controllers/detectionController');
const { authenticateToken } = require('../middleware/auth');
const { uploadPlantImage, verifyUploadedImage } = require('../middleware/upload');

const router = express.Router();

router.post(
  '/analyze',
  authenticateToken,
  uploadPlantImage.single('image'),
  verifyUploadedImage,
  detectionController.analyzeImage
);

module.exports = router;
