const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const {
  getStats,
  getRecentRegistrations,
} = require('../controllers/dashboardController');

router.use(protect);
router.get('/stats', getStats);
router.get('/recent-registrations', getRecentRegistrations);

module.exports = router;