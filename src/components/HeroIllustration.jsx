import React from 'react';
import { Recycle, CheckCircle2, Cpu, Leaf } from 'lucide-react';

export default function HeroIllustration({ compact = false }) {
  return (
    <div className={`relative rounded-3xl bg-gradient-to-br from-[#F3EFFF] via-[#EDE9FE] to-[#E2F8F0] border border-[#E4DFFB] overflow-hidden ${compact ? 'p-6' : 'p-8 sm:p-10'}`}>
      {/* Top right verification badge */}
      <div className="flex justify-end mb-4">
        <div className="inline-flex items-center gap-2 bg-white/95 backdrop-blur px-3 py-1.5 rounded-full shadow-sm border border-[#E5E7EB] text-[11px] font-semibold text-[#111827]">
          <CheckCircle2 className="w-3.5 h-3.5 text-[#10B981]" />
          <span>Verified Recycler Match</span>
        </div>
      </div>

      {/* Center phone & scrap elements */}
      <div className="relative flex items-center justify-center py-6">
        {/* Copper coil graphic */}
        <div className="absolute left-2 sm:left-6 bottom-6 w-20 h-20 rounded-full border-[6px] border-[#C87D55] bg-[#E8B18E]/30 shadow-inner flex items-center justify-center">
          <div className="w-10 h-10 rounded-full border-4 border-[#B86942]" />
        </div>

        {/* Circuit board graphic */}
        <div className="absolute right-3 sm:right-8 bottom-3 w-20 h-14 rounded-xl bg-[#059669] border-2 border-[#34D399] shadow-md flex items-center justify-center rotate-6">
          <Cpu className="w-7 h-7 text-[#D1FAE5]" />
        </div>

        {/* Floating green leaves */}
        <div className="absolute left-8 top-2 w-9 h-9 rounded-full bg-[#D1FAE5] flex items-center justify-center -rotate-12 shadow-sm">
          <Leaf className="w-4 h-4 text-[#059669]" />
        </div>

        {/* Smartphone mockup */}
        <div className="relative z-10 w-44 sm:w-48 h-64 rounded-[28px] bg-white border-[5px] border-[#E5E7EB] shadow-[0_20px_50px_rgba(108,71,255,0.18)] flex flex-col items-center justify-center p-4 -rotate-3">
          <div className="w-16 h-16 rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] flex items-center justify-center mb-3">
            <Recycle className="w-9 h-9 text-[#10B981]" />
          </div>
          <div className="text-xs font-bold text-[#111827]">Digital Scale</div>
          <div className="text-[10px] text-[#6B7280] mt-0.5">Live UPI Settlement</div>
          <div className="mt-4 w-full space-y-1.5">
            <div className="h-2 rounded-full bg-[#F3F4F6] w-full" />
            <div className="h-2 rounded-full bg-[#EDE9FE] w-3/4 mx-auto" />
          </div>
        </div>
      </div>

      {/* Floating Estimated Value card (bottom-left, matching Image 1) */}
      <div className="relative z-20 mt-2 sm:max-w-[230px] bg-white rounded-2xl p-4 shadow-[0_12px_32px_rgba(17,24,39,0.08)] border border-[#ECEAF5]">
        <div className="text-[10px] font-semibold uppercase tracking-wider text-[#6B7280]">Estimated Value</div>
        <div className="text-[11px] text-[#6C47FF] font-semibold mt-0.5">Circuit Boards · Copper · Al</div>
        <div className="text-2xl font-extrabold text-[#111827] mt-1 tracking-tight">₹1,450–₹1,750</div>
        <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-[#059669] font-medium">
          <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]" />
          <span>Weighed & settled at handover</span>
        </div>
      </div>
    </div>
  );
}
