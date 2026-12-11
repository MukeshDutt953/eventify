const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const phoneRegex = /^\+?[0-9]{10,13}$/;

const isEmpty = (v) =>
  v === undefined ||
  v === null ||
  (typeof v === 'string' && v.trim() === '') ||
  (Array.isArray(v) && v.length === 0);

export const validateAnswers = (fields, values) => {
  const errors = {};

  fields.forEach((f) => {
    const v = values[f.fieldId];

    if (isEmpty(v)) {
      if (f.required) errors[f.fieldId] = `${f.label} is required`;
      return;
    }

    switch (f.type) {
      case 'email':
        if (!emailRegex.test(String(v).trim())) errors[f.fieldId] = 'Enter a valid email address';
        break;
      case 'phone':
        if (!phoneRegex.test(String(v).replace(/[\s-]/g, ''))) {
          errors[f.fieldId] = 'Enter a valid phone number (10 to 13 digits)';
        }
        break;
      case 'number':
        if (!Number.isFinite(Number(v))) errors[f.fieldId] = 'Enter a valid number';
        break;
      case 'text':
        if (String(v).length > 200) errors[f.fieldId] = 'Maximum 200 characters';
        break;
      case 'textarea':
        if (String(v).length > 2000) errors[f.fieldId] = 'Maximum 2000 characters';
        break;
      default:
        break;
    }
  });

  return errors;
};

export const cleanAnswers = (fields, values) => {
  const out = {};
  fields.forEach((f) => {
    const v = values[f.fieldId];
    if (isEmpty(v)) return;
    if (typeof v === 'string') {
      out[f.fieldId] = f.type === 'phone' ? v.replace(/[\s-]/g, '') : v.trim();
    } else {
      out[f.fieldId] = v;
    }
  });
  return out;
};