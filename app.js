/* =====================================================================
   Rewilder — app.js (v19)
   Data is stored on this device (IndexedDB). No accounts; backups are
   handed to the device share/save sheet for device or cloud folders.
   ===================================================================== */
'use strict';

/* ---------- Settings you can edit ---------- */
const MAP_DEFAULT = { lat: 53.47, lon: -8.42, zoom: 12 }; // ← fallback view
const MAP_LAST_ZOOM = 16;
const MAP_MAX_ZOOM = 22;
const MAP_NATIVE_ZOOM = 19;
const DEFAULT_PLANT = 'Rhododendron ponticum';

const COMMON_PLANTS = [
  'Rhododendron ponticum', 'Himalayan cotoneaster', 'Cherry laurel',
  'Lesser knotweed', 'Japanese knotweed'
];
const PLANT_OTHER = '__other__';
const PLANT_SUGGESTIONS = [
  'Giant knotweed', 'Bohemian knotweed', 'Giant hogweed',
  'Himalayan balsam', 'Himalayan knotweed', 'Giant rhubarb (Gunnera)',
  'Montbretia', 'American skunk cabbage', "Parrot's feather",
  'New Zealand pigmyweed', 'Curly waterweed', "Nuttall's waterweed", 'Fanwort',
  'Winter heliotrope', "Old man's beard", 'Butterfly-bush', 'Sea buckthorn',
  'Sycamore', 'Cotoneaster (other)'
];

const METHODS = [
  'Stem injection (Saw)', 'Stem injection (drill)',
  'Stem injection (hatchet)', 'Hand-pulled', 'Foliar spray'
];
const UNITS = ['m²', 'acre', 'ha', 'm of hedge'];
const M2_PER_ACRE = 4046.8564224;

const HEALTH_RENAME = {
  'All leaves are dark and glossy': 'All leaves look healthy'
};

const NATIVE_TREES = [
  'Alder', 'Alder buckthorn', 'Ash', 'Aspen', 'Bird cherry', 'Blackthorn',
  'Crab apple', 'Downy birch', 'Elder', 'Goat willow', 'Grey willow',
  'Hawthorn', 'Hazel', 'Holly', 'Juniper', 'Pedunculate oak',
  'Purging buckthorn', 'Rowan', "Scot's pine", 'Sessile oak',
  'Silver birch', 'Spindle', 'Strawberry tree', 'Wych elm', 'Whitebeam',
  'Wild cherry', 'Yew'
];
const NONNATIVE_TREES = [
  'Horse chestnut', 'Turkey oak', 'Lawson cypress', 'Leyland cypress',
  'Sitka spruce', 'Lodgepole pine', 'Douglas fir', 'Norway spruce',
  'Copper beech', 'Common beech', 'Holm oak', 'Sweet chestnut'
];
const WILDFLOWERS = [
  'Bluebell', 'Primrose', 'Wood anemone', 'Wild garlic', 'Cowslip',
  'Ox-eye daisy', 'Lesser celandine', 'Marsh marigold', 'Cuckooflower',
  'Meadowsweet', 'Foxglove', 'Red campion', 'Herb Robert',
  'Ragged robin', 'Bugle', 'Wild strawberry'
];
const FUNGI_SUGGESTIONS = [
  'Fly agaric', 'Chanterelle', 'Hedgehog mushroom', 'Wood blewit',
  'Amethyst deceiver', 'Birch polypore', 'Turkey tail',
  'Chicken of the woods', 'Jelly ear', 'Porcelain fungus', 'Penny bun',
  'Beefsteak fungus', 'Death cap', 'Destroying angel', 'Sulphur tuft'
];

const CAT_META = {
  invasive:   { emoji: '🌾', label: 'Invasive plant' },
  native:     { emoji: '🌳', label: 'Native tree' },
  nonnative:  { emoji: '🌲', label: 'Non-native tree' },
  wildflower: { emoji: '🌸', label: 'Wildflower' },
  fungi:      { emoji: '🍄', label: 'Fungi' }
};
const CAT_STYLE = {
  invasive:   { stroke: '#5b87ad', fill: '#aecde9' },
  native:     { stroke: '#5d8f60', fill: '#b7d6b2' },
  nonnative:  { stroke: '#c99a4b', fill: '#f4ddb0' },
  wildflower: { stroke: '#9a6bb5', fill: '#dcc6ea' },
  fungi:      { stroke: '#a0785a', fill: '#dcc8b4' }
};
const FOLLOWUP_STROKE = '#d84315';
const KINDS = Object.keys(CAT_META);
const MAX_PHOTOS = 4;

/* teardrop pins: blue = placed by tap / existing, red = fresh GPS fix */
const PIN_BLUE = '#1565c0', PIN_RED = '#d32f2f';
function pinIcon(color) {
  return L.divIcon({
    className: '',
    html: `<svg width="28" height="40" viewBox="0 0 28 40" xmlns="http://www.w3.org/2000/svg">` +
          `<path d="M14 1C6.8 1 1 6.8 1 14c0 9.6 13 25 13 25s13-15.4 13-25C27 6.8 21.2 1 14 1z" ` +
          `fill="${color}" stroke="#ffffff" stroke-width="2"/>` +
          `<circle cx="14" cy="14" r="4.5" fill="#ffffff"/></svg>`,
    iconSize: [28, 40], iconAnchor: [14, 39], popupAnchor: [0, -36]
  });
}

/* Overpass endpoints tried in order (v19) — the public main server is
   often busy, so failover keeps townland lookups working */
const OVERPASS_SERVERS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter'
];
async function overpassQuery(ql) {
  let lastErr = null;
  for (const base of OVERPASS_SERVERS) {
    try {
      const r = await fetch(base + '?data=' + encodeURIComponent(ql));
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const d = await r.json();
      /* some mirrors answer HTTP 200 with an embedded error — treat as
         a server failure and try the next mirror */
      if (!d || d.error ||
          /runtime error|server ran out|out of memory/i.test(d.remark || ''))
        throw new Error('server error');
      return d;
    } catch (e) { lastErr = e; }
  }
  throw lastErr || new Error('all Overpass servers failed');
}

/* ---------- Small helpers ---------- */
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g,
  c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => (window.crypto && crypto.randomUUID)
  ? crypto.randomUUID()
  : 'r-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);

function toast(msg, ms = 2600) {
  const t = $('toast');
  t.textContent = msg; t.hidden = false;
  clearTimeout(toast._h);
  toast._h = setTimeout(() => { t.hidden = true; }, ms);
}
const pad = (n) => String(n).padStart(2, '0');
function nowForInput(d = new Date()) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` +
         `T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
