/* FestaMap by Incubadoo · Beta real
   Static-first app based on the original alpha3 concept: map, editorial desk,
   source states, photos and Netlify drop deployment. */

const CONFIG = window.FESTAMAP_CONFIG || {};

const FESTAMAP = {
  version: '0.6-real-beta-places',
  appUrl: window.location.origin || 'https://festamap-beta.netlify.app',
  replanellWhatsApp: CONFIG.replanellWhatsapp || '34608636136',
  map: {
    provider: CONFIG.mapProvider || 'auto',
    googleMapsApiKey: CONFIG.googleMapsApiKey || '',
    googleMapId: CONFIG.googleMapId || '',
    defaultCenter: CONFIG.defaultCenter || { lat: 38.955, lng: -0.135 },
    defaultZoom: CONFIG.defaultZoom || 10
  },
  places: {
    mode: CONFIG.placesMode || 'server',
    endpoint: CONFIG.placesEndpoint || '/.netlify/functions/places-search'
  },
  keys: {
    events: 'festamap.realbeta.events.v4',
    photos: 'festamap.realbeta.photos.v2',
    audit: 'festamap.realbeta.audit.v2',
    radar: 'festamap.realbeta.radar.v1',
    hiddenSeeds: 'festamap.realbeta.hiddenSeeds.v1'
  }
};

const MUNICIPIOS = {
  'Oliva': { comarca: 'La Safor', lat: 38.9197, lng: -0.1193 },
  'Gandia': { comarca: 'La Safor', lat: 38.9680, lng: -0.1845 },
  'Tavernes de la Valldigna': { comarca: 'La Safor', lat: 39.0711, lng: -0.2676 },
  'Daimús': { comarca: 'La Safor', lat: 38.9712, lng: -0.1531 },
  'L’Alqueria de la Comtessa': { comarca: 'La Safor', lat: 38.9353, lng: -0.1515 },
  "L'Alqueria de la Comtessa": { comarca: 'La Safor', lat: 38.9353, lng: -0.1515 },
  'Barx': { comarca: 'La Safor', lat: 39.0127, lng: -0.3012 },
  'Bellreguard': { comarca: 'La Safor', lat: 38.9435, lng: -0.1629 },
  'Piles': { comarca: 'La Safor', lat: 38.9414, lng: -0.1327 },
  'Miramar': { comarca: 'La Safor', lat: 38.9503, lng: -0.1408 },
  'Xeraco': { comarca: 'La Safor', lat: 39.0332, lng: -0.2161 },
  'Dénia': { comarca: 'Marina Alta', lat: 38.8408, lng: 0.1057 },
  'Xàbia': { comarca: 'Marina Alta', lat: 38.7890, lng: 0.1661 },
  'Pego': { comarca: 'Marina Alta', lat: 38.8439, lng: -0.1175 },
  'Ondara': { comarca: 'Marina Alta', lat: 38.8297, lng: 0.0172 }
};

const FALLBACK_EVENTS = [
  {
    id: 'fallback-replanell',
    title: 'Kiosko Replanell · temporada 2026',
    date: '2026-06-20',
    endDate: '2026-09-15',
    time: '20:00',
    category: 'Chiringuito',
    type: 'Tardeo / Copas',
    municipality: 'Oliva',
    comarca: 'La Safor',
    venue: 'Kiosko Replanell',
    lat: 38.8958,
    lng: -0.0658,
    summary: 'Ficha piloto Replanell con música, copas, paellas y reserva por WhatsApp.',
    status: 'candidate_social',
    sourceUrl: 'https://www.instagram.com/kiosko_replanell/',
    sourceLabel: 'Instagram público · Kiosko Replanell',
    tags: ['replanell','tardeo','copas','rock','40plus'],
    whatsapp: '34608636136',
    confidence: .74,
    featured: true
  }
];

const FALLBACK_SOURCES = [];

const state = {
  seedEvents: [],
  sources: [],
  userEvents: [],
  photos: [],
  audit: [],
  hiddenSeeds: [],
  placesResults: [],
  placesLastQuery: '',
  filtered: [],
  selectedId: null,
  filters: {
    search: '',
    quick: 'all',
    comarca: 'all',
    status: 'all',
    category: 'all'
  },
  map: null,
  mapProvider: 'none',
  googleInfoWindow: null,
  layers: {
    markers: null,
    heat: null,
    photos: null
  },
  deferredInstall: null
};

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

function normalise(str = '') {
  return String(str)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function unique(arr) { return Array.from(new Set(arr.filter(Boolean))); }

function readLocal(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
}
function writeLocal(key, value) { localStorage.setItem(key, JSON.stringify(value)); }

function todayIso() {
  const d = new Date();
  return d.toISOString().slice(0, 10);
}

function currentBetaToday() {
  // Snapshot day of the beta. The app still works after this date, but seed data is a June 2026 snapshot.
  return '2026-06-20';
}

function dateLabel(event) {
  const date = event.date || '';
  const time = event.time || '';
  const end = event.endDate && event.endDate !== date ? ` → ${formatDate(event.endDate)}` : '';
  return `${formatDate(date)}${end}${time ? ` · ${time}` : ''}`;
}

function formatDate(iso) {
  if (!iso) return 'Sin fecha';
  const [y, m, d] = iso.split('-').map(Number);
  const date = new Date(y, (m || 1) - 1, d || 1);
  return date.toLocaleDateString('es-ES', { weekday: 'short', day: '2-digit', month: 'short' });
}

function statusLabel(status) {
  const map = {
    verified_source: 'Verificado fuente',
    verified_manual: 'Verificado manual',
    candidate_social: 'Candidato social',
    needs_review: 'Pendiente',
    rejected: 'Rechazado'
  };
  return map[status] || status || 'Pendiente';
}

function statusClass(status) {
  if (String(status).startsWith('verified')) return 'verified';
  return 'candidate';
}

function isReplanell(event) {
  const s = `${event.title} ${event.venue} ${(event.tags || []).join(' ')}`;
  return normalise(s).includes('replanell');
}

function toast(message) {
  const el = $('#toast');
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove('show'), 2800);
}

function logAudit(action, detail = '') {
  const item = { id: `audit-${Date.now()}`, at: new Date().toISOString(), action, detail };
  state.audit.unshift(item);
  state.audit = state.audit.slice(0, 40);
  writeLocal(FESTAMAP.keys.audit, state.audit);
  renderAudit();
}

async function loadJson(path, fallback) {
  try {
    const res = await fetch(path, { cache: 'no-store' });
    if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
    return await res.json();
  } catch (err) {
    console.warn('FestaMap: fallback for', path, err);
    return fallback;
  }
}

