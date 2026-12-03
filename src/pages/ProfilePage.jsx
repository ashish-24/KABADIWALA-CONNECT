import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  CheckCircle2,
  LayoutDashboard,
  Mail,
  MapPin,
  Package,
  Phone,
  Recycle,
  Save,
  ShieldCheck,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';

export default function ProfilePage() {
  const { user, updateProfile, deleteAccount } = useAuth();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deletingAcc, setDeletingAcc] = useState(false);
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [city, setCity] = useState(user?.city || 'Bengaluru');
  const [pincode, setPincode] = useState(user?.pincode || '560038');
  const [businessName, setBusinessName] = useState(user?.business_name || '');
  const [materialsAccepted, setMaterialsAccepted] = useState(user?.materials_accepted || '');
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');

  const [pickups, setPickups] = useState([]);
  const [listings, setListings] = useState([]);

  useEffect(() => {
    if (!user) return;
    setName(user.name || '');
    setPhone(user.phone || '');
    setCity(user.city || 'Bengaluru');
    setPincode(user.pincode || '560038');
    setBusinessName(user.business_name || '');
    setMaterialsAccepted(user.materials_accepted || '');

    apiFetch('/pickups').then((d) => setPickups(d.pickups || [])).catch(() => {});
    apiFetch('/listings')
      .then((d) => setListings((d.listings || []).filter((l) => Number(l.poster_id) === Number(user.id))))
      .catch(() => {});
  }, [user]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfile({
        name,
        phone,
        city,
        pincode,
        business_name: businessName,
        materials_accepted: materialsAccepted,
      });
      setToast('Profile updated in Turso!');
      setTimeout(() => setToast(''), 3500);
    } finally {
      setSaving(false);
    }
  };

  const portalPath =
    user?.role === 'admin' ? '/admin' : user?.role === 'recycler' ? '/recycler' : '/portal';

  const initials = (user?.name || 'U')
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const completedPickups = pickups.filter((p) => p.status === 'completed');
  const totalKg = completedPickups.reduce((s, p) => s + (p.actual_weight_kg || p.estimated_weight_kg || 0), 0);
  const totalValue = completedPickups.reduce((s, p) => s + (p.final_payout || 0), 0);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFC]">
      <Navbar />

      <main className="flex-1 py-10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          {/* Profile Header Card */}
          <div className="kc-card overflow-hidden">
            <div className="h-28 bg-gradient-to-r from-[#6C47FF] via-[#7C3AED] to-[#10B981]" />
            <div className="px-6 pb-6 -mt-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="flex items-end gap-4">
                <div className="w-20 h-20 rounded-2xl bg-white p-1 shadow-md">
                  <div className="w-full h-full rounded-xl bg-[#F5F3FF] text-[#6C47FF] font-extrabold text-2xl flex items-center justify-center">
                    {initials}
                  </div>
                </div>
                <div className="pt-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-xl sm:text-2xl font-extrabold text-[#111827]">
                      {user?.business_name || user?.name}
                    </h1>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#ECFDF5] text-[#059669] text-[11px] font-bold capitalize">
                      <CheckCircle2 className="w-3 h-3" />
                      {user?.verified_status || 'verified'}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#F5F3FF] text-[#6C47FF] text-[11px] font-bold capitalize">
                      {user?.role}
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-4 text-xs text-[#6B7280]">
                    <span className="inline-flex items-center gap-1"><Mail className="w-3.5 h-3.5" /> {user?.email}</span>
                    <span className="inline-flex items-center gap-1"><MapPin className="w-3.5 h-3.5" /> {user?.city} · {user?.pincode}</span>
                  </div>
                </div>
              </div>

              <Link to={portalPath} className="kc-btn-primary !text-xs shrink-0">
                <LayoutDashboard className="w-4 h-4" />
                Go to Workspace
              </Link>
            </div>
          </div>

          {toast && (
            <div className="rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] px-4 py-3 text-xs font-semibold text-[#047857]">
              {toast}
            </div>
          )}

          {/* Live Stats Row */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="kc-card p-5">
              <div className="text-xs text-[#6B7280]">Total Pickups</div>
              <div className="text-2xl font-extrabold text-[#111827] mt-1">{pickups.length}</div>
            </div>
            <div className="kc-card p-5">
              <div className="text-xs text-[#6B7280]">Recycled Weight</div>
              <div className="text-2xl font-extrabold text-[#059669] mt-1">{totalKg.toFixed(1)} kg</div>
            </div>
            <div className="kc-card p-5">
              <div className="text-xs text-[#6B7280]">Settled Value</div>
              <div className="text-2xl font-extrabold text-[#111827] mt-1">₹{totalValue.toLocaleString()}</div>
            </div>
            <div className="kc-card p-5">
              <div className="text-xs text-[#6B7280]">Waste Listings</div>
              <div className="text-2xl font-extrabold text-[#6C47FF] mt-1">{listings.length}</div>
            </div>
          </div>

          {/* Edit Profile + Recent Activity */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form onSubmit={handleSave} className="lg:col-span-7 kc-card p-6 space-y-4">
              <h2 className="text-base font-bold text-[#111827]">Account &amp; Profile Details</h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-[#374151] mb-1">Full Name</label>
                  <input className="kc-input" required value={name} onChange={(e) => setName(e.target.value)} />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#374151] mb-1">Phone Number</label>
                  <input className="kc-input" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98765 43210" />
                </div>
              </div>

              {user?.role === 'recycler' && (
                <div>
                  <label className="block text-xs font-semibold text-[#374151] mb-1">Business / Hub Name</label>
                  <input className="kc-input" value={businessName} onChange={(e) => setBusinessName(e.target.value)} />
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-[#374151] mb-1">City</label>
                  <input className="kc-input" value={city} onChange={(e) => setCity(e.target.value)} />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#374151] mb-1">Pincode</label>
                  <input className="kc-input" value={pincode} onChange={(e) => setPincode(e.target.value)} />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#374151] mb-1">
                  {user?.role === 'recycler' ? 'Materials Accepted' : 'Preferred Materials'}
                </label>
                <input className="kc-input" value={materialsAccepted} onChange={(e) => setMaterialsAccepted(e.target.value)} />
              </div>

              <button type="submit" disabled={saving} className="kc-btn-primary !text-xs">
                <Save className="w-4 h-4" />
                {saving ? 'Saving…' : 'Save Profile Changes'}
              </button>
            </form>

            <div className="lg:col-span-5 space-y-5">
              <div className="kc-card p-6 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold text-[#111827]">Recent Pickups</h2>
                  <Link to={portalPath} className="text-xs font-semibold text-[#6C47FF] hover:underline">View all</Link>
                </div>
                {pickups.length === 0 ? (
                  <p className="text-xs text-[#6B7280]">No pickup requests yet.</p>
                ) : (
                  <div className="space-y-2.5">
                    {pickups.slice(0, 3).map((p) => (
                      <div key={p.id} className="p-3 rounded-xl bg-[#FAFAFC] border border-[#ECEAF5] flex items-center justify-between text-xs">
                        <div>
                          <div className="font-bold text-[#111827]">{p.code} · {p.material_name}</div>
                          <div className="text-[#6B7280]">{p.estimated_weight_kg} kg · {p.scheduled_date}</div>
                        </div>
                        <span className="px-2 py-0.5 rounded-full bg-[#F5F3FF] text-[#6C47FF] font-semibold capitalize">{p.status}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="kc-card p-6 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold text-[#111827]">My Posted Waste</h2>
                  <Link to="/marketplace" className="text-xs font-semibold text-[#6C47FF] hover:underline">Open Market</Link>
                </div>
                {listings.length === 0 ? (
                  <p className="text-xs text-[#6B7280]">No waste listings posted yet.</p>
                ) : (
                  <div className="space-y-2.5">
                    {listings.slice(0, 3).map((l) => (
                      <div key={l.id} className="p-3 rounded-xl bg-[#FAFAFC] border border-[#ECEAF5] flex items-center justify-between text-xs">
                        <div className="truncate pr-2">
                          <div className="font-bold text-[#111827] truncate">{l.title}</div>
                          <div className="text-[#6B7280]">{l.weight_kg} {l.unit} · {l.area}</div>
                        </div>
                        <span className="px-2 py-0.5 rounded-full bg-[#ECFDF5] text-[#059669] font-semibold capitalize shrink-0">{l.status}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="kc-card p-6 space-y-2.5">
                <h2 className="text-sm font-bold text-[#111827]">Account security</h2>
                {!confirmDelete ? (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="text-xs font-semibold text-[#DC2626] hover:underline"
                  >
                    Delete account
                  </button>
                ) : (
                  <div className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] p-3 space-y-2">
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
      </main>

      <Footer />
    </div>
  );
}
