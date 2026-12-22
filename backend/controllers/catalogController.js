const Catalog = require('../models/Catalog');
const { getCatalog } = require('../utils/catalogStore');
const { presentCatalog, buildQuote } = require('../utils/quote');

const clip = (value, max) => String(value ?? '').trim().slice(0, max);

const cleanServices = (rows) => {
  if (!Array.isArray(rows) || rows.length === 0) {
    return { error: 'Add at least one wash' };
  }
  const services = [];
  for (const row of rows) {
    const name = clip(row?.name, 80);
    if (!name) return { error: 'Each wash needs its price name' };
    const image = clip(row?.image, 400000);
    if (String(row?.image ?? '').trim().length > 400000) {
      return { error: `${name} photo is too large. Use a smaller image.` };
    }
    const images = [];
    for (const item of Array.isArray(row?.images) ? row.images : []) {
      const url = clip(item, 400000);
      if (String(item ?? '').trim().length > 400000) {
        return { error: `${name} photo is too large. Use a smaller image.` };
      }
      if (url) images.push(url);
      if (images.length >= 6) break;
    }
    const group = ['wash', 'detailing', 'eco'].includes(row?.group) ? row.group : 'wash';
    services.push({
      name,
      title: clip(row?.title, 80) || name,
      tagline: clip(row?.tagline, 160),
      description: clip(row?.description, 800),
      durationMins: Math.max(0, Math.round(Number(row?.durationMins) || 0)),
      inclusions: (Array.isArray(row?.inclusions) ? row.inclusions : [])
        .map((item) => clip(item, 120))
        .filter(Boolean)
        .slice(0, 12),
      group,
      popular: row?.popular === true,
      image,
      images,
    });
  }
  return { services };
};

const cleanPrices = (rows) => {
  if (!Array.isArray(rows) || rows.length === 0) {
    return { error: 'Add prices for the washes' };
  }
  const prices = [];
  const seen = new Set();
  for (const row of rows) {
    const category = clip(row?.category, 40);
    const service = clip(row?.service, 80);
    if (!category || !service) continue;
    const key = `${category}|${service}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const amount = Math.round(Number(row?.amount));
    if (!Number.isFinite(amount) || amount < 0 || amount > 100000) {
      return { error: `Price for ${service} (${category}) must be a rupee amount` };
    }
    prices.push({
      category,
      service,
      amount,
      active: row?.active !== false,
    });
  }
  if (!prices.length) return { error: 'Add prices for the washes' };
  return { prices };
};

const PLAN_ICONS = ['savings', 'touch', 'verified', 'calendar', 'check'];

const cleanPlans = (rows) => {
  if (!Array.isArray(rows) || rows.length === 0) return { error: 'Add at least one wash plan' };
  const plans = [];
  const seen = new Set();
  for (const row of rows) {
    const name = clip(row?.name, 80);
    if (!name) return { error: 'Each plan needs a name' };
    const key = name.toLowerCase();
    if (seen.has(key)) return { error: `Two plans are both called ${name}` };
    seen.add(key);
    const washes = Math.round(Number(row?.washes));
    const amount = Math.round(Number(row?.amount));
    if (!Number.isFinite(washes) || washes < 1 || washes > 100) {
      return { error: `${name} needs a wash count` };
    }
    if (!Number.isFinite(amount) || amount < 0 || amount > 100000) {
      return { error: `${name} needs a price` };
    }
    const days = Math.round(Number(row?.validityDays) || 30);
    plans.push({
      name,
      washes,
      amount,
      service: clip(row?.service, 80) || 'Basic Wash',
      bestValue: row?.bestValue === true,
      validityDays: days > 0 ? days : 30,
    });
  }
  return { plans };
};

const cleanPlus = (row) => {
  if (!row || typeof row !== 'object' || Array.isArray(row)) {
    return { error: 'Plan page copy is missing' };
  }
  const benefits = (Array.isArray(row.benefits) ? row.benefits : [])
    .map((item) => ({
      text: clip(item?.text, 200),
      icon: PLAN_ICONS.includes(item?.icon) ? item.icon : 'check',
    }))
    .filter((item) => item.text)
    .slice(0, 8);
  const days = Math.round(Number(row.validityDays) || 30);
  return {
    plus: {
      brand: clip(row.brand, 80) || 'Car Clean Plus',
      headline: clip(row.headline, 160) || 'Wash more,\npay less.',
      subtitle: clip(row.subtitle, 280),
      chooseTitle: clip(row.chooseTitle, 80) || 'Choose a plan',
      benefitsTitle: clip(row.benefitsTitle, 80) || 'What you get',
      bestValueBadge: clip(row.bestValueBadge, 40) || 'BEST VALUE',
      validityDays: days > 0 ? days : 30,
      benefits,
    },
  };
};

const readCatalog = async (req, res) => {
  const includeInactive = req.user && (req.user.role === 'admin' || req.user.role === 'superadmin');
  const data = await presentCatalog({ includeInactive, withStats: true });
  return res.status(200).json({ success: true, data });
};

const updateCatalog = async (req, res) => {
  const catalog = await getCatalog();
  if (req.body.services !== undefined) {
    const cleaned = cleanServices(req.body.services);
    if (cleaned.error) return res.status(400).json({ success: false, message: cleaned.error });
    catalog.services = cleaned.services;
  }
  if (req.body.prices !== undefined) {
    const cleaned = cleanPrices(req.body.prices);
    if (cleaned.error) return res.status(400).json({ success: false, message: cleaned.error });
    catalog.prices = cleaned.prices;
  }
  if (req.body.plans !== undefined) {
    const cleaned = cleanPlans(req.body.plans);
    if (cleaned.error) return res.status(400).json({ success: false, message: cleaned.error });
    catalog.plans = cleaned.plans;
  }
  if (req.body.plus !== undefined) {
    const cleaned = cleanPlus(req.body.plus);
    if (cleaned.error) return res.status(400).json({ success: false, message: cleaned.error });
    catalog.plus = cleaned.plus;
  }
  const fields = [
    'addons',
    'slotCapacity',
    'freeRadiusKm',
    'zoneKm',
    'travelFee',
    'staffPayPerJob',
    'gstPercent',
  ];
  fields.forEach((field) => {
    if (req.body[field] !== undefined) catalog[field] = req.body[field];
  });
  await catalog.save();
  const includeInactive = req.user && (req.user.role === 'admin' || req.user.role === 'superadmin');
  const data = await presentCatalog({ includeInactive });
  return res.status(200).json({ success: true, message: 'Prices saved', data });
};

const quote = async (req, res) => {
  const result = await buildQuote({
    category: req.body.category,
    service: req.body.service,
    addonNames: req.body.addons || [],
    city: req.body.city,
    latitude: req.body.latitude,
    longitude: req.body.longitude,
    promoCode: req.body.promoCode,
    providesWaterElectricity: Boolean(req.body.providesWaterElectricity),
    usePlan: Boolean(req.body.usePlan),
    useCredit: Boolean(req.body.useCredit),
    user: req.user,
  });
  if (result.refused) {
    return res.status(400).json({ success: false, message: result.reason });
  }
  return res.status(200).json({
    success: true,
    data: {
      base: result.base,
      addons: result.addonLines,
      ignoredAddons: result.ignoredAddons || [],
      discount: result.discount,
      waterElectricityDiscount: result.waterElectricityDiscount,
      travelFee: result.travelFee,
      creditUsed: result.creditUsed,
      total: result.total,
      kilometres: result.kilometres,
      planUsed: Boolean(result.planUsed),
    },
  });
};

module.exports = { readCatalog, updateCatalog, quote, Catalog };
