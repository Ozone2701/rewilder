/* =====================================================================
   Rewilder — app.js (v59)
   Data is stored on this device (IndexedDB). No accounts; backups are
   handed to the device share/save sheet for device or cloud folders.
   v51: Common name is a real dropdown (works like the species one) with
   an "Other…" free-text option; two-way common<->Latin fill; Pl@ntNet,
   GBIF fill and Save-with-common-name-only all preserved.
   ===================================================================== */
'use strict';

const APP_VERSION = 'v59'; // shown in Settings — set by this file

/* ---------- Settings you can edit ---------- */
const MAP_DEFAULT = { lat: 53.47, lon: -8.42, zoom: 12 };
const MAP_MAX_ZOOM = 22;
const MAP_NATIVE_ZOOM = 19;
const DEFAULT_PLANT = 'Rhododendron ponticum';
const DEFAULT_VIEW_M = 400;
const DEFAULT_MINI_M = 200;

const PLANT_OTHER = '__other__';
const COMMON_OTHER = '__commonOther__';
const PLANT_SUGGESTIONS = [
  'Giant knotweed', 'Bohemian knotweed', 'Giant hogweed',
  'Himalayan balsam', 'Himalayan knotweed', 'Giant rhubarb (Gunnera)',
  'Montbretia', 'American skunk cabbage', "Parrot's feather",
  'New Zealand pigmyweed', 'Curly waterweed', "Nuttall's waterweed", 'Fanwort',
  'Winter heliotrope', "Old man's beard", 'Butterfly-bush', 'Sea buckthorn',
  'Sycamore', 'Cotoneaster (other)'
];

/* ---------- Common name <-> Latin name ---------- */
const INVASIVE_COMMONS = [
  'Rhododendron', 'Cherry laurel', 'Himalayan cotoneaster',
  'Lesser knotweed', 'Japanese knotweed'
];
const NATIVE_COMMONS = [
  'Alder', 'Alder buckthorn', 'Ash', 'Aspen', 'Bird cherry', 'Blackthorn',
  'Crab apple', 'Downy birch', 'Elder', 'Goat willow', 'Grey willow',
  'Hawthorn', 'Hazel', 'Holly', 'Juniper', 'Pedunculate oak',
  'Purging buckthorn', 'Rowan', "Scot's pine", 'Sessile oak',
  'Silver birch', 'Spindle', 'Strawberry tree', 'Wych elm', 'Whitebeam',
  'Wild cherry', 'Yew', 'Guelder rose'
];
const COMMON_TO_LATIN = {
  'Rhododendron': 'Rhododendron ponticum',
  'Cherry laurel': 'Prunus laurocerasus',
  'Himalayan cotoneaster': 'Cotoneaster simonsii',
  'Lesser knotweed': 'Persicaria campanulata',
  'Japanese knotweed': 'Reynoutria japonica',
  'Alder': 'Alnus glutinosa',
  'Alder buckthorn': 'Frangula alnus',
  'Ash': 'Fraxinus excelsior',
  'Aspen': 'Populus tremula',
  'Bird cherry': 'Prunus padus',
  'Blackthorn': 'Prunus spinosa',
  'Crab apple': 'Malus sylvestris',
  'Downy birch': 'Betula pubescens',
  'Elder': 'Sambucus nigra',
  'Goat willow': 'Salix caprea',
  'Grey willow': 'Salix cinerea',
  'Hawthorn': 'Crataegus monogyna',
  'Hazel': 'Corylus avellana',
  'Holly': 'Ilex aquifolium',
  'Juniper': 'Juniperus communis',
  'Pedunculate oak': 'Quercus robur',
  'Purging buckthorn': 'Rhamnus cathartica',
  'Rowan': 'Sorbus aucuparia',
  "Scot's pine": 'Pinus sylvestris',
  'Sessile oak': 'Quercus petraea',
  'Silver birch': 'Betula pendula',
  'Spindle': 'Euonymus europaeus',
  'Strawberry tree': 'Arbutus unedo',
  'Wych elm': 'Ulmus glabra',
  'Whitebeam': 'Sorbus aria',
  'Wild cherry': 'Prunus avium',
  'Yew': 'Taxus baccata',
  'Guelder rose': 'Viburnum opulus'
};
const LATIN_TO_COMMON = {};
for (const [c, l] of Object.entries(COMMON_TO_LATIN)) LATIN_TO_COMMON[l] = c;
const normKey = (s) => String(s || '').trim().toLowerCase();
const COMMON_TO_LATIN_BY_KEY = {};
for (const [c, l] of Object.entries(COMMON_TO_LATIN)) COMMON_TO_LATIN_BY_KEY[normKey(c)] = l;
const INVASIVE_LATINS = INVASIVE_COMMONS.map(c => COMMON_TO_LATIN[c]).filter(Boolean);
const NATIVE_LATINS = NATIVE_COMMONS.map(c => COMMON_TO_LATIN[c]).filter(Boolean);

const METHODS = [
  'Stem injection (Saw)', 'Stem injection (drill)',
  'Stem injection (hatchet)', 'Hand-pulled', 'Foliar spray'
];
const UNITS = ['m²', 'acre', 'ha', 'm of hedge'];
const M2_PER_ACRE = 4046.8564224;

const HEALTH_RENAME = {
  'All leaves are dark and glossy': 'All leaves look healthy'
};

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
  mushroom:   { label: 'Mushroom' },
  lichen:     { label: 'Lichen' }
};
const CAT_STYLE = {
  invasive:   { stroke: '#c62828', fill: '#f5b7b1' },
  native:     { stroke: '#5d8f60', fill: '#b7d6b2' },
  nonnative:  { stroke: '#c99a4b', fill: '#f4ddb0' },
  wildflower: { stroke: '#9a6bb5', fill: '#dcc6ea' },
  fungi:      { stroke: '#a0785a', fill: '#dcc8b4' },
  mushroom:   { stroke: '#d96c2c', fill: '#f8c9a0' },
  lichen:     { stroke: '#4e8f8b', fill: '#bfe0de' }
};
const FOLLOWUP_STROKE = '#d84315';
const KINDS = Object.keys(CAT_META);
const MAX_PHOTOS = 4;

/* ---------- Pl@ntNet ---------- */
const PLANTNET_PROJECT = 'all';
const PLANTNET_ORGANS = ['leaf', 'flower', 'fruit', 'bark', 'other'];
const ID_CATS = ['invasive', 'native', 'nonnative', 'wildflower'];

const ORGAN_EXAMPLES = {
  leaf:    'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/ef/Holly_leaf_closeup.jpg/250px-Holly_leaf_closeup.jpg',
  flower:  'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a7/White_Trillium_Trillium_grandiflorum_Flower_Closeup_3008px.jpg/250px-White_Trillium_Trillium_grandiflorum_Flower_Closeup_3008px.jpg',
  fruit:   'https://thumb.wikimedia.org/wikipedia/commons/thumb/f/fe/Laden_hedgerow._-_geograph.org.uk_-_73653.jpg/250px-Laden_hedgerow._-_geograph.org.uk_-_73653.jpg',
  bark:    'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/ee/Oak_tree_bark_texture.jpg/250px-Oak_tree_bark_texture.jpg',
  other:   'https://thumb.wikimedia.org/wikipedia/commons/thumb/9/92/Hedges_near_Lower_Bowcombe_-_geograph.org.uk_-_233386.jpg/250px-Hedges_near_Lower_Bowcombe_-_geograph.org.uk_-_233386.jpg'
};

const PIN_BLUE = '#1565c0';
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
  moon: '<svg viewBox="0 0 24 24" class="i"><path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z"/></svg>'
};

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

