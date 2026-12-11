const crypto = require('crypto');
const mongoose = require('mongoose');
const Event = require('../models/Event');
const RegistrationForm = require('../models/RegistrationForm');
const TicketCategory = require('../models/TicketCategory');
const Registration = require('../models/Registration');
const { getRegistrationState } = require('../utils/registrationState');
const { validateAnswers } = require('../utils/validateAnswers');
const { sendRegistrationEmail } = require('../utils/mailer');

const makeRegistrationId = (slug) => {
  const prefix = slug.replace(/[^a-z0-9]/gi, '').toUpperCase().slice(0, 8) || 'EVENT';
  const suffix = crypto.randomBytes(4).toString('hex').toUpperCase().slice(0, 6);
  return `${prefix}-${suffix}`;
};

exports.getPublicEvent = async (req, res, next) => {
  try {
    const event = await Event.findOne({
      slug: String(req.params.slug).toLowerCase(),
      status: 'published',
    })
      .populate('organization', 'name logo')
      .lean();

    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found' });
    }

    const [form, tickets] = await Promise.all([
      RegistrationForm.findOne({ event: event._id }).lean(),
      TicketCategory.find({ event: event._id, isActive: true })
        .sort({ createdAt: 1 })
        .lean(),
    ]);

    const seatsRemaining = Math.max(event.maxCapacity - event.registrationCount, 0);
    const lp = event.landingPage || {};
    const sections = (lp.sections || [])
      .filter((s) => s.enabled)
      .sort((a, b) => a.order - b.order);

    res.json({
      success: true,
      event: {
        name: event.name,
        slug: event.slug,
        description: event.description,
        category: event.category,
        date: event.date,
        startTime: event.startTime,
        endTime: event.endTime,
        eventType: event.eventType,
        venue: event.venue,
        organizerName: event.organizerName,
        contactEmail: event.contactEmail,
        contactPhone: event.contactPhone,
        banner: event.banner,
        logo: event.logo,
        registrationStart: event.registrationStart,
        registrationEnd: event.registrationEnd,
        seatsRemaining,
      },
      organization: {
        name: event.organization ? event.organization.name : '',
        logo: event.organization ? event.organization.logo : '',
      },
      landingPage: { theme: lp.theme, sections },
      form: {
        fields: form ? [...form.fields].sort((a, b) => a.order - b.order) : [],
      },
      tickets: tickets.map((t) => {
        const left = Math.max(t.capacity - t.registeredCount, 0);
        const availableSeats = Math.min(left, seatsRemaining);
        return {
          id: t._id,
          name: t.name,
          description: t.description,
          availableSeats,
          soldOut: availableSeats === 0,
        };
      }),
      registration: getRegistrationState(event),
    });
  } catch (err) {
    next(err);
  }
};

