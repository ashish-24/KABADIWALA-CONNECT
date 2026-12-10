import React, { useEffect, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import 'maplibre-gl/dist/maplibre-gl.css';
import { Layers, LocateFixed, MapPin, Navigation, Plus, Minus, Search, Route } from 'lucide-react';

maplibregl.setWorkerUrl(maplibreWorkerUrl);

const PINCODE_COORDS = {
  '560038': [77.6408, 12.9784], // Indiranagar, Bengaluru
  '560001': [77.6066, 12.9756], // MG Road, Bengaluru
  '560066': [77.7499, 12.9698], // Whitefield, Bengaluru
  '560034': [77.6245, 12.9352], // Koramangala, Bengaluru
};

const STYLES = {
  buildings3d: 'https://tiles.openfreemap.org/styles/liberty',
  googleRoad: {
    version: 8,
    sources: {
      'google-road': {
        type: 'raster',
        tiles: ['https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}'],
        tileSize: 256,
        attribution: 'Map data ©2026',
      },
    },
    layers: [{ id: 'google-road-layer', type: 'raster', source: 'google-road' }],
  },
  satellite: {
    version: 8,
    sources: {
      'google-hybrid': {
        type: 'raster',
        tiles: ['https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}'],
        tileSize: 256,
        attribution: 'Imagery ©2026',
      },
    },
    layers: [{ id: 'google-hybrid-layer', type: 'raster', source: 'google-hybrid' }],
  },
};

function getCoordsForRecycler(rec, idx) {
  if (rec.lat != null && rec.lng != null) {
    return [Number(rec.lng), Number(rec.lat)];
  }
  if (rec.pincode && PINCODE_COORDS[rec.pincode]) {
    return PINCODE_COORDS[rec.pincode];
  }
  const base = [77.6245, 12.9716];
  return [base[0] + (idx - 1) * 0.025, base[1] + ((idx % 2) - 0.5) * 0.02];
}

export default function RecyclerMap3D({
  recyclers = [],
  selectedRecyclerId = null,
  onSelectRecycler = null,
  externalUserCoords = null,
  heightClass = 'h-[480px]',
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef([]);
  const userMarkerRef = useRef(null);

  const [mapMode, setMapMode] = useState('googleRoad'); // 'googleRoad' | 'satellite'
  const [is3D, setIs3D] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [userCoords, setUserCoords] = useState(externalUserCoords || [77.6309, 12.9716]); // Default Bengaluru center
  const [routeInfo, setRouteInfo] = useState(null);
  const [mapError, setMapError] = useState(false);

  useEffect(() => {
    if (externalUserCoords && Array.isArray(externalUserCoords) && externalUserCoords.length === 2) {
      setUserCoords(externalUserCoords);
      setRouteInfo(null);
    }
  }, [externalUserCoords?.[0], externalUserCoords?.[1]]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    try {
      const map = new maplibregl.Map({
        container: containerRef.current,
        style: STYLES.googleRoad,
        center: [77.645, 12.968],
        zoom: 12.8,
        pitch: 55,
        bearing: -15,
        antialias: true,
      });

      mapRef.current = map;
    } catch {
      setMapError(true);
    }

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  // Draw real-time road route via free OSRM India routing
  const drawRoute = async (fromCoords, toCoords, label) => {
    const map = mapRef.current;
    if (!map) return;
    try {
      const url = `https://router.project-osrm.org/route/v1/driving/${fromCoords[0]},${fromCoords[1]};${toCoords[0]},${toCoords[1]}?overview=full&geometries=geojson`;
      const res = await fetch(url);
      const data = await res.json();
      const route = data.routes?.[0];
      if (!route) return;

      const km = (route.distance / 1000).toFixed(1);
      const mins = Math.max(1, Math.round(route.duration / 60));
      setRouteInfo({ km, mins, label });

      const geojson = {
        type: 'Feature',
        geometry: route.geometry,
      };

      const applySource = () => {
        if (map.getSource('osrm-route')) {
          map.getSource('osrm-route').setData(geojson);
        } else {
          map.addSource('osrm-route', { type: 'geojson', data: geojson });
          map.addLayer({
            id: 'osrm-route-line',
            type: 'line',
            source: 'osrm-route',
            layout: { 'line-join': 'round', 'line-cap': 'round' },
            paint: { 'line-color': '#1A73E8', 'line-width': 5, 'line-opacity': 0.88 },
          });
        }
      };

      if (map.isStyleLoaded()) applySource();
      else map.once('style.load', applySource);
    } catch {
      // Ignore routing network errors gracefully
    }
  };

  // Switch map layer style
  const changeMapMode = (mode) => {
    setMapMode(mode);
    if (mapRef.current) {
      mapRef.current.setStyle(STYLES[mode]);
    }
  };

  // Sync user location blue dot
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !userCoords) return;

    if (userMarkerRef.current) userMarkerRef.current.remove();
    const el = document.createElement('div');
    el.className = 'flex items-center justify-center';
    el.style.width = '28px';
    el.style.height = '28px';
    el.innerHTML = `
      <span class="absolute w-7 h-7 rounded-full bg-[#1A73E8]/25 animate-ping"></span>
      <span class="relative w-3.5 h-3.5 rounded-full bg-[#1A73E8] border-2 border-white shadow"></span>
    `;
    userMarkerRef.current = new maplibregl.Marker({ element: el, anchor: 'center' }).setLngLat(userCoords).addTo(map);
  }, [userCoords, mapMode]);

  // Sync recycler markers
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    recyclers.forEach((rec, idx) => {
      const coords = getCoordsForRecycler(rec, idx);
      const isSelected = String(rec.id) === String(selectedRecyclerId);
      const isVerified = rec.verified_status === 'verified';
      const pinColor = isSelected ? '#6C47FF' : isVerified ? '#EA4335' : '#F59E0B';

      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'group flex flex-col items-center focus:outline-none cursor-pointer';
      el.style.width = '30px';
      el.style.height = '38px';
      el.innerHTML = `
        <div class="pointer-events-none absolute bottom-full mb-1 px-2 py-0.5 rounded-md bg-white/95 shadow-md border border-black/10 text-[10px] font-bold text-[#111827] whitespace-nowrap ${
          isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
        } transition-opacity">
          ${rec.business_name || rec.name}
        </div>
        <svg width="30" height="38" viewBox="0 0 30 38" fill="none" class="drop-shadow-md transition-transform ${
          isSelected ? 'scale-125' : 'group-hover:scale-110'
        }">
          <path d="M15 0C6.716 0 0 6.716 0 15c0 10.5 15 23 15 23s15-12.5 15-23C30 6.716 23.284 0 15 0Z" fill="${pinColor}"/>
          <circle cx="15" cy="14" r="5.5" fill="white"/>
        </svg>
      `;

      const directionsUrl = `https://www.google.com/maps/dir/?api=1&origin=${userCoords[1]},${userCoords[0]}&destination=${coords[1]},${coords[0]}`;
      const popup = new maplibregl.Popup({ offset: 34, closeButton: true }).setHTML(`
        <div style="font-family: 'Plus Jakarta Sans', sans-serif; min-width: 220px; padding: 4px;">
          <div style="font-size: 10px; font-weight: 700; text-transform: uppercase; color: ${
            isVerified ? '#059669' : '#D97706'
          };">
            ${isVerified ? '✓ Authorized Recycler' : 'Pending Review'} · ${rec.pincode}
          </div>
          <div style="font-size: 14px; font-weight: 700; color: #111827; margin-top: 2px;">
            ${rec.business_name || rec.name}
          </div>
          ${rec.address ? `<div style="font-size: 11px; color: #6B7280; margin-top: 2px;">${rec.address}${rec.state ? `, ${rec.state}` : ''}</div>` : ''}
          ${rec.capacity_mta ? `<div style="font-size: 11px; color: #6C47FF; font-weight: 600; margin-top: 3px;">Authorized Capacity: ${rec.capacity_mta} MTA</div>` : ''}
          <div style="font-size: 11px; color: #4B5563; margin-top: 4px;">
            <strong>Accepts:</strong> ${rec.materials_accepted || 'All dry recyclables'}
          </div>
          <div style="margin-top: 8px; display: flex; gap: 6px;">
            <a href="${directionsUrl}" target="_blank" rel="noopener noreferrer"
               style="display:inline-flex;align-items:center;gap:4px;font-size:11px;font-weight:600;color:#1A73E8;text-decoration:none;background:#E8F0FE;padding:4px 8px;border-radius:6px;">
              Google Maps Directions ↗
            </a>
          </div>
        </div>
      `);

      el.addEventListener('click', () => {
        if (onSelectRecycler) onSelectRecycler(rec);
        drawRoute(userCoords, coords, rec.business_name || rec.name);
        map.flyTo({ center: coords, zoom: 14.8, pitch: is3D ? 58 : 0, bearing: -12, duration: 900 });
      });

      const marker = new maplibregl.Marker({ element: el, anchor: 'bottom' })
        .setLngLat(coords)
        .setPopup(popup)
        .addTo(map);

      if (isSelected) {
        marker.togglePopup();
        drawRoute(userCoords, coords, rec.business_name || rec.name);
        map.flyTo({ center: coords, zoom: 14.8, pitch: is3D ? 58 : 0, duration: 900 });
      }

      markersRef.current.push(marker);
    });

    if (!selectedRecyclerId && recyclers.length > 0) {
      if (recyclers.length === 1) {
        const c = getCoordsForRecycler(recyclers[0], 0);
        map.flyTo({ center: c, zoom: 12.5, pitch: is3D ? 45 : 0, duration: 800 });
      } else {
        const bounds = new maplibregl.LngLatBounds();
        recyclers.forEach((rec, idx) => bounds.extend(getCoordsForRecycler(rec, idx)));
        map.fitBounds(bounds, { padding: 50, maxZoom: 12.5, pitch: 0, bearing: 0, duration: 800 });
      }
    }
  }, [recyclers, selectedRecyclerId, is3D, mapMode, userCoords]);

  // Real-time India place/building/road search via OpenStreetMap Nominatim
  const handleIndiaSearch = async (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    setSearching(true);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&countrycodes=in&limit=5&q=${encodeURIComponent(q)}`
      );
      const data = await res.json();
      setSearchResults(data || []);
      if (data?.length > 0 && mapRef.current) {
        const first = data[0];
        const coords = [parseFloat(first.lon), parseFloat(first.lat)];
        setUserCoords(coords);
        mapRef.current.flyTo({ center: coords, zoom: 15, pitch: is3D ? 55 : 0, duration: 1000 });
      }
    } catch {
      setSearchResults([]);
    } finally {
      setSearching(false);
    }
  };

  const selectPlace = (place) => {
    const coords = [parseFloat(place.lon), parseFloat(place.lat)];
    setUserCoords(coords);
    setSearchResults([]);
    setSearchQuery(place.display_name.split(',')[0]);
    mapRef.current?.flyTo({ center: coords, zoom: 15.2, pitch: is3D ? 55 : 0, duration: 900 });
  };

  const locateMe = () => {
    if (!navigator.geolocation || !mapRef.current) return;
    navigator.geolocation.getCurrentPosition((pos) => {
      const coords = [pos.coords.longitude, pos.coords.latitude];
      setUserCoords(coords);
      mapRef.current?.flyTo({ center: coords, zoom: 15, pitch: is3D ? 55 : 0, duration: 900 });
    });
  };

  const toggle3D = () => {
    const next = !is3D;
    setIs3D(next);
    mapRef.current?.easeTo({ pitch: next ? 55 : 0, bearing: next ? -15 : 0, duration: 600 });
  };

  if (mapError) {
    return (
      <div className={`kc-card ${heightClass} flex flex-col items-center justify-center p-6 text-center bg-[#F5F3FF]`}>
        <MapPin className="w-8 h-8 text-[#6C47FF] mb-2" />
        <div className="text-sm font-bold text-[#111827]">India Live Map</div>
        <p className="text-xs text-[#6B7280] mt-1">Showing {recyclers.length} verified hubs.</p>
      </div>
    );
  }

  return (
    <div className={`relative rounded-2xl overflow-hidden border border-[#E2DFF0] shadow-md bg-[#E5E7EB] ${heightClass}`}>
      <div ref={containerRef} className="w-full h-full" />

      {/* Top-Left: Real-time India Search (Buildings, Roads, Pincodes, Cities) */}
      <div className="absolute top-3 left-3 right-3 sm:right-auto z-10 sm:w-80">
        <form
          onSubmit={handleIndiaSearch}
          className="flex items-center bg-white rounded-xl shadow-md border border-black/10 px-3 py-2"
        >
          <Search className="w-4 h-4 text-[#6B7280] shrink-0 mr-2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search any road, building, pincode in India…"
            className="w-full text-xs text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none bg-transparent"
          />
          {searching && <span className="text-[10px] text-[#6C47FF] font-semibold ml-1">…</span>}
        </form>

        {searchResults.length > 0 && (
          <div className="mt-1.5 bg-white rounded-xl shadow-lg border border-black/10 overflow-hidden max-h-48 overflow-y-auto">
            {searchResults.map((place) => (
              <button
                key={place.place_id}
                type="button"
                onClick={() => selectPlace(place)}
                className="w-full text-left px-3 py-2 text-[11px] text-[#374151] hover:bg-[#F5F3FF] border-b border-gray-100 last:border-0 truncate"
              >
                <MapPin className="w-3 h-3 inline mr-1.5 text-[#EA4335]" />
                {place.display_name}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Live OSRM Road Route Pill */}
      {routeInfo && (
        <div className="absolute top-3 right-3 z-10 bg-white/95 backdrop-blur px-3 py-2 rounded-xl shadow-md border border-[#E2DFF0] flex items-center gap-2 text-xs">
          <Route className="w-4 h-4 text-[#1A73E8]" />
          <div>
            <div className="font-bold text-[#111827]">{routeInfo.km} km · {routeInfo.mins} min drive</div>
            <div className="text-[10px] text-[#6B7280] truncate max-w-[160px]">To {routeInfo.label}</div>
          </div>
        </div>
      )}

      {/* Bottom-Left: 2-Mode Layer Switcher (Google Road / Satellite) */}
      <div className="absolute bottom-4 left-3 z-10 flex items-center gap-1.5 bg-white/95 backdrop-blur p-1 rounded-xl shadow-lg border border-black/10">
        {[
          { id: 'googleRoad', label: 'Google Road' },
          { id: 'satellite', label: 'Satellite' },
        ].map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => changeMapMode(m.id)}
            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-colors ${
              mapMode === m.id ? 'bg-[#6C47FF] text-white' : 'text-[#374151] hover:bg-gray-100'
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      {/* Bottom-Right: Locate, 3D Tilt & Zoom */}
      <div className="absolute bottom-4 right-3 z-10 flex flex-col items-end gap-2">
        <button
          type="button"
          onClick={locateMe}
          className="w-9 h-9 rounded-lg bg-white shadow-md border border-black/10 flex items-center justify-center text-[#374151] hover:bg-[#F3F4F6]"
          title="My Location"
        >
          <LocateFixed className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={toggle3D}
          className={`px-2.5 h-8 rounded-lg shadow-md border border-black/10 text-[11px] font-extrabold flex items-center justify-center ${
            is3D ? 'bg-[#6C47FF] text-white' : 'bg-white text-[#374151]'
          }`}
          title="Toggle 3D Tilt"
        >
          {is3D ? '3D' : '2D'}
        </button>

        <div className="flex flex-col rounded-lg bg-white shadow-md border border-black/10 overflow-hidden">
          <button
            type="button"
            onClick={() => mapRef.current?.zoomIn()}
            className="w-9 h-8 flex items-center justify-center text-[#374151] hover:bg-[#F3F4F6] border-b border-black/10"
            title="Zoom in"
          >
            <Plus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => mapRef.current?.zoomOut()}
            className="w-9 h-8 flex items-center justify-center text-[#374151] hover:bg-[#F3F4F6]"
            title="Zoom out"
          >
            <Minus className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