async function boot() {
  state.seedEvents = await loadJson('/data/events.seed.json', FALLBACK_EVENTS);
  state.sources = await loadJson('/data/sources.json', FALLBACK_SOURCES);
  state.userEvents = readLocal(FESTAMAP.keys.events, []);
  state.photos = readLocal(FESTAMAP.keys.photos, []);
  state.audit = readLocal(FESTAMAP.keys.audit, []);
  state.hiddenSeeds = readLocal(FESTAMAP.keys.hiddenSeeds, []);

  fillMunicipios();
  setupNavigation();
  setupFilters();
  setupForms();
  setupButtons();
  setupInstall();
  setupQR();
  buildCategoryOptions();
  applyFilters();
  await initMap();
  renderAll();
  logAudit('Beta cargada', `${allEvents().length} eventos disponibles`);

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }
}

function allEvents() {
  return [...state.seedEvents.filter(e => !state.hiddenSeeds.includes(e.id)), ...state.userEvents].map(e => ({
    status: 'needs_review',
    tags: [],
    confidence: .5,
    ...e,
    lat: Number(e.lat) || undefined,
    lng: Number(e.lng) || undefined
  }));
}

function fillMunicipios() {
  const dl = $('#municipios');
  dl.innerHTML = Object.keys(MUNICIPIOS).sort().map(name => `<option value="${escapeHtml(name)}"></option>`).join('');
}

function buildCategoryOptions() {
  const cats = unique(allEvents().map(e => e.category)).sort();
  const select = $('#categoryFilter');
  select.innerHTML = '<option value="all">Todas</option>' + cats.map(c => `<option>${escapeHtml(c)}</option>`).join('');
}

function setupNavigation() {
  const navButtons = $$('[data-view]');
  navButtons.forEach(btn => btn.addEventListener('click', () => activateView(btn.dataset.view)));
  $$('[data-jump]').forEach(btn => btn.addEventListener('click', () => {
    const view = btn.dataset.jump;
    activateView(view);
    if (btn.dataset.filterJump) {
      state.filters.quick = btn.dataset.filterJump;
      syncQuickChips();
      applyFilters();
      renderAll();
    }
  }));
  $('[data-view-link="mapa"]')?.addEventListener('click', e => { e.preventDefault(); activateView('mapa'); });

  const initial = location.hash.replace('#', '') || 'mapa';
  if ($(`#view-${initial}`)) activateView(initial, false);
}

function activateView(view, push = true) {
  $$('.view').forEach(v => v.classList.toggle('active', v.id === `view-${view}`));
  $$('[data-view]').forEach(b => b.classList.toggle('active', b.dataset.view === view));
  const section = $(`#view-${view}`);
  $('#viewTitle').textContent = section?.dataset.title || 'FestaMap';
  if (push) history.replaceState(null, '', `#${view}`);
  if (view === 'mapa') setTimeout(refreshMapSize, 120);
}

function setupFilters() {
  $('#searchInput').addEventListener('input', e => { state.filters.search = e.target.value; applyAndRender(); });
  $('#comarcaFilter').addEventListener('change', e => { state.filters.comarca = e.target.value; applyAndRender(); });
  $('#statusFilter').addEventListener('change', e => { state.filters.status = e.target.value; applyAndRender(); });
  $('#categoryFilter').addEventListener('change', e => { state.filters.category = e.target.value; applyAndRender(); });
  $('#heatToggle').addEventListener('change', renderMapLayers);
  $('#photoToggle').addEventListener('change', renderMapLayers);
  $('#quickFilters').addEventListener('click', e => {
    const btn = e.target.closest('[data-quick]');
    if (!btn) return;
    state.filters.quick = btn.dataset.quick;
    syncQuickChips();
    applyAndRender();
  });
}

function syncQuickChips() {
  $$('#quickFilters .chip').forEach(chip => chip.classList.toggle('active', chip.dataset.quick === state.filters.quick));
}

function applyAndRender() {
  applyFilters();
  renderAll();
}

function applyFilters() {
  const f = state.filters;
  const q = normalise(f.search);
  const today = currentBetaToday();
  const tomorrow = '2026-06-21';
  state.filtered = allEvents().filter(event => {
    const blob = normalise([
      event.title, event.summary, event.category, event.type, event.municipality, event.comarca, event.venue,
      ...(event.tags || [])
    ].join(' '));
    if (q && !blob.includes(q)) return false;
    if (f.comarca !== 'all' && event.comarca !== f.comarca) return false;
    if (f.status !== 'all' && event.status !== f.status) return false;
    if (f.category !== 'all' && event.category !== f.category) return false;
    switch (f.quick) {
      case 'today': return event.date <= today && (event.endDate || event.date) >= today;
      case 'tomorrow': return event.date <= tomorrow && (event.endDate || event.date) >= tomorrow;
      case 'weekend': return ['2026-06-20', '2026-06-21'].some(d => event.date <= d && (event.endDate || event.date) >= d);
      case 'replanell': return isReplanell(event);
      case 'tardeo': return blob.includes('tardeo') || blob.includes('copas') || blob.includes('chiringuito');
      case 'musica': return blob.includes('musica') || blob.includes('concierto') || blob.includes('rock') || blob.includes('festival');
      case '40plus': return blob.includes('40plus') || blob.includes('50plus') || blob.includes('40+/50+') || blob.includes('adultos');
      case 'verified': return String(event.status).startsWith('verified');
      case 'candidate': return !String(event.status).startsWith('verified');
      default: return true;
    }
  }).sort((a, b) => `${a.date} ${a.time || ''}`.localeCompare(`${b.date} ${b.time || ''}`));
}

function renderAll() {
  renderStats();
  renderEventList();
  renderMapLayers();
  renderReplanell();
  renderCandidates();
  renderSources();
  renderPhotos();
  renderPlacesRadarResults();
  renderAudit();
}

function renderStats() {
  const events = allEvents();
  $('#statTotal').textContent = events.length;
  $('#statVerified').textContent = events.filter(e => String(e.status).startsWith('verified')).length;
  $('#statCandidates').textContent = events.filter(e => !String(e.status).startsWith('verified')).length;
  $('#statReplanell').textContent = events.filter(isReplanell).length;
  const providerName = state.mapProvider === 'google' ? 'Google Maps' : (state.mapProvider === 'leaflet' ? 'OpenStreetMap' : 'mapa');
  $('#mapSubtitle').textContent = `${state.filtered.length} visibles · ${providerName} · snapshot 20/06/2026`;
}

