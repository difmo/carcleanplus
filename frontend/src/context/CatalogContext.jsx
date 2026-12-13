import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { BASE_URL } from '../utils/api';

const CAR_SIZES = [
  'Compact',
  'Standard',
  'Large',
  'Premium Compact',
  'Premium Standard',
  'Premium Large',
  'Premium',
];

const CatalogContext = createContext(null);

export const durationLabel = (mins) => {
  const durationMins = Math.round(Number(mins) || 0);
  if (durationMins <= 0) return '';
  if (durationMins < 60) return `${durationMins} mins`;
  const hours = Math.floor(durationMins / 60);
  const minutes = durationMins % 60;
  if (minutes === 0) return `${hours} hr${hours > 1 ? 's' : ''}`;
  return `${hours} hr ${minutes} mins`;
};

const amountFor = (rows, service, category) => {
  const row = (rows || []).find(
    (item) => item.category === category && item.service === service && item.active !== false,
  );
  const amount = Math.round(Number(row?.amount) || 0);
  return amount > 0 ? amount : 0;
};

const EMPTY_PLUS = {
  brand: 'Car Clean Plus',
  headline: 'Wash more,\npay less.',
  subtitle: 'Buy a pack of doorstep washes and use them over 30 days.',
  chooseTitle: 'Choose a plan',
  benefitsTitle: 'What you get',
  bestValueBadge: 'BEST VALUE',
  validityDays: 30,
  benefits: [],
};

export const CatalogProvider = ({ children }) => {
  const [data, setData] = useState(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    fetch(`${BASE_URL}/api/catalog`)
      .then((res) => res.json())
      .then((body) => {
        if (!alive) return;
        if (body?.success && body.data) setData(body.data);
        else setFailed(true);
      })
      .catch(() => {
        if (alive) setFailed(true);
      })
      .finally(() => {
        if (alive) setReady(true);
      });
    return () => {
      alive = false;
    };
  }, []);

  const value = useMemo(() => {
    const services = Array.isArray(data?.services) ? data.services : [];
    const prices = Array.isArray(data?.prices) ? data.prices : [];
    const basePrices = Array.isArray(data?.basePrices) ? data.basePrices : prices;
    const plans = Array.isArray(data?.plans) ? data.plans : [];
    const plus = { ...EMPTY_PLUS, ...(data?.plus || {}) };
    const stats = data?.stats || {};

    const price = (service, category) => amountFor(prices, service, category);
    const basePrice = (service, category) => amountFor(basePrices, service, category);

    const startingPrice = (service) => {
      let amount = 0;
      let before = 0;
      CAR_SIZES.forEach((category) => {
        const next = price(service, category);
        if (next <= 0) return;
        if (amount === 0 || next < amount) {
          amount = next;
          before = basePrice(service, category);
        }
      });
      return { amount, before };
    };

    const offered = services.filter((service) => startingPrice(service.name).amount > 0 || price(service.name, 'Bike') > 0);

    return {
      ready,
      failed,
      services,
      offered,
      popular: offered.filter((service) => service.popular),
      plans,
      plus,
      stats,
      price,
      basePrice,
      startingPrice,
      serviceByName: (name) => services.find((service) => service.name === name) || null,
    };
  }, [data, ready, failed]);

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
};

export const useCatalog = () => {
  const value = useContext(CatalogContext);
  if (!value) throw new Error('useCatalog must be used inside CatalogProvider');
  return value;
};
