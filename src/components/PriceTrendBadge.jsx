import React from 'react';

export default function PriceTrendBadge({ changePercent = 0, trend = 'flat' }) {
  const num = Number(changePercent || 0);
  const absFormatted = `${num > 0 ? '+' : ''}${num.toFixed(1)}%`;

  if (trend === 'up') {
    return (
      <span
        title="Price increased vs yesterday"
        className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#ECFDF5] text-[#059669]"
      >
        ▲ {absFormatted}
      </span>
    );
  }

  if (trend === 'down') {
    return (
      <span
        title="Price decreased vs yesterday"
        className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#FEF2F2] text-[#DC2626]"
      >
        ▼ {absFormatted}
      </span>
    );
  }

  return (
    <span
      title="Price unchanged"
      className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#F3F4F6] text-[#6B7280]"
    >
      0.0%
    </span>
  );
}
