const mongoose = require('mongoose');
const Registration = require('../models/Registration');
const RegistrationForm = require('../models/RegistrationForm');
const TicketCategory = require('../models/TicketCategory');

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

// Filters: ?search=&ticket=<ticketId>&from=YYYY-MM-DD&to=YYYY-MM-DD (dates are read as UTC)
const buildFilter = (req) => {
  const filter = { event: req.event._id, organization: req.org._id };
  const { search, ticket, from, to } = req.query;

  if (typeof search === 'string' && search.trim()) {
    const rx = new RegExp(escapeRegex(search.trim().slice(0, 100)), 'i');
    filter.$or = [{ name: rx }, { email: rx }, { phone: rx }, { registrationId: rx }];
  }

  if (typeof ticket === 'string' && mongoose.isValidObjectId(ticket)) {
    filter.ticketCategory = ticket;
  }

  const range = {};
  if (typeof from === 'string' && DATE_ONLY.test(from)) {
    range.$gte = new Date(`${from}T00:00:00.000Z`);
  }
  if (typeof to === 'string' && DATE_ONLY.test(to)) {
    range.$lte = new Date(`${to}T23:59:59.999Z`);
  }
  if (Object.keys(range).length) filter.createdAt = range;

  return filter;
};

exports.getRegistrations = async (req, res, next) => {
  try {
    const filter = buildFilter(req);
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);

    const [total, registrations] = await Promise.all([
      Registration.countDocuments(filter),
      Registration.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .select('-answers')
        .populate('ticketCategory', 'name'),
    ]);

    res.json({
      success: true,
      registrations,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) || 1 },
    });
  } catch (err) {
    next(err);
  }
};

exports.getRegistration = async (req, res, next) => {
  try {
    const registration = await Registration.findOne({
      event: req.event._id,
      organization: req.org._id,
      registrationId: String(req.params.registrationId),
    }).populate('ticketCategory', 'name');

    if (!registration) {
      return res.status(404).json({ success: false, message: 'Registration not found' });
    }

    const form = await RegistrationForm.findOne({ event: req.event._id }).lean();
    const fields = form ? [...form.fields].sort((a, b) => a.order - b.order) : [];

    res.json({ success: true, registration, fields });
  } catch (err) {
    next(err);
  }
};

exports.getEventStats = async (req, res, next) => {
  try {
    const eventId = req.event._id;

    const [tickets, timeline] = await Promise.all([
      TicketCategory.find({ event: eventId }).select(
        'name capacity registeredCount isActive'
      ),
      Registration.aggregate([
        { $match: { event: eventId, status: 'confirmed' } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
    ]);

    res.json({
      success: true,
      stats: {
        totalRegistrations: req.event.registrationCount,
        maxCapacity: req.event.maxCapacity,
        seatsRemaining: Math.max(req.event.maxCapacity - req.event.registrationCount, 0),
        perTicket: tickets.map((t) => ({
          id: t._id,
          name: t.name,
          capacity: t.capacity,
          registered: t.registeredCount,
          remaining: Math.max(t.capacity - t.registeredCount, 0),
          isActive: t.isActive,
        })),
        timeline: timeline.map((d) => ({ date: d._id, count: d.count })),
      },
    });
  } catch (err) {
    next(err);
  }
};

// CSV helpers. Values starting with = + - @ get a ' in front so Excel does not run them as formulas.
const csvCell = (v) => {
  if (v === undefined || v === null) return '';
  let s = Array.isArray(v) ? v.join('; ') : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
};

exports.exportRegistrations = async (req, res, next) => {
  try {
    const filter = buildFilter(req);

    const [form, tickets] = await Promise.all([
      RegistrationForm.findOne({ event: req.event._id }).lean(),
      TicketCategory.find({ event: req.event._id }).select('name').lean(),
    ]);

    const ticketNames = {};
    tickets.forEach((t) => {
      ticketNames[t._id.toString()] = t.name;
    });

    const extraFields = (form ? form.fields : [])
      .filter((f) => !['fullName', 'email', 'phone'].includes(f.fieldId))
      .sort((a, b) => a.order - b.order);

    const header = [
      'Registration ID',
      'Name',
      'Email',
      'Phone',
      'Ticket Category',
      'Status',
      'Registered At',
      ...extraFields.map((f) => f.label),
    ];

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${req.event.slug}-participants.csv"`
    );
    res.write(`\uFEFF${header.map(csvCell).join(',')}\r\n`);

    const cursor = Registration.find(filter).sort({ createdAt: 1 }).lean().cursor();
    for await (const r of cursor) {
      const row = [
        r.registrationId,
        r.name,
        r.email,
        r.phone,
        ticketNames[r.ticketCategory.toString()] || '',
        r.status,
        new Date(r.createdAt).toISOString(),
        ...extraFields.map((f) => (r.answers ? r.answers[f.fieldId] : '')),
      ];
      res.write(`${row.map(csvCell).join(',')}\r\n`);
    }
    res.end();
  } catch (err) {
    if (res.headersSent) return res.end();
    next(err);
  }
};