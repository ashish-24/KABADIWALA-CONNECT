import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, HelpCircle, LogOut, MapPin } from 'lucide-react';
import { BrandLogo } from './Navbar';
import LanguageSwitcher from './LanguageSwitcher';
import NotificationBell from './NotificationBell';
import VisionButton from './VisionButton';
import { useAuth } from '../context/AuthContext';
import { useLanguage, T } from '../context/LanguageContext';

function getTimeGreetingKey() {
  const hr = new Date().getHours();
  if (hr < 12) return 'Good morning';
  if (hr < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function PortalLayout({
  title,
  subtitle,
  navItems,
  activeTab,
  onTabChange,
  roleBadge,
  children,
}) {
  const { user, logout } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-[#F7F6FB] flex">
      {/* Left Sidebar (matching Collector/Recycler/Admin screenshots) */}
      <aside className="w-60 bg-white border-r border-[#ECEAF5] hidden lg:flex flex-col justify-between p-4 sticky top-0 h-screen">
        <div className="overflow-y-auto">
          <div className="px-2 py-2 mb-3">
            <BrandLogo />
            <div className="mt-4 text-[10px] font-bold uppercase tracking-widest text-[#6C47FF] px-1">
              <T>{roleBadge}</T>
            </div>
          </div>

          <nav className="space-y-0.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => onTabChange(item.id)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] font-medium transition-colors text-left ${
                    isActive
                      ? 'bg-[#F5F3FF] text-[#6C47FF] font-semibold'
                      : 'text-[#4B5563] hover:bg-[#F9FAFB] hover:text-[#111827]'
                  }`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${isActive ? 'bg-[#6C47FF]' : 'bg-transparent'}`} />
                  {Icon && <Icon className="w-3.5 h-3.5 shrink-0 opacity-75" />}
                  <span className="truncate"><T>{item.label}</T></span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="pt-4 border-t border-[#ECEAF5] space-y-2.5 px-2">
          <div className="text-xs font-extrabold text-[#6C47FF] leading-snug">
            {t('small_actions')}
          </div>
          <div className="pt-2 flex items-center justify-between text-[11px]">
            <Link to="/" className="text-[#6B7280] hover:text-[#6C47FF] inline-flex items-center gap-1">
              <ArrowLeft className="w-3 h-3" /> {t('website')}
            </Link>
            <button
              onClick={() => {
                logout();
                navigate('/');
              }}
              className="text-[#DC2626] hover:underline inline-flex items-center gap-1"
            >
              <LogOut className="w-3 h-3" /> {t('btn_signout')}
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Utility Bar */}
        <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-lg border-b border-[#ECEAF5] shadow-[0_1px_12px_rgba(17,24,39,0.03)] px-4 sm:px-8 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="text-xs sm:text-[13px] text-[#4B5563] truncate">
              <T>{getTimeGreetingKey()}</T>,{' '}
              <span className="font-bold text-[#111827]">{user?.business_name || user?.name || 'User'}</span>
            </div>
            {user?.city && (
              <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#F5F3FF] text-[#6C47FF] border border-[#E6E3F4] shrink-0">
                <MapPin className="w-3 h-3" />
                {user.city}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5">
            <LanguageSwitcher />
            <VisionButton />
            <NotificationBell />
            <button
              type="button"
              onClick={() => onTabChange('safety')}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-full border border-[#E6E3F4] bg-white hover:bg-[#F5F3FF] hover:border-[#6C47FF]/40 text-xs font-semibold text-[#374151] hover:text-[#6C47FF] transition-all"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t('help')}</span>
            </button>
            <div className="hidden sm:block h-5 w-px bg-[#ECEAF5]" />
            <Link
              to="/profile"
              className="inline-flex items-center gap-2 h-9 pl-1.5 pr-3 rounded-full border border-[#E6E3F4] bg-white shadow-sm hover:border-[#6C47FF]/40 hover:bg-[#FAF9FF] text-xs font-bold text-[#111827] transition-all"
            >
              <span className="relative w-6 h-6 rounded-full bg-gradient-to-br from-[#6C47FF] to-[#8B5CF6] text-white text-[10px] font-bold flex items-center justify-center">
                {(user?.name || 'U').slice(0, 2).toUpperCase()}
                <span className="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full bg-[#10B981] ring-2 ring-white" />
              </span>
              <span>{t('profile')}</span>
            </Link>
          </div>
        </header>

        {/* Mobile tab selector */}
        <div className="flex lg:hidden items-center gap-2 overflow-x-auto px-4 py-2 bg-white border-b border-[#ECEAF5]">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => onTabChange(item.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${
                activeTab === item.id ? 'bg-[#6C47FF] text-white' : 'bg-[#F5F3FF] text-[#4B5563]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <main className="p-4 sm:p-8 max-w-7xl w-full mx-auto">
          {title && (
            <div className="mb-6">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111827] tracking-tight">{title}</h1>
              {subtitle && <p className="text-xs text-[#6B7280] mt-1">{subtitle}</p>}
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}