const URL_RE = /(https?:\/\/[^\s<>"']+)/g;
function linkify(s) {
  return esc(s).replace(URL_RE, (u) => `<a href="${u}" target="_blank" rel="noopener">${u}</a>`);
}

function toast(msg, ms = 2600) {
  const t = $('toast');
  if (!t) return;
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
function zoomForWidth(widthM, px, lat) {
  const mppBase = 156543.03392 * Math.cos(lat * Math.PI / 180);
  const z = Math.log2(((px || 300) * mppBase) / Math.max(10, widthM));
  return Math.min(MAP_MAX_ZOOM, Math.max(4, Math.round(z)));
}
function dataURLtoBlob(dataURL) {
  const [head, b64] = dataURL.split(',');
  const mime = (head.match(/data:(.*?);/) || [, 'image/jpeg'])[1];
  const bin = atob(b64);
  const buf = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
  return new Blob([buf], { type: mime });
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
let pickKind = null;
let pickOrigin = 'map';
let pendingKind = null;
let setCentreMode = false;
let mapInitialised = false;
let locBusy = false;
let markerVis = {
  invasive: true, native: true, nonnative: true, wildflower: true,
  fungi: true, mushroom: true, lichen: true
};
let headingOn = false, headingVal = null, followHeading = false;
let geoWatchId = null, puckMarker = null;
/* Pl@ntNet state */
let idPhoto = null;
let idResults = [];
let idPickIdx = -1;
let idOrgan = 'leaf';
let draftId = null;

/* ---------- Init ---------- */
async function init() {
  try { $('appVersion').textContent = 'Rewilder ' + APP_VERSION; } catch {}

  showTab('map');

  fillPlantSelect();
  for (const p of PLANT_SUGGESTIONS) $('plantList').append(new Option(p));
  $('fMethod').append(new Option('Select', ''));
  for (const m of METHODS) $('fMethod').append(new Option(m, m));
  for (const u of UNITS) $('fUnit').append(new Option(u, u));
  fillSpecies();
  fillCommonList();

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
  on('btnCancelEdit', 'click', () => { resetForm(); showTab('map'); });
  on('fPlantSel', 'change', () => {
    syncPlantOtherVisibility();
    const v = $('fPlantSel').value;
    const common = (v && v !== PLANT_OTHER) ? LATIN_TO_COMMON[v] : '';
    if (common && !commonName()) setCommonValue(common);
    updateSizeVisibility();
  });
  on('fPlantOther', 'input', () => {
    updateSizeVisibility();
    const latin = $('fPlantOther').value.trim();
    const common = LATIN_TO_COMMON[latin];
    if (common && !commonName()) setCommonValue(common);
  });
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
  on('fSpecies', 'change', () => {
    const latin = $('fSpecies').value;
    const common = latin ? LATIN_TO_COMMON[latin] : '';
    if (common && !commonName()) setCommonValue(common);
  });
  on('fCommon', 'change', onCommonPick);
  on('fCommonOther', 'input', onCommonOtherInput);
  on('fSpeciesType', 'input', onLatinTyped);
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
  on('btnGPS', 'click', gpsForForm);
  on('btnPickMap', 'click', pickOnMap);
  on('btnRepeatLast', 'click', repeatLast);
  on('btnWebFill', 'click', webFill);
  on('btnIdPhotoForm', 'click', identifyFromForm);
  on('measureToggle', 'click', toggleMeasure);
  document.querySelectorAll('#segSize button').forEach(b =>
    b.addEventListener('click', () => setSize(b.dataset.size)));
  document.querySelectorAll('#segCountType button').forEach(b =>
    b.addEventListener('click', () => setCountType(b.dataset.ctype)));
  document.querySelectorAll('#segDensity button').forEach(b =>
    b.addEventListener('click', () => setDensity(b.dataset.density)));

  /* records page filters */
  document.querySelectorAll('#chipsList [data-kind]').forEach(b =>
    b.addEventListener('click', () => setKindFilter(b.dataset.kind)));
  on('btnFollowupFilter', 'click', toggleFollowFilter);
  on('fSearch', 'input', e => { fSearch = e.target.value.toLowerCase(); renderList(); });
  on('recordList', 'click', onListClick);

  /* map wiring */
  on('btnBase', 'click', toggleBase);
  on('btnLocate', 'click', dropGPSOnMap);
  on('btnCompass', 'click', onCompassTap);
  on('btnPickPoint', 'click', () => choosePickMode('point'));
  on('btnPickArea', 'click', () => choosePickMode('area'));
  on('btnPickHedge', 'click', () => choosePickMode('line'));
  document.querySelectorAll('#chipsMap [data-kind]').forEach(b =>
    b.addEventListener('click', () => chooseCategory(b.dataset.kind)));
  on('btnUndoVertex', 'click', undoVertex);
  on('btnClearShape', 'click', clearShape);
  on('btnPickDone', 'click', confirmPick);
  on('btnPickCancel', 'click', cancelPick);
  on('btnEye', 'click', () => {
    const pop = $('markerPop');
    pop.hidden = !pop.hidden;
    syncMarkerPop();
  });
  on('markerPop', 'click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.vis) {
      markerVis[b.dataset.vis] = !markerVis[b.dataset.vis];
      localStorage.setItem('farm-markervis', JSON.stringify(markerVis));
      syncMarkerPop(); renderMapMarkers();
    }
  });
  on('popAll', 'click', () => {
    for (const k of KINDS) markerVis[k] = true;
    localStorage.setItem('farm-markervis', JSON.stringify(markerVis));
    syncMarkerPop(); renderMapMarkers();
    toast('All marker types shown.');
  });
  on('popFollow', 'click', toggleFollowFilter);

  /* Pl@ntNet wiring */
  on('btnId', 'click', toggleIdButtons);
  on('btnIdGallery', 'click', () => startIdentify('gallery'));
  on('btnIdCam', 'click', () => startIdentify('camera'));
  on('fIdPhoto', 'change', onIdPhotoChosen);
  on('fIdPhotoCam', 'change', onIdPhotoChosen);

  /* settings wiring */
  on('fTownland', 'change', onTownlandTyped);
  on('hdrChip', 'click', () => showTab('settings'));
  on('btnSetCentre', 'click', pickCentreOnMap);
  on('btnClearCentre', 'click', clearDefaultCentre);
  const keyIn = $('fPlantnetKey');
  if (keyIn) {
    keyIn.value = localStorage.getItem('farm-plantnet-key') || '';
    keyIn.addEventListener('change', () => {
      localStorage.setItem('farm-plantnet-key', keyIn.value.trim());
      toast(keyIn.value.trim() ? 'Pl@ntNet key saved on this device.' : 'Pl@ntNet key cleared.');
    });
  }
  on('btnTestKey', 'click', testPlantnetKey);
  const vwIn = $('fViewWidth'), mwIn = $('fMiniWidth');
  if (vwIn) {
    vwIn.value = localStorage.getItem('farm-vieww') || DEFAULT_VIEW_M;
    vwIn.addEventListener('change', () => {
      localStorage.setItem('farm-vieww', Math.max(20, +vwIn.value || DEFAULT_VIEW_M));
      if (map && defaultCentre()) applyDefaultView();
    });
  }
  if (mwIn) {
    mwIn.value = localStorage.getItem('farm-miniw') || DEFAULT_MINI_M;
    mwIn.addEventListener('change', () => {
      localStorage.setItem('farm-miniw', Math.max(20, +mwIn.value || DEFAULT_MINI_M));
    });
  }
  const pgMap = { pgInv: 'inv', pgTree: 'tree', pgFungi: 'fungi',
                  pgLichen: 'lichen', pgList: 'list' };
  for (const [id] of Object.entries(pgMap)) on(id, 'change', saveHiddenPages);

  /* export wiring */
  on('btnCloud', 'click', saveToCloud);
  on('btnGeoJSON', 'click', exportGeoJSON);
  on('btnCSV', 'click', exportCSV);
  on('importFile', 'change', importBackup);

  /* tabs + modal */
  document.querySelectorAll('.tabbar button').forEach(b =>
    b.addEventListener('click', () => showTab(b.dataset.tab)));
  on('viewModal', 'click', e => { if (e.target === $('viewModal')) closeModal(); });

  loadMarkerVis();
  loadHiddenPagesIntoBoxes();

  if ('serviceWorker' in navigator &&
      (location.protocol === 'https:' || ['localhost', '127.0.0.1'].includes(location.hostname))) {
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {});
  }

  try { await refresh(); } catch (err) { console.warn('refresh failed:', err); }
  resetForm();
  updateChip();
  syncChips();
  syncChooser();
  syncMarkerPop();
  applyHiddenPages();
  updateCentreStatus();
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

/* ---------- Default map view ---------- */
function defaultCentre() {
  try {
    const c = JSON.parse(localStorage.getItem('farm-centre') || 'null');
    if (c && isFinite(c.lat) && isFinite(c.lon)) return c;
  } catch {}
  return null;
}
function viewWidths() {
  const vw = Math.max(20, +($('fViewWidth') && $('fViewWidth').value) || DEFAULT_VIEW_M);
  const mw = Math.max(20, +($('fMiniWidth') && $('fMiniWidth').value) || DEFAULT_MINI_M);
  return { vw, mw };
}
function applyDefaultView() {
  if (!map) return;
  const c = defaultCentre();
  const { vw } = viewWidths();
  if (c) map.setView([c.lat, c.lon], zoomForWidth(vw, map.getSize().x, c.lat));
  else map.setView([MAP_DEFAULT.lat, MAP_DEFAULT.lon], MAP_DEFAULT.zoom);
}
function updateCentreStatus() {
  const el = $('centreStatus');
  if (!el) return;
  const c = defaultCentre();
  const { vw, mw } = viewWidths();
  el.textContent = c
    ? `Centred on ${c.lat.toFixed(5)}, ${c.lon.toFixed(5)} · main ${vw} m · mini ${mw} m`
    : `Not set — app default used · main ${vw} m · mini ${mw} m`;
}
function pickCentreOnMap() {
  showTab('map');
  setCentreMode = true;
  pendingKind = null;
  syncChooser();
  $('chipsMap').hidden = true;
  pickKind = null;
  setPickMode('point');
  $('pickPanel').hidden = false;
  syncPickButtons();
  toast('Tap the map to drop the centre pin, then tap ✓.');
}
function clearDefaultCentre() {
  localStorage.removeItem('farm-centre');
  updateCentreStatus();
  applyDefaultView();
  toast('Centre cleared — app default will be used.');
}

/* ---------- Hidden pages ---------- */
function loadHiddenPagesIntoBoxes() {
  const s = localStorage.getItem('farm-hidden-pages') || '';
  const set = new Set(s.split(',').filter(Boolean));
  if ($('pgInv')) $('pgInv').checked = !set.has('inv');
  if ($('pgTree')) $('pgTree').checked = !set.has('tree');
  if ($('pgFungi')) $('pgFungi').checked = !set.has('fungi');
  if ($('pgLichen')) $('pgLichen').checked = !set.has('lichen');
  if ($('pgList')) $('pgList').checked = !set.has('list');
}
function saveHiddenPages() {
  const arr = [];
  if ($('pgInv') && !$('pgInv').checked) arr.push('inv');
  if ($('pgTree') && !$('pgTree').checked) arr.push('tree');
  if ($('pgFungi') && !$('pgFungi').checked) arr.push('fungi');
  if ($('pgLichen') && !$('pgLichen').checked) arr.push('lichen');
  if ($('pgList') && !$('pgList').checked) arr.push('list');
  localStorage.setItem('farm-hidden-pages', arr.join(','));
  applyHiddenPages();
}
function hiddenPages() {
  const s = localStorage.getItem('farm-hidden-pages') || '';
  const set = new Set(s.split(',').filter(Boolean));
  return { inv: set.has('inv'), tree: set.has('tree'),
           fungi: set.has('fungi'), lichen: set.has('lichen'), list: set.has('list') };
}
function applyHiddenPages() {
  const h = hiddenPages();
  const tabHide = { inv: h.inv, tree: h.tree, fungi: h.fungi,
                    lichen: h.lichen, list: h.list };
  document.querySelectorAll('.tabbar button').forEach(b => {
    if (b.dataset.tab in tabHide) b.hidden = tabHide[b.dataset.tab];
  });
  const kindHide = { invasive: h.inv, native: h.tree, nonnative: h.tree,
                     wildflower: h.tree, fungi: h.fungi, mushroom: h.fungi,
                     lichen: h.lichen };
  document.querySelectorAll('#chipsMap [data-kind]').forEach(b => {
    b.hidden = !!kindHide[b.dataset.kind];
  });
  document.querySelectorAll('#markerPop [data-vis]').forEach(b => {
    b.hidden = !!kindHide[b.dataset.vis];
  });
  if (pendingKind && kindHide[pendingKind]) {
    pendingKind = null; syncChooser();
  }
  if ((curTab === 'inv' && tabHide.inv) ||
      (curTab === 'tree' && tabHide.tree) ||
      (curTab === 'fungi' && tabHide.fungi) ||
      (curTab === 'lichen' && tabHide.lichen) ||
      (curTab === 'list' && tabHide.list)) {
    showTab('map');
  }
}

async function refresh() {
  records = await dbAll();
  /* migration: old mushroom records get their own kind */
  for (const r of records) {
    let changed = false;
    const fixed = HEALTH_RENAME[r.health];
    if (fixed) { r.health = fixed; changed = true; }
    if (r.kind === 'fungi' && r.fungi_type === 'Mushroom') {
      r.kind = 'mushroom'; changed = true;
    }
    if (changed) await dbPut(r);
  }
  renderList();
  renderMapMarkers();
  updateExportStats();
}

const TITLES = {
  map: 'Field map', inv: 'Invasives', tree: 'Trees & plants',
  fungi: 'Fungi', lichen: 'Lichen', list: 'Records', settings: 'Settings'
};
const VIEW_OF = {
  map: 'view-map', inv: 'view-log', tree: 'view-log',
  fungi: 'view-log', lichen: 'view-log', list: 'view-list', settings: 'view-settings'
};
let curTab = 'map';
function showTab(name) {
  try {
    curTab = name;
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    $(VIEW_OF[name] || 'view-map').classList.add('active');
    document.querySelectorAll('.tabbar button').forEach(b =>
      b.classList.toggle('active', b.dataset.tab === name));
    $('hdrTitle').textContent = TITLES[name] || 'Rewilder';
    const onLog = (name === 'inv' || name === 'tree' || name === 'fungi' || name === 'lichen');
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
      if (!mapInitialised) {
        mapInitialised = true;
        applyDefaultView();
      }
      setTimeout(() => map.invalidateSize(), 60);
    } catch (err) { console.error('map init:', err); }
  }
  if (name === 'inv' || name === 'tree' || name === 'fungi' || name === 'lichen') {
    setTimeout(() => {
      try { ensureLocPreview(); updateLocPreview(); }
      catch (err) { console.error('preview map:', err); }
    }, 80);
  }
}

/* ---------- Filters ---------- */
function setKindFilter(k) {
  fKind = k;
  syncChips(); renderList();
}
function toggleFollowFilter() {
  fFollowupOnly = !fFollowupOnly;
  syncChips(); syncMarkerPop(); renderList(); renderMapMarkers();
}
function syncChips() {
  document.querySelectorAll('#chipsList [data-kind]').forEach(b =>
    b.classList.toggle('active', b.dataset.kind === fKind));
  $('btnFollowupFilter').classList.toggle('on', fFollowupOnly);
}
function syncMarkerPop() {
  document.querySelectorAll('#markerPop [data-vis]').forEach(b =>
    b.classList.toggle('on', !!markerVis[b.dataset.vis]));
  $('popFollow').classList.toggle('on', fFollowupOnly);
}
function loadMarkerVis() {
  try {
    const m = JSON.parse(localStorage.getItem('farm-markervis') || 'null');
    if (m) for (const k of KINDS) markerVis[k] = !!m[k];
  } catch {}
}

/* ---------- Category chooser ---------- */
function chooseCategory(kind) {
  pendingKind = (pendingKind === kind) ? null : kind;
  syncChooser();
  if (pendingKind) toast(`${(CAT_META[pendingKind] || { label: kind }).label} selected — now tap GPS or the map.`);
  else toast('Category cleared.');
}
function syncChooser() {
  document.querySelectorAll('#chipsMap [data-kind]').forEach(b => {
    const on = (b.dataset.kind === pendingKind);
    b.classList.toggle('active', on);
    if (on) {
      const st = CAT_STYLE[b.dataset.kind] || CAT_STYLE.invasive;
      b.style.background = st.fill;
      b.style.borderColor = st.stroke;
      b.style.color = '#1c2416';
    } else {
      b.style.background = '';
      b.style.borderColor = '';
      b.style.color = '';
    }
  });
}

/* ---------- Log pages & species panels ---------- */
function currentKind() {
  if (logPage === 'inv') return 'invasive';
  if (logPage === 'tree') return treeKind;
  if (logPage === 'lichen') return 'lichen';
  return fungiSel === 'mushroom' ? 'mushroom' : 'fungi';
}
function pageForKind(kind) {
  if (kind === 'native' || kind === 'nonnative' || kind === 'wildflower') return 'tree';
  if (kind === 'fungi' || kind === 'mushroom') return 'fungi';
  if (kind === 'lichen') return 'lichen';
  return 'inv';
}
function routeKind(kind) {
  logPage = pageForKind(kind);
  if (logPage === 'tree') { treeKind = kind; syncTreeSeg(); }
  if (logPage === 'fungi') {
    fungiSel = kind === 'mushroom' ? 'mushroom' : 'fungi';
    syncFungiSeg();
  }
  updateKindFields();
}
function fillPlantSelect() {
  const sel = $('fPlantSel');
  sel.innerHTML = '';
  sel.append(new Option('Select', ''));
  for (const c of INVASIVE_COMMONS) {
    const latin = COMMON_TO_LATIN[c];
    if (latin) sel.append(new Option(latin, latin));
  }
  sel.append(new Option('Other', PLANT_OTHER));
}
function fillSpecies() {
  const sel = $('fSpecies');
  sel.innerHTML = '';
  sel.append(new Option('Select', ''));
  for (const c of NATIVE_COMMONS) {
    const latin = COMMON_TO_LATIN[c];
    if (latin) sel.append(new Option(latin, latin));
  }
}
function commonListFor(kind) {
  return kind === 'invasive' ? INVASIVE_COMMONS
    : kind === 'native' ? NATIVE_COMMONS
    : kind === 'nonnative' ? NONNATIVE_TREES
    : kind === 'wildflower' ? WILDFLOWERS
    : kind === 'lichen' ? LICHEN_SUGGESTIONS : FUNGI_SUGGESTIONS;
}
function fillCommonList() {
  const sel = $('fCommon');
  if (!sel) return;
  const prev = sel.value;
  sel.innerHTML = '';
  sel.append(new Option('Select', ''));
  for (const s of commonListFor(currentKind())) sel.append(new Option(s, s));
  sel.append(new Option('Other…', COMMON_OTHER));
  if (prev && [...sel.options].some(o => o.value === prev)) sel.value = prev;
  syncCommonOtherVisibility();
}
function syncPlantOtherVisibility() {
  $('plantOtherWrap').hidden = ($('fPlantSel').value !== PLANT_OTHER);
}
function syncCommonOtherVisibility() {
  if ($('commonOtherWrap')) $('commonOtherWrap').hidden = ($('fCommon').value !== COMMON_OTHER);
}
function commonName() {
  const sel = $('fCommon');
  if (!sel) return '';
  return sel.value === COMMON_OTHER ? $('fCommonOther').value.trim() : sel.value;
}
function setCommonValue(name) {
  const sel = $('fCommon');
  if (!sel) return;
  if (!name) { sel.value = ''; syncCommonOtherVisibility(); return; }
  if ([...sel.options].some(o => o.value === name)) {
    sel.value = name;
    syncCommonOtherVisibility();
  } else {
    sel.value = COMMON_OTHER;
    $('fCommonOther').value = name;
    syncCommonOtherVisibility();
  }
}
function currentPlant() {
  return $('fPlantSel').value === PLANT_OTHER
    ? $('fPlantOther').value.trim()
    : $('fPlantSel').value;
}
function toLatin(name) {
  if (!name) return name;
  if (LATIN_TO_COMMON[name]) return name;
  return COMMON_TO_LATIN_BY_KEY[normKey(name)] || name;
}
function setPlant(name) {
  const latin = toLatin(name);
  if (latin && LATIN_TO_COMMON[latin]) {
    $('fPlantSel').value = latin;
    $('fPlantOther').value = '';
    $('plantOtherWrap').hidden = true;
    if (!commonName()) setCommonValue(LATIN_TO_COMMON[latin]);
  } else {
    $('fPlantSel').value = PLANT_OTHER;
    $('fPlantOther').value = name || '';
    $('plantOtherWrap').hidden = false;
  }
  updateSizeVisibility();
}
function setSpeciesValue(name) {
  const sel = $('fSpecies');
  const latin = toLatin(name);
  let opt = [...sel.options].find(o => o.value === latin);
  if (!opt) { opt = new Option(latin, latin); sel.append(opt); }
  sel.value = latin;
  const common = LATIN_TO_COMMON[latin];
  if (common && !commonName()) setCommonValue(common);
}
/* two-way fill: pick in Common dropdown -> species fills */
function onCommonPick() {
  syncCommonOtherVisibility();
  const v = $('fCommon').value;
  if (!v || v === COMMON_OTHER) return;
  const kind = currentKind();
  const latin = COMMON_TO_LATIN_BY_KEY[normKey(v)];
  if (kind === 'invasive') {
    if (latin) {
      const sel = $('fPlantSel');
      if ([...sel.options].some(o => o.value === latin)) {
        sel.value = latin;
        $('fPlantOther').value = '';
        $('plantOtherWrap').hidden = true;
      } else {
        sel.value = PLANT_OTHER;
        $('fPlantOther').value = latin;
        $('plantOtherWrap').hidden = false;
      }
      updateSizeVisibility();
      runInvasiveChecks(latin);
    }
  } else if (kind === 'native') {
    if (latin) {
      const sel = $('fSpecies');
      if ([...sel.options].some(o => o.value === latin)) sel.value = latin;
    }
  } else {
    /* no Latin table for this page — the common name doubles as the species entry */
    if (!$('fSpeciesType').value.trim()) $('fSpeciesType').value = v;
  }
}
function onCommonOtherInput() {
  const t = $('fCommonOther').value.trim();
  if (!t) return;
  /* typed a known common name? snap to the list entry */
  const latin = COMMON_TO_LATIN_BY_KEY[normKey(t)];
  if (latin && [...$('fCommon').options].some(o => o.value === t)) {
    $('fCommon').value = t;
    $('fCommonOther').value = '';
    syncCommonOtherVisibility();
    onCommonPick();
  }
}
function onLatinTyped() {
  const latin = $('fSpeciesType').value.trim();
  const common = LATIN_TO_COMMON[latin];
  if (common && !commonName()) setCommonValue(common);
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
  const isFung = (kind === 'fungi' || kind === 'mushroom' || kind === 'lichen');
  $('panelInv').hidden = (logPage !== 'inv');
  $('panelTree').hidden = (logPage !== 'tree');
  $('panelFungi').hidden = (logPage !== 'fungi');
  $('panelLichen').hidden = (logPage !== 'lichen');
  const isInv = kind === 'invasive';
  const isNat = kind === 'native';
  $('speciesWrap').hidden = !isNat;
  $('typeWrap').hidden = (isInv || isNat);
  if (isNat) fillSpecies();
  if (!isInv && !isNat) {
    const list = commonListFor(kind);
    const dl = $('speciesTypeList');
    dl.innerHTML = '';
    for (const s of list) dl.append(new Option(s, s));
    $('typeLabel').textContent = 'Latin name';
  }
  if (isInv) syncPlantOtherVisibility();
  fillCommonList();
  updateMethodVisibility();
  updateFloweringVisibility();
  updateHealthVisibility();
  updateSizeVisibility();
  updatePhotoHint();
  if ($('detailsHead')) $('detailsHead').hidden = isFung;
  if ($('checkgrid')) $('checkgrid').hidden = isFung;
  if (isFung) {
    $('fFollowup').checked = false;
    $('followDateWrap').hidden = true;
    $('fFollowDate').value = '';
  }
}
function updateMethodVisibility() { $('methodWrap').hidden = (currentKind() !== 'invasive'); }
function updateFloweringVisibility() {
  const k = currentKind();
  $('floweringWrap').hidden = (k === 'fungi' || k === 'mushroom' || k === 'lichen');
}
function updateHealthVisibility() {
  const k = currentKind();
  $('healthWrap').hidden = (k === 'fungi' || k === 'mushroom' || k === 'lichen');
  if (k === 'fungi' || k === 'mushroom' || k === 'lichen') { $('fHealth').value = ''; updateHealthOther(); }
}
function updateHealthOther() {
  const isOther = ($('fHealth').value === 'Other');
  $('healthOtherWrap').hidden = !isOther;
  if (!isOther) $('fHealthOther').value = '';
}
function updatePhotoHint() {
  const k = currentKind();
  $('photoHint').hidden = !(k === 'fungi' || k === 'mushroom');
}
function sizeVisibleNow() {
  const k = currentKind();
  if (k === 'native' || k === 'nonnative') return true;
  if (k === 'invasive') {
    const p = currentPlant();
    return p.startsWith('Rhododendron') || p.startsWith('Cherry laurel') ||
           p.startsWith('Prunus laurocerasus');
  }
  return false;
}
function updateSizeVisibility() { $('sizeWrap').hidden = !sizeVisibleNow(); }
function updateFollowDateVisibility() {
  const k = currentKind();
  const isFung = (k === 'fungi' || k === 'mushroom' || k === 'lichen');
  $('followDateWrap').hidden = isFung || !$('fFollowup').checked;
  if (isFung || !$('fFollowup').checked) $('fFollowDate').value = '';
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
  });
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
    const ll = L.latLng(draftLoc.lat, draftLoc.lon);
    L.marker(ll, { icon: pinIcon(CAT_STYLE[currentKind()].stroke), interactive: false }).addTo(locLayer);
    const { mw } = viewWidths();
    bounds = ll.toBounds(mw);
  }
  if (bounds) {
    locMap.fitBounds(bounds, { animate: false, padding: [10, 10] });
  } else {
    const c = defaultCentre() || { lat: MAP_DEFAULT.lat, lon: MAP_DEFAULT.lon };
    const { mw } = viewWidths();
    locMap.setView([c.lat, c.lon], zoomForWidth(mw, locMap.getSize().x || 180, c.lat), { animate: false });
  }
  setTimeout(() => locMap.invalidateSize(), 30);
}

