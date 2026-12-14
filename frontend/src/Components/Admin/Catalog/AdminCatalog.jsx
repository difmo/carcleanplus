import React, { useEffect, useMemo, useState } from 'react';
import { FiCheck, FiCheckCircle, FiChevronDown, FiChevronUp, FiImage, FiPlus, FiSave, FiTrash2 } from 'react-icons/fi';
import { BASE_URL, fetchWithAuth } from '../../../utils/api';

const CAR_SIZES = [
  'Compact',
  'Standard',
  'Large',
  'Premium Compact',
  'Premium Standard',
  'Premium Large',
  'Premium',
];

const SIZE_ORDER = [...CAR_SIZES, 'Bike'];

const GROUPS = [
  { value: 'wash', label: 'Wash' },
  { value: 'detailing', label: 'Detailing' },
  { value: 'eco', label: 'Eco' },
];

const PLAN_ICONS = [
  { value: 'savings', label: 'Savings' },
  { value: 'touch', label: 'One tap' },
  { value: 'verified', label: 'Verified' },
  { value: 'calendar', label: 'Calendar' },
  { value: 'check', label: 'Check' },
];

const fieldClass =
  'w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm font-light text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/60';

const discountNumber = (value) => {
  const match = String(value ?? '').match(/\d+(?:\.\d+)?/);
  return match ? Number(match[0]) : 0;
};

const saleAmount = (base, percent, offerOn) => {
  const amount = Math.round(Number(base) || 0);
  if (!offerOn || percent <= 0 || percent >= 100) return amount;
  return Math.round(amount * (1 - percent / 100));
};

const durationLabel = (mins) => {
  const durationMins = Math.round(Number(mins) || 0);
  if (durationMins <= 0) return '';
  if (durationMins < 60) return `${durationMins} mins`;
  const hours = Math.floor(durationMins / 60);
  const minutes = durationMins % 60;
  if (minutes === 0) return `${hours} hr${hours > 1 ? 's' : ''}`;
  return `${hours} hr ${minutes} mins`;
};

const rupees = (amount) => `₹${Math.round(Number(amount) || 0)}`;

const compressImage = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read that photo'));
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const max = 960;
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.72));
      };
      img.onerror = () => reject(new Error('Could not read that photo'));
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });

const shapeService = (row) => ({
  name: row.name || '',
  title: row.title || row.name || '',
  tagline: row.tagline || '',
  description: row.description || '',
  durationMins: String(row.durationMins ?? ''),
  inclusions: Array.isArray(row.inclusions) && row.inclusions.length ? row.inclusions.map(String) : [''],
  group: GROUPS.some((item) => item.value === row.group) ? row.group : 'wash',
  popular: row.popular === true,
  image: row.image || '',
  images: Array.isArray(row.images) ? row.images.map(String).filter(Boolean) : [],
});

const shapePrice = (row) => ({
  category: row.category || '',
  service: row.service || '',
  amount: row.amount === 0 || row.amount ? String(row.amount) : '',
  active: row.active !== false,
});

