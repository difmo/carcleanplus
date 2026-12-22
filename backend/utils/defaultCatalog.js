const services = [
  'Basic Wash',
  'Premium Wash',
  'Complete Clean',
  'Festive Offer',
  'Waterless Wash',
];

const table = {
  Compact: [299, 499, 699, 899, 349],
  Standard: [399, 599, 799, 999, 449],
  Large: [499, 699, 899, 1199, 549],
  'Premium Compact': [499, 699, 899, 1099, 549],
  'Premium Standard': [599, 799, 999, 1299, 649],
  'Premium Large': [699, 899, 1199, 1499, 749],
  Premium: [699, 899, 1199, 1499, 749],
  Bike: [149, 249, 349, 399, 199],
};

const defaultPrices = Object.entries(table).flatMap(([category, amounts]) =>
  services.map((service, index) => ({
    category,
    service,
    amount: amounts[index],
  })),
);

const defaultAddons = [
  { name: 'Wax', amount: 149, durationMins: 0, active: true },
  { name: 'Interior', amount: 199, durationMins: 0, active: true },
  { name: 'Engine bay', amount: 249, durationMins: 0, active: true },
  { name: 'Underbody Cleaning', amount: 82, durationMins: 10, active: true },
  { name: 'Hybrid Ceramic Coat', amount: 225, durationMins: 20, active: true },
  { name: 'Exterior Plastic Polish', amount: 46, durationMins: 5, active: true },
  { name: 'Alloy Wheel Cleaning & Coating', amount: 153, durationMins: 15, active: true },
  { name: 'Windshield Cleaning Tablet & Refill', amount: 43, durationMins: 5, active: true },
  { name: 'Interior Vacuum & Dashboard Polish', amount: 171, durationMins: 19, active: true },
  { name: 'Seat Cleaning', amount: 343, durationMins: 40, active: true },
  { name: 'Roof Cleaning', amount: 189, durationMins: 20, active: true },
  { name: 'Floor Deep Cleaning', amount: 130, durationMins: 0, active: true },
  { name: 'Door Deep Cleaning', amount: 219, durationMins: 0, active: true },
  { name: 'Door Polish', amount: 81, durationMins: 8, active: true },
  { name: 'Rat Repellent', amount: 144, durationMins: 5, active: true },
  { name: '30 Days Air Freshener', amount: 69, durationMins: 1, active: true },
  { name: 'Tissue Box (Wet Wipes)', amount: 26, durationMins: 0, active: true },
  { name: '340 GSM Microfiber Cloth', amount: 53, durationMins: 0, active: true },
];

const defaultPlans = [
  { name: 'City 4', washes: 4, amount: 999, service: 'Basic Wash', bestValue: false, validityDays: 30 },
  { name: 'City 8', washes: 8, amount: 1799, service: 'Basic Wash', bestValue: true, validityDays: 30 },
];

// Marketing copy for the customer Plus / wash-plans screen. Admin can override
// any of these through PUT /api/catalog with a `plus` object.
const defaultPlus = {
  brand: 'Car Clean Plus',
  headline: 'Wash more,\npay less.',
  subtitle: 'Buy a pack of doorstep washes and use them over 30 days.',
  chooseTitle: 'Choose a plan',
  benefitsTitle: 'What you get',
  bestValueBadge: 'BEST VALUE',
  validityDays: 30,
  benefits: [
    { text: 'Doorstep washes at a lower price per wash', icon: 'savings' },
    { text: 'Use a plan wash at checkout with one tap', icon: 'touch' },
    { text: 'Same trained washers and before/after photos', icon: 'verified' },
    { text: 'Valid for 30 days from purchase', icon: 'calendar' },
  ],
};

// Public site assets used until an admin overrides image URLs via PUT /api/catalog.
const site = 'https://www.carcleanplus.com/assets';
const pics = {
  basic: `${site}/basic%20wash-ue5bhQqQ.png`,
  wash: `${site}/wash%20car-Az0y3x_2.png`,
  complete: `${site}/Complete%20Detailing-DJCmo2WG.png`,
  interior: `${site}/Interior%20Cleaning-D-G4YyAv.png`,
  tyre: `${site}/Tyre%20_%20Rim%20Shine-DUe_4UKd.png`,
  engine: `${site}/engin%20clean%20car%20plus-CJCzq_KY.png`,
  seats: `${site}/seat2-Cv9-8X4v.png`,
  before: `${site}/befor%20vs%20after1-BGo_z7VV.png`,
  after: `${site}/before%20vs%20after2-ChOlDmDp.png`,
  home: `${site}/home%20section-CCkhK4i5.png`,
};

// What the customer app shows for each service. The admin can override any of
// these through PUT /api/catalog with a `services` array.
const defaultServices = [
  {
    name: 'Basic Wash',
    title: 'Smart Wash',
    tagline: 'Foam wash, rinse and dry at your door',
    description:
      'A quick doorstep wash for regular upkeep. Road dust and grime come off with a pH-neutral foam, then the car is rinsed and hand dried with microfibre.',
    durationMins: 45,
    inclusions: ['Exterior foam wash', 'Tyre and rim clean', 'Microfibre hand dry', 'Glass wipe'],
    group: 'wash',
    popular: true,
    image: pics.basic,
    images: [pics.basic, pics.tyre, pics.before],
  },
  {
    name: 'Premium Wash',
    title: 'Premium Wash',
    tagline: 'Pressure wash plus interior vacuum',
    description:
      'Everything in the Smart Wash plus a high-pressure rinse, a full interior vacuum and a dashboard wipe-down so the cabin feels fresh again.',
    durationMins: 75,
    inclusions: ['High-pressure foam wash', 'Interior vacuum', 'Dashboard and console wipe', 'Tyre dressing'],
    group: 'wash',
    popular: true,
    image: pics.wash,
    images: [pics.wash, pics.interior, pics.tyre],
  },
  {
    name: 'Complete Clean',
    title: 'Complete Clean',
    tagline: 'Deep interior and exterior detail',
    description:
      'A deep clean inside and out. Seats, mats and door pads are cleaned, the exterior gets a foam wash and a polish for a lasting shine.',
    durationMins: 120,
    inclusions: ['Exterior foam wash and polish', 'Seat and mat cleaning', 'Door pad and roof wipe', 'Interior vacuum', 'Tyre dressing'],
    group: 'detailing',
    popular: true,
    image: pics.complete,
    images: [pics.complete, pics.seats, pics.interior, pics.home],
  },
  {
    name: 'Festive Offer',
    title: 'Festive Detail',
    tagline: 'A new-car shine for the season',
    description:
      'Our festive package: a full detail with wax protection so your vehicle looks its best for the celebrations.',
    durationMins: 150,
    inclusions: ['Complete Clean included', 'Wax coat', 'Engine bay wipe', 'Fragrance'],
    group: 'detailing',
    popular: false,
    image: pics.engine,
    images: [pics.engine, pics.complete, pics.after],
  },
  {
    name: 'Waterless Wash',
    title: 'Waterless Wash',
    tagline: 'Eco wash that uses almost no water',
    description:
      'An eco-friendly spray-and-wipe wash that cleans where the vehicle is parked, without a hose. Ideal for basements and society parking.',
    durationMins: 40,
    inclusions: ['Waterless spray wash', 'Microfibre wipe', 'Glass clean', 'Tyre shine'],
    group: 'eco',
    popular: false,
    image: pics.home,
    images: [pics.home, pics.wash, pics.basic],
  },
];

module.exports = {
  defaultPrices,
  defaultAddons,
  defaultPlans,
  defaultPlus,
  defaultServices,
  services,
};
