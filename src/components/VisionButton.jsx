import React, { useEffect, useRef, useState } from 'react';
import { Check, Eye, RotateCcw } from 'lucide-react';
import { useVision } from '../context/VisionContext';

const VISION_MODES = [
  {
    id: 'default',
    label: 'Default',
    desc: 'Standard colors',
    swatchBg: '#FAFAFC',
    swatchText: '#111827',
    swatchBorder: '#E5E7EB',
  },
  {
    id: 'high-contrast',
    label: 'High Contrast',
    desc: 'Darker text & sharper borders',
    swatchBg: '#FFFFFF',
    swatchText: '#000000',
    swatchBorder: '#000000',
  },
  {
    id: 'colorblind',
    label: 'Color-Blind Friendly',
    desc: 'Blue & orange indicators',
    swatchBg: '#E6F2FA',
    swatchText: '#0072B2',
    swatchBorder: '#0072B2',
  },
  {
    id: 'dark-contrast',
    label: 'Night Contrast',
    desc: 'Dark screen with yellow highlights',
    swatchBg: '#0B0F19',
    swatchText: '#FFD60A',
    swatchBorder: '#475569',
  },
];

const TEXT_SIZES = [
  { id: 'normal', label: 'A' },
  { id: 'large', label: 'A+' },
  { id: 'xlarge', label: 'A++' },
];

export default function VisionButton() {
  const { mode, textSize, setMode, setTextSize, resetVision } = useVision();
  const [open, setOpen] = useState(false);
  const boxRef = useRef(null);

  useEffect(() => {
    const onDocClick = (e) => {
      if (boxRef.current && !boxRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const isActive = mode !== 'default' || textSize !== 'normal';

  return (
    <div className="relative" ref={boxRef}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Display & Text Settings"
        title="Display & Text Settings"
        className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-full border text-xs font-semibold transition-all ${
          isActive
            ? 'bg-[#6C47FF] text-white border-[#6C47FF] shadow-sm'
            : 'border-[#E6E3F4] bg-white text-[#374151] hover:bg-[#F5F3FF] hover:border-[#6C47FF]/40 hover:text-[#6C47FF]'
        }`}
      >
        <Eye className="w-4 h-4" />
        <span className="hidden sm:inline">Vision</span>
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-72 bg-white rounded-2xl shadow-xl border border-[#ECEAF5] p-3 z-50 space-y-3">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-bold text-[#111827]">Display &amp; Text</span>
            {isActive && (
              <button
                type="button"
                onClick={resetVision}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#6C47FF] hover:underline"
              >
                <RotateCcw className="w-3 h-3" />
                Reset
              </button>
            )}
          </div>

          <div className="space-y-1">
            {VISION_MODES.map((m) => {
              const selected = mode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMode(m.id)}
                  className={`w-full text-left px-2.5 py-2 rounded-xl flex items-center gap-2.5 text-xs transition-colors ${
                    selected
                      ? 'bg-[#F5F3FF] text-[#6C47FF]'
                      : 'text-[#111827] hover:bg-[#FAFAFC]'
                  }`}
                >
                  <span
                    className="w-7 h-7 rounded-lg text-[11px] font-extrabold flex items-center justify-center shrink-0 border"
                    style={{
                      backgroundColor: m.swatchBg,
                      color: m.swatchText,
                      borderColor: m.swatchBorder,
                    }}
                  >
                    Aa
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold leading-tight">{m.label}</div>
                    <div className="text-[10px] text-[#6B7280] truncate">{m.desc}</div>
                  </div>
                  {selected && <Check className="w-3.5 h-3.5 text-[#6C47FF] shrink-0" />}
                </button>
              );
            })}
          </div>

          <div className="pt-2 border-t border-[#F3F4F6] px-1 flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#374151]">Text size</span>
            <div className="inline-flex items-center gap-1 bg-[#F7F6FC] p-0.5 rounded-lg border border-[#ECEAF5]">
              {TEXT_SIZES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setTextSize(s.id)}
                  className={`px-2.5 py-1 rounded-md text-xs font-bold transition-colors ${
                    textSize === s.id
                      ? 'bg-[#6C47FF] text-white'
                      : 'text-[#4B5563] hover:text-[#111827]'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
