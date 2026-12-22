const mongoose = require('mongoose');

const catalogSchema = new mongoose.Schema(
  {
    singleton: { type: String, default: 'main', unique: true },
    prices: [
      {
        category: String,
        service: String,
        amount: Number,
        active: { type: Boolean, default: true },
      },
    ],
    addons: [
      {
        name: String,
        amount: Number,
        durationMins: { type: Number, default: 0 },
        active: { type: Boolean, default: true },
      },
    ],
    plans: [
      {
        name: String,
        washes: Number,
        amount: Number,
        service: String,
        bestValue: { type: Boolean, default: false },
        validityDays: { type: Number, default: 30 },
      },
    ],
    // Copy shown on the customer Plus / wash-plans screen.
    plus: {
      brand: { type: String, default: 'Car Clean Plus' },
      headline: { type: String, default: 'Wash more,\npay less.' },
      subtitle: {
        type: String,
        default: 'Buy a pack of doorstep washes and use them over 30 days.',
      },
      chooseTitle: { type: String, default: 'Choose a plan' },
      benefitsTitle: { type: String, default: 'What you get' },
      bestValueBadge: { type: String, default: 'BEST VALUE' },
      validityDays: { type: Number, default: 30 },
      benefits: [
        {
          text: String,
          icon: String,
        },
      ],
    },
    services: [
      {
        name: String,
        title: String,
        tagline: String,
        description: String,
        durationMins: Number,
        inclusions: [String],
        group: String,
        popular: Boolean,
        // Cover image for cards; gallery list for the detail carousel.
        image: String,
        images: [String],
      },
    ],
    slotCapacity: { type: Number, default: 4 },
    freeRadiusKm: { type: Number, default: 8 },
    zoneKm: { type: Number, default: 25 },
    travelFee: { type: Number, default: 49 },
    staffPayPerJob: { type: Number, default: 150 },
    gstPercent: { type: Number, default: 18 },
  },
  { timestamps: true },
);

module.exports = mongoose.model('Catalog', catalogSchema);
