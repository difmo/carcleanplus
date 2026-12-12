import React, { useEffect, useState } from 'react';
import { FiCheckCircle, FiLock, FiMail, FiSmartphone, FiSave } from 'react-icons/fi';
import { BASE_URL } from '../../../utils/api';

const METHODS = [
  {
    key: 'emailPassword',
    title: 'Email + password',
    hint: 'Classic sign-in with email and password',
    icon: <FiLock />,
  },
  {
    key: 'mobileOtp',
    title: 'Mobile OTP',
    hint: 'One-time code by SMS (or email fallback)',
    icon: <FiSmartphone />,
  },
  {
    key: 'emailOtp',
    title: 'Email OTP',
    hint: 'One-time code by email, no password',
    icon: <FiMail />,
  },
  {
    key: 'google',
    title: 'Google',
    hint: 'Continue with Google on the app and website',
    icon: <span className="font-black text-[#4285F4]">G</span>,
  },
  {
    key: 'apple',
    title: 'Apple',
    hint: 'Continue with Apple on iPhone',
    icon: <span className="text-lg leading-none"></span>,
  },
];

const MODES = [
  { value: 'on', label: 'On', help: 'Shown as a sign-in option' },
  { value: 'optional', label: 'Optional', help: 'Shown with the others' },
  { value: 'off', label: 'Off', help: 'Hidden from customers' },
];

const defaults = {
  emailPassword: 'on',
  mobileOtp: 'optional',
  emailOtp: 'optional',
  google: 'optional',
  apple: 'optional',
};

const AdminAuthMethods = () => {
  const [methods, setMethods] = useState(defaults);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ text: '', type: '' });

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const response = await fetch(`${BASE_URL}/api/auth/methods`);
        const data = await response.json();
        if (alive && data?.data) setMethods({ ...defaults, ...data.data });
      } catch (error) {
        if (alive) setMessage({ text: error.message || 'Could not load sign-in options', type: 'error' });
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const setMode = (key, value) => {
    setMethods((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = async () => {
    setSaving(true);
    setMessage({ text: '', type: '' });
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${BASE_URL}/api/auth/methods`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(methods),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Save failed');
      setMethods({ ...defaults, ...data.data });
      setMessage({ text: 'Sign-in options are live on the app.', type: 'success' });
      setTimeout(() => setMessage({ text: '', type: '' }), 4000);
    } catch (error) {
      setMessage({ text: error.message || 'Could not save', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-6 md:p-8 max-w-4xl mx-auto font-sans">
      <div className="mb-8">
        <h1 className="text-2xl md:text-3xl font-black text-gray-900 tracking-tight">Sign-in options</h1>
        <p className="text-sm text-gray-500 font-medium mt-1">
          Choose which ways customers can sign in on the app. On and Optional both show the option; Off hides it.
        </p>
      </div>

      {message.text && (
        <div
          className={`p-4 rounded-2xl mb-6 text-sm font-bold flex items-center gap-3 ${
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
        <p className="text-sm text-gray-500 font-medium">Loading…</p>
      ) : (
        <div className="space-y-4">
          {METHODS.map((item) => (
            <div
              key={item.key}
              className="bg-white border border-gray-100 rounded-2xl p-4 md:p-5 flex flex-col md:flex-row md:items-center gap-4"
            >
              <div className="flex items-start gap-3 flex-1 min-w-0">
                <span className="icon-circle shrink-0">{item.icon}</span>
                <div className="min-w-0">
                  <h2 className="font-extrabold text-gray-900 text-base">{item.title}</h2>
                  <p className="text-xs text-gray-500 font-medium mt-0.5">{item.hint}</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {MODES.map((mode) => {
                  const active = methods[item.key] === mode.value;
                  return (
                    <button
                      key={mode.value}
                      type="button"
                      title={mode.help}
                      onClick={() => setMode(item.key, mode.value)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold min-h-[40px] transition-all ${
                        active
                          ? mode.value === 'off'
                            ? 'bg-gray-900 text-white'
                            : 'bg-[#E8F0FE] text-[#1D4ED8]'
                          : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
                      }`}
                    >
                      {mode.label}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          <div className="pt-2">
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-[#1D4ED8] text-white text-sm font-bold hover:bg-[#1E40AF] disabled:opacity-60"
            >
              <FiSave />
              {saving ? 'Saving…' : 'Save sign-in options'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminAuthMethods;
