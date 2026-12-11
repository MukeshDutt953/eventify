const crypto = require('crypto');

const SECTION_TYPES = [
  'hero',
  'about',
  'details',
  'speakers',
  'schedule',
  'sponsors',
  'venue',
  'faqs',
  'contact',
];

const FONTS = [
  'Inter, sans-serif',
  'system-ui, sans-serif',
  'Georgia, serif',
  'Trebuchet MS, sans-serif',
  'Verdana, sans-serif',
  'Courier New, monospace',
];

const HEX = /^#[0-9a-fA-F]{6}$/;
const URL_KEYS = ['image', 'logo', 'bannerImage', 'website', 'mapLink'];

// Cleans any value coming from the frontend (limits size, blocks "javascript:" links, blocks $ keys)
const clean = (value, key = '', depth = 0) => {
  if (depth > 4) return null;

  if (typeof value === 'string') {
    let s = value.trim().slice(0, 3000);
    if (URL_KEYS.includes(key) && s && !/^https?:\/\//i.test(s)) s = '';
    return s;
  }
  if (typeof value === 'number' || typeof value === 'boolean') return value;

  if (Array.isArray(value)) {
    return value
      .slice(0, 50)
      .map((v) => clean(v, key, depth + 1))
      .filter((v) => v !== null);
  }

  if (value && typeof value === 'object') {
    const out = {};
    Object.keys(value)
      .slice(0, 30)
      .forEach((k) => {
        if (k.startsWith('$') || k.includes('.')) return;
        const c = clean(value[k], k, depth + 1);
        if (c !== null) out[k] = c;
      });
    return out;
  }
  return null;
};

const validateLandingPage = (body) => {
  const theme = body.theme || {};
  const out = { theme: {}, sections: [] };

  const defaults = {
    primaryColor: '#4f46e5',
    backgroundColor: '#ffffff',
    textColor: '#111827',
  };
  for (const f of Object.keys(defaults)) {
    const v = theme[f] === undefined ? defaults[f] : theme[f];
    if (typeof v !== 'string' || !HEX.test(v)) {
      return { error: `${f} must be a hex colour like #4f46e5` };
    }
    out.theme[f] = v;
  }

  const font = theme.fontFamily === undefined ? FONTS[0] : theme.fontFamily;
  if (!FONTS.includes(font)) return { error: 'Unsupported font selected' };
  out.theme.fontFamily = font;

  if (!Array.isArray(body.sections)) {
    return { error: 'sections must be an array' };
  }
  if (body.sections.length > 30) {
    return { error: 'Too many sections (maximum 30)' };
  }

  const seen = new Set();
  for (let i = 0; i < body.sections.length; i += 1) {
    const s = body.sections[i];
    if (!s || !SECTION_TYPES.includes(s.type)) {
      return { error: `Section ${i + 1} has an invalid type` };
    }

    let id =
      typeof s.sectionId === 'string' && /^[\w-]{1,60}$/.test(s.sectionId)
        ? s.sectionId
        : crypto.randomUUID();
    if (seen.has(id)) id = crypto.randomUUID();
    seen.add(id);

    const content =
      s.content && typeof s.content === 'object' && !Array.isArray(s.content)
        ? clean(s.content, 'content', 0)
        : {};

    out.sections.push({
      sectionId: id,
      type: s.type,
      title: typeof s.title === 'string' ? s.title.trim().slice(0, 150) : '',
      enabled: s.enabled !== false,
      order: i, // order is always taken from the array position
      content: content || {},
    });
  }

  if (!out.sections.some((s) => s.enabled)) {
    return { error: 'At least one section must be enabled' };
  }
  return { value: out };
};

const buildDefaultSections = (event) => {
  const mk = (type, title, content) => ({
    sectionId: crypto.randomUUID(),
    type,
    title,
    enabled: true,
    order: 0,
    content,
  });

  const list = [
    mk('hero', event.name, {
      heading: event.name,
      subheading: event.category,
      bannerImage: event.banner || '',
      buttonText: 'Register Now',
    }),
    mk('about', 'About the Event', { text: event.description, highlights: [] }),
    mk('details', 'Event Details', {
      items: [
        { label: 'Date', value: new Date(event.date).toDateString() },
        { label: 'Time', value: `${event.startTime} - ${event.endTime}` },
        { label: 'Mode', value: event.eventType },
      ],
    }),
    mk('schedule', 'Event Schedule', { items: [] }),
    mk('speakers', 'Speakers & Guests', { items: [] }),
    mk('sponsors', 'Sponsors', { items: [] }),
    mk('venue', 'Venue', { address: event.venue, mapLink: '', notes: '' }),
    mk('faqs', 'FAQs', { items: [] }),
    mk('contact', 'Contact Us', {
      email: event.contactEmail,
      phone: event.contactPhone,
      notes: '',
    }),
  ];
  list.forEach((s, i) => {
    s.order = i;
  });
  return list;
};

module.exports = { SECTION_TYPES, FONTS, validateLandingPage, buildDefaultSections };