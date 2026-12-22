const FestivalSetting = require('../models/FestivalSetting');
const Promo = require('../models/Promo');
const Booking = require('../models/Booking');
const { getCatalog } = require('./catalogStore');
const { defaultServices, defaultPlans, defaultPlus } = require('./defaultCatalog');
const { findCity, cityList, distanceKm } = require('./cities');

const discountNumber = (value) => {
  const match = String(value ?? '').match(/\d+(?:\.\d+)?/);
  return match ? Number(match[0]) : NaN;
};

const applyFestival = (prices, festival) => {
  if (!festival || !festival.isOfferActive) return prices.map((row) => ({ ...row }));
  const discount = discountNumber(festival.customDiscount);
  const offerPrice = Number(festival.customOfferPrice);
  return prices.map((row) => {
    let amount = Number(row.amount) || 0;
    if (Number.isFinite(discount) && discount > 0 && discount < 100) {
      amount = Math.round(amount * (1 - discount / 100));
    }
    if (row.service === 'Festive Offer' && Number.isFinite(offerPrice) && offerPrice > 0) {
      amount = Math.round(offerPrice);
    }
    return { ...row, amount };
  });
};

const isOn = (row) => row.active !== false;

const asPlain = (row) => (typeof row?.toObject === 'function' ? row.toObject() : row);

// Saved service rows win over the defaults, field by field.
const mergeServices = (saved = []) => {
  const byName = new Map(defaultServices.map((row) => [row.name, { ...row }]));
  saved.forEach((row) => {
    if (!row || !row.name) return;
    const plain = asPlain(row);
    const base = byName.get(plain.name) || {};
    const next = { ...base };
    Object.entries(plain).forEach(([key, value]) => {
      if (key === '_id' || value === undefined || value === null) return;
      if (Array.isArray(value) && value.length === 0 && Array.isArray(base[key])) return;
      next[key] = value;
    });
    byName.set(plain.name, next);
  });
  return Array.from(byName.values());
};

// Saved plan rows keep admin prices; defaults fill marketing flags and validity.
const mergePlans = (saved = []) => {
  const defaults = defaultPlans.map((row) => ({ ...row }));
  if (!Array.isArray(saved) || saved.length === 0) return defaults;
  return saved
    .map((row) => {
      const plain = asPlain(row);
      if (!plain || !plain.name) return null;
      const base = defaults.find((item) => item.name === plain.name) || {};
      const next = { ...base };
      Object.entries(plain).forEach(([key, value]) => {
        if (key === '_id' || value === undefined || value === null) return;
        next[key] = value;
      });
      return next;
    })
    .filter(Boolean);
};

const mergePlus = (saved) => {
  const next = {
    ...defaultPlus,
    benefits: defaultPlus.benefits.map((row) => ({ ...row })),
  };
  if (!saved) return next;
  const plain = asPlain(saved);
  Object.entries(plain).forEach(([key, value]) => {
    if (key === '_id' || value === undefined || value === null) return;
    if (key === 'benefits' && Array.isArray(value) && value.length === 0) return;
    next[key] = value;
  });
  return next;
};

// Real numbers for the service cards: bookings in the last 30 days and the
// average customer rating.
const serviceStats = async () => {
  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const [recent, ratings] = await Promise.all([
    Booking.aggregate([
      { $match: { createdAt: { $gte: since }, status: { $nin: ['lead', 'blocked', 'cancelled'] } } },
      { $group: { _id: '$service', count: { $sum: 1 } } },
    ]),
    Booking.aggregate([
      { $match: { rating: { $gte: 1 } } },
      { $group: { _id: '$service', average: { $avg: '$rating' }, count: { $sum: 1 } } },
    ]),
  ]);
  const stats = {};
  recent.forEach((row) => {
    if (!row._id) return;
    stats[row._id] = { ...(stats[row._id] || {}), bookings30d: row.count };
  });
  ratings.forEach((row) => {
    if (!row._id) return;
    stats[row._id] = {
      ...(stats[row._id] || {}),
      rating: Math.round(row.average * 10) / 10,
      ratingCount: row.count,
    };
  });
  return stats;
};

