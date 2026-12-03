export const PINCODE_COORDS = {
  '560038': { lat: 12.9784, lng: 77.6408 }, // Indiranagar, Bengaluru
  '560001': { lat: 12.9756, lng: 77.6066 }, // MG Road, Bengaluru
  '560066': { lat: 12.9698, lng: 77.7499 }, // Whitefield, Bengaluru
  '560034': { lat: 12.9352, lng: 77.6245 }, // Koramangala, Bengaluru
};

/**
 * Returns { lat, lng } for a recycler, falling back to known pincode coordinates.
 */
export function getRecyclerLatLng(rec) {
  if (rec?.lat != null && rec?.lng != null && rec.lat !== '' && rec.lng !== '') {
    return { lat: Number(rec.lat), lng: Number(rec.lng) };
  }
  if (rec?.pincode && PINCODE_COORDS[rec.pincode]) {
    return PINCODE_COORDS[rec.pincode];
  }
  return null;
}

/**
 * Computes great-circle distance in kilometers between two coordinates.
 */
export function haversineKm(lat1, lng1, lat2, lng2) {
  const toRad = (v) => (v * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
