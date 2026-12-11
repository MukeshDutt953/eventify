const Event = require('../models/Event');
const Registration = require('../models/Registration');

const startOfToday = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};

exports.getStats = async (req, res, next) => {
  try {
    const org = req.org._id;
    const today = startOfToday();

    const [
      totalEvents,
      draftEvents,
      publishedEvents,
      activeEvents,
      upcomingCount,
      pastEvents,
      totalRegistrations,
      upcomingEvents,
      recentEvents,
    ] = await Promise.all([
      Event.countDocuments({ organization: org }),
      Event.countDocuments({ organization: org, status: 'draft' }),
      Event.countDocuments({ organization: org, status: 'published' }),
      Event.countDocuments({
        organization: org,
        status: 'published',
        date: { $gte: today },
      }),
      Event.countDocuments({
        organization: org,
        status: { $ne: 'cancelled' },
        date: { $gte: today },
      }),
      Event.countDocuments({ organization: org, date: { $lt: today } }),
      Registration.countDocuments({ organization: org, status: 'confirmed' }),
      Event.find({
        organization: org,
        status: { $ne: 'cancelled' },
        date: { $gte: today },
      })
        .sort({ date: 1 })
        .limit(5)
        .select('name slug date startTime venue status registrationClosed registrationCount maxCapacity'),
      Event.find({ organization: org })
        .sort({ createdAt: -1 })
        .limit(5)
        .select('name slug date status registrationClosed registrationCount maxCapacity createdAt'),
    ]);

    res.json({
      success: true,
      stats: {
        totalEvents,
        draftEvents,
        publishedEvents,
        activeEvents,
        upcomingEvents: upcomingCount,
        pastEvents,
        totalRegistrations,
      },
      upcomingEvents,
      recentEvents,
    });
  } catch (err) {
    next(err);
  }
};

exports.getRecentRegistrations = async (req, res, next) => {
  try {
    const limit = Math.min(parseInt(req.query.limit, 10) || 8, 50);
    const registrations = await Registration.find({ organization: req.org._id })
      .sort({ createdAt: -1 })
      .limit(limit)
      .populate('event', 'name slug')
      .populate('ticketCategory', 'name');

    res.json({ success: true, registrations });
  } catch (err) {
    next(err);
  }
};