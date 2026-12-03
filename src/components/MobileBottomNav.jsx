import React from 'react';
import { NavLink } from 'react-router-dom';
import { Home, MapPin, Recycle, ShoppingBag, Tag, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function MobileBottomNav() {
  const { user } = useAuth();
  const accountPath = user
    ? user.role === 'admin'
      ? '/admin'
      : user.role === 'recycler'
      ? '/recycler'
      : '/portal'
    : '/auth';

  const items = [
    { to: '/', label: 'Home', icon: Home, end: true },
    { to: '/materials', label: 'Prices', icon: Tag },
    { to: '/marketplace', label: 'Market', icon: ShoppingBag },
    { to: '/find-recyclers', label: 'Map', icon: MapPin },
    { to: accountPath, label: user ? 'Portal' : 'Account', icon: user ? Recycle : User },
  ];

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#ECEAF5] px-2 py-1.5 shadow-[0_-4px_20px_rgba(17,24,39,0.06)]"
    >
      <div className="grid grid-cols-5 gap-1">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center py-1.5 rounded-xl text-[10px] font-semibold transition-colors ${
                  isActive
                    ? 'text-[#6C47FF] bg-[#F5F3FF]'
                    : 'text-[#6B7280] hover:text-[#111827]'
                }`
              }
            >
              <Icon className="w-4 h-4 mb-0.5" />
              <span className="truncate">{item.label}</span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
