const express = require('express');
const diseaseController = require('../controllers/diseaseController');
const { optionalAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/', optionalAuth, diseaseController.listDiseases);
router.get('/:id', optionalAuth, diseaseController.getDiseaseById);

module.exports = router;
