import React from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Box,
  Cpu,
  ExternalLink,
  FileCheck2,
  Flame,
  Handshake,
  ShieldCheck,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { BatteryTrayGraphic } from './SafetyGuidePage';

const SAFETY_CARDS = [
  {
    icon: AlertCircle,
    title: 'Batteries need extra care',
    desc: 'Keep intact. Do not puncture, crush, open or charge a damaged battery.',
    to: '/safety/guide#before',
  },
  {
    icon: Cpu,
    title: 'E-waste is not general waste',
    desc: 'Keep devices dry and separate from household waste. Ask a suitable recycler.',
    to: '/safety/guide#separate',
  },
  {
    icon: Box,
    title: 'Store materials thoughtfully',
    desc: 'Use stable containers, avoid sharp edges and separate material categories.',
    to: '/safety/guide#separate',
  },
  {
    icon: Flame,
    title: 'Never burn or dismantle',
    desc: 'Do not burn cables, break screens or attempt chemical metal extraction.',
    to: '/safety/guide#before',
  },
  {
    icon: ShieldCheck,
    title: 'Know when to stop',
    desc: 'For heat, swelling, leaks or fumes: move away and seek local emergency guidance.',
    to: '/safety/guide#damaged',
  },
  {
    icon: Handshake,
    title: 'Agree a safe handover',
    desc: 'Choose an agreed location and time. Confirm actual weights and prices.',
    to: '/safety/guide#handover',
  },
];

const CPCB_EWASTE_RULES = [
  {
    num: '1',
    title: 'E-Waste (Management) Rules, 2022',
    desc: 'Establishes Extended Producer Responsibility (EPR), digital EPR certificates, and mandatory registration on the CPCB portal for producers, recyclers, and refurbishers.',
  },
  {
    num: '2',
    title: 'E-Waste First Amendment Rules, 2023',
    desc: 'Clarifies EPR compliance timelines, solar PV module provisions, and transitional registration rules for authorized stakeholders.',
  },
  {
    num: '3',
    title: 'E-Waste Second Amendment Rules, 2023',
    desc: 'Refines refurbishment certificate rules, material recovery targets, and reporting obligations under the CPCB EPR framework.',
  },
  {
    num: '4',
    title: 'E-Waste Third Amendment Rules, 2024',
    desc: 'Updates EPR certificate exchange norms, environmental compensation triggers, and regulatory oversight for e-waste processing.',
  },
  {
    num: '5',
    title: 'Environmental Compensation (EC) Guidelines under E-Waste (Management) Rules, 2022 and amendment thereof',
    desc: 'Defines penalties and environmental compensation for non-compliance, unregistered operations, or unmet EPR recycling targets.',
  },
  {
    num: '6',
    title: 'Guidelines for Storage and Handling of Waste Solar Photo-Voltaic Modules or Panels or Cells under E-Waste (Management) Rules, 2022',
    desc: 'Specifies safe storage, weatherproof containment, and authorized handover procedures for end-of-life solar PV modules, panels, and cells.',
  },
];

export default function SafetyPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFC]">
      <Navbar />

      <main className="flex-1 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-[11px] font-bold uppercase tracking-widest text-[#6C47FF]">
            EXPLORE THE CIRCULAR ECONOMY
          </div>
          <h1 className="mt-2 text-3xl sm:text-4xl font-extrabold text-[#111827] tracking-tight">
            A safer next step for every material.
          </h1>
          <p className="mt-1.5 text-xs text-[#6B7280]">
            Safety &amp; Education · Practical awareness, not a professional hazard assessment
          </p>

          {/* Hero Split (Image 6) */}
          <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6">
              <div className="text-[11px] font-bold uppercase tracking-widest text-[#6C47FF]">
                HANDLE LESS. UNDERSTAND MORE.
              </div>
              <h2 className="mt-2 text-2xl sm:text-3xl font-extrabold text-[#111827] tracking-tight">
                You do not need to dismantle it to recycle it.
              </h2>
              <p className="mt-3 text-sm text-[#4B5563] leading-relaxed">
                Keep electronic items and batteries intact. Match the material with a suitable recycler and ask about handling requirements before you move it.
              </p>
              <Link to="/safety/guide" className="mt-6 kc-btn-primary !text-xs">
                Read: Battery &amp; e-waste handling
              </Link>
            </div>
            <div className="lg:col-span-6">
              <BatteryTrayGraphic />
            </div>
          </div>

          {/* 6-Card Grid (Image 6) */}
          <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {SAFETY_CARDS.map((card) => {
              const Icon = card.icon;
              return (
                <div key={card.title} className="kc-card p-6 flex flex-col justify-between">
                  <div>
                    <div className="w-8 h-8 rounded-lg bg-[#F5F3FF] text-[#6C47FF] flex items-center justify-center mb-4">
                      <Icon className="w-4 h-4" />
                    </div>
                    <h3 className="text-sm font-bold text-[#111827]">{card.title}</h3>
                    <p className="mt-2 text-xs text-[#6B7280] leading-relaxed">{card.desc}</p>
                  </div>
                  <Link to={card.to} className="mt-5 text-xs font-semibold text-[#6C47FF] hover:underline">
                    Read guide
                  </Link>
                </div>
              );
            })}
          </div>

          {/* CPCB E-Waste Rules & Guidelines */}
          <div id="ewaste-rules" className="mt-12 kc-card p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-[#ECEAF5]">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-widest text-[#059669]">
                  CPCB REGULATORY FRAMEWORK
                </div>
                <h2 className="mt-1 text-xl font-extrabold text-[#111827]">
                  E-Waste (Management) Rules &amp; Official Guidelines
                </h2>
              </div>
              <a
                href="https://eprewaste.cpcb.gov.in/#/"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-xs font-bold text-[#047857] hover:bg-[#D1FAE5] self-start sm:self-auto"
              >
                <FileCheck2 className="w-4 h-4" />
                CPCB EPR Portal
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>

            <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
              {CPCB_EWASTE_RULES.map((rule) => (
                <div
                  key={rule.num}
                  className="rounded-xl border border-[#ECEAF5] bg-[#FAFAFC] p-4 flex items-start gap-3"
                >
                  <span className="w-7 h-7 rounded-lg bg-[#6C47FF] text-white text-xs font-bold flex items-center justify-center shrink-0">
                    {rule.num}
                  </span>
                  <div>
                    <h3 className="text-xs font-bold text-[#111827] leading-snug">{rule.title}</h3>
                    <p className="mt-1 text-[11px] text-[#4B5563] leading-relaxed">{rule.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Bottom Coral/Red Alert Banner (Image 6) */}
          <div className="mt-10 rounded-2xl bg-[#FEF2F2] border border-[#FECACA] p-5">
            <div className="text-xs font-bold text-[#991B1B]">Urgent risk? Stop handling.</div>
            <p className="mt-1 text-[11px] text-[#7F1D1D] leading-relaxed">
              Keep people away from smoke, heat, leaking chemicals or damaged electrical items. Contact local emergency services or a qualified hazardous-waste professional. Do not rely on a photo scanner for safety decisions.
            </p>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
