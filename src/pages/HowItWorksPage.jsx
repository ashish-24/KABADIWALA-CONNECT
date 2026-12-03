import React from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import HeroIllustration from '../components/HeroIllustration';

const JOURNEY_STEPS = [
  { step: 'Identify a material', action: 'Select a category or review a demo scan', next: 'Choose the most suitable material' },
  { step: 'Estimate value', action: 'Add weight, grade and region', next: 'See a minimum and maximum' },
  { step: 'Connect with a recycler', action: 'Review details and request a handover', next: 'Recycler proposes a quote and schedule' },
  { step: 'Confirm and record', action: 'Agree measured weight and final price', next: 'Both parties confirm; Turso saves a record' },
];

export default function HowItWorksPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFC]">
      <Navbar />

      <main className="flex-1 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-widest text-[#6C47FF]">
              EXPLORE THE CIRCULAR ECONOMY
            </div>
            <h1 className="mt-2 text-3xl sm:text-4xl font-extrabold text-[#111827] tracking-tight">
              A stronger recycling chain starts with people.
            </h1>
            <p className="mt-1.5 text-xs text-[#6B7280]">About Kabadiwala Connect</p>
          </div>

          {/* Hero Split (Image 7) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6 space-y-5">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#111827] tracking-tight">
                Make the informal collector part of the formal story.
              </h2>
              <p className="text-sm text-[#4B5563] leading-relaxed">
                Collectors bring local knowledge, daily effort and valuable material back into circulation. Kabadiwala Connect gives that work better visibility: clearer price references, suitable recycler connections and a shared digital record.
              </p>

              <div className="rounded-2xl bg-[#F5F3FF] border border-[#E4DFFB] p-5">
                <div className="text-xs font-bold text-[#111827]">What this project is</div>
                <p className="text-[11px] text-[#4B5563] mt-1 leading-relaxed">
                  A full-stack circular recycling platform connecting collectors, households, verified recyclers, and administrators.
                </p>
              </div>

              <Link to="/auth?mode=register" className="kc-btn-primary !text-xs">
                Choose your role
              </Link>
            </div>

            <div className="lg:col-span-6">
              <HeroIllustration compact />
            </div>
          </div>

          {/* Three Workspaces (Image 7) */}
          <div>
            <h2 className="text-2xl font-extrabold text-[#111827] mb-5">
              One shared journey. Three different workspaces.
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="kc-card p-6">
                <h3 className="text-sm font-bold text-[#111827]">Collector</h3>
                <p className="mt-2 text-xs text-[#6B7280] leading-relaxed">
                  Identify materials, compare estimates and keep a reliable handover record.
                </p>
              </div>
              <div className="kc-card p-6">
                <h3 className="text-sm font-bold text-[#111827]">Recycler</h3>
                <p className="mt-2 text-xs text-[#6B7280] leading-relaxed">
                  Review incoming requests, quote transparently and manage received materials.
                </p>
              </div>
              <div className="kc-card p-6">
                <h3 className="text-sm font-bold text-[#111827]">Admin</h3>
                <p className="mt-2 text-xs text-[#6B7280] leading-relaxed">
                  Review accounts, maintain indicative prices and audit sensitive changes.
                </p>
              </div>
            </div>
          </div>

          {/* From identification to a shared record table (Image 7) */}
          <div className="kc-card p-6">
            <h2 className="text-base font-bold text-[#111827] mb-4">From identification to a shared record</h2>
            <div className="rounded-xl border border-[#ECEAF5] overflow-hidden">
              <div className="grid grid-cols-12 bg-[#F6F4FF] px-4 py-2.5 text-[11px] font-bold text-[#6B7280]">
                <div className="col-span-4">Step</div>
                <div className="col-span-8">Your action / What happens next</div>
              </div>
              {JOURNEY_STEPS.map((row) => (
                <div key={row.step} className="grid grid-cols-12 px-4 py-3.5 text-xs border-t border-[#ECEAF5] items-center">
                  <div className="col-span-4 font-bold text-[#111827]">{row.step}</div>
                  <div className="col-span-8">
                    <div className="text-[#4B5563]">{row.action}</div>
                    <div className="text-[#6C47FF] font-medium">{row.next}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Bottom Mint Banner (Image 7) */}
          <div className="rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] p-4">
            <div className="text-xs font-bold text-[#047857]">Built for a gradual transition</div>
            <p className="text-[11px] text-[#065F46] mt-0.5">
              Manual area entry, multilingual options and clear handover records support access for every collector and recycler.
            </p>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
