const express = require('express');
const cropController = require('../controllers/cropController');
const { optionalAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/', optionalAuth, cropController.listCrops);
router.get('/:id', optionalAuth, cropController.getCropById);

module.exports = router;
