const mongoose = require('mongoose');
const RazorpaySetting = require('../models/RazorpaySetting');

const KEY_ID = /^rzp_(test|live)_[A-Za-z0-9]{8,}$/;

const fail = (message) => {
  const error = new Error(message);
  error.status = 400;
  return error;
};

const envKeys = () => {
  const keyId = String(process.env.RAZORPAY_KEY_ID || '').trim();
  const keySecret = String(process.env.RAZORPAY_KEY_SECRET || '').trim();
  if (!keyId || !keySecret) return null;
  return { keyId, keySecret };
};

const storedDoc = async () => {
  if (mongoose.connection.readyState !== 1) return null;
  return RazorpaySetting.findOne().select('+keySecret');
};

const modeOf = (keyId) => {
  const id = String(keyId || '');
  if (id.startsWith('rzp_live_')) return 'live';
  if (id.startsWith('rzp_test_')) return 'test';
  return '';
};

// Admin-panel keys win. The server environment is the fallback until an admin saves a pair.
const activeKeys = async () => {
  try {
    const doc = await storedDoc();
    const keyId = String(doc?.keyId || '').trim();
    const keySecret = String(doc?.keySecret || '').trim();
    if (keyId && keySecret) return { keyId, keySecret, source: 'admin' };
  } catch (error) {
    console.warn('Razorpay settings were not read:', error.message);
  }
  const env = envKeys();
  if (!env) return null;
  return { ...env, source: 'server' };
};

const publicRazorpaySettings = async () => {
  const active = await activeKeys();
  return {
    keyId: active?.keyId || '',
    secretSet: Boolean(active?.keySecret),
    source: active?.source || 'none',
    mode: modeOf(active?.keyId),
    enabled: Boolean(active),
  };
};

const saveRazorpaySettings = async ({ keyId, keySecret, clear, updatedBy }) => {
  if (clear) {
    await RazorpaySetting.deleteMany({});
    return publicRazorpaySettings();
  }
  const id = String(keyId || '').trim();
  const secret = String(keySecret || '').trim();
  if (!KEY_ID.test(id)) throw fail('Key ID should look like rzp_test_… or rzp_live_…');
  const doc = (await storedDoc()) || new RazorpaySetting();
  const sameId = String(doc.keyId || '').trim() === id;
  const nextSecret = secret || (sameId ? String(doc.keySecret || '').trim() : '');
  if (nextSecret.length < 10) throw fail('Enter the key secret from the Razorpay dashboard');
  doc.keyId = id;
  doc.keySecret = nextSecret;
  doc.updatedBy = String(updatedBy || '').slice(0, 80);
  await doc.save();
  return publicRazorpaySettings();
};

module.exports = { activeKeys, publicRazorpaySettings, saveRazorpaySettings };