function fmtDT(iso) {
  if (!iso) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
    const [y, m, d] = iso.split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString(undefined,
      { year: 'numeric', month: 'short', day: 'numeric' });
  }
  const dt = new Date(iso);
  return isNaN(dt) ? iso
    : dt.toLocaleString(undefined, { year: 'numeric', month: 'short',
        day: 'numeric', hour: '2-digit', minute: '2-digit' });
}
function fileStamp(d = new Date()) {
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}`;
}
function download(filename, text, mime) {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 3000);
}
function geodesicArea(latlngs) {
  const R = 6378137, rad = Math.PI / 180;
  let area = 0;
  const n = latlngs.length;
  if (n < 3) return 0;
  for (let i = 0; i < n; i++) {
    const p1 = latlngs[i], p2 = latlngs[(i + 1) % n];
    area += (p2.lng - p1.lng) * rad * (2 + Math.sin(p1.lat * rad) + Math.sin(p2.lat * rad));
  }
  return Math.abs(area * R * R / 2);
}
function distM(a, b) {
  const R = 6378137, rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLng = (b.lng - a.lng) * rad;
  const s = Math.sin(dLat / 2) ** 2 +
            Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}
function pathLengthM(latlngs) {
  let t = 0;
  for (let i = 1; i < latlngs.length; i++) t += distM(latlngs[i - 1], latlngs[i]);
  return t;
}
function fmtArea(m2) {
  if (m2 < 10000) return `${Math.round(m2).toLocaleString()} m²`;
  return `${(m2 / 10000).toFixed(2)} ha (${Math.round(m2).toLocaleString()} m²)`;
}
function fmtLen(m) { return `${Math.round(m).toLocaleString()} m`; }
function centroidOf(poly) {
  let la = 0, lo = 0;
  for (const p of poly) { la += p[0]; lo += p[1]; }
  return { lat: la / poly.length, lng: lo / poly.length };
}

/* ---------- Local database (IndexedDB) ---------- */
const DB_NAME = 'farm-log', DB_STORE = 'records';
let _db = null;
function db() {
  if (_db) return Promise.resolve(_db);
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(DB_STORE, { keyPath: 'id' });
    req.onsuccess = () => { _db = req.result; resolve(_db); };
    req.onerror = () => reject(req.error);
  });
}
const tx = (mode) => db().then(d => d.transaction(DB_STORE, mode).objectStore(DB_STORE));
const dbPut = (rec) => tx('readwrite').then(s => s.put(rec)).then(() => undefined);
const dbDelete = (id) => tx('readwrite').then(s => s.delete(id)).then(() => undefined);
function dbAll() {
  return tx('readonly').then(s => new Promise((res, rej) => {
    const r = s.getAll();
    r.onsuccess = () => res(r.result || []);
    r.onerror = () => rej(r.error);
  }));
}

/* ---------- App state ---------- */
let records = [];
let editingId = null;
let photos = [];
let draftLoc = { lat: null, lon: null, acc: null, src: 'none' };
let draftPoly = null;
let draftLine = null;
let drawn = null;
let mapFilledAmount = false;
let draftSize = '', draftDensity = '', draftCountType = 'approx';
let formKind = 'invasive';
let fSearch = '', fKind = 'all', fFollowupOnly = false;
let map = null, markerLayer = null, osmLayer = null, satLayer = null;
let locMap = null, locLayer = null;
let pickMode = null;
let lastPickMode = 'point';
let pickMarker = null, vertexMarkers = [], pickPoly = null;
let locCentered = false;
let locBusy = false;
let pinGps = { flag: false, acc: null };
let formPin = null;
let formPinStash = null;

/* ---------- Init ---------- */
async function init() {
  fillPlantSelect();
  for (const p of PLANT_SUGGESTIONS) $('plantList').append(new Option(p));
  for (const m of METHODS) $('fMethod').append(new Option(m, m));
  for (const u of UNITS) $('fUnit').append(new Option(u, u));
  fillSpecies();

  /* theme */
  syncThemeIcon();
  $('btnTheme').addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    localStorage.setItem('farm-theme', next);
    syncThemeIcon();
  });
  const mq = matchMedia('(prefers-color-scheme: dark)');
  if (mq.addEventListener) mq.addEventListener('change', e => {
    if (!localStorage.getItem('farm-theme')) {
      document.documentElement.dataset.theme = e.matches ? 'dark' : 'light';
      syncThemeIcon();
    }
  });

  /* form wiring */
  $('recordForm').addEventListener('submit', saveRecord);
  $('fPlantSel').addEventListener('change', () => {
    syncPlantOtherVisibility();
    updateSizeVisibility();
  });
  $('fPlantOther').addEventListener('input', updateSizeVisibility);
  document.querySelectorAll('#segType button').forEach(b =>
    b.addEventListener('click', () => switchKind(b.dataset.kind)));
  $('btnUnidentified').addEventListener('click', () => {
    $('fSpeciesType').value = 'Unidentified fungi';
  });
  $('fFollowup').addEventListener('change', updateFollowDateVisibility);
  $('locStatus').addEventListener('click', e => {
    if (e.target && e.target.closest('.locclear')) clearDraftLocation();
  });
  $('fAmount').addEventListener('input', () => { mapFilledAmount = false; });
  $('fUnit').addEventListener('change', recalcAmountForUnit);
  $('fHealth').addEventListener('change', updateHealthOther);
  $('fKeepNotes').addEventListener('change', e => {
    localStorage.setItem('farm-keep-notes', e.target.checked ? '1' : '0');
  });
  $('fPhoto').addEventListener('change', onPhotosPicked);
  $('photoThumbs').addEventListener('click', e => {
    const b = e.target.closest('button[data-i]');
    if (b) { photos.splice(+b.dataset.i, 1); renderThumbs(); }
  });
  $('btnGPS').addEventListener('click', useGPS);
  $('btnPickMap').addEventListener('click', pickOnMap);
  $('btnCancelEdit').addEventListener('click', resetForm);
  $('btnRepeatLast').addEventListener('click', repeatLast);
  document.querySelectorAll('#segSize button').forEach(b =>
    b.addEventListener('click', () => setSize(b.dataset.size)));
  document.querySelectorAll('#segCountType button').forEach(b =>
    b.addEventListener('click', () => setCountType(b.dataset.ctype)));
  document.querySelectorAll('#segDensity button').forEach(b =>
    b.addEventListener('click', () => setDensity(b.dataset.density)));

  /* filters — chips on both Records and Map share one state */
  document.querySelectorAll('.chips [data-kind]').forEach(b =>
    b.addEventListener('click', () => setKindFilter(b.dataset.kind)));
  $('btnFollowupFilter').addEventListener('click', toggleFollowFilter);
  $('mapFollowChip').addEventListener('click', toggleFollowFilter);
  $('fSearch').addEventListener('input', e => { fSearch = e.target.value.toLowerCase(); renderList(); });
  $('recordList').addEventListener('click', onListClick);

  /* map wiring */
  $('btnLocate').addEventListener('click', locateOnMap);
  $('btnBase').addEventListener('click', toggleBase);
  $('btnLogWork').addEventListener('click', () => showTab('add'));
  document.querySelectorAll('#segPick button').forEach(b =>
    b.addEventListener('click', () => setPickMode(b.dataset.mode)));
  $('btnUndoVertex').addEventListener('click', undoVertex);
  $('btnClearShape').addEventListener('click', clearShape);
  $('btnPickDone').addEventListener('click', confirmPick);
  $('btnPickCancel').addEventListener('click', cancelPick);

  /* settings wiring */
  $('fTownland').addEventListener('change', onTownlandTyped);
  $('btnDetect').addEventListener('click', detectTownland);
  $('hdrChip').addEventListener('click', () => showTab('settings'));

  /* export wiring */
  $('btnCloud').addEventListener('click', saveToCloud);
  $('btnGeoJSON').addEventListener('click', exportGeoJSON);
  $('btnCSV').addEventListener('click', exportCSV);
  $('importFile').addEventListener('change', importBackup);

  /* tabs + modal */
  document.querySelectorAll('.tabbar button').forEach(b =>
    b.addEventListener('click', () => showTab(b.dataset.tab)));
  $('viewModal').addEventListener('click', e => { if (e.target === $('viewModal')) closeModal(); });

  if ('serviceWorker' in navigator &&
      (location.protocol === 'https:' || ['localhost', '127.0.0.1'].includes(location.hostname))) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }

  await refresh();
  resetForm();
  updateChip();
  showTab('map');
}
document.addEventListener('DOMContentLoaded', init);

function syncThemeIcon() {
  const dark = document.documentElement.dataset.theme === 'dark';
  $('btnTheme').textContent = dark ? '☀️' : '🌙';
}
function syncKeepNotesBox() {
  $('fKeepNotes').checked = (localStorage.getItem('farm-keep-notes') === '1');
}

/* header chip = townland/farm name (Settings) */
function updateChip() {
  const t = localStorage.getItem('farm-townland');
  const chip = $('hdrChip');
  if (t) { chip.textContent = '📍 ' + t; chip.hidden = false; }
  else chip.hidden = true;
}
function onTownlandTyped() {
  localStorage.setItem('farm-townland', $('fTownland').value.trim());
  updateChip();
}

/* ---------- Townland detection (v19) ----------
   1. Overpass: the townland boundary polygon containing the GPS point.
   2. Overpass: nearest townland point within 5 km.
   3. Nominatim nearest settlement — ONLY when Overpass genuinely
      answered "nothing here"; if the Overpass services themselves
      failed, we say so and change nothing. */
async function detectTownland() {
  if (!window.isSecureContext) { toast('GPS needs a secure (HTTPS) page.'); return; }
  if (!('geolocation' in navigator)) { toast('Location not supported.'); return; }
  if (!navigator.onLine) { toast('Townland lookup needs internet — or type it manually.'); return; }
  $('btnDetect').disabled = true; $('btnDetect').textContent = 'Locating…';
  navigator.geolocation.getCurrentPosition(async (pos) => {
    const lat = pos.coords.latitude, lon = pos.coords.longitude;
    let name = null, note = '', overpassFailed = false;
    try {
      /* 1) the containing townland boundary */
      const q1 = `[out:json][timeout:20];is_in(${lat},${lon})->.a;` +
        `(way.a["locality"="townland"];relation.a["locality"="townland"];` +
        `way.a["place"="townland"];relation.a["place"="townland"];);out tags;`;
      const d1 = await overpassQuery(q1);
      const hit = (d1.elements || []).find(e => e.tags && e.tags.name);
      if (hit) name = hit.tags.name;
    } catch { overpassFailed = true; }
    if (!name && !overpassFailed) {
      try {
        /* 2) nearest townland point within 5 km */
        const q2 = `[out:json][timeout:20];` +
          `node(around:5000,${lat},${lon})["place"="townland"];out body qt;`;
        const d2 = await overpassQuery(q2);
        let best = null, bestD = Infinity;
        for (const n of (d2.elements || [])) {
          if (n.lat == null || !n.tags || !n.tags.name) continue;
          const d = distM({ lat, lng: lon }, { lat: n.lat, lng: n.lon });
          if (d < bestD) { bestD = d; best = n; }
        }
        if (best) {
          name = best.tags.name;
          note = `nearest mapped townland, ${Math.round(bestD)} m away`;
        }
      } catch { overpassFailed = true; }
    }
    if (!name && !overpassFailed) {
      /* 3) last resort: nearest settlement — may be a village */
      try {
        const r3 = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=jsonv2` +
          `&lat=${lat}&lon=${lon}&zoom=14&addressdetails=1`);
        const d3 = await r3.json();
        const a = d3.address || {};
        name = a.townland || a.hamlet || a.village || a.suburb ||
               a.neighbourhood || a.town || a.city_district || '';
        if (name) note = 'townland not mapped in OSM here — nearest settlement';
      } catch { /* nothing found */ }
    }
    if (name) {
      $('fTownland').value = name;
      localStorage.setItem('farm-townland', name);
      updateChip();
      toast(note ? `Set to “${name}” — ${note}. Edit if you prefer.`
                 : 'Townland set: ' + name);
    } else if (overpassFailed) {
      /* servers failed — do NOT pretend the townland is unmapped */
      toast('Townland lookup service is busy right now — please try again in a minute.');
    } else {
      toast('No townland found — type it manually.');
    }
    $('btnDetect').disabled = false; $('btnDetect').textContent = '📍 Detect from GPS';
  }, (err) => {
    $('btnDetect').disabled = false; $('btnDetect').textContent = '📍 Detect from GPS';
    toast('Could not get GPS: ' + err.message);
  }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });
}