const presentCatalog = async ({ includeInactive = false, withStats = false } = {}) => {
  const catalog = await getCatalog();
  const festival = await FestivalSetting.findOne().sort({ updatedAt: -1 });
  const sourcePrices = includeInactive ? catalog.prices : catalog.prices.filter(isOn);
  const sourceAddons = includeInactive ? catalog.addons : catalog.addons.filter(isOn);
  const prices = applyFestival(
    sourcePrices.map((row) => ({
      category: row.category,
      service: row.service,
      amount: row.amount,
      active: row.active !== false,
    })),
    festival,
  );
  const basePrices = sourcePrices.map((row) => ({
    category: row.category,
    service: row.service,
    amount: row.amount,
    active: row.active !== false,
  }));
  let stats = {};
  if (withStats) {
    try {
      stats = await serviceStats();
    } catch (error) {
      console.warn('Service stats were not loaded:', error.message);
    }
  }
  return {
    prices,
    basePrices,
    services: mergeServices(catalog.services),
    cities: cityList(),
    stats,
    addons: sourceAddons.map((row) => ({
      name: row.name,
      amount: row.amount,
      durationMins: Number(row.durationMins) || 0,
      active: row.active !== false,
    })),
    plans: mergePlans(catalog.plans),
    plus: mergePlus(catalog.plus),
    slotCapacity: catalog.slotCapacity,
    freeRadiusKm: catalog.freeRadiusKm,
    zoneKm: catalog.zoneKm,
    travelFee: catalog.travelFee,
    staffPayPerJob: catalog.staffPayPerJob,
    gstPercent: catalog.gstPercent,
    festival: festival
      ? {
          activeFestival: festival.activeFestival,
          isOfferActive: festival.isOfferActive,
          customOfferPrice: festival.customOfferPrice,
          customDiscount: festival.customDiscount,
        }
      : null,
  };
};

const buildQuote = async ({
  category,
  service,
  addonNames = [],
  city,
  latitude,
  longitude,
  promoCode,
  providesWaterElectricity = false,
  usePlan = false,
  useCredit = false,
  user,
}) => {
  const view = await presentCatalog();
  const cityRow = findCity(city);
  if (!cityRow) {
    return { refused: true, reason: `${city || 'This city'} is outside the service area` };
  }

  let travel = 0;
  let kilometres = null;
  const lat = Number(latitude);
  const lng = Number(longitude);
  if (Number.isFinite(lat) && Number.isFinite(lng)) {
    kilometres = distanceKm(cityRow.latitude, cityRow.longitude, lat, lng);
    if (kilometres > view.zoneKm) {
      return {
        refused: true,
        reason: `That pin is ${kilometres.toFixed(1)} km from ${cityRow.name}. Washes stop at ${view.zoneKm} km.`,
      };
    }
    if (kilometres > view.freeRadiusKm) travel = Number(view.travelFee) || 0;
  }

  const baseRow = view.prices.find(
    (row) =>
      String(row.category).toLowerCase() === String(category || '').toLowerCase() &&
      String(row.service).toLowerCase() === String(service || '').toLowerCase(),
  );
  const base = baseRow ? Number(baseRow.amount) || 0 : 0;
  if (!base) {
    return { refused: true, reason: 'Price is unavailable for this vehicle' };
  }

  const { addonLines, ignoredAddons } = resolveAddons({
    category,
    service,
    addonNames,
    catalogAddons: view.addons,
  });
  const addonTotal = addonLines.reduce((sum, line) => sum + line.price, 0);

  let discount = 0;
  let promo = null;
  if (promoCode) {
    promo = await Promo.findOne({ code: String(promoCode).trim().toUpperCase(), active: true });
    if (!promo) return { refused: true, reason: 'That promo code is not active' };
    if (promo.maxUses > 0 && promo.used >= promo.maxUses) {
      return { refused: true, reason: 'That promo code is used up' };
    }
    discount = promo.kind === 'percent'
      ? Math.round((base + addonTotal) * (Number(promo.value) || 0) / 100)
      : Math.round(Number(promo.value) || 0);
  }

  let planUsed = false;
  if (usePlan && user) {
    const plan = (view.plans || []).find((row) => row.name === user.planName);
    const expired = user.planExpiresAt && new Date(user.planExpiresAt) < new Date();
    if (!(user.planWashesLeft > 0) || expired) {
      return { refused: true, reason: 'There are no plan washes left on this account' };
    }
    if (plan && plan.service && String(plan.service).toLowerCase() !== String(service || '').toLowerCase()) {
      return { refused: true, reason: `Your ${plan.name} plan covers ${plan.service} only` };
    }
    discount += base;
    planUsed = true;
  }

  const hasWaterElectricity = Boolean(providesWaterElectricity);
  const waterElectricityDiscount = hasWaterElectricity ? 100 : 0;
  discount += waterElectricityDiscount;

  let subtotal = Math.max(0, base + addonTotal - discount) + travel;
  let creditUsed = 0;
  if (useCredit && user && user.credit > 0) {
    creditUsed = Math.min(user.credit, subtotal);
    subtotal -= creditUsed;
  }

  return {
    refused: false,
    base,
    addonLines,
    ignoredAddons,
    discount,
    waterElectricityDiscount,
    providesWaterElectricity: hasWaterElectricity,
    travelFee: travel,
    creditUsed,
    total: subtotal,
    kilometres,
    planUsed,
    promo,
  };
};

