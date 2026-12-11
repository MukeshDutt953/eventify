const { body } = require('express-validator');

exports.ticketRules = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Ticket name is required')
    .isLength({ max: 80 })
    .withMessage('Ticket name is too long'),
  body('description')
    .optional()
    .isLength({ max: 500 })
    .withMessage('Description is too long'),
  body('capacity')
    .isInt({ min: 0 })
    .withMessage('Capacity must be a whole number, 0 or more')
    .toInt(),
  body('isActive').optional().isBoolean().withMessage('isActive must be true or false').toBoolean(),
];