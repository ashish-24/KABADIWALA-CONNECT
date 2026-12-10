import React, { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Camera,
  CheckCircle2,
  LocateFixed,
  MapPin,
  MessageSquare,
  Package,
  Plus,
  Search,
  Send,
  ShoppingBag,
  Tag,
  User,
  X,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { useAuth } from '../context/AuthContext';
import { T } from '../context/LanguageContext';
import { apiFetch } from '../lib/api';

const CATEGORIES = [
  'All',
  'Cardboard & Paper',
  'Copper Wire',
  'Circuit Boards',
  'Aluminium',
  'PET Plastic',
  'Batteries',
  'Brass & Steel',
  'Appliances & Glass',
];

export function WasteMarketplaceContent() {
  const { user } = useAuth();
  const [listings, setListings] = useState([]);
  const [viewMode, setViewMode] = useState('all'); // 'all' | 'mine'
  const [typeFilter, setTypeFilter] = useState('all'); // 'all' | 'sell' | 'free'
  const [catFilter, setCatFilter] = useState('All');
  const [query, setQuery] = useState('');
  const [toast, setToast] = useState('');

  // Post Waste Modal
  const [showPostModal, setShowPostModal] = useState(false);
  const [title, setTitle] = useState('');
  const [matCat, setMatCat] = useState('Cardboard & Paper');
  const [weightKg, setWeightKg] = useState(10);
  const [unit, setUnit] = useState('kg');
  const [listingType, setListingType] = useState('sell');
  const [askingPrice, setAskingPrice] = useState(250);
  const [city, setCity] = useState(user?.city || 'Bengaluru');
  const [area, setArea] = useState('Indiranagar');
  const [pincode, setPincode] = useState(user?.pincode || '560038');
  const [description, setDescription] = useState('');
  const [photoData, setPhotoData] = useState('');
  const [posting, setPosting] = useState(false);
  const [locatingModal, setLocatingModal] = useState(false);
  const [locNotice, setLocNotice] = useState('');

  // Express Interest / Purchase Offer Modal
  const [interestTarget, setInterestTarget] = useState(null);
  const [offerPrice, setOfferPrice] = useState(0);
  const [pickupTime, setPickupTime] = useState('Tomorrow, 10:00 AM - 12:00 PM');
  const [offerMsg, setOfferMsg] = useState('');
  const [sendingOffer, setSendingOffer] = useState(false);

  // Product Detail & Real-Time Chat Modal
  const [searchParams, setSearchParams] = useSearchParams();
  const [detailItem, setDetailItem] = useState(null);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [sendingChat, setSendingChat] = useState(false);
  const [modalError, setModalError] = useState('');
  const chatEndRef = useRef(null);
  const chatVersionRef = useRef(0);

  const loadListings = async () => {
    try {
      const d = await apiFetch('/listings');
      const serverList = d.listings || [];
      const isEphemeral = Boolean(d.ephemeral);
      let finalList = serverList;

      if (isEphemeral) {
        try {
          const cached = JSON.parse(sessionStorage.getItem('kc_listings_ephemeral') || '[]');
          const seen = new Set(serverList.map((l) => String(l.code || l.id)));
          const extras = (Array.isArray(cached) ? cached : []).filter((l) => l && !seen.has(String(l.code || l.id)));
          finalList = [...extras, ...serverList];
        } catch {
          // ignore storage errors
        }
      } else {
        try {
          sessionStorage.removeItem('kc_listings_ephemeral');
        } catch {
          // ignore
        }
      }

      const requestedId = searchParams.get('listing');
      if (requestedId) {
        let matched = finalList.find((item) => String(item.id) === String(requestedId));
        if (!matched) {
          try {
            const single = await apiFetch(`/listings/${requestedId}`);
            if (single?.listing) {
              matched = single.listing;
              finalList = [matched, ...finalList.filter((item) => String(item.id) !== String(matched.id))];
            }
          } catch {
            // ignore 404 if deleted
          }
        }
        if (matched) {
          setDetailItem(matched);
        }
      }

      setListings(finalList);
    } catch {
      // ignore initial transient errors
    }
  };

  useEffect(() => {
    loadListings();
  }, []);

  useEffect(() => {
    const requestedId = searchParams.get('listing');
    if (!requestedId || listings.length === 0) return;
    const matched = listings.find((item) => String(item.id) === String(requestedId));
    if (matched) {
      setModalError('');
      setDetailItem(matched);
    }
  }, [searchParams, listings]);

  useEffect(() => {
    if (!detailItem) {
      setChatMessages([]);
      setModalError('');
      return;
    }
    const cacheKey = `kc_chat_msgs_${detailItem.id}`;
    try {
      const cached = sessionStorage.getItem(cacheKey);
      if (cached) setChatMessages(JSON.parse(cached));
    } catch {
      // ignore storage errors
    }

    const mergeMessages = (prev, incoming, isEphemeral) => {
      if (!isEphemeral) return incoming;
      const seen = new Set();
      const merged = [];
      for (const m of [...prev, ...incoming]) {
        if (!m) continue;
        const k = `${String(m.sender_email || m.sender_name || m.sender_id).toLowerCase()}::${m.message}::${m.created_at || m.id}`;
        if (!seen.has(k)) {
          seen.add(k);
          merged.push(m);
        }
      }
      try {
        sessionStorage.setItem(cacheKey, JSON.stringify(merged));
      } catch {
        // ignore storage errors
      }
      return merged;
    };

    let active = true;
    const fetchChat = () => {
      const reqVersion = chatVersionRef.current;
      apiFetch(`/listings/${detailItem.id}/messages`)
        .then((d) => {
          if (!active || reqVersion !== chatVersionRef.current) return;
          setChatMessages((prev) => mergeMessages(prev, d.messages || [], Boolean(d.ephemeral)));
        })
        .catch(() => {});
    };
    fetchChat();
    const timer = setInterval(() => {
      if (!document.hidden) fetchChat();
    }, 2500);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [detailItem?.id]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages.length]);

  const handleSendChat = async (e) => {
    e.preventDefault();
    const text = chatInput.trim();
    if (!text || !detailItem) return;
    setModalError('');
    setSendingChat(true);
    chatVersionRef.current += 1;
    try {
      const data = await apiFetch(`/listings/${detailItem.id}/messages`, {
        method: 'POST',
        body: JSON.stringify({ message: text }),
      });
      setChatMessages((prev) => {
        const next = prev.some((m) => String(m.id) === String(data.message?.id) && m.message === data.message?.message)
          ? prev
          : [...prev, data.message];
        try {
          sessionStorage.setItem(`kc_chat_msgs_${detailItem.id}`, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
      setChatInput('');
      window.dispatchEvent(new Event('kc:notifications-refresh'));
    } catch (err) {
      setModalError(err.message || 'Could not send message. Please try again.');
    } finally {
      setSendingChat(false);
    }
  };

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setModalError('');
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      const maxDim = 720;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const compressed = canvas.toDataURL('image/jpeg', 0.72);
      if (compressed.length > 1_500_000) {
        setModalError('Photo is too large after compression. Please attach a smaller image.');
      } else {
        setPhotoData(compressed);
      }
      URL.revokeObjectURL(objectUrl);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      const reader = new FileReader();
      reader.onload = () => {
        const result = String(reader.result || '');
        if (result.length > 1_500_000) {
          setModalError('Selected image format/size is too large. Please use a JPG/PNG under 1 MB.');
        } else {
          setPhotoData(result);
        }
      };
      reader.readAsDataURL(file);
    };
    img.src = objectUrl;
  };

  const detectModalLocation = () => {
    if (!navigator.geolocation) {
      setLocNotice('GPS not supported in this browser. Enter your pincode or city below.');
      return;
    }
    setLocatingModal(true);
    setLocNotice('');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&addressdetails=1&lat=${pos.coords.latitude}&lon=${pos.coords.longitude}`
          );
          const data = await res.json();
          const addr = data?.address || {};
          const detectedArea = addr.suburb || addr.neighbourhood || addr.road || addr.town || addr.village || '';
          const detectedCity = addr.city || addr.town || addr.state_district || addr.county || '';
          const detectedPin = addr.postcode || '';
          if (detectedArea) setArea(detectedArea);
          if (detectedCity) setCity(detectedCity);
          if (detectedPin) setPincode(detectedPin);
          setLocNotice('Location detected from GPS.');
        } catch {
          setLocNotice('GPS found, please confirm area and pincode.');
        } finally {
          setLocatingModal(false);
        }
      },
      () => {
        setLocatingModal(false);
        setLocNotice('Location permission denied. Type your 6-digit pincode to auto-fill city & area.');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handlePincodeChange = async (val) => {
    const clean = val.replace(/\D/g, '').slice(0, 6);
    setPincode(clean);
    if (clean.length === 6) {
      try {
        const res = await fetch(`https://api.postalpincode.in/pincode/${clean}`);
        const data = await res.json();
        const po = data?.[0]?.PostOffice?.[0];
        if (po) {
          if (po.Name) setArea(po.Name);
          if (po.Block && po.Block !== 'NA') setCity(po.Block);
          else if (po.District) setCity(po.District);
          setLocNotice(`Matched ${po.Name}, ${po.District} (${clean})`);
          return;
        }
      } catch {
        // Fallback to Nominatim
      }
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&countrycodes=in&limit=1&postalcode=${clean}`
        );
        const data = await res.json();
        const addr = data?.[0]?.address;
        if (addr) {
          const detectedCity = addr.city || addr.town || addr.state_district || '';
          const detectedArea = addr.suburb || addr.village || addr.town || '';
          if (detectedArea) setArea(detectedArea);
          if (detectedCity) setCity(detectedCity);
        }
      } catch {
        // ignore
      }
    }
  };

  const isSameUser = (targetId, targetEmail, targetName = '') => {
    if (!user) return false;
    const cleanTargetEmail = String(targetEmail || '').trim().toLowerCase();
    const cleanUserEmail = String(user.email || '').trim().toLowerCase();
    if (cleanTargetEmail && cleanUserEmail) {
      return cleanTargetEmail === cleanUserEmail;
    }
    if (targetName) {
      const myNames = [user.business_name, user.name]
        .filter(Boolean)
        .map((n) => String(n).trim().toLowerCase());
      if (!myNames.includes(String(targetName).trim().toLowerCase())) {
        return false;
      }
    }
    return targetId != null && Number(targetId) === Number(user.id);
  };

  const handlePostSubmit = async (e) => {
    e.preventDefault();
    setModalError('');
    setPosting(true);
    try {
      const data = await apiFetch('/listings', {
        method: 'POST',
        body: JSON.stringify({
          title,
          material_category: matCat,
          weight_kg: Number(weightKg),
          unit,
          listing_type: listingType,
          asking_price: listingType === 'free' ? 0 : Number(askingPrice),
          city,
          area,
          pincode,
          description,
          photo_data: photoData,
        }),
      });
      if (data?.listing) {
        setListings((prev) => [
          data.listing,
          ...prev.filter((item) => String(item.id) !== String(data.listing.id)),
        ]);
        try {
          const prevCache = JSON.parse(sessionStorage.getItem('kc_listings_ephemeral') || '[]');
          const nextCache = [
            data.listing,
            ...(Array.isArray(prevCache) ? prevCache.filter((item) => String(item.code || item.id) !== String(data.listing.code || data.listing.id)) : []),
          ].slice(0, 20);
          sessionStorage.setItem('kc_listings_ephemeral', JSON.stringify(nextCache));
        } catch {
          // ignore
        }
      }
      setShowPostModal(false);
      setTitle('');
      setDescription('');
      setPhotoData('');
      await loadListings();
      window.dispatchEvent(new Event('kc:notifications-refresh'));
      notify('Your waste listing is live! Interested collectors & recyclers can now respond.');
    } catch (err) {
      setModalError(err.message || 'Could not publish listing.');
    } finally {
      setPosting(false);
    }
  };

  const handleOfferSubmit = async (e) => {
    e.preventDefault();
    if (!interestTarget) return;
    setModalError('');
    setSendingOffer(true);
    try {
      await apiFetch(`/listings/${interestTarget.id}/interest`, {
        method: 'POST',
        body: JSON.stringify({
          offer_price: Number(offerPrice),
          pickup_time: pickupTime,
          message: offerMsg,
        }),
      });
      setInterestTarget(null);
      setOfferMsg('');
      loadListings();
      window.dispatchEvent(new Event('kc:notifications-refresh'));
      notify('Interest & offer sent! The waste owner can now accept and assign pickup.');
    } catch (err) {
      setModalError(err.message || 'Could not send offer.');
    } finally {
      setSendingOffer(false);
    }
  };

  const handleAcceptOffer = async (listingId, offerId) => {
    await apiFetch(`/listings/${listingId}/accept-offer`, {
      method: 'PATCH',
      body: JSON.stringify({ offer_id: offerId }),
    });
    loadListings();
    notify('Offer accepted! Listing marked as Claimed for pickup.');
  };

  const handleMarkComplete = async (listingId) => {
    await apiFetch(`/listings/${listingId}/complete`, { method: 'PATCH' });
    loadListings();
    notify('Handover & purchase marked Completed!');
  };

  const filtered = listings.filter((l) => {
    const isSeller = isSameUser(l.poster_id, l.poster_email, l.poster_name);
    const isBuyer = user && Number(l.claimed_by_id) === Number(user.id);
    if (viewMode === 'mine' && user && !isSeller && !isBuyer) return false;
    // Remove completed listings from the main feed for everyone; hide claimed listings from other users
    if (viewMode === 'all' && l.status === 'completed') return false;
    if (viewMode === 'all' && l.status !== 'open' && !isSeller && !isBuyer) return false;
    if (typeFilter !== 'all' && l.listing_type !== typeFilter) return false;
    if (catFilter !== 'All' && l.material_category !== catFilter) return false;
    if (query.trim()) {
      const q = query.toLowerCase();
      return (
        String(l.title || '').toLowerCase().includes(q) ||
        String(l.material_category || '').toLowerCase().includes(q) ||
        String(l.area || '').toLowerCase().includes(q) ||
        String(l.pincode || '').includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-widest text-[#6C47FF]">
            <T>OPEN WASTE MARKETPLACE</T>
          </div>
          <h1 className="mt-1.5 text-2xl sm:text-3xl font-extrabold text-[#111827] tracking-tight">
            <T>Post waste. Collect or purchase directly.</T>
          </h1>
          <p className="mt-1 text-xs text-[#6B7280] max-w-2xl">
            <T>Households and businesses can list scrap for free collection or sale. Interested collectors and recyclers can send pickup offers and purchase directly.</T>
          </p>
        </div>

        {user ? (
          <button
            onClick={() => {
              setModalError('');
              setShowPostModal(true);
            }}
            className="kc-btn-primary !text-xs shrink-0"
          >
            <Plus className="w-4 h-4" />
            Add Waste Listing
          </button>
        ) : (
          <Link to="/auth?mode=register&role=household" className="kc-btn-primary !text-xs shrink-0">
            <Plus className="w-4 h-4" />
            Sign In to Post Waste
          </Link>
        )}
      </div>

      {toast && (
        <div className="rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] px-4 py-3 text-xs font-semibold text-[#047857]">
          {toast}
        </div>
      )}

      {/* Filter Bar */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
        <div className="md:col-span-4 kc-card p-2.5 flex items-center gap-2">
          <Search className="w-4 h-4 text-[#9CA3AF] ml-1" />
          <input
            type="text"
            className="w-full text-xs focus:outline-none"
            placeholder="Search material, area, or pincode…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <div className="md:col-span-3 kc-card p-2.5">
          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            className="w-full text-xs font-medium text-[#111827] focus:outline-none bg-transparent"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        <div className="md:col-span-5 flex flex-wrap items-center gap-2">
          {[
            { id: 'all', label: 'All Listings' },
            { id: 'sell', label: 'For Purchase' },
            { id: 'free', label: 'Free to Collect' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTypeFilter(t.id)}
              className={`px-3 py-2 rounded-xl text-xs font-semibold ${
                typeFilter === t.id
                  ? 'bg-[#F5F3FF] text-[#6C47FF] border border-[#DDD6FE]'
                  : 'bg-white border border-[#ECEAF5] text-[#4B5563]'
              }`}
            >
              {t.label}
            </button>
          ))}

          {user && (
            <button
              onClick={() => setViewMode(viewMode === 'mine' ? 'all' : 'mine')}
              className={`px-3 py-2 rounded-xl text-xs font-semibold ${
                viewMode === 'mine'
                  ? 'bg-[#6C47FF] text-white'
                  : 'bg-white border border-[#ECEAF5] text-[#4B5563]'
              }`}
            >
              My Posted Waste
            </button>
          )}
        </div>
      </div>

      {/* Listings Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {filtered.map((item) => {
          const isOwner = isSameUser(item.poster_id, item.poster_email, item.poster_name);
          const isFree = item.listing_type === 'free' || Number(item.asking_price) === 0;
          return (
            <div key={item.id} className="kc-card p-6 flex flex-col justify-between space-y-4 hover:border-[#6C47FF]/40 transition-colors">
              <div onClick={() => setDetailItem(item)} className="cursor-pointer">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                      item.status === 'completed'
                        ? 'bg-[#ECFDF5] text-[#059669]'
                        : item.status === 'claimed'
                        ? 'bg-[#FEF9E7] text-[#B45309]'
                        : 'bg-[#F5F3FF] text-[#6C47FF]'
                    }`}
                  >
                    • {item.status === 'open' ? (isFree ? 'Open to Collect' : 'Open for Purchase') : item.status}
                  </span>
                  <span className="text-[11px] font-semibold text-[#6B7280]">{item.code}</span>
                </div>

                <div className="mt-3 flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <h2 className="text-base font-extrabold text-[#111827] line-clamp-1">{item.title}</h2>
                    <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[#6B7280]">
                      <span className="inline-flex items-center gap-1">
                        <Package className="w-3.5 h-3.5 text-[#6C47FF]" />
                        {item.material_category} · <strong className="text-[#111827]">{item.weight_kg} {item.unit}</strong>
                      </span>
                      <span className="inline-flex items-center gap-1 truncate">
                        <MapPin className="w-3.5 h-3.5 text-[#6C47FF] shrink-0" />
                        <span className="truncate">{item.area}, {item.city} ({item.pincode})</span>
                      </span>
                    </div>
                  </div>
                  {item.photo_data && (
                    <img
                      src={item.photo_data}
                      alt={item.title}
                      className="w-16 h-16 rounded-xl object-cover border border-[#ECEAF5] shrink-0"
                    />
                  )}
                </div>

                <p className="mt-2.5 text-xs text-[#4B5563] leading-relaxed line-clamp-2 min-h-[2.25rem]">
                  {item.description || 'Verified scrap listing ready for pickup or direct offer.'}
                </p>

                <div className="mt-4 pt-3 border-t border-[#F3F4F6] flex items-center justify-between">
                  <div>
                    <div className="text-[10px] uppercase font-bold text-[#6B7280]">
                      {isFree ? 'Collection Terms' : 'Asking Price'}
                    </div>
                    <div className="text-xl font-extrabold text-[#111827]">
                      {isFree ? (
                        <span className="text-[#059669]">Free to Collect</span>
                      ) : (
                        `₹${Number(item.asking_price).toLocaleString()}`
                      )}
                    </div>
                  </div>
                  <div className="text-right text-xs text-[#6B7280]">
                    <div className="inline-flex items-center gap-1 font-medium text-[#111827]">
                      <User className="w-3.5 h-3.5 text-[#6C47FF]" />
                      {item.poster_name}
                    </div>
                    <div className="text-[10px] capitalize">{item.poster_role}</div>
                  </div>
                </div>
              </div>

              {/* Offers list for owner */}
              {isOwner && item.offers?.length > 0 && (
                <div className="rounded-xl bg-[#FAFAFC] border border-[#ECEAF5] p-3.5 space-y-2">
                  <div className="text-[11px] font-bold text-[#111827]">
                    Interested Collectors / Buyers ({item.offers.length})
                  </div>
                  {item.offers.map((off) => (
                    <div key={off.id} className="flex items-center justify-between gap-2 text-xs bg-white p-2.5 rounded-lg border border-[#ECEAF5]">
                      <div>
                        <div className="font-bold text-[#111827]">
                          {off.buyer_name} ({off.buyer_role}) ·{' '}
                          <span className="text-[#6C47FF]">
                            {off.offer_price > 0 ? `₹${off.offer_price}` : 'Free Pickup'}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#6B7280]">{off.pickup_time} {off.message ? `· "${off.message}"` : ''}</div>
                      </div>
                      {item.status === 'open' ? (
                        <button
                          onClick={() => handleAcceptOffer(item.id, off.id)}
                          className="kc-btn-primary !py-1.5 !px-2.5 !text-[11px]"
                        >
                          Accept
                        </button>
                      ) : (
                        <span className="text-[11px] font-bold text-[#059669] capitalize">{off.status}</span>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Actions */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setDetailItem(item)}
                  className="kc-btn-outline !text-xs !py-2.5 flex-1 min-w-[140px]"
                >
                  <MessageSquare className="w-4 h-4 text-[#6C47FF]" />
                  Details &amp; Live Chat
                </button>
                {item.status === 'open' && !isOwner && (
                  user ? (
                    <button
                      onClick={() => {
                        setInterestTarget(item);
                        setOfferPrice(item.asking_price || 0);
                      }}
                      className="flex-1 min-w-[160px] kc-btn-primary !text-xs !py-2.5"
                    >
                      <ShoppingBag className="w-4 h-4" />
                      {isFree ? 'Collect Waste' : 'Make Offer'}
                    </button>
                  ) : (
                    <Link to="/auth?mode=login" className="flex-1 min-w-[160px] kc-btn-primary !text-xs !py-2.5">
                      Sign In to Offer
                    </Link>
                  )
                )}

                {item.status === 'claimed' && (
                  <div className="w-full flex items-center justify-between gap-3 rounded-xl bg-[#FEF9E7] border border-[#FDE68A] px-3.5 py-2.5 text-xs">
                    <span className="text-[#92400E] font-medium">
                      Assigned to <strong>{item.claimed_by_name}</strong>
                    </span>
                    {(isOwner || (user && Number(item.claimed_by_id) === Number(user.id))) && (
                      <button
                        onClick={() => handleMarkComplete(item.id)}
                        className="kc-btn-primary !py-1.5 !px-3 !text-[11px]"
                      >
                        Mark Collected &amp; Paid
                      </button>
                    )}
                  </div>
                )}

                {item.status === 'completed' && (
                  <div className="w-full rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] px-3.5 py-2 text-xs font-semibold text-[#047857] flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    Collected &amp; completed {item.claimed_by_name ? `by ${item.claimed_by_name}` : ''}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* POST WASTE MODAL */}
      {showPostModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-[#111827]">Add Waste Listing</h2>
              <button onClick={() => setShowPostModal(false)} className="p-1 text-[#6B7280] hover:text-[#111827]">
                <X className="w-5 h-5" />
              </button>
            </div>

            {modalError && (
              <div className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] px-3.5 py-2.5 text-xs font-medium text-[#991B1B]">
                {modalError}
              </div>
            )}

            <form onSubmit={handlePostSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#374151] mb-1">Listing Title</label>
                <input
                  className="kc-input"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Old Inverter Battery & Copper Cables"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#374151] mb-1">Material Category</label>
                  <select className="kc-input" value={matCat} onChange={(e) => setMatCat(e.target.value)}>
                    {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#374151] mb-1">Quantity &amp; Unit</label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      min="1"
                      step="0.5"
                      className="kc-input"
                      required
                      value={weightKg}
                      onChange={(e) => setWeightKg(e.target.value)}
                    />
                    <select className="kc-input !w-24" value={unit} onChange={(e) => setUnit(e.target.value)}>
                      <option value="kg">kg</option>
                      <option value="piece">pc</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#374151] mb-1">Listing Type</label>
                  <select className="kc-input" value={listingType} onChange={(e) => setListingType(e.target.value)}>
                    <option value="sell">For Purchase (₹)</option>
                    <option value="free">Free to Collect</option>
                  </select>
                </div>
                {listingType === 'sell' && (
                  <div>
                    <label className="block text-xs font-semibold text-[#374151] mb-1">Asking Price (₹)</label>
                    <input
                      type="number"
                      min="0"
                      className="kc-input"
                      value={askingPrice}
                      onChange={(e) => setAskingPrice(e.target.value)}
                    />
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#374151]">Pickup Location</span>
                  <button
                    type="button"
                    onClick={detectModalLocation}
                    disabled={locatingModal}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#6C47FF] hover:underline disabled:opacity-60"
                  >
                    <LocateFixed className="w-3.5 h-3.5" />
                    {locatingModal ? 'Detecting GPS…' : 'Enable GPS location'}
                  </button>
                </div>
                {locNotice && <div className="text-[11px] text-[#059669] font-medium">{locNotice}</div>}
                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-xs font-semibold text-[#374151] mb-1">Area</label>
                    <input className="kc-input" required value={area} onChange={(e) => setArea(e.target.value)} placeholder="Locality / Sector" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#374151] mb-1">City</label>
                    <input className="kc-input" required value={city} onChange={(e) => setCity(e.target.value)} placeholder="e.g. Phagwara" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#374151] mb-1">Pincode</label>
                    <input
                      className="kc-input"
                      required
                      maxLength={6}
                      inputMode="numeric"
                      value={pincode}
                      onChange={(e) => handlePincodeChange(e.target.value)}
                      placeholder="144402"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#374151] mb-1">Description / Pickup Notes</label>
                <textarea
                  className="kc-input"
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Anyone interested can collect or purchase. Mention packing/timing…"
                />
              </div>

              <div>
                <label className="inline-flex items-center gap-2 kc-btn-outline !text-xs cursor-pointer">
                  <Camera className="w-4 h-4" />
                  {photoData ? 'Photo Attached ✓' : 'Attach Scrap Photo (optional)'}
                  <input type="file" accept="image/*" className="hidden" onChange={handlePhotoUpload} />
                </label>
              </div>

              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowPostModal(false)} className="kc-btn-outline !text-xs">Cancel</button>
                <button type="submit" disabled={posting} className="flex-1 kc-btn-primary !text-xs">
                  {posting ? 'Publishing…' : 'Publish Waste Listing'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EXPRESS INTEREST / PURCHASE OFFER MODAL */}
      {interestTarget && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-[#111827]">
                {interestTarget.listing_type === 'free' ? 'Request Free Collection' : 'Send Purchase / Collection Offer'}
              </h2>
              <button onClick={() => setInterestTarget(null)} className="p-1 text-[#6B7280] hover:text-[#111827]">
                <X className="w-5 h-5" />
              </button>
            </div>

            {modalError && (
              <div className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] px-3.5 py-2.5 text-xs font-medium text-[#991B1B]">
                {modalError}
              </div>
            )}

            <div className="rounded-xl bg-[#F5F3FF] p-3.5 text-xs">
              <div className="font-bold text-[#111827]">{interestTarget.title}</div>
              <div className="text-[#6B7280] mt-0.5">
                {interestTarget.weight_kg} {interestTarget.unit} · {interestTarget.area}
              </div>
            </div>

            <form onSubmit={handleOfferSubmit} className="space-y-3.5">
              {interestTarget.listing_type !== 'free' && (
                <div>
                  <label className="block text-xs font-semibold text-[#374151] mb-1">Your Offer Amount (₹)</label>
                  <input
                    type="number"
                    min="0"
                    className="kc-input"
                    required
                    value={offerPrice}
                    onChange={(e) => setOfferPrice(e.target.value)}
                  />
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-[#374151] mb-1">Preferred Pickup Window</label>
                <input
                  className="kc-input"
                  required
                  value={pickupTime}
                  onChange={(e) => setPickupTime(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#374151] mb-1">Message to Poster</label>
                <textarea
                  className="kc-input"
                  rows={2}
                  value={offerMsg}
                  onChange={(e) => setOfferMsg(e.target.value)}
                  placeholder="I can come with a digital scale and pay via UPI…"
                />
              </div>
              <div className="flex gap-3">
                <button type="button" onClick={() => setInterestTarget(null)} className="kc-btn-outline !text-xs">Cancel</button>
                <button type="submit" disabled={sendingOffer} className="flex-1 kc-btn-primary !text-xs">
                  {sendingOffer ? 'Sending…' : 'Confirm Interest'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PRODUCT DETAIL & REAL-TIME CHAT MODAL */}
      {detailItem && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-4xl w-full h-[88vh] max-h-[640px] overflow-hidden shadow-2xl border border-[#ECEAF5] flex flex-col">
            <div className="px-6 py-4 border-b border-[#ECEAF5] flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#F5F3FF] text-[#6C47FF]">
                  {detailItem.code}
                </span>
                <h2 className="text-base font-extrabold text-[#111827] truncate">{detailItem.title}</h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  setDetailItem(null);
                  setModalError('');
                  if (searchParams.has('listing')) {
                    const next = new URLSearchParams(searchParams);
                    next.delete('listing');
                    setSearchParams(next, { replace: true });
                  }
                }}
                className="p-1.5 rounded-lg text-[#6B7280] hover:text-[#111827] hover:bg-[#F3F4F6]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 flex-1 min-h-0 overflow-hidden">
              {/* Left: Product Details */}
              <div className="md:col-span-6 p-5 space-y-3.5 border-b md:border-b-0 md:border-r border-[#ECEAF5] overflow-y-auto min-h-0">
                {detailItem.photo_data && (
                  <img
                    src={detailItem.photo_data}
                    alt={detailItem.title}
                    className="w-full h-40 object-cover rounded-xl border border-[#ECEAF5]"
                  />
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-[#FAFAFC] border border-[#ECEAF5] p-3">
                    <div className="text-[10px] font-bold uppercase text-[#6B7280]">Material &amp; Weight</div>
                    <div className="mt-1 text-sm font-bold text-[#111827]">
                      {detailItem.material_category}
                    </div>
                    <div className="text-xs font-semibold text-[#6C47FF]">
                      {detailItem.weight_kg} {detailItem.unit}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#FAFAFC] border border-[#ECEAF5] p-3">
                    <div className="text-[10px] font-bold uppercase text-[#6B7280]">
                      {detailItem.listing_type === 'free' || Number(detailItem.asking_price) === 0 ? 'Terms' : 'Asking Price'}
                    </div>
                    <div className="mt-1 text-lg font-extrabold text-[#059669]">
                      {detailItem.listing_type === 'free' || Number(detailItem.asking_price) === 0
                        ? 'Free Pickup'
                        : `₹${Number(detailItem.asking_price).toLocaleString()}`}
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5 text-xs text-[#4B5563]">
                  <div className="flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-[#6C47FF]" />
                    <span className="font-semibold text-[#111827]">
                      {detailItem.area}, {detailItem.city} ({detailItem.pincode})
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <User className="w-4 h-4 text-[#6C47FF]" />
                    <span>
                      Posted by <strong className="text-[#111827]">{detailItem.poster_name}</strong> ({detailItem.poster_role})
                    </span>
                  </div>
                </div>

                {detailItem.description && (
                  <div className="rounded-xl bg-[#FAFAFC] border border-[#ECEAF5] p-3.5 text-xs text-[#4B5563] leading-relaxed">
                    {detailItem.description}
                  </div>
                )}

                {detailItem.status === 'open' && !isSameUser(detailItem.poster_id, detailItem.poster_email, detailItem.poster_name) && (
                  user ? (
                    <button
                      type="button"
                      onClick={() => {
                        setInterestTarget(detailItem);
                        setOfferPrice(detailItem.asking_price || 0);
                      }}
                      className="w-full kc-btn-primary !text-xs !py-2.5"
                    >
                      <ShoppingBag className="w-4 h-4" />
                      {detailItem.listing_type === 'free' || Number(detailItem.asking_price) === 0
                        ? 'Request Free Collection'
                        : 'Send Official Offer'}
                    </button>
                  ) : (
                    <Link to="/auth?mode=login" className="w-full kc-btn-primary !text-xs !py-2.5">
                      Sign In to Make Offer
                    </Link>
                  )
                )}
              </div>

              {/* Right: Real-Time Chat */}
              <div className="md:col-span-6 flex flex-col bg-[#FAFAFC] min-h-0 h-full overflow-hidden">
                <div className="px-5 py-3 bg-white border-b border-[#ECEAF5] flex items-center justify-between shrink-0">
                  <div className="flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-[#6C47FF]" />
                    <span className="text-xs font-bold text-[#111827]">Live Product Chat</span>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-[#059669]">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#10B981] animate-pulse" />
                    Real-time
                  </span>
                </div>

                <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-3">
                  {chatMessages.length === 0 && (
                    <div className="text-center py-12 text-xs text-[#6B7280]">
                      No messages yet. Start chatting with <strong>{detailItem.poster_name}</strong> about pickup time, quality, or price!
                    </div>
                  )}
                  {chatMessages.map((msg, idx) => {
                    const isMine = isSameUser(msg.sender_id, msg.sender_email, msg.sender_name);
                    const myDisplayName = msg.sender_name || user?.business_name || user?.name || 'You';
                    const otherDisplayName = msg.sender_name
                      ? `${msg.sender_name}${msg.sender_role ? ` (${msg.sender_role})` : ''}`
                      : 'User';
                    return (
                      <div key={msg.id || `${idx}-${msg.message}`} className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}>
                        <div className="text-[10px] text-[#6B7280] mb-0.5 px-1 font-medium">
                          {isMine ? `${myDisplayName} (You)` : otherDisplayName}
                        </div>
                        <div
                          className={`max-w-[78%] break-words rounded-2xl px-3.5 py-2 text-xs leading-relaxed ${
                            isMine
                              ? 'bg-[#6C47FF] text-white rounded-br-sm'
                              : 'bg-white border border-[#ECEAF5] text-[#111827] rounded-bl-sm'
                          }`}
                        >
                          {msg.message}
                        </div>
                      </div>
                    );
                  })}
                  <div ref={chatEndRef} />
                </div>

                <div className="p-3 bg-white border-t border-[#ECEAF5] space-y-2 shrink-0">
                  {modalError && (
                    <div className="rounded-lg bg-[#FEF2F2] border border-[#FECACA] px-3 py-2 text-[11px] font-medium text-[#991B1B]">
                      {modalError}
                    </div>
                  )}
                  {user ? (
                    <form onSubmit={handleSendChat} className="flex items-center gap-2">
                      <input
                        type="text"
                        className="kc-input !py-2 !text-xs flex-1"
                        placeholder="Type a message…"
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                      />
                      <button
                        type="submit"
                        disabled={sendingChat || !chatInput.trim()}
                        className="kc-btn-primary !py-2 !px-3.5 !text-xs shrink-0"
                      >
                        <Send className="w-3.5 h-3.5" />
                        Send
                      </button>
                    </form>
                  ) : (
                    <div className="flex items-center justify-between text-xs text-[#6B7280] px-1">
                      <span>Sign in to chat with {detailItem.poster_name}.</span>
                      <Link to="/auth?mode=login" className="font-semibold text-[#6C47FF] hover:underline">
                        Sign In
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function WasteMarketplacePage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFC]">
      <Navbar />
      <main className="flex-1 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <WasteMarketplaceContent />
        </div>
      </main>
      <Footer />
    </div>
  );
}