async function refresh() {
  records = await dbAll();
  for (const r of records) {
    const fixed = HEALTH_RENAME[r.health];
    if (fixed) { r.health = fixed; await dbPut(r); }
  }
  renderList();
  renderMapMarkers();
  updateExportStats();
}

const TITLES = { map: 'Field map', add: 'Log work', list: 'Records', settings: 'Settings' };
function showTab(name) {
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  document.querySelectorAll('.tabbar button').forEach(b =>
    b.classList.toggle('active', b.dataset.tab === name));
  $(`view-${name}`).classList.add('active');
  $('hdrTitle').textContent = TITLES[name] || 'Rewilder';
  if (name === 'map') {
    ensureMap();
    const last = lastLocated();
    if (last) map.setView([last.lat, last.lon], MAP_LAST_ZOOM);
    setTimeout(() => map.invalidateSize(), 60);
  }
  if (name === 'add') {
    setTimeout(() => { ensureLocPreview(); updateLocPreview(); }, 80);
  }
}
function lastLocated() {
  return records
    .filter(r => r.lat != null && r.lon != null)
    .sort((a, b) => (b.datetime || '').localeCompare(a.datetime || '') ||
                    (b.createdAt || '').localeCompare(a.createdAt || ''))[0] || null;
}

/* ---------- Filters (shared by Map chips and Records chips) ---------- */
function setKindFilter(k) {
  fKind = k;
  syncChips(); renderList(); renderMapMarkers();
}
function toggleFollowFilter() {
  fFollowupOnly = !fFollowupOnly;
  syncChips(); renderList(); renderMapMarkers();
}
function syncChips() {
  document.querySelectorAll('.chips [data-kind]').forEach(b =>
    b.classList.toggle('active', b.dataset.kind === fKind));
  $('btnFollowupFilter').classList.toggle('on', fFollowupOnly);
  $('mapFollowChip').classList.toggle('on', fFollowupOnly);
}

/* ---------- Invasive plant selection ---------- */
function fillPlantSelect() {
  const sel = $('fPlantSel');
  sel.innerHTML = '';
  for (const p of COMMON_PLANTS) sel.append(new Option(p, p));
  sel.append(new Option('Other', PLANT_OTHER));
}
function syncPlantOtherVisibility() {
  $('plantOtherWrap').hidden = ($('fPlantSel').value !== PLANT_OTHER);
}
function currentPlant() {
  return $('fPlantSel').value === PLANT_OTHER
    ? $('fPlantOther').value.trim()
    : $('fPlantSel').value;
}
function setPlant(name) {
  if (COMMON_PLANTS.includes(name)) {
    $('fPlantSel').value = name;
    $('fPlantOther').value = '';
    $('plantOtherWrap').hidden = true;
  } else {
    $('fPlantSel').value = PLANT_OTHER;
    $('fPlantOther').value = name || '';
    $('plantOtherWrap').hidden = false;
  }
  updateSizeVisibility();
}

/* ---------- Species type (step 01) ---------- */
function fillSpecies() {
  const sel = $('fSpecies');
  sel.innerHTML = '';
  for (const s of NATIVE_TREES) sel.append(new Option(s, s));
}
function syncTypeSeg() {
  document.querySelectorAll('#segType button').forEach(x =>
    x.classList.toggle('active', x.dataset.kind === formKind));
}
function updateKindFields() {
  const isInv = formKind === 'invasive';
  const isNat = formKind === 'native';
  $('plantWrap').hidden = !isInv;
  $('speciesWrap').hidden = !isNat;
  $('typeWrap').hidden = (isInv || isNat);
  if (isNat) fillSpecies();
  if (!isInv && !isNat) {
    const list = formKind === 'nonnative' ? NONNATIVE_TREES
      : formKind === 'wildflower' ? WILDFLOWERS : FUNGI_SUGGESTIONS;
    const dl = $('speciesTypeList');
    dl.innerHTML = '';
    for (const s of list) dl.append(new Option(s, s));
    $('btnUnidentified').hidden = (formKind !== 'fungi');
    $('typeLabel').textContent = (formKind === 'fungi') ? 'Fungi name' : 'Species name';
  }
  if (isInv) syncPlantOtherVisibility();
}
function switchKind(kind) {
  formKind = kind;
  syncTypeSeg();
  updateKindFields();
  updateMethodVisibility();
  updateFloweringVisibility();
  updateHealthVisibility();
  updateSizeVisibility();
  updatePhotoHint();
}
function updateMethodVisibility() { $('methodWrap').hidden = (formKind !== 'invasive'); }
function updateFloweringVisibility() { $('floweringWrap').hidden = (formKind === 'fungi'); }
function updateHealthVisibility() {
  $('healthWrap').hidden = (formKind === 'fungi');
  if (formKind === 'fungi') { $('fHealth').value = ''; updateHealthOther(); }
}
function updateHealthOther() {
  const isOther = ($('fHealth').value === 'Other');
  $('healthOtherWrap').hidden = !isOther;
  if (!isOther) $('fHealthOther').value = '';
}
function updatePhotoHint() { $('photoHint').hidden = (formKind !== 'fungi'); }
function sizeVisibleNow() {
  if (formKind === 'native' || formKind === 'nonnative') return true;
  if (formKind === 'invasive') {
    const p = currentPlant();
    return p.startsWith('Rhododendron') || p.startsWith('Cherry laurel');
  }
  return false;
}
function updateSizeVisibility() { $('sizeWrap').hidden = !sizeVisibleNow(); }
function updateFollowDateVisibility() {
  $('followDateWrap').hidden = !$('fFollowup').checked;
  if (!$('fFollowup').checked) $('fFollowDate').value = '';
}

/* ---------- Size / count / density ---------- */
function setSize(s) {
  draftSize = s || '';
  document.querySelectorAll('#segSize button').forEach(x =>
    x.classList.toggle('active', x.dataset.size === draftSize));
}
function setCountType(t) {
  draftCountType = t || 'approx';
  document.querySelectorAll('#segCountType button').forEach(x =>
    x.classList.toggle('active', x.dataset.ctype === draftCountType));
}
function setDensity(d) {
  draftDensity = (draftDensity === d) ? '' : d;
  document.querySelectorAll('#segDensity button').forEach(x =>
    x.classList.toggle('active', x.dataset.density === draftDensity));
}
function recalcAmountForUnit() {
  if (!drawn || !mapFilledAmount) return;
  const u = $('fUnit').value;
  if (drawn.type === 'area') {
    if (u === 'm²') $('fAmount').value = Math.round(drawn.m2);
    else if (u === 'ha') $('fAmount').value = +(drawn.m2 / 10000).toFixed(2);
    else if (u === 'acre') $('fAmount').value = +(drawn.m2 / M2_PER_ACRE).toFixed(2);
  } else if (drawn.type === 'line') {
    if (u === 'm of hedge') $('fAmount').value = Math.round(drawn.meters);
  }
}

