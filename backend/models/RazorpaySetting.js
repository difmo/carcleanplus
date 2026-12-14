const mongoose = require('mongoose');

const razorpaySettingSchema = new mongoose.Schema(
  {
    keyId: { type: String, default: '' },
    keySecret: { type: String, default: '', select: false },
    updatedBy: { type: String, default: '' },
  },
  { timestamps: true },
);

module.exports = mongoose.model('RazorpaySetting', razorpaySettingSchema);
