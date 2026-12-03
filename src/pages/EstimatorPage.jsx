import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Camera, Plus, Trash2, Leaf, ArrowRight } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { apiFetch } from '../lib/api';

export default function EstimatorPage() {
  const [searchParams] = useSearchParams();
  const initialMat = searchParams.get('material') || '';

  const [materials, setMaterials] = useState([]);
  const [selectedId, setSelectedId] = useState(initialMat);
  const [qty, setQty] = useState(5);
  const [condition, setCondition] = useState('clean');
  const [bag, setBag] = useState([]);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [photoGuess, setPhotoGuess] = useState(null);

  useEffect(() => {
    apiFetch('/materials').then((d) => {
      const list = d.materials || [];
      setMaterials(list);
      if (!selectedId && list.length) setSelectedId(String(list[0].id));
    });
  }, []);

  const activeMat = materials.find((m) => String(m.id) === String(selectedId)) || materials[0];
  const mult = condition === 'sorted' ? 1.08 : condition === 'mixed' ? 0.92 : 1;
  const singleMin = activeMat ? Math.round(activeMat.min_price * qty * mult) : 0;
  const singleMax = activeMat ? Math.round(activeMat.max_price * qty * mult) : 0;
  const singleCo2 = activeMat ? Number((activeMat.co2_per_kg * qty).toFixed(1)) : 0;

  const addToBag = () => {
    if (!activeMat) return;
    setBag((prev) => [
      ...prev,
      {
        uid: Date.now(),
        name: activeMat.name,
        qty: Number(qty),
        unit: activeMat.unit,
        condition,
        min: singleMin,
        max: singleMax,
        co2: singleCo2,
      },
    ]);
  };

  const totalMin = bag.reduce((s, i) => s + i.min, 0) || singleMin;
  const totalMax = bag.reduce((s, i) => s + i.max, 0) || singleMax;
  const totalCo2 = (bag.length ? bag.reduce((s, i) => s + i.co2, 0) : singleCo2).toFixed(1);

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoPreview(URL.createObjectURL(file));
    setPhotoGuess({ name: 'Copper Wire / Mixed E-Waste', range: '₹180–₹500 / kg', confidence: '92%' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFC]">
      <Navbar />

      <section className="bg-white border-b border-[#ECEAF5] py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-[11px] font-bold uppercase tracking-widest text-[#6C47FF]">PRICE ESTIMATOR</div>
          <h1 className="mt-2 text-3xl sm:text-4xl font-extrabold text-[#111827] tracking-tight">
            Less guesswork. More clarity.
          </h1>
          <p className="mt-2 text-sm text-[#6B7280] max-w-2xl">
            Build a multi-material scrap estimate bag or upload a scrap photo to preview your expected payout and CO₂ impact.
          </p>
        </div>
      </section>

      <section className="py-12 flex-1">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-6">
            <div className="kc-card p-6 sm:p-8 space-y-4">
              <h2 className="text-base font-bold text-[#111827]">Add Material to Estimate</h2>
              <div>
                <label className="block text-xs font-semibold text-[#374151] mb-1.5">Material</label>
                <select className="kc-input" value={selectedId} onChange={(e) => setSelectedId(e.target.value)}>
                  {materials.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} (₹{m.min_price}–₹{m.max_price}/{m.unit})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#374151] mb-1.5">
                    Quantity ({activeMat?.unit || 'kg'})
                  </label>
                  <input
                    type="number"
                    min="1"
                    className="kc-input"
                    value={qty}
                    onChange={(e) => setQty(Math.max(1, Number(e.target.value) || 1))}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#374151] mb-1.5">Condition</label>
                  <select className="kc-input" value={condition} onChange={(e) => setCondition(e.target.value)}>
                    <option value="sorted">Pre-sorted & Clean (+8%)</option>
                    <option value="clean">Standard Dry Scrap</option>
                    <option value="mixed">Mixed / Unsorted (-8%)</option>
                  </select>
                </div>
              </div>
              <div className="flex items-center justify-between pt-2">
                <div className="text-sm font-bold text-[#111827]">
                  Item Estimate: <span className="text-[#6C47FF]">₹{singleMin}–₹{singleMax}</span>
                </div>
                <button type="button" onClick={addToBag} className="kc-btn-outline !text-xs">
                  <Plus className="w-3.5 h-3.5" /> Add to Estimate Bag
                </button>
              </div>
            </div>

            {/* Photo Classifier */}
            <div className="kc-card p-6 bg-[#ECFDF5]/50 border-[#D1FAE5] flex flex-col sm:flex-row items-center justify-between gap-4">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#059669]">PHOTO IDENTIFIER</div>
                <h3 className="text-sm font-bold text-[#111827] mt-1">Not sure what it is? Upload a photo.</h3>
                {photoGuess && (
                  <p className="text-xs text-[#047857] mt-1 font-semibold">
                    {photoGuess.name} · {photoGuess.range} ({photoGuess.confidence} match)
                  </p>
                )}
              </div>
              <label className="kc-btn-primary !text-xs cursor-pointer shrink-0">
                <Camera className="w-4 h-4" />
                {photoPreview ? 'Change Photo' : 'Upload Photo'}
                <input type="file" accept="image/*" className="hidden" onChange={handlePhotoUpload} />
              </label>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="kc-card p-6 sm:p-8 sticky top-24">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#6C47FF]">TOTAL ESTIMATE</div>
              <div className="text-4xl font-extrabold text-[#111827] mt-2">
                ₹{totalMin.toLocaleString()}–₹{totalMax.toLocaleString()}
              </div>
              <div className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#059669]">
                <Leaf className="w-4 h-4" />
                ≈ {totalCo2} kg CO₂ emissions prevented
              </div>

              {bag.length > 0 && (
                <div className="mt-5 pt-4 border-t border-[#ECEAF5] space-y-2.5">
                  {bag.map((item) => (
                    <div key={item.uid} className="flex items-center justify-between text-xs bg-[#FAFAFC] p-2.5 rounded-lg">
                      <div>
                        <span className="font-bold text-[#111827]">{item.name}</span>
                        <span className="text-[#6B7280] ml-1.5">({item.qty} {item.unit})</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-[#6C47FF]">₹{item.min}–₹{item.max}</span>
                        <button onClick={() => setBag((b) => b.filter((x) => x.uid !== item.uid))} className="text-red-500">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <Link to="/auth?mode=register&role=collector" className="mt-6 w-full kc-btn-primary py-3">
                Book Doorstep Pickup <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