/* ---------- Location status + mini preview map ---------- */
function clearDraftLocation() {
  draftLoc = { lat: null, lon: null, acc: null, src: 'none' };
  draftPoly = null;
  draftLine = null;
  drawn = null;
  if (mapFilledAmount) $('fAmount').value = '';
  mapFilledAmount = false;
  if (map) removeFormPin();
  showLocStatus();
}
function showLocStatus() {
  const { lat, lon, acc, src } = draftLoc;
  let main;
  if (draftPoly && draftPoly.length >= 3) {
    const m2 = geodesicArea(draftPoly.map(p => ({ lat: p[0], lng: p[1] })));
    main = `📐 Drawn area · ${fmtArea(m2)} · centroid ${lat.toFixed(5)}, ${lon.toFixed(5)}`;
  } else if (draftLine && draftLine.length >= 2) {
    const len = pathLengthM(draftLine.map(p => ({ lat: p[0], lng: p[1] })));
    main = `📏 Hedge line · ${fmtLen(len)} · midpoint ${lat.toFixed(5)}, ${lon.toFixed(5)}`;
  } else if (lat == null) {
    $('locStatus').innerHTML =
      '<span class="locmain">No location yet — use GPS or Edit pin.</span>';
    updateLocPreview();
    return;
  } else {
    const c = lat.toFixed(6) + ', ' + lon.toFixed(6);
    main = src === 'gps' ? `📍 GPS · ${c} (±${acc} m)`
      : src === 'map' ? `🗺️ Point on map · ${c}` : `📌 ${c}`;
  }
  $('locStatus').innerHTML =
    `<span class="locmain">${main}</span>` +
    '<button type="button" class="locclear" aria-label="Clear location">✕</button>';
  updateLocPreview();
}
function setDraftLoc(lat, lon, acc, src) {
  draftLoc = { lat: +lat, lon: +lon, acc: acc ?? null, src };
  showLocStatus();
}
function ensureLocPreview() {
  if (locMap || !$('locPreview')) return;
  locMap = L.map('locPreview', {
    zoomControl: false, attributionControl: true, dragging: true,
    scrollWheelZoom: false, doubleClickZoom: true, touchZoom: true
  }).setView([MAP_DEFAULT.lat, MAP_DEFAULT.lon], 15);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: MAP_MAX_ZOOM, maxNativeZoom: MAP_NATIVE_ZOOM,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
  }).addTo(locMap);
  locLayer = L.layerGroup().addTo(locMap);
  $('locPreview').classList.add('hasmap');
}
function updateLocPreview() {
  if (!locMap) return;
  locLayer.clearLayers();
  let bounds = null;
  if (draftPoly && draftPoly.length >= 3) {
    const st = CAT_STYLE[formKind] || CAT_STYLE.invasive;
    L.polygon(draftPoly, { color: st.stroke, fillColor: st.fill, fillOpacity: 0.4, weight: 2 })
      .addTo(locLayer);
    bounds = L.latLngBounds(draftPoly.map(p => [p[0], p[1]]));
  } else if (draftLine && draftLine.length >= 2) {
    const st = CAT_STYLE[formKind] || CAT_STYLE.invasive;
    L.polyline(draftLine, { color: st.stroke, weight: 5, opacity: 0.85 }).addTo(locLayer);
    bounds = L.latLngBounds(draftLine.map(p => [p[0], p[1]]));
  } else if (draftLoc.lat != null) {
    const gps = draftLoc.src === 'gps';
    L.marker([draftLoc.lat, draftLoc.lon],
      { icon: pinIcon(gps ? PIN_RED : PIN_BLUE), interactive: false }).addTo(locLayer);
    bounds = L.latLngBounds([[draftLoc.lat, draftLoc.lon]]);
  }
  if (bounds) locMap.fitBounds(bounds.pad(0.35), { animate: false });
  else locMap.setView([MAP_DEFAULT.lat, MAP_DEFAULT.lon], 15, { animate: false });
  setTimeout(() => locMap.invalidateSize(), 30);
}

function useGPS() {
  if (!('geolocation' in navigator)) { toast('Location not supported in this browser.'); return; }
  if (!window.isSecureContext) {
    toast('GPS needs a secure (HTTPS) page — use Edit pin instead for now.');
    return;
  }
  if (pickMode) {
    clearTempPick(); pickMode = null;
    $('pickPanel').hidden = true; $('chipsMap').hidden = false;
  }
  locCentered = false;
  removeFormPin();
  $('btnGPS').disabled = true; $('btnGPS').textContent = 'Locating…';
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      $('btnGPS').disabled = false; $('btnGPS').textContent = '📍 Use GPS';
      const acc = Math.round(pos.coords.accuracy);
      draftPoly = null; draftLine = null; drawn = null;
      if (mapFilledAmount) $('fAmount').value = '';
      mapFilledAmount = false;
      setDraftLoc(pos.coords.latitude, pos.coords.longitude, acc, 'gps');
      setFormPin(pos.coords.latitude, pos.coords.longitude, true, acc);
      toast('Location captured.');
    },
    (err) => {
      $('btnGPS').disabled = false; $('btnGPS').textContent = '📍 Use GPS';
      toast('Could not get GPS: ' + err.message);
    },
    { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
  );
}

/* ---------- Photos (up to 4) ---------- */
function onPhotosPicked(e) {
  const files = [...(e.target.files || [])];
  e.target.value = '';
  if (!files.length) return;
  (async () => {
    const slots = MAX_PHOTOS - photos.length;
    if (slots <= 0) { toast(`Maximum ${MAX_PHOTOS} photos — extra skipped.`); return; }
    const add = files.slice(0, slots);
    if (files.length > slots) toast(`Maximum ${MAX_PHOTOS} photos — extra skipped.`);
    for (const f of add) {
      try { photos.push(await resizeImage(f, 1600, 0.72)); }
      catch { toast('Could not read one of the photos.'); }
    }
    renderThumbs();
  })();
}
function renderThumbs() {
  $('photoThumbs').innerHTML = photos.map((src, i) => `
    <div class="thumb">
      <img src="${src}" alt="Photo ${i + 1}">
      <button type="button" data-i="${i}" aria-label="Remove photo">✕</button>
    </div>`).join('');
  $('photoBtn').textContent = `📷 Take / choose photo (${photos.length}/${MAX_PHOTOS})`;
}
function resizeImage(file, maxDim, quality) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objURL = URL.createObjectURL(file);
    img.onload = () => {
      try {
        const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
        const w = Math.max(1, Math.round(img.naturalWidth * scale));
        const h = Math.max(1, Math.round(img.naturalHeight * scale));
        const c = document.createElement('canvas');
        c.width = w; c.height = h;
        c.getContext('2d').drawImage(img, 0, 0, w, h);
        URL.revokeObjectURL(objURL);
        resolve(c.toDataURL('image/jpeg', quality));
      } catch (err) { URL.revokeObjectURL(objURL); reject(err); }
    };
    img.onerror = () => { URL.revokeObjectURL(objURL); reject(new Error('image load failed')); };
    img.src = objURL;
  });
}

/* ---------- Repeat last ---------- */
function repeatLast() {
  const last = [...records].sort((a, b) =>
    (b.datetime || '').localeCompare(a.datetime || ''))[0];
  if (!last) { toast('No previous record yet.'); return; }
  resetForm();
  switchKind(last.kind || 'invasive');
  if ((last.kind || 'invasive') === 'invasive') setPlant(last.plant);
  else if (last.kind === 'native') $('fSpecies').value = last.plant;
  else $('fSpeciesType').value = last.plant;
  $('fMethod').value = last.method || METHODS[0];
  if ((last.kind || 'invasive') !== 'fungi') {
    $('fFlowering').checked = !!last.flowering;
    $('fHealth').value = last.health || '';
    updateHealthOther();
  }
  setSize(last.size || '');
  $('fAmount').value = last.amount != null ? last.amount : '';
  $('fUnit').value = last.unit || UNITS[0];
  $('fCount').value = last.count != null ? last.count : '';
  setCountType(last.count_type || 'approx');
  setDensity(last.density || '');
  $('fFollowup').checked = !!last.followup;
  updateFollowDateVisibility();
  if (last.followup) $('fFollowDate').value = last.followDate || '';
  $('fRemoved').checked = !!last.removed;
  $('fFirewood').checked = !!last.firewood;
  if ($('fKeepNotes').checked) $('fNotes').value = last.notes || '';
  toast('Copied from your last record — getting fresh GPS…');
  useGPS();
}

