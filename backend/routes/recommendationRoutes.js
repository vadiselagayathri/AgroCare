const express = require('express');
const recommendationController = require('../controllers/recommendationController');
const { optionalAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/:diseaseId', optionalAuth, recommendationController.getRecommendationsByDisease);

module.exports = router;
