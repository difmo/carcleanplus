const {
  confirmOnlinePayment,
  createPlanPaymentLink,
  readPaymentLink,
  readOrder,
  readCapturedPayment,
  openOrder,
  keys,
} = require('./paymentController');
const Vehicle = require('../models/Vehicle');
const AppNotification = require('../models/AppNotification');
const User = require('../models/User');
const { getCatalog } = require('../utils/catalogStore');
const { presentCatalog } = require('../utils/quote');
const { notifyUser } = require('../utils/notify');
const { findCity } = require('../utils/cities');

const listVehicles = async (req, res) => {
  const vehicles = await Vehicle.find({ user: req.user._id }).sort({ isDefault: -1, createdAt: -1 });
  return res.status(200).json({ success: true, data: vehicles });
};

const addVehicle = async (req, res) => {
  const name = String(req.body.name || '').trim();
  const category = String(req.body.category || '').trim();
  if (!name || !category) {
    return res.status(400).json({ success: false, message: 'Vehicle name and size are required' });
  }
  const catalog = await getCatalog();
  const known = new Set(catalog.prices.map((row) => String(row.category).toLowerCase()));
  if (!known.has(category.toLowerCase())) {
    return res.status(400).json({ success: false, message: `${category} is not a vehicle size we price` });
  }
  if (req.body.isDefault) {
    await Vehicle.updateMany({ user: req.user._id }, { isDefault: false });
  }
  const vehicle = await Vehicle.create({
    user: req.user._id,
    name,
    category,
    plate: String(req.body.plate || '').trim().toUpperCase().slice(0, 15),
    isDefault: Boolean(req.body.isDefault) || !(await Vehicle.exists({ user: req.user._id })),
  });
  return res.status(201).json({ success: true, data: vehicle });
};

const setDefaultVehicle = async (req, res) => {
  const vehicle = await Vehicle.findOne({ _id: req.params.id, user: req.user._id });
  if (!vehicle) return res.status(404).json({ success: false, message: 'Vehicle not found' });
  await Vehicle.updateMany({ user: req.user._id }, { isDefault: false });
  vehicle.isDefault = true;
  await vehicle.save();
  return res.status(200).json({ success: true, data: vehicle });
};

const removeVehicle = async (req, res) => {
  const vehicle = await Vehicle.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!vehicle) return res.status(404).json({ success: false, message: 'Vehicle not found' });
  return res.status(200).json({ success: true, message: 'Vehicle removed' });
};

const listNotifications = async (req, res) => {
  const items = await AppNotification.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(50);
  const unread = items.filter((item) => !item.read).length;
  return res.status(200).json({ success: true, unread, data: items });
};

const markNotificationsRead = async (req, res) => {
  await AppNotification.updateMany({ user: req.user._id, read: false }, { read: true });
  return res.status(200).json({ success: true });
};

const savePushToken = async (req, res) => {
  const token = String(req.body.token || '').trim();
  if (!token || token.length > 4096) {
    return res.status(400).json({ success: false, message: 'A push token is required' });
  }
  const user = await User.findById(req.user._id).select('+pushTokens');
  const kept = (user.pushTokens || []).filter((item) => item.token !== token);
  kept.push({ token, updatedAt: new Date() });
  user.pushTokens = kept.slice(-6);
  await user.save();
  return res.status(200).json({ success: true, message: 'This browser will get alerts' });
};

const removePushToken = async (req, res) => {
  const token = String(req.body.token || '').trim();
  if (!token) return res.status(400).json({ success: false, message: 'A push token is required' });
  await User.updateOne({ _id: req.user._id }, { $pull: { pushTokens: { token } } });
  return res.status(200).json({ success: true });
};

const blankPending = () => ({ name: '', linkId: '', url: '', orderId: '', amount: 0 });

const grantPlan = async (user, plan, validityDays = 30) => {
  user.planName = plan.name;
  user.planWashesLeft = (user.planWashesLeft || 0) + Number(plan.washes || 0);
  const days = Number(plan.validityDays) > 0 ? Number(plan.validityDays) : Number(validityDays) || 30;
  const expiry = new Date();
  expiry.setDate(expiry.getDate() + days);
  user.planExpiresAt = expiry;
  user.pendingPlan = blankPending();
  await user.save();
  await notifyUser(user._id, 'Wash plan added', `${plan.name} is on your account.`);
};

// What the app passes to the Razorpay checkout sheet. The key id is public.
const checkoutView = async (user) => {
  const pending = user.pendingPlan || {};
  const pair = await keys();
  const paise = Math.round(Number(pending.amount) * 100);
  if (!pending.orderId || !pair || paise < 100) return null;
  const contact = String(user.phone || '').replace(/\D/g, '').slice(-10);
  const email = String(user.email || '');
  const prefill = {};
  if (user.name) prefill.name = user.name;
  if (email.includes('@')) prefill.email = email;
  if (contact.length === 10) prefill.contact = contact;
  return {
    keyId: pair.keyId,
    orderId: pending.orderId,
    amount: paise,
    currency: 'INR',
    name: 'Car Clean Plus',
    description: `${pending.name} wash plan`,
    prefill,
  };
};

