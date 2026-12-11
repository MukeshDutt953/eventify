const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const Organization = require('../models/Organization');

const isProd = process.env.NODE_ENV === 'production';

const baseCookie = {
  httpOnly: true,
  secure: isProd,
  sameSite: isProd ? 'none' : 'lax',
};

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

const publicOrg = (org) => ({
  id: org._id,
  name: org.name,
  email: org.email,
  phone: org.phone,
  logo: org.logo,
  description: org.description,
});

exports.register = async (req, res, next) => {
  try {
    const { name, email, phone, password } = req.body;

    const exists = await Organization.findOne({ email: email.toLowerCase() });
    if (exists) {
      return res.status(409).json({
        success: false,
        message: 'An organization with this email already exists',
      });
    }

    const hashed = await bcrypt.hash(password, 12);
    const org = await Organization.create({
      name,
      email,
      phone,
      password: hashed,
    });

    res.status(201).json({
      success: true,
      message: 'Registration successful. Please log in.',
      organization: publicOrg(org),
    });
  } catch (err) {
    next(err);
  }
};

exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const org = await Organization.findOne({
      email: email.toLowerCase(),
    }).select('+password');

    if (!org) {
      return res
        .status(401)
        .json({ success: false, message: 'Invalid email or password' });
    }

    const match = await bcrypt.compare(password, org.password);
    if (!match) {
      return res
        .status(401)
        .json({ success: false, message: 'Invalid email or password' });
    }

    if (!org.isActive) {
      return res
        .status(403)
        .json({ success: false, message: 'Your account is inactive' });
    }

    const token = signToken(org._id);
    res.cookie('token', token, {
      ...baseCookie,
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.json({
      success: true,
      message: 'Login successful',
      organization: publicOrg(org),
    });
  } catch (err) {
    next(err);
  }
};

exports.logout = (req, res) => {
  res.clearCookie('token', baseCookie);
  res.json({ success: true, message: 'Logged out' });
};

exports.getMe = (req, res) => {
  res.json({ success: true, organization: publicOrg(req.org) });
};