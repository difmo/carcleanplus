import React, { useState, useEffect } from 'react';
import { FiAlertTriangle, FiCalendar, FiClock, FiLoader, FiMail } from 'react-icons/fi';
import { HiOutlineCurrencyRupee } from 'react-icons/hi';
import { fetchWithAuth } from '../../utils/api';
import emptyPhoto from '../../assets/basic wash.png';

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchStats = async () => {
    setLoading(true);
    try {
      const data = await fetchWithAuth('/api/admin/dashboard');
      setStats(data.data);
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-gray-400">
        <FiLoader className="animate-spin text-2xl mb-3 text-[#1D4ED8]" />
        <p className="font-light text-sm">Loading dashboard...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-red-500">
        <FiAlertTriangle className="text-2xl mb-3" />
        <p className="font-normal text-sm">{error}</p>
        <button
          onClick={fetchStats}
          className="mt-3 px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-700 rounded-lg font-light text-xs transition-colors"
        >
          Try Again
        </button>
      </div>
    );
  }

  const statCards = [
    {
      title: 'Total Revenue',
      value: `₹${stats.totalRevenue.toLocaleString('en-IN')}`,
      icon: <HiOutlineCurrencyRupee />,
      color: 'text-emerald-600',
      bgColor: 'bg-emerald-500/10',
    },
    {
      title: 'Total Bookings',
      value: stats.totalBookings,
      icon: <FiCalendar />,
      color: 'text-blue-600',
      bgColor: 'bg-blue-500/10',
    },
    {
      title: 'Pending Action',
      value: stats.pendingBookings,
      icon: <FiClock />,
      color: 'text-orange-600',
      bgColor: 'bg-orange-500/10',
    },
    {
      title: 'New Inquiries',
      value: stats.totalInquiries,
      icon: <FiMail />,
      color: 'text-purple-600',
      bgColor: 'bg-purple-500/10',
    }
  ];

  return (
    <div className="flex flex-col h-full animate-fade-in space-y-4">

      {/* Compact welcome banner */}
      <div className="bg-gray-900 rounded-xl px-4 py-3.5 relative overflow-hidden border border-gray-800">
        <div className="absolute top-0 right-0 w-48 h-48 bg-gradient-to-br from-blue-500/15 to-purple-500/15 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div>
            <h1 className="text-lg font-light text-white tracking-tight mb-0.5">Overview Dashboard</h1>
            <p className="text-gray-400 text-[12px] font-light">
              Monitor business metrics, bookings, and inquiries in real time.
            </p>
          </div>
          <div className="bg-white/10 border border-white/10 px-3 py-1.5 rounded-lg backdrop-blur-md self-start sm:self-auto">
            <span className="text-white text-[10px] font-light uppercase tracking-wider flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse"></span>
              System Online
            </span>
          </div>
        </div>
      </div>

      {/* Compact stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {statCards.map((card, index) => (
          <div
            key={index}
            className="bg-white px-3 py-2.5 rounded-xl border border-gray-100 flex items-center gap-2.5 transition-all hover:border-gray-200 group"
          >
            <div className={`w-9 h-9 rounded-lg flex items-center justify-center text-base transition-transform group-hover:scale-105 ${card.bgColor} ${card.color}`}>
              {card.icon}
            </div>
            <div className="flex-1 overflow-hidden">
              <p className="text-gray-400 text-[9px] font-light uppercase tracking-widest truncate">{card.title}</p>
              <h3 className="text-lg font-light text-gray-900 leading-none mt-0.5 truncate">{card.value}</h3>
            </div>
          </div>
        ))}
      </div>

      {/* Recent bookings */}
      <div className="flex-1 bg-white rounded-xl border border-gray-100 flex flex-col overflow-hidden">
        <div className="px-3.5 py-2.5 border-b border-gray-100 flex justify-between items-center bg-gray-50/40">
          <h3 className="text-[11px] font-normal text-gray-700 uppercase tracking-widest">Recent Bookings</h3>
        </div>

        {stats.recentBookings && stats.recentBookings.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-100 text-[9px] uppercase tracking-wider text-gray-400 font-light bg-white">
                  <th className="px-3.5 py-2">Customer</th>
                  <th className="px-3.5 py-2">Service</th>
                  <th className="px-3.5 py-2">Amount</th>
                  <th className="px-3.5 py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {stats.recentBookings.map((booking, i) => (
                  <tr key={i} className="hover:bg-blue-50/30 transition-colors">
                    <td className="px-3.5 py-2.5">
                      <div className="font-normal text-gray-900 text-[12px]">{booking.customerDetails?.fullName || 'N/A'}</div>
                      <div className="text-[10px] text-gray-400 font-light mt-0.5">{booking.customerDetails?.mobile || 'N/A'}</div>
                    </td>
                    <td className="px-3.5 py-2.5">
                      <div className="font-normal text-gray-800 text-[12px]">{booking.carModel?.name || 'Unknown Car'}</div>
                      <div className="text-[10px] text-[#1D4ED8] font-light mt-0.5">{booking.service || 'Unknown Service'}</div>
                    </td>
                    <td className="px-3.5 py-2.5 font-normal text-gray-900 text-[12px]">
                      ₹{booking.finalPrice || 0}
                    </td>
                    <td className="px-3.5 py-2.5">
                      <span className={`px-2 py-0.5 rounded text-[9px] font-normal uppercase tracking-wider border ${
                        (booking.status || 'pending').toLowerCase() === 'completed' ? 'bg-green-50 text-green-700 border-green-200' :
                        (booking.status || 'pending').toLowerCase() === 'confirmed' ? 'bg-blue-50 text-blue-700 border-blue-200' :
                        (booking.status || 'pending').toLowerCase() === 'cancelled' ? 'bg-red-50 text-red-700 border-red-200' :
                        'bg-orange-50 text-orange-700 border-orange-200'
                      }`}>
                        {booking.status || 'pending'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-6">
            <div className="photo-frame h-20 w-36 mb-2">
              <img src={emptyPhoto} alt="" />
            </div>
            <span className="icon-circle mb-2"><FiCalendar /></span>
            <h3 className="text-[#6B7280] font-light text-sm">No recent bookings found</h3>
          </div>
        )}
      </div>

    </div>
  );
};

export default AdminDashboard;
