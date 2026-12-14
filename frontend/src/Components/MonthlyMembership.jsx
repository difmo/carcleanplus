import React, { useEffect, useState } from 'react';
import { FiCheck } from 'react-icons/fi';
import { HiOutlineSparkles } from 'react-icons/hi';
import { useCatalog } from '../context/CatalogContext';
import { BASE_URL } from '../utils/api';

const rupees = (amount) => `₹${Math.round(Number(amount) || 0)}`;

const MonthlyMembership = () => {
  const { plans, plus, ready, serviceByName, startingPrice } = useCatalog();
  const [buying, setBuying] = useState('');
  const [error, setError] = useState('');

  const buy = async (plan) => {
    const token = localStorage.getItem('token');
    if (!token) {
      sessionStorage.setItem('ccp_buy_plan', plan.name);
      window.location.assign('/login?next=' + encodeURIComponent('/#memberships'));
      return;
    }
    setBuying(plan.name);
    setError('');
    try {
      const response = await fetch(`${BASE_URL}/api/account/plan`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ name: plan.name }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Could not start payment');
      if (!data.paymentUrl) throw new Error('Payment page was not returned');
      window.location.assign(data.paymentUrl);
    } catch (err) {
      setError(err.message);
      setBuying('');
    }
  };

  useEffect(() => {
    if (!ready) return;
    const name = sessionStorage.getItem('ccp_buy_plan');
    if (!name || !localStorage.getItem('token')) return;
    sessionStorage.removeItem('ccp_buy_plan');
    const plan = plans.find((item) => item.name === name);
    if (plan) buy(plan);
    // Resume a purchase started before sign-in.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  if (!ready) {
    return (
      <section id="memberships" className="py-16 text-center text-sm text-gray-500">
        Loading plans…
      </section>
    );
  }

  if (!plans.length) return null;

  const bestName = (plans.find((plan) => plan.bestValue) || plans[0]).name;

  return (
    <section id="memberships" className="py-20 bg-gradient-to-b from-white via-blue-50/30 to-white relative overflow-hidden font-sans">
      <div className="absolute top-1/4 left-0 w-96 h-96 bg-blue-100/50 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-10 right-0 w-96 h-96 bg-emerald-100/40 rounded-full blur-3xl pointer-events-none"></div>

      <div className="container mx-auto px-4 max-w-6xl relative z-10">
        <div className="text-center max-w-3xl mx-auto mb-12">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-50 border border-blue-200 text-[#1D4ED8] text-xs font-black uppercase tracking-wider mb-4 shadow-sm">
            <HiOutlineSparkles className="text-base text-amber-500" />
            <span>{plus.brand || 'Car Clean Plus'}</span>
          </div>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-black text-gray-900 tracking-tight leading-tight mb-4 whitespace-pre-line">
            {plus.headline || 'Wash more, pay less.'}
          </h2>
          <p className="text-gray-600 text-sm sm:text-base font-medium leading-relaxed">
            {plus.subtitle}
          </p>
        </div>

        <h3 className="text-center text-lg font-black text-gray-900 mb-6">{plus.chooseTitle || 'Choose a plan'}</h3>

        <div className={`grid grid-cols-1 ${plans.length > 1 ? 'md:grid-cols-2' : ''} gap-8 max-w-4xl mx-auto`}>
          {plans.map((plan) => {
            const service = serviceByName(plan.service);
            const title = service?.title || plan.service;
            const single = startingPrice(plan.service).amount;
            const washes = Math.round(Number(plan.washes) || 0);
            const amount = Math.round(Number(plan.amount) || 0);
            const perWash = washes > 0 ? Math.round(amount / washes) : amount;
            const saving = single > 0 ? single * washes - amount : 0;
            const best = plan.name === bestName;
            const days = Math.round(Number(plan.validityDays) || plus.validityDays || 30);
            return (
              <div
                key={plan.name}
                className={`bg-white rounded-3xl p-8 flex flex-col relative ${
                  best ? 'border-2 border-[#1D4ED8] shadow-xl' : 'border border-gray-200/80 shadow-md'
                }`}
              >
                {best && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-[#1D4ED8] text-white text-[10px] font-black px-4 py-1 uppercase tracking-widest rounded-full">
                    {plus.bestValueBadge || 'Best value'}
                  </div>
                )}
                <p className="text-sm font-black text-[#1D4ED8] uppercase tracking-wide">{plan.name}</p>
                <p className="text-sm text-gray-500 font-medium mt-1">{washes} × {title}</p>
                <div className="mt-4 flex items-end gap-2">
                  <span className="text-4xl font-black text-gray-900 tracking-tight">{rupees(amount)}</span>
                  <span className="text-sm font-bold text-emerald-600 mb-1">{rupees(perWash)} per wash</span>
                </div>
                {saving > 0 && (
                  <p className="text-xs text-gray-500 font-semibold mt-1">Save up to {rupees(saving)} on hatchback prices</p>
                )}
                <p className="text-xs text-gray-400 font-medium mt-1">Use within {days} days</p>
                <button
                  type="button"
                  onClick={() => buy(plan)}
                  disabled={buying === plan.name}
                  className="mt-6 w-full rounded-full bg-[#1D4ED8] py-3 text-sm font-bold text-white transition hover:bg-[#1E40AF] disabled:opacity-60"
                >
                  {buying === plan.name ? 'Opening payment…' : `Buy for ${rupees(amount)}`}
                </button>
              </div>
            );
          })}
        </div>
        {error && <p className="mt-4 text-center text-sm font-semibold text-red-600">{error}</p>}

        {Array.isArray(plus.benefits) && plus.benefits.length > 0 && (
          <div className="max-w-xl mx-auto mt-12">
            <h3 className="text-lg font-black text-gray-900 mb-4">{plus.benefitsTitle || 'What you get'}</h3>
            <ul className="space-y-2.5">
              {plus.benefits.map((benefit) => (
                <li key={benefit.text} className="flex items-start gap-2.5 text-sm text-gray-700 font-medium">
                  <FiCheck className="text-emerald-600 mt-0.5 shrink-0" />
                  <span>{benefit.text}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
};

export default MonthlyMembership;