function renderEventList() {
  const el = $('#eventList');
  if (!state.filtered.length) {
    el.innerHTML = `<div class="event-card"><h4>No hay eventos con ese filtro</h4><p>Prueba otro filtro o publica un evento desde la mesa beta.</p></div>`;
    return;
  }
  el.innerHTML = state.filtered.map(eventCardHtml).join('');
  el.querySelectorAll('[data-event-id]').forEach(card => card.addEventListener('click', e => {
    if (e.target.closest('a,button')) return;
    selectEvent(card.dataset.eventId, true);
  }));
  el.querySelectorAll('[data-accept]').forEach(btn => btn.addEventListener('click', e => {
    e.stopPropagation();
    setEventStatus(btn.dataset.accept, 'verified_manual');
  }));
  el.querySelectorAll('[data-delete]').forEach(btn => btn.addEventListener('click', e => {
    e.stopPropagation();
    deleteLocalEvent(btn.dataset.delete);
  }));
}

function eventCardHtml(event) {
  const isRep = isReplanell(event);
  const status = statusClass(event.status);
  const local = state.userEvents.some(e => e.id === event.id);
  const whatsapp = event.whatsapp ? `https://wa.me/${event.whatsapp}?text=${encodeURIComponent('Hola, he visto este plan en FestaMap: ' + event.title)}` : '';
  return `
    <article class="event-card ${state.selectedId === event.id ? 'selected' : ''}" data-event-id="${escapeHtml(event.id)}">
      <div class="event-meta">
        <span class="badge ${status}">${status === 'verified' ? '✓' : '·'} ${statusLabel(event.status)}</span>
        ${isRep ? '<span class="badge replanell">Replanell</span>' : ''}
        <span class="badge">${escapeHtml(event.category || 'Evento')}</span>
      </div>
      <h4>${escapeHtml(event.title)}</h4>
      <p><strong>${escapeHtml(dateLabel(event))}</strong> · ${escapeHtml(event.municipality || '')}</p>
      <p>${escapeHtml(event.summary || '').slice(0, 190)}${(event.summary || '').length > 190 ? '…' : ''}</p>
      <div class="event-actions">
        ${event.sourceUrl ? `<a href="${escapeAttr(event.sourceUrl)}" target="_blank" rel="noopener">Fuente</a>` : ''}
        ${whatsapp ? `<a href="${whatsapp}" target="_blank" rel="noopener">WhatsApp</a>` : ''}
        ${!String(event.status).startsWith('verified') ? `<button class="ghost" data-accept="${escapeAttr(event.id)}">Verificar</button>` : ''}
        ${local ? `<button class="ghost" data-delete="${escapeAttr(event.id)}">Borrar</button>` : ''}
      </div>
    </article>`;
}

function selectEvent(id, pan = false) {
  state.selectedId = id;
  const event = allEvents().find(e => e.id === id);
  renderEventList();
  if (event && state.map && Number.isFinite(event.lat) && Number.isFinite(event.lng) && pan) {
    if (state.mapProvider === 'google' && window.google?.maps) {
      state.map.panTo({ lat: event.lat, lng: event.lng });
      if (state.map.getZoom() < 13) state.map.setZoom(13);
    } else if (state.mapProvider === 'leaflet') {
      state.map.setView([event.lat, event.lng], Math.max(state.map.getZoom(), 13), { animate: true });
    }
  }
}

async function initMap() {
  const key = String(FESTAMAP.map.googleMapsApiKey || '').trim();
  const preferred = FESTAMAP.map.provider;
  if ((preferred === 'google' || preferred === 'auto') && key) {
    try {
      await loadGoogleMaps(key);
      initGoogleMap();
      logAudit('Mapa Google activo', 'Maps JavaScript API cargada');
      return;
    } catch (err) {
      console.warn('FestaMap: Google Maps no disponible, fallback a OSM', err);
      logAudit('Fallback mapa', 'Google Maps no cargó; usando OpenStreetMap');
    }
  }
  initLeafletMap();
}

function loadGoogleMaps(key) {
  if (window.google?.maps) return Promise.resolve();
  if (window.__festamapGooglePromise) return window.__festamapGooglePromise;
  window.__festamapGooglePromise = new Promise((resolve, reject) => {
    const cb = `__festamapGoogleReady_${Date.now()}`;
    const script = document.createElement('script');
    window[cb] = () => { delete window[cb]; resolve(); };
    const params = new URLSearchParams({ key, v: 'weekly', language: 'es', region: 'ES', libraries: 'places', callback: cb });
    if (FESTAMAP.map.googleMapId) params.set('map_ids', FESTAMAP.map.googleMapId);
    script.src = `https://maps.googleapis.com/maps/api/js?${params.toString()}`;
    script.async = true;
    script.defer = true;
    script.onerror = () => reject(new Error('No se pudo cargar Google Maps'));
    document.head.appendChild(script);
    setTimeout(() => reject(new Error('Tiempo de espera cargando Google Maps')), 9000);
  });
  return window.__festamapGooglePromise;
}

function initGoogleMap() {
  state.mapProvider = 'google';
  const center = FESTAMAP.map.defaultCenter;
  const options = {
    center,
    zoom: FESTAMAP.map.defaultZoom,
    mapTypeControl: false,
    streetViewControl: false,
    fullscreenControl: true,
    gestureHandling: 'greedy',
    clickableIcons: true,
    styles: googleMapStyle()
  };
  if (FESTAMAP.map.googleMapId) options.mapId = FESTAMAP.map.googleMapId;
  state.map = new google.maps.Map($('#map'), options);
  state.googleInfoWindow = new google.maps.InfoWindow({ maxWidth: 300 });
  state.layers = { markers: [], heat: [], photos: [] };
  $('#mapFallback').hidden = true;
  renderMapLayers();
}

function initLeafletMap() {
  if (!window.L) {
    $('#mapFallback').hidden = false;
    state.mapProvider = 'none';
    return;
  }
  state.mapProvider = 'leaflet';
  const center = FESTAMAP.map.defaultCenter;
  state.map = L.map('map', { zoomControl: true, scrollWheelZoom: true }).setView([center.lat, center.lng], FESTAMAP.map.defaultZoom);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap contributors'
  }).addTo(state.map);
  state.layers.markers = L.layerGroup().addTo(state.map);
  state.layers.heat = L.layerGroup().addTo(state.map);
  state.layers.photos = L.layerGroup().addTo(state.map);
  $('#mapFallback').hidden = true;
  renderMapLayers();
}

