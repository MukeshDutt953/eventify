const { validateLandingPage, buildDefaultSections } = require('../utils/landingPage');

exports.getLandingPage = (req, res) => {
  const ev = req.event.toObject();
  const lp = ev.landingPage || {};
  const hasSections = Array.isArray(lp.sections) && lp.sections.length > 0;

  const sections = hasSections
    ? [...lp.sections].sort((a, b) => a.order - b.order)
    : buildDefaultSections(ev);

  res.json({
    success: true,
    landingPage: {
      theme: lp.theme,
      sections,
      saved: Boolean(lp.saved),
    },
  });
};

exports.saveLandingPage = async (req, res, next) => {
  try {
    const { error, value } = validateLandingPage(req.body);
    if (error) return res.status(400).json({ success: false, message: error });

    req.event.set('landingPage.theme', value.theme);
    req.event.set('landingPage.sections', value.sections);
    req.event.set('landingPage.saved', true);
    await req.event.save();

    const ev = req.event.toObject();
    res.json({
      success: true,
      message: 'Landing page saved',
      landingPage: ev.landingPage,
    });
  } catch (err) {
    next(err);
  }
};