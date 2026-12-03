import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { ChevronDown, LayoutDashboard, LogOut, Menu, Recycle, ShoppingBag, User, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import LanguageSwitcher from './LanguageSwitcher';
import NotificationBell from './NotificationBell';
import VisionButton from './VisionButton';

export function BrandLogo({ to = '/' }) {
  return (
    <Link to={to} className="flex items-center gap-2.5 group shrink-0">
      <div
        style={{ WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}
        className="w-9 h-9 rounded-xl bg-[#6C47FF] bg-gradient-to-br from-[#6C47FF] to-[#8B5CF6] shadow-sm shadow-[#6C47FF]/30 flex items-center justify-center text-white transition-transform duration-200 group-hover:scale-105"
      >
        <Recycle className="w-5 h-5 stroke-[2.2] transition-transform duration-[2000ms] ease-in-out group-hover:rotate-[360deg]" />
      </div>
      <div className="leading-tight">
        <div className="text-[16px] font-extrabold text-[#111827] tracking-tight">kabadiwala</div>
        <div className="text-[9px] font-bold uppercase tracking-[0.2em] text-[#6C47FF] -mt-0.5">CONNECT</div>
      </div>
    </Link>
  );
}

export default function Navbar() {
  const { user, logout } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileRef = useRef(null);

  useEffect(() => {
    const onDocClick = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const initials = (user?.name || 'U')
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const portalPath =
    user?.role === 'admin'
      ? '/admin'
      : user?.role === 'recycler'
      ? '/recycler'
      : '/portal';

  const navLinks = [
    { to: '/', label: t('nav_home') },
    { to: user ? portalPath : '/auth?mode=login', label: 'Workspace' },
    { to: '/materials', label: t('nav_prices') },
    { to: '/marketplace', label: t('nav_market') },
    { to: '/find-recyclers', label: t('nav_recyclers') },
    { to: '/eco-impact', label: t('nav_impact') },
    { to: '/safety', label: t('nav_safety') },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-lg border-b border-[#ECEAF5] shadow-[0_1px_16px_rgba(17,24,39,0.04)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-[68px] flex items-center justify-between gap-2.5">
        <BrandLogo />

        <nav className="hidden lg:flex items-center gap-0.5 bg-[#F7F6FC] border border-[#ECEAF5] rounded-full p-1 text-[12.5px] font-medium text-[#4B5563]">
          {navLinks.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `px-2.5 xl:px-3.5 py-1.5 rounded-full transition-all whitespace-nowrap ${
                  isActive
                    ? 'bg-white text-[#6C47FF] font-semibold shadow-sm'
                    : 'hover:text-[#111827] hover:bg-white/60'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <LanguageSwitcher />
          <VisionButton />
          <NotificationBell />

          <div className="hidden md:block h-5 w-px bg-[#ECEAF5]" />

          <div className="hidden md:flex items-center gap-3">
            {user ? (
              <div className="relative" ref={profileRef}>
                <button
                  type="button"
                  onClick={() => setProfileMenuOpen((o) => !o)}
                  className="inline-flex items-center gap-2.5 pl-1.5 pr-3 py-1 rounded-full border border-[#E6E3F4] bg-white shadow-sm hover:border-[#6C47FF]/40 hover:bg-[#FAF9FF] transition-all"
                >
                  <div className="relative w-7 h-7 rounded-full bg-gradient-to-br from-[#6C47FF] to-[#8B5CF6] text-white text-[11px] font-bold flex items-center justify-center shadow-sm">
                    {initials}
                    <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#10B981] ring-2 ring-white" />
                  </div>
                  <div className="text-left leading-tight">
                    <div className="text-xs font-bold text-[#111827] max-w-[120px] truncate">{user.business_name || user.name}</div>
                    <div className="text-[10px] font-semibold text-[#6C47FF] capitalize">{user.role}</div>
                  </div>
                  <ChevronDown className={`w-3.5 h-3.5 text-[#6B7280] transition-transform duration-200 ${profileMenuOpen ? 'rotate-180' : ''}`} />
                </button>

                {profileMenuOpen && (
                  <div className="absolute right-0 mt-2 w-60 bg-white rounded-2xl shadow-xl border border-[#ECEAF5] py-2 z-50">
                    <div className="px-4 py-2.5 border-b border-[#F3F4F6]">
                      <div className="text-xs font-bold text-[#111827] truncate">{user.business_name || user.name}</div>
                      <div className="text-[11px] text-[#6B7280] truncate">{user.email}</div>
                      <div className="mt-1 inline-flex items-center gap-1 text-[10px] font-semibold text-[#059669]">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]" />
                        {user.city} · {user.pincode}
                      </div>
                    </div>

                    <div className="py-1">
                      <Link
                        to="/profile"
                        onClick={() => setProfileMenuOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-[#374151] hover:bg-[#F5F3FF] hover:text-[#6C47FF]"
                      >
                        <User className="w-3.5 h-3.5" />
                        My Profile
                      </Link>
                      <Link
                        to={portalPath}
                        onClick={() => setProfileMenuOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-[#374151] hover:bg-[#F5F3FF] hover:text-[#6C47FF]"
                      >
                        <LayoutDashboard className="w-3.5 h-3.5" />
                        Open {user.role === 'admin' ? 'Admin' : user.role === 'recycler' ? 'Recycler' : 'Collector'} Workspace
                      </Link>
                      <Link
                        to="/marketplace"
                        onClick={() => setProfileMenuOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-[#374151] hover:bg-[#F5F3FF] hover:text-[#6C47FF]"
                      >
                        <ShoppingBag className="w-3.5 h-3.5" />
                        Waste Market
                      </Link>
                    </div>

                    <div className="pt-1 border-t border-[#F3F4F6]">
                      <button
                        onClick={() => {
                          setProfileMenuOpen(false);
                          logout();
                          navigate('/');
                        }}
                        className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-[#DC2626] hover:bg-red-50 text-left"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        {t('btn_signout')}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <>
                <Link
                  to="/auth?mode=login"
                  className="inline-flex items-center justify-center h-9 px-3.5 rounded-full border border-[#E6E3F4] bg-white text-xs font-semibold text-[#374151] hover:border-[#6C47FF]/40 hover:text-[#6C47FF] hover:bg-[#F5F3FF] transition-all whitespace-nowrap shrink-0"
                >
                  {t('btn_signin')}
                </Link>
                <Link
                  to="/auth?mode=register"
                  className="kc-btn-primary !h-9 !py-0 !px-4 !rounded-full !text-xs whitespace-nowrap shrink-0"
                >
                  {t('btn_get_started')}
                </Link>
              </>
            )}
          </div>

          {/* Mobile Hamburger Button */}
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            className="lg:hidden p-2 rounded-lg text-[#111827] hover:bg-[#F5F3FF] transition-colors"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Menu */}
      {mobileOpen && (
        <div className="lg:hidden bg-white border-t border-[#ECEAF5] px-4 py-4 space-y-3 shadow-lg">
          <div className="flex flex-col space-y-1">
            {navLinks.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `px-3 py-2.5 rounded-xl text-sm font-medium ${
                    isActive ? 'bg-[#F5F3FF] text-[#6C47FF] font-semibold' : 'text-[#374151] hover:bg-gray-50'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </div>

          <div className="pt-3 border-t border-[#ECEAF5] flex flex-col gap-2">
            {user ? (
              <>
                <div className="flex items-center gap-3 px-2 py-2 rounded-xl bg-[#F5F3FF]">
                  <div className="w-8 h-8 rounded-full bg-[#6C47FF] text-white text-xs font-bold flex items-center justify-center">
                    {initials}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#111827] truncate">{user.business_name || user.name}</div>
                    <div className="text-[11px] text-[#6B7280] truncate">{user.email}</div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Link to="/profile" onClick={() => setMobileOpen(false)} className="kc-btn-outline !text-xs">
                    <User className="w-3.5 h-3.5" /> My Profile
                  </Link>
                  <Link to={portalPath} onClick={() => setMobileOpen(false)} className="kc-btn-primary !text-xs">
                    <LayoutDashboard className="w-3.5 h-3.5" /> Workspace
                  </Link>
                </div>
                <button
                  onClick={() => {
                    logout();
                    setMobileOpen(false);
                    navigate('/');
                  }}
                  className="kc-btn-outline w-full !text-xs text-[#DC2626]"
                >
                  <LogOut className="w-4 h-4" />
                  {t('btn_signout')}
                </button>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link
                  to="/auth?mode=login"
                  onClick={() => setMobileOpen(false)}
                  className="kc-btn-outline !text-xs"
                >
                  {t('btn_signin')}
                </Link>
                <Link
                  to="/auth?mode=register"
                  onClick={() => setMobileOpen(false)}
                  className="kc-btn-primary !text-xs"
                >
                  {t('btn_get_started')}
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