/* ---------- GPS ---------- */
function gpsForForm() {
  if (!('geolocation' in navigator)) { toast('Location not supported in this browser.'); return; }
  if (!window.isSecureContext) {
    toast('GPS needs a secure (HTTPS) page — use Edit pin instead for now.');
    return;
  }
  $('btnGPS').disabled = true;
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      $('btnGPS').disabled = false;
      const acc = Math.round(pos.coords.accuracy);
      draftPoly = null; draftLine = null; drawn = null;
      if (mapFilledAmount) $('fAmount').value = '';
      mapFilledAmount = false;
      setDraftLoc(pos.coords.latitude, pos.coords.longitude, acc, 'gps');
      toast('Location captured.');
    },
    (err) => {
      $('btnGPS').disabled = false;
      toast('Could not get GPS: ' + err.message);
    },
    { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
  );
}
function dropGPSOnMap() {
  if (!window.isSecureContext) { toast('GPS needs HTTPS.'); return; }
  if (!('geolocation' in navigator)) { toast('Location not supported.'); return; }
  if (locBusy) return;
  locBusy = true;
  toast('Locating…');
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      locBusy = false;
      const ll = L.latLng(pos.coords.latitude, pos.coords.longitude);
      const acc = Math.round(pos.coords.accuracy);
      if (setCentreMode) {
        placePointMarker(ll, null, { acc, src: 'gps' });
        toast(`Centre pin dropped (±${acc} m) — tap ✓ to save.`);
        return;
      }
      if (pickMode === 'point') {
        placePointMarker(ll, pickKind, { acc, src: 'gps' });
        toast(`Marker moved to fresh fix (±${acc} m).`);
        return;
      }
      if (pickMode) { toast('Switch to the point button or finish the drawing first.'); return; }
      if (!pendingKind) { toast('First tap a category button at the top (e.g. Invasive).'); return; }
      startPick(pendingKind, 'point', null);
      placePointMarker(ll, pendingKind, { acc, src: 'gps' });
      toast(`Pin dropped (±${acc} m) — tap ✓ to use, or Area/Hedge to draw.`);
    },
    (err) => {
      locBusy = false;
      toast('Could not get GPS: ' + err.message);
    },
    { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
  );
}

