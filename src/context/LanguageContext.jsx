import React, { createContext, useContext, useEffect, useRef, useState } from 'react';

export const LANGUAGES = [
  { code: 'en', short: 'EN', label: 'English', native: 'English' },
  { code: 'hi', short: 'HI', label: 'Hindi', native: 'हिन्दी' },
  { code: 'mr', short: 'MR', label: 'Marathi', native: 'मराठी' },
  { code: 'raj', short: 'RAJ', label: 'Rajasthani', native: 'राजस्थानी' },
  { code: 'ta', short: 'TA', label: 'Tamil', native: 'தமிழ்' },
];

const LOCAL_OVERRIDES = {
  raj: {
    'Home': 'मुख्य पानो',
    'How It Works': 'ईं तरियां काम करे',
    'Scrap Prices': 'भंगार रा भाव',
    'Waste Market': 'वेस्ट मार्केट',
    'Find Recyclers': 'रीसायकलर ढूंढो',
    'Impact': 'पर्यावरण असर',
    'Safety': 'सुरक्षा',
    'Sign In': 'साइन इन',
    'Get Started': 'शुरू करो',
    'Sign out': 'बाहर निकलो',
    'Overview': 'सारांश',
    'Good morning': 'राम राम सा',
    'Notifications': 'सूचनावां',
    'Help': 'मदद',
    'Profile': 'प्रोफाइल',
    'Website': 'वेबसाइट',
    "Your Scrap Has Value. Let's Make It Count.": 'थांके भंगार रो मोल है। आवो ईं ने काम में ल्यावां।',
    'Sell Your Scrap': 'भंगार बेचो',
    'Estimate Value': 'मोल जाणो',
    'Verified Recyclers': 'पक्का रीसायकलर',
    'Instant UPI Payouts': 'तुरंत UPI पैसा',
    'How will you connect?': 'थे किण तरियां जुड़ोला?',
    'Collector': 'संग्राहक (कबाड़ी)',
    'Recycler': 'रीसायकलर',
    'Household / Business Contributor': 'घर / व्यापार साझेदार',
    'Small actions. Real value.': 'छोटा काम। पक्को मोल।',
  },
};

const TRANSLATIONS = {
  en: {
    nav_home: 'Home',
    nav_how: 'How It Works',
    nav_prices: 'Scrap Prices',
    nav_market: 'Waste Market',
    nav_recyclers: 'Find Recyclers',
    nav_impact: 'Impact',
    nav_safety: 'Safety',
    btn_signin: 'Sign In',
    btn_get_started: 'Get Started',
    btn_signout: 'Sign out',
    hero_badge: 'CIRCULAR SCRAP MARKETPLACE',
    hero_title: "Your Scrap Has Value. Let's Make It Count.",
    hero_sub: 'Connect with verified local recyclers, get transparent indicative pricing before pickup, and turn everyday household or business scrap into instant UPI payouts and measurable eco-impact.',
    hero_cta_sell: 'Sell Your Scrap',
    hero_cta_est: 'Estimate Value',
    hero_verified: 'Verified Recyclers',
    hero_upi: 'Instant UPI Payouts',
    auth_left_title: 'A valuable connection starts with you.',
    auth_left_sub: 'A clearer path from local collection to responsible recycling.',
    auth_how_connect: 'How will you connect?',
    auth_welcome_back: 'Welcome back to the loop.',
    footer_tagline: 'Bringing the informal collector into the formal recycling chain.',
    greeting: 'Good morning',
    notifications: 'Notifications',
    help: 'Help',
    profile: 'Profile',
    website: 'Website',
    small_actions: 'Small actions. Real value.',
  },
};

const LanguageContext = createContext(null);

// Store original English strings so switching back to EN or another language always translates from clean English
const originalTextMap = new WeakMap();
const originalPlaceholderMap = new WeakMap();

function loadCache(lang) {
  try {
    return JSON.parse(localStorage.getItem(`kc_full_tr_${lang}`) || '{}');
  } catch {
    return {};
  }
}

function saveCache(lang, cacheObj) {
  try {
    localStorage.setItem(`kc_full_tr_${lang}`, JSON.stringify(cacheObj));
  } catch {
    // ignore storage quota errors
  }
}

function shouldSkipText(str) {
  const s = str.trim();
  if (!s || s.length < 2) return true;
  // Skip pure numbers, symbols, currency-only, or URLs
  if (/^[\d\s₹.,:%+\-–—/•·()]+$/.test(s)) return true;
  if (/^(https?:\/\/|KC-)/i.test(s) && s.length < 16) return true;
  return false;
}

