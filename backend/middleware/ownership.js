const mongoose = require('mongoose');
const Event = require('../models/Event');

exports.loadOwnEvent = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid event ID' });
    }
    const event = await Event.findOne({ _id: id, organization: req.org._id });
    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found' });
    }
    req.event = event;
    next();
  } catch (err) {
    next(err);
  }
};