/* ---------- Save ---------- */
async function saveRecord(e) {
  e.preventDefault();
  const datetime = $('fDatetime').value;
  let plant;
  if (formKind === 'invasive') plant = currentPlant();
  else if (formKind === 'native') plant = $('fSpecies').value;
  else plant = $('fSpeciesType').value.trim() ||
               (formKind === 'fungi' ? 'Unidentified fungi' : '');
  if (!plant) {
    toast(formKind === 'invasive'
      ? 'Please choose an invasive plant, or type the species under “Other”.'
      : 'Please enter the species name.');
    return;
  }
  if (!datetime) { toast('Please set the date and time.'); return; }
  const hasPoly = draftPoly && draftPoly.length >= 3;
  const hasLine = draftLine && draftLine.length >= 2;
  if (draftLoc.lat == null && !hasPoly && !hasLine) {
    toast('A location is required — use 📍 GPS or 🗺️ Edit pin.');
    return;
  }
  if (formKind === 'fungi' && photos.length === 0) {
    const ok = confirm('No photo attached. Fungi identified without photos are often wrong — ' +
      'only save without one if you are absolutely sure of the ID. Save anyway?');
    if (!ok) return;
  }

  const amountTxt = $('fAmount').value.trim();
  const countTxt = $('fCount').value.trim();
  const existing = editingId ? records.find(r => r.id === editingId) : null;
  const usePoly = hasPoly && (draftLoc.src === 'area' || draftLoc.src === 'none');
  const useLine = !usePoly && hasLine && (draftLoc.src === 'line' || draftLoc.src === 'none');
  let lat = draftLoc.lat, lon = draftLoc.lon, locSrc = draftLoc.src;
  if (usePoly) {
    const c = centroidOf(draftPoly);
    lat = c.lat; lon = c.lng; locSrc = 'area';
  } else if (useLine) {
    const c = centroidOf(draftLine);
    lat = c.lat; lon = c.lng; locSrc = 'line';
  }
  const healthVal = $('fHealth').value;
  const rec = {
    id: editingId || uid(),
    kind: formKind,
    plant, datetime,
    method: formKind === 'invasive' ? $('fMethod').value : '',
    flowering: (formKind !== 'fungi') ? $('fFlowering').checked : false,
    health: (formKind !== 'fungi' && healthVal) ? healthVal : '',
    health_other: (formKind !== 'fungi' && healthVal === 'Other')
      ? $('fHealthOther').value.trim() : '',
    size: sizeVisibleNow() ? draftSize : (existing ? (existing.size || '') : ''),
    amount: amountTxt ? Number(amountTxt) : null,
    unit: amountTxt ? $('fUnit').value : '',
    count: countTxt ? Number(countTxt) : null,
    count_type: countTxt ? draftCountType : '',
    density: draftDensity || '',
    lat, lon,
    acc: (usePoly || useLine) ? null : draftLoc.acc,
    locSrc,
    notes: $('fNotes').value.trim(),
    followup: $('fFollowup').checked,
    followDate: $('fFollowup').checked ? ($('fFollowDate').value || '') : '',
    removed: $('fRemoved').checked,
    firewood: $('fFirewood').checked,
    photos: photos.slice(0, MAX_PHOTOS),
    createdAt: existing ? existing.createdAt : new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  if (usePoly) rec.poly = draftPoly.map(p => [p[0], p[1]]);
  if (useLine) rec.line = draftLine.map(p => [p[0], p[1]]);

  try {
    await dbPut(rec);
    toast('✓ Saved on this device');
    resetForm();
    await refresh();
    showTab('map');
  } catch (err) {
    toast('Save failed: ' + err);
  }
}

function resetForm() {
  editingId = null;
  photos = [];
  $('formTitle').hidden = true;
  $('formTitle').textContent = '';
  $('recordForm').reset();
  syncKeepNotesBox();
  $('fDatetime').value = nowForInput();
  switchKind('invasive');
  $('fPlantSel').value = DEFAULT_PLANT;
  $('fPlantOther').value = '';
  $('plantOtherWrap').hidden = true;
  $('fFollowDate').value = '';
  updateFollowDateVisibility();
  renderThumbs();
  $('btnCancelEdit').hidden = true;
  draftLoc = { lat: null, lon: null, acc: null, src: 'none' };
  draftPoly = null;
  draftLine = null;
  drawn = null;
  mapFilledAmount = false;
  setSize('');
  setCountType('approx');
  setDensity('');
  showLocStatus();
}

/* ---------- List ---------- */
function filteredRecords() {
  return records
    .filter(r => {
      const k = r.kind || 'invasive';
      if (fKind === 'trees' && k !== 'native' && k !== 'nonnative') return false;
      if ((fKind === 'invasive' || fKind === 'wildflower' || fKind === 'fungi') && k !== fKind) return false;
      if (fFollowupOnly && !r.followup) return false;
      if (!fSearch) return true;
      return `${r.plant} ${r.method} ${r.size || ''} ${r.notes}`.toLowerCase().includes(fSearch);
    })
    .sort((a, b) => (b.datetime || '').localeCompare(a.datetime || '') ||
                    (b.createdAt || '').localeCompare(a.createdAt || ''));
}
function kindBadge(r) {
  const k = r.kind || 'invasive';
  if (k === 'invasive') return '';
  const m = CAT_META[k];
  return `<span class="badge ${k}">${m.emoji} ${m.label}</span>`;
}
function floweringBadge(r) {
  return (r.flowering && (r.kind || 'invasive') !== 'fungi')
    ? '<span class="badge flower">🌸</span>' : '';
}
function flagBadges(r) {
  let out = '';
  if (r.followup) {
    out += r.followDate
      ? `<span class="badge follow">Follow-up · ${esc(fmtDT(r.followDate))}</span>`
      : '<span class="badge follow">Follow-up</span>';
  }
  if (r.removed) out += '<span class="badge removed">Removed</span>';
  if (r.firewood) out += '<span class="badge fire">🔥 Fire-wood</span>';
  return out;
}
function locBadge(r) {
  if (r.lat == null) return '<span class="badge noloc">No location</span>';
  if (r.poly) return '<span class="badge loc">📐 Area</span>';
  if (r.line) return '<span class="badge loc">📏 Hedge</span>';
  const src = r.locSrc === 'gps' ? `±${r.acc ?? '?'} m` : (r.locSrc === 'map' ? 'map' : 'set');
  return `<span class="badge loc">📍 ${esc(src)}</span>`;
}
function countText(r) {
  if (r.count == null) return '';
  return ` · ${r.count_type === 'exact' ? '' : '~'}${r.count} plants`;
}
function renderList() {
  const items = filteredRecords();
  $('listCount').textContent = `${items.length} of ${records.length} record(s), newest first`;
  if (!items.length) {
    $('recordList').innerHTML =
      '<p class="empty">No records match. Tap ➕ Log work to add your first entry.</p>';
    return;
  }
  $('recordList').innerHTML = items.map(r => {
    const k = r.kind || 'invasive';
    const methodTxt = r.method ? esc(r.method)
      : (k !== 'invasive' ? esc(CAT_META[k].label.toLowerCase()) : '—');
    return `
    <div class="rec" data-id="${r.id}">
      <div class="rec-main" data-act="view">
        <div class="rec-kicker">Record · ${esc(CAT_META[k].label)} ${flagBadges(r)}</div>
        <div class="rec-title">${esc(r.plant)} ${floweringBadge(r)}
          ${(r.photos && r.photos.length) || r.photo ? '<span class="badge">📷</span>' : ''}
        </div>
        <div class="rec-sub">${esc(fmtDT(r.datetime))} · ${methodTxt}
          ${r.size ? '· ' + esc(r.size) : ''}${countText(r)}
          ${r.amount != null && r.unit ? '· ' + esc(`${r.amount} ${r.unit}`) : ''}
          ${r.density ? '· ' + esc(r.density) + ' density' : ''} ${locBadge(r)}</div>
        ${r.notes ? `<div class="rec-notes">${esc(r.notes)}</div>` : ''}
      </div>
      <div class="rec-actions">
        <button type="button" data-act="view">View</button>
        <button type="button" data-act="edit">Edit</button>
        <button type="button" data-act="del" class="danger">Delete</button>
      </div>
    </div>`;
  }).join('');
}
function onListClick(e) {
  const btn = e.target.closest('[data-act]');
  if (!btn) return;
  const recEl = e.target.closest('.rec');
  const rec = records.find(r => r.id === recEl.dataset.id);
  if (!rec) return;
  if (btn.dataset.act === 'view') viewRecord(rec.id);
  else if (btn.dataset.act === 'edit') editRecord(rec.id);
  else if (btn.dataset.act === 'del') deleteRecord(rec.id);
}

function flagText(r) {
  const f = [];
  if (r.followup) f.push(r.followDate ? `Follow-up (${fmtDT(r.followDate)})` : 'Follow-up');
  if (r.removed) f.push('Removed');
  if (r.firewood) f.push('Fire-wood');
  return f.length ? esc(f.join(', ')) : '—';
}
function healthText(r) {
  if (!r.health) return '—';
  return r.health === 'Other' && r.healthOther
    ? esc(`Other — ${r.healthOther}`)
    : esc(r.health);
}
function viewRecord(id) {
  const r = records.find(x => x.id === id);
  if (!r) return;
  const kind = r.kind || 'invasive';
  const photoList = r.photos || (r.photo ? [r.photo] : []);
  const locRow = r.poly
    ? `📐 Drawn area${r.lat != null ? ` · centroid ${r.lat.toFixed(5)}, ${r.lon.toFixed(5)}` : ''}`
    : (r.line
      ? `📏 Hedge line · ${fmtLen(pathLengthM(r.line.map(p => ({ lat: p[0], lng: p[1] }))))}`
      : (r.lat == null ? 'None saved'
        : `${r.lat}, ${r.lon}${r.locSrc === 'gps' ? ` (±${r.acc} m)` : ''}`));
  $('modalBody').innerHTML = `
    <div class="rec-kicker">Record · ${esc(CAT_META[kind].label)}</div>
    <h3>${esc(r.plant)} ${kindBadge(r)} ${floweringBadge(r)} ${flagBadges(r)}</h3>
    <table class="detail">
      <tr><th>Date &amp; time</th><td>${esc(fmtDT(r.datetime))}</td></tr>
      <tr><th>Treatment</th><td>${esc(r.method || '—')}</td></tr>
      ${kind !== 'fungi' ? `<tr><th>Flowering</th><td>${r.flowering ? '🌸 Yes' : '—'}</td></tr>
      <tr><th>Health</th><td>${healthText(r)}</td></tr>` : ''}
      <tr><th>Size</th><td>${r.size ? esc(r.size) : '—'}</td></tr>
      <tr><th>Area / Length</th><td>${r.amount != null ? esc(`${r.amount} ${r.unit}`) : '—'}</td></tr>
      <tr><th>Plant count</th><td>${r.count != null ? esc(`${r.count_type === 'exact' ? 'Exactly ' : 'Approx. '}${r.count}`) : '—'}</td></tr>
      <tr><th>Density</th><td>${r.density ? esc(r.density) : '—'}</td></tr>
      <tr><th>Location</th><td>${locRow}</td></tr>
      <tr><th>Flags</th><td>${flagText(r)}</td></tr>
      <tr><th>Notes</th><td>${r.notes ? esc(r.notes) : '—'}</td></tr>
    </table>
    ${photoList.map(p => `<img class="detail-photo" src="${p}" alt="Photo">`).join('')}
    <div class="modal-actions">
      <button type="button" onclick="closeModal()">Close</button>
      <button type="button" class="primary" onclick="editRecord('${r.id}')">Edit</button>
      <button type="button" class="danger" onclick="deleteRecord('${r.id}')">Delete</button>
    </div>`;
  $('viewModal').hidden = false;
}
function closeModal() { $('viewModal').hidden = true; }

function editRecord(id) {
  const r = records.find(x => x.id === id);
  if (!r) return;
  resetForm();
  editingId = r.id;
  closeModal();
  $('formTitle').textContent = '✏️ Editing record';
  $('formTitle').hidden = false;
  const kind = r.kind || 'invasive';
  switchKind(kind);
  if (kind === 'invasive') setPlant(r.plant);
  else if (kind === 'native') $('fSpecies').value = r.plant;
  else $('fSpeciesType').value = r.plant;
  let dtv = r.datetime || '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(dtv)) {
    const n = new Date();
    dtv = dtv + 'T' + pad(n.getHours()) + ':' + pad(n.getMinutes());
  }
  $('fDatetime').value = dtv.slice(0, 16);
  $('fMethod').value = r.method || METHODS[0];
  if (kind !== 'fungi') {
    $('fFlowering').checked = !!r.flowering;
    $('fHealth').value = r.health || '';
    updateHealthOther();
    if (r.health === 'Other' && r.healthOther) $('fHealthOther').value = r.healthOther;
  }
  setSize(r.size || '');
  $('fAmount').value = r.amount != null ? r.amount : '';
  $('fUnit').value = r.unit || UNITS[0];
  $('fCount').value = r.count != null ? r.count : '';
  setCountType(r.count_type || 'approx');
  setDensity(r.density || '');
  $('fNotes').value = r.notes || '';
  $('fFollowup').checked = !!r.followup;
  updateFollowDateVisibility();
  if (r.followup) $('fFollowDate').value = r.followDate || '';
  $('fRemoved').checked = !!r.removed;
  $('fFirewood').checked = !!r.firewood;
  photos = (r.photos || (r.photo ? [r.photo] : [])).slice(0, MAX_PHOTOS);
  renderThumbs();
  draftPoly = Array.isArray(r.poly) && r.poly.length >= 3 ? r.poly.map(p => [p[0], p[1]]) : null;
  draftLine = Array.isArray(r.line) && r.line.length >= 2 ? r.line.map(p => [p[0], p[1]]) : null;
  draftLoc = {
    lat: r.lat, lon: r.lon, acc: r.acc ?? null,
    src: draftPoly ? 'area' : draftLine ? 'line' : (r.locSrc || (r.lat != null ? 'map' : 'none'))
  };
  showLocStatus();
  $('btnCancelEdit').hidden = false;
  showTab('add');
}

