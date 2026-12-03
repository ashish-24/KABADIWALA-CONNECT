import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Users,
  ShieldAlert,
  Tags,
  Activity,
  Scale,
  FileSpreadsheet,
} from 'lucide-react';
import PortalLayout from '../components/PortalLayout';
import { T } from '../context/LanguageContext';
import { apiFetch } from '../lib/api';

const NAV = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'users', label: 'User Management', icon: Users },
  { id: 'verification', label: 'Verification Queue', icon: ShieldAlert },
  { id: 'materials', label: 'Materials & Prices', icon: Tags },
  { id: 'monitoring', label: 'Pickup Monitoring', icon: Activity },
  { id: 'disputes', label: 'Disputes & Corrections', icon: Scale },
  { id: 'reports', label: 'Reports & Audit History', icon: FileSpreadsheet },
];

export default function AdminPortal() {
  const [tab, setTab] = useState('overview');
  const [data, setData] = useState({ users: [], pickups: [], disputes: [], audit_logs: [] });
  const [materials, setMaterials] = useState([]);
  const [toast, setToast] = useState('');

  const loadAll = () => {
    apiFetch('/admin/overview').then(setData).catch(() => {});
    apiFetch('/materials').then((d) => setMaterials(d.materials || [])).catch(() => {});
  };

  useEffect(() => {
    loadAll();
  }, []);

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const pendingRecyclers = data.users.filter((u) => u.role === 'recycler' && u.verified_status === 'pending');
  const completedPickups = data.pickups.filter((p) => p.status === 'completed');
  const totalVolumeKg = completedPickups.reduce((s, p) => s + (p.actual_weight_kg || 0), 0);
  const totalPayout = completedPickups.reduce((s, p) => s + (p.final_payout || 0), 0);

  const updateRecyclerStatus = async (id, verified_status) => {
    await apiFetch(`/admin/users/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ verified_status }),
    });
    notify(`Recycler status updated to ${verified_status}`);
    loadAll();
  };

  const updateMaterialRate = async (id, min_price, max_price) => {
    await apiFetch(`/materials/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ min_price: Number(min_price), max_price: Number(max_price) }),
    });
    notify('Material indicative price updated in Turso!');
    loadAll();
  };

  const resolveDispute = async (id) => {
    await apiFetch(`/admin/disputes/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'resolved', resolution_note: 'Reviewed and settled by Admin.' }),
    });
    notify('Dispute marked resolved.');
    loadAll();
  };

  return (
    <PortalLayout
      title={<T>A clear view of the whole chain.</T>}
      subtitle={<T>Platform governance, recycler verification, live rate card control, and audit history.</T>}
      navItems={NAV}
      activeTab={tab}
      onTabChange={setTab}
      roleBadge="ADMIN WORKSPACE"
    >
      {toast && (
        <div className="mb-5 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] px-4 py-3 text-xs font-semibold text-[#047857]">
          {toast}
        </div>
      )}

      {/* OVERVIEW (Image 2) */}
      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="kc-card p-5">
              <div className="text-xs text-[#6B7280]">Total Users</div>
              <div className="text-2xl font-extrabold text-[#111827] mt-1">{data.users.length}</div>
            </div>
            <div className="kc-card p-5">
              <div className="text-xs text-[#6B7280]">Pending Verifications</div>
              <div className="text-2xl font-extrabold text-[#6C47FF] mt-1">{pendingRecyclers.length}</div>
            </div>
            <div className="kc-card p-5">
              <div className="text-xs text-[#6B7280]">Total Pickups</div>
              <div className="text-2xl font-extrabold text-[#111827] mt-1">{data.pickups.length}</div>
            </div>
            <div className="kc-card p-5">
              <div className="text-xs text-[#6B7280]">Open Disputes</div>
              <div className="text-2xl font-extrabold text-[#059669] mt-1">
                {data.disputes.filter((d) => d.status === 'open').length}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6 kc-card p-6">
              <h2 className="text-sm font-bold text-[#111827] mb-3">Verification Queue</h2>
              {pendingRecyclers.length === 0 ? (
                <p className="text-xs text-[#6B7280]">All recyclers are reviewed.</p>
              ) : (
                pendingRecyclers.map((r) => (
                  <div key={r.id} className="p-3.5 rounded-xl bg-[#FAFAFC] border border-[#ECEAF5] flex items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-bold text-[#111827]">{r.business_name || r.name}</div>
                      <div className="text-[11px] text-[#6B7280]">{r.city} · {r.email}</div>
                    </div>
                    <button onClick={() => updateRecyclerStatus(r.id, 'verified')} className="kc-btn-primary !py-1.5 !px-3 !text-xs">
                      Approve
                    </button>
                  </div>
                ))
              )}
            </div>

            <div className="lg:col-span-6 kc-card p-6">
              <h2 className="text-sm font-bold text-[#111827] mb-3">Recent Pickup Activity</h2>
              <div className="space-y-2.5">
                {data.pickups.slice(0, 4).map((p) => (
                  <div key={p.id} className="p-3 rounded-xl bg-[#FAFAFC] border border-[#ECEAF5] flex items-center justify-between text-xs">
                    <div>
                      <span className="font-bold text-[#111827]">{p.code}</span>
                      <span className="text-[#6B7280] ml-2">{p.material_name} ({p.estimated_weight_kg} kg)</span>
                    </div>
                    <span className="font-semibold text-[#6C47FF] capitalize">{p.status}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* USER MANAGEMENT */}
      {tab === 'users' && (
        <div className="kc-card p-6">
          <h2 className="text-base font-bold text-[#111827] mb-4">Account Directory</h2>
          <div className="space-y-2.5">
            {data.users.map((u) => (
              <div key={u.id} className="p-3.5 rounded-xl bg-[#FAFAFC] border border-[#ECEAF5] flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <div className="font-bold text-[#111827]">{u.business_name || u.name}</div>
                  <div className="text-[#6B7280]">{u.email} · {u.city} ({u.pincode})</div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-[#F5F3FF] text-[#6C47FF] font-semibold capitalize">{u.role}</span>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#ECFDF5] text-[#059669] font-semibold capitalize">{u.verified_status}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* VERIFICATION QUEUE */}
      {tab === 'verification' && (
        <div className="kc-card p-6 space-y-3">
          <h2 className="text-base font-bold text-[#111827]">Recycler Verification Queue</h2>
          {data.users.filter((u) => u.role === 'recycler').map((r) => (
            <div key={r.id} className="p-4 rounded-xl bg-[#FAFAFC] border border-[#ECEAF5] flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-sm font-bold text-[#111827]">{r.business_name || r.name}</div>
                <div className="text-xs text-[#6B7280]">{r.email} · {r.materials_accepted}</div>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => updateRecyclerStatus(r.id, 'verified')} className="kc-btn-primary !py-1.5 !px-3 !text-xs">Approve</button>
                <button onClick={() => updateRecyclerStatus(r.id, 'rejected')} className="kc-btn-outline !py-1.5 !px-3 !text-xs text-red-600">Reject</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* MATERIALS & INDICATIVE PRICES */}
      {tab === 'materials' && (
        <div className="kc-card p-6 space-y-3">
          <h2 className="text-base font-bold text-[#111827]">Published Scrap Rate Card</h2>
          {materials.map((m) => (
            <div key={m.id} className="p-4 rounded-xl bg-[#FAFAFC] border border-[#ECEAF5] flex flex-wrap items-center justify-between gap-4 text-xs">
              <div>
                <div className="text-sm font-bold text-[#111827]">{m.name}</div>
                <div className="text-[#6B7280]">{m.category} · Unit: {m.unit}</div>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-[#6C47FF]">₹{m.min_price}–₹{m.max_price}/{m.unit}</span>
                <button
                  onClick={() => updateMaterialRate(m.id, m.min_price + 5, m.max_price + 5)}
                  className="kc-btn-outline !py-1.5 !px-3 !text-xs"
                >
                  +₹5 Bump
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* PICKUP MONITORING */}
      {tab === 'monitoring' && (
        <div className="kc-card p-6 space-y-3">
          <h2 className="text-base font-bold text-[#111827]">Pickup & Transaction Monitoring</h2>
          {data.pickups.map((p) => (
            <div key={p.id} className="p-4 rounded-xl bg-[#FAFAFC] border border-[#ECEAF5] flex flex-wrap items-center justify-between gap-3 text-xs">
              <div>
                <div className="font-bold text-[#111827]">{p.code} · {p.material_name} ({p.estimated_weight_kg} kg)</div>
                <div className="text-[#6B7280]">Seller: {p.seller_name} · Recycler: {p.recycler_name || 'Unassigned'}</div>
              </div>
              <div className="font-bold text-[#6C47FF] capitalize">{p.status}</div>
            </div>
          ))}
        </div>
      )}

      {/* DISPUTES */}
      {tab === 'disputes' && (
        <div className="kc-card p-6 space-y-3">
          <h2 className="text-base font-bold text-[#111827]">Disputes & Record Corrections</h2>
          {data.disputes.map((d) => (
            <div key={d.id} className="p-4 rounded-xl bg-[#FAFAFC] border border-[#ECEAF5] flex flex-wrap items-center justify-between gap-4 text-xs">
              <div>
                <div className="font-bold text-[#111827]">{d.pickup_code} · Raised by {d.raised_by_name}</div>
                <div className="text-[#4B5563] mt-0.5">{d.reason}</div>
                {d.resolution_note && <div className="text-[#059669] mt-1">Resolution: {d.resolution_note}</div>}
              </div>
              {d.status === 'open' ? (
                <button onClick={() => resolveDispute(d.id)} className="kc-btn-primary !py-1.5 !px-3 !text-xs">Resolve</button>
              ) : (
                <span className="px-2.5 py-1 rounded-full bg-[#ECFDF5] text-[#059669] font-semibold">Resolved</span>
              )}
            </div>
          ))}
        </div>
      )}

      {/* REPORTS & AUDIT HISTORY */}
      {tab === 'reports' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="kc-card p-5">
              <div className="text-xs text-[#6B7280]">Total Settled Volume</div>
              <div className="text-2xl font-extrabold text-[#111827] mt-1">₹{totalPayout.toLocaleString()}</div>
            </div>
            <div className="kc-card p-5">
              <div className="text-xs text-[#6B7280]">Total Recycled Weight</div>
              <div className="text-2xl font-extrabold text-[#059669] mt-1">{totalVolumeKg.toFixed(1)} kg</div>
            </div>
            <div className="kc-card p-5">
              <div className="text-xs text-[#6B7280]">Completed Handovers</div>
              <div className="text-2xl font-extrabold text-[#6C47FF] mt-1">{completedPickups.length}</div>
            </div>
          </div>

          <div className="kc-card p-6">
            <h2 className="text-base font-bold text-[#111827] mb-3">Immutable Audit Log (Turso)</h2>
            <div className="space-y-2">
              {data.audit_logs.map((log) => (
                <div key={log.id} className="p-3 rounded-xl bg-[#FAFAFC] border border-[#ECEAF5] flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <span className="font-bold text-[#6C47FF]">{log.action}</span>
                    <span className="text-[#4B5563] ml-2">{log.details}</span>
                  </div>
                  <div className="text-[#9CA3AF]">{log.actor_email} · {log.created_at}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </PortalLayout>
  );
}
