const fs = require('fs');

function safeString(value, fallback = '') {
  return String(value ?? fallback).replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$/g, '\\$');
}

const config = {
  mapProvider: process.env.FESTAMAP_MAP_PROVIDER || 'auto',
  googleMapsApiKey: process.env.GOOGLE_MAPS_API_KEY || '',
  googleMapId: process.env.GOOGLE_MAP_ID || '',
  defaultCenter: {
    lat: Number(process.env.FESTAMAP_DEFAULT_LAT || 38.955),
    lng: Number(process.env.FESTAMAP_DEFAULT_LNG || -0.135)
  },
  defaultZoom: Number(process.env.FESTAMAP_DEFAULT_ZOOM || 10),
  replanellWhatsapp: process.env.REPLANELL_WHATSAPP || '34608636136',
  supabaseUrl: process.env.SUPABASE_URL || '',
  supabaseAnonKey: process.env.SUPABASE_ANON_KEY || '',
  placesMode: process.env.FESTAMAP_PLACES_MODE || 'server',
  placesEndpoint: process.env.FESTAMAP_PLACES_ENDPOINT || '/.netlify/functions/places-search',
  defaultComarcas: ['La Safor', 'Marina Alta']
};

const out = `// Auto-generado por scripts/build-config.js en Netlify Build.\n// No escribas secretos aquí: las claves de frontend deben estar restringidas por dominio.\nwindow.FESTAMAP_CONFIG = {\n  mapProvider: \`${safeString(config.mapProvider)}\`,\n  googleMapsApiKey: \`${safeString(config.googleMapsApiKey)}\`,\n  googleMapId: \`${safeString(config.googleMapId)}\`,\n  defaultCenter: { lat: ${config.defaultCenter.lat}, lng: ${config.defaultCenter.lng} },\n  defaultZoom: ${config.defaultZoom},\n  replanellWhatsapp: \`${safeString(config.replanellWhatsapp)}\`,\n  supabaseUrl: \`${safeString(config.supabaseUrl)}\`,\n  supabaseAnonKey: \`${safeString(config.supabaseAnonKey)}\`,\n  placesMode: \`${safeString(config.placesMode)}\`,\n  placesEndpoint: \`${safeString(config.placesEndpoint)}\`,\n  defaultComarcas: ['La Safor', 'Marina Alta']\n};\n`;

fs.writeFileSync('config.js', out, 'utf8');
console.log('FestaMap config.js generado. Google Maps key:', config.googleMapsApiKey ? 'OK' : 'NO CONFIGURADA');
console.log('FestaMap Places mode:', config.placesMode, 'endpoint:', config.placesEndpoint);
console.log('Google Places server key:', process.env.GOOGLE_PLACES_API_KEY ? 'OK' : 'NO CONFIGURADA');