/* ---------- Photos ---------- */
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

/* v58: two-tier invasive check — curated high-impact list + GRIIS register */
const GRIIS_DATASET = '278c9199-be97-4fd0-9c6c-6c46c4e2369e';
/* High-impact invasive species in Ireland — edit this list freely.
   Checked offline and instantly. */
const HIGH_IMPACT_LATIN = [
  /* Knotweeds & bindweeds */
  'Reynoutria japonica', 'Fallopia japonica', 'Polygonum cuspidatum',
  'Reynoutria sachalinensis', 'Fallopia sachalinensis',
  'Reynoutria bohemica', 'Fallopia bohemica',
  'Persicaria campanulata', 'Persicaria wallichii',
  'Fallopia baldschuanica',
  /* Woody invaders */
  'Rhododendron ponticum', 'Prunus laurocerasus',
  'Acer pseudoplatanus', 'Ailanthus altissima',
  'Buddleja davidii', 'Clematis vitalba', 'Hippophae rhamnoides',
  'Rosa rugosa', 'Parthenocissus quinquefolia', 'Parthenocissus inserta',
  /* Cotoneasters */
  'Cotoneaster simonsii', 'Cotoneaster horizontalis',
  'Cotoneaster integrifolius', 'Cotoneaster bullatus',
  'Cotoneaster lacteus', 'Cotoneaster watereri',
  /* Wetland / riparian */
  'Impatiens glandulifera', 'Heracleum mantegazzianum',
  'Gunnera tinctoria', 'Gunnera manicata', 'Lysichiton americanus',
  'Petasites fragrans',
  /* Aquatics */
  'Crassula helmsii', 'Hydrocotyle ranunculoides',
  'Myriophyllum aquaticum', 'Lagarosiphon major',
  'Elodea canadensis', 'Elodea nuttallii',
  'Lemna minuta', 'Azolla filiculoides',
  'Cabomba caroliniana',
  'Ludwigia grandiflora', 'Ludwigia peploides',
  /* Garden escapes */
  'Crocosmia crocosmiiflora'
];
const HIGH_IMPACT_KEYS =
  HIGH_IMPACT_LATIN.map(s => s.toLowerCase().replace(/[^a-z]+/g, ''));
async function checkGriis(latin) {
  if (!latin) return false;
  try {
    const d = await fetch('https://api.gbif.org/v1/species/search?q=' +
      encodeURIComponent(latin) + '&datasetKey=' + GRIIS_DATASET + '&limit=1')
      .then(r => r.json());
    return (d.count || 0) > 0;
  } catch { return false; }
}
function showInvasiveBanner(level) {  /* 'high' | 'reg' | null */
  const el = $('griisBanner');
  if (!el) return;
  el.classList.remove('high', 'reg');
  if (level === 'high') {
    el.textContent = '⚠ High-impact invasive species';
    el.classList.add('high');
    el.hidden = false;
  } else if (level === 'reg') {
    el.textContent = 'On the Irish introduced & invasive register (GRIIS)';
    el.classList.add('reg');
    el.hidden = false;
  } else {
    el.hidden = true;
  }
}
function highImpactFor(latin) {
  if (!latin) return false;
  const key = String(latin).toLowerCase().replace(/[^a-z]+/g, '');
  if (HIGH_IMPACT_KEYS.includes(key)) return true;
  const fromCommon = COMMON_TO_LATIN_BY_KEY[normKey(latin)];
  if (!fromCommon) return false;
  return HIGH_IMPACT_KEYS.includes(
    fromCommon.toLowerCase().replace(/[^a-z]+/g, ''));
}
async function runInvasiveChecks(latin) {
  const high = highImpactFor(latin);
  if (high) showInvasiveBanner('high');   /* red shows instantly, works offline */
  const onReg = await checkGriis(latin);
  if (draftId) { draftId.griis = onReg; draftId.highImpact = high; }
  if (high) {
    if (onReg) toast('⚠ High-impact invasive — also on the GRIIS register.', 4000);
  } else if (onReg) {
    showInvasiveBanner('reg');
    toast('On the Irish introduced & invasive register (GRIIS).', 4000);
  } else {
    showInvasiveBanner(null);
  }
}