function refreshMapSize() {
  if (!state.map) return;
  if (state.mapProvider === 'leaflet') state.map.invalidateSize();
  if (state.mapProvider === 'google' && window.google?.maps) {
    const center = state.map.getCenter();
    google.maps.event.trigger(state.map, 'resize');
    if (center) state.map.setCenter(center);
  }
}

function renderMapLayers() {
  if (!state.map) return;
  if (state.mapProvider === 'google') return renderGoogleMapLayers();
  if (state.mapProvider === 'leaflet') return renderLeafletMapLayers();
}

function renderLeafletMapLayers() {
  if (!state.layers.markers) return;
  const markers = state.layers.markers;
  const heat = state.layers.heat;
  const photos = state.layers.photos;
  markers.clearLayers(); heat.clearLayers(); photos.clearLayers();
  const bounds = [];
  state.filtered.forEach(event => {
    if (!Number.isFinite(event.lat) || !Number.isFinite(event.lng)) return;
    const cls = isReplanell(event) ? 'replanell' : statusClass(event.status);
    const icon = L.divIcon({ className: '', html: `<div class="fm-marker ${cls}"><span></span></div>`, iconSize: [32, 32], iconAnchor: [16, 31], popupAnchor: [0, -26] });
    const marker = L.marker([event.lat, event.lng], { icon }).addTo(markers);
    marker.bindPopup(popupHtml(event));
    marker.on('click', () => selectEvent(event.id, false));
    bounds.push([event.lat, event.lng]);
    if ($('#heatToggle').checked) {
      L.circle([event.lat, event.lng], {
        radius: isReplanell(event) ? 1300 : 850,
        color: isReplanell(event) ? '#FF9F1C' : '#1DD3B0',
        fillColor: isReplanell(event) ? '#FF9F1C' : '#1DD3B0',
        fillOpacity: isReplanell(event) ? 0.18 : 0.10,
        weight: 1
      }).addTo(heat);
    }
  });
  if ($('#photoToggle').checked) {
    state.photos.forEach(photo => {
      const loc = MUNICIPIOS[photo.municipality] || MUNICIPIOS['Oliva'];
      const icon = L.divIcon({ className: '', html: '<div class="fm-photo-marker"></div>', iconSize: [18, 18], iconAnchor: [9, 9] });
      L.marker([loc.lat + (Math.random()-.5)*.004, loc.lng + (Math.random()-.5)*.004], { icon })
        .bindPopup(`<strong>${escapeHtml(photo.caption || 'Foto')}</strong><br><img src="${escapeAttr(photo.dataUrl)}" style="width:170px;border-radius:12px;margin-top:8px"/>`)
        .addTo(photos);
    });
  }
  if (bounds.length) {
    try { state.map.fitBounds(bounds, { padding: [42, 42], maxZoom: 13 }); } catch {}
  }
}

function renderGoogleMapLayers() {
  clearGoogleLayers();
  const bounds = new google.maps.LatLngBounds();
  let hasBounds = false;
  state.filtered.forEach(event => {
    if (!Number.isFinite(event.lat) || !Number.isFinite(event.lng)) return;
    const cls = isReplanell(event) ? 'replanell' : statusClass(event.status);
    const position = { lat: event.lat, lng: event.lng };
    const marker = new google.maps.Marker({
      map: state.map,
      position,
      title: event.title,
      icon: googleMarkerIcon(cls)
    });
    marker.addListener('click', () => {
      state.googleInfoWindow.setContent(popupHtml(event));
      state.googleInfoWindow.open({ map: state.map, anchor: marker });
      selectEvent(event.id, false);
    });
    state.layers.markers.push(marker);
    bounds.extend(position);
    hasBounds = true;
    if ($('#heatToggle').checked) {
      const color = isReplanell(event) ? '#FF9F1C' : '#1DD3B0';
      const circle = new google.maps.Circle({
        map: state.map,
        center: position,
        radius: isReplanell(event) ? 1300 : 850,
        strokeColor: color,
        strokeOpacity: 0.65,
        strokeWeight: 1,
        fillColor: color,
        fillOpacity: isReplanell(event) ? 0.18 : 0.10
      });
      state.layers.heat.push(circle);
    }
  });
  if ($('#photoToggle').checked) {
    state.photos.forEach(photo => {
      const loc = MUNICIPIOS[photo.municipality] || MUNICIPIOS['Oliva'];
      const position = { lat: loc.lat + (Math.random()-.5)*.004, lng: loc.lng + (Math.random()-.5)*.004 };
      const marker = new google.maps.Marker({ map: state.map, position, icon: googlePhotoIcon(), title: photo.caption || 'Foto FestaMap' });
      marker.addListener('click', () => {
        state.googleInfoWindow.setContent(`<strong>${escapeHtml(photo.caption || 'Foto')}</strong><br><img src="${escapeAttr(photo.dataUrl)}" style="width:170px;border-radius:12px;margin-top:8px"/>`);
        state.googleInfoWindow.open({ map: state.map, anchor: marker });
      });
      state.layers.photos.push(marker);
    });
  }
  if (hasBounds) {
    state.map.fitBounds(bounds, 48);
    google.maps.event.addListenerOnce(state.map, 'idle', () => {
      if (state.map.getZoom() > 13) state.map.setZoom(13);
    });
  }
}

function clearGoogleLayers() {
  ['markers', 'heat', 'photos'].forEach(k => {
    (state.layers[k] || []).forEach(obj => obj.setMap?.(null));
    state.layers[k] = [];
  });
}

function googleMarkerIcon(cls) {
  const fills = {
    verified: ['#1DD3B0', '#195D79'],
    candidate: ['#FF9F1C', '#FF5A3D'],
    replanell: ['#1DD3B0', '#FF9F1C']
  };
  const [a, b] = fills[cls] || fills.candidate;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="40" height="44" viewBox="0 0 40 44"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><path d="M20 42s16-14.2 16-26A16 16 0 1 0 4 16c0 11.8 16 26 16 26Z" fill="url(#g)" stroke="#fff" stroke-width="3"/><circle cx="20" cy="16" r="6" fill="#FFF9EF"/></svg>`;
  return { url: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg), scaledSize: new google.maps.Size(40, 44), anchor: new google.maps.Point(20, 42) };
}

function googlePhotoIcon() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 22 22"><circle cx="11" cy="11" r="9" fill="#8b5cf6" stroke="#fff" stroke-width="3"/></svg>`;
  return { url: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg), scaledSize: new google.maps.Size(22, 22), anchor: new google.maps.Point(11, 11) };
}

