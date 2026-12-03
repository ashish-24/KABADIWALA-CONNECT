import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  CalendarCheck,
  FileCheck2,
  FileText,
  Inbox,
  LayoutDashboard,
  PackageCheck,
  Receipt,
  Settings,
  ShieldCheck,
  ShoppingBag,
} from 'lucide-react';
import PortalLayout from '../components/PortalLayout';
import HandoverReceipt from '../components/HandoverReceipt';
import { WasteMarketplaceContent } from './WasteMarketplacePage';
import { useAuth } from '../context/AuthContext';
import { T } from '../context/LanguageContext';
import { apiFetch } from '../lib/api';
import ServiceAreaInput from '../components/ServiceAreaInput';

const NAV = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'marketplace', label: 'Waste Market', icon: ShoppingBag },
  { id: 'incoming', label: 'Incoming Requests', icon: Inbox },
  { id: 'quotations', label: 'Quotations', icon: FileCheck2 },
  { id: 'scheduled', label: 'Scheduled Pickups', icon: CalendarCheck },
  { id: 'inventory', label: 'Inventory', icon: PackageCheck },
  { id: 'transactions', label: 'Transactions', icon: Receipt },
  { id: 'profile', label: 'Business Profile', icon: Building2 },
  { id: 'verification', label: 'Verification', icon: ShieldCheck },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export default function RecyclerPortal() {
  const { user, updateProfile, logout } = useAuth();
  const [tab, setTab] = useState('overview');
  const [pickups, setPickups] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [receiptTx, setReceiptTx] = useState(null);
  const [toast, setToast] = useState('');

  // Filters for incoming
  const [reqSearch, setReqSearch] = useState('');
  const [reqStatusFilter, setReqStatusFilter] = useState('All');

  // Quotation form
  const [quoteGrade, setQuoteGrade] = useState('Mixed PCB · subject to assessment');
  const [unitPrice, setUnitPrice] = useState(125);
  const [approxWeight, setApproxWeight] = useState(5);
  const [quoteValid, setQuoteValid] = useState('25 Oct 2026 · 18:00 IST');
  const [quoteWindow, setQuoteWindow] = useState('26 Oct · 10:00–12:00 IST');
  const [declineReason, setDeclineReason] = useState('Unable to handle this material');
  const [quoteSentBanner, setQuoteSentBanner] = useState(false);

  // Handover & payment
  const [actualWeight, setActualWeight] = useState(5);
  const [finalUnitPrice, setFinalUnitPrice] = useState(125);
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [disputeIssue, setDisputeIssue] = useState('Measured weight differs');
  const [disputeNote, setDisputeNote] = useState('Please review the recorded weight and evidence.');

  // Inventory (derived from this recycler's own completed pickups)
  const [inventory, setInventory] = useState([]);
  const [invSearch, setInvSearch] = useState('');
  const [invStatus, setInvStatus] = useState('All statuses');
  const [moveBatch, setMoveBatch] = useState('');
  const [moveStatus, setMoveStatus] = useState('Processing');
  const [moveReason, setMoveReason] = useState('Moved to assessment bay');

  // Business Profile
  const [bizName, setBizName] = useState(user?.business_name || user?.name || '');
  const [bizCity, setBizCity] = useState(user?.city || '');
  const [bizArea, setBizArea] = useState(user?.address || user?.city || '');
  const [bizMaterials, setBizMaterials] = useState(user?.materials_accepted || 'Circuit Boards, Copper Cables, Aluminium');
  const [bizHours, setBizHours] = useState('Mon–Sat · 09:00–18:00');
  const [bizPickupOpts, setBizPickupOpts] = useState('Pickup & dropoff by agreement');

  const loadPickups = () => {
    apiFetch('/pickups')
      .then((d) => {
        const list = d.pickups || [];
        setPickups(list);
        if (!selectedId && list.length) {
          setSelectedId(list[0].id);
          setApproxWeight(list[0].estimated_weight_kg || 5);
          setActualWeight(list[0].actual_weight_kg || list[0].estimated_weight_kg || 5);
        }
        const completedMine = list
          .filter((p) => p.status === 'completed' && Number(p.recycler_id) === Number(user?.id))
          .map((p) => ({
            id: p.code,
            material: p.material_name,
            weight: Number(p.actual_weight_kg || p.estimated_weight_kg || 0),
            bay: 'Dry storage · A-01',
            status: 'Stored',
          }));
        setInventory(completedMine);
        if (completedMine.length > 0 && !moveBatch) {
          setMoveBatch(completedMine[0].id);
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadPickups();
  }, []);

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const activePickup = pickups.find((p) => p.id === selectedId) || pickups[0];
  const incomingCount = pickups.filter((p) => p.status === 'requested').length;
  const quotedCount = pickups.filter((p) => p.status === 'quoted').length;
  const scheduledCount = pickups.filter((p) => p.status === 'accepted').length;
  const completedPickups = pickups.filter((p) => p.status === 'completed');
  const totalKg = completedPickups.reduce((s, p) => s + (p.actual_weight_kg || p.estimated_weight_kg || 0), 0);

  const handleSendQuote = async (e) => {
    e.preventDefault();
    if (!activePickup) return;
    const total = Math.round(Number(unitPrice) * Number(approxWeight));
    await apiFetch(`/pickups/${activePickup.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'quoted', quoted_amount: total }),
    });
    setQuoteSentBanner(true);
    notify(`Proposed quote of ₹${total} sent for ${activePickup.code}`);
    loadPickups();
  };

  const handleDeclinePickup = async () => {
    if (!activePickup) return;
    await apiFetch(`/pickups/${activePickup.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'cancelled', notes: declineReason }),
    });
    notify(`Request ${activePickup.code} declined.`);
    loadPickups();
  };

  const handleCompleteHandover = async (e) => {
    e.preventDefault();
    if (!activePickup) return;
    const total = Math.round(Number(actualWeight) * Number(finalUnitPrice));
    await apiFetch(`/pickups/${activePickup.id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        status: 'completed',
        actual_weight_kg: Number(actualWeight),
        final_payout: total,
      }),
    });
    notify(`Handover completed for ${activePickup.code} · ₹${total} via ${paymentMethod}!`);
    loadPickups();
  };

  const handleUpdateMovement = (e) => {
    e.preventDefault();
    setInventory((prev) =>
      prev.map((item) => (item.id === moveBatch ? { ...item, status: moveStatus } : item))
    );
    notify(`Updated ${moveBatch} to ${moveStatus} (${moveReason}).`);
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    await updateProfile({
      business_name: bizName,
      city: bizCity,
      materials_accepted: bizMaterials,
    });
    notify('Business profile saved to Turso!');
  };

  const filteredRequests = pickups.filter((p) => {
    const matchQ =
      !reqSearch.trim() ||
      p.code.toLowerCase().includes(reqSearch.toLowerCase()) ||
      p.material_name.toLowerCase().includes(reqSearch.toLowerCase()) ||
      (p.seller_name || '').toLowerCase().includes(reqSearch.toLowerCase());
    const matchS = reqStatusFilter === 'All' || p.status === reqStatusFilter;
    return matchQ && matchS;
  });

  const filteredInv = inventory.filter((i) => {
    const matchQ =
      !invSearch.trim() ||
      i.id.toLowerCase().includes(invSearch.toLowerCase()) ||
      i.material.toLowerCase().includes(invSearch.toLowerCase());
    const matchS = invStatus === 'All statuses' || i.status === invStatus;
    return matchQ && matchS;
  });

  const storedKg = inventory.filter((i) => i.status === 'Stored').reduce((s, i) => s + i.weight, 0);
  const procKg = inventory.filter((i) => i.status === 'Processing').reduce((s, i) => s + i.weight, 0);
  const dispKg = inventory.filter((i) => i.status === 'Dispatched').reduce((s, i) => s + i.weight, 0);

  return (
    <PortalLayout
      navItems={NAV}
      activeTab={tab}
      onTabChange={setTab}
      roleBadge="RECYCLER WORKSPACE"
    >
      {toast && (
        <div className="mb-5 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] px-4 py-3 text-xs font-semibold text-[#047857]">
          {toast}
        </div>
      )}

      {/* 1. OVERVIEW (Image 7) */}
      {tab === 'overview' && (
        <div className="space-y-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111827] tracking-tight">
              <T>Materials in. Possibilities ahead.</T>
            </h1>
            <p className="text-xs text-[#6B7280] mt-1">
              {bizName} · <T>Live Turso Workspace Snapshot</T>
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="kc-card p-5">
              <div className="text-xs text-[#6B7280]"><T>Incoming requests</T></div>
              <div className="text-3xl font-extrabold text-[#111827] mt-1">{incomingCount}</div>
              <div className="text-[11px] text-[#6B7280] mt-1"><T>Awaiting review</T></div>
            </div>
            <div className="kc-card p-5">
              <div className="text-xs text-[#6B7280]"><T>Pending quotes</T></div>
              <div className="text-3xl font-extrabold text-[#111827] mt-1">{quotedCount}</div>
              <div className="text-[11px] text-[#6B7280] mt-1"><T>Sent to collectors</T></div>
            </div>
            <div className="kc-card p-5">
              <div className="text-xs text-[#6B7280]"><T>Scheduled pickups</T></div>
              <div className="text-3xl font-extrabold text-[#111827] mt-1">{scheduledCount}</div>
              <div className="text-[11px] text-[#6B7280] mt-1"><T>Agreed handover slots</T></div>
            </div>
            <div className="kc-card p-5">
              <div className="text-xs text-[#6B7280]"><T>Completed transactions</T></div>
              <div className="text-3xl font-extrabold text-[#111827] mt-1">{completedPickups.length}</div>
              <div className="text-[11px] text-[#6B7280] mt-1"><T>Verified handovers</T></div>
            </div>
            <div className="kc-card p-5">
              <div className="text-xs text-[#6B7280]"><T>Material received</T></div>
              <div className="text-3xl font-extrabold text-[#111827] mt-1">{totalKg.toFixed(1)} kg</div>
              <div className="text-[11px] text-[#6B7280] mt-1"><T>Actual measured weights</T></div>
            </div>
            <div className="kc-card p-5">
              <div className="text-xs text-[#6B7280]"><T>Outstanding payment</T></div>
              <div className="text-3xl font-extrabold text-[#111827] mt-1">₹0</div>
              <div className="text-[11px] text-[#6B7280] mt-1"><T>All completed handovers settled</T></div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6 kc-card p-6 space-y-3">
              <div className="text-sm font-bold text-[#111827]"><T>Next scheduled pickup</T></div>
              {activePickup ? (
                <>
                  <div className="text-xs font-semibold text-[#6C47FF]">• {activePickup.code} · {activePickup.status}</div>
                  <div className="text-lg font-extrabold text-[#111827]">
                    {activePickup.material_name} · {activePickup.estimated_weight_kg} kg
                  </div>
                  <div className="text-xs text-[#6B7280]">
                    {activePickup.seller_name || 'Asha Deshmukh'} · {activePickup.pickup_address} · {activePickup.scheduled_date}
                  </div>
                  <button onClick={() => setTab('scheduled')} className="kc-btn-outline !text-xs !py-2 mt-2">
                    <T>Open pickup details</T>
                  </button>
                </>
              ) : (
                <p className="text-xs text-[#6B7280]"><T>No pickups yet.</T></p>
              )}
            </div>

            <div className="lg:col-span-6 kc-card p-6 space-y-3">
              <div className="text-sm font-bold text-[#111827]"><T>Today's priorities</T></div>
              <div className="text-xs space-y-2">
                <div><span className="text-[#6B7280]"><T>Unreviewed requests</T>:</span> <strong>{incomingCount}</strong></div>
                <div><span className="text-[#6B7280]"><T>Verification</T>:</span> <strong className="text-[#059669] capitalize">{user?.verified_status || 'Approved demo account'}</strong></div>
              </div>
              <button onClick={() => setTab('profile')} className="text-xs font-semibold text-[#6C47FF] hover:underline">
                <T>Manage business profile</T>
              </button>
            </div>
          </div>

          <div className="kc-card p-6">
            <div className="text-sm font-bold text-[#111827] mb-3"><T>Material receiving checklist</T></div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-[#4B5563]">
              <div><div className="font-bold text-[#6C47FF] mb-1">• 01</div><T>Confirm the category and actual weight.</T></div>
              <div><div className="font-bold text-[#6C47FF] mb-1">• 02</div><T>Agree the final unit price with the collector.</T></div>
              <div><div className="font-bold text-[#6C47FF] mb-1">• 03</div><T>Record both-party handover and payment confirmation.</T></div>
            </div>
          </div>
        </div>
      )}

      {/* 2. WASTE MARKETPLACE */}
      {tab === 'marketplace' && <WasteMarketplaceContent />}

      {/* 3. INCOMING REQUESTS (Image 6) */}
      {tab === 'incoming' && (
        <div className="space-y-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111827]">Incoming material requests</h1>
            <p className="text-xs text-[#6B7280] mt-1">Review collector requests, check service fit, and send quotes.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="kc-card p-3">
              <div className="text-[10px] text-[#6B7280]">Search requests</div>
              <input className="w-full text-xs mt-0.5 focus:outline-none" value={reqSearch} onChange={(e) => setReqSearch(e.target.value)} placeholder="ID, collector or material" />
            </div>
            <div className="kc-card p-3">
              <div className="text-[10px] text-[#6B7280]">Status</div>
              <select className="w-full text-xs font-semibold mt-0.5 focus:outline-none bg-transparent" value={reqStatusFilter} onChange={(e) => setReqStatusFilter(e.target.value)}>
                <option value="All">All statuses</option>
                <option value="requested">Requested</option>
                <option value="quoted">Quoted</option>
                <option value="accepted">Accepted</option>
                <option value="completed">Completed</option>
              </select>
            </div>
            <div className="kc-card p-3">
              <div className="text-[10px] text-[#6B7280]">Service Area</div>
              <div className="text-xs font-semibold mt-0.5">{bizCity}</div>
            </div>
          </div>

          <div className="kc-card p-6 space-y-4">
            <h2 className="text-sm font-bold text-[#111827]">Requests to review ({filteredRequests.length})</h2>
            <div className="rounded-xl border border-[#ECEAF5] overflow-hidden">
              <div className="grid grid-cols-12 bg-[#F6F4FF] px-4 py-2.5 text-[11px] font-bold text-[#6B7280]">
                <div className="col-span-3">Request</div>
                <div className="col-span-6">Collector / Material / Schedule</div>
                <div className="col-span-3 text-right">Action</div>
              </div>
              {filteredRequests.map((p) => (
                <div key={p.id} className="grid grid-cols-12 px-4 py-3.5 text-xs border-t border-[#ECEAF5] items-center gap-2">
                  <div className="col-span-3 font-bold text-[#111827]">{p.code}</div>
                  <div className="col-span-6">
                    <div className="text-[#4B5563]">
                      {p.seller_name || 'Collector'} · {p.material_name} · approx. {p.estimated_weight_kg} kg
                    </div>
                    <div className="text-[#6C47FF] font-semibold capitalize">{p.status}</div>
                  </div>
                  <div className="col-span-3 text-right">
                    <button
                      onClick={() => {
                        setSelectedId(p.id);
                        setApproxWeight(p.estimated_weight_kg);
                        setTab('quotations');
                      }}
                      className="kc-btn-primary !py-1.5 !px-3 !text-xs"
                    >
                      Review {p.code}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="kc-card p-5">
              <div className="text-sm font-bold text-[#111827]">Service fit</div>
              <p className="text-xs text-[#6B7280] mt-1.5">Confirm material category, approximate quantity, and service area before quoting.</p>
            </div>
            <div className="kc-card p-5">
              <div className="text-sm font-bold text-[#111827]">Review checklist</div>
              <p className="text-xs text-[#6B7280] mt-1.5">A submitted request is not a reserved slot until both parties agree on the quote.</p>
            </div>
          </div>
        </div>
      )}

      {/* 4. QUOTATIONS (Image 5) */}
      {tab === 'quotations' && activePickup && (
        <div className="space-y-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111827]">Review &amp; quote / {activePickup.code}</h1>
            <p className="text-xs text-[#6B7280] mt-1">Prepare a proposed quote or decline with a clear reason.</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-6 space-y-5">
              <div className="kc-card p-6 space-y-3 text-xs">
                <h2 className="text-base font-bold text-[#111827]">Collector request</h2>
                <div className="text-[#6C47FF] font-semibold capitalize">• {activePickup.status}</div>
                <div><span className="text-[#6B7280]">Collector:</span> <strong>{activePickup.seller_name || 'Asha Deshmukh'}</strong></div>
                <div><span className="text-[#6B7280]">Material / approx. weight:</span> <strong>{activePickup.material_name} · {activePickup.estimated_weight_kg} kg</strong></div>
                <div><span className="text-[#6B7280]">Preferred handover:</span> <strong>{activePickup.pickup_address}</strong></div>
                <div><span className="text-[#6B7280]">Preferred window:</span> <strong>{activePickup.scheduled_date} · {activePickup.scheduled_slot}</strong></div>
                <div className="rounded-xl bg-[#F5F3FF] p-3.5 text-[11px] text-[#4B5563]">
                  <strong className="text-[#111827]">Price reference is not the quote:</strong> Indicative range ₹{activePickup.estimated_min}–₹{activePickup.estimated_max}.
                </div>
              </div>

              <div className="kc-card p-6 space-y-3">
                <h3 className="text-sm font-bold text-[#111827]">Decline request · confirmation</h3>
                <div className="kc-card p-3">
                  <div className="text-[10px] text-[#6B7280]">Reason</div>
                  <input className="w-full text-xs mt-0.5 focus:outline-none" value={declineReason} onChange={(e) => setDeclineReason(e.target.value)} />
                </div>
                <button type="button" onClick={handleDeclinePickup} className="rounded-lg bg-[#EF4444] text-white px-4 py-2 text-xs font-semibold">
                  Confirm decline
                </button>
              </div>
            </div>

            <div className="lg:col-span-6 space-y-5">
              <form onSubmit={handleSendQuote} className="kc-card p-6 space-y-4">
                <h2 className="text-base font-bold text-[#111827]">Prepare a proposed quote</h2>
                <div className="kc-card p-3">
                  <div className="text-[10px] text-[#6B7280]">Agreed material grade</div>
                  <input className="w-full text-xs font-medium mt-0.5 focus:outline-none" value={quoteGrade} onChange={(e) => setQuoteGrade(e.target.value)} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="kc-card p-3">
                    <div className="text-[10px] text-[#6B7280]">Proposed unit price (₹/kg)</div>
                    <input type="number" className="w-full text-xs font-bold mt-0.5 focus:outline-none" value={unitPrice} onChange={(e) => setUnitPrice(Number(e.target.value) || 0)} />
                  </div>
                  <div className="kc-card p-3">
                    <div className="text-[10px] text-[#6B7280]">Approximate weight (kg)</div>
                    <input type="number" className="w-full text-xs font-bold mt-0.5 focus:outline-none" value={approxWeight} onChange={(e) => setApproxWeight(Number(e.target.value) || 0)} />
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-[#6B7280]">Proposed total</div>
                  <div className="text-xl font-extrabold text-[#111827]">₹{Math.round(unitPrice * approxWeight).toLocaleString()}</div>
                </div>
                <div className="kc-card p-3">
                  <div className="text-[10px] text-[#6B7280]">Quote valid until</div>
                  <input className="w-full text-xs mt-0.5 focus:outline-none" value={quoteValid} onChange={(e) => setQuoteValid(e.target.value)} />
                </div>
                <div className="kc-card p-3">
                  <div className="text-[10px] text-[#6B7280]">Proposed pickup window</div>
                  <input className="w-full text-xs mt-0.5 focus:outline-none" value={quoteWindow} onChange={(e) => setQuoteWindow(e.target.value)} />
                </div>
                <button type="submit" className="kc-btn-primary !text-xs">Send quote to collector</button>
              </form>

              {quoteSentBanner && (
                <div className="kc-card p-5 bg-[#ECFDF5] border-[#A7F3D0]">
                  <div className="text-xs font-bold text-[#059669]">• Quoted</div>
                  <p className="text-xs text-[#047857] mt-1">
                    Proposed ₹{unitPrice}/kg (approx. ₹{Math.round(unitPrice * approxWeight)}). Saved in Turso.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 5. SCHEDULED PICKUPS / HANDOVER & PAYMENT (Image 4) */}
      {tab === 'scheduled' && activePickup && (
        <div className="space-y-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111827]">Handover &amp; payment confirmation</h1>
            <p className="text-xs text-[#6B7280] mt-1">Active Pickup: {activePickup.code} · {activePickup.material_name}</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form onSubmit={handleCompleteHandover} className="lg:col-span-6 kc-card p-6 space-y-4">
              <h2 className="text-base font-bold text-[#111827]">Record the actual handover</h2>
              <div className="text-xs"><span className="text-[#6B7280]">Collector:</span> <strong>{activePickup.seller_name || 'Asha Deshmukh'}</strong></div>
              <div className="kc-card p-3">
                <div className="text-[10px] text-[#6B7280]">Material</div>
                <div className="text-xs font-bold mt-0.5">{activePickup.material_name}</div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="kc-card p-3">
                  <div className="text-[10px] text-[#6B7280]">Actual measured weight (kg)</div>
                  <input type="number" step="0.1" className="w-full text-xs font-bold mt-0.5 focus:outline-none" value={actualWeight} onChange={(e) => setActualWeight(Number(e.target.value) || 0)} />
                </div>
                <div className="kc-card p-3">
                  <div className="text-[10px] text-[#6B7280]">Final agreed price (₹/kg)</div>
                  <input type="number" className="w-full text-xs font-bold mt-0.5 focus:outline-none" value={finalUnitPrice} onChange={(e) => setFinalUnitPrice(Number(e.target.value) || 0)} />
                </div>
              </div>
              <div>
                <div className="text-[10px] text-[#6B7280]">Final total</div>
                <div className="text-2xl font-extrabold text-[#111827]">₹{Math.round(actualWeight * finalUnitPrice).toLocaleString()}</div>
              </div>
              <div className="kc-card p-3">
                <div className="text-[10px] text-[#6B7280]">Payment method</div>
                <select className="w-full text-xs font-semibold mt-0.5 focus:outline-none bg-transparent" value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
                  <option value="UPI">UPI · party-recorded</option>
                  <option value="Cash">Cash on handover</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                </select>
              </div>
              <button type="submit" className="kc-btn-primary !text-xs w-full py-2.5">
                Confirm Handover &amp; Record Payment
              </button>
            </form>

            <div className="lg:col-span-6 space-y-5">
              <div className="kc-card p-6 space-y-3">
                <h3 className="text-sm font-bold text-[#111827]">Before completion · checklist</h3>
                <p className="text-xs text-[#6B7280]">
                  Actual weight: {actualWeight} kg. Unit price: ₹{finalUnitPrice}/kg. Total: ₹{Math.round(actualWeight * finalUnitPrice)}. Ask the collector to review the same values.
                </p>
              </div>

              <div className="kc-card p-6 space-y-3">
                <h3 className="text-sm font-bold text-[#111827]">Dispute confirmation</h3>
                <div className="kc-card p-3">
                  <div className="text-[10px] text-[#6B7280]">Issue</div>
                  <input className="w-full text-xs mt-0.5 focus:outline-none" value={disputeIssue} onChange={(e) => setDisputeIssue(e.target.value)} />
                </div>
                <div className="kc-card p-3">
                  <div className="text-[10px] text-[#6B7280]">Reviewer note</div>
                  <input className="w-full text-xs mt-0.5 focus:outline-none" value={disputeNote} onChange={(e) => setDisputeNote(e.target.value)} />
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await apiFetch('/disputes', {
                      method: 'POST',
                      body: JSON.stringify({
                        pickup_id: activePickup.id,
                        pickup_code: activePickup.code,
                        reason: `${disputeIssue}: ${disputeNote}`,
                      }),
                    });
                    notify('Dispute logged in Turso for Admin review.');
                  }}
                  className="rounded-lg bg-[#EF4444] text-white px-4 py-2 text-xs font-semibold"
                >
                  Submit dispute
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 6. INVENTORY (Image 3) */}
      {tab === 'inventory' && (
        <div className="space-y-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111827]">Materials, from receipt to dispatch.</h1>
            <p className="text-xs text-[#6B7280] mt-1">Track stored batches, processing bays, and dispatched lots.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="kc-card p-3">
              <div className="text-[10px] text-[#6B7280]">Search inventory</div>
              <input className="w-full text-xs mt-0.5 focus:outline-none" value={invSearch} onChange={(e) => setInvSearch(e.target.value)} placeholder="Material, batch or transaction" />
            </div>
            <div className="kc-card p-3">
              <div className="text-[10px] text-[#6B7280]">Processing status</div>
              <select className="w-full text-xs font-semibold mt-0.5 focus:outline-none bg-transparent" value={invStatus} onChange={(e) => setInvStatus(e.target.value)}>
                <option>All statuses</option>
                <option>Stored</option>
                <option>Processing</option>
                <option>Dispatched</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="kc-card p-5"><div className="text-xs text-[#6B7280]">Stored</div><div className="text-2xl font-extrabold mt-1">{storedKg} kg</div></div>
            <div className="kc-card p-5"><div className="text-xs text-[#6B7280]">Processing</div><div className="text-2xl font-extrabold mt-1">{procKg} kg</div></div>
            <div className="kc-card p-5"><div className="text-xs text-[#6B7280]">Dispatched</div><div className="text-2xl font-extrabold mt-1">{dispKg} kg</div></div>
          </div>

          <div className="kc-card p-6">
            <h2 className="text-sm font-bold text-[#111827] mb-3">Inventory register</h2>
            <div className="rounded-xl border border-[#ECEAF5] overflow-hidden">
              <div className="grid grid-cols-12 bg-[#F6F4FF] px-4 py-2.5 text-[11px] font-bold text-[#6B7280]">
                <div className="col-span-4">Batch / source</div>
                <div className="col-span-8">Material / Recorded weight / Storage / Status</div>
              </div>
              {filteredInv.map((row) => (
                <div key={row.id} className="grid grid-cols-12 px-4 py-3 text-xs border-t border-[#ECEAF5] items-center">
                  <div className="col-span-4 font-bold text-[#111827]">{row.id}</div>
                  <div className="col-span-8">
                    <div className="text-[#4B5563]">{row.material} · {row.weight} kg · {row.bay}</div>
                    <div className="text-[#6C47FF] font-semibold">{row.status}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <form onSubmit={handleUpdateMovement} className="max-w-lg kc-card p-6 space-y-3.5">
            <h2 className="text-sm font-bold text-[#111827]">Record a movement</h2>
            <div className="kc-card p-3">
              <div className="text-[10px] text-[#6B7280]">Selected batch</div>
              <select className="w-full text-xs font-semibold mt-0.5 focus:outline-none bg-transparent" value={moveBatch} onChange={(e) => setMoveBatch(e.target.value)}>
                {inventory.map((i) => <option key={i.id} value={i.id}>{i.id} · {i.material}</option>)}
              </select>
            </div>
            <div className="kc-card p-3">
              <div className="text-[10px] text-[#6B7280]">New status</div>
              <select className="w-full text-xs font-semibold mt-0.5 focus:outline-none bg-transparent" value={moveStatus} onChange={(e) => setMoveStatus(e.target.value)}>
                <option>Stored</option>
                <option>Processing</option>
                <option>Dispatched</option>
              </select>
            </div>
            <div className="kc-card p-3">
              <div className="text-[10px] text-[#6B7280]">Movement reason</div>
              <input className="w-full text-xs mt-0.5 focus:outline-none" value={moveReason} onChange={(e) => setMoveReason(e.target.value)} />
            </div>
            <button type="submit" className="kc-btn-primary !text-xs">Save movement</button>
          </form>
        </div>
      )}

      {/* 7. TRANSACTIONS */}
      {tab === 'transactions' && (
        receiptTx ? (
          <HandoverReceipt
            tx={receiptTx}
            sellerName={receiptTx.sellerName}
            onBack={() => setReceiptTx(null)}
          />
        ) : (
          <div className="kc-card p-6 space-y-3">
            <h1 className="text-xl font-extrabold text-[#111827]">Completed Handover Transactions</h1>
            {completedPickups.length === 0 ? (
              <p className="text-xs text-[#6B7280]">Completed pickups will appear here.</p>
            ) : (
              completedPickups.map((p) => {
                const w = Number(p.actual_weight_kg || p.estimated_weight_kg || 0);
                const total = Number(p.final_payout || p.quoted_amount || 0);
                const rate = w > 0 ? Math.round(total / w) : total;
                return (
                  <div key={p.id} className="p-4 rounded-xl bg-[#FAFAFC] border border-[#ECEAF5] flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div>
                      <div className="font-bold text-[#111827]">{p.code} · {p.material_name}</div>
                      <div className="text-[#6B7280]">{w} kg · {p.payout_method} · {p.seller_name || 'Collector'}</div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="font-extrabold text-[#059669]">₹{total.toLocaleString('en-IN')}</div>
                      <button
                        type="button"
                        onClick={() =>
                          setReceiptTx({
                            id: p.code,
                            date: p.scheduled_date || 'Recent',
                            time: p.scheduled_slot || '10:00–12:00 IST',
                            material: p.material_name,
                            weight: w,
                            rate,
                            total,
                            status: 'Completed',
                            paymentMethod: p.payout_method || 'UPI',
                            sellerName: p.seller_name || 'Collector',
                            recycler: user?.business_name || user?.name || 'Authorized Hub',
                          })
                        }
                        className="kc-btn-outline !text-xs !py-1.5 !px-3"
                      >
                        Print / Download Receipt
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )
      )}

      {/* 8. BUSINESS PROFILE (Image 2) */}
      {tab === 'profile' && (
        <div className="space-y-6">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111827]">Your business, clearly represented.</h1>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form onSubmit={handleSaveProfile} className="lg:col-span-7 kc-card p-6 space-y-4">
              <h2 className="text-sm font-bold text-[#111827]">Public profile details</h2>
              <div className="kc-card p-3"><div className="text-[10px] text-[#6B7280]">Business name</div><input className="w-full text-xs font-medium mt-0.5 focus:outline-none" value={bizName} onChange={(e) => setBizName(e.target.value)} /></div>
              <div className="kc-card p-3"><div className="text-[10px] text-[#6B7280]">City</div><input className="w-full text-xs font-medium mt-0.5 focus:outline-none" value={bizCity} onChange={(e) => setBizCity(e.target.value)} /></div>
              <ServiceAreaInput
                value={bizArea}
                onChange={setBizArea}
                onSelectLocation={(loc) => {
                  if (loc.city) setBizCity(loc.city);
                }}
              />
              <div className="kc-card p-3"><div className="text-[10px] text-[#6B7280]">Materials accepted</div><input className="w-full text-xs font-medium mt-0.5 focus:outline-none" value={bizMaterials} onChange={(e) => setBizMaterials(e.target.value)} /></div>
              <div className="grid grid-cols-2 gap-3">
                <div className="kc-card p-3"><div className="text-[10px] text-[#6B7280]">Business hours</div><input className="w-full text-xs font-medium mt-0.5 focus:outline-none" value={bizHours} onChange={(e) => setBizHours(e.target.value)} /></div>
                <div className="kc-card p-3"><div className="text-[10px] text-[#6B7280]">Pickup options</div><input className="w-full text-xs font-medium mt-0.5 focus:outline-none" value={bizPickupOpts} onChange={(e) => setBizPickupOpts(e.target.value)} /></div>
              </div>
              <button type="submit" className="kc-btn-primary !text-xs">Save profile changes</button>
            </form>

            <div className="lg:col-span-5 kc-card p-6 space-y-3">
              <div className="text-sm font-bold text-[#111827]">Public profile preview</div>
              <Building2 className="w-5 h-5 text-[#6C47FF]" />
              <div className="text-lg font-extrabold text-[#111827]">{bizName}</div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#ECFDF5] text-[#059669] text-xs font-bold">
                • Authorized Recycler{user?.auth_license ? ` · ${user.auth_license}` : ''}
              </div>
              <p className="text-xs text-[#6B7280]">Material fit, hours and service area help collectors decide whether to request a handover.</p>
              <Link to={`/find-recyclers/${user?.id || 3}`} className="kc-btn-outline !text-xs !py-2">Preview public profile</Link>
            </div>
          </div>
        </div>
      )}

      {/* 9. VERIFICATION (Image 1) */}
      {tab === 'verification' && (
        <div className="space-y-6">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111827]">Business review &amp; documents</h1>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6 kc-card p-6 space-y-3">
              <div className="text-sm font-bold text-[#111827]">Review documents</div>
              <div className="flex items-center gap-2 text-xs text-[#4B5563]">
                <FileText className="w-4 h-4 text-[#6C47FF]" />
                <span>Sample business document · Private · reviewer access only</span>
              </div>
              <button onClick={() => notify('Document replacement queued for Admin review.')} className="kc-btn-outline !text-xs !py-2">
                Replace requested document
              </button>
            </div>
            <div className="lg:col-span-6 kc-card p-6 space-y-2 text-xs">
              <div className="text-sm font-bold text-[#111827]">Current snapshot · {bizName}</div>
              <div className="font-semibold text-[#059669]">• {user?.verified_status || 'Approved demo account'}</div>
              <div><span className="text-[#6B7280]">History:</span> <strong>Submitted → Under Review → Approved</strong></div>
              <Link to={`/find-recyclers/${user?.id || 3}`} className="kc-btn-outline !text-xs !py-1.5 mt-2">View public profile</Link>
            </div>
          </div>
        </div>
      )}

      {/* 10. SETTINGS */}
      {tab === 'settings' && (
        <div className="max-w-lg kc-card p-6 space-y-4">
          <h1 className="text-xl font-extrabold text-[#111827]">Workspace Settings</h1>
          <p className="text-xs text-[#6B7280]">Signed in as {user?.email}</p>
          <button onClick={logout} className="kc-btn-outline !text-xs text-red-600">Sign out</button>
        </div>
      )}
    </PortalLayout>
  );
}
