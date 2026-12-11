const Event = require('../models/Event');
const RegistrationForm = require('../models/RegistrationForm');
const TicketCategory = require('../models/TicketCategory');
const Registration = require('../models/Registration');
const generateUniqueSlug = require('../utils/generateSlug');
const pick = require('../utils/pick');

const EDITABLE = [
  'name',
  'description',
  'category',
  'date',
  'startTime',
  'endTime',
  'eventType',
  'venue',
  'organizerName',
  'contactEmail',
  'contactPhone',
  'registrationStart',
  'registrationEnd',
  'maxCapacity',
  'banner',
  'logo',
];

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const startOfToday = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};

exports.createEvent = async (req, res, next) => {
  try {
    const data = pick(req.body, EDITABLE);
    const slug = await generateUniqueSlug(data.name);

    const event = await Event.create({
      ...data,
      slug,
      organization: req.org._id, // always from the login cookie, never from the body
      status: 'draft',
    });

    res.status(201).json({
      success: true,
      message: 'Event created',
      eventId: event._id,
      event,
    });
  } catch (err) {
    next(err);
  }
};

exports.getEvents = async (req, res, next) => {
  try {
    const { search, status, when } = req.query;
    const filter = { organization: req.org._id };

    if (search) filter.name = { $regex: escapeRegex(String(search)), $options: 'i' };
    if (['draft', 'published', 'cancelled'].includes(status)) filter.status = status;

    const today = startOfToday();
    if (when === 'upcoming') filter.date = { $gte: today };
    if (when === 'past') filter.date = { $lt: today };

    const events = await Event.find(filter)
      .sort({ date: -1 })
      .select('-landingPage')
      .lean();

    const ids = events.map((e) => e._id);
    const caps = await TicketCategory.aggregate([
      { $match: { event: { $in: ids } } },
      { $group: { _id: '$event', capacity: { $sum: '$capacity' } } },
    ]);
    const capMap = {};
    caps.forEach((c) => {
      capMap[c._id.toString()] = c.capacity;
    });

    const data = events.map((e) => ({
      ...e,
      ticketCapacity: capMap[e._id.toString()] || 0,
    }));

    res.json({ success: true, count: data.length, events: data });
  } catch (err) {
    next(err);
  }
};

exports.getEvent = (req, res) => {
  res.json({ success: true, event: req.event });
};

exports.updateEvent = async (req, res, next) => {
  try {
    const data = pick(req.body, EDITABLE);

    if (data.maxCapacity < req.event.registrationCount) {
      return res.status(400).json({
        success: false,
        message: `Capacity cannot be lower than the ${req.event.registrationCount} registrations already received`,
      });
    }

    Object.assign(req.event, data);
    await req.event.save();

    res.json({ success: true, message: 'Event updated', event: req.event });
  } catch (err) {
    next(err);
  }
};

exports.deleteEvent = async (req, res, next) => {
  try {
    const id = req.event._id;
    await Promise.all([
      Registration.deleteMany({ event: id }),
      TicketCategory.deleteMany({ event: id }),
      RegistrationForm.deleteMany({ event: id }),
    ]);
    await req.event.deleteOne();
    res.json({ success: true, message: 'Event deleted' });
  } catch (err) {
    next(err);
  }
};

exports.publishEvent = async (req, res, next) => {
  try {
    const event = req.event;

    if (event.status === 'cancelled') {
      return res
        .status(400)
        .json({ success: false, message: 'A cancelled event cannot be published' });
    }

    const problems = [];
    if (!event.landingPage || !event.landingPage.saved) {
      problems.push('Landing page is not saved yet');
    }

    const form = await RegistrationForm.findOne({ event: event._id });
    if (!form || !form.saved || form.fields.length === 0) {
      problems.push('Registration form is not saved yet');
    }

    const activeTickets = await TicketCategory.countDocuments({
      event: event._id,
      isActive: true,
      capacity: { $gt: 0 },
    });
    if (activeTickets === 0) {
      problems.push('Add at least one active ticket category with capacity');
    }

    if (problems.length) {
      return res.status(400).json({
        success: false,
        message: `Cannot publish: ${problems.join('. ')}`,
        problems,
      });
    }

    event.status = 'published';
    await event.save();
    res.json({ success: true, message: 'Event published', event });
  } catch (err) {
    next(err);
  }
};

exports.unpublishEvent = async (req, res, next) => {
  try {
    if (req.event.status === 'cancelled') {
      return res
        .status(400)
        .json({ success: false, message: 'Event is cancelled' });
    }
    req.event.status = 'draft';
    await req.event.save();
    res.json({ success: true, message: 'Event unpublished', event: req.event });
  } catch (err) {
    next(err);
  }
};

exports.closeRegistration = async (req, res, next) => {
  try {
    req.event.registrationClosed = true;
    await req.event.save();
    res.json({ success: true, message: 'Registration closed', event: req.event });
  } catch (err) {
    next(err);
  }
};

exports.reopenRegistration = async (req, res, next) => {
  try {
    req.event.registrationClosed = false;
    await req.event.save();
    res.json({ success: true, message: 'Registration reopened', event: req.event });
  } catch (err) {
    next(err);
  }
};

exports.cancelEvent = async (req, res, next) => {
  try {
    req.event.status = 'cancelled';
    await req.event.save();
    res.json({ success: true, message: 'Event cancelled', event: req.event });
  } catch (err) {
    next(err);
  }
};