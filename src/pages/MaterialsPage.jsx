import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import PriceTrendBadge from '../components/PriceTrendBadge';
import { apiFetch } from '../lib/api';

export default function MaterialsPage() {
  const [materials, setMaterials] = useState([]);
  const [marketMeta, setMarketMeta] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [compareRange, setCompareRange] = useState('1d');
  const [compareDate, setCompareDate] = useState('');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All materials');
  const [region, setRegion] = useState('Bengaluru / Pune');
  const [availability, setAvailability] = useState('All sample listings');

  // Calculator state
  const [calcMatId, setCalcMatId] = useState('');
  const [grade, setGrade] = useState('Mixed PCB');
  const [weight, setWeight] = useState(5);
  const [unit, setUnit] = useState('Kilograms (kg)');

  const loadMaterials = (refresh = false, range = compareRange, date = compareDate) => {
    if (refresh) setRefreshing(true);
    const params = new URLSearchParams();
    if (refresh) params.set('refresh', '1');
    if (date) {
      params.set('compareDate', date);
    } else if (range) {
      params.set('range', range);
    }
    apiFetch(`/materials?${params.toString()}`)
      .then((d) => {
        const list = d.materials || [];
        setMaterials(list);
        setMarketMeta(d.market_meta || null);
        if (!calcMatId) {
          const pcb = list.find((m) => m.name.toLowerCase().includes('circuit')) || list[0];
          if (pcb) setCalcMatId(String(pcb.id));
        }
      })
      .finally(() => setRefreshing(false));
  };

  useEffect(() => {
    loadMaterials(false, compareRange, compareDate);
    const timer = setInterval(() => {
      if (!document.hidden) loadMaterials(false, compareRange, compareDate);
    }, 60000);
    return () => clearInterval(timer);
  }, [compareRange, compareDate]);

  const categories = ['All materials', ...Array.from(new Set(materials.map((m) => m.category)))];

  const filtered = materials.filter((m) => {
    const matchCat = category === 'All materials' || m.category === category;
    const matchQuery =
      !query.trim() ||
      m.name.toLowerCase().includes(query.toLowerCase()) ||
      m.category.toLowerCase().includes(query.toLowerCase());
    return matchCat && matchQuery;
  });

  const activeMat = materials.find((m) => String(m.id) === String(calcMatId)) || materials[0];
  const minTotal = activeMat ? Math.round(activeMat.min_price * weight) : 900;
  const maxTotal = activeMat ? Math.round(activeMat.max_price * weight) : 1750;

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
              Know your material. Understand its value.
            </h1>
            <p className="mt-1.5 text-xs text-[#6B7280]">
              Price Board &amp; Calculator · Live Turso Data · Last updated 2026
            </p>
          </div>

          {/* Lavender Notice (Image 5) */}
          <div className="rounded-xl bg-[#F5F3FF] border border-[#E4DFFB] p-4">
            <div className="text-xs font-bold text-[#111827]">Indicative prices · not a guaranteed buying offer</div>
            <p className="text-[11px] text-[#4B5563] mt-0.5">
              Source: Illustrative price sheet synced with Turso. Availability and final grade require recycler assessment at handover.
            </p>
          </div>

          {/* 4 Filter Boxes (Image 5) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="kc-card p-3.5">
              <div className="text-[10px] font-semibold text-[#6B7280] mb-1">Search materials</div>
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by material or category"
                className="w-full text-xs text-[#111827] focus:outline-none"
              />
            </div>
            <div className="kc-card p-3.5">
              <div className="text-[10px] font-semibold text-[#6B7280] mb-1">Category</div>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full text-xs font-medium text-[#111827] focus:outline-none bg-transparent"
              >
                {categories.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className="kc-card p-3.5">
              <div className="text-[10px] font-semibold text-[#6B7280] mb-1">Region</div>
              <input
                type="text"
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                className="w-full text-xs font-medium text-[#111827] focus:outline-none"
              />
            </div>
            <div className="kc-card p-3.5">
              <div className="text-[10px] font-semibold text-[#6B7280] mb-1">Availability</div>
              <select
                value={availability}
                onChange={(e) => setAvailability(e.target.value)}
                className="w-full text-xs font-medium text-[#111827] focus:outline-none bg-transparent"
              >
                <option>All sample listings</option>
                <option>Doorstep Pickup</option>
                <option>Hub Dropoff</option>
              </select>
            </div>
          </div>

          {/* Material Price Board Table (Image 5) */}
          <div className="kc-card p-6">
            <div className="mb-4">
              <h2 className="text-base font-bold text-[#111827]">Material price board</h2>
              <p className="text-[11px] text-[#6B7280] mt-0.5">
                Unit: INR per kilogram / piece · Region: {region}
              </p>
            </div>

            <div className="rounded-xl border border-[#ECEAF5] overflow-hidden">
              <div className="grid grid-cols-12 bg-[#F6F4FF] px-4 py-2.5 text-[11px] font-bold text-[#6B7280]">
                <div className="col-span-4">Material</div>
                <div className="col-span-8">Category / Indicative range / Live Trend</div>
              </div>
              {filtered.map((m) => (
                <div
                  key={m.id}
                  onClick={() => setCalcMatId(String(m.id))}
                  className="grid grid-cols-12 px-4 py-3.5 text-xs border-t border-[#ECEAF5] items-center cursor-pointer hover:bg-[#FAFAFC]"
                >
                  <div className="col-span-4 font-bold text-[#111827]">{m.name}</div>
                  <div className="col-span-8 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-[#4B5563]">
                        {m.category} ·{' '}
                        <span
                          className={`font-bold ${
                            m.trend === 'up'
                              ? 'text-[#059669]'
                              : m.trend === 'down'
                              ? 'text-[#DC2626]'
                              : 'text-[#111827]'
                          }`}
                        >
                          ₹{m.min_price}–₹{m.max_price}/{m.unit}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#6B7280]">
                        {m.prev_min_price != null ? (
                          <span>Yesterday: ₹{m.prev_min_price}–₹{m.prev_max_price}</span>
                        ) : (
                          <span className="text-[#6C47FF] font-medium">Indicative · Click to calculate</span>
                        )}
                      </div>
                    </div>
                    <PriceTrendBadge changePercent={m.change_percent} trend={m.trend} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Bottom 2-Col Calculator (Image 5) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-5 kc-card p-6 bg-[#F6F4FF] border-[#E5E2F3] space-y-4">
              <h2 className="text-base font-bold text-[#111827]">Calculate your indicative value</h2>
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-white rounded-xl p-3 border border-[#E5E2F3]">
                  <div className="text-[10px] text-[#6B7280]">Material</div>
                  <select
                    value={calcMatId}
                    onChange={(e) => setCalcMatId(e.target.value)}
                    className="w-full text-xs font-semibold text-[#111827] mt-1 focus:outline-none bg-transparent"
                  >
                    {materials.map((m) => (
                      <option key={m.id} value={m.id}>{m.name}</option>
                    ))}
                  </select>
                </div>
                <div className="bg-white rounded-xl p-3 border border-[#E5E2F3]">
                  <div className="text-[10px] text-[#6B7280]">Grade</div>
                  <input
                    value={grade}
                    onChange={(e) => setGrade(e.target.value)}
                    className="w-full text-xs font-semibold text-[#111827] mt-1 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="bg-white rounded-xl p-3 border border-[#E5E2F3]">
                  <div className="text-[10px] text-[#6B7280]">Weight</div>
                  <input
                    type="number"
                    min="1"
                    value={weight}
                    onChange={(e) => setWeight(Math.max(1, Number(e.target.value) || 1))}
                    className="w-full text-xs font-semibold text-[#111827] mt-1 focus:outline-none"
                  />
                </div>
                <div className="bg-white rounded-xl p-3 border border-[#E5E2F3]">
                  <div className="text-[10px] text-[#6B7280]">Unit</div>
                  <select
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    className="w-full text-xs font-semibold text-[#111827] mt-1 focus:outline-none bg-transparent"
                  >
                    <option>Kilograms (kg)</option>
                    <option>Pieces / Units</option>
                  </select>
                </div>
              </div>

              <div className="bg-white rounded-xl p-3 border border-[#E5E2F3]">
                <div className="text-[10px] text-[#6B7280]">Region</div>
                <input
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  className="w-full text-xs font-semibold text-[#111827] mt-1 focus:outline-none"
                />
              </div>
            </div>

            <div className="lg:col-span-7 kc-card p-6 space-y-4">
              <div className="text-xs font-bold text-[#111827]">Your sample estimate</div>
              <div className="text-[11px] font-semibold text-[#059669]">• Estimate ready</div>
              <div className="text-4xl font-extrabold text-[#111827]">
                ₹{minTotal.toLocaleString()}–₹{maxTotal.toLocaleString()}
              </div>

              <div className="space-y-2 text-xs pt-2">
                <div>
                  <div className="text-[#6B7280]">Calculation</div>
                  <div className="font-bold text-[#111827]">
                    {weight} {activeMat?.unit || 'kg'} × ₹{activeMat?.min_price}–₹{activeMat?.max_price}/{activeMat?.unit || 'kg'}
                  </div>
                </div>
                <div>
                  <div className="text-[#6B7280]">Minimum</div>
                  <div className="font-bold text-[#111827]">{weight} × ₹{activeMat?.min_price} = ₹{minTotal.toLocaleString()}</div>
                </div>
                <div>
                  <div className="text-[#6B7280]">Maximum</div>
                  <div className="font-bold text-[#111827]">{weight} × ₹{activeMat?.max_price} = ₹{maxTotal.toLocaleString()}</div>
                </div>
              </div>

              <div className="rounded-xl bg-[#FEF9E7] border border-[#FDE68A] p-4">
                <div className="text-xs font-bold text-[#92400E]">Final assessment may differ</div>
                <p className="text-[11px] text-[#78350F] mt-0.5">
                  Grade, contamination, location and current demand affect the agreed unit price. Confirm the actual weight and quote before handover.
                </p>
              </div>

              <Link to="/find-recyclers" className="kc-btn-primary !text-xs">
                Find a suitable recycler
              </Link>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
