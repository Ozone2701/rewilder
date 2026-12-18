/* =====================================================================
   Rewilder — app.js (v30)
   Data is stored on this device (IndexedDB). No accounts; backups are
   handed to the device share/save sheet for device or cloud folders.
   ===================================================================== */
'use strict';

const APP_VERSION = 'v30'; // shown in Settings — set by this file

/* ---------- Settings you can edit ---------- */
const MAP_DEFAULT = { lat: 53.47, lon: -8.42, zoom: 12 };
const MAP_LAST_ZOOM = 16;
const MAP_MAX_ZOOM = 22;
const MAP_NATIVE_ZOOM = 19;
const PREVIEW_POINT_M = 100;  // mini-map span for a point location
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
const LICHEN_SUGGESTIONS = [
  'Oakmoss', "Hart's-tongue lichen", 'Map lichen', 'Reindeer lichen',
  'Xanthoria (sunburst)', 'Common orange lichen', 'Beard lichen', 'Rock posy'
];

const CAT_META = {
  invasive:   { label: 'Invasive plant' },
  native:     { label: 'Native tree' },
  nonnative:  { label: 'Non-native tree' },
  wildflower: { label: 'Wildflowers & plants' },
  fungi:      { label: 'Fungi' },
  lichen:     { label: 'Lichen' }
};
const CAT_STYLE = {
  invasive:   { stroke: '#5b87ad', fill: '#aecde9' },
  native:     { stroke: '#5d8f60', fill: '#b7d6b2' },
  nonnative:  { stroke: '#c99a4b', fill: '#f4ddb0' },
  wildflower: { stroke: '#9a6bb5', fill: '#dcc6ea' },
  fungi:      { stroke: '#a0785a', fill: '#dcc8b4' },
  lichen:     { stroke: '#4e8f8b', fill: '#bfe0de' }
};
const FOLLOWUP_STROKE = '#d84315';
const KINDS = Object.keys(CAT_META);
const MAX_PHOTOS = 4;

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

const ICO = {
  x: '<svg viewBox="0 0 24 24" class="i"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
  cam: '<svg viewBox="0 0 24 24" class="i"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>',
  pin: '<svg viewBox="0 0 24 24" class="i"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>',
  sun: '<svg viewBox="0 0 24 24" class="i"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
  moon: '<svg viewBox="0 0 24 24" class="i"><path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z"/></svg>',
  layers: '<svg viewBox="0 0 24 24" class="i"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>',
  map: '<svg viewBox="0 0 24 24" class="i"><polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2"/><line x1="8" y1="2" x2="8" y2="18"/><line x1="16" y1="6" x2="16" y2="22"/></svg>'
};

/* ---------- Safe wiring (v26) ----------
   A missing element logs a warning instead of crashing startup,
   so one paste slip can never take the whole app down again. */
