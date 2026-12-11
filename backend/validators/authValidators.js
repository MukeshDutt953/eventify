const { body } = require('express-validator');

exports.registerRules = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Organization name is required')
    .isLength({ max: 120 })
    .withMessage('Organization name is too long'),
  body('email').trim().isEmail().withMessage('Enter a valid email'),
  body('phone')
    .trim()
    .matches(/^\+?[0-9]{10,13}$/)
    .withMessage('Enter a valid phone number (10 to 13 digits)'),
  body('password')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters'),
  body('confirmPassword').custom((value, { req }) => {
    if (value !== req.body.password) {
      throw new Error('Passwords do not match');
    }
    return true;
  }),
];

exports.loginRules = [
  body('email').trim().isEmail().withMessage('Enter a valid email'),
  body('password').notEmpty().withMessage('Password is required'),
];