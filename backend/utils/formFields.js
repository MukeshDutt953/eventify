const crypto = require('crypto');

const TYPES = [
  'text',
  'textarea',
  'email',
  'phone',
  'number',
  'dropdown',
  'radio',
  'checkbox',
  'date',
];
const OPTION_TYPES = ['dropdown', 'radio', 'checkbox'];

const DEFAULT_FIELDS = [
  {
    fieldId: 'fullName',
    label: 'Full Name',
    type: 'text',
    required: true,
    placeholder: 'Enter your full name',
    options: [],
    order: 0,
  },
  {
    fieldId: 'email',
    label: 'Email',
    type: 'email',
    required: true,
    placeholder: 'you@example.com',
    options: [],
    order: 1,
  },
  {
    fieldId: 'phone',
    label: 'Phone Number',
    type: 'phone',
    required: true,
    placeholder: '10-digit mobile number',
    options: [],
    order: 2,
  },
];

const validateFormFields = (raw) => {
  if (!Array.isArray(raw) || raw.length === 0) {
    return { error: 'The form needs at least one field' };
  }
  if (raw.length > 30) return { error: 'A form can have at most 30 fields' };

  const fields = [];
  const seen = new Set();

  for (let i = 0; i < raw.length; i += 1) {
    const f = raw[i] || {};
    const n = i + 1;

    const label = typeof f.label === 'string' ? f.label.trim() : '';
    if (!label || label.length > 100) {
      return { error: `Field ${n}: label is required (max 100 characters)` };
    }
    if (!TYPES.includes(f.type)) {
      return { error: `Field "${label}": invalid field type` };
    }

    let options = [];
    if (OPTION_TYPES.includes(f.type)) {
      if (!Array.isArray(f.options)) {
        return { error: `Field "${label}": add at least one option` };
      }
      options = [
        ...new Set(
          f.options
            .map((o) => (typeof o === 'string' ? o.trim() : ''))
            .filter(Boolean)
        ),
      ];
      if (options.length === 0 || options.length > 30) {
        return { error: `Field "${label}": needs 1 to 30 options` };
      }
      if (options.some((o) => o.length > 100)) {
        return { error: `Field "${label}": an option is too long` };
      }
    }

    let fieldId =
      typeof f.fieldId === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(f.fieldId)
        ? f.fieldId
        : `f_${crypto.randomBytes(4).toString('hex')}`;
    if (seen.has(fieldId)) {
      return { error: `Duplicate field id "${fieldId}"` };
    }
    seen.add(fieldId);

    fields.push({
      fieldId,
      label,
      type: f.type,
      required: f.required === true,
      placeholder:
        typeof f.placeholder === 'string' ? f.placeholder.trim().slice(0, 100) : '',
      options,
      order: i,
    });
  }

  // Full Name and Email are needed for every registration (identity + duplicate check)
  const name = fields.find((f) => f.fieldId === 'fullName');
  const email = fields.find((f) => f.fieldId === 'email');
  if (
    !name ||
    name.type !== 'text' ||
    !name.required ||
    !email ||
    email.type !== 'email' ||
    !email.required
  ) {
    return {
      error: 'Full Name and Email are mandatory fields and cannot be removed or made optional',
    };
  }

  return { fields };
};

module.exports = { TYPES, DEFAULT_FIELDS, validateFormFields };