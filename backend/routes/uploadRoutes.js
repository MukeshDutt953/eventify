const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const upload = require('../middleware/upload');
const { uploadBuffer, isConfigured } = require('../utils/cloudinary');

router.post('/image', protect, upload.single('image'), async (req, res, next) => {
  try {
    if (!isConfigured()) {
      return res.status(503).json({
        success: false,
        message: 'Image upload is not configured on the server (Cloudinary keys missing).',
      });
    }
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No image file provided' });
    }
    const folder = req.query.folder === 'logos' ? 'logos' : 'events';
    const result = await uploadBuffer(req.file.buffer, folder);
    res.status(201).json({ success: true, url: result.secure_url });
  } catch (err) {
    next(err);
  }
});

module.exports = router;