// Shared add-on resolution rules used by both POST /catalog/quote and PUT /booking/:id.
const SERVICE_INCLUDED_ADDONS = {
  'premium wash': ['interior vacuum & dashboard polish', 'interior'],
  'complete clean': ['interior vacuum & dashboard polish', 'interior', 'seat cleaning'],
  'festive offer': ['interior vacuum & dashboard polish', 'interior', 'seat cleaning'],
};

const CAR_ONLY_ADDONS = new Set([
  'engine bay',
  'underbody cleaning',
  'hybrid ceramic coat',
  'exterior plastic polish',
  'alloy wheel cleaning & coating',
  'windshield cleaning tablet & refill',
  'interior vacuum & dashboard polish',
  'seat cleaning',
  'roof cleaning',
  'floor deep cleaning',
  'door deep cleaning',
  'door polish',
  'rat repellent',
  '30 days air freshener',
  'tissue box (wet wipes)',
  '340 gsm microfiber cloth',
]);

const resolveAddons = ({ category, service, addonNames = [], catalogAddons = [] }) => {
  const catLower = String(category || '').trim().toLowerCase();
  const svcLower = String(service || '').trim().toLowerCase();
  const isBike = catLower === 'bike';
  const includedForService = new Set(SERVICE_INCLUDED_ADDONS[svcLower] || []);

  const byLower = new Map();
  catalogAddons.forEach((addon) => {
    if (!addon || !addon.name || addon.active === false) return;
    byLower.set(String(addon.name).trim().toLowerCase(), addon);
  });

  const addonLines = [];
  const ignoredAddons = [];
  const seen = new Set();

  (Array.isArray(addonNames) ? addonNames : []).forEach((raw) => {
    const label = String(raw ?? '').trim();
    if (!label) return;
    const key = label.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);

    const match = byLower.get(key);
    if (!match) {
      ignoredAddons.push(label);
      return;
    }
    if (isBike && CAR_ONLY_ADDONS.has(key)) {
      ignoredAddons.push(match.name);
      return;
    }
    if (includedForService.has(key)) {
      ignoredAddons.push(match.name);
      return;
    }
    addonLines.push({ name: match.name, price: Number(match.amount) || 0 });
  });

  return { addonLines, ignoredAddons };
};

module.exports = { presentCatalog, buildQuote, resolveAddons, applyFestival, discountNumber };
