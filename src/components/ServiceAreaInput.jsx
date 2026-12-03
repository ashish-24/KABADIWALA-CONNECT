import React, { useEffect, useRef, useState } from 'react';
import { LocateFixed, MapPin } from 'lucide-react';

export default function ServiceAreaInput({
  label = 'Service area',
  value = '',
  onChange,
  onSelectLocation = null,
  placeholder = 'Type city, area, pincode or use GPS…',
  boldInput = false,
}) {
  const [suggestions, setSuggestions] = useState([]);
  const [open, setOpen] = useState(false);
  const [locating, setLocating] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const wrapRef = useRef(null);
  const timerRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleInputChange = (nextVal) => {
    onChange(nextVal);
    setStatusMsg('');
    if (timerRef.current) clearTimeout(timerRef.current);
    const q = nextVal.trim();
    if (q.length < 2) {
      setSuggestions([]);
      setOpen(false);
      return;
    }
    timerRef.current = setTimeout(async () => {
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&countrycodes=in&limit=5&q=${encodeURIComponent(q)}`
        );
        const data = await res.json();
        if (Array.isArray(data) && data.length > 0) {
          setSuggestions(data);
          setOpen(true);
        } else {
          setSuggestions([]);
          setOpen(false);
        }
      } catch {
        setSuggestions([]);
      }
    }, 350);
  };

  const pickSuggestion = (place) => {
    const addr = place.address || {};
    const area = addr.suburb || addr.town || addr.village || addr.city || addr.state_district || place.display_name.split(',')[0];
    const city = addr.city || addr.town || addr.state_district || area;
    const state = addr.state || '';
    const formatted = state && area !== state ? `${area}, ${state}` : area;
    onChange(formatted);
    setOpen(false);
    setSuggestions([]);
    setStatusMsg('');
    if (onSelectLocation) {
      onSelectLocation({
        label: formatted,
        lat: parseFloat(place.lat),
        lng: parseFloat(place.lon),
        city,
        state,
        pincode: addr.postcode || '',
      });
    }
  };

  const handleEnableGps = () => {
    if (!navigator.geolocation) {
      setStatusMsg('GPS not supported in this browser. Type your city above.');
      return;
    }
    setLocating(true);
    setStatusMsg('');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        let formatted = `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
        let city = '';
        let state = '';
        let pincode = '';
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&addressdetails=1&lat=${lat}&lon=${lng}`
          );
          const data = await res.json();
          const addr = data?.address || {};
          const area = addr.suburb || addr.neighbourhood || addr.town || addr.village || addr.city || addr.state_district;
          city = addr.city || addr.town || addr.state_district || area || '';
          state = addr.state || '';
          pincode = addr.postcode || '';
          if (area) {
            formatted = state && area !== state ? `${area}, ${state}` : area;
          }
        } catch {
          // Keep coordinate fallback
        }
        onChange(formatted);
        setOpen(false);
        setLocating(false);
        if (onSelectLocation) {
          onSelectLocation({ label: formatted, lat, lng, city, state, pincode });
        }
      },
      () => {
        setLocating(false);
        setStatusMsg('Location permission denied. Type your city/area above.');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  return (
    <div ref={wrapRef} className="kc-card p-3 relative">
      <div className="flex items-center justify-between gap-2">
        <div className="text-[10px] text-[#6B7280]">{label}</div>
        <button
          type="button"
          onClick={handleEnableGps}
          disabled={locating}
          className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#6C47FF] hover:underline disabled:opacity-60"
        >
          <LocateFixed className="w-3 h-3" />
          {locating ? 'Locating…' : 'Use GPS'}
        </button>
      </div>
      <input
        type="text"
        className={`w-full text-xs ${boldInput ? 'font-bold' : 'font-medium'} text-[#111827] mt-0.5 focus:outline-none bg-transparent`}
        value={value}
        placeholder={placeholder}
        onChange={(e) => handleInputChange(e.target.value)}
        onFocus={() => {
          if (suggestions.length > 0) setOpen(true);
        }}
      />
      {statusMsg && <div className="text-[10px] text-[#DC2626] mt-1">{statusMsg}</div>}
      {open && suggestions.length > 0 && (
        <div className="absolute left-0 right-0 top-full mt-1 z-30 bg-white rounded-xl shadow-lg border border-[#E5E7EB] max-h-48 overflow-y-auto">
          {suggestions.map((place) => (
            <button
              key={place.place_id}
              type="button"
              onClick={() => pickSuggestion(place)}
              className="w-full text-left px-3 py-2 text-[11px] text-[#374151] hover:bg-[#F5F3FF] border-b border-gray-100 last:border-0 flex items-center gap-1.5"
            >
              <MapPin className="w-3 h-3 text-[#6C47FF] shrink-0" />
              <span className="truncate">{place.display_name}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
