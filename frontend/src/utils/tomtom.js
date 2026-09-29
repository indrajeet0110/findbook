/**
 * Centralized TomTom Maps, Geocoding, Search & Waypoint Routing Services
 */

export const TOMTOM_API_KEY =
  import.meta.env.VITE_TOMTOM_API_KEY ||
  '7BC6eRDKdCAbrEeRDNQ9bAoBD69ONKjC';

// In-memory cache for search & geocoding to conserve free API credits
const searchCache = new Map();
const geocodeCache = new Map();

/**
 * 1. TomTom Search & Address Autocomplete API
 * Finds matching addresses in real-time as user types
 * @param {string} query - Address search text
 * @param {Object} [options]
 * @param {string} [options.countrySet='IN'] - Restrict to India
 * @param {number} [options.limit=5] - Number of suggestions
 * @param {number} [options.lat] - Proximity bias latitude
 * @param {number} [options.lon] - Proximity bias longitude
 * @returns {Promise<Array>} List of standardized address suggestions
 */
export async function searchAddress(query, options = {}) {
  const trimmed = (query || '').trim();
  if (!trimmed || trimmed.length < 2) return [];

  const { countrySet = 'IN', limit = 6, lat, lon } = options;
  const cacheKey = `${trimmed.toLowerCase()}_${countrySet}_${limit}_${lat || ''}_${lon || ''}`;

  if (searchCache.has(cacheKey)) {
    return searchCache.get(cacheKey);
  }

  const parseResults = (items = []) => {
    return items.map((item) => {
      const addr = item.address || {};
      const pos = item.position || {};
      const poi = item.poi || {};
      
      const city = addr.municipality || addr.localName || addr.countrySecondarySubdivision || '';
      const state = addr.countrySubdivision || addr.countrySubdivisionName || '';
      const pincode = addr.postalCode || '';
      const poiName = poi.name || '';
      const street = addr.streetName || addr.street || poiName || addr.freeformAddress?.split(',')[0] || '';
      
      // Construct high-detail human readable address label
      const parts = [
        poiName && poiName !== street ? poiName : '',
        addr.streetNumber ? `${addr.streetNumber} ${street}` : street,
        addr.municipalitySubdivision || addr.neighbourhood || '',
        city,
        state,
        pincode
      ].filter(Boolean);

      const uniqueParts = [...new Set(parts)];
      const freeform = addr.freeformAddress || uniqueParts.join(', ');

      return {
        id: item.id || `${pos.lat}_${pos.lon}`,
        label: freeform,
        poiName,
        street: poiName || street,
        building: addr.streetNumber || '',
        city,
        state,
        pincode,
        country: addr.country || 'India',
        lat: pos.lat,
        lng: pos.lon,
        raw: item
      };
    });
  };

  try {
    // 1. Primary High-Coverage Fuzzy Search across all address and POI sets
    let url = `https://api.tomtom.com/search/2/search/${encodeURIComponent(trimmed)}.json?key=${TOMTOM_API_KEY}&countrySet=${countrySet}&limit=${limit}&typeahead=true&idxSet=POI,PAD,Addr,Geo,Str,XStr&minFuzzyLevel=1&maxFuzzyLevel=2`;
    if (lat && lon) {
      url += `&lat=${lat}&lon=${lon}&radius=50000`;
    }

    let res = await fetch(url);
    let data = res.ok ? await res.json() : { results: [] };
    let parsed = parseResults(data.results || []);

    // 2. Smart Fallback: If 0 results and query has flat/house prefixes, clean them and retry
    if (parsed.length === 0) {
      const cleaned = trimmed
        .replace(/\b(?:flat|house|h\.no|no|room|block|wing|floor|plot|unit|apt|apartment|bldg|building|f-no|h-no)\b[:.\s-]*[a-zA-Z0-9/-]*/gi, '')
        .replace(/[#,]/g, ' ')
        .trim();

      if (cleaned.length >= 3 && cleaned.toLowerCase() !== trimmed.toLowerCase()) {
        const fallbackUrl = `https://api.tomtom.com/search/2/search/${encodeURIComponent(cleaned)}.json?key=${TOMTOM_API_KEY}&countrySet=${countrySet}&limit=${limit}&typeahead=true&idxSet=POI,PAD,Addr,Geo,Str,XStr&minFuzzyLevel=1&maxFuzzyLevel=2`;
        const fbRes = await fetch(fallbackUrl);
        if (fbRes.ok) {
          const fbData = await fbRes.json();
          parsed = parseResults(fbData.results || []);
        }
      }
    }

    searchCache.set(cacheKey, parsed);
    return parsed;
  } catch (err) {
    console.warn('TomTom Search Autocomplete Error:', err.message);
    return [];
  }
}

/**
 * 2. TomTom Reverse Geocoding API
 * Converts device GPS coordinates into structured street address & pincode
 * @param {number} lat - Latitude
 * @param {number} lon - Longitude
 * @returns {Promise<Object|null>} Standardized address details
 */
export async function reverseGeocode(lat, lon) {
  if (!lat || !lon) return null;

  const cacheKey = `${Number(lat).toFixed(4)}_${Number(lon).toFixed(4)}`;
  if (geocodeCache.has(cacheKey)) {
    return geocodeCache.get(cacheKey);
  }

  try {
    const url = `https://api.tomtom.com/search/2/reverseGeocode/${lat},${lon}.json?key=${TOMTOM_API_KEY}&radius=1000`;
    const res = await fetch(url);
    if (!res.ok) return null;

    const data = await res.json();
    const addressObj = data.addresses?.[0]?.address || {};

    const street = addressObj.streetName || addressObj.street || addressObj.freeformAddress?.split(',')[0] || '';
    const city = addressObj.municipality || addressObj.localName || addressObj.countrySecondarySubdivision || '';
    const state = addressObj.countrySubdivision || addressObj.countrySubdivisionName || '';
    const pincode = addressObj.postalCode || '';
    const freeform = addressObj.freeformAddress || [street, city, state, pincode].filter(Boolean).join(', ');

    const result = {
      label: freeform,
      street,
      city,
      state,
      pincode,
      country: addressObj.country || 'India',
      lat: Number(lat),
      lng: Number(lon),
      raw: addressObj
    };

    geocodeCache.set(cacheKey, result);
    return result;
  } catch (err) {
    console.warn('TomTom Reverse Geocode Error:', err.message);
    return null;
  }
}

/**
 * 3. TomTom Waypoint Routing & Multi-Stop Optimization API
 * Computes shortest road route, ETA, distance, and optimized waypoint sequence
 * @param {Array<Object|Array<number>>} points - Array of points: [{lat, lng}] or [[lng, lat]]
 * @param {Object} [options]
 * @param {boolean} [options.computeBestOrder=true] - Optimizes stop order
 * @param {string} [options.travelMode='motorcycle'] - 'motorcycle' | 'car' | 'bicycle' | 'pedestrian'
 * @param {boolean} [options.traffic=true] - Uses live traffic data
 * @returns {Promise<Object>} Route coordinates polyline, distanceKm, durationMin, optimizedOrder
 */
export async function calculateWaypointRoute(points, options = {}) {
  if (!Array.isArray(points) || points.length < 2) {
    return { success: false, coordinates: [], distanceKm: 0, durationMin: 0 };
  }

  const { computeBestOrder = true, travelMode = 'motorcycle', traffic = true } = options;

  // Format points as: lat1,lon1:lat2,lon2:lat3,lon3:...
  const formattedCoords = points.map(pt => {
    if (Array.isArray(pt)) {
      // [lng, lat]
      return `${pt[1]},${pt[0]}`;
    }
    // { lat, lng } or { latitude, longitude }
    const lat = pt.lat ?? pt.latitude;
    const lng = pt.lng ?? pt.lon ?? pt.longitude;
    return `${lat},${lng}`;
  }).join(':');

  try {
    const url = `https://api.tomtom.com/routing/1/calculateRoute/${formattedCoords}/json?key=${TOMTOM_API_KEY}&computeBestOrder=${computeBestOrder}&travelMode=${travelMode}&traffic=${traffic}`;
    const res = await fetch(url);
    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      throw new Error(errJson.error?.description || 'Could not calculate road route');
    }

    const data = await res.json();
    const route = data.routes?.[0];
    if (!route) {
      throw new Error('No route found between given coordinates');
    }

    // Extract turn-by-turn road polyline points as [lng, lat] for TomTom Map Layer
    const coordinates = [];
    (route.legs || []).forEach(leg => {
      (leg.points || []).forEach(p => {
        coordinates.push([p.longitude, p.latitude]);
      });
    });

    const summary = route.summary || {};
    const distanceKm = Number(((summary.lengthInMeters || 0) / 1000).toFixed(1));
    const durationMin = Math.round((summary.travelTimeInSeconds || 0) / 60);
    const optimizedOrder = data.optimizedWaypoints || [];

    return {
      success: true,
      coordinates, // GeoJSON format [[lng, lat], ...]
      distanceKm,
      durationMin,
      optimizedOrder,
      summary,
      raw: data
    };
  } catch (err) {
    console.warn('TomTom Routing / Waypoint API Error:', err.message);
    return {
      success: false,
      error: err.message,
      coordinates: [],
      distanceKm: 0,
      durationMin: 0
    };
  }
}

export default {
  TOMTOM_API_KEY,
  searchAddress,
  reverseGeocode,
  calculateWaypointRoute
};
