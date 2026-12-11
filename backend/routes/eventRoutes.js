const express = require('express');
const router = express.Router();

const { protect } = require('../middleware/auth');
const { loadOwnEvent } = require('../middleware/ownership');
const validate = require('../middleware/validate');
const { eventRules } = require('../validators/eventValidators');
const { ticketRules } = require('../validators/ticketValidators');

const ctrl = require('../controllers/eventController');
const landing = require('../controllers/landingController');
const form = require('../controllers/formController');
const tickets = require('../controllers/ticketController');
const regs = require('../controllers/registrationController');

router.use(protect);

router.route('/').post(eventRules, validate, ctrl.createEvent).get(ctrl.getEvents);

router
  .route('/:id')
  .get(loadOwnEvent, ctrl.getEvent)
  .put(loadOwnEvent, eventRules, validate, ctrl.updateEvent)
  .delete(loadOwnEvent, ctrl.deleteEvent);

router.patch('/:id/publish', loadOwnEvent, ctrl.publishEvent);
router.patch('/:id/unpublish', loadOwnEvent, ctrl.unpublishEvent);
router.patch('/:id/close-registration', loadOwnEvent, ctrl.closeRegistration);
router.patch('/:id/reopen-registration', loadOwnEvent, ctrl.reopenRegistration);
router.patch('/:id/cancel', loadOwnEvent, ctrl.cancelEvent);

// Landing page
router.get('/:id/landing-page', loadOwnEvent, landing.getLandingPage);
router.put('/:id/landing-page', loadOwnEvent, landing.saveLandingPage);

// Registration form
router.get('/:id/registration-form', loadOwnEvent, form.getForm);
router.put('/:id/registration-form', loadOwnEvent, form.saveForm);

// Tickets
router.get('/:id/tickets', loadOwnEvent, tickets.getTickets);
router.post('/:id/tickets', loadOwnEvent, ticketRules, validate, tickets.createTicket);
router.put('/:id/tickets/:ticketId', loadOwnEvent, ticketRules, validate, tickets.updateTicket);
router.delete('/:id/tickets/:ticketId', loadOwnEvent, tickets.deleteTicket);

// Participants and stats
router.get('/:id/stats', loadOwnEvent, regs.getEventStats);
router.get('/:id/registrations/export', loadOwnEvent, regs.exportRegistrations);
router.get('/:id/registrations', loadOwnEvent, regs.getRegistrations);
router.get('/:id/registrations/:registrationId', loadOwnEvent, regs.getRegistration);

module.exports = router;