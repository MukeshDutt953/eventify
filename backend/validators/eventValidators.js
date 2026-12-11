const { body } = require('express-validator');

const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/;

exports.eventRules = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Event name is required')
    .isLength({ max: 150 })
    .withMessage('Event name is too long'),
  body('description').trim().notEmpty().withMessage('Description is required'),
  body('category').trim().notEmpty().withMessage('Category is required'),
  body('date').isISO8601().withMessage('Enter a valid event date'),
  body('startTime').matches(timeRegex).withMessage('Enter a valid start time'),
  body('endTime')
    .matches(timeRegex)
    .withMessage('Enter a valid end time')
    .custom((value, { req }) => {
      if (value <= req.body.startTime) {
        throw new Error('End time must be after start time');
      }
      return true;
    }),
  body('eventType')
    .isIn(['online', 'offline'])
    .withMessage('Event type must be online or offline'),
  body('venue').trim().notEmpty().withMessage('Venue / location is required'),
  body('organizerName').trim().notEmpty().withMessage('Organizer name is required'),
  body('contactEmail').trim().isEmail().withMessage('Enter a valid contact email'),
  body('contactPhone')
    .trim()
    .matches(/^\+?[0-9]{10,13}$/)
    .withMessage('Enter a valid contact phone (10 to 13 digits)'),
  body('registrationStart')
    .isISO8601()
    .withMessage('Enter a valid registration start date'),
  body('registrationEnd')
    .isISO8601()
    .withMessage('Enter a valid registration end date')
    .custom((value, { req }) => {
      if (new Date(value) < new Date(req.body.registrationStart)) {
        throw new Error('Registration end date cannot be before the start date');
      }
      return true;
    }),
  body('maxCapacity')
    .isInt({ min: 1 })
    .withMessage('Capacity must be a whole number of at least 1')
    .toInt(),
  body('banner').optional({ values: 'falsy' }).isURL().withMessage('Invalid banner URL'),
  body('logo').optional({ values: 'falsy' }).isURL().withMessage('Invalid logo URL'),
];