function isInsideSkippedElement(node) {
  let el = node.parentElement;
  while (el) {
    const tag = el.tagName;
    if (
      tag === 'SCRIPT' ||
      tag === 'STYLE' ||
      tag === 'CODE' ||
      tag === 'PRE' ||
      tag === 'SVG' ||
      el.classList?.contains('maplibregl-map') ||
      el.dataset?.noTranslate === 'true'
    ) {
      return true;
    }
    el = el.parentElement;
  }
  return false;
}

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(() => {
    const saved = localStorage.getItem('kc_lang') || 'en';
    return LANGUAGES.some((l) => l.code === saved) ? saved : 'en';
  });
  const hasTranslatedRef = useRef(false);

  useEffect(() => {
    localStorage.setItem('kc_lang', lang);
    document.documentElement.lang = lang === 'raj' ? 'hi' : lang;
  }, [lang]);

  // Full-site DOM + Form Placeholder + Option translator
  useEffect(() => {
    if (lang === 'en' && !hasTranslatedRef.current) {
      return undefined;
    }

    let cancelled = false;
    const cache = loadCache(lang);
    const googleTarget = lang === 'raj' ? 'hi' : lang;

    const collectAndApply = async () => {
      if (cancelled) return;

      const textNodes = [];
      const placeholderEls = [];
      const missingSet = new Set();

      // 1. Walk all text nodes
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      let node;
      while ((node = walker.nextNode())) {
        if (isInsideSkippedElement(node)) continue;
        if (!originalTextMap.has(node)) {
          originalTextMap.set(node, node.nodeValue);
        }
        const orig = originalTextMap.get(node);
        if (shouldSkipText(orig)) continue;

        if (lang === 'en') {
          if (node.nodeValue !== orig) node.nodeValue = orig;
        } else {
          const trimmed = orig.trim();
          const override = LOCAL_OVERRIDES[lang]?.[trimmed];
          const cached = override || cache[trimmed];
          if (cached) {
            const leading = orig.match(/^\s*/)?.[0] || '';
            const trailing = orig.match(/\s*$/)?.[0] || '';
            const nextVal = `${leading}${cached}${trailing}`;
            if (node.nodeValue !== nextVal) node.nodeValue = nextVal;
          } else {
            textNodes.push({ node, orig, trimmed });
            missingSet.add(trimmed);
          }
        }
      }

      // 2. Walk all input/textarea placeholders
      const inputs = document.querySelectorAll('input[placeholder], textarea[placeholder]');
      inputs.forEach((el) => {
        if (!originalPlaceholderMap.has(el)) {
          originalPlaceholderMap.set(el, el.getAttribute('placeholder') || '');
        }
        const orig = originalPlaceholderMap.get(el);
        if (shouldSkipText(orig)) return;

        if (lang === 'en') {
          if (el.getAttribute('placeholder') !== orig) el.setAttribute('placeholder', orig);
        } else {
          const trimmed = orig.trim();
          const override = LOCAL_OVERRIDES[lang]?.[trimmed];
          const cached = override || cache[trimmed];
          if (cached) {
            if (el.getAttribute('placeholder') !== cached) el.setAttribute('placeholder', cached);
          } else {
            placeholderEls.push({ el, trimmed });
            missingSet.add(trimmed);
          }
        }
      });

      if (lang === 'en') {
        hasTranslatedRef.current = false;
        return;
      }
      hasTranslatedRef.current = true;
      if (missingSet.size === 0) return;

      // 3. Batch-translate missing strings via free Google Translate endpoint
      const missingList = Array.from(missingSet);
      const CHUNK_SIZE = 25;
      for (let i = 0; i < missingList.length; i += CHUNK_SIZE) {
        if (cancelled) return;
        const chunk = missingList.slice(i, i + CHUNK_SIZE);
        const joined = chunk.join('\n|||\n');
        try {
          const res = await fetch(
            `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=${googleTarget}&dt=t&q=${encodeURIComponent(joined)}`
          );
          const data = await res.json();
          const fullTranslated = data?.[0]?.map((s) => s?.[0]).join('') || '';
          const parts = fullTranslated.split(/\s*\|\|\|\s*/);
          chunk.forEach((src, idx) => {
            if (parts[idx]) {
              cache[src] = parts[idx].trim();
            }
          });
          saveCache(lang, cache);
        } catch {
          // Ignore transient network failures
        }
      }

      if (cancelled) return;

      // 4. Apply newly fetched translations
      textNodes.forEach(({ node: n, orig, trimmed }) => {
        const tr = LOCAL_OVERRIDES[lang]?.[trimmed] || cache[trimmed];
        if (tr) {
          const leading = orig.match(/^\s*/)?.[0] || '';
          const trailing = orig.match(/\s*$/)?.[0] || '';
          n.nodeValue = `${leading}${tr}${trailing}`;
        }
      });

      placeholderEls.forEach(({ el, trimmed }) => {
        const tr = LOCAL_OVERRIDES[lang]?.[trimmed] || cache[trimmed];
        if (tr) el.setAttribute('placeholder', tr);
      });
    };

    // Initial pass
    const initTimer = setTimeout(collectAndApply, 40);

    if (lang === 'en') {
      return () => {
        cancelled = true;
        clearTimeout(initTimer);
      };
    }

    // Observe route/tab/modal/form changes to translate newly rendered elements in 1 click
    let debounceTimer = null;
    const observer = new MutationObserver(() => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(collectAndApply, 120);
    });

    observer.observe(document.body, { childList: true, subtree: true });

    return () => {
      cancelled = true;
      clearTimeout(initTimer);
      clearTimeout(debounceTimer);
      observer.disconnect();
    };
  }, [lang]);

  const t = (key) => TRANSLATIONS.en[key] || key;
  const currentLanguage = LANGUAGES.find((l) => l.code === lang) || LANGUAGES[0];

  return (
    <LanguageContext.Provider value={{ lang, setLang, t, currentLanguage, languages: LANGUAGES }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}

export function T({ children }) {
  return <>{children}</>;
}
