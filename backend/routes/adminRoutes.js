const express = require('express');
const adminController = require('../controllers/adminController');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const router = express.Router();

router.use(authenticateToken, requireAdmin);

router.get('/stats', adminController.getStats);
router.get('/farmers', adminController.listFarmers);
router.post('/crops', adminController.createCrop);
router.put('/crops/:id', adminController.updateCrop);
router.post('/diseases', adminController.createDisease);
router.put('/diseases/:id', adminController.updateDisease);
router.delete('/diseases/:id', adminController.deleteDisease);
router.post('/symptoms', adminController.createSymptom);
router.post('/recommendations', adminController.addRecommendation);
router.post('/translations', adminController.upsertTranslation);

module.exports = router;
