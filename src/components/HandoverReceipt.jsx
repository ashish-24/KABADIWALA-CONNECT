import React from 'react';
import { CheckCircle2, Download, Leaf, Printer, ShieldCheck } from 'lucide-react';
import { BrandLogo } from './Navbar';

function buildDownloadHtml(tx, sellerName) {
  const co2 = (Number(tx.weight || 0) * 2.8).toFixed(1);
  const totalFormatted = Number(tx.total || 0).toLocaleString('en-IN');
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Receipt ${tx.id} — Kabadiwala Connect</title>
  <style>
    * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    body { font-family: 'Segoe UI', Arial, sans-serif; background: #f3f4f6; color: #111827; padding: 32px; margin: 0; }
    .sheet { max-width: 720px; margin: 0 auto; background: #fff; border: 1px solid #d1d5db; border-radius: 14px; overflow: hidden; box-shadow: 0 10px 30px rgba(17,24,39,0.08); }
    .bar { height: 6px; background: linear-gradient(90deg, #6C47FF, #059669); }
    .inner { padding: 32px; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #f3f4f6; padding-bottom: 20px; }
    .brand { display: flex; align-items: center; gap: 12px; }
    .logo { width: 42px; height: 42px; border-radius: 10px; background: #6C47FF; display: flex; align-items: center; justify-content: center; }
    .doc-title { text-align: right; }
    .doc-title h1 { margin: 0; font-size: 16px; letter-spacing: 0.08em; color: #111827; }
    .doc-title p { margin: 4px 0 0; font-size: 12px; color: #6b7280; }
    .status { display: inline-block; margin-top: 6px; background: #ecfdf5; color: #047857; border: 1px solid #a7f3d0; padding: 3px 10px; border-radius: 999px; font-size: 11px; font-weight: 700; }
    .parties { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin: 22px 0; }
    .pbox { background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 10px; padding: 14px; font-size: 12px; }
    .plabel { font-size: 10px; text-transform: uppercase; letter-spacing: 0.06em; color: #6b7280; font-weight: 700; }
    .pname { font-size: 14px; font-weight: 700; color: #111827; margin-top: 4px; }
    table { width: 100%; border-collapse: collapse; margin: 20px 0; font-size: 13px; }
    th { background: #f5f3ff; color: #4b5563; font-size: 11px; text-transform: uppercase; letter-spacing: 0.04em; text-align: left; padding: 10px 12px; border-top: 1px solid #e4dffb; border-bottom: 1px solid #e4dffb; }
    td { padding: 12px; border-bottom: 1px solid #f3f4f6; }
    .num { text-align: right; }
    .summary { display: flex; justify-content: space-between; align-items: center; background: #f5f3ff; border: 1px solid #ddd6fe; border-radius: 12px; padding: 16px 20px; margin: 18px 0; }
    .sigs { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin: 22px 0 18px; font-size: 11px; color: #4b5563; }
    .sigbox { border-top: 1px dashed #d1d5db; padding-top: 8px; }
    .rules { background: #ecfdf5; border: 1px solid #a7f3d0; border-radius: 10px; padding: 14px; font-size: 11px; color: #065f46; line-height: 1.55; }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="bar"></div>
    <div class="inner">
      <div class="header">
        <div class="brand">
          <div class="logo">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M7 19H4.815a1.83 1.83 0 0 1-1.57-.881 1.785 1.785 0 0 1-.004-1.784L7.196 9.5"/>
              <path d="M11 19h8.203a1.83 1.83 0 0 0 1.556-.89 1.784 1.784 0 0 0 0-1.775l-1.226-2.12"/>
              <path d="m14 16-3 3 3 3"/><path d="M8.293 13.596 7.196 9.5 3.1 10.598"/>
              <path d="m9.344 5.811 1.093-1.892A1.83 1.83 0 0 1 11.985 3a1.784 1.784 0 0 1 1.546.888l3.943 6.843"/>
              <path d="m13.378 9.633 4.096 1.098 1.097-4.096"/>
            </svg>
          </div>
          <div>
            <div style="font-weight:800;font-size:18px;letter-spacing:-0.02em;">kabadiwala <span style="color:#6C47FF;font-size:11px;letter-spacing:0.15em;display:block;">CONNECT</span></div>
            <div style="font-size:11px;color:#6b7280;margin-top:2px;">Digital Scrap &amp; E-Waste Handover Ledger</div>
          </div>
        </div>
        <div class="doc-title">
          <h1>HANDOVER RECEIPT</h1>
          <p>No: <strong>${tx.id}</strong> · ${tx.date}</p>
          <span class="status">✓ PAID &amp; COMPLETED</span>
        </div>
      </div>

      <div class="parties">
        <div class="pbox">
          <div class="plabel">From (Seller / Collector)</div>
          <div class="pname">${sellerName}</div>
          <div style="color:#6b7280;margin-top:2px;">Verified Platform Member</div>
        </div>
        <div class="pbox">
          <div class="plabel">To (Authorized Recycler / Hub)</div>
          <div class="pname">${tx.recycler}</div>
          <div style="color:#6b7280;margin-top:2px;">Scheduled Slot: ${tx.time}</div>
        </div>
      </div>

      <table>
        <thead>
          <tr>
            <th>Material Description</th>
            <th class="num">Measured Weight</th>
            <th class="num">Unit Rate</th>
            <th class="num">Amount</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>${tx.material}</strong><br/><span style="font-size:11px;color:#6b7280;">Calibrated digital scale verified</span></td>
            <td class="num">${tx.weight} kg</td>
            <td class="num">₹${tx.rate}/kg</td>
            <td class="num"><strong>₹${totalFormatted}</strong></td>
          </tr>
          <tr>
            <td colspan="3" style="color:#6b7280;font-size:12px;">Platform Fee (Zero Commission)</td>
            <td class="num" style="color:#059669;font-weight:700;">₹0</td>
          </tr>
        </tbody>
      </table>

      <div class="summary">
        <div>
          <div style="font-size:13px;font-weight:700;">Total Settled Amount</div>
          <div style="font-size:11px;color:#6b7280;">Paid via ${tx.paymentMethod || 'UPI / Digital Settlement'} · ≈ ${co2} kg CO₂ prevented</div>
        </div>
        <div style="font-size:28px;font-weight:800;color:#6C47FF;">₹${totalFormatted}</div>
      </div>

      <div class="sigs">
        <div class="sigbox"><strong>Scale &amp; Quality Confirmed</strong><br/>Verified by ${tx.recycler}</div>
        <div class="sigbox"><strong>Payout Acknowledged</strong><br/>Digital Ledger ID: ${tx.id}</div>
      </div>

      <div class="rules">
        <strong>Safety &amp; Government Compliance Notice:</strong><br/>
        • <strong>Safety:</strong> Store batteries, sharp metals, and electronics intact in dry, non-conductive containers; never crush or burn e-waste.<br/>
        • <strong>CPCB E-Waste Rules:</strong> Recorded in alignment with <em>E-Waste (Management) Rules, 2022</em> (1st–3rd Amendments, 2023–2024), <em>Environmental Compensation (EC) Guidelines</em>, and <em>Solar PV Waste Handling Guidelines</em> (eprewaste.cpcb.gov.in).
      </div>
    </div>
  </div>
</body>
</html>`;
}

export default function HandoverReceipt({ tx, sellerName = 'Collector', onBack = null }) {
  if (!tx) return null;
  const co2Saved = (Number(tx.weight || 0) * 2.8).toFixed(1);
  const totalFormatted = Number(tx.total || 0).toLocaleString('en-IN');

  const handleDownload = () => {
    const html = buildDownloadHtml(tx, sellerName);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Kabadiwala-Receipt-${tx.id}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div id="kc-printable-receipt" className="max-w-3xl bg-white rounded-2xl border border-[#D1D5DB] shadow-md overflow-hidden">
      {/* Top Official Accent Bar */}
      <div className="h-1.5 bg-[#6C47FF] bg-gradient-to-r from-[#6C47FF] to-[#059669]" />

      <div className="p-6 sm:p-8 space-y-6">
        {/* Letterhead */}
        <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b-2 border-[#F3F4F6]">
          <div>
            <BrandLogo to="#" />
            <p className="mt-2 text-[11px] text-[#6B7280]">
              Digital Scrap &amp; E-Waste Handover Ledger · CPCB Aligned
            </p>
          </div>
          <div className="text-left sm:text-right">
            <div className="text-sm font-extrabold tracking-wider text-[#111827]">
              HANDOVER RECEIPT
            </div>
            <div className="text-xs text-[#6B7280] mt-0.5">
              No: <strong className="text-[#111827]">{tx.id}</strong> · {tx.date}
            </div>
            <span className="mt-1.5 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-[#047857] text-[11px] font-bold">
              <CheckCircle2 className="w-3 h-3" />
              PAID &amp; {String(tx.status || 'COMPLETED').toUpperCase()}
            </span>
          </div>
        </div>

        {/* Seller & Recycler Parties */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="rounded-xl bg-[#F9FAFB] border border-[#E5E7EB] p-3.5">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#6B7280]">
              From (Seller / Collector)
            </div>
            <div className="text-sm font-bold text-[#111827] mt-1">{sellerName}</div>
            <div className="text-[11px] text-[#6B7280] mt-0.5">Verified Platform Member</div>
          </div>
          <div className="rounded-xl bg-[#F9FAFB] border border-[#E5E7EB] p-3.5">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#6B7280]">
              To (Authorized Recycler / Hub)
            </div>
            <div className="text-sm font-bold text-[#111827] mt-1">{tx.recycler}</div>
            <div className="text-[11px] text-[#6B7280] mt-0.5">Time Slot: {tx.time}</div>
          </div>
        </div>

        {/* Itemized Invoice Table */}
        <div className="rounded-xl border border-[#E5E7EB] overflow-hidden">
          <table className="w-full text-xs">
            <thead className="bg-[#F5F3FF] border-b border-[#E4DFFB] text-[10px] font-bold uppercase tracking-wider text-[#4B5563]">
              <tr>
                <th className="text-left px-4 py-2.5">Material Description</th>
                <th className="text-right px-4 py-2.5">Weight</th>
                <th className="text-right px-4 py-2.5">Rate</th>
                <th className="text-right px-4 py-2.5">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3F4F6]">
              <tr>
                <td className="px-4 py-3">
                  <div className="font-bold text-[#111827]">{tx.material}</div>
                  <div className="text-[11px] text-[#6B7280]">Calibrated digital scale verified</div>
                </td>
                <td className="px-4 py-3 text-right font-medium text-[#111827]">{tx.weight} kg</td>
                <td className="px-4 py-3 text-right font-medium text-[#111827]">₹{tx.rate}/kg</td>
                <td className="px-4 py-3 text-right font-bold text-[#111827]">₹{totalFormatted}</td>
              </tr>
              <tr className="bg-[#FAFAFC]">
                <td colSpan={3} className="px-4 py-2 text-[#6B7280]">
                  Platform Service Fee (Zero Commission)
                </td>
                <td className="px-4 py-2 text-right font-bold text-[#059669]">₹0</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Total & Eco-Impact Box */}
        <div className="rounded-xl bg-[#F5F3FF] border border-[#DDD6FE] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-sm font-bold text-[#111827]">Total Settled Amount</div>
            <div className="text-[11px] text-[#4B5563] mt-0.5 flex flex-wrap items-center gap-2">
              <span>Paid via {tx.paymentMethod || 'UPI / Digital Settlement'}</span>
              <span>·</span>
              <span className="inline-flex items-center gap-1 font-semibold text-[#059669]">
                <Leaf className="w-3.5 h-3.5" />
                ≈ {co2Saved} kg CO₂ prevented
              </span>
            </div>
          </div>
          <div className="text-3xl font-extrabold text-[#6C47FF]">₹{totalFormatted}</div>
        </div>

        {/* Verification & Sign-off Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 text-[11px] text-[#4B5563]">
          <div className="border-t border-dashed border-[#D1D5DB] pt-2">
            <div className="font-bold text-[#111827]">Scale &amp; Quality Confirmed</div>
            <div>Verified by {tx.recycler}</div>
          </div>
          <div className="border-t border-dashed border-[#D1D5DB] pt-2 sm:text-right">
            <div className="font-bold text-[#111827]">Authorized Digital E-Receipt</div>
            <div>Ledger Ref: {tx.id}</div>
          </div>
        </div>

        {/* Safety & CPCB Government Rules Footer */}
        <div className="rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] p-4 space-y-1.5 text-[11px] text-[#065F46] leading-relaxed">
          <div className="flex items-center gap-1.5 font-bold text-[#047857]">
            <ShieldCheck className="w-4 h-4" />
            Safety &amp; Government Compliance Notice
          </div>
          <p>
            <strong>Safety:</strong> Store batteries, sharp metals, and electronics intact in dry, non-conductive containers; never crush or burn e-waste.
          </p>
          <p>
            <strong>CPCB Govt Rules:</strong> Recorded in alignment with <em>E-Waste (Management) Rules, 2022</em> (1st–3rd Amendments, 2023–2024), <em>Environmental Compensation (EC) Guidelines</em>, and <em>Solar PV Waste Handling Guidelines</em> (<span className="underline">eprewaste.cpcb.gov.in</span>).
          </p>
        </div>

        {/* Print / Download Actions */}
        <div className="flex flex-wrap gap-3 pt-1 print:hidden">
          <button type="button" onClick={() => window.print()} className="kc-btn-primary !text-xs">
            <Printer className="w-4 h-4" />
            Print / Save PDF
          </button>
          <button type="button" onClick={handleDownload} className="kc-btn-outline !text-xs">
            <Download className="w-4 h-4" />
            Download Receipt
          </button>
          {onBack && (
            <button type="button" onClick={onBack} className="kc-btn-outline !text-xs">
              Back
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
