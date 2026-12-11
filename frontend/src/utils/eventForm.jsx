const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const phoneRegex = /^\+?[0-9]{10,13}$/;

export const emptyEvent = {
  name: '',
  description: '',
  category: '',
  date: '',
  startTime: '',
  endTime: '',
  eventType: 'offline',
  venue: '',
  organizerName: '',
  contactEmail: '',
  contactPhone: '',
  registrationStart: '',
  registrationEnd: '',
  maxCapacity: '',
  banner: '',
  logo: '',
};

export const eventToForm = (e) => ({
  name: e.name || '',
  description: e.description || '',
  category: e.category || '',
  date: e.date ? e.date.slice(0, 10) : '',
  startTime: e.startTime || '',
  endTime: e.endTime || '',
  eventType: e.eventType || 'offline',
  venue: e.venue || '',
  organizerName: e.organizerName || '',
  contactEmail: e.contactEmail || '',
  contactPhone: e.contactPhone || '',
  registrationStart: e.registrationStart ? e.registrationStart.slice(0, 10) : '',
  registrationEnd: e.registrationEnd ? e.registrationEnd.slice(0, 10) : '',
  maxCapacity: e.maxCapacity !== undefined ? String(e.maxCapacity) : '',
  banner: e.banner || '',
  logo: e.logo || '',
});

export const validateEvent = (v) => {
  const e = {};
  if (!v.name.trim()) e.name = 'Event name is required';
  if (!v.description.trim()) e.description = 'Description is required';
  if (!v.category.trim()) e.category = 'Category is required';
  if (!v.date) e.date = 'Event date is required';
  if (!v.startTime) e.startTime = 'Start time is required';
  if (!v.endTime) e.endTime = 'End time is required';
  else if (v.startTime && v.endTime <= v.startTime) {
    e.endTime = 'End time must be after start time';
  }
  if (!v.venue.trim()) e.venue = 'Venue / location is required';
  if (!v.organizerName.trim()) e.organizerName = 'Organizer name is required';
  if (!emailRegex.test(v.contactEmail.trim())) e.contactEmail = 'Enter a valid email address';
  if (!phoneRegex.test(v.contactPhone.replace(/[\s-]/g, ''))) {
    e.contactPhone = 'Enter a valid phone number (10 to 13 digits)';
  }
  if (!v.registrationStart) e.registrationStart = 'Registration start date is required';
  if (!v.registrationEnd) e.registrationEnd = 'Registration end date is required';
  else if (v.registrationStart && v.registrationEnd < v.registrationStart) {
    e.registrationEnd = 'End date cannot be before the start date';
  }
  const cap = Number(v.maxCapacity);
  if (!Number.isInteger(cap) || cap < 1) {
    e.maxCapacity = 'Capacity must be a whole number of at least 1';
  }
  return e;
};

export const toPayload = (v) => ({
  ...v,
  name: v.name.trim(),
  description: v.description.trim(),
  category: v.category.trim(),
  venue: v.venue.trim(),
  organizerName: v.organizerName.trim(),
  contactEmail: v.contactEmail.trim(),
  contactPhone: v.contactPhone.replace(/[\s-]/g, ''),
  maxCapacity: Number(v.maxCapacity),
});

// Turns the backend's validation errors into { fieldName: message }
export const mapServerErrors = (err) => {
  const list = err?.response?.data?.errors;
  const mapped = {};
  if (Array.isArray(list)) {
    list.forEach((x) => {
      if (!mapped[x.field]) mapped[x.field] = x.message;
    });
  }
  return mapped;
};