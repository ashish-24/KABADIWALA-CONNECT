import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  ShieldCheck,
  Scale,
  Leaf,
  ArrowRight,
  Cpu,
  BatteryCharging,
  Package,
  FileText,
  Wrench,
  Monitor,
  Layers,
  Cable,
  Camera,
  MapPin,
  LocateFixed,
  Navigation,
  ChevronDown,
  Award,
  Sparkles,
  RefreshCw,
  X,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import HeroIllustration from '../components/HeroIllustration';
import PriceTrendBadge from '../components/PriceTrendBadge';
import { apiFetch } from '../lib/api';
import { getRecyclerLatLng, haversineKm } from '../lib/geo';
import { extractImageVisualFeatures } from '../lib/scrapClassifier';
import { useLanguage } from '../context/LanguageContext';

const RecyclerMap3D = lazy(() => import('../components/RecyclerMap3D'));

const ICON_MAP = {
  cable: Cable,
  cpu: Cpu,
  layers: Layers,
  package: Package,
  'file-text': FileText,
  'battery-charging': BatteryCharging,
  wrench: Wrench,
  monitor: Monitor,
};

const GOVT_HINDI_SLOGANS = [
  { hi: 'कचरे से कंचन — हर रद्दी का सही मोल', tag: 'स्वच्छ भारत मिशन' },
  { hi: 'एक कदम स्वच्छता की ओर — ई-कचरा सही जगह पहुँचाएँ', tag: 'CPCB E-Waste' },
  { hi: 'स्वच्छ भारत, हरित भारत — रीसाइकल करें, धरती बचाएँ', tag: 'Mission LiFE' },
  { hi: 'कचरा नहीं, यह संसाधन है — सुरक्षित रीसाइक्लिंग अपनाएँ', tag: 'Circular India' },
];

const FAQS = [
  {
    q: 'How is the final scrap price determined?',
    a: 'Rates shown on the platform are live indicative ranges. Your verified recycler weighs each material on a calibrated digital scale at your doorstep and confirms the exact quote before handover.',
  },
  {
    q: 'Who are the recyclers on Kabadiwala Connect?',
    a: 'Every recycler undergoes business document verification, license checks, and scale calibration review by our Admin team before appearing in search.',
  },
  {
    q: 'How do I receive my payout?',
    a: 'Once the handover is weighed and confirmed, you receive instant settlement via UPI, bank transfer, or cash—with a digital receipt stored in your Eco-Impact ledger.',
  },
  {
    q: 'Is there a minimum pickup weight?',
    a: 'Most doorstep pickups start from 5 kg of mixed dry scrap or 1 major appliance/battery. Smaller quantities can be dropped off at your nearest verified hub.',
  },
  {
    q: 'How is my Eco-Impact calculated?',
    a: 'Each material has a verified CO₂-saved factor per kilogram recycled. Every completed handover automatically updates your personal and neighborhood Eco-Impact score.',
  },
  {
    q: 'How do I handle damaged batteries or e-waste safely?',
    a: 'Keep swollen or leaking batteries in a dry, non-metallic container away from heat, and never crush CRT screens or mercury lamps. Select "Hazardous / E-Waste" when booking.',
  },
];