function googleMapStyle() {
  return [
    { featureType: 'poi.business', elementType: 'labels', stylers: [{ visibility: 'on' }] },
    { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#E9F2F0' }] },
    { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#BFE8E2' }] },
    { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#FFFFFF' }] },
    { featureType: 'road', elementType: 'labels.text.fill', stylers: [{ color: '#315060' }] },
    { featureType: 'landscape', elementType: 'geometry', stylers: [{ color: '#FFF9EF' }] }
  ];
}

function popupHtml(event) {
  const whatsapp = event.whatsapp ? `<a href="https://wa.me/${event.whatsapp}?text=${encodeURIComponent('Hola, he visto este plan en FestaMap: ' + event.title)}" target="_blank" rel="noopener">Reservar por WhatsApp</a>` : '';
  return `<div class="popup-card"><strong>${escapeHtml(event.title)}</strong><br><span>${escapeHtml(dateLabel(event))}</span><br><span>${escapeHtml(event.venue || event.municipality || '')}</span><p>${escapeHtml(event.summary || '').slice(0, 150)}${(event.summary || '').length > 150 ? '…' : ''}</p>${event.sourceUrl ? `<a href="${escapeAttr(event.sourceUrl)}" target="_blank" rel="noopener">Fuente</a>` : ''}${whatsapp ? '<br>' + whatsapp : ''}</div>`;
}

function renderReplanell() {
  const repEvents = allEvents().filter(isReplanell).sort((a,b) => `${a.date} ${a.time || ''}`.localeCompare(`${b.date} ${b.time || ''}`));
  $('#replanellWhatsapp').href = `https://wa.me/${FESTAMAP.replanellWhatsApp}?text=${encodeURIComponent('Hola Replanell, he visto vuestra agenda en FestaMap y quería reservar.')}`;
  const url = `${FESTAMAP.appUrl}/#replanell`;
  $('#qrImg').src = `https://api.qrserver.com/v1/create-qr-code/?size=360x360&margin=16&data=${encodeURIComponent(url)}`;
  $('#replanellEvents').innerHTML = repEvents.map(e => `
    <div class="mini-row">
      <strong>${escapeHtml(e.title)}</strong>
      <span>${escapeHtml(dateLabel(e))} · ${escapeHtml(statusLabel(e.status))}</span><br>
      <span>${escapeHtml(e.summary || '')}</span>
    </div>`).join('') || '<div class="mini-row">No hay eventos Replanell cargados.</div>';
}

function renderPlacesRadarResults() {
  const box = $('#placesRadarResults');
  if (!box) return;
  if (!state.placesResults.length) {
    box.innerHTML = '<div class="places-empty">Sin resultados Places todavía. Lanza una búsqueda para crear sedes candidatas.</div>';
    return;
  }
  box.innerHTML = state.placesResults.map(place => {
    const rating = place.rating ? `${place.rating}★${place.userRatingCount ? ` · ${place.userRatingCount} reseñas` : ''}` : 'sin rating';
    const type = place.primaryTypeDisplayName || (place.types || []).slice(0,2).join(', ') || 'local';
    const mapsUrl = place.googleMapsUri || googleMapsSearchUrl(place);
    return `<article class="place-row">
      <strong>${escapeHtml(place.name || 'Lugar sin nombre')}</strong>
      <span>${escapeHtml(type)} · ${escapeHtml(rating)}</span>
      <p>${escapeHtml(place.formattedAddress || '')}</p>
      <div class="event-actions">
        ${mapsUrl ? `<a href="${escapeAttr(mapsUrl)}" target="_blank" rel="noopener">Abrir Maps</a>` : ''}
        ${place.websiteUri ? `<a href="${escapeAttr(place.websiteUri)}" target="_blank" rel="noopener">Web</a>` : ''}
        <button class="ghost" data-add-place="${escapeAttr(place.placeId || place.id || place.name)}">Añadir candidato</button>
      </div>
    </article>`;
  }).join('');
  $$('[data-add-place]').forEach(btn => btn.addEventListener('click', () => {
    const place = state.placesResults.find(p => String(p.placeId || p.id || p.name) === String(btn.dataset.addPlace));
    if (place) addPlaceCandidate(place);
  }));
}

function googleMapsSearchUrl(place) {
  const q = encodeURIComponent(`${place.name || ''} ${place.formattedAddress || ''}`.trim());
  return place.placeId ? `https://www.google.com/maps/search/?api=1&query=${q}&query_place_id=${encodeURIComponent(place.placeId)}` : `https://www.google.com/maps/search/?api=1&query=${q}`;
}

function renderCandidates() {
  const candidates = allEvents().filter(e => !String(e.status).startsWith('verified')).sort((a,b) => (b.confidence || 0) - (a.confidence || 0));
  $('#candidateList').innerHTML = candidates.map(e => `
    <article class="candidate-row">
      <strong>${escapeHtml(e.title)}</strong>
      <span>${escapeHtml(e.sourceLabel || e.channel || 'Fuente pendiente')} · confianza ${Math.round((e.confidence || 0) * 100)}%</span>
      <p>${escapeHtml(e.summary || '').slice(0, 180)}${(e.summary || '').length > 180 ? '…' : ''}</p>
      <div class="event-actions">
        ${e.sourceUrl ? `<a href="${escapeAttr(e.sourceUrl)}" target="_blank" rel="noopener">Abrir fuente</a>` : ''}
        <button class="ghost" data-accept-candidate="${escapeAttr(e.id)}">Aprobar</button>
      </div>
    </article>`).join('') || '<div class="candidate-row">No hay candidatos pendientes.</div>';
  $$('[data-accept-candidate]').forEach(btn => btn.addEventListener('click', () => setEventStatus(btn.dataset.acceptCandidate, 'verified_manual')));
}

function renderSources() {
  $('#sourceList').innerHTML = state.sources.map(s => `
    <article class="source-row">
      <strong>${escapeHtml(s.name)}</strong>
      <span>${escapeHtml(s.type)} · ${escapeHtml(statusLabel(s.status))}</span>
      <p>${escapeHtml(s.summary || '')}</p>
      <p><em>${escapeHtml(s.usePolicy || '')}</em></p>
      <a href="${escapeAttr(s.url)}" target="_blank" rel="noopener">Abrir fuente</a>
    </article>`).join('') || '<div class="source-row">Fuentes no cargadas.</div>';
}

function renderPhotos() {
  $('#photoWall').innerHTML = state.photos.map(p => `
    <article class="photo-card">
      <img src="${escapeAttr(p.dataUrl)}" alt="${escapeAttr(p.caption || 'Foto FestaMap')}" />
      <p>${escapeHtml(p.caption || 'Sin pie')} · ${escapeHtml(p.municipality || '')}</p>
    </article>`).join('') || '<p class="form-hint">Aún no hay fotos locales.</p>';
}

function renderAudit() {
  const box = $('#auditBox');
  if (!box) return;
  box.innerHTML = state.audit.slice(0, 8).map(a => `<div class="audit-row"><strong>${escapeHtml(a.action)}</strong><br>${new Date(a.at).toLocaleString('es-ES')} · ${escapeHtml(a.detail || '')}</div>`).join('') || '<div class="audit-row">Sin actividad todavía.</div>';
}

function setupForms() {
  const eventForm = $('#eventForm');
  eventForm.date.value = currentBetaToday();
  eventForm.addEventListener('submit', e => {
    e.preventDefault();
    const fd = new FormData(eventForm);
    const municipality = (fd.get('municipality') || '').toString().trim() || 'Oliva';
    const loc = MUNICIPIOS[municipality] || {};
    const event = {
      id: `local-${Date.now()}`,
      title: fd.get('title').toString().trim(),
      date: fd.get('date').toString(),
      endDate: fd.get('date').toString(),
      time: fd.get('time').toString(),
      category: fd.get('category').toString().trim() || 'Evento local',
      type: fd.get('category').toString().trim() || 'Evento local',
      municipality,
      comarca: fd.get('comarca').toString() || loc.comarca || 'La Safor',
      lat: Number(fd.get('lat')) || loc.lat || 38.9197,
      lng: Number(fd.get('lng')) || loc.lng || -0.1193,
      venue: municipality,
      summary: fd.get('summary').toString().trim(),
      sourceUrl: fd.get('sourceUrl').toString().trim(),
      sourceLabel: fd.get('sourceUrl') ? 'Fuente manual' : 'Alta manual beta',
      status: fd.get('status').toString(),
      confidence: fd.get('status').toString().startsWith('verified') ? .8 : .45,
      tags: fd.get('tags').toString().split(',').map(t => t.trim()).filter(Boolean),
      whatsapp: fd.get('whatsapp').toString().replace(/\D/g, ''),
      price: fd.get('price').toString().trim(),
      channel: 'manual_beta',
      updatedAt: new Date().toISOString()
    };
    state.userEvents.unshift(event);
    writeLocal(FESTAMAP.keys.events, state.userEvents);
    buildCategoryOptions();
    applyAndRender();
    logAudit('Evento guardado', event.title);
    toast('Evento añadido a la beta');
    eventForm.reset();
    eventForm.date.value = currentBetaToday();
    activateView('mapa');
    state.filters.quick = 'all';
    syncQuickChips();
    applyAndRender();
    setTimeout(() => selectEvent(event.id, true), 200);
  });

  $('#photoForm').addEventListener('submit', async e => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const file = fd.get('photo');
    if (!file || !file.size) { toast('Elige una foto'); return; }
    const dataUrl = await fileToDataUrl(file);
    const photo = {
      id: `photo-${Date.now()}`,
      dataUrl,
      caption: fd.get('caption').toString().trim(),
      municipality: fd.get('municipality').toString().trim() || 'Oliva',
      createdAt: new Date().toISOString()
    };
    state.photos.unshift(photo);
    state.photos = state.photos.slice(0, 12);
    writeLocal(FESTAMAP.keys.photos, state.photos);
    renderPhotos();
    renderMapLayers();
    logAudit('Foto local añadida', photo.caption || photo.municipality);
    toast('Foto añadida a la capa beta');
    e.currentTarget.reset();
  });
}

function setupButtons() {
  $('#resetDemoBtn').addEventListener('click', () => {
    localStorage.removeItem(FESTAMAP.keys.events);
    localStorage.removeItem(FESTAMAP.keys.photos);
    localStorage.removeItem(FESTAMAP.keys.radar);
    localStorage.removeItem(FESTAMAP.keys.hiddenSeeds);
    state.userEvents = [];
    state.hiddenSeeds = [];
    state.photos = [];
    applyAndRender();
    toast('Datos locales reiniciados');
  });
  $('#copyReplanellUrl').addEventListener('click', async () => {
    const url = `${FESTAMAP.appUrl}/#replanell`;
    try { await navigator.clipboard.writeText(url); toast('URL Replanell copiada'); } catch { toast(url); }
  });
  $('#runRadarBtn').addEventListener('click', runRadarBeta);
  $('#runPlacesBtn')?.addEventListener('click', runPlacesRadar);
  $('#placesQuery')?.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); runPlacesRadar(); } });
  $$('[data-places-query]').forEach(btn => btn.addEventListener('click', () => { $('#placesQuery').value = btn.dataset.placesQuery; runPlacesRadar(); }));
  $('#exportJsonBtn').addEventListener('click', () => downloadFile('festamap-events-beta.json', JSON.stringify(allEvents(), null, 2), 'application/json'));
  $('#exportCsvBtn').addEventListener('click', () => downloadFile('festamap-events-beta.csv', toCsv(allEvents()), 'text/csv;charset=utf-8'));
  $('#downloadSourcesBtn').addEventListener('click', () => downloadFile('festamap-sources-beta.json', JSON.stringify(state.sources, null, 2), 'application/json'));
  $('#clearLocalBtn').addEventListener('click', () => {
    state.userEvents = [];
    writeLocal(FESTAMAP.keys.events, state.userEvents);
    applyAndRender();
    logAudit('Añadidos locales borrados', 'Se conserva semilla real');
    toast('Añadidos locales borrados');
  });
  $('#importCsvBtn').addEventListener('click', importCsv);
}

