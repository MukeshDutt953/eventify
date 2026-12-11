const mongoose = require('mongoose');

const ticketCategorySchema = new mongoose.Schema(
  {
    event: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      required: true,
      index: true,
    },
    organization: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: true,
    },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    description: { type: String, default: '', maxlength: 500 },
    capacity: { type: Number, required: true, min: 0 },
    registeredCount: { type: Number, default: 0, min: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

ticketCategorySchema.virtual('availableSeats').get(function () {
  return Math.max(this.capacity - this.registeredCount, 0);
});

ticketCategorySchema.index({ event: 1, name: 1 }, { unique: true });

module.exports = mongoose.model('TicketCategory', ticketCategorySchema);