/* ---------- GBIF web-fill ---------- */
const GBIF_BACKBONE = 'd7dddbf4-2cf0-4f39-9b2a-bb099caae36c';
async function webFill() {
  const kind = currentKind();
  let species = '';
  if (kind === 'invasive') species = currentPlant();
  else if (kind === 'native') species = $('fSpecies').value.trim();
  else species = $('fSpeciesType').value.trim();
  const commonIn = commonName();
  const queries = [];
  if (species) queries.push(species);
  if (commonIn && normKey(commonIn) !== normKey(species)) queries.push(commonIn);
  if (!queries.length) { toast('Type a common or species name first, then tap Fill.'); return; }
  const btn = $('btnWebFill');
  const oldLabel = btn.textContent;
  btn.disabled = true;
  btn.textContent = 'Searching GBIF…';
  let m = null;
  try {
    for (const q of queries) {
      /* 1: exact scientific-name match */
      const t = await fetch('https://api.gbif.org/v1/species/match?name=' +
        encodeURIComponent(q)).then(r => r.json());
      if (t && t.usageKey && t.matchType !== 'NONE') {
        m = { usageKey: t.usageKey,
              canonicalName: t.canonicalName || t.scientificName,
              family: t.family || '',
              vernacular: '' };
        break;
      }
      /* 2: backbone search, exact common-name match first */
      const s = await fetch('https://api.gbif.org/v1/species/search?q=' +
        encodeURIComponent(q) + '&datasetKey=' + GBIF_BACKBONE + '&limit=500')
        .then(r => r.json());
      const nq = normKey(q);
      const vn = (x) => (x.vernacularNames || []).map(v => normKey(v.vernacularName));
      const plants = (s.results || []).filter(x => x.kingdom === 'Plantae');
      const hit =
        plants.find(x => x.rank === 'SPECIES' && vn(x).includes(nq)) ||
        plants.find(x => x.rank !== 'GENUS' && vn(x).includes(nq)) ||
        plants.find(x => x.rank === 'SPECIES' && normKey(x.canonicalName) === nq) ||
        plants.find(x => x.rank !== 'GENUS' &&
          vn(x).some(v => v.split(/[\s-]+/).includes(nq))) ||
        plants.find(x => x.rank === 'SPECIES' &&
          normKey(x.canonicalName || '').includes(nq)) ||
        (s.results || []).find(x => vn(x).includes(nq));
      if (hit) {
        /* backbone hits carry their own vernacular names — no extra fetch */
        const matches = (hit.vernacularNames || [])
          .filter(v => normKey(v.vernacularName) === nq);
        const rawVn = matches.find(v =>
          (v.language || '').toLowerCase().startsWith('en')) || matches[0];
        m = { usageKey: hit.usageKey,
              canonicalName: hit.canonicalName || hit.scientificName,
              family: hit.family || '',
              vernacular: rawVn ? rawVn.vernacularName : '' };
        break;
      }
    }
    if (!m) { toast(`No GBIF match found for “${queries[0]}”.`); return; }

     /* v52: write the link FIRST — nothing below can block it */
    if (m.usageKey) {
      const link = 'https://www.gbif.org/species/' + m.usageKey;
      const notes = $('fNotes').value;
      if (!notes.includes(link)) {
        $('fNotes').value = notes ? notes.replace(/\s*$/, '') + '\n' + link : link;
      }
    }

    /* only fetch the common name if the search didn't already give it */
    let common = m.vernacular || '';
    if (!common) {
      try {
        const v = await fetch('https://api.gbif.org/v1/species/' + m.usageKey +
          '/vernacularNames').then(r => r.json());
        const en = (v.results || []).filter(x =>
          (x.language || '').toLowerCase() === 'en' && x.preferred !== false);
        common = en.length ? en[0].vernacularName : '';
      } catch {}
    }

    /* field filling is defensive — can never stop the link or the toast */
    try {
      draftId = {
        latin: m.canonicalName || queries[0],
        latin_author: '',
        common: common || commonIn || (draftId && draftId.common) || '',
        family: m.family || (draftId && draftId.family) || '',
        organ: (draftId && draftId.organ) || '',
        score: (draftId && draftId.score != null) ? draftId.score : null,
        source: (draftId && draftId.source) || 'gbif',
        gbif: m.usageKey
      };
      const latin = m.canonicalName || queries[0];
      if (kind === 'invasive') setPlant(latin);
      else if (kind === 'native') setSpeciesValue(latin);
      else $('fSpeciesType').value = latin;
      if (!commonName() && common) setCommonValue(common);
    } catch (err) {
      console.warn('Rewilder webFill field error:', err);
    }
    runInvasiveChecks(m.canonicalName || queries[0]);
    toast(`Filled from GBIF: ${m.canonicalName}${common ? ` (${common})` : ''}`);
  } catch {
    toast('Could not reach GBIF — check your connection.');
  } finally {
    btn.disabled = false;
    btn.textContent = oldLabel;
  }
}
function identifyFromForm() {
  if (!plantnetKey()) {
    toast('Add your Pl@ntNet API key in Settings first.');
    showTab('settings');
    return;
  }
  $('fIdPhoto').click();
}