const planView = async (user, view) => {
  const pending = user.pendingPlan || {};
  const waiting = Boolean(pending.linkId || pending.orderId);
  return {
    plans: view.plans,
    planName: user.planName,
    washesLeft: user.planExpiresAt && new Date(user.planExpiresAt) < new Date() ? 0 : user.planWashesLeft,
    expiresAt: user.planExpiresAt,
    credit: user.credit,
    referralCode: user.referralCode,
    pendingPlan: waiting ? { name: pending.name || '', url: pending.url || '', checkout: await checkoutView(user) } : null,
    paymentsEnabled: Boolean(await keys()),
  };
};

// A plan bought in the app becomes active once Razorpay says the order is paid.
const settlePendingOrder = async (user) => {
  const orderId = user.pendingPlan?.orderId;
  if (!orderId) return false;
  const found = await readCapturedPayment(orderId);
  if (!found) return false;
  const view = await presentCatalog();
  const plan = (view.plans || []).find((item) => item.name === user.pendingPlan.name);
  if (!plan) return false;
  const expected = Number(user.pendingPlan.amount) > 0 ? Number(user.pendingPlan.amount) : Number(plan.amount);
  if (Number(found.order.amount) !== Math.round(expected * 100)) return false;
  const paymentId = found.payment.id;
  if ((user.planPayments || []).includes(paymentId)) {
    user.pendingPlan = blankPending();
    await user.save();
    return true;
  }
  user.planPayments = [...(user.planPayments || []), paymentId];
  await grantPlan(user, plan, view.plus?.validityDays);
  return true;
};

// A plan bought through a payment link becomes active once Razorpay says the
// link is paid. The app uses an order instead; links remain for the website.
const settlePendingPlan = async (user) => {
  if (user.pendingPlan?.orderId) {
    try {
      return await settlePendingOrder(user);
    } catch (error) {
      console.warn('Plan payment was not read:', error.message);
      return false;
    }
  }
  const linkId = user.pendingPlan?.linkId;
  if (!linkId) return false;
  try {
    const link = await readPaymentLink(linkId);
    if (!link) return false;
    if (link.status === 'paid') {
      const view = await presentCatalog();
      const plan = (view.plans || []).find((item) => item.name === user.pendingPlan.name);
      if (!plan) return false;
      if ((user.planPayments || []).includes(linkId)) {
        user.pendingPlan = blankPending();
        await user.save();
        return true;
      }
      user.planPayments = [...(user.planPayments || []), linkId];
      await grantPlan(user, plan, view.plus?.validityDays);
      return true;
    }
    if (['cancelled', 'expired'].includes(link.status)) {
      user.pendingPlan = blankPending();
      await user.save();
    }
    return false;
  } catch (error) {
    console.warn('Plan payment was not read:', error.message);
    return false;
  }
};

// Reuse an unpaid order for the same plan so Pay now does not start a second charge.
const ensurePlanOrder = async (user, plan, amount) => {
  const pending = user.pendingPlan || {};
  const same = pending.orderId && pending.name === plan.name && Number(pending.amount) === Number(amount);
  if (same) {
    try {
      const existing = await readOrder(pending.orderId);
      if (existing && (existing.status === 'created' || existing.status === 'attempted')) return existing;
    } catch (error) {
      console.warn('Plan order was not reused:', error.message);
    }
  }
  const stamp = Date.now().toString().slice(-8);
  return openOrder(amount, `plan${String(user._id).slice(-8)}${stamp}`);
};

const getPlan = async (req, res) => {
  const user = await User.findById(req.user._id);
  await settlePendingPlan(user);
  const view = await presentCatalog();
  return res.status(200).json({ success: true, data: await planView(user, view) });
};

const buyPlan = async (req, res) => {
  const view = await presentCatalog();
  const plan = (view.plans || []).find((item) => item.name === req.body.name);
  if (!plan) return res.status(404).json({ success: false, message: 'Plan not found' });
  const amount = Number(plan.amount) || 0;
  const user = await User.findById(req.user._id);

  // The in-app sheet already paid. Verify the signature and turn the plan on.
  if (req.body.razorpay_payment_id) {
    const paymentId = String(req.body.razorpay_payment_id);
    if ((user.planPayments || []).includes(paymentId)) {
      return res.status(400).json({ success: false, message: 'That payment was already used for a plan' });
    }
    const sameOrder = user.pendingPlan?.orderId && user.pendingPlan.orderId === String(req.body.razorpay_order_id || '');
    const expected = sameOrder && Number(user.pendingPlan.amount) > 0 ? Number(user.pendingPlan.amount) : amount;
    const check = await confirmOnlinePayment({
      orderId: req.body.razorpay_order_id,
      paymentId,
      signature: req.body.razorpay_signature,
      expectedRupees: expected,
    });
    if (!check.ok) return res.status(400).json({ success: false, message: check.reason });
    user.planPayments = [...(user.planPayments || []), paymentId];
    await grantPlan(user, plan, view.plus?.validityDays);
    return res.status(200).json({ success: true, message: `${plan.name} is on your account`, data: await planView(user, view) });
  }

  const settled = await settlePendingPlan(user);
  if (settled && user.planName === plan.name) {
    return res.status(200).json({ success: true, message: `${plan.name} is on your account`, data: await planView(user, view) });
  }

  if (!(await keys())) {
    return res.status(503).json({ success: false, message: 'Online payment is not configured on the server' });
  }
  if (amount < 1) {
    return res.status(400).json({ success: false, message: 'This plan has no price set' });
  }

  // App: open Razorpay checkout in the app. The website still gets a payment link.
  if (req.body.inApp) {
    const order = await ensurePlanOrder(user, plan, amount);
    if (!order || !order.id) {
      return res.status(503).json({ success: false, message: 'Razorpay could not start the payment' });
    }
    user.pendingPlan = { name: plan.name, linkId: '', url: '', orderId: order.id, amount };
    await user.save();
    return res.status(200).json({
      success: true,
      message: `Pay ₹${amount} to turn on ${plan.name}`,
      checkout: checkoutView(user),
      data: await planView(user, view),
    });
  }

  const link = await createPlanPaymentLink(user, plan);
  user.pendingPlan = { name: plan.name, linkId: link.id, url: link.short_url, orderId: '', amount: 0 };
  await user.save();
  return res.status(200).json({
    success: true,
    message: `Pay ₹${amount} to turn on ${plan.name}`,
    paymentUrl: link.short_url,
    data: await planView(user, view),
  });
};

