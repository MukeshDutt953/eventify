const RegistrationForm = require('../models/RegistrationForm');
const { DEFAULT_FIELDS, validateFormFields } = require('../utils/formFields');

exports.getForm = async (req, res, next) => {
  try {
    const form = await RegistrationForm.findOne({ event: req.event._id }).lean();

    if (!form) {
      return res.json({
        success: true,
        form: { fields: DEFAULT_FIELDS, saved: false },
      });
    }

    const fields = [...form.fields].sort((a, b) => a.order - b.order);
    res.json({ success: true, form: { fields, saved: form.saved } });
  } catch (err) {
    next(err);
  }
};

exports.saveForm = async (req, res, next) => {
  try {
    const { error, fields } = validateFormFields(req.body.fields);
    if (error) return res.status(400).json({ success: false, message: error });

    const form = await RegistrationForm.findOneAndUpdate(
      { event: req.event._id },
      {
        event: req.event._id,
        organization: req.org._id,
        fields,
        saved: true,
      },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
    ).lean();

    res.json({
      success: true,
      message: 'Registration form saved',
      form: { fields: form.fields, saved: form.saved },
    });
  } catch (err) {
    next(err);
  }
};