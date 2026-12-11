const mongoose = require('mongoose');

const landingSectionSchema = new mongoose.Schema(
  {
    sectionId: { type: String, required: true },
    type: {
      type: String,
      required: true,
      enum: [
        'hero',
        'about',
        'details',
        'speakers',
        'schedule',
        'sponsors',
        'venue',
        'faqs',
        'contact',
      ],
    },
    title: { type: String, default: '' },
    enabled: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
    content: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { _id: false }
);

const eventSchema = new mongoose.Schema(
  {
    organization: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: true,
      index: true,
    },
    name: { type: String, required: true, trim: true, maxlength: 150 },
    slug: { type: String, required: true, unique: true, lowercase: true },
    description: { type: String, required: true, maxlength: 5000 },
    category: { type: String, required: true, trim: true },
    date: { type: Date, required: true },
    startTime: { type: String, required: true }, // "HH:mm"
    endTime: { type: String, required: true }, // "HH:mm"
    eventType: { type: String, enum: ['online', 'offline'], required: true },
    venue: { type: String, required: true, trim: true },
    organizerName: { type: String, required: true, trim: true },
    contactEmail: { type: String, required: true, lowercase: true, trim: true },
    contactPhone: { type: String, required: true, trim: true },
    registrationStart: { type: Date, required: true },
    registrationEnd: { type: Date, required: true },
    maxCapacity: { type: Number, required: true, min: 1 },
    registrationCount: { type: Number, default: 0, min: 0 },
    banner: { type: String, default: '' },
    logo: { type: String, default: '' },
    status: {
      type: String,
      enum: ['draft', 'published', 'cancelled'],
      default: 'draft',
    },
    registrationClosed: { type: Boolean, default: false },
    landingPage: {
      theme: {
        primaryColor: { type: String, default: '#4f46e5' },
        backgroundColor: { type: String, default: '#ffffff' },
        textColor: { type: String, default: '#111827' },
        fontFamily: { type: String, default: 'Inter, sans-serif' },
      },
      sections: { type: [landingSectionSchema], default: [] },
      saved: { type: Boolean, default: false },
    },
  },
  { timestamps: true }
);

eventSchema.index({ organization: 1, createdAt: -1 });

module.exports = mongoose.model('Event', eventSchema);