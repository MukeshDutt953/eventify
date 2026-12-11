const mongoose = require('mongoose');
const TicketCategory = require('../models/TicketCategory');
const pick = require('../utils/pick');

const MAX_TICKETS = 20;

const loadTicket = async (req, res) => {
  const { ticketId } = req.params;
  if (!mongoose.isValidObjectId(ticketId)) {
    res.status(400).json({ success: false, message: 'Invalid ticket ID' });
    return null;
  }
  const ticket = await TicketCategory.findOne({
    _id: ticketId,
    event: req.event._id,
  });
  if (!ticket) {
    res.status(404).json({ success: false, message: 'Ticket category not found' });
    return null;
  }
  return ticket;
};

exports.getTickets = async (req, res, next) => {
  try {
    const tickets = await TicketCategory.find({ event: req.event._id }).sort({
      createdAt: 1,
    });

    res.json({
      success: true,
      tickets,
      summary: {
        eventCapacity: req.event.maxCapacity,
        eventRegistrations: req.event.registrationCount,
        eventSeatsRemaining: Math.max(
          req.event.maxCapacity - req.event.registrationCount,
          0
        ),
        totalTicketCapacity: tickets.reduce((s, t) => s + t.capacity, 0),
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.createTicket = async (req, res, next) => {
  try {
    const data = pick(req.body, ['name', 'description', 'capacity', 'isActive']);

    if (data.capacity > req.event.maxCapacity) {
      return res.status(400).json({
        success: false,
        message: `A ticket category cannot have more seats than the event capacity (${req.event.maxCapacity})`,
      });
    }

    const count = await TicketCategory.countDocuments({ event: req.event._id });
    if (count >= MAX_TICKETS) {
      return res
        .status(400)
        .json({ success: false, message: `Maximum ${MAX_TICKETS} ticket categories per event` });
    }

    const dup = await TicketCategory.findOne({ event: req.event._id, name: data.name });
    if (dup) {
      return res
        .status(409)
        .json({ success: false, message: 'A ticket category with this name already exists' });
    }

    const ticket = await TicketCategory.create({
      ...data,
      event: req.event._id,
      organization: req.org._id,
    });

    res.status(201).json({ success: true, message: 'Ticket category created', ticket });
  } catch (err) {
    next(err);
  }
};

exports.updateTicket = async (req, res, next) => {
  try {
    const ticket = await loadTicket(req, res);
    if (!ticket) return;

    const data = pick(req.body, ['name', 'description', 'capacity', 'isActive']);

    if (data.capacity !== undefined) {
      if (data.capacity < ticket.registeredCount) {
        return res.status(400).json({
          success: false,
          message: `Capacity cannot be lower than the ${ticket.registeredCount} seats already registered`,
        });
      }
      if (data.capacity > req.event.maxCapacity) {
        return res.status(400).json({
          success: false,
          message: `A ticket category cannot have more seats than the event capacity (${req.event.maxCapacity})`,
        });
      }
    }

    if (data.name && data.name !== ticket.name) {
      const dup = await TicketCategory.findOne({
        event: req.event._id,
        name: data.name,
        _id: { $ne: ticket._id },
      });
      if (dup) {
        return res
          .status(409)
          .json({ success: false, message: 'A ticket category with this name already exists' });
      }
    }

    Object.assign(ticket, data);
    await ticket.save();

    res.json({ success: true, message: 'Ticket category updated', ticket });
  } catch (err) {
    next(err);
  }
};

exports.deleteTicket = async (req, res, next) => {
  try {
    const ticket = await loadTicket(req, res);
    if (!ticket) return;

    if (ticket.registeredCount > 0) {
      return res.status(400).json({
        success: false,
        message: 'This category already has registrations. Deactivate it instead of deleting.',
      });
    }

    await ticket.deleteOne();
    res.json({ success: true, message: 'Ticket category deleted' });
  } catch (err) {
    next(err);
  }
};