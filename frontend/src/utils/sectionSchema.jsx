export const newId = () =>
  typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `s-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

export const FONT_OPTIONS = [
  { value: 'Inter, sans-serif', label: 'Inter (modern)' },
  { value: 'system-ui, sans-serif', label: 'System default' },
  { value: 'Georgia, serif', label: 'Georgia (serif)' },
  { value: 'Trebuchet MS, sans-serif', label: 'Trebuchet' },
  { value: 'Verdana, sans-serif', label: 'Verdana' },
  { value: 'Courier New, monospace', label: 'Courier (monospace)' },
];

const URL_HINT = 'Must start with https://';

export const SECTION_SCHEMA = {
  hero: {
    label: 'Hero / Banner',
    fields: [
      { key: 'heading', label: 'Main heading' },
      { key: 'subheading', label: 'Sub heading' },
      { key: 'bannerImage', label: 'Banner image', type: 'image' },
      { key: 'buttonText', label: 'Button text' },
    ],
    defaults: { buttonText: 'Register Now' },
  },
  about: {
    label: 'About Event',
    fields: [{ key: 'text', label: 'Description', type: 'textarea' }],
    strings: { key: 'highlights', label: 'Highlights', placeholder: 'e.g. 24-hour hackathon' },
  },
  details: {
    label: 'Event Details',
    list: {
      key: 'items',
      itemName: 'detail',
      fields: [
        { key: 'label', label: 'Label' },
        { key: 'value', label: 'Value' },
      ],
    },
  },
  speakers: {
    label: 'Speakers / Guests',
    list: {
      key: 'items',
      itemName: 'speaker',
      fields: [
        { key: 'name', label: 'Name' },
        { key: 'role', label: 'Role / Designation' },
        { key: 'bio', label: 'Short bio', type: 'textarea' },
        { key: 'image', label: 'Photo', type: 'image' },
      ],
    },
  },
  schedule: {
    label: 'Event Schedule',
    list: {
      key: 'items',
      itemName: 'session',
      fields: [
        { key: 'time', label: 'Time', placeholder: '10:00 AM' },
        { key: 'title', label: 'Session title' },
        { key: 'description', label: 'Description', type: 'textarea' },
      ],
    },
  },
  sponsors: {
    label: 'Sponsors',
    list: {
      key: 'items',
      itemName: 'sponsor',
      fields: [
        { key: 'name', label: 'Sponsor name' },
        { key: 'website', label: 'Website', hint: URL_HINT },
        { key: 'logo', label: 'Logo', type: 'image' },
      ],
    },
  },
  venue: {
    label: 'Venue Details',
    fields: [
      { key: 'address', label: 'Address', type: 'textarea' },
      { key: 'mapLink', label: 'Map link', hint: URL_HINT },
      { key: 'notes', label: 'Directions / notes', type: 'textarea' },
    ],
  },
  faqs: {
    label: 'FAQs',
    list: {
      key: 'items',
      itemName: 'question',
      fields: [
        { key: 'question', label: 'Question' },
        { key: 'answer', label: 'Answer', type: 'textarea' },
      ],
    },
  },
  contact: {
    label: 'Contact Information',
    fields: [
      { key: 'email', label: 'Email' },
      { key: 'phone', label: 'Phone' },
      { key: 'notes', label: 'Extra notes', type: 'textarea' },
    ],
  },
};

export const SECTION_TYPES = Object.keys(SECTION_SCHEMA);

export const emptyContent = (type) => {
  const s = SECTION_SCHEMA[type];
  const c = { ...(s.defaults || {}) };
  if (s.strings) c[s.strings.key] = [];
  if (s.list) c[s.list.key] = [];
  return c;
};