function setupQR() {
  // Initial QR prepared during renderReplanell as soon as app URL is known.
}

function setupInstall() {
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    state.deferredInstall = e;
    $('#installBtn').hidden = false;
  });
  $('#installBtn').addEventListener('click', async () => {
    if (!state.deferredInstall) return;
    state.deferredInstall.prompt();
    await state.deferredInstall.userChoice.catch(() => null);
    state.deferredInstall = null;
    $('#installBtn').hidden = true;
  });
}

function setEventStatus(id, status) {
  const localIdx = state.userEvents.findIndex(e => e.id === id);
  if (localIdx >= 0) {
    state.userEvents[localIdx].status = status;
    state.userEvents[localIdx].confidence = .82;
    state.userEvents[localIdx].updatedAt = new Date().toISOString();
  } else {
    const seed = state.seedEvents.find(e => e.id === id);
    if (!seed) return;
    const cloned = { ...seed, id: `approved-${seed.id}`, status, confidence: .82, updatedAt: new Date().toISOString(), originId: seed.id };
    state.userEvents.unshift(cloned);
    state.hiddenSeeds.push(seed.id);
    state.hiddenSeeds = unique(state.hiddenSeeds);
    writeLocal(FESTAMAP.keys.hiddenSeeds, state.hiddenSeeds);
  }
  writeLocal(FESTAMAP.keys.events, state.userEvents);
  applyAndRender();
  logAudit('Candidato aprobado', id);
  toast('Evento verificado en la beta');
}

