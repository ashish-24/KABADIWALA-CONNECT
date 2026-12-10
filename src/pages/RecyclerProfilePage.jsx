import React, { Suspense, lazy, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Building2 } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { apiFetch } from '../lib/api';

const RecyclerMap3D = lazy(() => import('../components/RecyclerMap3D'));

export default function RecyclerProfilePage() {
  const { id } = useParams();
  const [recyclers, setRecyclers] = useState([]);

  useEffect(() => {
    apiFetch('/recyclers').then((d) => setRecyclers(d.recyclers || [])).catch(() => {});
  }, []);

  const recycler =
    recyclers.find((r) => String(r.id) === String(id)) ||
    recyclers[0] || {
      id: 3,
      business_name: 'Pure Circular Materials',
      city: 'Bengaluru',
      pincode: '560038',
      materials_accepted: 'Circuit Boards · Copper Cables · Aluminium',
      verified_status: 'verified',
    };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFC]">
      <Navbar />

      <main className="flex-1 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-[11px] font-bold uppercase tracking-widest text-[#6C47FF]">
            EXPLORE THE CIRCULAR ECONOMY
          </div>
          <h1 className="mt-2 text-3xl sm:text-4xl font-extrabold text-[#111827] tracking-tight">
            {recycler.business_name || recycler.name}
          </h1>
          <p className="mt-1.5 text-xs text-[#6B7280]">
            Verified recycler profile · {recycler.city}{recycler.state ? `, ${recycler.state}` : ''} ({recycler.pincode}) · Business ID KC-R-0{recycler.id}
          </p>

          <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Column (Image 3) */}
            <div className="lg:col-span-6 space-y-6">
              <div className="kc-card p-6 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#F5F3FF] text-[#6C47FF] flex items-center justify-center">
                    <Building2 className="w-4 h-4" />
                  </div>
                  <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0]">
                    ✓ {recycler.verified_status === 'verified' ? 'Authorized Recycler' : 'Profile review pending'}
                  </span>
                  {recycler.auth_license && (
                    <span className="text-[11px] font-semibold text-[#4B5563]">
                      Licence: {recycler.auth_license}
                    </span>
                  )}
                </div>

                {recycler.address && (
                  <div className="rounded-xl bg-[#F5F3FF] border border-[#E4DFFB] p-3.5 text-xs text-[#374151]">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-[#6C47FF]">Registered Facility Address</div>
                    <div className="font-semibold text-[#111827] mt-1">
                      {recycler.address}{recycler.state ? `, ${recycler.state}` : ''} — {recycler.pincode}
                    </div>
                  </div>
                )}

                <div className="space-y-3 pt-2 text-xs">
                  {recycler.capacity_mta > 0 && (
                    <div>
                      <div className="text-[#6B7280]">Authorized E-Waste Capacity</div>
                      <div className="font-semibold text-[#111827] mt-0.5">{recycler.capacity_mta} MTA (Metric Tonnes per Annum)</div>
                    </div>
                  )}
                  <div>
                    <div className="text-[#6B7280]">Materials accepted</div>
                    <div className="font-semibold text-[#111827] mt-0.5">{recycler.materials_accepted}</div>
                  </div>
                  <div>
                    <div className="text-[#6B7280]">Business hours</div>
                    <div className="font-semibold text-[#111827] mt-0.5">Monday–Saturday, 09:00–18:00</div>
                  </div>
                  <div>
                    <div className="text-[#6B7280]">Service area</div>
                    <div className="font-semibold text-[#111827] mt-0.5">{recycler.city} &amp; nearby {recycler.pincode} areas</div>
                  </div>
                  <div>
                    <div className="text-[#6B7280]">Handover options</div>
                    <div className="font-semibold text-[#111827] mt-0.5">Pickup and dropoff by agreement</div>
                  </div>
                  <div>
                    <div className="text-[#6B7280]">Quote process</div>
                    <div className="font-semibold text-[#111827] mt-0.5">After grade, quantity and handling review</div>
                  </div>
                </div>

                <Link to="/auth?mode=register&role=collector" className="kc-btn-primary !text-xs">
                  Request a handover
                </Link>
              </div>

              <div className="kc-card p-6 space-y-4">
                <h2 className="text-base font-bold text-[#111827]">What to expect</h2>
                <p className="text-xs text-[#4B5563] leading-relaxed">
                  1. Share a material category and approximate weight. 2. Review the recycler&apos;s proposed quote and time. 3. Confirm measured weight and agreed price at handover. 4. Both parties confirm before a transaction is completed.
                </p>
                <div className="rounded-xl bg-[#FEF9E7] border border-[#FDE68A] p-4">
                  <div className="text-xs font-bold text-[#92400E]">A request is not a confirmed booking</div>
                  <p className="mt-1 text-[11px] text-[#78350F]">
                    Final quote and schedule require recycler acceptance. Do not travel until the handover is agreed.
                  </p>
                </div>
              </div>
            </div>

            {/* Right Column: 3D India Map + Price Reference Card (Image 3) */}
            <div className="lg:col-span-6 space-y-6">
              <Suspense
                fallback={
                  <div className="kc-card h-[340px] flex items-center justify-center text-xs font-semibold text-[#6B7280]">
                    Loading interactive 3D map…
                  </div>
                }
              >
                <RecyclerMap3D
                  recyclers={recyclers.length ? recyclers : [recycler]}
                  selectedRecyclerId={recycler.id}
                  heightClass="h-[340px]"
                />
              </Suspense>

              <div className="kc-card p-6">
                <div className="text-xs font-semibold text-[#6B7280]">Price reference · Circuit Boards</div>
                <div className="text-3xl font-extrabold text-[#111827] mt-1">₹180–₹350/kg</div>
                <p className="text-[11px] text-[#6B7280] mt-1.5">
                  Illustrative sheet v1 · {recycler.city} · Not a quote from this business.
                </p>
                <Link to="/materials" className="mt-4 kc-btn-outline !text-xs !py-2">
                  Calculate Value
                </Link>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
