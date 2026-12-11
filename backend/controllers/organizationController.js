const pick = require('../utils/pick');

const publicOrg = (org) => ({
  id: org._id,
  name: org.name,
  email: org.email,
  phone: org.phone,
  logo: org.logo,
  description: org.description,
});

exports.getProfile = (req, res) => {
  res.json({ success: true, organization: publicOrg(req.org) });
};

exports.updateProfile = async (req, res, next) => {
  try {
    const data = pick(req.body, ['name', 'phone', 'description', 'logo']);
    Object.assign(req.org, data);
    await req.org.save();
    res.json({
      success: true,
      message: 'Profile updated',
      organization: publicOrg(req.org),
    });
  } catch (err) {
    next(err);
  }
};