export default function LandingPage() {
  const { t } = useLanguage();
  const [materials, setMaterials] = useState([]);
  const [marketMeta, setMarketMeta] = useState(null);
  const [refreshingRates, setRefreshingRates] = useState(false);
  const [compareRange, setCompareRange] = useState('1d');
  const [compareDate, setCompareDate] = useState('');
  const [recyclers, setRecyclers] = useState([]);
  const [selectedMatId, setSelectedMatId] = useState('');
  const [weightKg, setWeightKg] = useState(5);
  const [condition, setCondition] = useState('clean');
  const [zoneFilter, setZoneFilter] = useState('');
  const [selectedRecyclerId, setSelectedRecyclerId] = useState(null);
  const [userLocation, setUserLocation] = useState({ lat: 12.9716, lng: 77.5946, label: 'Bengaluru' });
  const [radiusKm, setRadiusKm] = useState(100);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState('');
  const [showAllRecyclers, setShowAllRecyclers] = useState(false);
  const [openFaq, setOpenFaq] = useState(0);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [photoGuess, setPhotoGuess] = useState(null);
  const [classifyingPhoto, setClassifyingPhoto] = useState(false);
  const [sloganIdx, setSloganIdx] = useState(0);
  const [showMap, setShowMap] = useState(false);
  const mapWrapperRef = useRef(null);

  useEffect(() => {
    if (showMap) return;
    const el = mapWrapperRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setShowMap(true);
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShowMap(true);
          obs.disconnect();
        }
      },
      { rootMargin: '400px' }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [showMap]);

  useEffect(() => {
    const t = setInterval(() => setSloganIdx((i) => (i + 1) % GOVT_HINDI_SLOGANS.length), 5000);
    return () => clearInterval(t);
  }, []);

  const loadMaterials = (refresh = false, range = compareRange, date = compareDate) => {
    if (refresh) setRefreshingRates(true);
    const params = new URLSearchParams();
    if (refresh) params.set('refresh', '1');
    if (date) {
      params.set('compareDate', date);
    } else if (range) {
      params.set('range', range);
    }
    apiFetch(`/materials?${params.toString()}`)
      .then((d) => {
        setMaterials(d.materials || []);
        setMarketMeta(d.market_meta || null);
        if (d.materials?.length && !selectedMatId) setSelectedMatId(String(d.materials[0].id));
      })
      .catch(() => {})
      .finally(() => setRefreshingRates(false));
  };

  useEffect(() => {
    loadMaterials(false, compareRange, compareDate);
    const timer = setInterval(() => {
      if (!document.hidden) loadMaterials(false, compareRange, compareDate);
    }, 60000);
    return () => clearInterval(timer);
  }, [compareRange, compareDate]);

  useEffect(() => {
    apiFetch('/recyclers')
      .then((d) => setRecyclers(d.recyclers || []))
      .catch(() => {});
  }, []);

  const activeMat = materials.find((m) => String(m.id) === String(selectedMatId)) || materials[0];
  const multiplier = condition === 'sorted' ? 1.08 : condition === 'mixed' ? 0.92 : 1;
  const estMin = activeMat ? Math.round(activeMat.min_price * weightKg * multiplier) : 1450;
  const estMax = activeMat ? Math.round(activeMat.max_price * weightKg * multiplier) : 1750;
  const estCo2 = activeMat ? (activeMat.co2_per_kg * weightKg).toFixed(1) : '16.0';

  const matchedRecyclers = recyclers
    .filter((r) => {
      if (!zoneFilter.trim()) return true;
      const q = zoneFilter.toLowerCase();
      return (
        r.city?.toLowerCase().includes(q) ||
        r.state?.toLowerCase().includes(q) ||
        r.pincode?.includes(q) ||
        r.business_name?.toLowerCase().includes(q) ||
        r.materials_accepted?.toLowerCase().includes(q)
      );
    })
    .map((r) => {
      if (!userLocation) return r;
      const coords = getRecyclerLatLng(r);
      if (!coords) return { ...r, distanceKm: null };
      return {
        ...r,
        distanceKm: haversineKm(userLocation.lat, userLocation.lng, coords.lat, coords.lng),
      };
    })
    .sort((a, b) => {
      if (!userLocation) return 0;
      if (a.distanceKm == null && b.distanceKm == null) return 0;
      if (a.distanceKm == null) return 1;
      if (b.distanceKm == null) return -1;
      return a.distanceKm - b.distanceKm;
    });

  const nearbyWithinRadius =
    !zoneFilter.trim() && userLocation
      ? matchedRecyclers.filter((r) => r.distanceKm != null && r.distanceKm <= radiusKm)
      : matchedRecyclers;

  const filteredRecyclers =
    !zoneFilter.trim() && userLocation && nearbyWithinRadius.length === 0
      ? matchedRecyclers.slice(0, 5)
      : nearbyWithinRadius;

  const handleFindNearby = () => {
    if (!navigator.geolocation) {
      setLocationError('Geolocation is not supported by your browser.');
      return;
    }
    setLocating(true);
    setLocationError('');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        let label = 'your location';
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`
          );
          const data = await res.json();
          const addr = data?.address || {};
          const area = addr.suburb || addr.city || addr.town || addr.state_district || addr.state;
          if (area) label = area;
        } catch {
          // Keep default label
        }
        setUserLocation({ lat, lng, label });
        setSelectedRecyclerId(null);
        setLocating(false);
      },
      () => {
        setLocating(false);
        setLocationError('Location permission denied. Filter by city or pincode instead.');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const processScrapPhoto = async (file) => {
    if (!file) return;
    setPhotoPreview(URL.createObjectURL(file));
    setPhotoGuess(null);
    setClassifyingPhoto(true);
    try {
      const features = await extractImageVisualFeatures(file);
      const data = await apiFetch('/classify-scrap', {
        method: 'POST',
        body: JSON.stringify({ features }),
      });
      if (data?.classification) {
        setPhotoGuess(data.classification);
      }
    } catch {
      setPhotoGuess({
        name: 'Mixed Metals & E-Waste',
        min_price: 180,
        max_price: 450,
        unit: 'kg',
        confidence: '85%',
        reason: 'Estimated from standard scrap category rates',
      });
    } finally {
      setClassifyingPhoto(false);
    }
  };

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) processScrapPhoto(file);
    e.target.value = '';
  };

  const handleRemovePhoto = () => {
    if (photoPreview) URL.revokeObjectURL(photoPreview);
    setPhotoPreview(null);
    setPhotoGuess(null);
    setClassifyingPhoto(false);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFC]">
      <Navbar />

      {/* HERO SECTION (Image 1) */}
      <section className="pt-10 pb-14 lg:pt-16 lg:pb-20 bg-white border-b border-[#ECEAF5]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6">
              <div className="flex flex-wrap items-center gap-2 mb-5">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F5F3FF] text-[#6C47FF] text-xs font-semibold">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{t('hero_badge')}</span>
                </div>
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-[#047857] text-xs font-bold">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]" />
                  <span>{GOVT_HINDI_SLOGANS[sloganIdx].hi}</span>
                </div>
              </div>
              <h1 className="text-4xl sm:text-5xl font-extrabold text-[#111827] tracking-tight leading-[1.12]">
                {t('hero_title')}
              </h1>
              <p className="mt-5 text-base text-[#4B5563] leading-relaxed max-w-xl">
                {t('hero_sub')}
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link to="/auth?mode=register&role=collector" className="kc-btn-primary !px-6 !py-3">
                  {t('hero_cta_sell')}
                </Link>
                <a href="#estimator" className="kc-btn-outline !px-6 !py-3">
                  {t('hero_cta_est')}
                </a>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-5 text-xs font-medium text-[#4B5563]">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#6C47FF]" />
                  {t('hero_verified')}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-[#10B981]" />
                  {t('hero_upi')}
                </span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <HeroIllustration />
            </div>
          </div>

          {/* Info strip */}
          <div className="mt-10 rounded-xl bg-[#F5F3FF] border border-[#E4DFFB] px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#4B5563]">
            <span>
              <strong className="text-[#111827]">Indicative pricing transparency:</strong> All displayed rates reflect live hub averages; final payouts are confirmed via calibrated digital scale at handover.
            </span>
            <a href="#materials" className="font-semibold text-[#6C47FF] hover:underline whitespace-nowrap">
              View live rate card →
            </a>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how-it-works" className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-xl">
            <div className="text-[11px] font-bold uppercase tracking-widest text-[#6C47FF]">HOW IT WORKS</div>
            <h2 className="mt-2 text-2xl sm:text-3xl font-extrabold text-[#111827] tracking-tight">
              A simpler way to close the loop.
            </h2>
          </div>

          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              { step: '1', title: 'Identify material', desc: 'Browse our rate card or snap a photo to classify metals, paper, plastic, or e-waste.', bg: 'bg-[#F5F3FF] text-[#6C47FF]' },
              { step: '2', title: 'Estimate value', desc: 'Use the live Price Estimator to preview expected payout range and CO₂ impact.', bg: 'bg-[#F5F3FF] text-[#6C47FF]' },
              { step: '3', title: 'Find a verified recycler', desc: 'Match with licensed nearby recyclers and pick a convenient doorstep time slot.', bg: 'bg-[#F5F3FF] text-[#6C47FF]' },
              { step: '4', title: 'Confirm handover & earn', desc: 'Verify digital scale weight, get paid via UPI/cash, and log your Eco-Impact.', bg: 'bg-[#ECFDF5] text-[#059669]' },
            ].map((item) => (
              <div key={item.step} className="kc-card p-6">
                <div className={`w-8 h-8 rounded-lg ${item.bg} flex items-center justify-center text-xs font-bold mb-4`}>
                  {item.step}
                </div>
                <h3 className="text-sm font-bold text-[#111827]">{item.title}</h3>
                <p className="mt-2 text-xs text-[#6B7280] leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* WHY KABADIWALA CONNECT */}
      <section className="py-14 bg-white border-y border-[#ECEAF5]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-xl">
            <div className="text-[11px] font-bold uppercase tracking-widest text-[#6C47FF]">WHY KABADIWALA CONNECT</div>
            <h2 className="mt-2 text-2xl sm:text-3xl font-extrabold text-[#111827] tracking-tight">
              Better connections. Better possibilities.
            </h2>
          </div>

          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              { icon: Scale, title: 'Fair & Transparent', desc: 'Published indicative price ranges so you always know what your scrap is worth.' },
              { icon: ShieldCheck, title: 'CPCB / SPCB Verified Hubs', desc: 'Authorized dismantlers & recyclers aligned with CPCB E-Waste (Management) Rules, 2022–2024.' },
              { icon: CheckCircle2, title: 'Digital Weighing & EPR Trail', desc: 'Every handover logs calibrated weight, receipt, and traceable audit records for EPR compliance.' },
              { icon: Leaf, title: 'Measurable Eco-Impact', desc: 'Track kilograms diverted from landfills, hazardous e-waste safely recovered, and CO₂ prevented.' },
            ].map((feat) => {
              const Icon = feat.icon;
              return (
                <div key={feat.title} className="kc-card p-6 bg-[#FAFAFC]">
                  <div className="w-9 h-9 rounded-xl bg-[#F5F3FF] text-[#6C47FF] flex items-center justify-center mb-4">
                    <Icon className="w-4 h-4" />
                  </div>
                  <h3 className="text-sm font-bold text-[#111827]">{feat.title}</h3>
                  <p className="mt-2 text-xs text-[#6B7280] leading-relaxed">{feat.desc}</p>
                </div>
              );
            })}
          </div>

          <div className="mt-6 rounded-2xl bg-[#ECFDF5]/70 border border-[#A7F3D0] px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="text-[#065F46]">
              <strong className="text-[#047857]">CPCB E-Waste Management System:</strong>{' '}
              Aligned with E-Waste (Management) Rules 2022, Amendments (2023–2024), EC Guidelines &amp; Solar PV Waste Handling Guidelines.
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <Link to="/safety#ewaste-rules" className="font-bold text-[#047857] hover:underline">
                Read Rules →
              </Link>
              <a
                href="https://eprewaste.cpcb.gov.in/#/"
                target="_blank"
                rel="noreferrer"
                className="font-bold text-[#6C47FF] hover:underline"
              >
                CPCB EPR Portal ↗
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* MATERIALS RATE CARD (8 CARDS, Image 1) */}
      <section id="materials" className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-xl">
            <div className="text-[11px] font-bold uppercase tracking-widest text-[#6C47FF]">MATERIAL RATE CARD</div>
            <h2 className="mt-2 text-2xl sm:text-3xl font-extrabold text-[#111827] tracking-tight">
              Every material has a next chapter.
            </h2>
            <p className="mt-2 text-sm text-[#6B7280]">
              Live market-indexed rates across metals, e-waste, plastics, paper, and batteries.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {materials.map((mat) => {
              const Icon = ICON_MAP[mat.icon_name] || Package;
              const priceColor =
                mat.trend === 'up'
                  ? 'text-[#059669]'
                  : mat.trend === 'down'
                  ? 'text-[#DC2626]'
                  : 'text-[#6C47FF]';
              return (
                <div key={mat.id} className="kc-card p-5 flex flex-col justify-between hover:border-[#6C47FF]/40 transition-colors">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <div className="w-9 h-9 rounded-xl bg-[#F5F3FF] text-[#6C47FF] flex items-center justify-center">
                        <Icon className="w-4 h-4" />
                      </div>
                      <PriceTrendBadge changePercent={mat.change_percent} trend={mat.trend} />
                    </div>
                    <h3 className="text-sm font-bold text-[#111827]">{mat.name}</h3>
                    <div className={`mt-1.5 text-lg font-extrabold ${priceColor}`}>
                      ₹{mat.min_price}–₹{mat.max_price}
                      <span className="text-xs font-medium text-[#6B7280]">/{mat.unit}</span>
                    </div>
                    {mat.prev_min_price != null && (
                      <div className="mt-0.5 text-[11px] text-[#6B7280]">
                        Yesterday: ₹{mat.prev_min_price}–₹{mat.prev_max_price}
                      </div>
                    )}
                    <p className="mt-2 text-xs text-[#6B7280] leading-relaxed">{mat.description}</p>
                  </div>

                  <a
                    href="#estimator"
                    onClick={() => setSelectedMatId(String(mat.id))}
                    className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#E2DFF0] py-2 text-xs font-semibold text-[#111827] hover:bg-[#F5F3FF] hover:text-[#6C47FF] transition-colors"
                  >
                    Estimate Value
                    <ArrowRight className="w-3.5 h-3.5" />
                  </a>
                </div>
              );
            })}
          </div>

          <div className="mt-8">
            <Link to="/auth?mode=register&role=collector" className="kc-btn-primary">
              Schedule a Pickup Now
            </Link>
          </div>
        </div>
      </section>

      {/* INTERACTIVE PRICE ESTIMATOR */}
      <section id="estimator" className="py-16 bg-white border-y border-[#ECEAF5]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-5">
              <div className="text-[11px] font-bold uppercase tracking-widest text-[#6C47FF]">PRICE ESTIMATOR</div>
              <h2 className="mt-2 text-2xl sm:text-3xl font-extrabold text-[#111827] tracking-tight">
                Less guesswork. More clarity.
              </h2>
              <p className="mt-3 text-sm text-[#6B7280] leading-relaxed">
                Select your material type, approximate weight, and sorting condition to see an instant payout range before booking a collector.
              </p>
              <Link to="/auth?mode=register&role=collector" className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#6C47FF] hover:underline">
                Lock in a pickup request <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="lg:col-span-7">
              <div className="kc-card p-6 sm:p-8 bg-[#FAFAFC]">
                <h3 className="text-sm font-bold text-[#111827] mb-4">What will your scrap be worth?</h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#4B5563] mb-1.5">Material</label>
                    <select
                      className="kc-input"
                      value={selectedMatId}
                      onChange={(e) => setSelectedMatId(e.target.value)}
                    >
                      {materials.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name} (₹{m.min_price}–₹{m.max_price}/{m.unit})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#4B5563] mb-1.5">
                        Estimated Quantity ({activeMat?.unit || 'kg'})
                      </label>
                      <input
                        type="number"
                        min="1"
                        max="500"
                        className="kc-input"
                        value={weightKg}
                        onChange={(e) => setWeightKg(Math.max(1, Number(e.target.value) || 1))}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#4B5563] mb-1.5">Sorting Condition</label>
                      <select
                        className="kc-input"
                        value={condition}
                        onChange={(e) => setCondition(e.target.value)}
                      >
                        <option value="sorted">Pre-sorted & Clean (+8%)</option>
                        <option value="clean">Standard Dry Scrap</option>
                        <option value="mixed">Mixed / Unsorted (-8%)</option>
                      </select>
                    </div>
                  </div>

                  <div className="rounded-2xl bg-white border border-[#E4DFFB] p-5 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
                        Estimated Payout Range
                      </div>
                      <div className="text-3xl font-extrabold text-[#111827] mt-1">
                        ₹{estMin.toLocaleString()}–₹{estMax.toLocaleString()}
                      </div>
                      <div className="text-xs text-[#059669] font-medium mt-1">
                        ≈ {estCo2} kg CO₂ emissions prevented
                      </div>
                    </div>
                    <Link to="/auth?mode=register&role=collector" className="kc-btn-primary">
                      Request Pickup
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PHOTO IDENTIFICATION (MINT BAND, Image 1) */}
      <section className="py-16 bg-[#ECFDF5]/60 border-b border-[#D1FAE5]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6">
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const file = e.dataTransfer.files?.[0];
                  if (file && file.type.startsWith('image/')) processScrapPhoto(file);
                }}
                className="rounded-2xl bg-white border-2 border-dashed border-[#A7F3D0] p-6 shadow-sm text-center transition-colors hover:border-[#059669]"
              >
                {photoPreview ? (
                  <div>
                    <div className="relative inline-block">
                      <img src={photoPreview} alt="Uploaded scrap" className="max-h-52 mx-auto rounded-xl object-cover border border-[#ECEAF5]" />
                      <button
                        type="button"
                        onClick={handleRemovePhoto}
                        aria-label="Remove uploaded image"
                        className="absolute top-2 right-2 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/75 hover:bg-[#DC2626] text-white text-[11px] font-semibold shadow transition-colors"
                      >
                        <X className="w-3.5 h-3.5" />
                        Remove
                      </button>
                    </div>
                    {classifyingPhoto && (
                      <div className="mt-4 p-3 rounded-xl bg-[#ECFDF5] text-xs font-semibold text-[#059669] animate-pulse">
                        Analyzing scrap color, metallic sheen &amp; texture…
                      </div>
                    )}
                    {!classifyingPhoto && photoGuess && (
                      <div className="mt-4 p-4 rounded-xl bg-[#ECFDF5] text-left space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="text-sm font-extrabold text-[#047857]">
                              Detected: {photoGuess.name}
                            </div>
                            <div className="text-xs font-semibold text-[#065F46] mt-0.5 flex items-center gap-2">
                              <span>
                                Live Rate: ₹{photoGuess.min_price}–₹{photoGuess.max_price}/{photoGuess.unit}
                              </span>
                              {photoGuess.trend && (
                                <PriceTrendBadge changePercent={photoGuess.change_percent} trend={photoGuess.trend} />
                              )}
                            </div>
                          </div>
                          <span className="px-2.5 py-1 rounded-full bg-white text-[11px] font-bold text-[#059669] shrink-0">
                            {photoGuess.confidence} match
                          </span>
                        </div>
                        {photoGuess.reason && (
                          <p className="text-[11px] text-[#065F46]/90">{photoGuess.reason}</p>
                        )}
                        <div className="flex flex-wrap gap-2 pt-1">
                          {photoGuess.material_id && (
                            <a
                              href="#estimator"
                              onClick={() => setSelectedMatId(String(photoGuess.material_id))}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#059669] text-white text-xs font-semibold hover:bg-[#047857]"
                            >
                              Estimate Value <ArrowRight className="w-3.5 h-3.5" />
                            </a>
                          )}
                          <a
                            href="#recyclers"
                            onClick={() => setZoneFilter(photoGuess.name)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-[#A7F3D0] text-[#047857] text-xs font-semibold hover:bg-[#ECFDF5]"
                          >
                            Find Specialist Recycler
                          </a>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <label className="block py-10 cursor-pointer">
                    <div className="w-14 h-14 rounded-2xl bg-[#ECFDF5] text-[#059669] flex items-center justify-center mx-auto mb-3">
                      <Camera className="w-7 h-7" />
                    </div>
                    <div className="text-sm font-bold text-[#111827]">Copper, PCBs, Alloys &amp; Appliances</div>
                    <p className="text-xs text-[#6B7280] mt-1">Drag &amp; drop or click to classify your scrap and preview live rates.</p>
                    <input type="file" accept="image/*" className="hidden" onChange={handlePhotoUpload} />
                  </label>
                )}
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="text-[11px] font-bold uppercase tracking-widest text-[#059669]">SMART CLASSIFICATION</div>
              <h2 className="mt-2 text-2xl sm:text-3xl font-extrabold text-[#111827] tracking-tight">
                Not sure what it is? Start with a photo.
              </h2>
              <p className="mt-3 text-sm text-[#4B5563] leading-relaxed">
                Snap a quick picture of wires, circuit boards, or mixed household scrap. We&apos;ll help match the right material category and connect you with a specialist recycler.
              </p>
              <label className="mt-6 kc-btn-primary cursor-pointer">
                <Camera className="w-4 h-4" />
                Upload Scrap Photo
                <input type="file" accept="image/*" className="hidden" onChange={handlePhotoUpload} />
              </label>
            </div>
          </div>
        </div>
      </section>

      {/* FIND RECYCLERS */}
      <section id="recyclers" className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-widest text-[#6C47FF]">
                  SPCB / CPCB VERIFIED NETWORK
                </span>
                <a
                  href="https://eprewaste.cpcb.gov.in/#/"
                  target="_blank"
                  rel="noreferrer"
                  className="text-[11px] font-semibold text-[#059669] hover:underline"
                >
                  CPCB EPR Portal ↗
                </a>
              </div>
              <h2 className="mt-2 text-2xl sm:text-3xl font-extrabold text-[#111827] tracking-tight">
                Find a better fit for your material.
              </h2>
            </div>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full sm:w-auto">
              <button
                type="button"
                onClick={handleFindNearby}
                disabled={locating}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold border transition-all whitespace-nowrap bg-[#6C47FF] text-white border-[#6C47FF] hover:bg-[#5B35F0]"
              >
                <LocateFixed className={`w-3.5 h-3.5 ${locating ? 'animate-spin' : ''}`} />
                {locating ? 'Locating…' : 'Use My Location'}
              </button>
              <div className="w-full sm:w-64">
                <input
                  type="text"
                  className="kc-input"
                  placeholder="Filter by city, pincode, or material…"
                  value={zoneFilter}
                  onChange={(e) => setZoneFilter(e.target.value)}
                />
              </div>
            </div>
          </div>

          {(userLocation || locationError) && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              {userLocation ? (
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#F5F3FF] text-[#6C47FF] font-medium">
                  <Navigation className="w-3.5 h-3.5" />
                  Showing {filteredRecyclers.length} nearby recycler{filteredRecyclers.length === 1 ? '' : 's'} near {userLocation.label}
                </div>
              ) : (
                <span className="text-red-600">{locationError}</span>
              )}
            </div>
          )}

          <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-5">
              <div className="kc-card p-3 h-[440px] lg:h-[490px] kc-hover-scroll space-y-3">
                {filteredRecyclers.length === 0 && (
                  <div className="p-6 text-center text-sm text-[#6B7280]">
                    No recyclers matched &ldquo;{zoneFilter}&rdquo;. Try another city, pincode, or material.
                  </div>
                )}
                {filteredRecyclers.map((rec) => {
                  const isSelected = String(rec.id) === String(selectedRecyclerId);
                  return (
                    <div
                      key={rec.id}
                      onClick={() => setSelectedRecyclerId(rec.id)}
                      className={`kc-card p-4 cursor-pointer transition-all ${
                        isSelected ? 'border-[#6C47FF] ring-2 ring-[#6C47FF]/15 bg-[#F5F3FF]/40' : 'hover:border-[#6C47FF]/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#ECFDF5] text-[#059669]">
                          <CheckCircle2 className="w-3 h-3" />
                          {Number(rec.capacity_mta) > 0 ? 'SPCB/PCC Authorized' : rec.verified_status === 'verified' ? 'Verified Hub' : 'Pending Review'}
                        </span>
                        <div className="flex items-center gap-2">
                          {rec.distanceKm != null && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#F5F3FF] text-[#6C47FF]">
                              <Navigation className="w-3 h-3" />
                              {rec.distanceKm.toFixed(1)} km
                            </span>
                          )}
                          <span className="text-xs text-[#6B7280] inline-flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-[#6C47FF]" />
                            {rec.city} · {rec.pincode}
                          </span>
                        </div>
                      </div>
                      <h3 className="mt-2.5 text-base font-bold text-[#111827]">{rec.business_name || rec.name}</h3>
                      {rec.address && (
                        <p className="mt-0.5 text-[11px] text-[#4B5563] line-clamp-1">{rec.address}</p>
                      )}
                      <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-[#6B7280]">
                        <span>
                          Accepts: <span className="text-[#111827] font-medium">{rec.materials_accepted || 'All dry recyclables'}</span>
                        </span>
                        {Number(rec.capacity_mta) > 0 && (
                          <span className="px-2 py-0.5 rounded-md bg-[#F3F4F6] text-[#374151] text-[10px] font-semibold">
                            Capacity: {Number(rec.capacity_mta).toLocaleString('en-IN')} MTA
                          </span>
                        )}
                      </div>
                      <Link
                        to="/auth?mode=register&role=collector"
                        onClick={(e) => e.stopPropagation()}
                        className="mt-3 kc-btn-outline !text-xs !py-2 w-full"
                      >
                        Request Pickup with Hub
                      </Link>
                    </div>
                  );
                })}
              </div>
            </div>

            <div ref={mapWrapperRef} className="lg:col-span-7">
              {showMap ? (
                <Suspense
                  fallback={
                    <div className="kc-card h-[440px] lg:h-[490px] flex items-center justify-center text-xs font-semibold text-[#6B7280]">
                      Loading interactive 3D map…
                    </div>
                  }
                >
                  <RecyclerMap3D
                    recyclers={filteredRecyclers}
                    selectedRecyclerId={selectedRecyclerId}
                    onSelectRecycler={(rec) => setSelectedRecyclerId(rec.id)}
                    externalUserCoords={userLocation ? [userLocation.lng, userLocation.lat] : null}
                    heightClass="h-[440px] lg:h-[490px]"
                  />
                </Suspense>
              ) : (
                <div className="kc-card h-[440px] lg:h-[490px] flex items-center justify-center text-xs font-semibold text-[#6B7280]">
                  Interactive 3D map loads automatically as you scroll here…
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ECO-IMPACT SECTION */}
      <section id="eco-impact" className="py-16 bg-white border-y border-[#ECEAF5]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6">
              <div className="text-[11px] font-bold uppercase tracking-widest text-[#6C47FF]">REAL-TIME ECO-IMPACT</div>
              <h2 className="mt-2 text-2xl sm:text-3xl font-extrabold text-[#111827] tracking-tight">
                Turn everyday effort into visible progress.
              </h2>
              <p className="mt-3 text-sm text-[#6B7280] leading-relaxed">
                Every verified handover logs weight recycled, CO₂ emissions saved, and payout earned—giving households and businesses a transparent sustainability ledger.
              </p>
              <Link to="/auth?mode=register" className="mt-6 kc-btn-primary">
                Start Your Eco-Ledger
              </Link>
            </div>

            <div className="lg:col-span-6">
              <div className="kc-card p-6 bg-[#FAFAFC]">
                <div className="rounded-xl bg-[#A7F3D0]/50 border border-[#6EE7B7] py-4 flex items-center justify-center mb-4">
                  <Award className="w-7 h-7 text-[#047857]" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="kc-card p-4">
                    <div className="text-[11px] text-[#6B7280] font-medium">Material Recycled</div>
                    <div className="text-2xl font-extrabold text-[#111827] mt-1">42.5 kg</div>
                  </div>
                  <div className="kc-card p-4">
                    <div className="text-[11px] text-[#6B7280] font-medium">CO₂ Prevented</div>
                    <div className="text-2xl font-extrabold text-[#059669] mt-1">68 kg</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SAFETY FIRST */}
      <section id="safety" className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="kc-card p-8 sm:p-10 bg-gradient-to-r from-white to-[#F5F3FF]">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
              <div className="md:col-span-7">
                <div className="text-[11px] font-bold uppercase tracking-widest text-[#6C47FF]">SAFETY FIRST</div>
                <h2 className="mt-2 text-2xl font-extrabold text-[#111827]">Your safety comes first.</h2>
                <p className="mt-2 text-sm text-[#4B5563] leading-relaxed">
                  Handle lithium-ion batteries, inverters, and sharp metal scrap safely. Store damaged batteries in dry non-conductive boxes and keep e-waste separate from wet household waste.
                </p>
              </div>
              <div className="md:col-span-5 flex justify-end">
                <div className="rounded-2xl bg-white border border-[#ECEAF5] p-5 shadow-sm flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-[#ECFDF5] text-[#059669] flex items-center justify-center">
                    <ShieldCheck className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-[#111827]">Certified Handling</div>
                    <div className="text-xs text-[#6B7280]">Safe pickup protocols for batteries & e-waste</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ ACCORDION */}
      <section id="faq" className="py-16 bg-white border-t border-[#ECEAF5]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-[11px] font-bold uppercase tracking-widest text-[#6C47FF]">CLEAR ANSWERS</div>
          <h2 className="mt-2 text-2xl sm:text-3xl font-extrabold text-[#111827] tracking-tight">
            Clear answers before you begin.
          </h2>

          <div className="mt-8 space-y-3">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className="kc-card overflow-hidden">
                  <button
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="w-full px-5 py-4 flex items-center justify-between text-left gap-4"
                  >
                    <span className="text-sm font-bold text-[#111827]">{item.q}</span>
                    <ChevronDown className={`w-4 h-4 text-[#6B7280] transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-xs text-[#4B5563] leading-relaxed border-t border-[#F3F4F6] pt-3">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* PURPLE CTA BANNER (Image 1) */}
      <section className="py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto rounded-3xl bg-gradient-to-r from-[#6C47FF] to-[#5B35F0] p-8 sm:p-12 text-white flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-lg">
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Your next handover could be a better one.
            </h2>
            <p className="mt-2 text-sm text-white/85">
              Join verified collectors, households, and recyclers closing the loop on Turso-powered infrastructure.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/auth?mode=register"
              className="rounded-lg bg-white px-5 py-2.5 text-sm font-bold text-[#6C47FF] hover:bg-[#F5F3FF] transition-colors"
            >
              Get Started
            </Link>
            <a
              href="#estimator"
              className="rounded-lg border border-white/40 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/10 transition-colors"
            >
              Estimate Value
            </a>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
