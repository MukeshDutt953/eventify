const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { profileRules } = require('../validators/orgValidators');
const { getProfile, updateProfile } = require('../controllers/organizationController');

router.use(protect);
router.get('/profile', getProfile);
router.put('/profile', profileRules, validate, updateProfile);

module.exports = router;