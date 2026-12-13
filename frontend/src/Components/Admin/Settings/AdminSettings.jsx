import React, { useEffect, useState } from 'react';
import { FiBell, FiCheckCircle, FiMail, FiSave, FiSmartphone, FiUsers } from 'react-icons/fi';
import { BASE_URL } from '../../../utils/api';

const defaults = {
  appOnBooking: true,
  emailOnBooking: true,
  notifyAdmins: true,
  notifyStaff: true,
  emailRecipients: '',
};

const Toggle = ({ on, onChange, label }) => (
  <button
    type="button"
    role="switch"
    aria-checked={on}
    onClick={() => onChange(!on)}
    className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
      on ? 'bg-[#1D4ED8]' : 'bg-gray-200'
    }`}
  >
    <span className="sr-only">{label}</span>
    <span
      className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
        on ? 'translate-x-6' : 'translate-x-1'
      }`}
    />
  </button>
);

const RuleCard = ({ icon, title, hint, children }) => (
  <div className="bg-white border border-gray-100 rounded-xl p-3">
    <div className="flex items-start gap-2.5 mb-3">
      <span className="icon-circle shrink-0">{icon}</span>
      <div>
        <h2 className="font-normal text-gray-900 text-sm">{title}</h2>
        <p className="text-[11px] text-gray-500 font-light mt-0.5">{hint}</p>
      </div>
    </div>
    {children}
  </div>
);

const AdminSettings = () => {
  const [rules, setRules] = useState(defaults);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ text: '', type: '' });

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${BASE_URL}/api/admin/notification-settings`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || 'Could not load settings');
        if (alive && data?.data) setRules({ ...defaults, ...data.data });
      } catch (error) {
        if (alive) setMessage({ text: error.message || 'Could not load settings', type: 'error' });
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const setBool = (key, value) => setRules((prev) => ({ ...prev, [key]: value }));

  const handleSave = async () => {
    setSaving(true);
    setMessage({ text: '', type: '' });
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${BASE_URL}/api/admin/notification-settings`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(rules),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Save failed');
      setRules({ ...defaults, ...data.data });
      setMessage({ text: 'Notification rules saved.', type: 'success' });
      setTimeout(() => setMessage({ text: '', type: '' }), 4000);
    } catch (error) {
      setMessage({ text: error.message || 'Could not save', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-0 max-w-3xl mx-auto font-sans">
      <div className="mb-4">
        <h1 className="text-lg font-normal text-gray-900 tracking-tight">Settings</h1>
        <p className="text-sm text-gray-500 font-light mt-1">
          Control how the desk is told when a customer books from the app or website.
        </p>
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
        <p className="text-sm text-gray-500 font-light">Loading…</p>
      ) : (
        <div className="space-y-3">
          <div className="rounded-xl bg-[#E8F0FE] border border-[#BFDBFE] p-3">
            <div className="flex items-center gap-2 text-[#1D4ED8] font-normal text-sm mb-1">
              <FiBell />
              Notification rules
            </div>
            <p className="text-xs text-[#1E40AF] font-light leading-relaxed">
              When someone books a wash, these rules decide whether the desk gets an app alert and an email.
              Phone bookings made by admin are not covered here.
            </p>
          </div>

          <RuleCard
            icon={<FiSmartphone />}
            title="App notification"
            hint="Push and in-app alert when a customer books"
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-normal text-gray-900">Alert on new booking</p>
                <p className="text-xs text-gray-500 font-light">Shows in Alerts and rings the wash desk app</p>
              </div>
              <Toggle
                on={rules.appOnBooking}
                onChange={(value) => setBool('appOnBooking', value)}
                label="App notification on booking"
              />
            </div>
          </RuleCard>

          <RuleCard
            icon={<FiMail />}
            title="Email notification"
            hint="Email the desk when a customer books"
          >
            <div className="flex items-center justify-between gap-3 mb-4">
              <div>
                <p className="text-sm font-normal text-gray-900">Email on new booking</p>
                <p className="text-xs text-gray-500 font-light">Needs mail keys on the server</p>
              </div>
              <Toggle
                on={rules.emailOnBooking}
                onChange={(value) => setBool('emailOnBooking', value)}
                label="Email notification on booking"
              />
            </div>
            <label className="block text-xs font-normal text-gray-600 mb-1.5">Email recipients</label>
            <input
              type="text"
              value={rules.emailRecipients}
              onChange={(event) => setRules((prev) => ({ ...prev, emailRecipients: event.target.value }))}
              placeholder="desk@carcleanplus.com, owner@…"
              className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm font-light text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/60"
            />
            <p className="text-[11px] text-gray-400 font-light mt-1.5">
              Leave blank to email every admin account. Separate multiple addresses with commas.
            </p>
          </RuleCard>

          <RuleCard
            icon={<FiUsers />}
            title="Who gets the app alert"
            hint="Choose admin desk, washers, or both"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-normal text-gray-900">Admins</p>
                  <p className="text-xs text-gray-500 font-light">Admin and superadmin accounts</p>
                </div>
                <Toggle
                  on={rules.notifyAdmins}
                  onChange={(value) => setBool('notifyAdmins', value)}
                  label="Notify admins"
                />
              </div>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-normal text-gray-900">Staff / washers</p>
                  <p className="text-xs text-gray-500 font-light">Every staff account on the wash desk</p>
                </div>
                <Toggle
                  on={rules.notifyStaff}
                  onChange={(value) => setBool('notifyStaff', value)}
                  label="Notify staff"
                />
              </div>
            </div>
          </RuleCard>

          <div className="pt-2">
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#1D4ED8] text-white text-sm font-normal hover:bg-[#1E40AF] disabled:opacity-60"
            >
              <FiSave />
              {saving ? 'Saving…' : 'Save notification rules'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminSettings;
