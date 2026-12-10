import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, MessageSquare, Package, TrendingDown, TrendingUp, Truck, Volume2, VolumeX, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';

const READ_STORAGE_PREFIX = 'kc_notif_read_ids_';
const SOUND_STORAGE_KEY = 'kc_notif_sound';

function playNotificationChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const playTone = (freq, start, duration) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.14, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + duration);
    };

    playTone(880, now, 0.16);       // A5
    playTone(1174.66, now + 0.11, 0.24); // D6
    setTimeout(() => ctx.close().catch(() => {}), 500);
  } catch {
    // ignore if browser blocks autoplay before user interaction
  }
}

function formatRelativeTime(raw) {
  if (!raw || raw === 'Live' || raw === 'Live market') return 'Live';
  const parsed = new Date(raw.includes('T') ? raw : `${raw.replace(' ', 'T')}Z`);
  if (Number.isNaN(parsed.getTime())) return raw;
  const diffSec = Math.max(0, Math.floor((Date.now() - parsed.getTime()) / 1000));
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return parsed.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

function getReadStorageKey(user) {
  const suffix = user?.email ? user.email.trim().toLowerCase() : 'guest';
  return `${READ_STORAGE_PREFIX}${suffix}`;
}

function loadReadIds(storageKey) {
  try {
    const raw = localStorage.getItem(storageKey);
    return raw ? new Set(JSON.parse(raw)) : new Set();
  } catch {
    return new Set();
  }
}

export default function NotificationBell() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const storageKey = getReadStorageKey(user);
  const storageKeyRef = useRef(storageKey);
  storageKeyRef.current = storageKey;

  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState('all'); // 'all' | 'chat' | 'product' | 'price'
  const [notifications, setNotifications] = useState([]);
  const [readIds, setReadIds] = useState(() => loadReadIds(storageKey));
  const [soundEnabled, setSoundEnabled] = useState(() => {
    try {
      return localStorage.getItem(SOUND_STORAGE_KEY) !== 'off';
    } catch {
      return true;
    }
  });
  const seenIdsRef = useRef(null);
  const soundEnabledRef = useRef(soundEnabled);
  soundEnabledRef.current = soundEnabled;
  const boxRef = useRef(null);

  const fetchNotifications = () => {
    apiFetch('/notifications')
      .then((d) => {
        const list = d.notifications || [];
        const currentRead = loadReadIds(storageKeyRef.current);
        const unreadIds = list.filter((n) => !currentRead.has(n.id)).map((n) => n.id);

        if (seenIdsRef.current === null) {
          seenIdsRef.current = new Set(unreadIds);
        } else {
          const hasNew = unreadIds.some((id) => !seenIdsRef.current.has(id));
          unreadIds.forEach((id) => seenIdsRef.current.add(id));
          if (hasNew && soundEnabledRef.current) {
            playNotificationChime();
          }
        }
        setNotifications(list);
      })
      .catch(() => {});
  };

  useEffect(() => {
    seenIdsRef.current = null;
    setReadIds(loadReadIds(storageKey));
    fetchNotifications();
    const timer = setInterval(() => {
      if (!document.hidden) fetchNotifications();
    }, 30000);
    const onRefresh = () => fetchNotifications();
    window.addEventListener('kc:notifications-refresh', onRefresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener('kc:notifications-refresh', onRefresh);
    };
  }, [storageKey]);

  useEffect(() => {
    const onDocClick = (e) => {
      if (boxRef.current && !boxRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const persistRead = (nextSet) => {
    setReadIds(nextSet);
    try {
      localStorage.setItem(storageKeyRef.current, JSON.stringify(Array.from(nextSet).slice(-100)));
    } catch {
      // ignore storage errors
    }
  };

  const markAllRead = () => {
    const next = new Set(readIds);
    notifications.forEach((n) => next.add(n.id));
    persistRead(next);
  };

  const handleItemClick = (item) => {
    const next = new Set(readIds);
    next.add(item.id);
    persistRead(next);
    setOpen(false);
    if (item.link) navigate(item.link);
  };

  const dismissItem = (e, id) => {
    e.stopPropagation();
    const next = new Set(readIds);
    next.add(id);
    persistRead(next);
  };

  const unreadNotifications = notifications.filter((n) => !readIds.has(n.id));
  const unreadCount = unreadNotifications.length;
  const filtered = unreadNotifications.filter((n) => (tab === 'all' ? true : n.type === tab));
  const countByType = (type) =>
    type === 'all' ? unreadCount : unreadNotifications.filter((n) => n.type === type).length;

  const renderIcon = (n) => {
    if (n.type === 'chat') {
      return (
        <div className="w-8 h-8 rounded-xl bg-[#EEF2FF] text-[#4F46E5] flex items-center justify-center shrink-0">
          <MessageSquare className="w-4 h-4" />
        </div>
      );
    }
    if (n.type === 'product') {
      return (
        <div className="w-8 h-8 rounded-xl bg-[#ECFDF5] text-[#059669] flex items-center justify-center shrink-0">
          <Package className="w-4 h-4" />
        </div>
      );
    }
    if (n.type === 'pickup') {
      return (
        <div className="w-8 h-8 rounded-xl bg-[#F5F3FF] text-[#6C47FF] flex items-center justify-center shrink-0">
          <Truck className="w-4 h-4" />
        </div>
      );
    }
    if (n.trend === 'down') {
      return (
        <div className="w-8 h-8 rounded-xl bg-[#FEF2F2] text-[#DC2626] flex items-center justify-center shrink-0">
          <TrendingDown className="w-4 h-4" />
        </div>
      );
    }
    return (
      <div className="w-8 h-8 rounded-xl bg-[#ECFDF5] text-[#059669] flex items-center justify-center shrink-0">
        <TrendingUp className="w-4 h-4" />
      </div>
    );
  };

  return (
    <div className="relative" ref={boxRef}>
      <button
        type="button"
        onClick={() => {
          setReadIds(loadReadIds(storageKeyRef.current));
          setOpen((o) => !o);
        }}
        aria-label="Notifications"
        className="relative w-9 h-9 rounded-full border border-[#E6E3F4] bg-white hover:bg-[#F5F3FF] hover:border-[#6C47FF]/40 flex items-center justify-center text-[#374151] hover:text-[#6C47FF] transition-all"
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#6C47FF] text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2.5 w-80 sm:w-96 bg-white rounded-2xl shadow-xl border border-[#ECEAF5] overflow-hidden z-50">
          <div className="px-4 py-3 border-b border-[#F3F4F6] flex items-center justify-between">
            <div>
              <div className="text-xs font-bold text-[#111827]">Notifications</div>
              <div className="text-[11px] text-[#6B7280]">
                {unreadCount === 0
                  ? 'All caught up'
                  : `${unreadCount} unread`}
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  const next = !soundEnabled;
                  setSoundEnabled(next);
                  try {
                    localStorage.setItem(SOUND_STORAGE_KEY, next ? 'on' : 'off');
                  } catch {
                    // ignore
                  }
                  if (next) playNotificationChime();
                }}
                title={soundEnabled ? 'Mute notification sound' : 'Unmute notification sound'}
                aria-label={soundEnabled ? 'Mute notification sound' : 'Unmute notification sound'}
                className="p-1 rounded-lg text-[#6B7280] hover:text-[#6C47FF] hover:bg-[#F5F3FF] transition-colors"
              >
                {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              </button>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllRead}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#6C47FF] hover:underline"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  Mark all read
                </button>
              )}
            </div>
          </div>

          <div className="px-3 py-2 bg-[#FAFAFC] border-b border-[#F3F4F6] flex items-center gap-1.5 text-[11px] overflow-x-auto">
            {[
              { id: 'all', label: 'All' },
              { id: 'chat', label: 'Chat' },
              { id: 'product', label: 'Products' },
              { id: 'price', label: 'Prices' },
            ].map((t) => {
              const cnt = countByType(t.id);
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-semibold transition-colors whitespace-nowrap ${
                    tab === t.id
                      ? 'bg-[#6C47FF] text-white'
                      : 'text-[#4B5563] hover:bg-white'
                  }`}
                >
                  <span>{t.label}</span>
                  {cnt > 0 && (
                    <span className={`text-[10px] ${tab === t.id ? 'text-white/80' : 'text-[#9CA3AF]'}`}>
                      {cnt}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="max-h-80 kc-hover-scroll divide-y divide-[#F3F4F6]">
            {filtered.length === 0 && (
              <div className="px-4 py-10 text-center text-xs text-[#6B7280]">
                You&apos;re all caught up!
              </div>
            )}
            {filtered.map((item) => (
              <div
                key={item.id}
                onClick={() => handleItemClick(item)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') handleItemClick(item);
                }}
                className="group w-full text-left px-4 py-3 flex items-start gap-3 hover:bg-[#FAF9FF] transition-colors cursor-pointer"
              >
                {renderIcon(item)}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#111827] truncate">{item.title}</span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {item.badge && (
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            item.type === 'price'
                              ? item.trend === 'down'
                                ? 'bg-[#FEF2F2] text-[#DC2626]'
                                : 'bg-[#ECFDF5] text-[#059669]'
                              : 'bg-[#F3F4F6] text-[#374151]'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={(e) => dismissItem(e, item.id)}
                        aria-label="Dismiss notification"
                        className="opacity-0 group-hover:opacity-100 p-0.5 rounded text-[#9CA3AF] hover:text-[#111827] transition-opacity"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <p className="mt-0.5 text-[11px] text-[#4B5563] line-clamp-2">{item.body}</p>
                  <div className="mt-1 text-[10px] font-medium text-[#9CA3AF]">
                    {formatRelativeTime(item.time)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
