const mongoose = require('mongoose');

const notificationSettingSchema = new mongoose.Schema(
  {
    appOnBooking: { type: Boolean, default: true },
    emailOnBooking: { type: Boolean, default: true },
    notifyAdmins: { type: Boolean, default: true },
    notifyStaff: { type: Boolean, default: true },
    emailRecipients: { type: String, default: '' },
    updatedBy: { type: String, default: 'Admin' },
  },
  { timestamps: true },
);

module.exports = mongoose.model('NotificationSetting', notificationSettingSchema);