function deleteLocalEvent(id) {
  const before = state.userEvents.length;
  state.userEvents = state.userEvents.filter(e => e.id !== id);
  writeLocal(FESTAMAP.keys.events, state.userEvents);
  applyAndRender();
  if (state.userEvents.length !== before) toast('Evento local borrado');
}


async function runPlacesRadar() {
  const input = $('#placesQuery');
  const query = (input?.value || '').trim() || 'chiringuitos música en vivo Playa de Oliva';
  state.placesLastQuery = query;
  const resultsBox = $('#placesRadarResults');
  if (resultsBox) resultsBox.innerHTML = '<div class="places-empty">Buscando en Google Places…</div>';
  try {
    const results = await searchPlacesServer(query);
    state.placesResults = normalisePlaceResults(results);
    renderPlacesRadarResults();
    logAudit('Radar Places ejecutado', `${state.placesResults.length} locales · ${query}`);
    toast(`Places: ${state.placesResults.length} locales encontrados`);
  } catch (serverErr) {
    console.warn('FestaMap: Places server fallback', serverErr);
    try {
      const results = await searchPlacesClient(query);
      state.placesResults = normalisePlaceResults(results);
      renderPlacesRadarResults();
      logAudit('Radar Places cliente', `${state.placesResults.length} locales · ${query}`);
      toast(`Places cliente: ${state.placesResults.length} locales encontrados`);
    } catch (clientErr) {
      console.error('FestaMap: Places no disponible', clientErr);
      if (resultsBox) resultsBox.innerHTML = `<div class="places-empty"><strong>Places no disponible.</strong><br>${escapeHtml(clientErr.message || serverErr.message || 'Revisa la API key y la función Netlify.')}</div>`;
      logAudit('Radar Places falló', clientErr.message || serverErr.message || 'error');
      toast('Places no disponible: revisa variables/API');
    }
  }
}

async function searchPlacesServer(query) {
  const endpoint = FESTAMAP.places.endpoint || '/.netlify/functions/places-search';
  const url = `${endpoint}?query=${encodeURIComponent(query)}`;
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) {
    const txt = await res.text().catch(() => '');
    throw new Error(`Function Places ${res.status}: ${txt.slice(0, 120)}`);
  }
  const data = await res.json();
  if (!Array.isArray(data.places)) throw new Error('Respuesta Places sin lista de lugares');
  return data.places;
}

function searchPlacesClient(query) {
  return new Promise((resolve, reject) => {
    if (state.mapProvider !== 'google' || !window.google?.maps?.places || !state.map) {
      reject(new Error('Google Places cliente no está cargado. Activa Places API o usa Netlify Functions.'));
      return;
    }
    const center = FESTAMAP.map.defaultCenter;
    const service = new google.maps.places.PlacesService(state.map);
    service.textSearch({
      query,
      location: new google.maps.LatLng(center.lat, center.lng),
      radius: 50000,
      region: 'es'
    }, (results, status) => {
      if (status !== google.maps.places.PlacesServiceStatus.OK || !Array.isArray(results)) {
        reject(new Error(`Places client status: ${status}`));
        return;
      }
      resolve(results.map(place => ({
        placeId: place.place_id,
        name: place.name,
        formattedAddress: place.formatted_address,
        location: place.geometry?.location ? { lat: place.geometry.location.lat(), lng: place.geometry.location.lng() } : null,
        rating: place.rating,
        userRatingCount: place.user_ratings_total,
        types: place.types || [],
        businessStatus: place.business_status,
        googleMapsUri: googleMapsSearchUrl({ placeId: place.place_id, name: place.name, formattedAddress: place.formatted_address }),
        websiteUri: ''
      })));
    });
  });
}

function normalisePlaceResults(results) {
  return (results || []).map((p, idx) => {
    const loc = p.location || p.geometry?.location || {};
    const lat = Number(loc.lat ?? loc.latitude);
    const lng = Number(loc.lng ?? loc.longitude);
    return {
      placeId: p.placeId || p.id || p.place_id || `place-${idx}`,
      name: p.name || p.displayName?.text || 'Lugar sin nombre',
      formattedAddress: p.formattedAddress || p.formatted_address || '',
      location: Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null,
      rating: p.rating || '',
      userRatingCount: p.userRatingCount || p.user_ratings_total || '',
      primaryTypeDisplayName: p.primaryTypeDisplayName || p.primaryType || '',
      types: p.types || [],
      businessStatus: p.businessStatus || p.business_status || '',
      googleMapsUri: p.googleMapsUri || '',
      websiteUri: p.websiteUri || '',
      nationalPhoneNumber: p.nationalPhoneNumber || ''
    };
  }).filter(p => p.location);
}

function addPlaceCandidate(place) {
  const lat = Number(place.location?.lat);
  const lng = Number(place.location?.lng);
  const nearest = nearestMunicipality(lat, lng);
  const tags = unique(['places','venue','local','needs_review', ...(place.types || []).slice(0, 5), tagFromQuery(state.placesLastQuery)]);
  const ratingText = place.rating ? ` Rating Google ${place.rating}${place.userRatingCount ? ` (${place.userRatingCount} reseñas)` : ''}.` : '';
  const phone = String(place.nationalPhoneNumber || '').replace(/\D/g, '');
  const event = {
    id: `places-${Date.now()}-${String(place.placeId || place.name).replace(/[^a-z0-9]/gi, '').slice(0, 16)}`,
    title: `Radar Places · ${place.name}`,
    date: currentBetaToday(),
    endDate: '2026-12-31',
    time: '',
    category: 'Local candidato',
    type: 'Google Places venue',
    municipality: nearest.name,
    comarca: nearest.comarca,
    venue: place.name,
    lat, lng,
    summary: `Local detectado con Google Places como posible sede de tardeo, música, copas o vida local. No es un evento confirmado: requiere revisar agenda, redes o contacto directo antes de publicar.${ratingText}`,
    status: 'needs_review',
    sourceUrl: place.googleMapsUri || googleMapsSearchUrl(place),
    sourceLabel: 'Google Places · censo de locales',
    tags,
    whatsapp: phone.startsWith('34') ? phone : '',
    confidence: place.rating ? .48 : .38,
    channel: 'google_places_radar',
    updatedAt: new Date().toISOString()
  };
  if (state.userEvents.some(e => normalise(e.venue) === normalise(event.venue) && Math.abs((e.lat || 0) - lat) < .0006 && Math.abs((e.lng || 0) - lng) < .0006)) {
    toast('Ese local ya está en la mesa');
    return;
  }
  state.userEvents.unshift(event);
  writeLocal(FESTAMAP.keys.events, state.userEvents);
  buildCategoryOptions();
  applyAndRender();
  logAudit('Places añadido', event.venue);
  toast('Local Places añadido como candidato');
}

