const slugify = require('slugify');
const Event = require('../models/Event');

module.exports = async (name) => {
  const base = slugify(name, { lower: true, strict: true }) || 'event';
  let slug = base;
  let n = 1;
  while (await Event.exists({ slug })) {
    n += 1;
    slug = `${base}-${n}`;
  }
  return slug;
};