async function deleteRecord(id) {
  const r = records.find(x => x.id === id);
  if (!r) return;
  if (!confirm(`Delete the record for “${r.plant}” (${fmtDT(r.datetime)})? This cannot be undone.`)) return;
  await dbDelete(id);
  closeModal();
  toast('Record deleted.');
  await refresh();
}

/* ---------- Map ---------- */
function ensureMap() {
  if (map) return;
  map = L.map('map', { zoomControl: false })
    .setView([MAP_DEFAULT.lat, MAP_DEFAULT.lon], MAP_DEFAULT.zoom);
  L.control.zoom({ position: 'bottomleft' }).addTo(map);
  L.control.scale({ imperial: false, position: 'bottomleft' }).addTo(map);
  osmLayer = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: MAP_MAX_ZOOM, maxNativeZoom: MAP_NATIVE_ZOOM,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
  });
  satLayer = L.tileLayer(
    'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: MAP_MAX_ZOOM, maxNativeZoom: MAP_NATIVE_ZOOM,
      attribution: 'Imagery &copy; Esri — Source: Esri, Maxar, Earthstar Geographics'
    });
  osmLayer.addTo(map);
  $('btnBase').textContent = '🛰️';
  markerLayer = L.layerGroup().addTo(map);
  map.on('click', onMapClick);
  renderMapMarkers();
}
function toggleBase() {
  if (map.hasLayer(osmLayer)) {
    map.removeLayer(osmLayer);
    satLayer.addTo(map);
    $('btnBase').textContent = '🗺️';
    toast('Satellite imagery (Esri). Tap again for OpenStreetMap.');
  } else {
    map.removeLayer(satLayer);
    osmLayer.addTo(map);
    $('btnBase').textContent = '🛰️';
  }
}
function onMapClick(e) {
  if (!pickMode) return;
  if (pickMode === 'point') placePointMarker(e.latlng, null);
  else if (pickMode === 'area') addVertex(e.latlng);
  else if (pickMode === 'line') addVertex(e.latlng);
}
function styleFor(r) {
  const s = CAT_STYLE[r.kind || 'invasive'];
  return { stroke: r.followup ? FOLLOWUP_STROKE : s.stroke, fill: s.fill };
}
function renderMapMarkers() {
  if (!map) return;
  markerLayer.clearLayers();
  const withLoc = records.filter(r => r.lat != null && r.lon != null);
  for (const r of withLoc) {
    const st = styleFor(r);
    const open = () => { if (!pickMode) viewRecord(r.id); };
    if (r.poly && r.poly.length >= 3) {
      L.polygon(r.poly, {
        color: st.stroke, fillColor: st.fill, fillOpacity: 0.4, weight: 2
      }).addTo(markerLayer).on('click', open);
      L.circleMarker([r.lat, r.lon], {
        radius: 5, weight: 2, color: st.stroke, fillColor: st.fill, fillOpacity: 0.95
      }).addTo(markerLayer).on('click', open);
    } else if (r.line && r.line.length >= 2) {
      L.polyline(r.line, {
        color: st.stroke, weight: 5, opacity: 0.85, lineCap: 'round'
      }).addTo(markerLayer).on('click', open);
    } else {
      L.circleMarker([r.lat, r.lon], {
        radius: 9, weight: r.followup ? 4 : 2,
        color: st.stroke, fillColor: st.fill, fillOpacity: 0.9
      }).addTo(markerLayer).on('click', open);
    }
  }
}

