// FestaMap by Incubadoo · configuración beta real
// 1) Pega aquí tu API key de Google Maps, restringida por dominio.
// 2) Mantén mapProvider: 'auto' para usar Google si hay key y OpenStreetMap si falla.
window.FESTAMAP_CONFIG = {
  mapProvider: 'auto',
  googleMapsApiKey: 'PEGA_AQUI_TU_GOOGLE_MAPS_API_KEY',
  googleMapId: '',
  defaultCenter: { lat: 38.955, lng: -0.135 },
  defaultZoom: 10,
  replanellWhatsapp: '34608636136',
  supabaseUrl: '',
  supabaseAnonKey: '',
  placesMode: 'server',
  placesEndpoint: '/.netlify/functions/places-search',
  defaultComarcas: ['La Safor', 'Marina Alta']
};