function on(id, ev, fn) {
  const el = document.getElementById(id);
  if (el) el.addEventListener(ev, fn);
  else console.warn('Rewilder: element #' + id + ' not found — listener skipped');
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
let logPage = 'inv';
let treeKind = 'native';
let fungiSel = 'fungi';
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
let headingOn = false, headingVal = null, followHeading = false;
let geoWatchId = null, puckMarker = null, puckAccCircle = null;

/* ---------- Init ---------- */
async function init() {
  /* version marker FIRST — if this shows, this exact file is running */
  try { $('appVersion').textContent = 'Rewilder ' + APP_VERSION; } catch {}

  showTab('map');

  fillPlantSelect();
  for (const p of PLANT_SUGGESTIONS) $('plantList').append(new Option(p));
  for (const m of METHODS) $('fMethod').append(new Option(m, m));
  for (const u of UNITS) $('fUnit').append(new Option(u, u));
  fillSpecies();

  syncThemeIcon();
  on('btnTheme', 'click', () => {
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

  /* form + save wiring */
  on('recordForm', 'submit', (e) => { e.preventDefault(); saveRecord(); });
  on('btnSaveFab', 'click', () => saveRecord());
  on('fPlantSel', 'change', () => {
    syncPlantOtherVisibility();
    updateSizeVisibility();
  });
  on('fPlantOther', 'input', updateSizeVisibility);
  document.querySelectorAll('#segTree button').forEach(b =>
    b.addEventListener('click', () => {
      treeKind = b.dataset.tk;
      syncTreeSeg(); updateKindFields();
    }));
  document.querySelectorAll('#segFungi button').forEach(b =>
    b.addEventListener('click', () => {
      fungiSel = b.dataset.ft;
      syncFungiSeg(); updateKindFields();
    }));
  on('fFollowup', 'change', updateFollowDateVisibility);
  on('locStatus', 'click', e => {
    if (e.target && e.target.closest('.locclear')) clearDraftLocation();
  });
  on('fAmount', 'input', () => { mapFilledAmount = false; });
  on('fUnit', 'change', recalcAmountForUnit);
  on('fHealth', 'change', updateHealthOther);
  on('fKeepNotes', 'change', e => {
    localStorage.setItem('farm-keep-notes', e.target.checked ? '1' : '0');
  });
  on('fPhoto', 'change', onPhotosPicked);
  on('photoThumbs', 'click', e => {
    const b = e.target.closest('button[data-i]');
    if (b) { photos.splice(+b.dataset.i, 1); renderThumbs(); }
  });
  on('btnGPS', 'click', useGPS);
  on('btnPickMap', 'click', pickOnMap);
  on('btnCancelEdit', 'click', resetForm);
  on('btnRepeatLast', 'click', repeatLast);
  on('measureToggle', 'click', toggleMeasure);
  document.querySelectorAll('#segSize button').forEach(b =>
    b.addEventListener('click', () => setSize(b.dataset.size)));
  document.querySelectorAll('#segCountType button').forEach(b =>
    b.addEventListener('click', () => setCountType(b.dataset.ctype)));
  document.querySelectorAll('#segDensity button').forEach(b =>
    b.addEventListener('click', () => setDensity(b.dataset.density)));

  /* filters */
  document.querySelectorAll('.chips [data-kind]').forEach(b =>
    b.addEventListener('click', () => setKindFilter(b.dataset.kind)));
  on('btnFollowupFilter', 'click', toggleFollowFilter);
  on('mapFollowChip', 'click', toggleFollowFilter);
  on('fSearch', 'input', e => { fSearch = e.target.value.toLowerCase(); renderList(); });
  on('recordList', 'click', onListClick);

  /* map wiring */
  on('btnLocate', 'click', locateOnMap);
  on('btnCompass', 'click', onCompassTap);
  on('btnBase', 'click', toggleBase);
  on('btnLogWork', 'click', () => showTab(logPage));
  document.querySelectorAll('#segPick button').forEach(b =>
    b.addEventListener('click', () => setPickMode(b.dataset.mode)));
  on('btnUndoVertex', 'click', undoVertex);
  on('btnClearShape', 'click', clearShape);
  on('btnPickDone', 'click', confirmPick);
  on('btnPickCancel', 'click', cancelPick);

  /* settings wiring */
  on('fTownland', 'change', onTownlandTyped);
  on('hdrChip', 'click', () => showTab('settings'));

  /* export wiring */
  on('btnCloud', 'click', saveToCloud);
  on('btnGeoJSON', 'click', exportGeoJSON);
  on('btnCSV', 'click', exportCSV);
  on('importFile', 'change', importBackup);

  /* tabs + modal */
  document.querySelectorAll('.tabbar button').forEach(b =>
    b.addEventListener('click', () => showTab(b.dataset.tab)));
  on('viewModal', 'click', e => { if (e.target === $('viewModal')) closeModal(); });

  if ('serviceWorker' in navigator &&
      (location.protocol === 'https:' || ['localhost', '127.0.0.1'].includes(location.hostname))) {
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {});
  }

  try { await refresh(); } catch (err) { console.warn('refresh failed:', err); }
  resetForm();
  updateChip();
  syncChips();
}
document.addEventListener('DOMContentLoaded', () => {
  init().catch(err => {
    console.error('Rewilder startup error:', err);
    try { toast('Startup problem: ' + err.message); } catch {}
  });
});

function syncThemeIcon() {
  const dark = document.documentElement.dataset.theme === 'dark';
  $('btnTheme').innerHTML = dark ? ICO.sun : ICO.moon;
}
function syncKeepNotesBox() {
  $('fKeepNotes').checked = (localStorage.getItem('farm-keep-notes') === '1');
}

function updateChip() {
  const t = localStorage.getItem('farm-townland');
  const chip = $('hdrChip');
  if (t) { chip.innerHTML = ICO.pin + '<span>' + esc(t) + '</span>'; chip.hidden = false; }
  else chip.hidden = true;
}
function onTownlandTyped() {
  localStorage.setItem('farm-townland', $('fTownland').value.trim());
  updateChip();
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

const TITLES = {
  map: 'Field map', inv: 'Invasives', tree: 'Trees & plants',
  fungi: 'Fungi', list: 'Records', settings: 'Settings'
};
const VIEW_OF = {
  map: 'view-map', inv: 'view-log', tree: 'view-log',
  fungi: 'view-log', list: 'view-list', settings: 'view-settings'
};
function showTab(name) {
  try {
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    $(VIEW_OF[name] || 'view-map').classList.add('active');
    document.querySelectorAll('.tabbar button').forEach(b =>
      b.classList.toggle('active', b.dataset.tab === name));
    $('hdrTitle').textContent = TITLES[name] || 'Rewilder';
    const onLog = (name === 'inv' || name === 'tree' || name === 'fungi');
    document.body.classList.toggle('on-log', onLog);
    $('saveFab').hidden = !onLog;
    if (onLog) {
      logPage = name;
      updateKindFields();
    }
  } catch (err) { console.error('showTab:', err); }
  if (name === 'map') {
    try {
      ensureMap();
      const last = lastLocated();
      if (last) map.setView([last.lat, last.lon], MAP_LAST_ZOOM);
      setTimeout(() => map.invalidateSize(), 60);
    } catch (err) { console.error('map init:', err); }
  }
  if (name === 'inv' || name === 'tree' || name === 'fungi') {
    setTimeout(() => {
      try { ensureLocPreview(); updateLocPreview(); }
      catch (err) { console.error('preview map:', err); }
    }, 80);
  }
}
function lastLocated() {
  return records
    .filter(r => r.lat != null && r.lon != null)
    .sort((a, b) => (b.datetime || '').localeCompare(a.datetime || '') ||
                    (b.createdAt || '').localeCompare(a.createdAt || ''))[0] || null;
}

/* ---------- Filters ---------- */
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

/* ---------- Log pages & species panels ---------- */
function currentKind() {
  if (logPage === 'inv') return 'invasive';
  if (logPage === 'tree') return treeKind;
  return fungiSel === 'lichen' ? 'lichen' : 'fungi';
}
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
function fillSpecies() {
  const sel = $('fSpecies');
  sel.innerHTML = '';
  for (const s of NATIVE_TREES) sel.append(new Option(s, s));
}
function syncTreeSeg() {
  document.querySelectorAll('#segTree button').forEach(x =>
    x.classList.toggle('active', x.dataset.tk === treeKind));
}
function syncFungiSeg() {
  document.querySelectorAll('#segFungi button').forEach(x =>
    x.classList.toggle('active', x.dataset.ft === fungiSel));
}
function updateKindFields() {
  const kind = currentKind();
  $('panelInv').hidden = (logPage !== 'inv');
  $('panelTree').hidden = (logPage !== 'tree');
  $('panelFungi').hidden = (logPage !== 'fungi');
  const isInv = kind === 'invasive';
  const isNat = kind === 'native';
  $('speciesWrap').hidden = !isNat;
  $('typeWrap').hidden = (isInv || isNat);
  if (isNat) fillSpecies();
  if (!isInv && !isNat) {
    const list = kind === 'nonnative' ? NONNATIVE_TREES
      : kind === 'wildflower' ? WILDFLOWERS
      : kind === 'lichen' ? LICHEN_SUGGESTIONS : FUNGI_SUGGESTIONS;
    const dl = $('speciesTypeList');
    dl.innerHTML = '';
    for (const s of list) dl.append(new Option(s, s));
    $('typeLabel').textContent =
      kind === 'fungi' ? 'Fungi name' :
      kind === 'lichen' ? 'Lichen name' : 'Species name';
  }
  if (isInv) syncPlantOtherVisibility();
  updateMethodVisibility();
  updateFloweringVisibility();
  updateHealthVisibility();
  updateSizeVisibility();
  updatePhotoHint();
}
function updateMethodVisibility() { $('methodWrap').hidden = (currentKind() !== 'invasive'); }
function updateFloweringVisibility() {
  const k = currentKind();
  $('floweringWrap').hidden = (k === 'fungi' || k === 'lichen');
}
function updateHealthVisibility() {
  const k = currentKind();
  $('healthWrap').hidden = (k === 'fungi' || k === 'lichen');
  if (k === 'fungi' || k === 'lichen') { $('fHealth').value = ''; updateHealthOther(); }
}
function updateHealthOther() {
  const isOther = ($('fHealth').value === 'Other');
  $('healthOtherWrap').hidden = !isOther;
  if (!isOther) $('fHealthOther').value = '';
}
function updatePhotoHint() { $('photoHint').hidden = (currentKind() !== 'fungi'); }
function sizeVisibleNow() {
  const k = currentKind();
  if (k === 'native' || k === 'nonnative') return true;
  if (k === 'invasive') {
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
function toggleMeasure() {
  $('measureBox').classList.toggle('collapsed');
  setTimeout(() => { if (locMap) locMap.invalidateSize(); }, 50);
}
function expandMeasure() {
  $('measureBox').classList.remove('collapsed');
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
    main = `Drawn area · ${fmtArea(m2)} · centroid ${lat.toFixed(5)}, ${lon.toFixed(5)}`;
  } else if (draftLine && draftLine.length >= 2) {
    const len = pathLengthM(draftLine.map(p => ({ lat: p[0], lng: p[1] })));
    main = `Hedge line · ${fmtLen(len)} · midpoint ${lat.toFixed(5)}, ${lon.toFixed(5)}`;
  } else if (lat == null) {
    $('locStatus').innerHTML =
      '<span class="locmain">No location yet — use GPS or Edit pin.</span>';
    updateLocPreview();
    return;
  } else {
    const c = lat.toFixed(6) + ', ' + lon.toFixed(6);
    main = src === 'gps' ? `GPS · ${c} (±${acc} m)`
      : src === 'map' ? `Point on map · ${c}` : c;
  }
  $('locStatus').innerHTML =
    `<span class="locmain">${main}</span>` +
    `<button type="button" class="locclear" aria-label="Clear location">${ICO.x}</button>`;
  updateLocPreview();
}
function setDraftLoc(lat, lon, acc, src) {
  draftLoc = { lat: +lat, lon: +lon, acc: acc ?? null, src };
  showLocStatus();
}
function ensureLocPreview() {
  if (locMap || !$('locPreview')) return;
  locMap = L.map('locPreview', {
    zoomControl: false, attributionControl: true,
    dragging: false, touchZoom: false, doubleClickZoom: false,
    scrollWheelZoom: false, boxZoom: false, keyboard: false,
    tap: false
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
    const st = CAT_STYLE[currentKind()] || CAT_STYLE.invasive;
    L.polygon(draftPoly, { color: st.stroke, fillColor: st.fill, fillOpacity: 0.4, weight: 2 })
      .addTo(locLayer);
    bounds = L.latLngBounds(draftPoly.map(p => [p[0], p[1]]));
  } else if (draftLine && draftLine.length >= 2) {
    const st = CAT_STYLE[currentKind()] || CAT_STYLE.invasive;
    L.polyline(draftLine, { color: st.stroke, weight: 5, opacity: 0.85 }).addTo(locLayer);
    bounds = L.latLngBounds(draftLine.map(p => [p[0], p[1]]));
  } else if (draftLoc.lat != null) {
    const gps = draftLoc.src === 'gps';
    const ll = L.latLng(draftLoc.lat, draftLoc.lon);
    L.marker(ll, { icon: pinIcon(gps ? PIN_RED : PIN_BLUE), interactive: false }).addTo(locLayer);
    bounds = ll.toBounds(PREVIEW_POINT_M);
  }
  if (bounds) locMap.fitBounds(bounds, { animate: false, padding: [10, 10] });
  else locMap.setView([MAP_DEFAULT.lat, MAP_DEFAULT.lon], 15, { animate: false });
  setTimeout(() => locMap.invalidateSize(), 30);
}

function useGPS() {
  if (!('geolocation' in navigator)) { toast('Location not supported in this browser.'); return; }
  if (!window.isSecureContext) {
    toast('GPS needs a secure (HTTPS) page — use Edit pin instead for now.');
    return;
  }
  if (pickMode) endPickSessionUI();
  locCentered = false;
  removeFormPin();
  $('btnGPS').disabled = true;
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      $('btnGPS').disabled = false;
      const acc = Math.round(pos.coords.accuracy);
      draftPoly = null; draftLine = null; drawn = null;
      if (mapFilledAmount) $('fAmount').value = '';
      mapFilledAmount = false;
      setDraftLoc(pos.coords.latitude, pos.coords.longitude, acc, 'gps');
      setFormPin(pos.coords.latitude, pos.coords.longitude, true, acc);
      toast('Location captured.');
    },
    (err) => {
      $('btnGPS').disabled = false;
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
      <button type="button" data-i="${i}" aria-label="Remove photo">${ICO.x}</button>
    </div>`).join('');
  $('photoBtnTxt').textContent = `Take / choose photo (${photos.length}/${MAX_PHOTOS})`;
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
function pageForKind(kind) {
  if (kind === 'native' || kind === 'nonnative' || kind === 'wildflower') return 'tree';
  if (kind === 'fungi' || kind === 'lichen') return 'fungi';
  return 'inv';
}
function routeToRecord(r) {
  const kind = r.kind || 'invasive';
  logPage = pageForKind(kind);
  if (logPage === 'tree') { treeKind = kind; syncTreeSeg(); }
  if (logPage === 'fungi') {
    fungiSel = kind === 'lichen' ? 'lichen'
      : (r.fungi_type === 'Mushroom' ? 'mushroom' : 'fungi');
    syncFungiSeg();
  }
  if (kind === 'invasive') setPlant(r.plant);
  else if (kind === 'native') $('fSpecies').value = r.plant;
  else $('fSpeciesType').value = r.plant;
  updateKindFields();
}
function repeatLast() {
  const last = [...records].sort((a, b) =>
    (b.datetime || '').localeCompare(a.datetime || ''))[0];
  if (!last) { toast('No previous record yet.'); return; }
  resetForm();
  routeToRecord(last);
  $('fMethod').value = last.method || METHODS[0];
  const k = last.kind || 'invasive';
  if (k !== 'fungi' && k !== 'lichen') {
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

/* ---------- Save (no event object needed — v26) ---------- */
async function saveRecord() {
  const kind = currentKind();
  const datetime = $('fDatetime').value;
  let plant;
  if (kind === 'invasive') plant = currentPlant();
  else if (kind === 'native') plant = $('fSpecies').value;
  else plant = $('fSpeciesType').value.trim();
  if (!plant) {
    toast(kind === 'invasive'
      ? 'Please choose an invasive plant, or type the species under “Other”.'
      : 'Please enter the species name.');
    return;
  }
  if (!datetime) { toast('Please set the date and time.'); return; }
  const hasPoly = draftPoly && draftPoly.length >= 3;
  const hasLine = draftLine && draftLine.length >= 2;
  if (draftLoc.lat == null && !hasPoly && !hasLine) {
    toast('A location is required — use GPS or Edit pin.');
    return;
  }
  if ((kind === 'fungi' || kind === 'lichen') && photos.length === 0) {
    const ok = confirm('No photo attached. Identifications without photos are often wrong — ' +
      'only save without one if you are absolutely sure. Save anyway?');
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
    kind,
    fungi_type: kind === 'fungi' ? (fungiSel === 'mushroom' ? 'Mushroom' : 'Fungi') : '',
    plant, datetime,
    method: kind === 'invasive' ? $('fMethod').value : '',
    flowering: (kind !== 'fungi' && kind !== 'lichen') ? $('fFlowering').checked : false,
    health: (kind !== 'fungi' && kind !== 'lichen' && healthVal) ? healthVal : '',
    health_other: (kind !== 'fungi' && kind !== 'lichen' && healthVal === 'Other')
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
    toast('Saved on this device');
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
  $('recordForm').reset();
  syncKeepNotesBox();
  $('fDatetime').value = nowForInput();
  logPage = 'inv'; treeKind = 'native'; fungiSel = 'fungi';
  syncTreeSeg(); syncFungiSeg();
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
  $('measureBox').classList.add('collapsed');
  setSize('');
  setCountType('approx');
  setDensity('');
  updateKindFields();
  showLocStatus();
}

/* ---------- List ---------- */
function filteredRecords() {
  return records
    .filter(r => {
      const k = r.kind || 'invasive';
      if (fKind === 'trees' && k !== 'native' && k !== 'nonnative') return false;
      if ((fKind === 'invasive' || fKind === 'wildflower' || fKind === 'fungi' || fKind === 'lichen') && k !== fKind) return false;
      if (fFollowupOnly && !r.followup) return false;
      if (!fSearch) return true;
      return `${r.plant} ${r.method} ${r.size || ''} ${r.notes}`.toLowerCase().includes(fSearch);
    })
    .sort((a, b) => (b.datetime || '').localeCompare(a.datetime || '') ||
                    (b.createdAt || '').localeCompare(a.createdAt || ''));
}
function kindLabel(r) {
  const k = r.kind || 'invasive';
  if (k === 'fungi') return r.fungi_type === 'Mushroom' ? 'Mushroom' : 'Fungi';
  return (CAT_META[k] || CAT_META.invasive).label;
}
function kindBadge(r) {
  const k = r.kind || 'invasive';
  if (k === 'invasive') return '';
  return `<span class="badge ${k}">${esc(kindLabel(r))}</span>`;
}
function floweringBadge(r) {
  const k = r.kind || 'invasive';
  return (r.flowering && k !== 'fungi' && k !== 'lichen')
    ? '<span class="badge flower">Flowering</span>' : '';
}
function flagBadges(r) {
  let out = '';
  if (r.followup) {
    out += r.followDate
      ? `<span class="badge follow">Follow-up · ${esc(fmtDT(r.followDate))}</span>`
      : '<span class="badge follow">Follow-up</span>';
  }
  if (r.removed) out += '<span class="badge removed">Removed</span>';
  if (r.firewood) out += '<span class="badge fire">Fire-wood</span>';
  return out;
}
function locBadge(r) {
  if (r.lat == null) return '<span class="badge noloc">No location</span>';
  if (r.poly) return '<span class="badge loc">Area</span>';
  if (r.line) return '<span class="badge loc">Hedge</span>';
  const src = r.locSrc === 'gps' ? `GPS ±${r.acc ?? '?'} m` : (r.locSrc === 'map' ? 'On map' : 'Set');
  return `<span class="badge loc">${esc(src)}</span>`;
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
      '<p class="empty">No records match. Tap “Log work” on the map to add your first entry.</p>';
    return;
  }
  $('recordList').innerHTML = items.map(r => {
    const k = r.kind || 'invasive';
    const methodTxt = r.method ? esc(r.method)
      : (k !== 'invasive' ? esc(kindLabel(r)) : '—');
    return `
    <div class="rec" data-id="${r.id}">
      <div class="rec-main" data-act="view">
        <div class="rec-kicker">Record · ${esc(kindLabel(r))} ${flagBadges(r)}</div>
        <div class="rec-title">${esc(r.plant)} ${floweringBadge(r)}
          ${(r.photos && r.photos.length) || r.photo ? `<span class="badge">${ICO.cam}</span>` : ''}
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
    ? `Drawn area${r.lat != null ? ` · centroid ${r.lat.toFixed(5)}, ${r.lon.toFixed(5)}` : ''}`
    : (r.line
      ? `Hedge line · ${fmtLen(pathLengthM(r.line.map(p => ({ lat: p[0], lng: p[1] }))))}`
      : (r.lat == null ? 'None saved'
        : `${r.lat}, ${r.lon}${r.locSrc === 'gps' ? ` (±${r.acc} m)` : ''}`));
  $('modalBody').innerHTML = `
    <div class="rec-kicker">Record · ${esc(kindLabel(r))}</div>
    <h3>${esc(r.plant)} ${kindBadge(r)} ${floweringBadge(r)} ${flagBadges(r)}</h3>
    <table class="detail">
      <tr><th>Date &amp; time</th><td>${esc(fmtDT(r.datetime))}</td></tr>
      <tr><th>Treatment</th><td>${esc(r.method || '—')}</td></tr>
      ${(kind !== 'fungi' && kind !== 'lichen') ? `<tr><th>Flowering</th><td>${r.flowering ? 'Yes' : '—'}</td></tr>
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
  routeToRecord(r);
  let dtv = r.datetime || '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(dtv)) {
    const n = new Date();
    dtv = dtv + 'T' + pad(n.getHours()) + ':' + pad(n.getMinutes());
  }
  $('fDatetime').value = dtv.slice(0, 16);
  $('fMethod').value = r.method || METHODS[0];
  const kind = r.kind || 'invasive';
  if (kind !== 'fungi' && kind !== 'lichen') {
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
  showTab(logPage);
  $('btnCancelEdit').hidden = false;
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
  map = L.map('map').setView([MAP_DEFAULT.lat, MAP_DEFAULT.lon], MAP_DEFAULT.zoom);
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
  $('btnBase').innerHTML = ICO.layers;
  markerLayer = L.layerGroup().addTo(map);
  map.on('click', onMapClick);
  map.on('dragstart', () => {
    if (headingOn && followHeading) {
      followHeading = false;
      toast('Following paused — tap the compass button to re-centre.');
    }
  });
  renderMapMarkers();
}
function toggleBase() {
  if (map.hasLayer(osmLayer)) {
    map.removeLayer(osmLayer);
    satLayer.addTo(map);
    $('btnBase').innerHTML = ICO.map;
    toast('Satellite imagery (Esri). Tap again for OpenStreetMap.');
  } else {
    map.removeLayer(satLayer);
    osmLayer.addTo(map);
    $('btnBase').innerHTML = ICO.layers;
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

function pickOnMap() {
  showTab('map');
  startPickSession();
}
function startPickSession() {
  clearTempPick();
  stashFormPin();
  $('chipsMap').hidden = true;
  $('pickPanel').hidden = false;
  $('btnLogWork').hidden = true;
  followHeading = false;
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
  const isPoint = (m === 'point');
  $('btnUndoVertex').hidden = isPoint;
  $('btnClearShape').hidden = isPoint;
  $('areaReadout').hidden = isPoint;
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
  $('btnLogWork').hidden = false;
  if (headingOn) followHeading = true;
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
    expandMeasure();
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
    expandMeasure();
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
  showTab(logPage);
}
function cancelPick() {
  endPickSessionUI();
  if (formPinStash) {
    formPin = formPinStash;
    map.addLayer(formPin);
    formPinStash = null;
  }
  showTab(logPage);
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
        toast('Finish the current drawing first — GPS pin not dropped.');
        return;
      }
      if (!locCentered && !pickMode) {
        locCentered = true;
        map.setView(ll, 17);
        toast(`Centred on your location (±${acc} m) — tap again to drop a GPS pin.`);
        return;
      }
      if (!pickMode) {
        startPickSession();
        placePointMarker(ll, acc);
        map.setView(ll, Math.max(map.getZoom(), 16));
        toast(`GPS pin dropped (±${acc} m) — drag to adjust, then tap “Use this location”.`);
      } else {
        placePointMarker(ll, acc);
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

/* ---------- Compass puck (blue dot + heading cone, v30) ---------- */
let coneDeg = 0;
function puckIcon() {
  return L.divIcon({
    className: '',
    html: '<div class="puck">' +
      '<svg class="puck-cone" viewBox="0 0 100 100"><path d="M50 50 L35 8.7 A44 44 0 0 1 65 8.7 Z"/></svg>' +
      '<div class="puck-dot"></div></div>',
    iconSize: [56, 56], iconAnchor: [28, 28]
  });
}
function shortestTurn(target) {
  let d = (target - coneDeg) % 360;
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return coneDeg + d;
}
function rotateCone() {
  const el = puckMarker && puckMarker.getElement();
  const cone = el && el.querySelector('.puck-cone');
  if (cone) cone.style.transform = `rotate(${coneDeg}deg)`;
}
function onOrientation(e) {
  let h = null;
  if (typeof e.webkitCompassHeading === 'number' && !isNaN(e.webkitCompassHeading)) {
    h = e.webkitCompassHeading;            // iOS Safari true heading
  } else if (e.alpha != null) {
    h = (360 - e.alpha) % 360;             // Android fallback
  }
  if (h == null) return;
  headingVal = Math.round(h);
  coneDeg = shortestTurn(headingVal);
  rotateCone();
}
function setPuck(ll, acc) {
  if (!map) return;
  if (!puckMarker) {
    puckMarker = L.marker(ll, { icon: puckIcon(), interactive: false, zIndexOffset: 500 })
      .addTo(map);
  } else puckMarker.setLatLng(ll);
  if (acc != null) {
    if (!puckAccCircle) {
      puckAccCircle = L.circle(ll, {
        radius: acc, color: '#1e88e5', weight: 1,
        fillColor: '#1e88e5', fillOpacity: 0.10, interactive: false
      }).addTo(map);
    } else { puckAccCircle.setLatLng(ll); puckAccCircle.setRadius(acc); }
  }
  if (followHeading && !pickMode) map.panTo(ll, { animate: true, duration: 0.5 });
}
async function onCompassTap() {
  if (headingOn) {
    if (!followHeading) {
      followHeading = true;
      if (puckMarker) map.panTo(puckMarker.getLatLng(), { animate: true });
      toast('Following your movement again.');
    } else {
      stopHeadingTracking();
      toast('Compass off.');
    }
    return;
  }
  try {
    if (typeof DeviceOrientationEvent !== 'undefined' &&
        typeof DeviceOrientationEvent.requestPermission === 'function') {
      const res = await DeviceOrientationEvent.requestPermission(); // iOS: tap-only
      if (res !== 'granted') { toast('Compass permission denied.'); return; }
    }
  } catch { toast('Compass not available on this device.'); return; }
  headingOn = true; followHeading = true;
  $('btnCompass').classList.add('on');
  window.addEventListener('deviceorientation', onOrientation, true);
  geoWatchId = navigator.geolocation.watchPosition(
    (pos) => setPuck(L.latLng(pos.coords.latitude, pos.coords.longitude),
                     Math.round(pos.coords.accuracy)),
    () => {},
    { enableHighAccuracy: true, maximumAge: 2000, timeout: 15000 }
  );
  toast('Blue dot on — cone appears when the compass is available.');
}
function stopHeadingTracking() {
  headingOn = false; followHeading = false;
  window.removeEventListener('deviceorientation', onOrientation, true);
  if (geoWatchId != null) { navigator.geolocation.clearWatch(geoWatchId); geoWatchId = null; }
  if (puckMarker && map) { map.removeLayer(puckMarker); puckMarker = null; }
  if (puckAccCircle && map) { map.removeLayer(puckAccCircle); puckAccCircle = null; }
  $('btnCompass').classList.remove('on');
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
    fungi_type: r.fungi_type || (r.kind === 'lichen' ? 'Lichen' : ''),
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
  const head = ['id', 'kind', 'fungi_type', 'plant', 'datetime', 'method', 'flowering',
    'health', 'health_other', 'size',
    'amount', 'unit', 'area_m2', 'length_m', 'count', 'count_type', 'density',
    'latitude', 'longitude', 'accuracy_m', 'location_source',
    'has_poly', 'has_line',
    'followup_needed', 'followup_date', 'removed', 'firewood', 'photos_n', 'notes',
    'created_at', 'updated_at'];
  const rows = records.map(r => [
    r.id, r.kind || 'invasive',
    r.fungi_type || (r.kind === 'lichen' ? 'Lichen' : ''),
    r.plant, r.datetime, r.method,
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