/* standing pin mirrors the form's point location on the main map */
function setFormPin(lat, lng, gps, acc) {
  if (!map) return;
  const icon = pinIcon(gps ? PIN_RED : PIN_BLUE);
  if (!formPin) formPin = L.marker([lat, lng], { icon, interactive: false }).addTo(map);
  else { formPin.setLatLng([lat, lng]); formPin.setIcon(icon); }
}
function removeFormPin() {
  if (formPin) { map.removeLayer(formPin); formPin = null; }
  if (formPinStash) { map.removeLayer(formPinStash); formPinStash = null; }
}
function stashFormPin() {
  if (formPin) { formPinStash = formPin; formPin = null; }
}

/* picking / drawing */
function pickOnMap() {
  showTab('map');
  startPickSession();
}
function startPickSession() {
  clearTempPick();
  stashFormPin();
  $('chipsMap').hidden = true;
  $('pickPanel').hidden = false;
  if (draftPoly && draftPoly.length >= 3) {
    setPickMode('area');
    for (const p of draftPoly) addVertex(L.latLng(p[0], p[1]));
    map.fitBounds(L.latLngBounds(draftPoly.map(p => [p[0], p[1]])).pad(0.3));
  } else if (draftLine && draftLine.length >= 2) {
    setPickMode('line');
    for (const p of draftLine) addVertex(L.latLng(p[0], p[1]));
    map.fitBounds(L.latLngBounds(draftLine.map(p => [p[0], p[1]])).pad(0.3));
  } else {
    setPickMode(lastPickMode || 'point');
    if ((lastPickMode || 'point') === 'point' && draftLoc.lat != null) {
      placePointMarker(L.latLng(draftLoc.lat, draftLoc.lon),
        draftLoc.src === 'gps' ? draftLoc.acc : null);
      map.setView([draftLoc.lat, draftLoc.lon], Math.max(map.getZoom(), 16));
    }
  }
  setTimeout(() => map.invalidateSize(), 60);
}
function setPickMode(m) {
  pickMode = m;
  lastPickMode = m;
  document.querySelectorAll('#segPick button').forEach(x =>
    x.classList.toggle('active', x.dataset.mode === m));
  $('areaTools').hidden = (m === 'point');
  $('areaReadout').hidden = (m === 'point');
  $('pickHint').textContent = m === 'area' ? 'Tap each corner. Drag dots to adjust.'
    : m === 'line' ? 'Tap along the hedge — one tap per bend. Drag dots to adjust.'
    : 'Tap the map to place the point.';
  $('btnPickDone').textContent = m === 'area' ? '✓ Use this area'
    : m === 'line' ? '✓ Use this line' : '✓ Use this location';
  clearTempPick();
}
function placePointMarker(latlng, gpsAcc = null) {
  const gps = gpsAcc != null;
  if (!pickMarker) {
    pickMarker = L.marker(latlng, { draggable: true, icon: pinIcon(gps ? PIN_RED : PIN_BLUE) }).addTo(map);
    pickMarker.on('dragend', () => {
      pinGps = { flag: false, acc: null };
      pickMarker.setIcon(pinIcon(PIN_BLUE));
    });
  } else {
    pickMarker.setLatLng(latlng);
    pickMarker.setIcon(pinIcon(gps ? PIN_RED : PIN_BLUE));
  }
  pinGps = { flag: gps, acc: gps ? gpsAcc : null };
  pickMarker.bindPopup(gps
    ? 'Fresh GPS fix — drag to adjust, then tap “Use this location”.'
    : 'Drag to adjust, then tap “Use this location”.').openPopup();
}
function addVertex(latlng) {
  const m = L.marker(latlng, {
    draggable: true,
    icon: L.divIcon({ className: '', html: '<div class="vtx"></div>',
                      iconSize: [18, 18], iconAnchor: [9, 9] })
  }).addTo(map);
  m.on('drag dragend', updatePickPoly);
  vertexMarkers.push(m);
  updatePickPoly();
}
function updatePickPoly() {
  const coords = vertexMarkers.map(m => m.getLatLng());
  if (pickMode === 'area') {
    if (coords.length >= 2) {
      if (!pickPoly) pickPoly = L.polygon(coords, {
        color: '#1565c0', fillColor: '#aecde9', fillOpacity: 0.3, weight: 2, dashArray: '6 4'
      }).addTo(map);
      else pickPoly.setLatLngs(coords);
    } else if (pickPoly) {
      map.removeLayer(pickPoly); pickPoly = null;
    }
    $('areaReadout').textContent = coords.length < 3
      ? 'Tap to add corners…'
      : `Area: ${fmtArea(geodesicArea(coords))}`;
  } else if (pickMode === 'line') {
    if (coords.length >= 2) {
      if (!pickPoly) pickPoly = L.polyline(coords, {
        color: '#1565c0', weight: 5, opacity: 0.8, dashArray: '6 6'
      }).addTo(map);
      else pickPoly.setLatLngs(coords);
    } else if (pickPoly) {
      map.removeLayer(pickPoly); pickPoly = null;
    }
    $('areaReadout').textContent = coords.length < 2
      ? 'Tap to add points…'
      : `Length: ${fmtLen(pathLengthM(coords))}`;
  }
}
function undoVertex() {
  const m = vertexMarkers.pop();
  if (m) map.removeLayer(m);
  updatePickPoly();
}
function clearShape() { clearTempPick(); updatePickPoly(); }
function clearTempPick() {
  for (const m of vertexMarkers) map.removeLayer(m);
  vertexMarkers = [];
  if (pickMarker) { map.removeLayer(pickMarker); pickMarker = null; }
  if (pickPoly) { map.removeLayer(pickPoly); pickPoly = null; }
}
function endPickSessionUI() {
  pickMode = null;
  locCentered = false;
  $('pickPanel').hidden = true;
  $('chipsMap').hidden = false;
  clearTempPick();
}
function confirmPick() {
  if (pickMode === 'area') {
    const coords = vertexMarkers.map(m => m.getLatLng());
    if (coords.length < 3) { toast('Tap at least 3 corners to make an area.'); return; }
    const m2 = geodesicArea(coords);
    draftPoly = coords.map(p => [p.lat, p.lng]);
    draftLine = null;
    draftLoc = { lat: centroidOf(draftPoly).lat, lon: centroidOf(draftPoly).lng, acc: null, src: 'area' };
    drawn = { type: 'area', m2 };
    mapFilledAmount = true;
    $('fAmount').value = m2 < 10000 ? Math.round(m2) : +(m2 / 10000).toFixed(2);
    $('fUnit').value = m2 < 10000 ? 'm²' : 'ha';
    removeFormPin();
    showLocStatus();
    toast(`Area set: ${fmtArea(m2)} — now add count & density.`);
  } else if (pickMode === 'line') {
    const coords = vertexMarkers.map(m => m.getLatLng());
    if (coords.length < 2) { toast('Tap at least 2 points for a hedge line.'); return; }
    const len = pathLengthM(coords);
    draftLine = coords.map(p => [p.lat, p.lng]);
    draftPoly = null;
    draftLoc = { lat: centroidOf(draftLine).lat, lon: centroidOf(draftLine).lng, acc: null, src: 'line' };
    drawn = { type: 'line', meters: len };
    mapFilledAmount = true;
    $('fAmount').value = Math.round(len);
    $('fUnit').value = 'm of hedge';
    removeFormPin();
    showLocStatus();
    toast(`Hedge length set: ${fmtLen(len)} — now add count & density.`);
  } else {
    if (!pickMarker) { toast('Tap the map first.'); return; }
    const p = pickMarker.getLatLng();
    draftPoly = null;
    draftLine = null;
    drawn = null;
    if (mapFilledAmount) $('fAmount').value = '';
    mapFilledAmount = false;
    if (pinGps.flag) {
      setDraftLoc(p.lat, p.lng, pinGps.acc, 'gps');
      toast(`Location set from GPS (±${pinGps.acc} m).`);
    } else {
      setDraftLoc(p.lat, p.lng, null, 'map');
      toast('Location set (picked on map).');
    }
    removeFormPin();
    setFormPin(p.lat, p.lng, pinGps.flag, pinGps.acc);
  }
  endPickSessionUI();
  showTab('add');
}
function cancelPick() {
  endPickSessionUI();
  if (formPinStash) {
    formPin = formPinStash;
    map.addLayer(formPin);
    formPinStash = null;
  }
}
function locateOnMap() {
  if (!window.isSecureContext) { toast('GPS needs HTTPS — see the testing notes.'); return; }
  if (!('geolocation' in navigator)) { toast('Location not supported.'); return; }
  if (locBusy) return;
  locBusy = true;
  toast('Locating…');
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      locBusy = false;
      const ll = L.latLng(pos.coords.latitude, pos.coords.longitude);
      const acc = Math.round(pos.coords.accuracy);
      if (pickMode && pickMode !== 'point') {
        map.setView(ll, 17);
        toast('⚠ Finish the current drawing first — GPS pin not dropped.');
        return;
      }
      if (!locCentered && !pickMode) {
        locCentered = true;
        map.setView(ll, 17);
        toast(`Centred on your location (±${acc} m) — tap 📍 again to drop a GPS pin.`);
        return;
      }
      if (!pickMode) {
        startPickSession();
        placePointMarker(ll, acc);
        $('pickHint').textContent =
          'Red pin = fresh GPS fix. Drag to adjust, then ✓ Use this location.';
        map.setView(ll, Math.max(map.getZoom(), 16));
        toast(`GPS pin dropped (±${acc} m) — drag to adjust, then tap ✓ Use this location.`);
      } else {
        placePointMarker(ll, acc);
        $('pickHint').textContent =
          'Red pin = fresh GPS fix. Drag to adjust, then ✓ Use this location.';
        map.setView(ll, Math.max(map.getZoom(), 16));
        toast(`GPS pin moved to fresh fix (±${acc} m).`);
      }
    },
    (err) => {
      locBusy = false;
      toast('Could not get GPS: ' + err.message);
    },
    { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
  );
}

