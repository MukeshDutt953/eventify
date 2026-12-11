const express = require('express');
const { rateLimit } = require('express-rate-limit');
const router = express.Router();
const { getPublicEvent, registerForEvent } = require('../controllers/publicController');

const registerLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many attempts. Please try again later.' },
});

router.get('/events/:slug', getPublicEvent);
router.post('/events/:slug/register', registerLimiter, registerForEvent);

module.exports = router;