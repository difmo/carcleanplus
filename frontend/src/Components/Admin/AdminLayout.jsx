import React, { useEffect } from 'react';
import { FiCalendar, FiHome, FiImage, FiLayers, FiLogOut, FiMail, FiSettings, FiShield } from 'react-icons/fi';
import { HiOutlineSparkles } from 'react-icons/hi';
import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import img from '../../assets/carcleanplus.logo.jpeg';
import NotificationBell from '../NotificationBell';
import { clearWebPush, emitAuthChange } from '../../utils/push';

const AdminLayout = () => {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const token = localStorage.getItem('token');
    const userStr = localStorage.getItem('user');

    if (!token || !userStr) {
      navigate('/login');
      return;
    }

    try {
      const user = JSON.parse(userStr);
      if (user.role !== 'admin' && user.role !== 'superadmin') {
        navigate('/'); // Not an admin
      }
    } catch (err) {
      navigate('/login');
    }
  }, [navigate]);

  const handleLogout = () => {
    clearWebPush();
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    emitAuthChange();
    navigate('/login');
  };

  const navItems = [
    { name: 'Dashboard', path: '/admin', icon: <FiHome /> },
    { name: 'Bookings', path: '/admin/bookings', icon: <FiCalendar /> },
    { name: 'App services', path: '/admin/services', icon: <FiLayers /> },
    { name: 'Festival Offers', path: '/admin/festivals', icon: <HiOutlineSparkles /> },
    { name: 'Sign-in options', path: '/admin/auth-methods', icon: <FiShield /> },
    { name: 'Settings', path: '/admin/settings', icon: <FiSettings /> },
    { name: 'Messages', path: '/admin/contacts', icon: <FiMail /> },
    { name: 'Gallery', path: '/admin/gallery', icon: <FiImage /> },
  ];

  return (
    <div className="admin-ui flex h-screen bg-gray-50 font-sans font-light">
      {/* Sidebar */}
      <aside className="w-52 bg-white border-r border-gray-100 flex flex-col hidden md:flex">
        <div className="h-14 flex items-center justify-center border-b border-gray-100 px-3">
          <Link to="/">
            <img src={img} alt="Car Clean Plus" className="h-10 w-auto object-contain" />
          </Link>
        </div>

        <div className="flex-1 overflow-y-auto py-3">
          <nav className="space-y-0.5 px-2.5">
            {navItems.map((item) => {
              const isActive = item.path === '/admin'
                ? location.pathname === '/admin'
                : location.pathname.startsWith(item.path);
              return (
                <Link
                  key={item.name}
                  to={item.path}
                  className={`flex items-center gap-2.5 px-2.5 py-1.5 min-h-[34px] rounded-lg transition-all font-light text-[13px] ${isActive
                      ? 'bg-[#E8F0FE] text-[#1D4ED8]'
                      : 'text-[#6B7280] hover:bg-gray-50 hover:text-[#111827]'
                    }`}
                >
                  <span className="icon-circle !h-7 !w-7">{item.icon}</span>
                  {item.name}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="p-2.5 border-t border-gray-100 space-y-1.5">
          <div className="flex items-center justify-between px-1">
            <span className="text-[11px] font-light text-gray-400 tracking-wide">Alerts</span>
            <NotificationBell dropUp />
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-2.5 w-full px-2.5 py-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-all font-light text-[13px]"
          >
            <FiLogOut className="text-base" />
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Mobile Header */}
        <header className="bg-white border-b border-gray-100 md:hidden">
          <div className="h-12 flex items-center justify-between px-3">
            <Link to="/" className="min-h-[32px] inline-flex items-center">
              <img src={img} alt="Car Clean Plus" className="h-7 w-auto object-contain" />
            </Link>
            <div className="flex items-center gap-1.5">
              <NotificationBell />
              <button onClick={handleLogout} className="icon-circle !h-8 !w-8 text-red-600" aria-label="Logout">
                <FiLogOut />
              </button>
            </div>
          </div>
          <nav className="flex gap-1.5 overflow-x-auto px-2.5 pb-2">
            {navItems.map((item) => {
              const isActive = item.path === '/admin'
                ? location.pathname === '/admin'
                : location.pathname.startsWith(item.path);
              return (
                <Link
                  key={item.name}
                  to={item.path}
                  className={`shrink-0 inline-flex items-center gap-1.5 min-h-[32px] px-2.5 rounded-full text-xs font-light ${isActive ? 'bg-[#1D4ED8] text-white' : 'bg-[#E8F0FE] text-[#1D4ED8]'}`}
                >
                  {item.icon}
                  {item.name}
                </Link>
              );
            })}
          </nav>
        </header>

        {/* Content */}
        <main className="flex-1 overflow-x-hidden overflow-y-auto bg-gray-50 p-3 md:p-5">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