/* ---------- Exports, backup, restore ---------- */
const recordsWithCoords = () => records.filter(r => r.lat != null && r.lon != null);
function areaM2Of(r) {
  if (r.poly && r.poly.length >= 3)
    return Math.round(geodesicArea(r.poly.map(p => ({ lat: p[0], lng: p[1] }))));
  return null;
}
function lengthMOf(r) {
  if (r.line && r.line.length >= 2)
    return Math.round(pathLengthM(r.line.map(p => ({ lat: p[0], lng: p[1] }))));
  return null;
}
function featureProps(r) {
  return {
    id: r.id,
    kind: r.kind || 'invasive',
    plant: r.plant, datetime: r.datetime, method: r.method,
    flowering: !!r.flowering,
    health: r.health || '',
    health_other: r.healthOther || r.health_other || '',
    size: r.size || '',
    amount: r.amount, unit: r.unit,
    area_m2: areaM2Of(r),
    length_m: lengthMOf(r),
    count: r.count ?? null, count_type: r.count_type || '',
    density: r.density || '',
    followup_needed: !!r.followup,
    followup_date: r.followDate || '',
    removed: !!r.removed,
    firewood: !!r.firewood,
    accuracy_m: r.acc ?? null, location_source: r.locSrc || '',
    centroid_lat: r.lat, centroid_lon: r.lon,
    notes: r.notes,
    photos_n: (r.photos || (r.photo ? [r.photo] : [])).length,
    created_at: r.createdAt, updated_at: r.updatedAt
  };
}
function buildGeoJSON() {
  return {
    type: 'FeatureCollection',
    name: 'rewilder_work',
    features: recordsWithCoords().map(r => {
      if (r.poly && r.poly.length >= 3) {
        const ring = r.poly.map(p => [p[1], p[0]]);
        ring.push(ring[0]);
        return {
          type: 'Feature',
          geometry: { type: 'Polygon', coordinates: [ring] },
          properties: featureProps(r)
        };
      }
      if (r.line && r.line.length >= 2) {
        return {
          type: 'Feature',
          geometry: { type: 'LineString', coordinates: r.line.map(p => [p[1], p[0]]) },
          properties: featureProps(r)
        };
      }
      return {
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [r.lon, r.lat] },
        properties: featureProps(r)
      };
    })
  };
}
function exportGeoJSON() {
  if (!records.length) { toast('Nothing to export yet.'); return; }
  const skipped = records.length - recordsWithCoords().length;
  download(`rewilder-${fileStamp()}.geojson`,
    JSON.stringify(buildGeoJSON(), null, 2), 'application/geo+json');
  toast(`GeoJSON exported${skipped ? ` — ${skipped} record(s) without location were skipped` : ''}.`);
}
const csvCell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
function exportCSV() {
  if (!records.length) { toast('Nothing to export yet.'); return; }
  const head = ['id', 'kind', 'plant', 'datetime', 'method', 'flowering',
    'health', 'health_other', 'size',
    'amount', 'unit', 'area_m2', 'length_m', 'count', 'count_type', 'density',
    'latitude', 'longitude', 'accuracy_m', 'location_source',
    'has_poly', 'has_line',
    'followup_needed', 'followup_date', 'removed', 'firewood', 'photos_n', 'notes',
    'created_at', 'updated_at'];
  const rows = records.map(r => [
    r.id, r.kind || 'invasive', r.plant, r.datetime, r.method,
    r.flowering ? 'yes' : 'no',
    r.health || '', (r.healthOther || r.health_other || ''), r.size || '',
    r.amount, r.unit, areaM2Of(r) ?? '', lengthMOf(r) ?? '',
    r.count ?? '', r.count_type || '', r.density || '',
    r.lat ?? '', r.lon ?? '', r.acc ?? '', r.locSrc ?? '',
    r.poly && r.poly.length >= 3 ? 'yes' : 'no',
    r.line && r.line.length >= 2 ? 'yes' : 'no',
    r.followup ? 'yes' : 'no', r.followDate || '',
    r.removed ? 'yes' : 'no', r.firewood ? 'yes' : 'no',
    (r.photos || (r.photo ? [r.photo] : [])).length,
    r.notes, r.createdAt, r.updatedAt
  ].map(csvCell).join(','));
  download(`rewilder-${fileStamp()}.csv`,
    '\uFEFF' + [head.map(csvCell).join(','), ...rows].join('\r\n'), 'text/csv');
  toast('CSV exported.');
}
function backupText() {
  return JSON.stringify({
    app: 'rewilder', exported_at: new Date().toISOString(), records
  });
}
async function saveToCloud() {
  if (!records.length) { toast('Nothing to back up yet.'); return; }
  const name = `rewilder-backup-${fileStamp()}.json`;
  const text = backupText();
  if (navigator.canShare && navigator.share) {
    try {
      const file = new File([text], name, { type: 'application/json' });
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: 'Rewilder backup' });
        toast('Backup handed to the share sheet — choose your destination.');
        return;
      }
    } catch (err) {
      if (err && err.name === 'AbortError') return;
    }
  }
  download(name, text, 'application/json');
  toast('Backup saved — move it into your cloud folder to sync.');
}
async function importBackup(e) {
  const file = e.target.files && e.target.files[0];
  e.target.value = '';
  if (!file) return;
  let data;
  try { data = JSON.parse(await file.text()); }
  catch { toast('That file is not valid JSON.'); return; }
  const incoming = Array.isArray(data) ? data : data.records;
  if (!Array.isArray(incoming)) { toast('No records found in that file.'); return; }
  let added = 0, updated = 0;
  for (const r of incoming) {
    if (!r || !r.id || !r.plant) continue;
    const exists = records.some(x => x.id === r.id);
    const clean = { ...r };
    clean.kind = KINDS.includes(r.kind) ? r.kind : 'invasive';
    clean.photos = Array.isArray(r.photos) ? r.photos : (r.photo ? [r.photo] : []);
    delete clean.photo;
    if (HEALTH_RENAME[clean.health]) clean.health = HEALTH_RENAME[clean.health];
    clean.updatedAt = new Date().toISOString();
    await dbPut(clean);
    exists ? updated++ : added++;
  }
  await refresh();
  toast(`Restore complete: ${added} added, ${updated} updated.`);
}
function updateExportStats() {
  $('exportStats').textContent =
    `${records.length} record(s) on this device · ${recordsWithCoords().length} with location`;
}
