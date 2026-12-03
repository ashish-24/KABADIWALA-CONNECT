import React from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, BatteryCharging, Leaf, ShieldCheck } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';

export function BatteryTrayGraphic() {
  return (
    <div className="rounded-3xl bg-gradient-to-br from-[#EAE8F5] via-[#E3E1F2] to-[#DCD9EE] p-8 flex items-center justify-center min-h-[260px]">
      <div className="relative bg-[#F5F4F8] rounded-2xl p-6 shadow-lg border border-white/80 flex items-center gap-5 max-w-sm w-full justify-center">
        <div className="w-14 h-14 rounded-2xl bg-[#D1FAE5] border border-[#6EE7B7] flex items-center justify-center shadow-sm -rotate-6">
          <ShieldCheck className="w-8 h-8 text-[#059669]" />
        </div>
        <div className="w-24 h-12 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#6C47FF] shadow-md flex items-center justify-center text-white -rotate-12">
          <BatteryCharging className="w-6 h-6" />
        </div>
        <div className="flex flex-col gap-2">
          <div className="w-10 h-10 rounded-xl bg-[#FEE2E2] border border-[#FCA5A5] flex items-center justify-center">
            <AlertTriangle className="w-5 h-5 text-[#EF4444]" />
          </div>
          <div className="w-10 h-10 rounded-xl bg-[#D1FAE5] flex items-center justify-center">
            <Leaf className="w-5 h-5 text-[#10B981]" />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function SafetyGuidePage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFC]">
      <Navbar />

      <main className="flex-1 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-[11px] font-bold uppercase tracking-widest text-[#6C47FF]">
            EXPLORE THE CIRCULAR ECONOMY
          </div>
          <h1 className="mt-2 text-3xl sm:text-4xl font-extrabold text-[#111827] tracking-tight">
            Batteries &amp; e-waste: keep it intact.
          </h1>
          <p className="mt-2 text-xs text-[#6B7280]">
            Safety guide · 5 min read · General awareness
          </p>

          <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left column: Graphic + 4 guide sections (Image 1) */}
            <div className="lg:col-span-8 space-y-8">
              <BatteryTrayGraphic />

              <section id="before">
                <h2 className="text-xl font-extrabold text-[#111827]">Before you store or move anything</h2>
                <p className="mt-2 text-sm text-[#4B5563] leading-relaxed">
                  Do not open a battery, break a display, cut into a sealed electronic component or expose internal chemicals. Keep items away from children, heat, moisture and combustible material.
                </p>
              </section>

              <section id="separate">
                <h2 className="text-xl font-extrabold text-[#111827]">Separate, label and ask</h2>
                <p className="mt-2 text-sm text-[#4B5563] leading-relaxed">
                  Keep different materials in separate stable containers. Record what you know about the item without guessing its composition. Ask a recycler whether it accepts that category and how it should be transported.
                </p>
              </section>

              <section id="damaged">
                <h2 className="text-xl font-extrabold text-[#111827]">If something looks damaged</h2>
                <p className="mt-2 text-sm text-[#4B5563] leading-relaxed">
                  Swelling, heat, leakage, smoke or an unusual smell are reasons to stop. Move yourself and others away. Do not improvise treatment or transport; seek local emergency or qualified hazardous-waste guidance.
                </p>
              </section>

              <section id="handover">
                <h2 className="text-xl font-extrabold text-[#111827]">At the handover</h2>
                <p className="mt-2 text-sm text-[#4B5563] leading-relaxed">
                  Use the agreed location and business hours. Ask the recycler to assess the material. Confirm measured weight and the final unit price before agreeing a digital record. Report any mismatch through the dispute route.
                </p>
              </section>
            </div>

            {/* Right column: In this guide + Yellow warning box (Image 1) */}
            <div className="lg:col-span-4 space-y-4 sticky top-24">
              <div className="kc-card p-6 bg-[#F6F4FF] border-[#E5E2F3]">
                <h3 className="text-sm font-bold text-[#111827]">In this guide</h3>
                <ul className="mt-3 space-y-1.5 text-xs text-[#4B5563]">
                  <li><a href="#before" className="hover:text-[#6C47FF]">Before handling</a></li>
                  <li><a href="#separate" className="hover:text-[#6C47FF]">Separate and store</a></li>
                  <li><a href="#damaged" className="hover:text-[#6C47FF]">Damaged items</a></li>
                  <li><a href="#handover" className="hover:text-[#6C47FF]">Safe handover</a></li>
                </ul>
                <Link to="/safety" className="mt-5 kc-btn-outline !text-xs !py-2">
                  Back to Safety Guide
                </Link>
              </div>

              <div className="rounded-2xl bg-[#FEF9E7] border border-[#FDE68A] p-5">
                <div className="text-xs font-bold text-[#92400E]">Images cannot diagnose a hazard</div>
                <p className="mt-1 text-[11px] text-[#78350F] leading-relaxed">
                  The scanner demo cannot tell you whether an item is safe. It does not identify exact chemical composition or battery condition.
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
