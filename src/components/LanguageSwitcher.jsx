import React, { useState, useRef, useEffect } from 'react';
import { Check, ChevronDown, Globe } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export default function LanguageSwitcher() {
  const { lang, setLang, currentLanguage, languages } = useLanguage();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const onDocClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  return (
    <div className="relative" ref={ref} data-no-translate="true">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-1.5 h-9 px-3 rounded-full border border-[#E6E3F4] bg-white text-xs font-semibold text-[#374151] hover:bg-[#F5F3FF] hover:border-[#6C47FF]/40 hover:text-[#6C47FF] transition-all"
      >
        <Globe className="w-3.5 h-3.5 text-[#6C47FF]" />
        <span>{currentLanguage.short}</span>
        <ChevronDown className={`w-3 h-3 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-52 bg-white rounded-2xl shadow-xl border border-[#ECEAF5] p-1.5 z-50 space-y-0.5">
          {languages.map((item) => {
            const active = item.code === lang;
            return (
              <button
                key={item.code}
                type="button"
                onClick={() => {
                  setLang(item.code);
                  setOpen(false);
                }}
                className={`w-full px-3 py-2 rounded-xl text-left text-xs flex items-center justify-between transition-colors ${
                  active
                    ? 'bg-[#F5F3FF] text-[#6C47FF] font-semibold'
                    : 'text-[#374151] hover:bg-[#FAFAFC]'
                }`}
              >
                <span className="flex items-center gap-2">
                  <span>{item.native}</span>
                  {item.native !== item.label && (
                    <span className="text-[11px] font-normal text-[#9CA3AF]">{item.label}</span>
                  )}
                </span>
                {active && <Check className="w-3.5 h-3.5 text-[#6C47FF]" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
