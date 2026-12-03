import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Check, Cpu, Plug, Users } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';

const SAMPLE_RECORDS = [
  { date: '22 Oct', code: 'KC-TX-1043', detail: 'Copper Cables · 1 kg', pts: '+10' },
  { date: '18 Oct', code: 'KC-TX-1042', detail: 'Circuit Boards · 5 kg', pts: '+50' },
  { date: '16 Oct', code: 'KC-TX-1041', detail: 'Aluminium · 3.5 kg', pts: '+35' },
];

export default function EcoImpactPage() {
  const [page, setPage] = useState(1);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFC]">
      <Navbar />

      <main className="flex-1 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-widest text-[#6C47FF]">
              EXPLORE THE CIRCULAR ECONOMY
            </div>
            <h1 className="mt-2 text-3xl sm:text-4xl font-extrabold text-[#111827] tracking-tight">
              Progress you can actually point to.
            </h1>
            <p className="mt-1.5 text-xs text-[#6B7280]">
              Impact &amp; Rewards · Asha Deshmukh&apos;s recorded demo activity
            </p>
          </div>

          {/* 3 Top KPI Cards (Image 2) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="kc-card p-6 bg-[#ECFDF5]/70 border-[#A7F3D0]">
              <div className="text-xs text-[#047857] font-medium">Materials handed over</div>
              <div className="text-3xl font-extrabold text-[#111827] mt-1">9.5 kg</div>
              <div className="text-[11px] text-[#059669] mt-1">Only completed demo records</div>
            </div>
            <div className="kc-card p-6">
              <div className="text-xs text-[#6B7280] font-medium">Completed transactions</div>
              <div className="text-3xl font-extrabold text-[#111827] mt-1">3</div>
              <div className="text-[11px] text-[#6B7280] mt-1">16, 18 and 22 October 2026</div>
            </div>
            <div className="kc-card p-6">
              <div className="text-xs text-[#6B7280] font-medium">Eco-points balance</div>
              <div className="text-3xl font-extrabold text-[#111827] mt-1">95</div>
              <div className="text-[11px] text-[#6B7280] mt-1">10 points per recorded kg · no cash value</div>
            </div>
          </div>

          {/* 2-Column Milestone & Meaning (Image 2) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 kc-card p-6 bg-[#F6F4FF] border-[#E5E2F3]">
              <div className="text-xs font-bold text-[#111827]">Next milestone: 10 kg</div>
              <div className="text-2xl font-extrabold text-[#111827] mt-2">9.5 / 10 kg</div>
              <div className="mt-3 h-2.5 w-full rounded-full bg-[#E4DFFB] overflow-hidden">
                <div className="h-full bg-[#6C47FF] rounded-full" style={{ width: '95%' }} />
              </div>
              <p className="mt-2.5 text-[11px] text-[#6B7280]">
                0.5 kg to your next material milestone. Queued handovers do not count.
              </p>
              <Link to="/find-recyclers" className="mt-4 kc-btn-primary !text-xs !py-2">
                Find a suitable recycler
              </Link>
            </div>

            <div className="lg:col-span-7 kc-card p-6">
              <h2 className="text-sm font-bold text-[#111827]">What this impact means</h2>
              <p className="mt-2 text-xs text-[#6B7280] leading-relaxed">
                We report recorded material weight and participation, not unverified environmental savings. No CO₂, trees or water estimates are included because documented conversion factors are not available.
              </p>
              <div className="mt-4 space-y-2.5 text-xs">
                <div className="flex justify-between border-b border-[#F3F4F6] pb-2">
                  <span className="text-[#4B5563]">Circuit Boards</span>
                  <span className="font-bold text-[#111827]">5 kg</span>
                </div>
                <div className="flex justify-between border-b border-[#F3F4F6] pb-2">
                  <span className="text-[#4B5563]">Copper Cables</span>
                  <span className="font-bold text-[#111827]">1 kg</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#4B5563]">Aluminium</span>
                  <span className="font-bold text-[#111827]">3.5 kg</span>
                </div>
              </div>
            </div>
          </div>

          {/* Little milestones, lasting habits (5 cards, Image 2) */}
          <div>
            <h2 className="text-xl font-extrabold text-[#111827] mb-4">Little milestones, lasting habits.</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {[
                { icon: Check, title: 'First Recycle', sub: '• Earned · 16 Oct', earned: true },
                { icon: Plug, title: 'Copper Collector', sub: '• Earned · 22 Oct', earned: true },
                { icon: Cpu, title: 'E-Waste Champion', sub: '• In progress · 5 / 20 kg', earned: false },
                { icon: Calendar, title: 'Consistent Recycler', sub: '• In progress · 1 / 3 months', earned: false },
                { icon: Users, title: 'Green Community Hero', sub: '• Locked · community goal not reached', earned: false },
              ].map((b) => {
                const Icon = b.icon;
                return (
                  <div key={b.title} className="kc-card p-4">
                    <Icon className={`w-4 h-4 mb-3 ${b.earned ? 'text-[#059669]' : 'text-[#6B7280]'}`} />
                    <div className="text-xs font-bold text-[#111827]">{b.title}</div>
                    <div className={`text-[11px] mt-1 ${b.earned ? 'text-[#059669] font-medium' : 'text-[#6B7280]'}`}>
                      {b.sub}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Points history table (Image 2) */}
          <div className="kc-card p-6">
            <h2 className="text-sm font-bold text-[#111827] mb-4">Points history · sample records</h2>
            <div className="rounded-xl overflow-hidden border border-[#ECEAF5]">
              <div className="grid grid-cols-12 bg-[#F6F4FF] px-4 py-2.5 text-[11px] font-bold text-[#6B7280]">
                <div className="col-span-4">Record</div>
                <div className="col-span-8">Material / Recorded weight / Points</div>
              </div>
              {SAMPLE_RECORDS.map((row) => (
                <div key={row.code} className="grid grid-cols-12 px-4 py-3 text-xs border-t border-[#ECEAF5] items-center">
                  <div className="col-span-4 font-bold text-[#111827]">
                    {row.date} · {row.code}
                  </div>
                  <div className="col-span-8">
                    <div className="text-[#4B5563]">{row.detail}</div>
                    <div className="text-[#6C47FF] font-bold">{row.pts}</div>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-3 flex items-center gap-3 text-[11px] text-[#6B7280]">
              <span>Showing 3 sample records</span>
              <button onClick={() => setPage(1)} className="hover:text-[#111827]">Previous</button>
              <span className="px-2 py-0.5 rounded bg-[#F5F3FF] text-[#6C47FF] font-bold">{page}</span>
              <button onClick={() => setPage(1)} className="hover:text-[#111827]">Next</button>
            </div>
          </div>

          {/* Bottom Mint Banner (Image 2) */}
          <div className="rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] p-4">
            <div className="text-xs font-bold text-[#047857]">Community participation, honestly counted</div>
            <p className="text-[11px] text-[#065F46] mt-0.5">
              This demo shows one collector and one recycler across three completed records. Community-wide totals require a connected, deduplicated database.
            </p>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
