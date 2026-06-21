const DEFAULT_CENTER = { latitude: 38.955, longitude: -0.135 };
const DEFAULT_RADIUS = 50000;

function json(statusCode, body) {
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    },
    body: JSON.stringify(body)
  };
}

function normalisePlace(place = {}) {
  const name = place.displayName?.text || place.name || 'Lugar sin nombre';
  return {
    placeId: place.id || '',
    name,
    formattedAddress: place.formattedAddress || '',
    location: place.location ? { lat: place.location.latitude, lng: place.location.longitude } : null,
    rating: place.rating || '',
    userRatingCount: place.userRatingCount || '',
    businessStatus: place.businessStatus || '',
    primaryType: place.primaryType || '',
    primaryTypeDisplayName: place.primaryTypeDisplayName?.text || place.primaryType || '',
    types: place.types || [],
    googleMapsUri: place.googleMapsUri || '',
    websiteUri: place.websiteUri || '',
    nationalPhoneNumber: place.nationalPhoneNumber || ''
  };
}

exports.handler = async function handler(event) {
  if (event.httpMethod === 'OPTIONS') return json(204, {});
  if (event.httpMethod !== 'GET') return json(405, { error: 'Method not allowed' });

  const key = process.env.GOOGLE_PLACES_API_KEY;
  if (!key) {
    return json(500, {
      error: 'GOOGLE_PLACES_API_KEY no configurada en Netlify Environment Variables',
      hint: 'Añade GOOGLE_PLACES_API_KEY y vuelve a desplegar con Clear cache and deploy site.'
    });
  }

  const query = String(event.queryStringParameters?.query || '').trim();
  if (!query) return json(400, { error: 'Falta query' });

  const lat = Number(event.queryStringParameters?.lat || process.env.FESTAMAP_DEFAULT_LAT || DEFAULT_CENTER.latitude);
  const lng = Number(event.queryStringParameters?.lng || process.env.FESTAMAP_DEFAULT_LNG || DEFAULT_CENTER.longitude);
  const radius = Math.min(Number(event.queryStringParameters?.radius || 50000), 50000) || DEFAULT_RADIUS;

  const fieldMask = [
    'places.id',
    'places.displayName',
    'places.formattedAddress',
    'places.location',
    'places.rating',
    'places.userRatingCount',
    'places.businessStatus',
    'places.googleMapsUri',
    'places.websiteUri',
    'places.nationalPhoneNumber',
    'places.primaryType',
    'places.primaryTypeDisplayName',
    'places.types'
  ].join(',');

  const body = {
    textQuery: query,
    languageCode: 'es',
    regionCode: 'ES',
    pageSize: 12,
    locationBias: {
      circle: {
        center: { latitude: lat, longitude: lng },
        radius
      }
    }
  };

  try {
    const res = await fetch('https://places.googleapis.com/v1/places:searchText', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': key,
        'X-Goog-FieldMask': fieldMask
      },
      body: JSON.stringify(body)
    });

    const text = await res.text();
    let data;
    try { data = JSON.parse(text); } catch { data = { raw: text }; }

    if (!res.ok) {
      return json(res.status, {
        error: 'Google Places respondió con error',
        status: res.status,
        details: data
      });
    }

    const places = (data.places || []).map(normalisePlace).filter(p => p.location);
    return json(200, { query, places, count: places.length, provider: 'google-places-new' });
  } catch (err) {
    return json(500, { error: 'No se pudo consultar Google Places', message: err.message });
  }
};
