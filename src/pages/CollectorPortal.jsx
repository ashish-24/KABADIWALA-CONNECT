import React, { Suspense, lazy, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Award,
  Bell,
  Building2,
  Calculator,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  FileText,
  IndianRupee,
  LayoutDashboard,
  LocateFixed,
  MapPin,
  Navigation,
  Receipt,
  ScanLine,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Truck,
  X,
} from 'lucide-react';
import PortalLayout from '../components/PortalLayout';
import PriceTrendBadge from '../components/PriceTrendBadge';

const RecyclerMap3D = lazy(() => import('../components/RecyclerMap3D'));
import HandoverReceipt from '../components/HandoverReceipt';
import { WasteMarketplaceContent } from './WasteMarketplacePage';
import { useAuth } from '../context/AuthContext';
import { T } from '../context/LanguageContext';
import { apiFetch } from '../lib/api';
import { getRecyclerLatLng, haversineKm } from '../lib/geo';
import { extractImageVisualFeatures } from '../lib/scrapClassifier';
import ServiceAreaInput from '../components/ServiceAreaInput';

const NAV = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'marketplace', label: 'Waste Market', icon: ShoppingBag },
  { id: 'scan', label: 'Scan Material', icon: ScanLine },
  { id: 'estimator', label: 'Price Estimator', icon: Calculator },
  { id: 'recyclers', label: 'Find Recyclers', icon: MapPin },
  { id: 'pickups', label: 'My Pickups', icon: Truck },
  { id: 'transactions', label: 'Transactions', icon: Receipt },
  { id: 'earnings', label: 'My Earnings', icon: IndianRupee },
  { id: 'rewards', label: 'Eco Rewards', icon: Award },
  { id: 'safety', label: 'Safety Guide', icon: ShieldCheck },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export default function CollectorPortal() {
  const { user, updateProfile, logout, deleteAccount } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deletingAcc, setDeletingAcc] = useState(false);
  const initialTab = NAV.some((n) => n.id === searchParams.get('tab')) ? searchParams.get('tab') : 'overview';
  const [tab, setTabState] = useState(initialTab);
  const setTab = (nextTab) => {
    const resolved = NAV.some((n) => n.id === nextTab) ? nextTab : 'overview';
    setTabState(resolved);
    const next = new URLSearchParams(searchParams);
    if (resolved === 'overview') next.delete('tab');
    else next.set('tab', resolved);
    setSearchParams(next, { replace: true });
  };
  const [materials, setMaterials] = useState([]);
  const [pickups, setPickups] = useState([]);
  const [recyclers, setRecyclers] = useState([]);
  const [recQuery, setRecQuery] = useState('');
  const [recUserLoc, setRecUserLoc] = useState(() =>
    user?.lat != null && user?.lng != null
      ? { lat: Number(user.lat), lng: Number(user.lng), label: user.city || 'Your Area' }
      : { lat: 12.9716, lng: 77.5946, label: 'Bengaluru' }
  );
  const [locatingRec, setLocatingRec] = useState(false);
  const [toast, setToast] = useState('');

  // Overview notifications (derived from user's own real pickups)
  const [notifFilter, setNotifFilter] = useState('All');
  const [readNotifIds, setReadNotifIds] = useState(() => {
    try {
      const raw = localStorage.getItem(`kc_portal_read_${user?.id || 'guest'}`);
      return raw ? new Set(JSON.parse(raw)) : new Set();
    } catch {
      return new Set();
    }
  });

  // Scan Material
  const [scanPhoto, setScanPhoto] = useState(null);
  const [scanFile, setScanFile] = useState(null);
  const [scanResult, setScanResult] = useState(null);
  const [scanState, setScanState] = useState('idle'); // 'idle' | 'preview' | 'analyzing' | 'result'
  const [showScanSpecimens, setShowScanSpecimens] = useState(false);

  // My Pickups sub-views: 'wizard' | 'detail' | 'success' | 'states'
  const [pickupView, setPickupView] = useState('detail');
  const [selectedPickupId, setSelectedPickupId] = useState(null);
  const [wizStep, setWizStep] = useState(1);
  const [matId, setMatId] = useState('');
  const [weight, setWeight] = useState(5);
  const [grade, setGrade] = useState('Mixed PCB · needs assessment');
  const [handoverMethod, setHandoverMethod] = useState('Pickup');
  const [locationText, setLocationText] = useState(user?.city || '');
  const [recyclerId, setRecyclerId] = useState('');
  const [schedDate, setSchedDate] = useState(new Date().toISOString().slice(0, 10));
  const [schedSlot, setSchedSlot] = useState('10:00–12:00 IST');
  const [notes, setNotes] = useState('');
  const [confirmedCheck, setConfirmedCheck] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Transactions sub-views: 'list' | 'detail' | 'receipt' | 'states'
  const [txView, setTxView] = useState('list');
  const [activeTx, setActiveTx] = useState(null);
  const [txSearch, setTxSearch] = useState('');
  const [txStatusFilter, setTxStatusFilter] = useState('All');

  // Settings sub-view: 'profile' | 'sync'
  const [settingsView, setSettingsView] = useState('profile');
  const [fullName, setFullName] = useState(user?.name || '');
  const [serviceArea, setServiceArea] = useState(user?.city || '');
  const [prefLang, setPrefLang] = useState('English');
  const [nQuote, setNQuote] = useState(true);
  const [nPrice, setNPrice] = useState(true);
  const [nTips, setNTips] = useState(false);

  const loadData = () => {
    apiFetch('/materials').then((d) => {
      const list = d.materials || [];
      setMaterials(list);
      const pcb = list.find((m) => m.name.toLowerCase().includes('circuit')) || list[0];
      if (pcb && !matId) setMatId(String(pcb.id));
    });
    apiFetch('/pickups').then((d) => setPickups(d.pickups || []));
    apiFetch('/recyclers').then((d) => {
      const list = d.recyclers || [];
      setRecyclers(list);
      if (list.length && !recyclerId) setRecyclerId(String(list[0].id));
    });
  };

  useEffect(() => {
    loadData();
  }, []);

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const selectedMat = materials.find((m) => String(m.id) === String(matId)) || materials[0];
  const selectedRec = recyclers.find((r) => String(r.id) === String(recyclerId)) || recyclers[0];
  const estMin = selectedMat ? Math.round(selectedMat.min_price * weight) : 500;
  const estMax = selectedMat ? Math.round(selectedMat.max_price * weight) : 750;

  const handleSubmitPickup = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiFetch('/pickups', {
        method: 'POST',
        body: JSON.stringify({
          material_id: Number(matId),
          recycler_id: recyclerId ? Number(recyclerId) : null,
          estimated_weight_kg: Number(weight),
          pickup_address: locationText,
          pincode: '560038',
          scheduled_date: schedDate,
          scheduled_slot: schedSlot,
          payout_method: 'UPI',
          notes,
        }),
      });
      loadData();
      setPickupView('success');
      notify('Pickup request submitted to Turso!');
    } catch (err) {
      notify(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleAnalyzeScrap = async () => {
    if (!scanFile) {
      notify('Please choose a scrap photo first.');
      return;
    }
    setScanState('analyzing');
    setScanResult(null);
    try {
      const features = await extractImageVisualFeatures(scanFile);
      const data = await apiFetch('/classify-scrap', {
        method: 'POST',
        body: JSON.stringify({ features }),
      });
      setScanResult(data?.classification || null);
      setScanState('result');
    } catch (err) {
      notify(err.message || 'Could not classify image.');
      setScanState('preview');
    }
  };

  const handleRemoveScanPhoto = () => {
    if (scanPhoto) URL.revokeObjectURL(scanPhoto);
    setScanPhoto(null);
    setScanFile(null);
    setScanResult(null);
    setScanState('idle');
  };

  const saveSettings = async (e) => {
    e.preventDefault();
    await updateProfile({ name: fullName, city: serviceArea });
    notify('Profile & preferences saved to Turso!');
  };

  const realTransactions = pickups
    .filter((p) => p.status === 'completed' || Number(p.quoted_amount) > 0)
    .map((p) => {
      const w = Number(p.actual_weight_kg || p.estimated_weight_kg || 0);
      const total = Number(p.final_payout || p.quoted_amount || p.estimated_min || 0);
      const rate = w > 0 ? Math.round(total / w) : total;
      return {
        id: p.code,
        date: p.scheduled_date || 'Recent',
        time: p.scheduled_slot || '10:00–12:00 IST',
        material: p.material_name,
        grade: 'Standard',
        weight: w,
        rate,
        total,
        status: p.status === 'completed' ? 'Completed' : p.status.charAt(0).toUpperCase() + p.status.slice(1),
        recycler: p.recycler_name || 'Assigned Hub',
      };
    });

  const notifs = pickups.flatMap((p) => {
    const items = [
      {
        id: `pk-${p.id}-${p.status}`,
        type: 'Pickups',
        title: `Pickup ${p.status}`,
        body: `${p.code} · ${p.material_name} (${p.estimated_weight_kg} kg)${p.recycler_name ? ` · ${p.recycler_name}` : ''}`,
        time: `${p.scheduled_date || 'Recent'} · ${p.scheduled_slot || ''}`,
        unread: !readNotifIds.has(`pk-${p.id}-${p.status}`),
        action: 'View pickup',
        go: 'pickups',
      },
    ];
    if (p.status === 'completed') {
      const w = Number(p.actual_weight_kg || p.estimated_weight_kg || 0);
      const pts = Math.round(w * 10);
      items.push({
        id: `tx-${p.id}`,
        type: 'Transactions',
        title: 'Handover completed & receipt ready',
        body: `${p.code} · ${p.material_name} · ${w} kg · ₹${Number(p.final_payout || p.quoted_amount || 0).toLocaleString()} (+${pts} Eco-Points)`,
        time: p.updated_at || p.scheduled_date || 'Recent',
        unread: !readNotifIds.has(`tx-${p.id}`),
        action: 'View receipt',
        go: 'transactions',
      });
    }
    return items;
  });

  const filteredNotifs = notifs.filter((n) => {
    if (notifFilter === 'All') return true;
    if (notifFilter === 'Unread') return n.unread;
    return n.type === notifFilter;
  });

  const filteredTx = realTransactions.filter((t) => {
    const matchQ =
      !txSearch.trim() ||
      t.id.toLowerCase().includes(txSearch.toLowerCase()) ||
      t.material.toLowerCase().includes(txSearch.toLowerCase());
    const matchS = txStatusFilter === 'All' || t.status === txStatusFilter;
    return matchQ && matchS;
  });

  return (
    <PortalLayout
      navItems={NAV}
      activeTab={tab}
      onTabChange={setTab}
      roleBadge="COLLECTOR WORKSPACE"
    >
      {toast && (
        <div className="mb-5 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] px-4 py-3 text-xs font-semibold text-[#047857]">
          {toast}
        </div>
      )}

      {/* 1. OVERVIEW / NOTIFICATION CENTER (Image 2) */}
      {tab === 'overview' && (
        <div className="space-y-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111827] tracking-tight">
              <T>Your updates, in one place.</T>
            </h1>
            <p className="text-xs text-[#6B7280] mt-1"><T>Notification center · live workspace activity</T></p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {['All', 'Unread', 'Pickups', 'Transactions'].map((f) => (
              <button
                key={f}
                onClick={() => setNotifFilter(f)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  notifFilter === f
                    ? 'bg-[#F5F3FF] text-[#6C47FF] border border-[#DDD6FE]'
                    : 'bg-white border border-[#ECEAF5] text-[#4B5563]'
                }`}
              >
                {f === 'Unread' ? `Unread · ${notifs.filter((x) => x.unread).length}` : f}
              </button>
            ))}
            <button
              onClick={() => {
                setTab('pickups');
                setPickupView('wizard');
                setWizStep(1);
              }}
              className="ml-auto kc-btn-primary !py-2 !px-4 !text-xs"
            >
              + New Pickup Request
            </button>
          </div>

          <div className="space-y-3">
            {filteredNotifs.length === 0 && (
              <div className="kc-card p-8 text-center space-y-2">
                <div className="text-sm font-bold text-[#111827]">No updates yet</div>
                <p className="text-xs text-[#6B7280]">
                  Your pickup requests, quotes, and completed handover receipts will appear here.
                </p>
              </div>
            )}
            {filteredNotifs.map((n) => (
              <div key={n.id} className="kc-card p-5 flex items-start justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <div className="w-8 h-8 rounded-lg bg-[#F5F3FF] text-[#6C47FF] flex items-center justify-center shrink-0 mt-0.5">
                    <Bell className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-[#111827]">{n.title}</div>
                    <div className="text-xs text-[#4B5563] mt-0.5">{n.body}</div>
                    <div className="text-[11px] text-[#9CA3AF] mt-1.5">{n.time}</div>
                    <button
                      onClick={() => setTab(n.go)}
                      className="mt-3 kc-btn-outline !text-xs !py-1.5 !px-3"
                    >
                      {n.action}
                    </button>
                  </div>
                </div>
                {n.unread && <span className="text-[11px] font-semibold text-[#6C47FF] shrink-0">• Unread</span>}
              </div>
            ))}
          </div>

          {notifs.some((x) => x.unread) && (
            <button
              onClick={() => {
                const next = new Set(readNotifIds);
                notifs.forEach((x) => next.add(x.id));
                setReadNotifIds(next);
                try {
                  localStorage.setItem(`kc_portal_read_${user?.id || 'guest'}`, JSON.stringify(Array.from(next)));
                } catch {
                  // ignore
                }
              }}
              className="text-xs font-semibold text-[#6C47FF] hover:underline"
            >
              Mark all as read
            </button>
          )}
        </div>
      )}

      {/* 2. WASTE MARKETPLACE */}
      {tab === 'marketplace' && <WasteMarketplaceContent />}

      {/* 2. SCAN MATERIAL (Image 15) */}
      {tab === 'scan' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-widest text-[#6C47FF]">SMART MATERIAL SCANNER</div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111827] mt-1">
                Identify your scrap &amp; preview live rates.
              </h1>
            </div>
            <button
              onClick={() => setShowScanSpecimens(!showScanSpecimens)}
              className="kc-btn-outline !text-xs"
            >
              {showScanSpecimens ? 'Hide State Specimens' : 'View All 9 Scanner States'}
            </button>
          </div>

          {/* Interactive Scanner Card */}
          <div className="kc-card p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-6">
              {scanPhoto ? (
                <div className="relative inline-block w-full">
                  <img src={scanPhoto} alt="Scrap preview" className="w-full max-h-64 object-cover rounded-2xl border border-[#ECEAF5]" />
                  <button
                    type="button"
                    onClick={handleRemoveScanPhoto}
                    aria-label="Remove uploaded image"
                    className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/75 hover:bg-[#DC2626] text-white text-[11px] font-semibold shadow transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                    Remove
                  </button>
                </div>
              ) : (
                <label className="h-56 rounded-2xl bg-[#F6F4FF] border border-dashed border-[#C4B5FD] flex flex-col items-center justify-center text-center p-6 cursor-pointer hover:border-[#6C47FF]">
                  <Camera className="w-8 h-8 text-[#6C47FF] mb-2" />
                  <div className="text-sm font-bold text-[#111827]">Upload scrap photo for classification</div>
                  <p className="text-xs text-[#6B7280] mt-1">JPG, PNG, WEBP up to 10 MB</p>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) {
                        setScanFile(f);
                        setScanPhoto(URL.createObjectURL(f));
                        setScanResult(null);
                        setScanState('preview');
                      }
                      e.target.value = '';
                    }}
                  />
                </label>
              )}
            </div>
            <div className="lg:col-span-6 space-y-4">
              {scanState === 'analyzing' ? (
                <div className="p-6 rounded-2xl bg-[#F5F3FF] space-y-2">
                  <div className="text-sm font-bold text-[#111827]">Analyzing scrap color &amp; texture…</div>
                  <p className="text-xs text-[#6B7280]">Matching against live material categories and market rates.</p>
                </div>
              ) : scanState === 'result' && scanResult ? (
                <div className="p-6 rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#059669]">• {scanResult.confidence} match</span>
                    {scanResult.trend && (
                      <PriceTrendBadge changePercent={scanResult.change_percent} trend={scanResult.trend} />
                    )}
                  </div>
                  <div className="text-xl font-extrabold text-[#111827]">{scanResult.name}</div>
                  <div className="text-xs font-bold text-[#047857]">
                    Live Rate: ₹{scanResult.min_price}–₹{scanResult.max_price}/{scanResult.unit}
                  </div>
                  {scanResult.reason && (
                    <p className="text-xs text-[#4B5563]">{scanResult.reason}</p>
                  )}
                  <button
                    onClick={() => {
                      if (scanResult.material_id) setMatId(String(scanResult.material_id));
                      setTab('pickups');
                      setPickupView('wizard');
                      setWizStep(1);
                    }}
                    className="kc-btn-primary !text-xs mt-2"
                  >
                    Use in Pickup Request
                  </button>
                </div>
              ) : (
                <p className="text-xs text-[#6B7280] leading-relaxed">
                  Upload a photo of copper coils, circuit boards, or mixed scrap, then click Analyze Scrap to detect the material and live rate.
                </p>
              )}

              <div className="flex flex-wrap gap-2.5">
                <label className="kc-btn-outline !text-xs cursor-pointer">
                  <Camera className="w-3.5 h-3.5" />
                  {scanPhoto ? 'Replace Photo' : 'Choose Image'}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) {
                        setScanFile(f);
                        setScanPhoto(URL.createObjectURL(f));
                        setScanResult(null);
                        setScanState('preview');
                      }
                      e.target.value = '';
                    }}
                  />
                </label>
                <button
                  type="button"
                  onClick={handleAnalyzeScrap}
                  disabled={!scanFile || scanState === 'analyzing'}
                  className="kc-btn-primary !text-xs"
                >
                  {scanState === 'analyzing' ? 'Analyzing…' : 'Analyze Scrap'}
                </button>
              </div>
            </div>
          </div>

          {/* 9-Card Scanner State Specimens (Image 15) */}
          {showScanSpecimens && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {[
                { title: 'Preview ready', body: 'Sample image added. Replace, Retake, or Analyze · Demo.', btn: 'Analyze · Demo', primary: true },
                { title: 'Analyzing', body: 'Looking for a category… Do not show an invented accuracy percentage.', btn: 'Cancel analysis' },
                { title: 'Sample result ready', body: 'Circuit Boards · Review alternatives before estimating.', btn: 'Review result', primary: true },
                { title: 'Low confidence · review needed', body: 'More than one category could fit. Choose manually or add a clearer image.', btn: 'Choose category' },
                { title: 'Unknown material', body: 'No suitable category could be suggested. Use "Mixed scrap".', btn: 'Choose manually' },
                { title: 'Unsupported file', body: 'This format cannot be previewed. Choose JPG, PNG or WEBP instead.', btn: 'Choose another file' },
                { title: 'File too large', body: 'The image is over 10 MB. Choose a smaller image.', btn: 'Replace image' },
                { title: 'Network failure', body: 'The image was not analyzed. Your selected image remains in preview.', btn: 'Retry when online' },
                { title: 'Model unavailable', body: 'No model is connected in this demo. Offer manual selection.', btn: 'Select material manually' },
              ].map((s) => (
                <div key={s.title} className="kc-card p-5 flex flex-col justify-between">
                  <div>
                    <div className="text-sm font-bold text-[#111827]">{s.title}</div>
                    <p className="text-xs text-[#6B7280] mt-1.5 leading-relaxed">{s.body}</p>
                  </div>
                  <button className={`mt-4 !text-xs !py-2 ${s.primary ? 'kc-btn-primary' : 'kc-btn-outline'}`}>
                    {s.btn}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 3. PRICE ESTIMATOR */}
      {tab === 'estimator' && (
        <div className="max-w-2xl kc-card p-6 sm:p-8 space-y-4">
          <h1 className="text-2xl font-extrabold text-[#111827]">Price Estimator</h1>
          <div>
            <label className="block text-xs font-semibold text-[#374151] mb-1">Material</label>
            <select className="kc-input" value={matId} onChange={(e) => setMatId(e.target.value)}>
              {materials.map((m) => (
                <option key={m.id} value={m.id}>{m.name} (₹{m.min_price}–₹{m.max_price}/{m.unit})</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#374151] mb-1">Approximate weight (kg)</label>
            <input type="number" min="1" className="kc-input" value={weight} onChange={(e) => setWeight(Math.max(1, Number(e.target.value) || 1))} />
          </div>
          <div className="rounded-xl bg-[#F5F3FF] p-5 flex items-center justify-between">
            <div>
              <div className="text-xs text-[#6B7280]">Indicative Range</div>
              <div className="text-3xl font-extrabold text-[#111827]">₹{estMin}–₹{estMax}</div>
            </div>
            <button
              onClick={() => {
                setTab('pickups');
                setPickupView('wizard');
                setWizStep(1);
              }}
              className="kc-btn-primary !text-xs"
            >
              Request Pickup
            </button>
          </div>
        </div>
      )}

      {/* 4. FIND RECYCLERS (Nearby Only) */}
      {tab === 'recyclers' && (() => {
        const matched = recyclers
          .filter((r) => {
            if (!recQuery.trim()) return true;
            const q = recQuery.toLowerCase();
            return (
              r.city?.toLowerCase().includes(q) ||
              r.pincode?.includes(q) ||
              r.business_name?.toLowerCase().includes(q) ||
              r.materials_accepted?.toLowerCase().includes(q)
            );
          })
          .map((r) => {
            const c = getRecyclerLatLng(r);
            return {
              ...r,
              distanceKm: c && recUserLoc ? haversineKm(recUserLoc.lat, recUserLoc.lng, c.lat, c.lng) : null,
            };
          })
          .sort((a, b) => {
            if (a.distanceKm == null && b.distanceKm == null) return 0;
            if (a.distanceKm == null) return 1;
            if (b.distanceKm == null) return -1;
            return a.distanceKm - b.distanceKm;
          });

        const within100 = !recQuery.trim()
          ? matched.filter((r) => r.distanceKm != null && r.distanceKm <= 100)
          : matched;
        const nearbyRecyclers = !recQuery.trim() && within100.length === 0 ? matched.slice(0, 5) : within100;

        const detectRecLocation = () => {
          if (!navigator.geolocation) {
            notify('Geolocation is not supported in this browser.');
            return;
          }
          setLocatingRec(true);
          navigator.geolocation.getCurrentPosition(
            async (pos) => {
              const lat = pos.coords.latitude;
              const lng = pos.coords.longitude;
              let label = 'Your Location';
              try {
                const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`);
                const data = await res.json();
                const addr = data?.address || {};
                const area = addr.suburb || addr.city || addr.town || addr.state_district;
                if (area) label = area;
              } catch {
                // keep default
              }
              setRecUserLoc({ lat, lng, label });
              setRecyclerId('');
              setLocatingRec(false);
            },
            () => {
              setLocatingRec(false);
              notify('Location permission denied. Search by city or pincode instead.');
            },
            { enableHighAccuracy: true, timeout: 10000 }
          );
        };

        return (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#F5F3FF] text-[#6C47FF] text-xs font-semibold">
                <Navigation className="w-3.5 h-3.5" />
                Showing {nearbyRecyclers.length} nearby recycler{nearbyRecyclers.length === 1 ? '' : 's'} near {recUserLoc.label}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={detectRecLocation}
                  disabled={locatingRec}
                  className="kc-btn-primary !text-xs !py-2 !px-3.5"
                >
                  <LocateFixed className={`w-3.5 h-3.5 ${locatingRec ? 'animate-spin' : ''}`} />
                  {locatingRec ? 'Locating…' : 'Use My Location'}
                </button>
                <input
                  type="text"
                  className="kc-input !py-2 !text-xs w-56"
                  placeholder="Filter city, pincode, material…"
                  value={recQuery}
                  onChange={(e) => setRecQuery(e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-5">
                <div className="kc-card p-3 h-[480px] kc-hover-scroll space-y-3">
                  {nearbyRecyclers.length === 0 && (
                    <div className="p-6 text-center text-xs text-[#6B7280]">
                      No recyclers matched your filter.
                    </div>
                  )}
                  {nearbyRecyclers.map((r) => (
                    <div
                      key={r.id}
                      onClick={() => setRecyclerId(String(r.id))}
                      className={`kc-card p-4 cursor-pointer transition-all ${
                        String(recyclerId) === String(r.id) ? 'border-[#6C47FF] ring-2 ring-[#6C47FF]/15 bg-[#F5F3FF]/40' : 'hover:border-[#6C47FF]/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#059669]">• {r.verified_status}</span>
                        {r.distanceKm != null && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#F5F3FF] text-[#6C47FF]">
                            <Navigation className="w-3 h-3" />
                            {r.distanceKm.toFixed(1)} km
                          </span>
                        )}
                      </div>
                      <h3 className="text-base font-bold text-[#111827] mt-1">{r.business_name || r.name}</h3>
                      <p className="text-xs text-[#6B7280] mt-1">{r.city} · {r.pincode}</p>
                      <p className="text-xs text-[#374151] mt-2">Accepts: {r.materials_accepted}</p>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setRecyclerId(String(r.id));
                          setTab('pickups');
                          setPickupView('wizard');
                          setWizStep(1);
                        }}
                        className="mt-3 w-full kc-btn-primary !text-xs !py-2"
                      >
                        Request a Handover
                      </button>
                    </div>
                  ))}
                </div>
              </div>
              <div className="lg:col-span-7">
                <Suspense
                  fallback={
                    <div className="kc-card h-[480px] flex items-center justify-center text-xs font-semibold text-[#6B7280]">
                      Loading interactive 3D map…
                    </div>
                  }
                >
                  <RecyclerMap3D
                    recyclers={nearbyRecyclers}
                    selectedRecyclerId={recyclerId}
                    onSelectRecycler={(r) => setRecyclerId(String(r.id))}
                    externalUserCoords={[recUserLoc.lng, recUserLoc.lat]}
                    heightClass="h-[480px]"
                  />
                </Suspense>
              </div>
            </div>
          </div>
        );
      })()}

      {/* 5. MY PICKUPS (Wizard Steps 1–4 + Success + Detail + States, Images 8–14) */}
      {tab === 'pickups' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111827]">
                {pickupView === 'wizard'
                  ? `Pickup Request / Step ${wizStep}`
                  : pickupView === 'success'
                  ? 'Your request is in the loop.'
                  : pickupView === 'states'
                  ? 'Pickup request states'
                  : pickups[0]?.code ? `Pickup ${pickups[0].code}` : 'No pickup selected'}
              </h1>
              <p className="text-xs text-[#6B7280] mt-1">
                {pickups.length} live records in Turso · Interactive workflow
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button onClick={() => setPickupView('detail')} className={pickupView === 'detail' ? 'kc-btn-primary !text-xs !py-1.5' : 'kc-btn-outline !text-xs !py-1.5'}>
                Pickup Detail
              </button>
              <button onClick={() => { setPickupView('wizard'); setWizStep(1); }} className={pickupView === 'wizard' ? 'kc-btn-primary !text-xs !py-1.5' : 'kc-btn-outline !text-xs !py-1.5'}>
                New Request (4-Step)
              </button>
              <button onClick={() => setPickupView('states')} className={pickupView === 'states' ? 'kc-btn-primary !text-xs !py-1.5' : 'kc-btn-outline !text-xs !py-1.5'}>
                Request States
              </button>
            </div>
          </div>

          {/* 4-STEP PICKUP WIZARD (Images 11–14) */}
          {pickupView === 'wizard' && (
            <div className="space-y-6">
              <div className="grid grid-cols-4 gap-2 text-xs font-semibold">
                {['1 · Material', '2 · Handover', '3 · Schedule', '4 · Review'].map((label, idx) => {
                  const s = idx + 1;
                  const active = wizStep === s;
                  const done = wizStep > s;
                  return (
                    <button
                      key={label}
                      type="button"
                      onClick={() => setWizStep(s)}
                      className={`pb-2 text-left border-b-2 transition-colors ${
                        active ? 'border-[#6C47FF] text-[#6C47FF]' : done ? 'border-[#6C47FF] text-[#111827]' : 'border-[#E5E7EB] text-[#9CA3AF]'
                      }`}
                    >
                      {done ? `✓ ${label.slice(4)}` : label}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <form onSubmit={handleSubmitPickup} className="lg:col-span-8 kc-card p-6 space-y-5">
                  {wizStep === 1 && (
                    <>
                      <div>
                        <h2 className="text-base font-bold text-[#111827]">What would you like to recycle?</h2>
                        <p className="text-xs text-[#6B7280] mt-0.5">Use approximate weight now. Confirm the actual weight at handover.</p>
                      </div>
                      <div className="kc-card p-3">
                        <div className="text-[10px] text-[#6B7280]">Material</div>
                        <select className="w-full text-xs font-semibold mt-0.5 focus:outline-none bg-transparent" value={matId} onChange={(e) => setMatId(e.target.value)}>
                          {materials.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                        </select>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="kc-card p-3">
                          <div className="text-[10px] text-[#6B7280]">Approximate weight</div>
                          <input type="number" min="1" className="w-full text-xs font-semibold mt-0.5 focus:outline-none" value={weight} onChange={(e) => setWeight(Math.max(1, Number(e.target.value) || 1))} />
                        </div>
                        <div className="kc-card p-3">
                          <div className="text-[10px] text-[#6B7280]">Unit</div>
                          <div className="text-xs font-semibold mt-0.5">Kilograms ({selectedMat?.unit || 'kg'})</div>
                        </div>
                      </div>
                      <div className="kc-card p-3">
                        <div className="text-[10px] text-[#6B7280]">Grade</div>
                        <input className="w-full text-xs font-semibold mt-0.5 focus:outline-none" value={grade} onChange={(e) => setGrade(e.target.value)} />
                      </div>
                      <div className="flex gap-3">
                        <button type="button" onClick={() => setWizStep(2)} className="kc-btn-primary !text-xs">Continue</button>
                      </div>
                    </>
                  )}

                  {wizStep === 2 && (
                    <>
                      <h2 className="text-base font-bold text-[#111827]">Choose your handover method</h2>
                      <div className="flex gap-2">
                        {['Pickup', 'Dropoff'].map((m) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => setHandoverMethod(m)}
                            className={`px-4 py-2 rounded-lg text-xs font-bold ${
                              handoverMethod === m ? 'bg-[#6C47FF] text-white' : 'bg-white border border-[#E2DFF0] text-[#4B5563]'
                            }`}
                          >
                            {m}
                          </button>
                        ))}
                      </div>
                      <div className="kc-card p-3">
                        <div className="text-[10px] text-[#6B7280]">General location</div>
                        <input className="w-full text-xs font-semibold mt-0.5 focus:outline-none" value={locationText} onChange={(e) => setLocationText(e.target.value)} />
                      </div>
                      <div className="kc-card p-3">
                        <div className="text-[10px] text-[#6B7280]">Selected recycler</div>
                        <select className="w-full text-xs font-semibold mt-0.5 focus:outline-none bg-transparent" value={recyclerId} onChange={(e) => setRecyclerId(e.target.value)}>
                          {recyclers.map((r) => <option key={r.id} value={r.id}>{r.business_name || r.name}</option>)}
                        </select>
                      </div>
                      <div className="rounded-xl bg-[#F5F3FF] p-4 text-[11px] text-[#4B5563]">
                        <strong className="text-[#111827]">Keep private details private:</strong> Only share an exact pickup address after the recycler accepts and you agree the handover.
                      </div>
                      <div className="flex gap-3">
                        <button type="button" onClick={() => setWizStep(1)} className="kc-btn-outline !text-xs">Back</button>
                        <button type="button" onClick={() => setWizStep(3)} className="kc-btn-primary !text-xs">Continue</button>
                      </div>
                    </>
                  )}

                  {wizStep === 3 && (
                    <>
                      <h2 className="text-base font-bold text-[#111827]">When works for you?</h2>
                      <div className="kc-card p-3">
                        <div className="text-[10px] text-[#6B7280]">Preferred date</div>
                        <input type="date" className="w-full text-xs font-semibold mt-0.5 focus:outline-none" value={schedDate} onChange={(e) => setSchedDate(e.target.value)} />
                      </div>
                      <div className="kc-card p-3">
                        <div className="text-[10px] text-[#6B7280]">Preferred time window</div>
                        <select className="w-full text-xs font-semibold mt-0.5 focus:outline-none bg-transparent" value={schedSlot} onChange={(e) => setSchedSlot(e.target.value)}>
                          <option>10:00–12:00 IST</option>
                          <option>14:00–16:00 IST</option>
                          <option>16:00–18:00 IST</option>
                        </select>
                      </div>
                      <div className="kc-card p-3">
                        <div className="text-[10px] text-[#6B7280]">Handover instructions</div>
                        <input className="w-full text-xs font-semibold mt-0.5 focus:outline-none" value={notes} onChange={(e) => setNotes(e.target.value)} />
                      </div>
                      <div className="rounded-xl bg-[#FEF9E7] border border-[#FDE68A] p-3.5 text-[11px] text-[#78350F]">
                        <strong>This is a proposed time:</strong> Your pickup is not scheduled until both parties agree.
                      </div>
                      <div className="flex gap-3">
                        <button type="button" onClick={() => setWizStep(2)} className="kc-btn-outline !text-xs">Back</button>
                        <button type="button" onClick={() => setWizStep(4)} className="kc-btn-primary !text-xs">Continue</button>
                      </div>
                    </>
                  )}

                  {wizStep === 4 && (
                    <>
                      <h2 className="text-base font-bold text-[#111827]">Review before requesting</h2>
                      <div className="space-y-2.5 text-xs">
                        <div><span className="text-[#6B7280]">Collector:</span> <strong>{user?.name}</strong></div>
                        <div><span className="text-[#6B7280]">Material:</span> <strong>{selectedMat?.name} · {grade}</strong></div>
                        <div><span className="text-[#6B7280]">Approximate quantity:</span> <strong>{weight} {selectedMat?.unit || 'kg'}</strong></div>
                        <div><span className="text-[#6B7280]">Handover:</span> <strong>{handoverMethod} · {locationText}</strong></div>
                        <div><span className="text-[#6B7280]">Recycler:</span> <strong>{selectedRec?.business_name || selectedRec?.name}</strong></div>
                        <div><span className="text-[#6B7280]">Proposed time:</span> <strong>{schedDate} · {schedSlot}</strong></div>
                        <div><span className="text-[#6B7280]">Indicative range:</span> <strong className="text-[#6C47FF]">₹{estMin}–₹{estMax}</strong></div>
                      </div>
                      <label className="flex items-center gap-2 text-xs text-[#6B7280]">
                        <input type="checkbox" checked={confirmedCheck} onChange={(e) => setConfirmedCheck(e.target.checked)} className="accent-[#6C47FF]" />
                        <span>I understand the weight, quote and schedule need confirmation.</span>
                      </label>
                      <div className="flex gap-3">
                        <button type="button" onClick={() => setWizStep(3)} className="kc-btn-outline !text-xs">Back</button>
                        <button type="submit" disabled={submitting || !confirmedCheck} className="kc-btn-primary !text-xs">
                          {submitting ? 'Submitting…' : 'Submit request'}
                        </button>
                      </div>
                    </>
                  )}
                </form>

                {/* Right Sticky Summary Card (Images 11–14) */}
                <div className="lg:col-span-4 kc-card p-6 space-y-3">
                  <div className="text-sm font-bold text-[#111827]">Your recycling connection</div>
                  <Building2 className="w-5 h-5 text-[#6C47FF]" />
                  <div className="text-base font-extrabold text-[#111827]">{selectedRec?.business_name || 'Pure Circular Materials'}</div>
                  <div className="text-xs font-semibold text-[#059669]">• Approved demo account</div>
                  <div className="pt-2 border-t border-[#ECEAF5] text-xs">
                    <div className="text-[#6B7280]">Material / approximate weight</div>
                    <div className="font-bold text-[#111827] mt-0.5">{selectedMat?.name} · {weight} kg</div>
                    <div className="text-2xl font-extrabold text-[#111827] mt-2">₹{estMin}–₹{estMax}</div>
                    <p className="text-[11px] text-[#6B7280] mt-1">This is an estimate, not the recycler&apos;s final quote.</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* PICKUP SUCCESS (Image 10) */}
          {pickupView === 'success' && (
            <div className="kc-card p-8 space-y-4">
              <div className="w-10 h-10 rounded-xl bg-[#D1FAE5] text-[#059669] flex items-center justify-center">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div className="text-xs font-bold text-[#059669]">• Requested · Saved to Turso</div>
              <h2 className="text-2xl font-extrabold text-[#111827]">Thanks, {user?.name || 'Asha'}. Your request is ready for review.</h2>
              <p className="text-xs text-[#6B7280]">The request has been placed in the recycler&apos;s incoming list.</p>
              <div className="flex gap-3 pt-2">
                <button onClick={() => setPickupView('detail')} className="kc-btn-primary !text-xs">View request details</button>
                <button onClick={() => setTab('overview')} className="kc-btn-outline !text-xs">Back to dashboard</button>
              </div>
            </div>
          )}

          {/* PICKUP DETAIL (Live Turso Pickups + Timeline) */}
          {pickupView === 'detail' && (() => {
            const activeP = pickups.find((x) => x.id === selectedPickupId) || pickups[0];
            if (!activeP) {
              return (
                <div className="kc-card p-8 text-center space-y-3">
                  <div className="text-sm font-bold text-[#111827]">No pickup requests yet</div>
                  <button onClick={() => { setPickupView('wizard'); setWizStep(1); }} className="kc-btn-primary !text-xs">
                    Create Your First Pickup Request
                  </button>
                </div>
              );
            }
            return (
              <div className="space-y-4">
                {pickups.length > 1 && (
                  <div className="flex flex-wrap gap-2">
                    {pickups.map((p) => (
                      <button
                        key={p.id}
                        onClick={() => setSelectedPickupId(p.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                          activeP.id === p.id
                            ? 'bg-[#F5F3FF] text-[#6C47FF] border border-[#DDD6FE]'
                            : 'bg-white border border-[#ECEAF5] text-[#4B5563]'
                        }`}
                      >
                        {p.code} · {p.material_name}
                      </button>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <div className="lg:col-span-6 kc-card p-6 space-y-3">
                    <div className="text-sm font-bold text-[#111827]">{activeP.code} · {activeP.scheduled_date}</div>
                    <div className="text-xs font-semibold text-[#6C47FF] capitalize">• {activeP.status}</div>
                    <div className="text-2xl font-extrabold text-[#111827]">{activeP.scheduled_slot}</div>
                    <div className="space-y-2 text-xs pt-2">
                      <div><span className="text-[#6B7280]">Recycler:</span> <strong>{activeP.recycler_name || 'Pure Circular Materials'}</strong></div>
                      <div><span className="text-[#6B7280]">Material:</span> <strong>{activeP.material_name} · {activeP.actual_weight_kg || activeP.estimated_weight_kg} kg</strong></div>
                      <div><span className="text-[#6B7280]">Address:</span> <strong>{activeP.pickup_address}</strong></div>
                      <div>
                        <span className="text-[#6B7280]">{activeP.final_payout ? 'Final Payout:' : activeP.quoted_amount ? 'Proposed Quote:' : 'Estimated Range:'}</span>{' '}
                        <strong className="text-[#6C47FF]">
                          {activeP.final_payout ? `₹${activeP.final_payout}` : activeP.quoted_amount ? `₹${activeP.quoted_amount}` : `₹${activeP.estimated_min}–₹${activeP.estimated_max}`}
                        </strong>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2 pt-3">
                      {activeP.status === 'quoted' && (
                        <button
                          onClick={async () => {
                            await apiFetch(`/pickups/${activeP.id}`, {
                              method: 'PATCH',
                              body: JSON.stringify({ status: 'accepted' }),
                            });
                            notify(`Quote accepted for ${activeP.code}!`);
                            loadData();
                          }}
                          className="kc-btn-primary !text-xs !py-1.5"
                        >
                          Accept Quote
                        </button>
                      )}
                      {!['completed', 'cancelled'].includes(activeP.status) && (
                        <button
                          onClick={async () => {
                            await apiFetch(`/pickups/${activeP.id}`, {
                              method: 'PATCH',
                              body: JSON.stringify({ status: 'cancelled' }),
                            });
                            notify(`Pickup ${activeP.code} cancelled.`);
                            loadData();
                          }}
                          className="text-xs font-semibold text-red-600 px-2 py-1.5"
                        >
                          Cancel pickup
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="lg:col-span-6 kc-card p-6 space-y-4">
                    <h2 className="text-sm font-bold text-[#111827]">Request timeline</h2>
                    {[
                      { status: 'requested', title: 'Requested', desc: 'Collector submitted approximate quantity and time.' },
                      { status: 'quoted', title: 'Quoted', desc: 'Recycler proposed a quote; awaiting collector acceptance.' },
                      { status: 'accepted', title: 'Accepted / Scheduled', desc: 'Collector accepted quote and handover slot is confirmed.' },
                      { status: 'completed', title: 'Completed & Paid', desc: 'Measured weight recorded and payout settled.' },
                    ].map((ev) => {
                      const order = ['requested', 'quoted', 'accepted', 'completed'];
                      const reached = order.indexOf(activeP.status) >= order.indexOf(ev.status);
                      return (
                        <div key={ev.title} className={`text-xs border-l-2 pl-3 ${reached ? 'border-[#6C47FF]' : 'border-[#E5E7EB] opacity-50'}`}>
                          <div className="font-bold text-[#111827]">{ev.title}</div>
                          <div className="text-[#6B7280]">{ev.desc}</div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })()}

          {/* PICKUP REQUEST STATES (Image 8) */}
          {pickupView === 'states' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {[
                { title: 'Weight validation', desc: 'Enter a weight greater than 0.', btn: 'Review weight', primary: true },
                { title: 'Submitting request', desc: 'Keep the review summary visible. Prevent duplicate requests.', btn: 'Submitting…' },
                { title: 'Request not confirmed', desc: 'Check existing requests before retrying to avoid duplicates.', btn: 'Check my requests' },
                { title: 'Cancel this pickup?', desc: `${pickups[0]?.code || 'Selected pickup'} · Confirmation required. Does not delete the audit record.`, btn: 'Confirm cancellation', danger: true },
                { title: 'Change your scheduled time?', desc: 'New proposed window: 26 Oct · 14:00–16:00', btn: 'Propose change', primary: true },
                { title: 'Quote expired', desc: 'The acceptance window ended. Ask the recycler for a refreshed quote.', btn: 'Request new quote' },
              ].map((s) => (
                <div key={s.title} className="kc-card p-5 flex flex-col justify-between">
                  <div>
                    <div className="text-sm font-bold text-[#111827]">{s.title}</div>
                    <p className="text-xs text-[#6B7280] mt-1.5">{s.desc}</p>
                  </div>
                  <button className={`mt-4 !text-xs !py-2 ${s.danger ? 'rounded-lg bg-[#EF4444] text-white font-semibold px-3' : s.primary ? 'kc-btn-primary' : 'kc-btn-outline'}`}>
                    {s.btn}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 6. TRANSACTIONS (List + Detail + Printable Receipt + States, Images 4–7) */}
      {tab === 'transactions' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111827]">
              {txView === 'detail'
                ? `Transaction ${activeTx.id}`
                : txView === 'receipt'
                ? 'A valuable exchange.'
                : txView === 'states'
                ? 'Record & payment states'
                : 'A record of every handover.'}
            </h1>
            <div className="flex gap-2">
              <button onClick={() => setTxView('list')} className={txView === 'list' ? 'kc-btn-primary !text-xs !py-1.5' : 'kc-btn-outline !text-xs !py-1.5'}>History</button>
              <button onClick={() => setTxView('detail')} className={txView === 'detail' ? 'kc-btn-primary !text-xs !py-1.5' : 'kc-btn-outline !text-xs !py-1.5'}>Audit Trail</button>
              <button onClick={() => setTxView('receipt')} className={txView === 'receipt' ? 'kc-btn-primary !text-xs !py-1.5' : 'kc-btn-outline !text-xs !py-1.5'}>Printable Receipt</button>
              <button onClick={() => setTxView('states')} className={txView === 'states' ? 'kc-btn-primary !text-xs !py-1.5' : 'kc-btn-outline !text-xs !py-1.5'}>States</button>
            </div>
          </div>

          {txView === 'list' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="kc-card p-3">
                  <div className="text-[10px] text-[#6B7280]">Search records</div>
                  <input className="w-full text-xs mt-0.5 focus:outline-none" value={txSearch} onChange={(e) => setTxSearch(e.target.value)} placeholder="ID, material or recycler" />
                </div>
                <div className="kc-card p-3">
                  <div className="text-[10px] text-[#6B7280]">Date range</div>
                  <div className="text-xs font-semibold mt-0.5">All account activity</div>
                </div>
                <div className="kc-card p-3">
                  <div className="text-[10px] text-[#6B7280]">Status</div>
                  <select className="w-full text-xs font-semibold mt-0.5 focus:outline-none bg-transparent" value={txStatusFilter} onChange={(e) => setTxStatusFilter(e.target.value)}>
                    <option>All</option>
                    <option>Completed</option>
                  </select>
                </div>
              </div>

              <div className="kc-card p-6">
                <h2 className="text-sm font-bold text-[#111827] mb-3">Transaction history</h2>
                <div className="rounded-xl border border-[#ECEAF5] overflow-hidden">
                  <div className="grid grid-cols-12 bg-[#F6F4FF] px-4 py-2.5 text-[11px] font-bold text-[#6B7280]">
                    <div className="col-span-4">Transaction</div>
                    <div className="col-span-8">Date / Material / Weight / Amount</div>
                  </div>
                  {filteredTx.length === 0 && (
                    <div className="px-4 py-8 text-center text-xs text-[#6B7280]">
                      No transactions yet. Once a pickup is quoted or completed, it will appear here.
                    </div>
                  )}
                  {filteredTx.map((t) => (
                    <div
                      key={t.id}
                      onClick={() => { setActiveTx(t); setTxView('detail'); }}
                      className="grid grid-cols-12 px-4 py-3 text-xs border-t border-[#ECEAF5] cursor-pointer hover:bg-[#FAFAFC]"
                    >
                      <div className="col-span-4 font-bold text-[#111827]">{t.id}</div>
                      <div className="col-span-8">
                        <div className="text-[#4B5563]">{t.date} · {t.material} · {t.weight} kg · ₹{t.total}</div>
                        <div className="text-[#6C47FF] font-semibold">{t.status}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {txView === 'detail' && activeTx && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-6 kc-card p-6 space-y-4">
                <h2 className="text-base font-bold text-[#111827]">{activeTx.material} handover</h2>
                <div className="text-xs font-semibold text-[#059669]">• Completed</div>
                <div className="text-xs space-y-2">
                  <div><span className="text-[#6B7280]">Collector:</span> <strong>{user?.name} · KC-C-014</strong></div>
                  <div><span className="text-[#6B7280]">Recycler:</span> <strong>{activeTx.recycler} · KC-R-021</strong></div>
                  <div><span className="text-[#6B7280]">Measured:</span> <strong>{activeTx.weight} kg × ₹{activeTx.rate}/kg = ₹{activeTx.total}</strong></div>
                  <div><span className="text-[#6B7280]">Payment:</span> <strong>UPI · Paid · both parties confirmed</strong></div>
                </div>
                <div className="flex flex-wrap gap-2 pt-2">
                  <button onClick={() => setTxView('receipt')} className="kc-btn-primary !text-xs">View printable receipt</button>
                  <button onClick={() => setTxView('states')} className="kc-btn-outline !text-xs">Request a correction</button>
                </div>
              </div>

              <div className="lg:col-span-6 kc-card p-6 space-y-3">
                <h2 className="text-sm font-bold text-[#111827]">Confirmation &amp; audit trail</h2>
                {[
                  'Measured weight entered · Recycler',
                  'Quote agreed · Both parties',
                  `Handover confirmed · ${user?.name || 'Asha Deshmukh'}`,
                  'Handover confirmed · Pure Circular Materials',
                  `Payment and completion recorded · ₹${activeTx.total} UPI`,
                ].map((step) => (
                  <div key={step} className="text-xs border-l-2 border-[#E4DFFB] pl-3 py-1 font-medium text-[#374151]">
                    {step}
                  </div>
                ))}
              </div>
            </div>
          )}

          {txView === 'receipt' && activeTx && (
            <HandoverReceipt
              tx={activeTx}
              sellerName={user?.name || 'Collector'}
              onBack={() => setTxView('detail')}
            />
          )}

          {txView === 'states' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {[
                { title: 'Awaiting both-party confirmation', desc: 'Measured quantity 5 kg · review required.', btn: 'Review and confirm', primary: true },
                { title: 'Payment not recorded', desc: '₹625 awaiting confirmation.', btn: 'Review payment details' },
                { title: 'A concern is under review', desc: 'Disputed · Pause completion and rewards while reviewed.', btn: 'View dispute status' },
              ].map((s) => (
                <div key={s.title} className="kc-card p-5 flex flex-col justify-between">
                  <div>
                    <div className="text-sm font-bold text-[#111827]">{s.title}</div>
                    <p className="text-xs text-[#6B7280] mt-1">{s.desc}</p>
                  </div>
                  <button className={`mt-4 !text-xs !py-2 ${s.primary ? 'kc-btn-primary' : 'kc-btn-outline'}`}>{s.btn}</button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 7. MY EARNINGS */}
      {tab === 'earnings' && (() => {
        const done = pickups.filter((p) => p.status === 'completed');
        const earned = done.reduce((s, p) => s + (p.final_payout || 0), 0);
        const kgDone = done.reduce((s, p) => s + (p.actual_weight_kg || p.estimated_weight_kg || 0), 0);
        return (
          <div className="space-y-6">
            <h1 className="text-2xl font-extrabold text-[#111827]">My Earnings</h1>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="kc-card p-5">
                <div className="text-xs text-[#6B7280]">Total Settled (Turso)</div>
                <div className="text-3xl font-extrabold text-[#111827] mt-1">₹{earned.toLocaleString()}</div>
              </div>
              <div className="kc-card p-5">
                <div className="text-xs text-[#6B7280]">Completed Weight</div>
                <div className="text-3xl font-extrabold text-[#059669] mt-1">{kgDone.toFixed(1)} kg</div>
              </div>
              <div className="kc-card p-5">
                <div className="text-xs text-[#6B7280]">Completed Pickups</div>
                <div className="text-3xl font-extrabold text-[#6C47FF] mt-1">{done.length}</div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* 8. ECO REWARDS */}
      {tab === 'rewards' && (() => {
        const kgDone = pickups.filter((p) => p.status === 'completed').reduce((s, p) => s + (p.actual_weight_kg || p.estimated_weight_kg || 0), 0);
        const pts = Math.round(kgDone * 10);
        const pct = Math.min(100, Math.round((kgDone / 10) * 100));
        return (
          <div className="space-y-6">
            <h1 className="text-2xl font-extrabold text-[#111827]">Eco Rewards</h1>
            <div className="kc-card p-6 bg-[#F6F4FF] border-[#E5E2F3] max-w-xl">
              <div className="text-xs font-bold text-[#111827]">Next milestone: 10 kg</div>
              <div className="text-3xl font-extrabold text-[#111827] mt-1">{kgDone.toFixed(1)} / 10 kg · {pts} Eco-Points</div>
              <div className="mt-3 h-2.5 w-full rounded-full bg-[#E4DFFB] overflow-hidden">
                <div className="h-full bg-[#6C47FF] rounded-full transition-all" style={{ width: `${pct}%` }} />
              </div>
            </div>
          </div>
        );
      })()}

      {/* 9. SAFETY GUIDE */}
      {tab === 'safety' && (
        <div className="kc-card p-6 max-w-2xl space-y-3">
          <h1 className="text-xl font-extrabold text-[#111827]">Safety Guide</h1>
          <p className="text-xs text-[#4B5563] leading-relaxed">
            Keep batteries and electronics intact. Separate dry materials into stable containers. Confirm digital scale weight before agreeing to a digital record.
          </p>
        </div>
      )}

      {/* 10. SETTINGS & CONNECTION SYNC (Images 1 & 3) */}
      {tab === 'settings' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111827]">
              {settingsView === 'sync' ? 'Connection & synchronization' : 'Your profile & preferences'}
            </h1>
            <div className="flex gap-2">
              <button onClick={() => setSettingsView('profile')} className={settingsView === 'profile' ? 'kc-btn-primary !text-xs !py-1.5' : 'kc-btn-outline !text-xs !py-1.5'}>
                Profile &amp; Preferences
              </button>
              <button onClick={() => setSettingsView('sync')} className={settingsView === 'sync' ? 'kc-btn-primary !text-xs !py-1.5' : 'kc-btn-outline !text-xs !py-1.5'}>
                Connection &amp; Sync
              </button>
            </div>
          </div>

          {settingsView === 'profile' ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <form onSubmit={saveSettings} className="lg:col-span-7 kc-card p-6 space-y-4">
                <h2 className="text-sm font-bold text-[#111827]">Personal information</h2>
                <div className="kc-card p-3">
                  <div className="text-[10px] text-[#6B7280]">Full name</div>
                  <input className="w-full text-xs font-medium mt-0.5 focus:outline-none" value={fullName} onChange={(e) => setFullName(e.target.value)} />
                </div>
                <div className="kc-card p-3">
                  <div className="text-[10px] text-[#6B7280]">Email</div>
                  <div className="text-xs font-medium mt-0.5 text-[#4B5563]">{user?.email}</div>
                </div>
                <ServiceAreaInput
                  value={serviceArea}
                  onChange={setServiceArea}
                />
                <div className="kc-card p-3">
                  <div className="text-[10px] text-[#6B7280]">Preferred Language</div>
                  <select className="w-full text-xs font-medium mt-0.5 focus:outline-none bg-transparent" value={prefLang} onChange={(e) => setPrefLang(e.target.value)}>
                    <option>English</option>
                    <option>Hindi</option>
                    <option>Marathi</option>
                    <option>Kannada</option>
                  </select>
                </div>
                <button type="submit" className="kc-btn-primary !text-xs">Save changes</button>
              </form>

              <div className="lg:col-span-5 space-y-5">
                <div className="kc-card p-6 space-y-3 text-xs">
                  <h2 className="text-sm font-bold text-[#111827]">Notification preferences</h2>
                  <label className="flex items-center justify-between cursor-pointer">
                    <span>Pickup and quote updates</span>
                    <input type="checkbox" checked={nQuote} onChange={(e) => setNQuote(e.target.checked)} className="accent-[#6C47FF]" />
                  </label>
                  <label className="flex items-center justify-between cursor-pointer">
                    <span>Price changes</span>
                    <input type="checkbox" checked={nPrice} onChange={(e) => setNPrice(e.target.checked)} className="accent-[#6C47FF]" />
                  </label>
                  <label className="flex items-center justify-between cursor-pointer">
                    <span>Rewards and tips</span>
                    <input type="checkbox" checked={nTips} onChange={(e) => setNTips(e.target.checked)} className="accent-[#6C47FF]" />
                  </label>
                </div>

                <div className="kc-card p-6 space-y-3">
                  <h2 className="text-sm font-bold text-[#111827]">Account security</h2>
                  <div className="flex flex-col items-start gap-2.5">
                    <button type="button" onClick={logout} className="text-xs font-semibold text-[#6C47FF] hover:underline">
                      Sign out
                    </button>
                    {!confirmDelete ? (
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(true)}
                        className="text-xs font-semibold text-[#DC2626] hover:underline"
                      >
                        Delete account
                      </button>
                    ) : (
                      <div className="w-full rounded-xl bg-[#FEF2F2] border border-[#FECACA] p-3 space-y-2">
                        <div className="text-[11px] font-semibold text-[#991B1B]">
                          Permanently delete your account? This cannot be undone.
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={deletingAcc}
                            onClick={async () => {
                              setDeletingAcc(true);
                              try {
                                await deleteAccount();
                              } catch {
                                setDeletingAcc(false);
                                setConfirmDelete(false);
                              }
                            }}
                            className="px-3 py-1.5 rounded-lg bg-[#DC2626] text-white text-[11px] font-bold hover:bg-[#B91C1C]"
                          >
                            {deletingAcc ? 'Deleting…' : 'Confirm Delete'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDelete(false)}
                            className="px-3 py-1.5 rounded-lg bg-white border border-[#E5E7EB] text-[11px] font-semibold text-[#374151]"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="rounded-xl bg-[#FEF9E7] border border-[#FDE68A] p-4 text-xs">
                <div className="font-bold text-[#92400E]">Offline · viewing cached data</div>
                <div className="text-[#78350F] mt-0.5">Some actions are unavailable until you reconnect.</div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="kc-card p-6 space-y-2">
                  <div className="text-sm font-bold text-[#111827]">Queued pickup draft</div>
                  <div className="text-xs font-semibold text-[#111827]">Draft for 5 kg of Circuit Boards</div>
                  <p className="text-xs text-[#6B7280]">The request stays on this device until submitted online.</p>
                </div>
                <div className="kc-card p-6 space-y-2">
                  <div className="text-sm font-bold text-[#111827]">Connection restored</div>
                  <div className="text-xs font-semibold text-[#6C47FF]">• Ready to sync</div>
                  <button onClick={() => { loadData(); notify('Synced with Turso!'); }} className="kc-btn-primary !text-xs mt-2">
                    Retry synchronization
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </PortalLayout>
  );
}