/* ---------- Pl@ntNet identification ---------- */
function plantnetKey() {
  return (localStorage.getItem('farm-plantnet-key') || '').trim();
}
function toggleIdButtons() {
  const g = $('btnIdGallery'), c = $('btnIdCam');
  const show = g.hidden;
  g.hidden = !show;
  c.hidden = !show;
}
function startIdentify(source) {
  if (!plantnetKey()) {
    toast('Add your Pl@ntNet API key in Settings first.');
    showTab('settings');
    return;
  }
  toggleIdButtons();
  if (source === 'camera') $('fIdPhotoCam').click();
  else $('fIdPhoto').click();
}
async function onIdPhotoChosen(e) {
  const file = e.target.files && e.target.files[0];
  e.target.value = '';
  if (!file) return;
  try {
    idPhoto = await resizeImage(file, 1280, 0.8);
  } catch {
    toast('Could not read that photo.');
    return;
  }
  openOrganModal();
}
function openOrganModal() {
  idOrgan = 'leaf';
  idResults = [];
  idPickIdx = -1;
  $('modalBody').innerHTML = `
    <div class="rec-kicker">Pl@ntNet identify</div>
    <h3>Which part is shown?</h3>
    <img class="detail-photo" src="${idPhoto}" alt="Photo to identify">
    <div class="organgrid">
      ${PLANTNET_ORGANS.map(o => `
        <button type="button" data-organ="${o}"${o === 'leaf' ? ' class="active"' : ''}>
          <img src="${ORGAN_EXAMPLES[o]}" alt="" loading="lazy"
               onerror="this.style.display='none'">
          <span>${o[0].toUpperCase()}${o.slice(1)}</span>
        </button>`).join('')}
    </div>
    <div class="modal-actions">
      <button type="button" id="btnIdRun" class="primary">Identify</button>
      <button type="button" onclick="closeModal()">Cancel</button>
    </div>
    <p class="hint" id="idMsg"></p>`;
  $('viewModal').hidden = false;
  document.querySelectorAll('.organgrid button').forEach(b =>
    b.addEventListener('click', () => {
      idOrgan = b.dataset.organ;
      document.querySelectorAll('.organgrid button').forEach(x =>
        x.classList.toggle('active', x === b));
    }));
  $('btnIdRun').addEventListener('click', runIdentify);
}
async function runIdentify() {
  const key = plantnetKey();
  if (!key) { closeModal(); showTab('settings'); return; }
  const btn = $('btnIdRun'), msg = $('idMsg');
  btn.disabled = true;
  msg.textContent = 'Identifying… (photo is sent to Pl@ntNet)';
  const url = `https://my-api.plantnet.org/v2/identify/${PLANTNET_PROJECT}` +
              `?lang=en&include-related-images=true&api-key=${encodeURIComponent(key)}`;
  const form = new FormData();
  form.append('organs', idOrgan);
  form.append('images', dataURLtoBlob(idPhoto), 'photo.jpg');
  let res;
  try {
    res = await fetch(url, { method: 'POST', body: form });
  } catch {
    btn.disabled = false;
    msg.textContent = 'Could not reach Pl@ntNet (offline, or “expose my API key” / ' +
      'authorized domain ozone2701.github.io not set in your Pl@ntNet account).';
    return;
  }
  if (!res.ok) {
    btn.disabled = false;
    msg.textContent = res.status === 401 || res.status === 403
      ? 'Pl@ntNet rejected the key or the domain — check the API key page settings.'
      : `Pl@ntNet error ${res.status}. ${await safeErrText(res)}`;
    return;
  }
  let data;
  try { data = await res.json(); }
  catch { btn.disabled = false; msg.textContent = 'Unexpected reply from Pl@ntNet.'; return; }
  idResults = (data.results || []).slice(0, 5);
  btn.disabled = false;
  if (!idResults.length) { msg.textContent = 'No matching species found — try a clearer photo.'; return; }
  idPickIdx = 0;
  renderIdResults(data.remainingIdentificationRequests);
}
async function safeErrText(res) {
  try {
    const j = await res.json();
    return j.message || '';
  } catch { return ''; }
}
function idThumbUrls(r) {
  const out = [];
  for (const img of (r.images || [])) {
    const u = img && img.url;
    const src = u && (u.thumb || u.s || u.m || u.o);
    if (src) out.push({ src, author: img.author || '', license: img.license || '' });
    if (out.length >= 4) break;
  }
  return out;
}
const normName = (s) => String(s || '').toLowerCase().replace(/['’]/g, '')
  .replace(/[^a-z0-9]+/g, ' ').trim();
function listMatch(name, lists) {
  const nN = normName(name);
  if (!nN) return false;
  const toks = nN.split(' ');
  for (const list of lists) {
    for (const entry of list) {
      const eN = normName(entry);
      if (!eN) continue;
      if (eN === nN) return true;
      const eToks = eN.split(' ');
      if (eToks.length === 1 && eToks[0].length >= 3 && toks.includes(eToks[0])) return true;
      if (toks.length === 1 && toks[0].length >= 3 && eToks.includes(toks[0])) return true;
    }
  }
  return false;
}
function detectCategory(r) {
  const sp = r.species || {};
  const names = [sp.scientificNameWithoutAuthor || '', ...(sp.commonNames || [])];
  if (names.some(n => listMatch(n, [INVASIVE_COMMONS, INVASIVE_LATINS]))) return 'invasive';
  if (names.some(n => listMatch(n, [NATIVE_COMMONS, NATIVE_LATINS]))) return 'native';
  if (names.some(n => listMatch(n, [NONNATIVE_TREES]))) return 'nonnative';
  if (names.some(n => listMatch(n, [WILDFLOWERS]))) return 'wildflower';
  return null;
}
function idLinks(r) {
  const links = [];
  if (r.gbif && r.gbif.id) links.push('https://www.gbif.org/species/' + r.gbif.id);
  if (r.powo && r.powo.id) links.push('https://powo.science.kew.org/taxon/' + r.powo.id);
  return links.join(' ');
}
function renderIdResults(quotaLeft) {
  $('modalBody').innerHTML = `
    <div class="rec-kicker">Pl@ntNet · ${esc(idOrgan)} · top results</div>
    <img class="detail-photo" src="${idPhoto}" alt="Your photo">
    <div id="idList">
      ${idResults.map((r, i) => {
        const sp = r.species || {};
        const latin = sp.scientificNameWithoutAuthor || '?';
        const sciAuthor = sp.scientificNameAuthorship || '';
        const common = (sp.commonNames && sp.commonNames[0]) || '';
        const family = (sp.family && sp.family.scientificNameWithoutAuthor) || '';
        const pct = Math.round((r.score || 0) * 100);
        const thumbs = idThumbUrls(r);
        const credit = thumbs.length && thumbs[0].author
          ? `<div class="idcredit">Photos: ${esc(thumbs[0].author)} / Pl@ntNet, ` +
            `${esc(thumbs[0].license || 'CC BY-SA')}</div>` : '';
        return `<div class="idcard">
          <div class="idthumbs">${thumbs.map(t =>
            `<img src="${t.src}" alt="" loading="lazy" onerror="this.style.display='none'">`).join('')}</div>
          <div class="idrow">
            <span class="idnames"><b>${esc(latin)}</b>${sciAuthor ? ' ' + esc(sciAuthor) : ''}
              ${common ? `<br><small class="idcommon">${esc(common)}</small>` : ''}</span>
            <span class="idpct">${pct}%</span>
          </div>
          ${family ? `<div class="idfamily">${esc(family)}</div>` : ''}
          ${credit}
          <div class="idbtnrow">
            <button type="button" class="idok" data-ok="${i}">✓ Confirm</button>
            <button type="button" class="idno" data-no="${i}" aria-label="Cancel">${ICO.x}</button>
          </div>
        </div>`;
      }).join('')}
    </div>
    ${quotaLeft != null ? `<p class="hint">Identifications left today: ${esc(quotaLeft)}</p>` : ''}`;
  document.querySelectorAll('.idok').forEach(b =>
    b.addEventListener('click', () => confirmFromCard(+b.dataset.ok)));
  document.querySelectorAll('.idno').forEach(b =>
    b.addEventListener('click', () => cancelIdentification()));
  document.querySelectorAll('.idthumbs img').forEach(img =>
    img.addEventListener('click', (e) => {
      e.stopPropagation();
      const wasBig = img.classList.contains('zoom');
      document.querySelectorAll('.idthumbs img.zoom')
        .forEach(x => x.classList.remove('zoom'));
      if (!wasBig) img.classList.add('zoom');
    }));
}
function confirmFromCard(i) {
  const r = idResults[i];
  if (!r) return;
  idPickIdx = i;
  const kind = detectCategory(r);
  if (kind) {
    toast(`Matched “${CAT_META[kind].label}” — opened that page. Not right? Cancel and choose.`);
    confirmIdentification(kind);
  } else {
    openIdCategoryStep();
  }
}
function cancelIdentification() {
  idPhoto = null;
  idResults = [];
  idPickIdx = -1;
  closeModal();
  showTab('map');
}
function openIdCategoryStep() {
  const r = idResults[idPickIdx];
  if (!r) return;
  const sp = r.species || {};
  const common = (sp.commonNames && sp.commonNames[0]) || '';
  const latin = sp.scientificNameWithoutAuthor || '';
  $('modalBody').innerHTML = `
    <div class="rec-kicker">Log as…</div>
    <h3>${esc(latin)}${common ? ` (${esc(common)})` : ''}</h3>
    <p class="hint">Not on any of your saved lists — pick the record type:</p>
    <div id="idCats">
      ${ID_CATS.map(k => `<button type="button" class="idres" data-kind="${k}">
        <span class="idpct" style="background:${CAT_STYLE[k].fill};color:#1c2416"></span>
        <span class="idtxt"><b>${esc(CAT_META[k].label)}</b></span></button>`).join('')}
    </div>
    <div class="modal-actions">
      <button type="button" onclick="cancelIdentification()">Cancel</button>
    </div>`;
  document.querySelectorAll('#idCats .idres').forEach(b =>
    b.addEventListener('click', () => confirmIdentification(b.dataset.kind)));
}
function confirmIdentification(kind) {
  const r = idResults[idPickIdx];
  if (!r || !idPhoto) return;
  const sp = r.species || {};
  const latin = sp.scientificNameWithoutAuthor || '';
  const author = sp.scientificNameAuthorship || '';
  const common = (sp.commonNames && sp.commonNames[0]) || '';
  const family = (sp.family && sp.family.scientificNameWithoutAuthor) || '';
  closeModal();
  resetForm();
 /* draftId must be set AFTER resetForm — resetForm clears it */
  draftId = {
    latin, latin_author: author, common, family,
    organ: idOrgan, score: r.score ?? null, source: 'plantnet',
    gbif: (r.gbif && r.gbif.id) || ''
  };
  runInvasiveChecks(latin);
  routeKind(kind);
  if (kind === 'invasive') setPlant(latin);
  else if (kind === 'native') setSpeciesValue(latin);
  else $('fSpeciesType').value = latin;
  if (common) setCommonValue(common);   /* Pl@ntNet's common name wins if given */
  const links = idLinks(r);
  if (links) $('fNotes').value = links;
  photos = [idPhoto];
  idPhoto = null;
  idResults = [];
  renderThumbs();
  showTab(logPage);
  gpsForForm();
  toast('Species filled in — check it, add details, then Save.');
}
async function testPlantnetKey() {
  const key = plantnetKey();
  const out = $('keyTestResult');
  if (!out) return;
  if (!key) { out.textContent = 'Enter your API key first.'; return; }
  out.textContent = 'Testing…';
  const url = `https://my-api.plantnet.org/v2/identify/${PLANTNET_PROJECT}?lang=en&api-key=${encodeURIComponent(key)}`;
  const form = new FormData();
  form.append('organs', 'leaf');
  form.append('images', new Blob([new Uint8Array([
    0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10, 0x4A, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x01, 0x00, 0x48,
    0x00, 0x48, 0x00, 0x00, 0xFF, 0xD9
  ])], { type: 'image/jpeg' }), 'test.jpg');
  try {
    const res = await fetch(url, { method: 'POST', body: form });
    if (res.status === 401 || res.status === 403) {
      out.textContent = 'Reached Pl@ntNet, but the key/domain was rejected — ' +
        'check “expose my API key” and the authorized domain ozone2701.github.io.';
    } else {
      out.textContent = `Connection OK (Pl@ntNet answered with status ${res.status} — ` +
        'a real photo will identify normally).';
    }
  } catch {
    out.textContent = 'Blocked before reaching Pl@ntNet — tick “expose my API key” and ' +
      'add the domain ozone2701.github.io on the Pl@ntNet API key page, then retry.';
  }
}

/* ---------- Repeat last ---------- */
function routeToRecord(r) {
  routeKind(r.kind || 'invasive');
  if (r.kind === 'invasive') setPlant(r.plant);
  else if (r.kind === 'native') setSpeciesValue(r.plant);
  else $('fSpeciesType').value = r.plant;
}
function repeatLast() {
  const last = [...records].sort((a, b) =>
    (b.datetime || '').localeCompare(a.datetime || ''))[0];
  if (!last) { toast('No previous record yet.'); return; }
  resetForm();
  routeToRecord(last);
  draftId = last.latin ? {
    latin: last.latin, latin_author: last.latin_author || '',
    common: last.common || '', family: last.family || '',
    organ: last.id_organ || '', score: last.id_score ?? null,
    source: last.id_source || '', gbif: last.gbif_id || ''
  } : null;
  setCommonValue(last.common || '');
  $('fGrowth').value = last.growth || '';
  $('fLichenColour').value = last.lichen_colour || '';
  $('fMethod').value = last.method || '';
  const k = last.kind || 'invasive';
  if (k !== 'fungi' && k !== 'mushroom' && k !== 'lichen') {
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
  gpsForForm();
}

/* ---------- Save ---------- */
async function saveRecord() {
  const kind = currentKind();
  const datetime = $('fDatetime').value;
  let plant;
  if (kind === 'invasive') {
    const sel = $('fPlantSel').value;
    plant = (sel && sel !== PLANT_OTHER)
      ? (COMMON_TO_LATIN[sel] || sel)
      : $('fPlantOther').value.trim();
  } else if (kind === 'native') {
    const sel = $('fSpecies').value;
    plant = COMMON_TO_LATIN[sel] || sel;
  } else {
    plant = $('fSpeciesType').value.trim();
  }
  const commonForSave = commonName();
  if (!plant && commonForSave) plant = commonForSave;
  if (!plant) {
    toast('Please enter a common or species name.');
    return;
  }
  if (!datetime) { toast('Please set the date and time.'); return; }
  const hasPoly = draftPoly && draftPoly.length >= 3;
  const hasLine = draftLine && draftLine.length >= 2;
  if (draftLoc.lat == null && !hasPoly && !hasLine) {
    toast('A location is required — use GPS or Edit pin.');
    return;
  }
  const isFung = (kind === 'fungi' || kind === 'mushroom' || kind === 'lichen');
  if (isFung && photos.length === 0) {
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
  const idSrc = draftId || (existing ? {
    latin: existing.latin, latin_author: existing.latin_author,
    common: existing.common, family: existing.family,
    organ: existing.id_organ, score: existing.id_score, source: existing.id_source,
    gbif: existing.gbif_id
  } : null);
  const rec = {
    id: editingId || uid(),
    kind,
    fungi_type: kind === 'fungi' ? 'Fungi'
      : kind === 'mushroom' ? 'Mushroom'
      : kind === 'lichen' ? 'Lichen' : '',
    plant, datetime,
    method: kind === 'invasive' ? $('fMethod').value : '',
    flowering: !isFung ? $('fFlowering').checked : false,
    health: (!isFung && healthVal) ? healthVal : '',
    health_other: (!isFung && healthVal === 'Other') ? $('fHealthOther').value.trim() : '',
    size: sizeVisibleNow() ? draftSize : (existing ? (existing.size || '') : ''),
    amount: amountTxt ? Number(amountTxt) : null,
    unit: amountTxt ? $('fUnit').value : '',
    count: countTxt ? Number(countTxt) : null,
    count_type: countTxt ? draftCountType : '',
    density: draftDensity || '',
    growth: kind === 'lichen' ? $('fGrowth').value : '',
    lichen_colour: kind === 'lichen' ? $('fLichenColour').value : '',
    latin: (idSrc && idSrc.latin) || '',
    latin_author: (idSrc && idSrc.latin_author) || '',
    common: (commonForSave || (idSrc && idSrc.common) || ''),
    family: (idSrc && idSrc.family) || '',
    id_organ: (idSrc && idSrc.organ) || '',
    id_score: (idSrc && idSrc.score != null) ? idSrc.score : null,
    id_source: (idSrc && idSrc.source) || '',
    gbif_id: (idSrc && idSrc.gbif) || (existing ? existing.gbif_id : '') || '',
    griis_invasive: !!(idSrc && idSrc.griis),
    griis_high_impact: !!(idSrc && idSrc.highImpact),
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
    const stay = logPage;
    resetForm();
    pendingKind = null;
    await refresh();
    showTab(stay);
  } catch (err) {
    toast('Save failed: ' + err);
  }
}

function resetForm() {
  editingId = null;
  photos = [];
  draftId = null;
  $('recordForm').reset();
  syncKeepNotesBox();
  $('fDatetime').value = nowForInput();
  $('fGrowth').value = '';
  $('fLichenColour').value = '';
  logPage = 'inv'; treeKind = 'native'; fungiSel = 'fungi';
  syncTreeSeg(); syncFungiSeg();
  $('fPlantSel').value = '';
  $('fPlantOther').value = '';
  $('plantOtherWrap').hidden = true;
  $('fSpecies').value = '';
  $('fSpeciesType').value = '';
  $('fCommonOther').value = '';
  showInvasiveBanner(null);
  $('fFollowDate').value = '';
  updateFollowDateVisibility();
  renderThumbs();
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
  setCommonValue('');
  showLocStatus();
}

/* ---------- List ---------- */
function filteredRecords() {
  return records
    .filter(r => {
      const k = r.kind || 'invasive';
      if (fKind === 'trees' && k !== 'native' && k !== 'nonnative') return false;
      if (fKind === 'fungi' && k !== 'fungi' && k !== 'mushroom') return false;
      if ((fKind === 'invasive' || fKind === 'wildflower' || fKind === 'lichen') && k !== fKind) return false;
      if (fFollowupOnly && !r.followup) return false;
      if (!fSearch) return true;
      return `${r.plant} ${r.latin || ''} ${r.common || ''} ${r.method} ${r.size || ''} ${r.notes}`.toLowerCase().includes(fSearch);
    })
    .sort((a, b) => (b.datetime || '').localeCompare(a.datetime || '') ||
                    (b.createdAt || '').localeCompare(a.createdAt || ''));
}
function kindLabel(r) {
  const k = r.kind || 'invasive';
  if (k === 'fungi') return 'Fungi';
  return (CAT_META[k] || CAT_META.invasive).label;
}
function kindBadge(r) {
  const k = r.kind || 'invasive';
  if (k === 'invasive') return '';
  return `<span class="badge ${k}">${esc(kindLabel(r))}</span>`;
}
function floweringBadge(r) {
  const k = r.kind || 'invasive';
  return (r.flowering && k !== 'fungi' && k !== 'mushroom' && k !== 'lichen')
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
function idBadge(r) {
  if (!r.id_score) return '';
  return `<span class="badge">Pl@ntNet ${Math.round(r.id_score * 100)}%</span>`;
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
      '<p class="empty">No records match. Choose a category on the map, then tap GPS or the map to add an entry.</p>';
    return;
  }
  $('recordList').innerHTML = items.map(r => {
    const k = r.kind || 'invasive';
    const methodTxt = r.method ? esc(r.method)
      : (k !== 'invasive' ? esc(kindLabel(r)) : '—');
    const title = (r.common ? esc(r.common) + ' — ' : '') + esc(r.plant);
    return `
    <div class="rec" data-id="${r.id}">
      <div class="rec-main" data-act="view">
        <div class="rec-kicker">Record · ${esc(kindLabel(r))} ${flagBadges(r)}</div>
        <div class="rec-title">${title} ${floweringBadge(r)}
          ${(r.photos && r.photos.length) || r.photo ? `<span class="badge">${ICO.cam}</span>` : ''}
        </div>
        <div class="rec-sub">${esc(fmtDT(r.datetime))} · ${methodTxt}
          ${r.size ? '· ' + esc(r.size) : ''}${countText(r)}
          ${r.amount != null && r.unit ? '· ' + esc(`${r.amount} ${r.unit}`) : ''}
          ${r.density ? '· ' + esc(r.density) + ' density' : ''} ${idBadge(r)} ${locBadge(r)}</div>
        ${r.notes ? `<div class="rec-notes">${linkify(r.notes)}</div>` : ''}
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
function idText(r) {
  if (!r.latin && !r.id_score) return '—';
  const pct = r.id_score != null ? ` · ${Math.round(r.id_score * 100)}%` : '';
  const organ = r.id_organ ? ` (${esc(r.id_organ)})` : '';
  return `${r.latin ? esc(r.latin) + (r.latin_author ? ' ' + esc(r.latin_author) : '') : ''}` +
         `${r.common ? ` — ${esc(r.common)}` : ''}${pct}${organ}` +
         `${r.family ? ` · ${esc(r.family)}` : ''}`;
}
function viewRecord(id) {
  const r = records.find(x => x.id === id);
  if (!r) return;
  const kind = r.kind || 'invasive';
  const isFung = (kind === 'fungi' || kind === 'mushroom' || kind === 'lichen');
  const photoList = r.photos || (r.photo ? [r.photo] : []);
  const locRow = r.poly
    ? `Drawn area${r.lat != null ? ` · centroid ${r.lat.toFixed(5)}, ${r.lon.toFixed(5)}` : ''}`
    : (r.line
      ? `Hedge line · ${fmtLen(pathLengthM(r.line.map(p => ({ lat: p[0], lng: p[1] }))))}`
      : (r.lat == null ? 'None saved'
        : `${r.lat}, ${r.lon}${r.locSrc === 'gps' ? ` (±${r.acc} m)` : ''}`));
  const title = (r.common ? esc(r.common) + ' — ' : '') + esc(r.plant);
  $('modalBody').innerHTML = `
    <div class="rec-kicker">Record · ${esc(kindLabel(r))}</div>
    <h3>${title} ${kindBadge(r)} ${floweringBadge(r)} ${flagBadges(r)}</h3>
    <table class="detail">
      <tr><th>Date &amp; time</th><td>${esc(fmtDT(r.datetime))}</td></tr>
      <tr><th>Identification</th><td>${idText(r)}</td></tr>
      ${kind === 'lichen' ? `<tr><th>Growth form</th><td>${esc(r.growth || '—')}</td></tr>
      <tr><th>Colour</th><td>${esc(r.lichen_colour || '—')}</td></tr>` : ''}
      ${(r.griis_high_impact || r.griis_invasive) ?
        `<tr><th style="color:var(--danger)">Invasive flags</th>` +
        `<td style="color:var(--danger);font-weight:700">` +
        `${r.griis_high_impact ? 'High-impact invasive' : ''}` +
        `${r.griis_high_impact && r.griis_invasive ? ' · ' : ''}` +
        `${r.griis_invasive ? 'GRIIS register' : ''}</td></tr>` : ''}
      <tr><th>GBIF</th><td>${r.gbif_id
        ? `${esc(r.gbif_id)} · ${linkify('https://www.gbif.org/species/' + r.gbif_id)}`
        : '—'}</td></tr>
      <tr><th>Treatment</th><td>${esc(r.method || '—')}</td></tr>
      ${!isFung ? `<tr><th>Flowering</th><td>${r.flowering ? 'Yes' : '—'}</td></tr>
      <tr><th>Health</th><td>${healthText(r)}</td></tr>` : ''}
      <tr><th>Size</th><td>${r.size ? esc(r.size) : '—'}</td></tr>
      <tr><th>Area / Length</th><td>${r.amount != null ? esc(`${r.amount} ${r.unit}`) : '—'}</td></tr>
      <tr><th>Plant count</th><td>${r.count != null ? esc(`${r.count_type === 'exact' ? 'Exactly ' : 'Approx. '}${r.count}`) : '—'}</td></tr>
      <tr><th>Density</th><td>${r.density ? esc(r.density) : '—'}</td></tr>
      <tr><th>Location</th><td>${locRow}</td></tr>
      <tr><th>Flags</th><td>${flagText(r)}</td></tr>
      <tr><th>Notes</th><td>${r.notes ? linkify(r.notes) : '—'}</td></tr>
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
  draftId = r.latin ? {
    latin: r.latin, latin_author: r.latin_author || '',
    common: r.common || '', family: r.family || '',
    organ: r.id_organ || '', score: r.id_score ?? null,
    source: r.id_source || '', gbif: r.gbif_id || '',
    griis: r.griis_invasive === true,
    highImpact: r.griis_high_impact === true
  } : null;
  let dtv = r.datetime || '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(dtv)) {
    const n = new Date();
    dtv = dtv + 'T' + pad(n.getHours()) + ':' + pad(n.getMinutes());
  }
  $('fDatetime').value = dtv.slice(0, 16);
  setCommonValue(r.common || '');
  showInvasiveBanner(r.griis_high_impact ? 'high' : (r.griis_invasive ? 'reg' : null));
  $('fGrowth').value = r.growth || '';
  $('fLichenColour').value = r.lichen_colour || '';
  $('fMethod').value = r.method || '';
  const kind = r.kind || 'invasive';
  if (kind !== 'fungi' && kind !== 'mushroom' && kind !== 'lichen') {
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
  if (!osmLayer) ensureMap();
  if (map.hasLayer(osmLayer)) {
    map.removeLayer(osmLayer);
    satLayer.addTo(map);
    toast('Satellite imagery (Esri). Tap again for OpenStreetMap.');
  } else {
    map.removeLayer(satLayer);
    osmLayer.addTo(map);
  }
}
function onMapClick(e) {
  if (setCentreMode) {
    placePointMarker(e.latlng, null, null);
    toast('Centre pin placed — tap ✓ to save it as the default, or ✕ to cancel.');
    return;
  }
  if (pickMode) {
    if (pickMode === 'point') placePointMarker(e.latlng, pickKind, null);
    else addVertex(e.latlng);
    return;
  }
  if (!pendingKind) { toast('First tap a category button at the top (e.g. Invasive).'); return; }
  startPick(pendingKind, 'point', null);
  placePointMarker(e.latlng, pendingKind, null);
  toast('Pin placed — tap ✓ to use, or the Area/Hedge buttons to draw.');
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
    const k = r.kind || 'invasive';
    if (!markerVis[k]) continue;
    if (fFollowupOnly && !r.followup) continue;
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

/* ---------- Pick session ---------- */
function pickOnMap() {
  setCentreMode = false;
  pendingKind = currentKind();
  syncChooser();
  showTab('map');
  pickOrigin = 'form';
  let mode = 'point';
  if (draftPoly && draftPoly.length >= 3) mode = 'area';
  else if (draftLine && draftLine.length >= 2) mode = 'line';
  startPick(pendingKind, mode, true);
}
function startPick(kind, mode, fromDraft) {
  pickKind = kind;
  pickMode = mode;
  if (pickOrigin !== 'form') pickOrigin = 'map';
  $('chipsMap').hidden = true;
  setPickMode(mode);
  if (fromDraft) {
    if (draftPoly && draftPoly.length >= 3) {
      for (const p of draftPoly) addVertex(L.latLng(p[0], p[1]));
      map.fitBounds(L.latLngBounds(draftPoly.map(p => [p[0], p[1]])).pad(0.3));
      showPickBar();
    } else if (draftLine && draftLine.length >= 2) {
      for (const p of draftLine) addVertex(L.latLng(p[0], p[1]));
      map.fitBounds(L.latLngBounds(draftLine.map(p => [p[0], p[1]])).pad(0.3));
      showPickBar();
    } else if (draftLoc.lat != null) {
      placePointMarker(L.latLng(draftLoc.lat, draftLoc.lon), kind,
        { acc: draftLoc.acc, src: draftLoc.src });
      map.setView([draftLoc.lat, draftLoc.lon], Math.max(map.getZoom(), 16));
    }
  }
  setTimeout(() => map.invalidateSize(), 60);
}
function choosePickMode(mode) {
  if (setCentreMode) { toast('Pick-centre mode: place one pin, then tap ✓.'); return; }
  if (pickMode === mode) return;
  if (pickMode) { setPickMode(mode); return; }
  if (!pendingKind) { toast('First tap a category button at the top (e.g. Invasive).'); return; }
  pickOrigin = 'map';
  startPick(pendingKind, mode, false);
  toast(pickMode === 'point'
    ? 'Tap the map or GPS to place the pin.'
    : `Tap the map for each ${mode === 'area' ? 'corner' : 'bend'}.`);
}
function setPickMode(m) {
  pickMode = m;
  const isPoint = (m === 'point');
  $('btnUndoVertex').hidden = isPoint;
  $('btnClearShape').hidden = isPoint;
  $('areaReadout').hidden = isPoint;
  clearTempPick();
  syncPickButtons();
}
function syncPickButtons() {
  const states = { point: 'btnPickPoint', area: 'btnPickArea', line: 'btnPickHedge' };
  for (const [m, id] of Object.entries(states)) {
    const el = $(id);
    if (el) el.classList.toggle('on', pickMode === m);
  }
}
function showPickBar() { $('pickPanel').hidden = false; }
function placePointMarker(latlng, kind, fix) {
  const acc = fix && fix.acc != null ? fix.acc : null;
  const src = fix && fix.src ? fix.src : 'map';
  const icon = pinIcon(kind ? (CAT_STYLE[kind] || CAT_STYLE.invasive).stroke : PIN_BLUE);
  if (!pickMarker) {
    pickMarker = L.marker(latlng, { draggable: true, icon }).addTo(map);
    pickMarker.on('dragend', () => {
      pickMarker._src = 'map'; pickMarker._acc = null;
      if (pickKind && !setCentreMode) pickMarker.setIcon(icon);
    });
  } else {
    pickMarker.setLatLng(latlng);
    pickMarker.setIcon(icon);
  }
  pickMarker._src = src;
  pickMarker._acc = acc;
  showPickBar();
}
function addVertex(latlng) {
  const m = L.marker(latlng, {
    draggable: true,
    icon: L.divIcon({ className: '', html: '<div class="vtx"></div>',
                      iconSize: [22, 22], iconAnchor: [11, 11] })
  }).addTo(map);
  m.on('drag dragend', updatePickPoly);
  vertexMarkers.push(m);
  updatePickPoly();
  showPickBar();
}
let vertexMarkers = [], pickPoly = null, pickMarker = null;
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
  setCentreMode = false;
  $('pickPanel').hidden = true;
  $('chipsMap').hidden = false;
  clearTempPick();
  syncPickButtons();
}
function confirmPick() {
  if (setCentreMode) {
    if (!pickMarker) { toast('Tap the map to place the centre pin first.'); return; }
    const p = pickMarker.getLatLng();
    localStorage.setItem('farm-centre', JSON.stringify({ lat: p.lat, lon: p.lng }));
    endPickSessionUI();
    applyDefaultView();
    updateCentreStatus();
    toast('Default centre saved — returning to Settings.');
    showTab('settings');
    return;
  }
  const kind = pickKind || currentKind();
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
    showLocStatus();
    toast(`Area set: ${fmtArea(m2)}`);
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
    showLocStatus();
    toast(`Hedge length set: ${fmtLen(len)}`);
  } else {
    if (!pickMarker) { toast('Tap the map or GPS first.'); return; }
    const p = pickMarker.getLatLng();
    draftPoly = null;
    draftLine = null;
    drawn = null;
    if (mapFilledAmount) $('fAmount').value = '';
    mapFilledAmount = false;
    setDraftLoc(p.lat, p.lng, pickMarker._acc ?? null, pickMarker._src || 'map');
  }
  endPickSessionUI();
  pendingKind = null;
  syncChooser();
  pickOrigin = 'map';
  routeKind(kind);
  showTab(logPage);
}
function cancelPick() {
  const wasForm = (pickOrigin === 'form');
  endPickSessionUI();
  if (wasForm) showTab(logPage);
}

/* ---------- Compass puck ---------- */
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
    h = e.webkitCompassHeading;
  } else if (e.alpha != null) {
    h = (360 - e.alpha) % 360;
  }
  if (h == null) return;
  headingVal = Math.round(h);
  coneDeg = shortestTurn(headingVal);
  rotateCone();
}
function setPuck(ll) {
  if (!map) return;
  if (!puckMarker) {
    puckMarker = L.marker(ll, { icon: puckIcon(), interactive: false, zIndexOffset: 500 })
      .addTo(map);
  } else puckMarker.setLatLng(ll);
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
      const res = await DeviceOrientationEvent.requestPermission();
      if (res !== 'granted') { toast('Compass permission denied.'); return; }
    }
  } catch { toast('Compass not available on this device.'); return; }
  headingOn = true; followHeading = true;
  $('btnCompass').classList.add('on');
  window.addEventListener('deviceorientation', onOrientation, true);
  geoWatchId = navigator.geolocation.watchPosition(
    (pos) => setPuck(L.latLng(pos.coords.latitude, pos.coords.longitude)),
    () => {},
    { enableHighAccuracy: true, maximumAge: 2000, timeout: 15000 }
  );
  toast('Blue dot on — the cone shows where the phone points.');
}
function stopHeadingTracking() {
  headingOn = false; followHeading = false;
  window.removeEventListener('deviceorientation', onOrientation, true);
  if (geoWatchId != null) { navigator.geolocation.clearWatch(geoWatchId); geoWatchId = null; }
  if (puckMarker && map) { map.removeLayer(puckMarker); puckMarker = null; }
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
    fungi_type: r.fungi_type || '',
    plant: r.plant, datetime: r.datetime, method: r.method,
    latin: r.latin || '', latin_author: r.latin_author || '',
    common_name: r.common || '', family: r.family || '',
    id_organ: r.id_organ || '',
    id_score: (r.id_score != null) ? Math.round(r.id_score * 100) / 100 : null,
    id_source: r.id_source || '',
    gbif_id: r.gbif_id || '',
    griis_invasive: !!r.griis_invasive,
    griis_high_impact: !!r.griis_high_impact,
    growth_form: r.growth || '',
    lichen_colour: r.lichen_colour || '',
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
  const head = ['id', 'kind', 'fungi_type', 'plant',
    'latin', 'latin_author', 'common_name', 'family', 'id_organ', 'id_score', 'id_source',
    'gbif_id', 'griis_invasive', 'griis_high_impact', 'growth_form', 'lichen_colour',
    'datetime', 'method', 'flowering',
    'health', 'health_other', 'size',
    'amount', 'unit', 'area_m2', 'length_m', 'count', 'count_type', 'density',
    'latitude', 'longitude', 'accuracy_m', 'location_source',
    'has_poly', 'has_line',
    'followup_needed', 'followup_date', 'removed', 'firewood', 'photos_n', 'notes',
    'created_at', 'updated_at'];
  const rows = records.map(r => [
    r.id, r.kind || 'invasive', r.fungi_type || '', r.plant,
    r.latin || '', r.latin_author || '', r.common || '', r.family || '',
    r.id_organ || '', (r.id_score != null) ? Math.round(r.id_score * 100) / 100 : '',
    r.id_source || '',
        r.gbif_id || '', r.griis_invasive ? 'yes' : 'no', r.griis_high_impact ? 'yes' : 'no',
    r.growth || '', r.lichen_colour || '',
    r.datetime, r.method,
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
