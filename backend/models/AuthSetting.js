const mongoose = require('mongoose');

const mode = {
  type: String,
  enum: ['on', 'off', 'optional'],
  default: 'optional',
};

const authSettingSchema = new mongoose.Schema(
  {
    emailPassword: { ...mode, default: 'on' },
    mobileOtp: { ...mode, default: 'optional' },
    emailOtp: { ...mode, default: 'optional' },
    google: { ...mode, default: 'optional' },
    apple: { ...mode, default: 'optional' },
    updatedBy: { type: String, default: 'Admin' },
  },
  { timestamps: true },
);

module.exports = mongoose.model('AuthSetting', authSettingSchema);