function tagFromQuery(query = '') {
  const q = normalise(query);
  if (q.includes('musica') || q.includes('concierto')) return 'musica';
  if (q.includes('tardeo') || q.includes('pub')) return 'tardeo';
  if (q.includes('chiringuito')) return 'chiringuito';
  return 'places';
}

function nearestMunicipality(lat, lng) {
  const rows = Object.entries(MUNICIPIOS).map(([name, loc]) => ({ name, ...loc, d: Math.hypot((loc.lat - lat) * 111, (loc.lng - lng) * 86) }));
  rows.sort((a,b) => a.d - b.d);
  return rows[0] || { name: 'Oliva', comarca: 'La Safor' };
}

function runRadarBeta() {
  const already = readLocal(FESTAMAP.keys.radar, false);
  if (already) { toast('Radar beta ya ejecutado en este navegador'); return; }
  const candidates = [
    {
      id: `radar-replanell-live-${Date.now()}`,
      title: 'Radar · Replanell anuncia música semanal frente al mar',
      date: currentBetaToday(), endDate: '2026-09-15', time: '20:00', category: 'Chiringuito', type: 'Radar social',
      municipality: 'Oliva', comarca: 'La Safor', venue: 'Kiosko Replanell', lat: 38.8958, lng: -0.0658,
      summary: 'Candidato generado por radar beta a partir de la señal social de Replanell: buena música cada semana frente al mar. Requiere confirmar cartel y hora antes de publicar como evento individual.',
      status: 'candidate_social', confidence: .62, sourceUrl: 'https://www.instagram.com/reel/DZR6YkLushF/', sourceLabel: 'Instagram Reel público',
      tags: ['replanell','radar','musica','playa','tardeo'], whatsapp: FESTAMAP.replanellWhatsApp, channel: 'radar_beta'
    },
    {
      id: `radar-agenda365-${Date.now()}`,
      title: 'Radar · Agenda365 como fuente complementaria de eventos locales',
      date: currentBetaToday(), endDate: '2026-12-31', time: '', category: 'Radar', type: 'Fuente externa',
      municipality: 'Oliva', comarca: 'La Safor', venue: 'La Safor', lat: 38.9197, lng: -0.1193,
      summary: 'Fuente candidata para ampliar discovery. No se publica automáticamente: se usa para localizar eventos y pasarlos por revisión editorial.',
      status: 'needs_review', confidence: .5, sourceUrl: 'https://agenda365.es/', sourceLabel: 'Agenda365', tags: ['radar','agenda','fuente'], channel: 'radar_beta'
    }
  ];
  state.userEvents.unshift(...candidates);
  writeLocal(FESTAMAP.keys.events, state.userEvents);
  writeLocal(FESTAMAP.keys.radar, true);
  buildCategoryOptions();
  applyAndRender();
  logAudit('Radar beta ejecutado', `${candidates.length} candidatos añadidos`);
  toast('Radar beta: candidatos añadidos a la mesa');
}

function importCsv() {
  const raw = $('#csvPaste').value.trim();
  if (!raw) { toast('Pega CSV primero'); return; }
  const rows = raw.split(/\r?\n/).filter(Boolean);
  const header = rows[0].split(',').map(h => normalise(h.trim()));
  const get = (cols, name) => cols[header.indexOf(name)] || '';
  const imported = rows.slice(1).map((row, idx) => {
    const cols = parseCsvRow(row);
    const municipality = get(cols, 'municipality') || get(cols, 'municipio') || 'Oliva';
    const loc = MUNICIPIOS[municipality] || MUNICIPIOS['Oliva'];
    return {
      id: `csv-${Date.now()}-${idx}`,
      title: get(cols, 'title') || get(cols, 'titulo') || `Evento importado ${idx + 1}`,
      date: get(cols, 'date') || get(cols, 'fecha') || currentBetaToday(),
      endDate: get(cols, 'date') || get(cols, 'fecha') || currentBetaToday(),
      time: get(cols, 'time') || get(cols, 'hora') || '',
      municipality,
      comarca: loc.comarca,
      lat: loc.lat,
      lng: loc.lng,
      category: get(cols, 'category') || get(cols, 'categoria') || 'Importado',
      type: 'CSV',
      sourceUrl: get(cols, 'sourceurl') || get(cols, 'fuente') || '',
      sourceLabel: 'CSV importado',
      summary: get(cols, 'summary') || get(cols, 'resumen') || 'Importado para revisión editorial.',
      status: 'needs_review',
      confidence: .35,
      tags: ['csv','needs_review'],
      channel: 'csv_beta',
      updatedAt: new Date().toISOString()
    };
  });
  state.userEvents.unshift(...imported);
  writeLocal(FESTAMAP.keys.events, state.userEvents);
  $('#csvPaste').value = '';
  buildCategoryOptions();
  applyAndRender();
  logAudit('CSV importado', `${imported.length} eventos pendientes`);
  toast(`${imported.length} eventos importados`);
}

function parseCsvRow(row) {
  const out = [];
  let cur = '', quote = false;
  for (let i = 0; i < row.length; i++) {
    const ch = row[i];
    if (ch === '"') { quote = !quote; continue; }
    if (ch === ',' && !quote) { out.push(cur.trim()); cur = ''; continue; }
    cur += ch;
  }
  out.push(cur.trim());
  return out;
}

function toCsv(events) {
  const header = ['id','title','date','time','municipality','comarca','category','status','sourceUrl','tags'];
  const rows = events.map(e => header.map(k => csvCell(k === 'tags' ? (e.tags || []).join('|') : e[k] || '')).join(','));
  return header.join(',') + '\n' + rows.join('\n');
}

function csvCell(v) {
  const s = String(v ?? '');
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function downloadFile(filename, content, mime) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  URL.revokeObjectURL(url);
  logAudit('Descarga', filename);
}

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function escapeHtml(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
function escapeAttr(value = '') { return escapeHtml(value); }

window.addEventListener('DOMContentLoaded', boot);
