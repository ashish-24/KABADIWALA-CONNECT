import React, { createContext, useContext, useEffect, useState } from 'react';

const STORAGE_KEY = 'kc_vision_prefs';

const DEFAULT_PREFS = {
  mode: 'default', // 'default' | 'high-contrast' | 'colorblind' | 'dark-contrast'
  textSize: 'normal', // 'normal' | 'large' | 'xlarge'
};

const VisionContext = createContext({
  mode: 'default',
  textSize: 'normal',
  setMode: () => {},
  setTextSize: () => {},
  resetVision: () => {},
});

function loadPrefs() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw);
    return {
      mode: parsed.mode || 'default',
      textSize: parsed.textSize || 'normal',
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function VisionProvider({ children }) {
  const [prefs, setPrefs] = useState(loadPrefs);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove(
      'kc-vision-high-contrast',
      'kc-vision-colorblind',
      'kc-vision-dark-contrast',
      'kc-text-large',
      'kc-text-xlarge'
    );

    if (prefs.mode === 'high-contrast') root.classList.add('kc-vision-high-contrast');
    if (prefs.mode === 'colorblind') root.classList.add('kc-vision-colorblind');
    if (prefs.mode === 'dark-contrast') root.classList.add('kc-vision-dark-contrast');
    if (prefs.textSize === 'large') root.classList.add('kc-text-large');
    if (prefs.textSize === 'xlarge') root.classList.add('kc-text-xlarge');

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // ignore storage errors
    }
  }, [prefs]);

  const setMode = (mode) => setPrefs((p) => ({ ...p, mode }));
  const setTextSize = (textSize) => setPrefs((p) => ({ ...p, textSize }));
  const resetVision = () => setPrefs(DEFAULT_PREFS);

  return (
    <VisionContext.Provider
      value={{
        mode: prefs.mode,
        textSize: prefs.textSize,
        setMode,
        setTextSize,
        resetVision,
      }}
    >
      {children}
    </VisionContext.Provider>
  );
}

export function useVision() {
  return useContext(VisionContext);
}
