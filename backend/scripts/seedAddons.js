require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const { getCatalog } = require('../utils/catalogStore');
const { defaultAddons } = require('../utils/defaultCatalog');

const seedAddons = async () => {
  await connectDB();
  const catalog = await getCatalog();
  const existing = Array.isArray(catalog.addons) ? catalog.addons : [];
  const byName = new Map(existing.map((item) => [item.name, item]));

  let inserted = 0;
  let updated = 0;

  for (const addon of defaultAddons) {
    if (byName.has(addon.name)) {
      const current = byName.get(addon.name);
      current.amount = addon.amount;
      current.durationMins = Number(addon.durationMins) || 0;
      if (current.active === undefined) current.active = addon.active !== false;
      updated += 1;
    } else {
      catalog.addons.push({
        name: addon.name,
        amount: addon.amount,
        durationMins: Number(addon.durationMins) || 0,
        active: addon.active !== false,
      });
      inserted += 1;
    }
  }

  await catalog.save();
  console.log(`Catalog add-ons synced: ${inserted} inserted, ${updated} updated, ${catalog.addons.length} total.`);
  await mongoose.disconnect();
};

seedAddons().catch((err) => {
  console.error('Failed to seed add-ons:', err);
  process.exit(1);
});