const listAddresses = async (req, res) => {
  const user = await User.findById(req.user._id);
  return res.status(200).json({ success: true, data: user.addresses || [] });
};

const addAddress = async (req, res) => {
  const address = String(req.body.address || '').trim();
  const city = findCity(req.body.city);
  if (address.length < 8) {
    return res.status(400).json({ success: false, message: 'Add the full address where the vehicle is parked' });
  }
  if (!city) {
    return res.status(400).json({ success: false, message: `${req.body.city || 'This city'} is outside the service area` });
  }
  const user = await User.findById(req.user._id);
  const makeDefault = Boolean(req.body.isDefault) || !(user.addresses || []).length;
  if (makeDefault) user.addresses.forEach((row) => { row.isDefault = false; });
  const lat = Number(req.body.latitude);
  const lng = Number(req.body.longitude);
  user.addresses.push({
    label: String(req.body.label || 'Home').trim().slice(0, 30) || 'Home',
    address: address.slice(0, 300),
    city: city.name,
    latitude: Number.isFinite(lat) ? lat : undefined,
    longitude: Number.isFinite(lng) ? lng : undefined,
    isDefault: makeDefault,
  });
  if (makeDefault) {
    user.address = address;
    user.city = city.name;
  }
  await user.save();
  return res.status(201).json({ success: true, data: user.addresses });
};

const setDefaultAddress = async (req, res) => {
  const user = await User.findById(req.user._id);
  const row = user.addresses.id(req.params.id);
  if (!row) return res.status(404).json({ success: false, message: 'Address not found' });
  user.addresses.forEach((item) => { item.isDefault = String(item._id) === String(row._id); });
  user.address = row.address;
  user.city = row.city;
  await user.save();
  return res.status(200).json({ success: true, data: user.addresses });
};

const removeAddress = async (req, res) => {
  const user = await User.findById(req.user._id);
  const row = user.addresses.id(req.params.id);
  if (!row) return res.status(404).json({ success: false, message: 'Address not found' });
  const wasDefault = row.isDefault;
  row.deleteOne();
  if (wasDefault && user.addresses.length) {
    user.addresses[0].isDefault = true;
    user.address = user.addresses[0].address;
    user.city = user.addresses[0].city;
  }
  await user.save();
  return res.status(200).json({ success: true, data: user.addresses });
};

const applyReferral = async (req, res) => {
  const code = String(req.body.code || '').trim().toUpperCase();
  if (!code) return res.status(400).json({ success: false, message: 'Enter a referral code' });
  if (code === String(req.user.referralCode || '').toUpperCase()) {
    return res.status(400).json({ success: false, message: 'That is your own code' });
  }
  const owner = await User.findOne({ referralCode: code });
  if (!owner) return res.status(404).json({ success: false, message: 'Referral code not found' });
  if (req.user.credit > 0) {
    return res.status(400).json({ success: false, message: 'A referral is already on this account' });
  }
  const user = await User.findById(req.user._id);
  user.credit = (user.credit || 0) + 50;
  owner.credit = (owner.credit || 0) + 50;
  await user.save();
  await owner.save();
  await notifyUser(user._id, 'Referral credit', '₹50 was added to your account.');
  await notifyUser(owner._id, 'Referral credit', `${user.name || 'A friend'} used your code. ₹50 was added.`);
  return res.status(200).json({ success: true, message: '₹50 added for you and your friend', credit: user.credit });
};

module.exports = {
  listVehicles,
  addVehicle,
  setDefaultVehicle,
  removeVehicle,
  listAddresses,
  addAddress,
  setDefaultAddress,
  removeAddress,
  listNotifications,
  markNotificationsRead,
  savePushToken,
  removePushToken,
  getPlan,
  buyPlan,
  applyReferral,
};
