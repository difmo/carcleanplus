const NotificationSetting = require('../models/NotificationSetting');

const DEFAULTS = {
  appOnBooking: true,
  emailOnBooking: true,
  notifyAdmins: true,
  notifyStaff: true,
  emailRecipients: '',
};

const publicSettings = (doc) => ({
  appOnBooking: doc?.appOnBooking !== false,
  emailOnBooking: doc?.emailOnBooking !== false,
  notifyAdmins: doc?.notifyAdmins !== false,
  notifyStaff: doc?.notifyStaff !== false,
  emailRecipients: String(doc?.emailRecipients || '').trim(),
});

const getNotificationSettings = async () => {
  let setting = await NotificationSetting.findOne();
  if (!setting) {
    setting = await NotificationSetting.create({ ...DEFAULTS });
  }
  return { setting, rules: publicSettings(setting) };
};

module.exports = { DEFAULTS, publicSettings, getNotificationSettings };
