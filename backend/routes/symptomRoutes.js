const express = require('express');
const symptomController = require('../controllers/symptomController');
const { optionalAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/', optionalAuth, symptomController.listSymptoms);
router.post('/check', optionalAuth, symptomController.checkSymptoms);

module.exports = router;
