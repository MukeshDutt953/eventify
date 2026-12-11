const jwt = require('jsonwebtoken');
const Organization = require('../models/Organization');

exports.protect = async (req, res, next) => {
  try {
    const token = req.cookies && req.cookies.token;
    if (!token) {
      return res
        .status(401)
        .json({ success: false, message: 'Not authenticated. Please log in.' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const org = await Organization.findById(decoded.id);

    if (!org) {
      return res
        .status(401)
        .json({ success: false, message: 'Account no longer exists.' });
    }
    if (!org.isActive) {
      return res
        .status(403)
        .json({ success: false, message: 'Your account is inactive.' });
    }

    req.org = org;
    next();
  } catch (err) {
    return res
      .status(401)
      .json({ success: false, message: 'Invalid or expired session.' });
  }
};