const AdminCatalog = () => {
  const [services, setServices] = useState([]);
  const [prices, setPrices] = useState([]);
  const [stats, setStats] = useState({});
  const [offerOn, setOfferOn] = useState(false);
  const [discount, setDiscount] = useState('');
  const [plans, setPlans] = useState([]);
  const [plus, setPlus] = useState({
    brand: '',
    headline: '',
    subtitle: '',
    chooseTitle: '',
    benefitsTitle: '',
    bestValueBadge: '',
    validityDays: '30',
    benefits: [],
  });
  const [section, setSection] = useState('washes');
  const [activeWash, setActiveWash] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ text: '', type: '' });

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const [catalogRes, festivalRes] = await Promise.all([
          fetchWithAuth('/api/catalog'),
          fetch(`${BASE_URL}/api/festival`).then((res) => res.json()),
        ]);
        if (!alive) return;
        const data = catalogRes.data || {};
        const nextServices = (data.services || []).map(shapeService);
        setServices(nextServices);
        setPrices((data.basePrices || data.prices || []).map(shapePrice));
        setStats(data.stats || {});
        setActiveWash((current) => current || nextServices.find((row) => row.popular)?.name || nextServices[0]?.name || '');
        setPlans((data.plans || []).map((row) => ({
          name: row.name || '',
          washes: String(row.washes ?? ''),
          amount: String(row.amount ?? ''),
          service: row.service || 'Basic Wash',
          bestValue: row.bestValue === true,
          validityDays: String(row.validityDays || data.plus?.validityDays || 30),
        })));
        const copy = data.plus || {};
        setPlus({
          brand: copy.brand || '',
          headline: copy.headline || '',
          subtitle: copy.subtitle || '',
          chooseTitle: copy.chooseTitle || '',
          benefitsTitle: copy.benefitsTitle || '',
          bestValueBadge: copy.bestValueBadge || '',
          validityDays: String(copy.validityDays || 30),
          benefits: Array.isArray(copy.benefits) && copy.benefits.length
            ? copy.benefits.map((item) => ({ text: item.text || '', icon: item.icon || 'check' }))
            : [{ text: '', icon: 'check' }],
        });
        const festival = festivalRes?.data || {};
        setOfferOn(festival.isOfferActive === true);
        const pct = discountNumber(festival.customDiscount);
        setDiscount(pct > 0 ? String(pct) : '');
      } catch (error) {
        if (alive) setMessage({ text: error.message || 'Could not load washes', type: 'error' });
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const percent = discountNumber(discount);
  const sizes = useMemo(() => {
    const extra = prices.map((row) => row.category).filter((name) => name && !SIZE_ORDER.includes(name));
    return [...SIZE_ORDER, ...new Set(extra)];
  }, [prices]);

  const homeBase = (serviceName) => {
    let best = null;
    prices.forEach((row) => {
      if (row.service !== serviceName || row.active === false || !CAR_SIZES.includes(row.category)) return;
      const amount = Math.round(Number(row.amount));
      if (!Number.isFinite(amount) || amount <= 0) return;
      if (best === null || amount < best) best = amount;
    });
    return best;
  };

  const patchService = (name, patch) => {
    setServices((prev) => prev.map((row) => (row.name === name ? { ...row, ...patch } : row)));
  };

  const setInclusion = (name, index, value) => {
    setServices((prev) =>
      prev.map((row) => {
        if (row.name !== name) return row;
        const inclusions = row.inclusions.slice();
        inclusions[index] = value;
        return { ...row, inclusions };
      }),
    );
  };

  const moveService = (index, dir) => {
    setServices((prev) => {
      const next = index + dir;
      if (next < 0 || next >= prev.length) return prev;
      const copy = prev.slice();
      const [row] = copy.splice(index, 1);
      copy.splice(next, 0, row);
      return copy;
    });
  };

  const setPrice = (category, service, patch) => {
    setPrices((prev) => {
      const copy = prev.map((row) => ({ ...row }));
      const found = copy.find((row) => row.category === category && row.service === service);
      if (found) Object.assign(found, patch);
      else copy.push({ category, service, amount: '', active: true, ...patch });
      return copy;
    });
  };

  const priceAt = (category, service) =>
    prices.find((row) => row.category === category && row.service === service) || {
      amount: '',
      active: true,
    };

  const onPhoto = async (file, apply) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setMessage({ text: 'Choose a JPG, PNG, or WEBP photo.', type: 'error' });
      return;
    }
    try {
      apply(await compressImage(file));
    } catch (error) {
      setMessage({ text: error.message || 'Could not read that photo', type: 'error' });
    }
  };

  const handleSave = async () => {
    setMessage({ text: '', type: '' });
    for (const service of services) {
      if (!service.title.trim()) {
        setMessage({ text: `Give ${service.name} a name customers will see.`, type: 'error' });
        return;
      }
      if (!(Math.round(Number(service.durationMins)) > 0)) {
        setMessage({ text: `${service.title || service.name} needs a time in minutes.`, type: 'error' });
        return;
      }
      if (!service.inclusions.some((item) => item.trim())) {
        setMessage({ text: `${service.title || service.name} needs at least one inclusion.`, type: 'error' });
        return;
      }
    }
    if (offerOn && (percent <= 0 || percent >= 100)) {
      setMessage({ text: 'Enter a discount from 1 to 99, or turn the discount off.', type: 'error' });
      return;
    }
    for (const plan of plans) {
      if (!plan.name.trim()) {
        setMessage({ text: 'Each wash plan needs a name.', type: 'error' });
        return;
      }
      if (!(Math.round(Number(plan.washes)) >= 1)) {
        setMessage({ text: `${plan.name} needs a wash count.`, type: 'error' });
        return;
      }
      if (!(Math.round(Number(plan.amount)) >= 0)) {
        setMessage({ text: `${plan.name} needs a price.`, type: 'error' });
        return;
      }
    }
    for (const row of prices) {
      if (row.amount === '' || row.amount === null) continue;
      const amount = Math.round(Number(row.amount));
      if (!Number.isFinite(amount) || amount < 0) {
        setMessage({ text: `Check the ${row.category} price for ${row.service}.`, type: 'error' });
        return;
      }
    }

    setSaving(true);
    try {
      await fetchWithAuth('/api/catalog', {
        method: 'PUT',
        body: JSON.stringify({
          services: services.map((service) => ({
            name: service.name,
            title: service.title.trim(),
            tagline: service.tagline.trim(),
            description: service.description.trim(),
            durationMins: Math.round(Number(service.durationMins)),
            inclusions: service.inclusions.map((item) => item.trim()).filter(Boolean),
            group: service.group,
            popular: service.popular,
            image: service.image.trim(),
            images: service.images.map((item) => item.trim()).filter(Boolean),
          })),
          prices: prices
            .filter((row) => row.category && row.service && row.amount !== '')
            .map((row) => ({
              category: row.category,
              service: row.service,
              amount: Math.round(Number(row.amount) || 0),
              active: row.active !== false,
            })),
          plans: plans.map((plan) => ({
            name: plan.name.trim(),
            washes: Math.round(Number(plan.washes)),
            amount: Math.round(Number(plan.amount) || 0),
            service: plan.service,
            bestValue: plan.bestValue === true,
            validityDays: Math.round(Number(plan.validityDays) || Number(plus.validityDays) || 30),
          })),
          plus: {
            brand: plus.brand.trim(),
            headline: plus.headline.trim(),
            subtitle: plus.subtitle.trim(),
            chooseTitle: plus.chooseTitle.trim(),
            benefitsTitle: plus.benefitsTitle.trim(),
            bestValueBadge: plus.bestValueBadge.trim(),
            validityDays: Math.round(Number(plus.validityDays) || 30),
            benefits: plus.benefits
              .map((item) => ({ text: item.text.trim(), icon: item.icon || 'check' }))
              .filter((item) => item.text),
          },
        }),
      });
      const token = localStorage.getItem('token');
      const festivalRes = await fetch(`${BASE_URL}/api/festival`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          isOfferActive: offerOn,
          customDiscount: percent > 0 ? `${Math.round(percent)}% OFF` : '',
        }),
      });
      const festivalData = await festivalRes.json();
      if (!festivalRes.ok) throw new Error(festivalData.message || 'Could not save the discount');
      setMessage({ text: 'Saved. The website and the app both use this list.', type: 'success' });
      setTimeout(() => setMessage({ text: '', type: '' }), 5000);
    } catch (error) {
      setMessage({ text: error.message || 'Could not save', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto font-sans">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h1 className="text-lg font-normal text-gray-900 tracking-tight">App services</h1>
          <p className="text-sm text-gray-500 font-light mt-1">
            One section at a time. Washes are listed on the side.
          </p>
        </div>
        {!loading && (
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex shrink-0 items-center gap-2 px-3.5 py-2 rounded-xl bg-[#1D4ED8] text-white text-sm font-normal hover:bg-[#1E40AF] disabled:opacity-60 whitespace-nowrap"
          >
            <FiSave />
            {saving ? 'Saving…' : 'Save'}
          </button>
        )}
      </div>

      {message.text && (
        <div
          className={`p-3 rounded-xl mb-3 text-sm font-normal flex items-center gap-3 ${
            message.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              : 'bg-red-50 text-red-800 border border-red-200'
          }`}
        >
          <FiCheckCircle className="text-lg flex-shrink-0" />
          <span>{message.text}</span>
        </div>
      )}

      {loading ? (
        <p className="text-sm text-gray-500 font-light">Loading washes…</p>
      ) : (
        <div className="flex flex-col md:flex-row gap-4 items-start">
          <nav className="w-full md:w-52 shrink-0 md:sticky md:top-0 bg-white border border-gray-100 rounded-xl p-2">
            <div className="flex md:flex-col gap-1 overflow-x-auto">
              {[
                { id: 'washes', label: 'Washes' },
                { id: 'prices', label: 'Prices' },
                { id: 'plans', label: 'Plans' },
                { id: 'discount', label: 'Discount' },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  className={`shrink-0 text-left px-3 py-2 rounded-lg text-sm ${
                    section === item.id ? 'bg-[#E8F0FE] text-[#1D4ED8]' : 'text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
            {section === 'washes' && (
              <div className="mt-2 pt-2 border-t border-gray-100 flex md:flex-col gap-1 overflow-x-auto">
                {services.map((service) => {
                  const selected = service.name === (activeWash || services[0]?.name);
                  return (
                    <button
                      key={service.name}
                      type="button"
                      onClick={() => setActiveWash(service.name)}
                      className={`shrink-0 text-left px-3 py-2 rounded-lg text-sm truncate ${
                        selected ? 'bg-gray-900 text-white' : 'text-gray-700 hover:bg-gray-50'
                      }`}
                    >
                      {service.title || service.name}
                    </button>
                  );
                })}
              </div>
            )}
          </nav>
          <div className="flex-1 min-w-0 w-full space-y-4">
          {section === 'discount' && (
          <section className="bg-white border border-gray-100 rounded-xl p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-sm font-normal text-gray-900">Discount on every wash</h2>
                <p className="text-xs text-gray-500 font-light mt-0.5">
                  The green price and the % OFF badge. Struck-through prices stay the amounts in the table below.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={offerOn}
                onClick={() => setOfferOn((on) => !on)}
                className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
                  offerOn ? 'bg-[#1D4ED8]' : 'bg-gray-200'
                }`}
              >
                <span className="sr-only">Discount live</span>
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
                    offerOn ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
            <label className="block text-xs text-gray-600 mt-3 mb-1.5">Percent off</label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min="1"
                max="99"
                value={discount}
                onChange={(event) => setDiscount(event.target.value)}
                className={`${fieldClass} w-28`}
                placeholder="10"
              />
              <span className="text-sm text-gray-500 whitespace-nowrap">% OFF</span>
            </div>
          </section>
          )}

          {section === 'plans' && (
          <section className="bg-white border border-gray-100 rounded-xl p-4 space-y-3">
            <div>
              <h2 className="text-sm font-normal text-gray-900">Wash plans</h2>
              <p className="text-xs text-gray-500 font-light mt-0.5">
                These packs are the Plus screen in the app and the plans on the website.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block">
                <span className="text-xs text-gray-600">Brand</span>
                <input className={`${fieldClass} mt-1`} value={plus.brand} onChange={(event) => setPlus((prev) => ({ ...prev, brand: event.target.value }))} />
              </label>
              <label className="block">
                <span className="text-xs text-gray-600">Best value badge</span>
                <input className={`${fieldClass} mt-1`} value={plus.bestValueBadge} onChange={(event) => setPlus((prev) => ({ ...prev, bestValueBadge: event.target.value }))} />
              </label>
              <label className="block sm:col-span-2">
                <span className="text-xs text-gray-600">Headline</span>
                <textarea className={`${fieldClass} mt-1 min-h-[64px]`} value={plus.headline} onChange={(event) => setPlus((prev) => ({ ...prev, headline: event.target.value }))} />
              </label>
              <label className="block sm:col-span-2">
                <span className="text-xs text-gray-600">Subtitle</span>
                <textarea className={`${fieldClass} mt-1 min-h-[64px]`} value={plus.subtitle} onChange={(event) => setPlus((prev) => ({ ...prev, subtitle: event.target.value }))} />
              </label>
              <label className="block">
                <span className="text-xs text-gray-600">Plans heading</span>
                <input className={`${fieldClass} mt-1`} value={plus.chooseTitle} onChange={(event) => setPlus((prev) => ({ ...prev, chooseTitle: event.target.value }))} />
              </label>
              <label className="block">
                <span className="text-xs text-gray-600">Benefits heading</span>
                <input className={`${fieldClass} mt-1`} value={plus.benefitsTitle} onChange={(event) => setPlus((prev) => ({ ...prev, benefitsTitle: event.target.value }))} />
              </label>
            </div>

            <div className="space-y-3">
              {plans.map((plan, index) => (
                <div key={`plan-${index}`} className="rounded-xl border border-gray-100 p-3 space-y-2">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                    <label className="block">
                      <span className="text-xs text-gray-600">Plan name</span>
                      <input className={`${fieldClass} mt-1`} value={plan.name} onChange={(event) => setPlans((prev) => prev.map((row, i) => i === index ? { ...row, name: event.target.value } : row))} />
                    </label>
                    <label className="block">
                      <span className="text-xs text-gray-600">Washes</span>
                      <input type="number" min="1" className={`${fieldClass} mt-1`} value={plan.washes} onChange={(event) => setPlans((prev) => prev.map((row, i) => i === index ? { ...row, washes: event.target.value } : row))} />
                    </label>
                    <label className="block">
                      <span className="text-xs text-gray-600">Price ₹</span>
                      <input type="number" min="0" className={`${fieldClass} mt-1`} value={plan.amount} onChange={(event) => setPlans((prev) => prev.map((row, i) => i === index ? { ...row, amount: event.target.value } : row))} />
                    </label>
                    <label className="block">
                      <span className="text-xs text-gray-600">Valid for days</span>
                      <input type="number" min="1" className={`${fieldClass} mt-1`} value={plan.validityDays} onChange={(event) => setPlans((prev) => prev.map((row, i) => i === index ? { ...row, validityDays: event.target.value } : row))} />
                    </label>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <label className="block min-w-[180px] flex-1">
                      <span className="text-xs text-gray-600">Wash included</span>
                      <select className={`${fieldClass} mt-1`} value={plan.service} onChange={(event) => setPlans((prev) => prev.map((row, i) => i === index ? { ...row, service: event.target.value } : row))}>
                        {services.map((service) => (
                          <option key={service.name} value={service.name}>{service.title || service.name}</option>
                        ))}
                      </select>
                    </label>
                    <label className="flex items-center gap-2 text-sm text-gray-800 mt-4">
                      <input
                        type="checkbox"
                        checked={plan.bestValue}
                        onChange={(event) => setPlans((prev) => prev.map((row, i) => ({ ...row, bestValue: event.target.checked && i === index })))}
                        className="h-4 w-4 accent-[#1D4ED8]"
                      />
                      Best value
                    </label>
                    <button
                      type="button"
                      onClick={() => setPlans((prev) => prev.filter((_, i) => i !== index))}
                      className="mt-4 h-9 px-3 rounded-lg border border-gray-200 text-xs text-gray-600"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
              <button
                type="button"
                onClick={() => setPlans((prev) => [...prev, { name: '', washes: '4', amount: '', service: services[0]?.name || 'Basic Wash', bestValue: false, validityDays: plus.validityDays || '30' }])}
                className="inline-flex items-center gap-1 text-xs text-[#1D4ED8]"
              >
                <FiPlus /> Add plan
              </button>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs text-gray-600">What you get</span>
                <button type="button" onClick={() => setPlus((prev) => ({ ...prev, benefits: [...prev.benefits, { text: '', icon: 'check' }] }))} className="inline-flex items-center gap-1 text-xs text-[#1D4ED8]">
                  <FiPlus /> Add line
                </button>
              </div>
              <div className="space-y-2">
                {plus.benefits.map((benefit, index) => (
                  <div key={`benefit-${index}`} className="flex items-center gap-2">
                    <select
                      className="rounded-xl border border-gray-200 bg-white px-2 py-2 text-sm text-gray-900"
                      value={benefit.icon}
                      onChange={(event) => setPlus((prev) => ({
                        ...prev,
                        benefits: prev.benefits.map((row, i) => i === index ? { ...row, icon: event.target.value } : row),
                      }))}
                    >
                      {PLAN_ICONS.map((icon) => (
                        <option key={icon.value} value={icon.value}>{icon.label}</option>
                      ))}
                    </select>
                    <input
                      className={fieldClass}
                      value={benefit.text}
                      onChange={(event) => setPlus((prev) => ({
                        ...prev,
                        benefits: prev.benefits.map((row, i) => i === index ? { ...row, text: event.target.value } : row),
                      }))}
                    />
                    <button
                      type="button"
                      aria-label="Remove benefit"
                      onClick={() => setPlus((prev) => ({ ...prev, benefits: prev.benefits.filter((_, i) => i !== index) }))}
                      className="h-9 w-9 shrink-0 rounded-lg border border-gray-200 text-gray-500"
                    >
                      <FiTrash2 className="mx-auto" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </section>
          )}

          {section === 'washes' && services.filter((service) => service.name === (activeWash || services[0]?.name)).map((service) => {
            const index = services.findIndex((row) => row.name === service.name);
            const base = homeBase(service.name);
            const sale = base === null ? null : saleAmount(base, percent, offerOn);
            const shown = service.inclusions.map((item) => item.trim()).filter(Boolean).slice(0, 3);
            const bookings = stats[service.name]?.bookings30d || 0;
            return (
              <section key={service.name} className="bg-white border border-gray-100 rounded-xl overflow-hidden">
                  <div className="px-4 py-4 grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-4">
                    <div className="rounded-2xl border border-gray-100 bg-[#F8FAFC] p-3">
                      <p className="text-[11px] text-gray-400 mb-2">App card</p>
                      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                        <div className="flex gap-3 p-3">
                          <div className="h-[72px] w-[72px] rounded-xl bg-gray-100 overflow-hidden shrink-0">
                            {service.image && <img src={service.image} alt="" className="h-full w-full object-cover" />}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm text-gray-900">{service.title || 'Untitled'}</p>
                            <p className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-sm text-gray-900">
                              {sale === null ? 'Price on request' : (
                                <>
                                  <span className="text-[11px] text-gray-400">from</span>
                                  <span>{rupees(sale)}</span>
                                  {base > sale && (
                                    <>
                                      <span className="text-[11px] text-gray-400 line-through">{rupees(base)}</span>
                                      <span className="text-[11px] text-emerald-600 whitespace-nowrap">{Math.round(((base - sale) / base) * 100)}% OFF</span>
                                    </>
                                  )}
                                </>
                              )}
                            </p>
                            {bookings > 0 && (
                              <p className="mt-1 inline-block rounded-md bg-[#E8F0FE] px-1.5 py-0.5 text-[10px] text-[#1E40AF]">
                                {bookings}+ bookings in last 30 days
                              </p>
                            )}
                            {durationLabel(service.durationMins) && (
                              <p className="mt-1 text-[11px] text-gray-500">Takes about {durationLabel(service.durationMins)}</p>
                            )}
                          </div>
                        </div>
                        <div className="px-3 pb-2 space-y-1">
                          {shown.map((item) => (
                            <p key={item} className="flex items-start gap-1.5 text-[12px] text-gray-700">
                              <FiCheck className="text-emerald-600 mt-0.5" />
                              <span>{item}</span>
                            </p>
                          ))}
                        </div>
                      </div>
                      <p className="text-[11px] text-gray-400 font-light mt-2">
                        Home shows the first 3 inclusions and the lowest car price. {bookings > 0 ? `${bookings} bookings in the last 30 days.` : 'No bookings in the last 30 days yet.'}
                      </p>
                    </div>

                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[11px] text-gray-400">Price name: {service.name}</p>
                        <div className="flex items-center gap-1">
                          <button type="button" onClick={() => moveService(index, -1)} disabled={index === 0} className="h-8 w-8 rounded-lg border border-gray-200 text-gray-600 disabled:opacity-30" aria-label="Move up">
                            <FiChevronUp className="mx-auto" />
                          </button>
                          <button type="button" onClick={() => moveService(index, 1)} disabled={index === services.length - 1} className="h-8 w-8 rounded-lg border border-gray-200 text-gray-600 disabled:opacity-30" aria-label="Move down">
                            <FiChevronDown className="mx-auto" />
                          </button>
                        </div>
                      </div>

                      <label className="block">
                        <span className="text-xs text-gray-600">Name on the card</span>
                        <input className={`${fieldClass} mt-1`} value={service.title} onChange={(event) => patchService(service.name, { title: event.target.value })} />
                      </label>
                      <label className="block">
                        <span className="text-xs text-gray-600">Short line</span>
                        <input className={`${fieldClass} mt-1`} value={service.tagline} onChange={(event) => patchService(service.name, { tagline: event.target.value })} />
                      </label>
                      <label className="block">
                        <span className="text-xs text-gray-600">Details</span>
                        <textarea className={`${fieldClass} mt-1 min-h-[72px]`} value={service.description} onChange={(event) => patchService(service.name, { description: event.target.value })} />
                      </label>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <label className="block">
                          <span className="text-xs text-gray-600">Minutes</span>
                          <input type="number" min="1" className={`${fieldClass} mt-1`} value={service.durationMins} onChange={(event) => patchService(service.name, { durationMins: event.target.value })} />
                        </label>
                        <label className="block">
                          <span className="text-xs text-gray-600">Group</span>
                          <select className={`${fieldClass} mt-1`} value={service.group} onChange={(event) => patchService(service.name, { group: event.target.value })}>
                            {GROUPS.map((group) => (
                              <option key={group.value} value={group.value}>{group.label}</option>
                            ))}
                          </select>
                        </label>
                        <div className="flex items-end">
                          <label className="flex items-center gap-2 text-sm text-gray-800 pb-2">
                            <input
                              type="checkbox"
                              checked={service.popular}
                              onChange={(event) => patchService(service.name, { popular: event.target.checked })}
                              className="h-4 w-4 accent-[#1D4ED8]"
                            />
                            Show on home
                          </label>
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-xs text-gray-600">Inclusions</span>
                          <button
                            type="button"
                            onClick={() => patchService(service.name, { inclusions: [...service.inclusions, ''] })}
                            className="inline-flex items-center gap-1 text-xs text-[#1D4ED8]"
                          >
                            <FiPlus /> Add line
                          </button>
                        </div>
                        <div className="space-y-2">
                          {service.inclusions.map((item, itemIndex) => (
                            <div key={`${service.name}-${itemIndex}`} className="flex items-center gap-2">
                              <input
                                className={fieldClass}
                                value={item}
                                placeholder={itemIndex < 3 ? 'Shown on the home card' : 'Shown on the details screen'}
                                onChange={(event) => setInclusion(service.name, itemIndex, event.target.value)}
                              />
                              <button
                                type="button"
                                aria-label="Remove inclusion"
                                onClick={() =>
                                  patchService(service.name, {
                                    inclusions: service.inclusions.filter((_, i) => i !== itemIndex),
                                  })
                                }
                                className="h-9 w-9 shrink-0 rounded-lg border border-gray-200 text-gray-500"
                              >
                                <FiTrash2 className="mx-auto" />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div>
                        <span className="text-xs text-gray-600">Cover photo</span>
                        <div className="mt-1.5 flex flex-wrap items-center gap-2">
                          <input
                            className={`${fieldClass} max-w-md`}
                            value={service.image.startsWith('data:') ? '' : service.image}
                            placeholder={service.image.startsWith('data:') ? 'Photo ready' : 'https://…'}
                            onChange={(event) => patchService(service.name, { image: event.target.value })}
                          />
                          <label className="inline-flex items-center gap-1.5 h-10 px-3 rounded-xl border border-gray-200 text-sm text-gray-700 cursor-pointer">
                            <FiImage /> Upload
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(event) => {
                                const file = event.target.files?.[0];
                                event.target.value = '';
                                onPhoto(file, (url) => patchService(service.name, { image: url }));
                              }}
                            />
                          </label>
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-gray-600">Detail photos</span>
                          <label className="inline-flex items-center gap-1 text-xs text-[#1D4ED8] cursor-pointer">
                            <FiPlus /> Add photo
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(event) => {
                                const file = event.target.files?.[0];
                                event.target.value = '';
                                onPhoto(file, (url) => patchService(service.name, { images: [...service.images, url] }));
                              }}
                            />
                          </label>
                        </div>
                        <div className="mt-2 flex flex-wrap gap-2">
                          {service.images.map((url, imageIndex) => (
                            <div key={`${service.name}-img-${imageIndex}`} className="relative h-16 w-16 rounded-lg overflow-hidden bg-gray-100">
                              <img src={url} alt="" className="h-full w-full object-cover" />
                              <button
                                type="button"
                                aria-label="Remove photo"
                                onClick={() =>
                                  patchService(service.name, {
                                    images: service.images.filter((_, i) => i !== imageIndex),
                                  })
                                }
                                className="absolute top-0.5 right-0.5 h-5 w-5 rounded-full bg-white/90 text-gray-700"
                              >
                                <FiTrash2 className="mx-auto" />
                              </button>
                            </div>
                          ))}
                          {service.images.length === 0 && (
                            <p className="text-[11px] text-gray-400 font-light">The details screen uses these. The home card uses the cover.</p>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
              </section>
            );
          })}

          {section === 'prices' && (
          <section className="bg-white border border-gray-100 rounded-xl p-4">
            <h2 className="text-sm font-normal text-gray-900">Prices by vehicle size</h2>
            <p className="text-xs text-gray-500 font-light mt-0.5 mb-3">
              These are the struck-through prices. With the discount on, the app shows the lower figure. Untick a cell to hide that size.
            </p>
            <div className="overflow-x-auto">
              <table className="min-w-full text-left border-separate border-spacing-0">
                <thead>
                  <tr>
                    <th className="sticky left-0 bg-white text-[11px] font-normal text-gray-500 px-2 py-2">Size</th>
                    {services.map((service) => (
                      <th key={service.name} className="text-[11px] font-normal text-gray-500 px-2 py-2 min-w-[108px]">
                        {service.title || service.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {sizes.map((size) => (
                    <tr key={size}>
                      <th className="sticky left-0 bg-white text-xs font-normal text-gray-800 px-2 py-1.5 whitespace-nowrap">{size}</th>
                      {services.map((service) => {
                        const cell = priceAt(size, service.name);
                        const base = Math.round(Number(cell.amount));
                        const sale = Number.isFinite(base) ? saleAmount(base, percent, offerOn && cell.active !== false) : null;
                        return (
                          <td key={`${size}-${service.name}`} className="px-2 py-1.5 align-top">
                            <input
                              type="number"
                              min="0"
                              value={cell.amount}
                              onChange={(event) => setPrice(size, service.name, { amount: event.target.value })}
                              className="w-24 rounded-lg border border-gray-200 px-2 py-1.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/60"
                            />
                            <label className="mt-1 flex items-center gap-1.5 text-[11px] text-gray-500">
                              <input
                                type="checkbox"
                                checked={cell.active !== false}
                                onChange={(event) => setPrice(size, service.name, { active: event.target.checked })}
                                className="h-3.5 w-3.5 accent-[#1D4ED8]"
                              />
                              {cell.active === false ? 'Off' : cell.amount !== '' && sale !== null ? `App ${rupees(sale)}` : '—'}
                            </label>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
          )}
          </div>
        </div>
      )}

      {!loading && (
        <div className="mt-4 flex items-center justify-between gap-3">
          <p className="text-xs text-gray-500 font-light">Pull to refresh on the app after saving.</p>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex shrink-0 items-center gap-2 px-3.5 py-2 rounded-xl bg-[#1D4ED8] text-white text-sm font-normal hover:bg-[#1E40AF] disabled:opacity-60 whitespace-nowrap"
          >
            <FiSave />
            {saving ? 'Saving…' : 'Save'}
          </button>
        </div>
      )}
    </div>
  );
};

export default AdminCatalog;
