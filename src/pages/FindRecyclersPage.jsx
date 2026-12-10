import React, { Suspense, lazy, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { LocateFixed, MapPin, Navigation, Search } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { apiFetch } from '../lib/api';

const RecyclerMap3D = lazy(() => import('../components/RecyclerMap3D'));

const QUICK_CITIES = [
  { label: 'Bengaluru', lat: 12.9716, lng: 77.5946 },
  { label: 'Mumbai', lat: 19.076, lng: 72.8777 },
  { label: 'Delhi', lat: 28.6139, lng: 77.209 },
  { label: 'Hyderabad', lat: 17.385, lng: 78.4867 },
  { label: 'Chennai', lat: 13.0827, lng: 80.2707 },
  { label: 'Pune', lat: 18.5204, lng: 73.8567 },
  { label: 'Kolkata', lat: 22.5726, lng: 88.3639 },
  { label: 'Jaipur', lat: 26.9124, lng: 75.7873 },
];

function haversineKm(lat1, lng1, lat2, lng2) {
  const toRad = (v) => (v * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export default function FindRecyclersPage() {
  const [recyclers, setRecyclers] = useState([]);
  const [locationInput, setLocationInput] = useState('');
  const [userLocation, setUserLocation] = useState(null); // { lat, lng, label }
  const [radiusKm, setRadiusKm] = useState(100);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState('');
  const [matFilter, setMatFilter] = useState('All materials');
  const [hoursFilter, setHoursFilter] = useState('All handover options · Any time');
  const [selectedId, setSelectedId] = useState(null);

  useEffect(() => {
    apiFetch('/recyclers')
      .then((d) => {
        // Only approved (verified) recyclers
        const approved = (d.recyclers || []).filter((r) => r.verified_status === 'verified');
        setRecyclers(approved);
      })
      .catch(() => {});
  }, []);

  const requestGpsLocation = () => {
    if (!navigator.geolocation) {
      setLocationError('Geolocation is not supported by your browser. Please enter your city or pincode.');
      return;
    }
    setLocating(true);
    setLocationError('');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        let label = 'Your Current Location';
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`
          );
          const data = await res.json();
          const addr = data?.address || {};
          const area = addr.suburb || addr.city || addr.town || addr.state_district || addr.state;
          if (area) label = `${area} (GPS)`;
        } catch {
          // Keep default label
        }
        setUserLocation({ lat, lng, label });
        setLocationInput(label);
        setSelectedId(null);
        setLocating(false);
      },
      () => {
        setLocating(false);
        setLocationError('Location permission denied. Please enter your city or pincode below.');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleSearchLocation = async (e) => {
    e.preventDefault();
    const q = locationInput.trim();
    if (!q) return;
    setLocating(true);
    setLocationError('');
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&countrycodes=in&limit=1&q=${encodeURIComponent(q)}`
      );
      const data = await res.json();
      if (data && data.length > 0) {
        const place = data[0];
        setUserLocation({
          lat: parseFloat(place.lat),
          lng: parseFloat(place.lon),
          label: place.display_name.split(',').slice(0, 2).join(', '),
        });
        setSelectedId(null);
        setLocating(false);
        return;
      }
    } catch {
      // Fallback to local recycler dataset match
    }

    const ql = q.toLowerCase();
    const localMatch = recyclers.find(
      (r) =>
        r.lat != null &&
        r.lng != null &&
        (r.city?.toLowerCase().includes(ql) ||
          r.state?.toLowerCase().includes(ql) ||
          r.pincode?.includes(q) ||
          r.address?.toLowerCase().includes(ql))
    );
    if (localMatch) {
      setUserLocation({
        lat: Number(localMatch.lat),
        lng: Number(localMatch.lng),
        label: `${localMatch.city}, ${localMatch.state}`,
      });
      setSelectedId(null);
    } else {
      setLocationError(`Could not find "${q}" in India. Try a city name or 6-digit pincode.`);
    }
    setLocating(false);
  };

  const nearbyRecyclers = userLocation
    ? recyclers
        .filter((r) => r.lat != null && r.lng != null)
        .map((r) => ({
          ...r,
          distanceKm: haversineKm(userLocation.lat, userLocation.lng, Number(r.lat), Number(r.lng)),
        }))
        .filter((r) => {
          const matchRadius = r.distanceKm <= radiusKm;
          const matchMat =
            matFilter === 'All materials' ||
            r.materials_accepted?.toLowerCase().includes(matFilter.toLowerCase());
          return matchRadius && matchMat;
        })
        .sort((a, b) => a.distanceKm - b.distanceKm)
    : [];

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFC]">
      <Navbar />

      <main className="flex-1 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-widest text-[#6C47FF]">
              EXPLORE THE CIRCULAR ECONOMY
            </div>
            <h1 className="mt-2 text-3xl sm:text-4xl font-extrabold text-[#111827] tracking-tight">
              Find your recycling connection.
            </h1>
            <p className="mt-1.5 text-xs text-[#6B7280]">
              Verified businesses and service areas. Compare material fit before requesting a quote.
            </p>
          </div>

          {/* Location Prompt & Nearby Filter Bar */}
          <div className="kc-card p-5 border-[#E4DFFB] bg-gradient-to-br from-white to-[#F5F3FF]/50 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <div className="text-xs font-bold text-[#111827] flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-[#6C47FF]" />
                  {userLocation
                    ? `Showing approved recyclers near ${userLocation.label}`
                    : 'Enter or share your location to see nearby approved recyclers'}
                </div>
                <p className="text-[11px] text-[#6B7280] mt-0.5">
                  Only SPCB/PCC approved recyclers within your selected distance are shown.
                </p>
              </div>
              <button
                type="button"
                onClick={requestGpsLocation}
                disabled={locating}
                className="kc-btn-primary !text-xs !py-2.5 !px-4 shrink-0 inline-flex items-center gap-2"
              >
                <LocateFixed className="w-3.5 h-3.5" />
                {locating ? 'Locating…' : 'Use my current location'}
              </button>
            </div>

            <form onSubmit={handleSearchLocation} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="lg:col-span-2 flex items-center bg-white rounded-xl border border-[#E5E7EB] px-3 py-2 focus-within:border-[#6C47FF]">
                <Search className="w-4 h-4 text-[#9CA3AF] mr-2 shrink-0" />
                <input
                  type="text"
                  value={locationInput}
                  onChange={(e) => setLocationInput(e.target.value)}
                  placeholder="Enter your city, area, or 6-digit pincode…"
                  className="w-full text-xs font-medium text-[#111827] focus:outline-none bg-transparent"
                />
                <button
                  type="submit"
                  disabled={locating}
                  className="ml-2 text-[11px] font-bold text-[#6C47FF] hover:underline shrink-0"
                >
                  Find
                </button>
              </div>

              <div className="bg-white rounded-xl border border-[#E5E7EB] px-3 py-2">
                <div className="text-[10px] font-semibold text-[#6B7280]">Nearby radius</div>
                <select
                  value={radiusKm}
                  onChange={(e) => {
                    setRadiusKm(Number(e.target.value));
                    setSelectedId(null);
                  }}
                  className="w-full text-xs font-medium text-[#111827] focus:outline-none bg-transparent"
                >
                  <option value={25}>Within 25 km</option>
                  <option value={50}>Within 50 km</option>
                  <option value={100}>Within 100 km</option>
                  <option value={250}>Within 250 km</option>
                  <option value={500}>Within 500 km</option>
                </select>
              </div>

              <div className="bg-white rounded-xl border border-[#E5E7EB] px-3 py-2">
                <div className="text-[10px] font-semibold text-[#6B7280]">Material</div>
                <select
                  value={matFilter}
                  onChange={(e) => setMatFilter(e.target.value)}
                  className="w-full text-xs font-medium text-[#111827] focus:outline-none bg-transparent"
                >
                  <option>All materials</option>
                  <option>Circuit Boards</option>
                  <option>Copper</option>
                  <option>Aluminium</option>
                  <option>Plastic</option>
                  <option>Paper</option>
                  <option>Batteries</option>
                </select>
              </div>
            </form>

            {locationError && (
              <div className="text-xs font-medium text-[#DC2626] bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-3 py-2">
                {locationError}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-[11px] font-semibold text-[#6B7280]">Quick cities:</span>
              {QUICK_CITIES.map((c) => (
                <button
                  key={c.label}
                  type="button"
                  onClick={() => {
                    setUserLocation({ lat: c.lat, lng: c.lng, label: c.label });
                    setLocationInput(c.label);
                    setLocationError('');
                    setSelectedId(null);
                  }}
                  className={`text-[11px] font-semibold px-2.5 py-1 rounded-full border transition-colors ${
                    userLocation?.label === c.label
                      ? 'bg-[#6C47FF] text-white border-[#6C47FF]'
                      : 'bg-white text-[#374151] border-[#E5E7EB] hover:border-[#6C47FF]'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          {/* Profiles + 3D Map Split */}
          {!userLocation ? (
            <div className="kc-card p-10 text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-[#F5F3FF] text-[#6C47FF] flex items-center justify-center mx-auto">
                <Navigation className="w-6 h-6" />
              </div>
              <h2 className="text-lg font-bold text-[#111827]">Share your location to view nearby recyclers</h2>
              <p className="text-xs text-[#6B7280] max-w-md mx-auto leading-relaxed">
                We only display SPCB/PCC approved recyclers near your location. Click &ldquo;Use my current location&rdquo; or search your city/pincode above.
              </p>
              <button
                type="button"
                onClick={requestGpsLocation}
                className="kc-btn-primary !text-xs inline-flex items-center gap-2"
              >
                <LocateFixed className="w-4 h-4" />
                Allow Location Access
              </button>
            </div>
          ) : (
            <div>
              <h2 className="text-base font-bold text-[#111827] mb-4">
                {nearbyRecyclers.length} approved recycler{nearbyRecyclers.length === 1 ? '' : 's'} within {radiusKm} km of {userLocation.label}
              </h2>
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-5 space-y-4">
                  {nearbyRecyclers.length === 0 && (
                    <div className="kc-card p-6 text-center space-y-3">
                      <p className="text-xs text-[#6B7280]">
                        No approved recyclers found within {radiusKm} km of {userLocation.label}.
                      </p>
                      {radiusKm < 500 && (
                        <button
                          type="button"
                          onClick={() => setRadiusKm(radiusKm < 250 ? 250 : 500)}
                          className="kc-btn-outline !text-xs !py-2"
                        >
                          Expand search to {radiusKm < 250 ? 250 : 500} km
                        </button>
                      )}
                    </div>
                  )}
                  {nearbyRecyclers.map((rec) => {
                    const isSelected = String(rec.id) === String(selectedId);
                    return (
                      <div
                        key={rec.id}
                        onClick={() => setSelectedId(rec.id)}
                        className={`kc-card p-5 cursor-pointer transition-all ${
                          isSelected ? 'border-[#6C47FF] ring-2 ring-[#6C47FF]/15 bg-[#F5F3FF]/40' : ''
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-base font-bold text-[#111827]">{rec.business_name || rec.name}</h3>
                          <span className="shrink-0 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#ECFDF5] text-[#059669]">
                            {rec.distanceKm.toFixed(1)} km away
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 mt-1">
                          <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0]">
                            ✓ Authorized Recycler
                          </span>
                          {rec.auth_license && (
                            <span className="text-[10px] font-semibold text-[#4B5563]">
                              {rec.auth_license}
                            </span>
                          )}
                          {rec.capacity_mta > 0 && (
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#F5F3FF] text-[#6C47FF]">
                              {rec.capacity_mta} MTA capacity
                            </span>
                          )}
                        </div>
                        {rec.address && (
                          <p className="text-xs text-[#374151] mt-2 leading-relaxed">
                            {rec.address}{rec.state ? `, ${rec.state}` : ''}
                          </p>
                        )}
                        <p className="text-xs text-[#6B7280] mt-1.5">
                          {rec.city}{rec.state ? `, ${rec.state}` : ''} ({rec.pincode}) · {rec.materials_accepted}
                        </p>
                        <p className="text-[11px] text-[#6B7280] mt-1">
                          Mon–Sat · 09:00–18:00 · Pickup &amp; dropoff
                        </p>
                        <Link
                          to={`/find-recyclers/${rec.id}`}
                          onClick={(e) => e.stopPropagation()}
                          className="mt-4 kc-btn-outline !text-xs !py-2"
                        >
                          View details
                        </Link>
                      </div>
                    );
                  })}
                </div>

                <div className="lg:col-span-7 space-y-6">
                  <Suspense
                    fallback={
                      <div className="kc-card h-[430px] flex items-center justify-center text-xs font-semibold text-[#6B7280]">
                        Loading interactive 3D map…
                      </div>
                    }
                  >
                    <RecyclerMap3D
                      recyclers={nearbyRecyclers}
                      selectedRecyclerId={selectedId}
                      onSelectRecycler={(r) => setSelectedId(r.id)}
                      externalUserCoords={[userLocation.lng, userLocation.lat]}
                      heightClass="h-[430px]"
                    />
                  </Suspense>

                  <div className="kc-card p-6">
                    <h3 className="text-sm font-bold text-[#111827]">Choose a suitable business</h3>
                    <p className="text-xs text-[#6B7280] mt-1.5 leading-relaxed">
                      Confirm accepted material, business hours and handling capability. Never send exact private addresses until a handover is agreed.
                    </p>
                    <Link to="/safety/guide" className="mt-3 inline-block text-xs font-semibold text-[#6C47FF] hover:underline">
                      Read safe handover tips
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
