const { body } = require('express-validator');

exports.profileRules = [
  body('name').trim().notEmpty().withMessage('Organization name is required').isLength({ max: 120 }),
  body('phone')
    .trim()
    .matches(/^\+?[0-9]{10,13}$/)
    .withMessage('Enter a valid phone number'),
  body('description').optional().isLength({ max: 1000 }).withMessage('Description is too long'),
  body('logo').optional({ values: 'falsy' }).isURL().withMessage('Invalid logo URL'),
];