exports.registerForEvent = async (req, res, next) => {
  let ticketReserved = false;
  let eventReserved = false;
  let ticketId = null;
  let eventId = null;

  // Undo the seat reservation if anything goes wrong afterwards
  const release = async () => {
    if (ticketReserved && ticketId) {
      await TicketCategory.updateOne({ _id: ticketId }, { $inc: { registeredCount: -1 } });
    }
    if (eventReserved && eventId) {
      await Event.updateOne({ _id: eventId }, { $inc: { registrationCount: -1 } });
    }
    ticketReserved = false;
    eventReserved = false;
  };

  try {
    const event = await Event.findOne({
      slug: String(req.params.slug).toLowerCase(),
      status: 'published',
    });
    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found' });
    }

    const state = getRegistrationState(event);
    if (!state.open) {
      return res.status(400).json({ success: false, message: state.message });
    }

    const form = await RegistrationForm.findOne({ event: event._id }).lean();
    if (!form || !form.saved || form.fields.length === 0) {
      return res
        .status(400)
        .json({ success: false, message: 'Registration form is not available' });
    }

    const { ticketCategoryId } = req.body;
    if (!mongoose.isValidObjectId(ticketCategoryId)) {
      return res
        .status(400)
        .json({ success: false, message: 'Please select a ticket category' });
    }

    const ticket = await TicketCategory.findOne({
      _id: ticketCategoryId,
      event: event._id,
    });
    if (!ticket || !ticket.isActive) {
      return res
        .status(400)
        .json({ success: false, message: 'Selected ticket category is not available' });
    }

    const { error, answers } = validateAnswers(form.fields, req.body.answers);
    if (error) return res.status(400).json({ success: false, message: error });

    const name = answers.fullName;
    const email = answers.email ? answers.email.toLowerCase() : '';
    if (!name || !email) {
      return res
        .status(400)
        .json({ success: false, message: 'Full name and email are required' });
    }
    const phoneField = form.fields.find((f) => f.type === 'phone');
    const phone = phoneField ? answers[phoneField.fieldId] || '' : '';

    // Duplicate policy: one registration per email per event
    const already = await Registration.exists({ event: event._id, email });
    if (already) {
      return res.status(409).json({
        success: false,
        message: 'This email is already registered for this event',
      });
    }

    // Reserve a seat in the ticket category (atomic: the increment only happens if a seat is free)
    ticketId = ticket._id;
    eventId = event._id;

    const reservedTicket = await TicketCategory.findOneAndUpdate(
      {
        _id: ticket._id,
        event: event._id,
        isActive: true,
        $expr: { $lt: ['$registeredCount', '$capacity'] },
      },
      { $inc: { registeredCount: 1 } },
      { new: true }
    );
    if (!reservedTicket) {
      return res.status(409).json({
        success: false,
        message: 'Sorry, this ticket category is sold out',
      });
    }
    ticketReserved = true;

    // Reserve a seat for the whole event (also atomic)
    const reservedEvent = await Event.findOneAndUpdate(
      {
        _id: event._id,
        status: 'published',
        registrationClosed: false,
        $expr: { $lt: ['$registrationCount', '$maxCapacity'] },
      },
      { $inc: { registrationCount: 1 } },
      { new: true }
    );
    if (!reservedEvent) {
      await release();
      return res.status(409).json({
        success: false,
        message: 'Sorry, the event is full or registration has just closed',
      });
    }
    eventReserved = true;

    let registration = null;
    for (let attempt = 0; attempt < 5; attempt += 1) {
      try {
        registration = await Registration.create({
          registrationId: makeRegistrationId(event.slug),
          event: event._id,
          organization: event.organization,
          ticketCategory: ticket._id,
          name,
          email,
          phone,
          answers,
          status: 'confirmed',
        });
        break;
      } catch (err) {
        if (err.code === 11000 && err.keyPattern && err.keyPattern.registrationId) {
          continue; // ID collision: generate another one
        }
        await release();
        if (err.code === 11000) {
          return res.status(409).json({
            success: false,
            message: 'This email is already registered for this event',
          });
        }
        throw err;
      }
    }

    if (!registration) {
      await release();
      return res.status(500).json({
        success: false,
        message: 'Could not generate a registration ID. Please try again.',
      });
    }

    // Registration saved: seats are now permanently counted
    ticketReserved = false;
    eventReserved = false;

    // Send the email in the background. A failure never breaks the registration.
    sendRegistrationEmail({
      to: email,
      name,
      eventName: event.name,
      registrationId: registration.registrationId,
      ticketName: ticket.name,
      date: `${new Date(event.date).toISOString().slice(0, 10)} ${event.startTime}`,
      venue: event.venue,
    }).catch((e) =>
      console.error(`[email] Failed to send to ${email}:`, e.message)
    );

    res.status(201).json({
      success: true,
      message: 'Registration successful',
      registration: {
        registrationId: registration.registrationId,
        name: registration.name,
        email: registration.email,
        eventName: event.name,
        ticketCategory: ticket.name,
        status: registration.status,
        registeredAt: registration.createdAt,
      },
    });
  } catch (err) {
    try {
      await release();
    } catch (e) {
      console.error('Failed to release seat reservation:', e.message);
    }
    next(err);
  }
};