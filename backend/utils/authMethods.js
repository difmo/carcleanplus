const AuthSetting = require('../models/AuthSetting');

const DEFAULTS = {
  emailPassword: 'on',
  mobileOtp: 'optional',
  emailOtp: 'optional',
  google: 'optional',
  apple: 'optional',
};

const MODES = new Set(['on', 'off', 'optional']);

const publicMethods = (doc) => ({
  emailPassword: MODES.has(doc?.emailPassword) ? doc.emailPassword : DEFAULTS.emailPassword,
  mobileOtp: MODES.has(doc?.mobileOtp) ? doc.mobileOtp : DEFAULTS.mobileOtp,
  emailOtp: MODES.has(doc?.emailOtp) ? doc.emailOtp : DEFAULTS.emailOtp,
  google: MODES.has(doc?.google) ? doc.google : DEFAULTS.google,
  apple: MODES.has(doc?.apple) ? doc.apple : DEFAULTS.apple,
});

const getAuthMethods = async () => {
  let setting = await AuthSetting.findOne();
  if (!setting) {
    setting = await AuthSetting.create({ ...DEFAULTS });
  }
  return { setting, methods: publicMethods(setting) };
};

const methodEnabled = (value) => value === 'on' || value === 'optional';

module.exports = {
  DEFAULTS,
  MODES,
  publicMethods,
  getAuthMethods,
  methodEnabled,
};
