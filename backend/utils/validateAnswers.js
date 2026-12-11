const validator = require('validator');

const isEmpty = (v) =>
  v === undefined ||
  v === null ||
  (typeof v === 'string' && v.trim() === '') ||
  (Array.isArray(v) && v.length === 0);

const validateAnswers = (fields, answers) => {
  const src =
    answers && typeof answers === 'object' && !Array.isArray(answers) ? answers : {};
  const cleaned = {};

  for (const f of fields) {
    let v = src[f.fieldId];
    if (typeof v === 'string') v = v.trim();

    if (isEmpty(v)) {
      if (f.required) return { error: `${f.label} is required` };
      continue;
    }

    switch (f.type) {
      case 'text':
        if (typeof v !== 'string' || v.length > 200) {
          return { error: `${f.label} must be text of up to 200 characters` };
        }
        cleaned[f.fieldId] = v;
        break;

      case 'textarea':
        if (typeof v !== 'string' || v.length > 2000) {
          return { error: `${f.label} must be text of up to 2000 characters` };
        }
        cleaned[f.fieldId] = v;
        break;

      case 'email':
        if (typeof v !== 'string' || v.length > 254 || !validator.isEmail(v)) {
          return { error: `${f.label} must be a valid email address` };
        }
        cleaned[f.fieldId] = v.toLowerCase();
        break;

      case 'phone': {
        const p = typeof v === 'string' ? v.replace(/[\s-]/g, '') : '';
        if (!/^\+?[0-9]{10,13}$/.test(p)) {
          return { error: `${f.label} must be a valid phone number (10 to 13 digits)` };
        }
        cleaned[f.fieldId] = p;
        break;
      }

      case 'number': {
        const n =
          typeof v === 'number' ? v : typeof v === 'string' ? Number(v) : NaN;
        if (!Number.isFinite(n)) return { error: `${f.label} must be a number` };
        cleaned[f.fieldId] = n;
        break;
      }

      case 'date':
        if (
          typeof v !== 'string' ||
          !/^\d{4}-\d{2}-\d{2}$/.test(v) ||
          Number.isNaN(Date.parse(v))
        ) {
          return { error: `${f.label} must be a valid date (YYYY-MM-DD)` };
        }
        cleaned[f.fieldId] = v;
        break;

      case 'dropdown':
      case 'radio':
        if (typeof v !== 'string' || !f.options.includes(v)) {
          return { error: `${f.label}: please choose one of the listed options` };
        }
        cleaned[f.fieldId] = v;
        break;

      case 'checkbox': {
        const arr = Array.isArray(v) ? v : [v];
        if (!arr.every((x) => typeof x === 'string' && f.options.includes(x))) {
          return { error: `${f.label}: please choose only from the listed options` };
        }
        cleaned[f.fieldId] = [...new Set(arr)];
        break;
      }

      default:
        return { error: `${f.label}: unsupported field type` };
    }
  }

  return { answers: cleaned };
};

module.exports = { validateAnswers };