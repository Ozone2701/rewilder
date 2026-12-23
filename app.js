/* =====================================================================
   Rewilder — app.js (v89)
   Data is stored on this device (IndexedDB). No accounts; backups are
   handed to the device share/save sheet for device or cloud folders.
   v71: sharing — share selected records as a Rewilder file, CSV or
   map links; records received from someone else are marked "Shared";
   "Your name" in Settings; Shared filter chip; own-backup choice on
   restore. Also removes a stray brace and two unused functions.
   ===================================================================== */
'use strict';

const APP_VERSION = 'v89'; // shown in Settings — set by this file

/* ---------- Settings you can edit ---------- */
const MAP_DEFAULT = { lat: 53.47, lon: -8.42, zoom: 12 };
const MAP_MAX_ZOOM = 22;
const MAP_NATIVE_ZOOM = 19;
const DEFAULT_VIEW_M = 400;
const DEFAULT_MINI_M = 200;

const PLANT_SUGGESTIONS = [
  'Giant knotweed', 'Bohemian knotweed', 'Giant hogweed',
  'Himalayan balsam', 'Himalayan knotweed', 'Giant rhubarb (Gunnera)',
  'Montbretia', 'American skunk cabbage', "Parrot's feather",
  'New Zealand pigmyweed', 'Curly waterweed', "Nuttall's waterweed", 'Fanwort',
  'Winter heliotrope', "Old man's beard", 'Butterfly-bush', 'Sea buckthorn',
  'Sycamore', 'Cotoneaster (other)'
];

/* ---------- Common <-> Latin (master map, two-way fill) ---------- */
const INVASIVE_COMMONS = [
  'Rhododendron', 'Cherry laurel', 'Himalayan cotoneaster',
  'Lesser knotweed', 'Japanese knotweed'
];
const NATIVE_COMMONS = [
  'Alder', 'Ash', 'Aspen', 'Bird cherry', 'Blackthorn',
  'Crab apple', 'Downy birch', 'Elder', 'Eared willow', 'Goat willow',
  'Grey willow', 'White willow', 'Hawthorn', 'Hazel', 'Holly',
  'Juniper', 'Pedunculate oak', 'Rowan', "Scot's pine", 'Sessile oak',
  'Silver birch', 'Spindle', 'Strawberry tree', 'Wych elm', 'Whitebeam',
  'Wild cherry', 'Yew', 'Guelder rose'
];
const NONNATIVE_COMMONS = [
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

const COMMON_TO_LATIN = {
  /* invasives (plants) */
  'Rhododendron': 'Rhododendron ponticum',
  'Cherry laurel': 'Prunus laurocerasus',
  'Himalayan cotoneaster': 'Cotoneaster simonsii',
  'Lesser knotweed': 'Persicaria campanulata',
  'Japanese knotweed': 'Reynoutria japonica',
  /* native trees */
  'Alder': 'Alnus glutinosa',
  'Ash': 'Fraxinus excelsior',
  'Aspen': 'Populus tremula',
  'Bird cherry': 'Prunus padus',
  'Blackthorn': 'Prunus spinosa',
  'Crab apple': 'Malus sylvestris',
  'Downy birch': 'Betula pubescens',
  'Elder': 'Sambucus nigra',
  'Goat willow': 'Salix caprea',
  'Grey willow': 'Salix cinerea',
  'Eared willow': 'Salix aurita',
  'White willow': 'Salix alba',
  'Hawthorn': 'Crataegus monogyna',
  'Hazel': 'Corylus avellana',
  'Holly': 'Ilex aquifolium',
  'Juniper': 'Juniperus communis',
  'Pedunculate oak': 'Quercus robur',
  'Rowan': 'Sorbus aucuparia',
  "Scot's pine": 'Pinus sylvestris',
  'Sessile oak': 'Quercus petraea',
  'Silver birch': 'Betula pendula',
  'Spindle': 'Euonymus europaeus',
  'Strawberry tree': 'Arbutus unedo',
  'Wych elm': 'Ulmus glabra',
  'Whitebeam': 'Sorbus hibernica',
  'Wild cherry': 'Prunus avium',
  'Yew': 'Taxus baccata',
  'Guelder rose': 'Viburnum opulus',
  /* non-native trees */
  'Horse chestnut': 'Aesculus hippocastanum',
  'Turkey oak': 'Quercus cerris',
  'Lawson cypress': 'Chamaecyparis lawsoniana',
  'Leyland cypress': 'Cupressocyparis leylandii',
  'Sitka spruce': 'Picea sitchensis',
  'Lodgepole pine': 'Pinus contorta',
  'Douglas fir': 'Pseudotsuga menziesii',
  'Norway spruce': 'Picea abies',
  'Copper beech': 'Fagus sylvatica purpurea',
  'Common beech': 'Fagus sylvatica',
  'Holm oak': 'Quercus ilex',
  'Sweet chestnut': 'Castanea sativa',
  /* wildflowers (plants) */
  'Bluebell': 'Hyacinthoides non-scripta',
  'Primrose': 'Primula vulgaris',
  'Wood anemone': 'Anemone nemorosa',
  'Wild garlic': 'Allium ursinum',
  'Cowslip': 'Primula veris',
  'Ox-eye daisy': 'Leucanthemum vulgare',
  'Lesser celandine': 'Ficaria verna',
  'Marsh marigold': 'Caltha palustris',
  'Cuckooflower': 'Cardamine pratensis',
  'Meadowsweet': 'Filipendula ulmaria',
  'Foxglove': 'Digitalis purpurea',
  'Red campion': 'Silene dioica',
  'Herb Robert': 'Geranium robertianum',
  'Ragged robin': 'Silene flos-cuculi',
  'Bugle': 'Ajuga reptans',
  'Wild strawberry': 'Fragaria vesca',
  /* fungi */
  'Fly agaric': 'Amanita muscaria',
  'Chanterelle': 'Cantharellus cibarius',
  'Hedgehog mushroom': 'Hydnum repandum',
  'Wood blewit': 'Lepista nuda',
  'Amethyst deceiver': 'Laccaria amethystina',
  'Birch polypore': 'Fomitopsis betulina',
  'Turkey tail': 'Trametes versicolor',
  'Chicken of the woods': 'Laetiporus sulphureus',
  'Jelly ear': 'Auricularia auricula-judae',
  'Porcelain fungus': 'Oudemansiella mucida',
  'Penny bun': 'Boletus edulis',
  'Beefsteak fungus': 'Fistulina hepatica',
  'Death cap': 'Amanita phalloides',
  'Destroying angel': 'Amanita virosa',
  'Sulphur tuft': 'Hypholoma fasciculare',
  /* lichen */
  'Oakmoss': 'Evernia prunastri',
  'Map lichen': 'Rhizocarpon geographicum',
  'Reindeer lichen': 'Cladonia rangiferina',
  'Xanthoria (sunburst)': 'Xanthoria parietina',
  'Common orange lichen': 'Xanthoria parietina',
  'Beard lichen': 'Usnea barbata',
  'Rock posy': 'Lecanora muralis'
};
const LATIN_TO_COMMON = {};
for (const [c, l] of Object.entries(COMMON_TO_LATIN)) LATIN_TO_COMMON[l] = c;
const normKey = (s) => String(s || '').trim().toLowerCase();
const COMMON_TO_LATIN_BY_KEY = {};
for (const [c, l] of Object.entries(COMMON_TO_LATIN)) COMMON_TO_LATIN_BY_KEY[normKey(c)] = l;

/* ---------- Irish names — the 28 native trees ---------- */
const IRISH_NAMES = {
  'Alnus glutinosa': 'Fearnóg',
  'Fraxinus excelsior': 'Fuinseóg',
  'Populus tremula': 'Crann Creathach',
  'Prunus padus': 'Donnroisc',
  'Prunus spinosa': 'Draighean',
  'Malus sylvestris': 'Crann Fia-úll',
  'Betula pubescens': 'Beith Chlúmhach',
  'Sambucus nigra': 'Tromán',
  'Salix caprea': 'Saileach',
  'Salix cinerea': 'Saileach',
  'Salix aurita': 'Saileach',
  'Salix alba': 'Saileach',
  'Crataegus monogyna': 'Sceach Gheal',
  'Corylus avellana': 'Coll',
  'Ilex aquifolium': 'Cuileann',
  'Juniperus communis': 'Aiteal',
  'Quercus robur': 'Dair Ghallda',
  'Sorbus aucuparia': 'Caorthann',
  'Pinus sylvestris': 'An Giúis',
  'Quercus petraea': 'Dair Ghaelach',
  'Betula pendula': 'Beith Gheal',
  'Euonymus europaeus': 'Feoras',
  'Arbutus unedo': 'Caithne',
  'Ulmus glabra': 'Leamhán Sléibhe',
  'Sorbus hibernica': 'Fionncholl',
  'Prunus avium': 'Gean',
  'Taxus baccata': 'Iúr',
  'Viburnum opulus': 'Caorchon'
};
/* ---------- Categories ---------- */
const CAT_META = {
  trees:    { label: 'Tree' },
  plants:   { label: 'Plant' },
  fungi:    { label: 'Fungi' },
  lichen:   { label: 'Lichen' }
};
const CAT_STYLE = {
  trees:    { stroke: '#5d8f60', fill: '#b7d6b2' },
  plants:   { stroke: '#c99700', fill: '#f8e39a' },
  fungi:    { stroke: '#a0785a', fill: '#dcc8b4' },
  lichen:   { stroke: '#4e8f8b', fill: '#bfe0de' }
};
const KINDS = Object.keys(CAT_META);
const FOLLOWUP_STROKE = '#1565c0';
const MAX_PHOTOS = 4;
const COMMON_OTHER = '__commonOther__';
const LATIN_OTHER = '__latinOther__';
const OLD_KIND_MAP = {
  native: 'trees', nonnative: 'trees',
  invasive: 'plants', wildflower: 'plants'
};

/* auto-category lookup sets */
const TREE_KEYS = new Set();
for (const c of [...NATIVE_COMMONS, ...NONNATIVE_COMMONS]) {
  TREE_KEYS.add(normKey(c));
  if (COMMON_TO_LATIN[c]) TREE_KEYS.add(normKey(COMMON_TO_LATIN[c]));
}
const PLANT_KEYS = new Set();
for (const c of [...INVASIVE_COMMONS, ...WILDFLOWERS, ...PLANT_SUGGESTIONS]) {
  PLANT_KEYS.add(normKey(c));
  if (COMMON_TO_LATIN[c]) PLANT_KEYS.add(normKey(COMMON_TO_LATIN[c]));
}
function kindFromName(name) {
  const k = normKey(name);
  if (!k) return null;
  if (TREE_KEYS.has(k)) return 'trees';
  if (PLANT_KEYS.has(k)) return 'plants';
  return null;
}

/* ---------- Pl@ntNet ---------- */
const PLANTNET_PROJECT = 'all';
const PLANTNET_ORGANS = ['leaf', 'flower', 'fruit', 'bark', 'other'];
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
  sun: '<svg viewBox="0 0 24 24" class="i"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
  moon: '<svg viewBox="0 0 24 24" class="i"><path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z"/></svg>',
  cam: '<svg viewBox="0 0 24 24" class="i"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>'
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
async function shareOrDownload(filename, text, mime, title) {
  if (navigator.canShare && navigator.share) {
    try {
      const file = new File([text], filename, { type: mime });
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title });
        return true;
      }
    } catch (err) {
      if (err && err.name === 'AbortError') return true;
    }
  }
  download(filename, text, mime);
  return false;
}
async function shareText(text, title) {
  if (navigator.share) {
    try { await navigator.share({ text, title }); return true; }
    catch (err) { if (err && err.name === 'AbortError') return true; }
  }
  return false;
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
let addKind = 'trees';
let fSearch = '';
let mapKinds = new Set();
let listKinds = new Set();
let map = null, markerLayer = null, osmLayer = null, satLayer = null, cycLayer = null, histLayer = null;
/* v75: base layers cycle Map → Satellite → CyclOSM; default set in Settings */
const LAYER_CYCLE = ['map', 'sat', 'cyc'];
const LAYER_NAMES = { map: 'OSM', sat: 'Esri', cyc: 'CyclOSM' };
const LAYER_LABELS = { map: 'Map', sat: 'Satellite', cyc: 'CyclOSM' };
/* v85: historic overlay state */
let histOn = false;
let histOpacity = 60;
let histSliderOpen = false;
function savedHistOpacity() {
  const v = +localStorage.getItem('farm-histopacity');
  return (v >= 0 && v <= 100) ? v : 60;
}
/* v76: NLS 6-inch 1st-edition county tilesets (Web Mercator, z13–20, CC-BY).
   Laois=queens, Offaly=kings, Derry=londonderry (historic county names). */
/* Each county gets a bounding box so only counties under the visible
   screen request tiles — without this, iOS Safari runs out of memory
   (32 layers × every visible tile) and the page crashes to black.
   Boxes are padded generously; outside a county's real tiles the
   server returns nothing, which renders as transparent (errorTileUrl). */
const NLS_COUNTIES = [
  { c: 'antrim',      b: [[55.33, -6.70], [54.45, -5.60]] },
  { c: 'armagh',      b: [[54.53, -6.90], [54.00, -6.23]] },
  { c: 'carlow',      b: [[52.94, -7.14], [52.44, -6.46]] },
  { c: 'cavan',       b: [[54.32, -8.07], [53.76, -6.74]] },
  { c: 'clare',       b: [[53.18, -9.96], [52.54, -8.26]] },
  { c: 'cork',        b: [[52.41, -10.28], [51.40, -7.73]] },
  { c: 'londonderry', b: [[55.25, -7.55], [54.69, -6.49]] },
  { c: 'donegal',     b: [[55.43, -8.87], [54.43, -6.83]] },
  { c: 'down',        b: [[54.71, -6.45], [54.00, -5.34]] },
  { c: 'dublin',      b: [[53.67, -6.55], [53.17, -5.99]] },
  { c: 'fermanagh',   b: [[54.67, -8.35], [54.05, -7.00]] },
  { c: 'galway',      b: [[53.66, -10.66], [53.05, -8.19]] },
  { c: 'kerry',       b: [[52.61, -10.76], [51.69, -9.29]] },
  { c: 'kildare',     b: [[53.51, -7.15], [52.79, -6.59]] },
  { c: 'kilkenny',    b: [[52.86, -7.85], [52.19, -6.89]] },
  { c: 'queens',      b: [[53.21, -7.85], [52.59, -6.99]] },
  { c: 'leitrim',     b: [[54.41, -8.36], [53.79, -7.19]] },
  { c: 'limerick',    b: [[52.81, -9.51], [52.19, -8.09]] },
  { c: 'longford',    b: [[53.91, -8.20], [53.39, -7.29]] },
  { c: 'louth',       b: [[54.26, -6.75], [53.69, -5.99]] },
  { c: 'mayo',        b: [[54.46, -10.26], [53.59, -8.89]] },
  { c: 'meath',       b: [[53.96, -7.35], [53.39, -6.19]] },
  { c: 'monaghan',    b: [[54.51, -7.35], [53.79, -6.39]] },
  { c: 'kings',       b: [[53.56, -8.10], [52.84, -7.04]] },
  { c: 'roscommon',   b: [[54.01, -8.71], [53.39, -7.69]] },
  { c: 'sligo',       b: [[54.51, -9.31], [53.84, -8.14]] },
  { c: 'tipperary',   b: [[52.91, -8.65], [51.94, -7.39]] },
  { c: 'tyrone',      b: [[55.01, -7.80], [54.24, -6.59]] },
  { c: 'waterford',   b: [[52.46, -7.95], [51.79, -6.89]] },
  { c: 'westmeath',   b: [[53.76, -8.10], [53.19, -6.99]] },
  { c: 'wexford',     b: [[52.71, -7.00], [51.89, -5.89]] },
  { c: 'wicklow',     b: [[53.41, -6.70], [52.69, -5.89]] }
];
function savedBaseLayer() {
  const v = localStorage.getItem('farm-baselayer');
  return LAYER_CYCLE.includes(v) ? v : 'map';
}
let locMap = null, locLayer = null;
let pickMode = null;
let pickOrigin = 'map';
let setCentreMode = false;
let mapInitialised = false;
let locBusy = false;
let headingOn = false, headingVal = null, followHeading = false;
let geoWatchId = null, puckMarker = null;
let idPhoto = null, idResults = [], idPickIdx = -1, idOrgan = 'leaf';
let draftId = null;
let markerTapAt = 0;
let selectMode = false;
let selIds = new Set();
let pendingImport = null;
/* v80: hidden record categories (viewing preference only; Add page unaffected) */
const CAT_IDS = { trees: 'showTrees', plants: 'showPlants', fungi: 'showFungi', lichen: 'showLichen' };
let hiddenKinds = new Set();
function loadHiddenKinds() {
  try { hiddenKinds = new Set(JSON.parse(localStorage.getItem('farm-hidecats') || '[]')); }
  catch { hiddenKinds = new Set(); }
  for (const k of KINDS) if (!hiddenKinds.has(k)) { /* keep only valid kinds */ }
  hiddenKinds = new Set([...hiddenKinds].filter(k => KINDS.includes(k)));
}
function saveHiddenKinds() {
  localStorage.setItem('farm-hidecats', JSON.stringify([...hiddenKinds]));
}
function syncCatBoxes() {
  for (const [kind, id] of Object.entries(CAT_IDS)) {
    const el = $(id);
    if (el) el.checked = !hiddenKinds.has(kind);
  }
}
function isKindHidden(r) {
  return hiddenKinds.has(r.kind || 'plants');
}

/* ---------- Init ---------- */
async function init() {
  try { $('appVersion').textContent = 'Rewilder ' + APP_VERSION; } catch {}

  showTab('map');

  fillMethod();
  for (const u of UNITS) $('fUnit').append(new Option(u, u));
  refreshKindControls();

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
  on('btnRepeatLastFab', 'click', repeatLast);
  on('btnCancelEdit', 'click', () => { resetForm(); showTab('map'); });
  document.querySelectorAll('#segKind button').forEach(b =>
    b.addEventListener('click', () => {
      addKind = b.dataset.k;
      refreshKindControls();
    }));
  on('fCommon', 'change', onCommonPick);
  on('fLatin', 'change', onLatinPick);
  /* v74: ✕ returns from the in-place typing box to the dropdown list */
  on('btnCommonBack', 'click', () => {
    $('fCommonOther').value = ''; $('fCommon').value = '';
    syncCommonOtherVisibility();
  });
  on('btnLatinBack', 'click', () => {
    $('fLatinOther').value = ''; $('fLatin').value = '';
    syncLatinOtherVisibility();
  });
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
  on('btnWebFill', 'click', () => webFill(false));
  on('btnIdPhotoForm', 'click', identifyFromForm);
  on('btnAreaMap', 'click', addAreaUsingMap);
  on('measureToggle', 'click', toggleMeasure);
  document.querySelectorAll('#segSize button').forEach(b =>
    b.addEventListener('click', () => setSize(b.dataset.size)));
  document.querySelectorAll('#segCountType button').forEach(b =>
    b.addEventListener('click', () => setCountType(b.dataset.ctype)));
  document.querySelectorAll('#segDensity button').forEach(b =>
    b.addEventListener('click', () => setDensity(b.dataset.density)));

  /* records page filters + selection */
  document.querySelectorAll('#chipsList [data-kind]').forEach(b =>
    b.addEventListener('click', () => listFilterTap(b.dataset.kind)));
  on('btnFollowupFilter', 'click', () => listFilterTap('follow'));
  on('btnInvasiveFilter', 'click', () => listFilterTap('invasive'));
  on('btnSharedFilter', 'click', () => listFilterTap('shared'));
  on('fSearch', 'input', e => { fSearch = e.target.value.toLowerCase(); renderList(); });
  on('recordList', 'click', onListClick);
  on('recordList', 'change', e => {
    const box = e.target.closest('input[data-sel]');
    if (!box) return;
    if (box.checked) selIds.add(box.dataset.sel);
    else selIds.delete(box.dataset.sel);
    syncSelBar();
  });
  on('btnSelectToggle', 'click', toggleSelectMode);
  /* v80: category show/hide boxes */
  loadHiddenKinds();
  syncCatBoxes();
  for (const id of Object.values(CAT_IDS)) {
    on(id, 'change', () => {
      const kind = Object.keys(CAT_IDS).find(k => CAT_IDS[k] === id);
      if ($(id).checked) hiddenKinds.delete(kind);
      else {
        const visible = KINDS.filter(k => !hiddenKinds.has(k) || k !== kind);
        if (visible.length === 0) {
          $(id).checked = true;
          toast('At least one category must stay on.');
          return;
        }
        hiddenKinds.add(kind);
      }
      saveHiddenKinds();
      syncFilterChips();
      syncChips();
      renderList();
      renderMapMarkers();
    });
  }
  on('btnSelectAll', 'click', selectAllVisible);
  on('btnShareSel', 'click', openShareMenu);

  /* map wiring */
  on('btnBase', 'click', toggleBase);
  /* v85: historic overlay controls */
  on('btnHist', 'click', () => {
    if (histSliderOpen) closeHistSlider();
    else openHistSlider();
  });
  on('btnHistClose', 'click', closeHistSlider);
  on('btnHist', 'click', () => setTimeout(histCoverageCheck, 400)); /* v89 */
  on('histOpacity', 'input', e => {
    histOpacity = +e.target.value;
    localStorage.setItem('farm-histopacity', String(histOpacity)); /* v86 */
    $('histPct').textContent = histOpacity + '%';
    /* slider fully right (0) = overlay off; fully left (100) = fully opaque */
    histOn = histOpacity > 0;
    applyHistOverlay();
  });
  on('btnCompass', 'click', onCompassTap);
  on('btnPickPoint', 'click', () => choosePickMode('point'));
  on('btnPickArea', 'click', () => choosePickMode('area'));
  on('btnPickHedge', 'click', () => choosePickMode('line'));
  document.querySelectorAll('#chipsMap [data-f]').forEach(b =>
    b.addEventListener('click', () => mapFilterTap(b.dataset.f)));
  on('mapFollowChip', 'click', () => mapFilterTap('follow'));
  on('mapInvasiveChip', 'click', () => mapFilterTap('invasive'));
  on('mapSharedChip', 'click', () => mapFilterTap('shared'));
  on('btnUndoVertex', 'click', undoVertex);
  on('btnClearShape', 'click', clearShape);
  on('btnPickDone', 'click', confirmPick);
  on('btnPickCancel', 'click', cancelPick);
  /* hub cluster */
  on('hubCam', 'click', () => { identifyFromForm(); });
  on('hubList', 'click', () => showTab('list'));
  on('hubAdd', 'click', () => { showTab('add'); gpsForForm(); });
  on('hubCog', 'click', () => showTab('settings'));
  on('hubCentre', 'click', centreOnLocation);

  /* Pl@ntNet wiring */
  on('fIdPhoto', 'change', onIdPhotoChosen);

  /* back buttons */
  on('btnBackAdd', 'click', () => { resetForm(); showTab('map'); });
  on('btnBackList', 'click', () => showTab('map'));
  on('btnBackSettings', 'click', () => showTab('map'));

  /* settings wiring */
  on('fTownland', 'change', onTownlandTyped);
  const nameIn = $('fUserName');
  if (nameIn) {
    nameIn.value = localStorage.getItem('farm-username') || '';
    nameIn.addEventListener('change', () => {
      localStorage.setItem('farm-username', nameIn.value.trim());
      toast('Name saved on this device.');
    });
  }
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
    /* v75: default base layer */
  const baseIn = $('fBaseLayer');
  if (baseIn) {
    baseIn.value = savedBaseLayer();
    if (localStorage.getItem('farm-baselayer') === 'hist') {
      localStorage.setItem('farm-baselayer', 'map'); /* v85: one-time migration */
    }
    baseIn.addEventListener('change', () => {
      const v = LAYER_CYCLE.includes(baseIn.value) ? baseIn.value : 'map';
      localStorage.setItem('farm-baselayer', v);
      applyBaseLayer(v);
            selectedLayer = v; /* v81 */
      autoOsm = false;
      syncHistBadge();
      toast(`Default layer: ${LAYER_NAMES[v]}.`);
    });
  }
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

  /* export wiring */
  on('btnCloud', 'click', saveToCloud);
  on('btnGeoJSON', 'click', exportGeoJSON);
  on('btnCSV', 'click', exportCSV);
  on('importFile', 'change', importBackup);

  on('viewModal', 'click', e => { if (e.target === $('viewModal')) closeModal(); });

  if ('serviceWorker' in navigator &&
      (location.protocol === 'https:' || ['localhost', '127.0.0.1'].includes(location.hostname))) {
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {});
  }

  try { await refresh(); } catch (err) { console.warn('refresh failed:', err); }
  resetForm();
  updateChip();
  syncFilterChips();
  updateCentreStatus();
  syncSelBar();
  /* v85: historic overlay restored from saved state (handled in ensureMap) */
}

/* v89: warn when the historic overlay shows nothing at the current view.
   Tiles that 404 are replaced by an invisible placeholder, so we detect
   by counting successfully loaded historic images under the view. */
let histWarnKey = '';
let histWarnTimer = null;
function histCoverageCheck() {
  if (!map || !histOn || curTab !== 'map') return;
  if (map.getZoom() < 13) return; /* suspended below 13 by design */
  clearTimeout(histWarnTimer);
  /* give tiles a moment to arrive before judging */
  histWarnTimer = setTimeout(() => {
    const view = map.getBounds();
    let imgs = 0, loaded = 0;
    document.querySelectorAll('img.leaflet-tile').forEach(i => {
      if (!i.src.includes('mapseries')) return;
      imgs++;
      if (i.naturalWidth >= 8) loaded++;
    });
    /* only warn when the view should have tiles and none loaded */
    const anyCounty = histLayer.getLayers().some(l =>
      l.options.bounds && view.intersects(l.options.bounds));
    const key = map.getCenter().lat.toFixed(3) + ',' +
                map.getCenter().lng.toFixed(3) + ',' + map.getZoom();
    if (anyCounty && imgs > 0 && loaded === 0 && key !== histWarnKey) {
      histWarnKey = key;
      toast('No historic map coverage at this spot/zoom — zoom out and try again.', 3500);
    } else if (loaded > 0) {
      histWarnKey = ''; /* re-arm when coverage returns */
    }
  }, 1500);
}
}
/* v74: swipe in from the left edge (30px) goes back to the map.
   Not on the map page; disabled while drawing or in a modal. */
let swipeStart = null;
document.addEventListener('touchstart', (e) => {
  swipeStart = null;
  if (curTab === 'map' || pickMode || setCentreMode || !$('viewModal').hidden) return;
  const t = e.touches[0];
  if (t.clientX <= 30) swipeStart = { x: t.clientX, y: t.clientY, t: Date.now() };
}, { passive: true });
document.addEventListener('touchend', (e) => {
  if (!swipeStart) return;
  const s = swipeStart; swipeStart = null;
  const t = e.changedTouches[0];
  const dx = t.clientX - s.x, dy = Math.abs(t.clientY - s.y);
  if (s.x <= 30 && dx > 60 && dx > dy * 2 && (Date.now() - s.t) < 600) {
    if (curTab === 'add') { resetForm(); showTab('map'); }
    else showTab('map');
  }
}, { passive: true });
document.addEventListener('DOMContentLoaded', () => {
  init().catch(err => {
    console.error('Rewilder startup error:', err);
    try { toast('Startup problem: ' + err.message); } catch {}
  });
});

function syncThemeIcon() {
  const dark = document.documentElement.dataset.theme === 'dark';
  document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
  $('btnTheme').innerHTML = dark ? ICO.sun : ICO.moon;
}
function syncKeepNotesBox() {
  $('fKeepNotes').checked = (localStorage.getItem('farm-keep-notes') === '1');
}
function updateChip() {
  const t = localStorage.getItem('farm-townland');
  const chip = $('hdrChip');
  if (t) { chip.innerHTML = '<span>' + esc(t) + '</span>'; chip.hidden = false; }
  else chip.hidden = true;
}
function onTownlandTyped() {
  localStorage.setItem('farm-townland', $('fTownland').value.trim());
  updateChip();
}
function myName() {
  return (localStorage.getItem('farm-username') || '').trim();
}

/* ---------- Centre on location (hub) ---------- */
function centreOnLocation() {
  if (!window.isSecureContext) { toast('GPS needs HTTPS.'); return; }
  if (!('geolocation' in navigator)) { toast('Location not supported.'); return; }
  if (locBusy) return;
  locBusy = true;
  toast('Locating…');
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      locBusy = false;
      const ll = L.latLng(pos.coords.latitude, pos.coords.longitude);
      map.setView(ll, Math.max(map.getZoom(), 17));
      toast(`Centred on your location (±${Math.round(pos.coords.accuracy)} m).`);
    },
    (err) => {
      locBusy = false;
      toast('Could not get GPS: ' + err.message);
    },
    { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
  );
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
  setPickMode('point');
  toast('Tap the map to drop the centre pin, then tap ✓.');
}
function clearDefaultCentre() {
  localStorage.removeItem('farm-centre');
  updateCentreStatus();
  applyDefaultView();
  toast('Centre cleared — app default will be used.');
}

async function refresh() {
  records = await dbAll();
  for (const r of records) {
    let changed = false;
    const fixed = HEALTH_RENAME[r.health];
    if (fixed) { r.health = fixed; changed = true; }
    if (r.kind === 'mushroom') { r.kind = 'fungi'; changed = true; }
    if (OLD_KIND_MAP[r.kind]) { r.kind = OLD_KIND_MAP[r.kind]; changed = true; }
    if (r.griis_invasive != null && r.griis_introduced == null) {
      r.griis_introduced = r.griis_invasive === true; changed = true;
    }
    if (r.griis_high_impact != null && r.griis_high_impact_invasive == null) {
      r.griis_high_impact_invasive = r.griis_high_impact === true; changed = true;
    }
    if (r.griis_high_impact_invasive !== true && r.latin && highImpactFor(r.latin)) {
      r.griis_high_impact_invasive = true; changed = true;
    }
    /* v74: drop broken old GBIF links (undefined / NaN / null) from Notes */
    if (r.notes && /gbif\.org\/species\/(undefined|NaN|null)/i.test(r.notes)) {
      const cleaned = r.notes.split('\n')
        .filter(s => !/^https?:\/\/(www\.)?gbif\.org\/species\/(undefined|NaN|null)\s*$/i.test(s.trim()))
        .join('\n').trim();
      if (cleaned !== r.notes) { r.notes = cleaned; changed = true; }
    }
    if (changed) await dbPut(r);
  }
  const live = new Set(records.map(r => r.id));
  selIds = new Set([...selIds].filter(id => live.has(id)));
  renderList();
  renderMapMarkers();
  updateExportStats();
  syncSelBar();
}

const TITLES = {
  map: 'Field map', add: 'Add record', list: 'Records', settings: 'Settings'
};
const VIEW_OF = {
  map: 'view-map', add: 'view-add', list: 'view-list', settings: 'view-settings'
};
let curTab = 'map';
function showTab(name) {
  try {
    curTab = name;
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    $(VIEW_OF[name] || 'view-map').classList.add('active');
    $('hdrTitle').textContent = TITLES[name] || 'Rewilder';
    $('saveFab').hidden = (name !== 'add');
    if (name === 'add') refreshKindControls();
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
  if (name === 'add') {
    setTimeout(() => {
      try { ensureLocPreview(); updateLocPreview(); }
      catch (err) { console.error('preview map:', err); }
      scrollAddPage();
    }, 80);
  }
}
function scrollAddPage() {
  const view = $('view-add');
  if (!view) return;
  const hasShape = (draftPoly && draftPoly.length >= 3) ||
                   (draftLine && draftLine.length >= 2);
  if (hasShape) {
    expandMeasure();
    const box = $('measureBox');
    if (box) view.scrollTop = Math.max(0, box.offsetTop - 12);
  } else {
    view.scrollTop = 0;
  }
}

/* ---------- Filter chips (tick any combination) ---------- */
function mapFilterTap(f) {
  if (f === 'all') mapKinds.clear();
  else if (mapKinds.has(f)) mapKinds.delete(f);
  else mapKinds.add(f);
  syncFilterChips();
  renderMapMarkers();
}
function syncFilterChips() {
  document.querySelectorAll('#chipsMap [data-f]').forEach(b => {
    b.classList.toggle('active', b.dataset.f === 'all' ? mapKinds.size === 0 : mapKinds.has(b.dataset.f));
    if (b.dataset.f !== 'all') b.hidden = hiddenKinds.has(b.dataset.f); /* v80 */
  });
  $('mapFollowChip').classList.toggle('on', mapKinds.has('follow'));
  $('mapInvasiveChip').classList.toggle('on', mapKinds.has('invasive'));
  $('mapSharedChip').classList.toggle('on', mapKinds.has('shared'));
}
function listFilterTap(k) {
  if (k === 'all') listKinds.clear();
  else if (listKinds.has(k)) listKinds.delete(k);
  else listKinds.add(k);
  syncChips(); renderList();
}
function syncChips() {
  document.querySelectorAll('#chipsList [data-kind]').forEach(b => {
    b.classList.toggle('active', b.dataset.kind === 'all' ? listKinds.size === 0 : listKinds.has(b.dataset.kind));
    if (b.dataset.kind !== 'all') b.hidden = hiddenKinds.has(b.dataset.kind); /* v80 */
  });
  $('btnFollowupFilter').classList.toggle('on', listKinds.has('follow'));
  $('btnInvasiveFilter').classList.toggle('on', listKinds.has('invasive'));
  $('btnSharedFilter').classList.toggle('on', listKinds.has('shared'));
}
/* a record passes a set of ticks: any ticked category, or a ticked flag it has */
function passesTicks(r, ticks) {
  if (!ticks.size) return true;
  const k = r.kind || 'plants';
  return ticks.has(k) ||
    (ticks.has('follow') && !!r.followup) ||
    (ticks.has('invasive') && isHighImpact(r)) ||
    (ticks.has('shared') && isShared(r));
}

/* ---------- Add page: category controls ---------- */
function refreshKindControls() {
  const kind = addKind;
  document.querySelectorAll('#segKind button').forEach(x => {
    x.classList.toggle('active', x.dataset.k === kind);
    x.hidden = hiddenKinds.has(x.dataset.k); /* v80: hide from Add page too */
  });
    /* v80: if the active category is hidden, jump to the first visible one */
  if (hiddenKinds.has(kind)) {
    const first = KINDS.find(k => !hiddenKinds.has(k));
    if (first && first !== kind) {
      addKind = first;
      return refreshKindControls();
    }
  }
  const isFung = (kind === 'fungi' || kind === 'lichen');

  fillCommonSelect();
  fillLatinSelect();

  $('methodWrap').hidden = (kind !== 'plants');
  $('lichenWrap').hidden = kind !== 'lichen';
  $('floweringWrap').hidden = isFung;
  $('detailsHead').hidden = isFung;
  $('checkgrid').style.display = isFung ? 'none' : '';
  if (isFung) {
    $('fFollowup').checked = false;
    updateFollowDateVisibility();
  }
  updatePhotoHint();
  updateSizeVisibility();
}
const METHODS = [
  'Stem injection (Saw)', 'Stem injection (drill)',
  'Stem injection (hatchet)', 'Hand-pulled', 'Foliar spray'
];
const UNITS = ['m²', 'acre', 'ha', 'm of hedge'];

const HEALTH_RENAME = {
  'All leaves are dark and glossy': 'All leaves look healthy'
};
function fillMethod() {
  const sel = $('fMethod');
  sel.append(new Option('Select', ''));
  for (const m of METHODS) sel.append(new Option(m, m));
}
function commonListFor(kind) {
  if (kind === 'trees') return [...NATIVE_COMMONS, ...NONNATIVE_COMMONS];
  if (kind === 'plants') return [...INVASIVE_COMMONS, ...WILDFLOWERS];
  if (kind === 'nonnative') return NONNATIVE_COMMONS;
  if (kind === 'wildflower') return WILDFLOWERS;
  if (kind === 'lichen') return LICHEN_SUGGESTIONS;
  return FUNGI_SUGGESTIONS;
}
function latinListFor(kind) {
  return commonListFor(kind).map(c => COMMON_TO_LATIN[c]).filter(Boolean);
}
function fillCommonSelect() {
  const sel = $('fCommon');
  if (!sel) return;
  const prev = commonName();
  sel.innerHTML = '';
  sel.append(new Option('Select', ''));
  for (const s of commonListFor(addKind).slice().sort((a, b) =>
      a.localeCompare(b, undefined, { sensitivity: 'base' }))) {
    sel.append(new Option(s, s));
  }
  sel.append(new Option('Other…', COMMON_OTHER));
  const dl = $('commonList');
  if (dl) { dl.innerHTML = ''; for (const o of [...sel.options])
    if (o.value && o.value !== COMMON_OTHER) dl.append(new Option(o.value)); }
  if (prev && [...sel.options].some(o => o.value === prev)) sel.value = prev;
  syncCommonOtherVisibility();
}
function fillLatinSelect() {
  const sel = $('fLatin');
  if (!sel) return;
  const prev = latinName();
  sel.innerHTML = '';
  sel.append(new Option('Select', ''));
  for (const s of latinListFor(addKind).slice().sort((a, b) =>
      a.localeCompare(b, undefined, { sensitivity: 'base' }))) {
    sel.append(new Option(s, s));
  }
  sel.append(new Option('Other…', LATIN_OTHER));
  const dl = $('latinList');
  if (dl) { dl.innerHTML = ''; for (const o of [...sel.options])
    if (o.value && o.value !== LATIN_OTHER) dl.append(new Option(o.value)); }
  if (prev && [...sel.options].some(o => o.value === prev)) sel.value = prev;
  syncLatinOtherVisibility();
}
function syncCommonOtherVisibility() {
  const other = ($('fCommon').value === COMMON_OTHER);
  if ($('commonOtherWrap')) $('commonOtherWrap').hidden = !other;
  const sel = $('fCommon');
  if (sel) sel.hidden = other; /* typing box replaces the list in place */
}
function syncLatinOtherVisibility() {
  const other = ($('fLatin').value === LATIN_OTHER);
  if ($('latinOtherWrap')) $('latinOtherWrap').hidden = !other;
  const sel = $('fLatin');
  if (sel) sel.hidden = other;
}
function commonName() {
  const sel = $('fCommon');
  if (!sel) return '';
  return sel.value === COMMON_OTHER ? $('fCommonOther').value.trim() : sel.value;
}
function latinName() {
  const sel = $('fLatin');
  if (!sel) return '';
  return sel.value === LATIN_OTHER ? $('fLatinOther').value.trim() : sel.value;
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
function setLatinValue(name) {
  const sel = $('fLatin');
  if (!sel) return;
  if (!name) { sel.value = ''; syncLatinOtherVisibility(); return; }
  if ([...sel.options].some(o => o.value === name)) {
    sel.value = name;
    syncLatinOtherVisibility();
  } else {
    sel.value = LATIN_OTHER;
    $('fLatinOther').value = name;
    syncLatinOtherVisibility();
  }
}
function fillIrishFor(latin) {
  const irish = IRISH_NAMES[latin];
  if (irish) $('fIrish').value = irish;
}
function setIrishValue(name) {
  $('fIrish').value = name || '';
}
function onCommonPick() {
  syncCommonOtherVisibility();
  const v = $('fCommon').value;
  const latin = (v && v !== COMMON_OTHER) ? COMMON_TO_LATIN_BY_KEY[normKey(v)] : '';
  setLatinValue(latin || '');
  draftId = null;
  if (latin) {
    setIrishValue(IRISH_NAMES[latin] || '');
    runInvasiveChecks(latin);
  } else {
    setIrishValue('');
  }
  autoSwitchKind(latin || v);
}
function onLatinPick() {
  syncLatinOtherVisibility();
  const v = $('fLatin').value;
  const common = (v && v !== LATIN_OTHER) ? (LATIN_TO_COMMON[v] || '') : '';
  setCommonValue(common);
  draftId = null;
  if (v && v !== LATIN_OTHER) {
    setIrishValue(IRISH_NAMES[v] || '');
    runInvasiveChecks(v);
  } else {
    setIrishValue('');
  }
  autoSwitchKind(v);
}
function autoSwitchKind(name) {
  const k = kindFromName(name);
  if (k && k !== addKind && (addKind === 'trees' || addKind === 'plants')) {
    addKind = k;
    refreshKindControls();
    if (k === 'trees') toast('Recognised as a tree — category set to Trees.');
  }
}
function updatePhotoHint() {
  $('photoHint').hidden = !(addKind === 'fungi');
}
function sizeVisibleNow() {
  const k = addKind;
  if (k === 'trees') return true;
  if (k === 'plants') {
    const p = latinName() || commonName();
    return p.startsWith('Rhododendron') || p.startsWith('Cherry laurel') ||
           p.startsWith('Prunus laurocerasus');
  }
  return false;
}
function updateSizeVisibility() { $('sizeWrap').hidden = !sizeVisibleNow(); }
function updateFollowDateVisibility() {
  const isFung = (addKind === 'fungi' || addKind === 'lichen');
  $('followDateWrap').hidden = isFung || !$('fFollowup').checked;
  if (isFung || !$('fFollowup').checked) $('fFollowDate').value = '';
}
function updateHealthOther() {
  const isOther = ($('fHealth').value === 'Other');
  $('healthOtherWrap').hidden = !isOther;
  if (!isOther) $('fHealthOther').value = '';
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
    else if (u === 'acre') $('fAmount').value = +(drawn.m2 / 4046.8564224).toFixed(2);
  } else if (drawn.type === 'line') {
    if (u === 'm of hedge') $('fAmount').value = Math.round(drawn.meters);
  }
}
function addAreaUsingMap() {
  pickOrigin = 'form';
  showTab('map');
  startPick('area', false);
  toast('Tap the corners of the area — ✓ returns here.');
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
  const st = CAT_STYLE[addKind] || CAT_STYLE.trees;
  if (draftPoly && draftPoly.length >= 3) {
    L.polygon(draftPoly, { color: st.stroke, fillColor: st.fill, fillOpacity: 0.4, weight: 2 })
      .addTo(locLayer);
    bounds = L.latLngBounds(draftPoly.map(p => [p[0], p[1]]));
  } else if (draftLine && draftLine.length >= 2) {
    L.polyline(draftLine, { color: st.stroke, weight: 5, opacity: 0.85 }).addTo(locLayer);
    bounds = L.latLngBounds(draftLine.map(p => [p[0], p[1]]));
  } else if (draftLoc.lat != null) {
    const ll = L.latLng(draftLoc.lat, draftLoc.lon);
    L.marker(ll, { icon: pinIcon(st.stroke), interactive: false }).addTo(locLayer);
    bounds = ll.toBounds(viewWidths().mw);
  }
  if (bounds) {
    locMap.fitBounds(bounds, { animate: false, padding: [10, 10] });
  } else {
    const c = defaultCentre() || { lat: MAP_DEFAULT.lat, lon: MAP_DEFAULT.lon };
    locMap.setView([c.lat, c.lon], zoomForWidth(viewWidths().mw, locMap.getSize().x || 180, c.lat), { animate: false });
  }
  setTimeout(() => locMap.invalidateSize(), 30);
}

/* ---------- GPS (form) ---------- */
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

/* ---------- GRIIS two-tier checks ---------- */
const GRIIS_DATASET = '278c9199-be97-4fd0-9c6c-6c46c4e2369e';
const HIGH_IMPACT_LATIN = [
  'Reynoutria japonica', 'Fallopia japonica', 'Polygonum cuspidatum',
  'Reynoutria sachalinensis', 'Fallopia sachalinensis',
  'Reynoutria bohemica', 'Fallopia bohemica',
  'Persicaria campanulata', 'Persicaria wallichii',
  'Fallopia baldschuanica',
  'Rhododendron ponticum', 'Prunus laurocerasus',
  'Acer pseudoplatanus', 'Ailanthus altissima',
  'Buddleja davidii', 'Clematis vitalba', 'Hippophae rhamnoides',
  'Rosa rugosa', 'Parthenocissus quinquefolia', 'Parthenocissus inserta',
  'Cotoneaster simonsii', 'Cotoneaster horizontalis',
  'Cotoneaster integrifolius', 'Cotoneaster bullatus',
  'Cotoneaster lacteus', 'Cotoneaster watereri',
  'Impatiens glandulifera', 'Heracleum mantegazzianum',
  'Gunnera tinctoria', 'Gunnera manicata', 'Lysichiton americanus',
  'Petasites fragrans',
  'Crassula helmsii', 'Hydrocotyle ranunculoides',
  'Myriophyllum aquaticum', 'Lagarosiphon major',
  'Elodea canadensis', 'Elodea nuttallii',
  'Lemna minuta', 'Azolla filiculoides',
  'Cabomba caroliniana',
  'Ludwigia grandiflora', 'Ludwigia peploides',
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
function showInvasiveBanner(level) {
  const el = $('griisBanner');
  if (!el) return;
  el.classList.remove('high', 'reg', 'native');
  if (level === 'native') {
    el.textContent = '🌳 Native tree of Ireland';
    el.classList.add('native');
    el.hidden = false;
  } else if (level === 'high') {
    el.textContent = '⚠ High impact invasive species';
    el.classList.add('high');
    el.hidden = false;
  } else if (level === 'reg') {
    el.textContent = 'On the Irish introduced & invasive register';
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
  return HIGH_IMPACT_KEYS.includes(fromCommon.toLowerCase().replace(/[^a-z]+/g, ''));
}
async function runInvasiveChecks(latin) {
  if (addKind === 'trees' && NATIVE_LATIN.has(latin)) {
    showInvasiveBanner('native');
    draftId = draftId || {};
    draftId.native = true;
    return;
  }
  const high = highImpactFor(latin);
  if (high) showInvasiveBanner('high');
  const onReg = await checkGriis(latin);
  draftId = draftId || {};
  draftId.griis = onReg; draftId.highImpact = high;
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
async function webFill(quiet) {
  const species = latinName();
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
      const t = await fetch('https://api.gbif.org/v1/species/match?name=' +
        encodeURIComponent(q)).then(r => r.json());
      if (t && t.usageKey && t.matchType !== 'NONE') {
        m = { usageKey: t.usageKey,
              canonicalName: t.canonicalName || t.scientificName,
              family: t.family || '', vernacular: '' };
        break;
      }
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
        plants.find(x => x.rank !== 'GENUS' && vn(x).some(v => v.split(/[\s-]+/).includes(nq))) ||
        plants.find(x => x.rank === 'SPECIES' && normKey(x.canonicalName || '').includes(nq)) ||
        (s.results || []).find(x => vn(x).includes(nq));
      if (hit) {
        const vns = hit.vernacularNames || [];
        const matches = vns.filter(v => normKey(v.vernacularName) === nq);
        const rawVn = matches.find(v => (v.language || '').toLowerCase().startsWith('en')) || matches[0];
        const ir = vns.find(v => ['ga', 'gle'].includes((v.language || '').toLowerCase()));
        m = { usageKey: hit.usageKey,
              canonicalName: hit.canonicalName || hit.scientificName,
              family: hit.family || '',
              vernacular: rawVn ? rawVn.vernacularName : '',
              irish: ir ? ir.vernacularName : '' };
        break;
      }
    }
    if (!m) { toast(`No GBIF match found for “${queries[0]}”.`); return; }

    if (m.usageKey) {
      const link = 'https://www.gbif.org/species/' + m.usageKey;
      let lines = $('fNotes').value.split('\n')
        .map(s => s.trim())
        .filter(s => s && !/^https?:\/\/www\.gbif\.org\/species\/\d+\/?$/.test(s));
      if (!lines.includes(link)) lines.push(link);
      $('fNotes').value = lines.join('\n');
    }

    let common = m.vernacular || '';
    let irish = m.irish || '';
    try {
      const v = await fetch('https://api.gbif.org/v1/species/' + m.usageKey +
        '/vernacularNames?limit=500').then(r => r.json());
      const en = (v.results || []).filter(x =>
        (x.language || '').toLowerCase() === 'en' && x.preferred !== false);
      if (!common && en.length) common = en[0].vernacularName;
      const ga = (v.results || []).filter(x => {
        const l = (x.language || '').toLowerCase();
        return l === 'ga' || l === 'gle';
      });
      if (ga.length) irish = ga[0].vernacularName;
    } catch {}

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
      setLatinValue(m.canonicalName || queries[0]);
      if (!commonName() && common) setCommonValue(common);
      if (!$('fIrish').value.trim() && irish) $('fIrish').value = irish;
      fillIrishFor(m.canonicalName || queries[0]);
    } catch (err) {
      console.warn('Rewilder webFill field error:', err);
    }
    const k = kindFromName(m.canonicalName || queries[0]);
    if (k && k !== addKind && (addKind === 'trees' || addKind === 'plants')) {
      addKind = k;
      refreshKindControls();
    }
    runInvasiveChecks(m.canonicalName || queries[0]);
    if (!quiet) {
      toast(`Filled from GBIF: ${m.canonicalName}${common ? ` (${common})` : ''}` +
            (irish ? ` · ${irish}` : ''));
    }
  } catch {
    toast('Could not reach GBIF — check your connection.');
  } finally {
    btn.disabled = false;
    btn.textContent = oldLabel;
  }
}

/* ---------- Pl@ntNet identification ---------- */
function plantnetKey() {
  return (localStorage.getItem('farm-plantnet-key') || '').trim();
}
function identifyFromForm() {
  if (!plantnetKey()) {
    toast('Add your Pl@ntNet API key in Settings first.');
    showTab('settings');
    return;
  }
  $('fIdPhoto').click();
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
          <img src="${ORGAN_EXAMPLES[o]}" alt="" loading="lazy" onerror="this.style.display='none'">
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
  confirmIdentification('auto');
}
function cancelIdentification() {
  idPhoto = null;
  idResults = [];
  idPickIdx = -1;
  closeModal();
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
  draftId = {
    latin, latin_author: author, common, family,
    organ: idOrgan, score: r.score ?? null, source: 'plantnet',
    gbif: (r.gbif && r.gbif.id) || ''
  };
  addKind = (kindFromName(latin) === 'trees') ? 'trees' : 'plants';
  refreshKindControls();
  setLatinValue(latin);
  if (common) setCommonValue(common);
  fillIrishFor(latin);
  const links = idLinks(r);
  if (links) $('fNotes').value = links;
  photos = [idPhoto];
  idPhoto = null;
  idResults = [];
  renderThumbs();
  showTab('add');
  gpsForForm();
  webFill(true);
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
    out.textContent = (res.status === 401 || res.status === 403)
      ? 'Connection failed'
      : 'Connection OK';
  } catch {
    out.textContent = 'Connection failed';
  }
}

/* ---------- Repeat last ---------- */
function repeatLast() {
  const last = [...records].sort((a, b) =>
    (b.datetime || '').localeCompare(a.datetime || ''))[0];
  if (!last) { toast('No previous record yet.'); return; }
  resetForm();
  draftId = last.latin ? {
    latin: last.latin, latin_author: last.latin_author || '',
    common: last.common || '', family: last.family || '',
    organ: last.id_organ || '', score: last.id_score ?? null,
    source: last.id_source || '', gbif: last.gbif_id || '',
    griis: last.griis_introduced === true || last.griis_invasive === true,
    highImpact: last.griis_high_impact_invasive === true || last.griis_high_impact === true
  } : null;
  addKind = last.kind || 'plants';
  refreshKindControls();
  setCommonValue(last.common || '');
  setLatinValue(last.plant || '');
  $('fIrish').value = last.irish_name || '';
    if (addKind === 'trees' && NATIVE_LATIN.has(last.latin || last.plant)) {
    showInvasiveBanner('native');
  } else {
    showInvasiveBanner(
      (last.griis_high_impact_invasive || last.griis_high_impact) ? 'high'
        : ((last.griis_introduced || last.griis_invasive) ? 'reg' : null));
  }
  $('fGrowth').value = last.growth || '';
  $('fLichenColour').value = last.lichen_colour || '';
  $('fMethod').value = last.method || '';
  const k = last.kind || 'plants';
  if (k !== 'fungi' && k !== 'lichen') {
    $('fFlowering').checked = !!last.flowering;
    $('fHealth').value = last.health || '';
    updateHealthOther();
    if (last.health === 'Other' && last.healthOther) $('fHealthOther').value = last.healthOther || '';
  }
  setSize(last.size || '');
  $('fAmount').value = last.amount != null ? last.amount : '';
  $('fUnit').value = last.unit || 'm²';
  $('fCount').value = last.count != null ? last.count : '';
  setCountType(last.count_type || 'approx');
  setDensity(last.density || '');
  $('fFollowup').checked = !!last.followup;
  updateFollowDateVisibility();
  if (last.followup) $('fFollowDate').value = last.followDate || '';
  $('fRemoved').checked = !!last.removed;
  $('fFirewood').checked = !!last.firewood;
  $('fPlanted').checked = !!last.planted;
  $('fFelled').checked = !!last.felled;
  if ($('fKeepNotes').checked) $('fNotes').value = last.notes || '';
  toast('Copied from your last record — getting fresh GPS…');
  gpsForForm();
}

/* ---------- Save ---------- */
async function saveRecord() {
  const kind = addKind;
  const datetime = $('fDatetime').value;
  let plant = latinName();
  const commonForSave = commonName();
  if (!plant && commonForSave) plant = commonForSave;
  if (!plant) { toast('Please enter a common or Latin name.'); return; }
  if (!datetime) { toast('Please set the date and time.'); return; }
  const hasPoly = draftPoly && draftPoly.length >= 3;
  const hasLine = draftLine && draftLine.length >= 2;
  if (draftLoc.lat == null && !hasPoly && !hasLine) {
    toast('A location is required — use GPS or Edit pin.');
    return;
  }
  const isFung = (kind === 'fungi' || kind === 'lichen');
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
    gbif: existing.gbif_id,
    griis: existing.griis_introduced ?? existing.griis_invasive,
    highImpact: existing.griis_high_impact_invasive ?? existing.griis_high_impact
  } : null);
  const rec = {
    id: editingId || uid(),
    kind,
    fungi_type: kind === 'fungi' ? 'Fungi' : kind === 'lichen' ? 'Lichen' : '',
    plant, datetime,
    method: kind === 'plants' ? $('fMethod').value : '',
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
    irish_name: $('fIrish').value.trim(),
    latin: (idSrc && idSrc.latin) || '',
    latin_author: (idSrc && idSrc.latin_author) || '',
    common: (commonForSave || (idSrc && idSrc.common) || ''),
    family: (idSrc && idSrc.family) || '',
    id_organ: (idSrc && idSrc.organ) || '',
    id_score: (idSrc && idSrc.score != null) ? idSrc.score : null,
    id_source: (idSrc && idSrc.source) || '',
    gbif_id: (idSrc && idSrc.gbif) || (existing ? existing.gbif_id : '') || '',
    griis_introduced: !!(idSrc && idSrc.griis),
    griis_high_impact_invasive: !!(idSrc && idSrc.highImpact),
    /* a shared record stays shared when edited */
    shared: existing ? !!existing.shared : false,
    shared_by: existing ? (existing.shared_by || '') : '',
    shared_on: existing ? (existing.shared_on || '') : '',
    lat, lon,
    acc: (usePoly || useLine) ? null : draftLoc.acc,
    locSrc,
    notes: $('fNotes').value.trim(),
    followup: $('fFollowup').checked,
    followDate: $('fFollowup').checked ? ($('fFollowDate').value || '') : '',
    removed: $('fRemoved').checked,
    firewood: $('fFirewood').checked,
    planted: $('fPlanted').checked,
    felled: $('fFelled').checked,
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
    gpsForForm();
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
  $('fIrish').value = '';
  addKind = 'trees';
  $('fLatinOther').value = '';
  $('fCommonOther').value = '';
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
  refreshKindControls();
  showInvasiveBanner(null);
  showLocStatus();
}

/* ---------- List ---------- */
const NATIVE_LATIN = new Set(NATIVE_COMMONS.map(c => COMMON_TO_LATIN[c]).filter(Boolean));
function isNativeTree(r) {
  return (r.kind || 'plants') === 'trees' && NATIVE_LATIN.has(r.latin || r.plant);
}
function isHighImpact(r) {
  return (r.griis_high_impact_invasive ?? r.griis_high_impact) === true;
}
function isShared(r) {
  return !!r.shared;
}
function filteredRecords() {
  return records
    .filter(r => {
      if (!passesTicks(r, listKinds)) return false;
      if (!fSearch) return true;
      return `${r.plant} ${r.latin || ''} ${r.common || ''} ${r.irish_name || ''} ${r.method} ${r.size || ''} ${r.notes}`.toLowerCase().includes(fSearch);
    })
    .sort((a, b) => (b.datetime || '').localeCompare(a.datetime || '') ||
                    (b.createdAt || '').localeCompare(a.createdAt || ''));
}
function kindLabel(r) {
  return (CAT_META[r.kind || 'plants'] || CAT_META.plants).label;
}
function kindBadge(r) {
  return `<span class="badge ${r.kind || 'plants'}">${esc(kindLabel(r))}</span>`;
}
function floweringBadge(r) {
  const k = r.kind || 'plants';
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
  if (r.planted) out += '<span class="badge planted">Planted</span>';
  if (r.felled) out += '<span class="badge felled">Felled</span>';
  return out;
}
function invasiveBadge(r) {
  const hi = isHighImpact(r);
  const intro = (r.griis_introduced ?? r.griis_invasive) === true;
  if (hi) return '<span class="badge inv-high">High impact invasive</span>';
  if (intro) return '<span class="badge inv-reg">Introduced</span>';
  if (isNativeTree(r)) return '<span class="badge native-tree">Native tree</span>';
  return '';
}
function sharedBadge(r) {
  if (!isShared(r)) return '';
  return `<span class="badge shared">Shared${r.shared_by ? ' by ' + esc(r.shared_by) : ''}</span>`;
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
function syncSelBar() {
  const bar = $('selBar');
  if (!bar) return;
  bar.hidden = false;
  const t = $('btnSelectToggle');
  if (t) t.textContent = selectMode ? 'Done' : 'Select';
  const s = $('btnShareSel');
  if (s) { s.textContent = `Share selected (${selIds.size})`; s.disabled = !selIds.size; }
}
function toggleSelectMode() {
  selectMode = !selectMode;
  if (!selectMode) selIds.clear();
  syncSelBar();
  renderList();
}
function selectAllVisible() {
  if (!selectMode) return;
  const visible = filteredRecords();
  const all = visible.length && visible.every(r => selIds.has(r.id));
  if (all) visible.forEach(r => selIds.delete(r.id));
  else visible.forEach(r => selIds.add(r.id));
  syncSelBar();
  renderList();
}
function renderList() {
  const items = filteredRecords();
  $('listCount').textContent = `${items.length} of ${records.length} record(s), newest first`;
  if (!items.length) {
    $('recordList').innerHTML =
      '<p class="empty">No records match. Use the + button on the map or the Add tab to add an entry.</p>';
    return;
  }
  $('recordList').innerHTML = items.map(r => {
    const methodTxt = r.method ? esc(r.method) : esc(kindLabel(r));
    const title = (r.common ? esc(r.common) + ' — ' : '') + esc(r.plant) +
      (r.irish_name ? ` <small>(${esc(r.irish_name)})</small>` : '');
    const sel = selectMode
      ? `<label class="rec-sel"><input type="checkbox" data-sel="${esc(r.id)}"${selIds.has(r.id) ? ' checked' : ''}></label>`
      : '';
    const dim = isKindHidden(r); /* v80 */
    return `
    <div class="rec${selIds.has(r.id) ? ' picked' : ''}${dim ? ' dimmed' : ''}" data-id="${esc(r.id)}">
      ${sel}
      <div class="rec-main" data-act="view">
       <div class="rec-kicker">Record · ${esc(kindLabel(r))} ${invasiveBadge(r)} ${sharedBadge(r)} ${flagBadges(r)}${dim ? ' <span class="badge dim">Hidden</span>' : ''}</div>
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
  if (e.target.closest('.rec-sel')) return;
  const btn = e.target.closest('[data-act]');
  if (!btn) return;
  const recEl = e.target.closest('.rec');
  const rec = records.find(r => r.id === recEl.dataset.id);
  if (!rec) return;
  if (btn.dataset.act === 'view') viewRecord(rec.id);
  else if (btn.dataset.act === 'edit') editRecord(rec.id);
  else if (btn.dataset.act === 'del') deleteRecord(rec.id);
}

/* ---------- Sharing ---------- */
function recordLabel(r) {
  return r.common ? `${r.common} (${r.plant})` : r.plant;
}
function mapLink(r, provider) {
  const lat = r.lat, lon = r.lon, q = encodeURIComponent(recordLabel(r));
  if (provider === 'apple') return `https://maps.apple.com/?ll=${lat},${lon}&q=${q}`;
  if (provider === 'google') return `https://www.google.com/maps/search/?api=1&query=${lat},${lon}`;
  return `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=18/${lat}/${lon}`;
}
async function shareLinkFor(id, provider) {
  const r = records.find(x => x.id === id);
  if (!r || r.lat == null) { toast('This record has no location.'); return; }
  const text = `${recordLabel(r)} — ${fmtDT(r.datetime)}\n${mapLink(r, provider)}`;
  const ok = await shareText(text, recordLabel(r));
  if (!ok) toast('Sharing is not available here — use a browser with a share sheet.');
  closeModal();
}
function openShareMenu() {
  const list = records.filter(r => selIds.has(r.id));
  if (!list.length) { toast('Tick some records first.'); return; }
  const withLoc = list.filter(r => r.lat != null);
  $('modalBody').innerHTML = `
    <div class="rec-kicker">Share ${list.length} record${list.length > 1 ? 's' : ''}</div>
    <p class="hint">For someone with the Rewilder app, send the Rewilder file (includes photos).
    For a spreadsheet, send the CSV.</p>
    <div class="modal-actions">
      <button type="button" id="shRewilder" class="primary">Rewilder file</button>
      <button type="button" id="shCsv">CSV</button>
    </div>
    ${withLoc.length ? `
      <p class="hint">Send just the locations as map links in a message:</p>
      <div class="modal-actions">
        <button type="button" id="shApple">Apple Maps</button>
        <button type="button" id="shOsm">OpenStreetMap</button>
        <button type="button" id="shGoogle">Google Maps</button>
      </div>` : ''}
    <div class="modal-actions">
      <button type="button" onclick="closeModal()">Cancel</button>
    </div>`;
  $('viewModal').hidden = false;
  $('shRewilder').addEventListener('click', () => shareRecordsFile(list));
  $('shCsv').addEventListener('click', () => shareRecordsCsv(list));
  for (const p of ['apple', 'osm', 'google']) {
    const b = $('sh' + p[0].toUpperCase() + p.slice(1));
    if (b) b.addEventListener('click', () => shareRecordsLinks(list, p === 'osm' ? 'osm' : p));
  }
}
async function shareRecordsFile(list) {
  const text = JSON.stringify({
    app: 'rewilder', exported_at: new Date().toISOString(),
    shared_by: myName(), records: list
  });
  await shareOrDownload(`rewilder-share-${fileStamp()}.json`, text, 'application/json', 'Rewilder records');
  closeModal();
}
async function shareRecordsCsv(list) {
  await shareOrDownload(`rewilder-share-${fileStamp()}.csv`, csvText(list), 'text/csv', 'Rewilder records');
  closeModal();
}
async function shareRecordsLinks(list, provider) {
  const lines = list.filter(r => r.lat != null)
    .map(r => `${recordLabel(r)} — ${fmtDT(r.datetime)}: ${mapLink(r, provider)}`);
  if (!lines.length) { toast('None of the selected records has a location.'); return; }
  const who = myName();
  const ok = await shareText((who ? `From ${who}\n` : '') + lines.join('\n\n'), 'Rewilder locations');
  if (!ok) toast('Sharing is not available here — use a browser with a share sheet.');
  closeModal();
}
async function removeSharedMark(id) {
  const r = records.find(x => x.id === id);
  if (!r || !r.shared) return;
  r.shared = false; r.shared_by = ''; r.shared_on = '';
  await dbPut(r);
  await refresh();
  closeModal();
  toast('Marked as your own record.');
}

function flagText(r) {
  const f = [];
  if (r.followup) f.push(r.followDate ? `Follow-up (${fmtDT(r.followDate)})` : 'Follow-up');
  if (r.removed) f.push('Removed');
  if (r.firewood) f.push('Fire-wood');
  if (r.planted) f.push('Planted');
  if (r.felled) f.push('Felled');
  return f.length ? esc(f.join(', ')) : '—';
}
function healthText(r) {
  if (!r.health) return '—';
  return r.health === 'Other' && r.healthOther ? esc(`Other — ${r.healthOther}`) : esc(r.health);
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
  const kind = r.kind || 'plants';
  const isFung = (kind === 'fungi' || kind === 'lichen');
  const photoList = r.photos || (r.photo ? [r.photo] : []);
  const locRow = r.poly
    ? `Drawn area${r.lat != null ? ` · centroid ${r.lat.toFixed(5)}, ${r.lon.toFixed(5)}` : ''}`
    : (r.line
      ? `Hedge line · ${fmtLen(pathLengthM(r.line.map(p => ({ lat: p[0], lng: p[1] }))))}`
      : (r.lat == null ? 'None saved'
        : `${r.lat}, ${r.lon}${r.locSrc === 'gps' ? ` (±${r.acc} m)` : ''}`));
  const title = (r.common ? esc(r.common) + ' — ' : '') + esc(r.plant);
  const hi = (r.griis_high_impact_invasive ?? r.griis_high_impact) === true;
  const intro = (r.griis_introduced ?? r.griis_invasive) === true;
  const invLabel = hi ? 'High impact invasive' : 'Introduced';
  const sharedRow = isShared(r)
    ? `<tr><th>Shared</th><td>Shared by ${esc(r.shared_by || 'someone else')}` +
      `${r.shared_on ? ' on ' + esc(fmtDT(r.shared_on)) : ''}` +
      ` <button type="button" class="mini-act" style="margin-left:8px" onclick="removeSharedMark('${esc(r.id)}')">Mark as my own</button></td></tr>`
    : '';
  const linkRow = r.lat == null ? '' : `
    <tr><th>Share link</th><td>
      <button type="button" class="mini-act" onclick="shareLinkFor('${esc(r.id)}','apple')">Apple Maps</button>
      <button type="button" class="mini-act" onclick="shareLinkFor('${esc(r.id)}','osm')">OpenStreetMap</button>
      <button type="button" class="mini-act" onclick="shareLinkFor('${esc(r.id)}','google')">Google Maps</button>
    </td></tr>`;
  $('modalBody').innerHTML = `
    <div class="rec-kicker">Record · ${esc(kindLabel(r))}</div>
    <h3>${title} ${kindBadge(r)} ${floweringBadge(r)} ${flagBadges(r)}</h3>
    <table class="detail">
      <tr><th>Date &amp; time</th><td>${esc(fmtDT(r.datetime))}</td></tr>
      ${r.irish_name ? `<tr><th>Irish name</th><td>${esc(r.irish_name)}</td></tr>` : ''}
      <tr><th>Identification</th><td>${idText(r)}</td></tr>
      ${kind === 'lichen' ? `<tr><th>Growth form</th><td>${esc(r.growth || '—')}</td></tr>
      <tr><th>Colour</th><td>${esc(r.lichen_colour || '—')}</td></tr>` : ''}
      ${(hi || intro) ?
        `<tr><th style="color:var(--danger)">Invasive flag</th>` +
        `<td style="color:var(--danger);font-weight:700">${invLabel}</td></tr>` : ''}
      ${isNativeTree(r) ?
        `<tr><th>Native</th><td style="color:#2f5a35;font-weight:700">Native tree of Ireland</td></tr>` : ''}
      ${sharedRow}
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
      ${linkRow}
      <tr><th>Flags</th><td>${flagText(r)}</td></tr>
      <tr><th>Notes</th><td>${r.notes ? linkify(r.notes) : '—'}</td></tr>
    </table>
    ${photoList.map(p => `<img class="detail-photo" src="${p}" alt="Photo">`).join('')}
    <div class="modal-actions">
      <button type="button" onclick="closeModal()">Close</button>
      <button type="button" class="primary" onclick="editRecord('${esc(r.id)}')">Edit</button>
      <button type="button" class="danger" onclick="deleteRecord('${esc(r.id)}')">Delete</button>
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
  draftId = r.latin ? {
    latin: r.latin, latin_author: r.latin_author || '',
    common: r.common || '', family: r.family || '',
    organ: r.id_organ || '', score: r.id_score ?? null,
    source: r.id_source || '', gbif: r.gbif_id || '',
    griis: (r.griis_introduced ?? r.griis_invasive) === true,
    highImpact: (r.griis_high_impact_invasive ?? r.griis_high_impact) === true
  } : null;
  addKind = r.kind || 'plants';
  refreshKindControls();
  let dtv = r.datetime || '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(dtv)) {
    const n = new Date();
    dtv = dtv + 'T' + pad(n.getHours()) + ':' + pad(n.getMinutes());
  }
  $('fDatetime').value = dtv.slice(0, 16);
  setCommonValue(r.common || '');
  setLatinValue(r.plant || '');
  $('fIrish').value = r.irish_name || '';
    if (addKind === 'trees' && NATIVE_LATIN.has(r.latin || r.plant)) {
    showInvasiveBanner('native');
  } else {
    showInvasiveBanner(
      ((r.griis_high_impact_invasive ?? r.griis_high_impact) === true) ? 'high'
        : (((r.griis_introduced ?? r.griis_invasive) === true) ? 'reg' : null));
  }
  $('fGrowth').value = r.growth || '';
  $('fLichenColour').value = r.lichen_colour || '';
  $('fMethod').value = r.method || '';
  const kind = r.kind || 'plants';
  if (kind !== 'fungi' && kind !== 'lichen') {
    $('fFlowering').checked = !!r.flowering;
    $('fHealth').value = r.health || '';
    updateHealthOther();
    if (r.health === 'Other' && r.healthOther) $('fHealthOther').value = r.healthOther;
  }
  setSize(r.size || '');
  $('fAmount').value = r.amount != null ? r.amount : '';
  $('fUnit').value = r.unit || 'm²';
  $('fCount').value = r.count != null ? r.count : '';
  setCountType(r.count_type || 'approx');
  setDensity(r.density || '');
  $('fNotes').value = r.notes || '';
  $('fFollowup').checked = !!r.followup;
  updateFollowDateVisibility();
  if (r.followup) $('fFollowDate').value = r.followDate || '';
  $('fRemoved').checked = !!r.removed;
  $('fFirewood').checked = !!r.firewood;
  $('fPlanted').checked = !!r.planted;
  $('fFelled').checked = !!r.felled;
  photos = (r.photos || (r.photo ? [r.photo] : [])).slice(0, MAX_PHOTOS);
  renderThumbs();
  draftPoly = Array.isArray(r.poly) && r.poly.length >= 3 ? r.poly.map(p => [p[0], p[1]]) : null;
  draftLine = Array.isArray(r.line) && r.line.length >= 2 ? r.line.map(p => [p[0], p[1]]) : null;
  draftLoc = {
    lat: r.lat, lon: r.lon, acc: r.acc ?? null,
    src: draftPoly ? 'area' : draftLine ? 'line' : (r.locSrc || (r.lat != null ? 'map' : 'none'))
  };
  showLocStatus();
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
  osmLayer = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: MAP_MAX_ZOOM, maxNativeZoom: MAP_NATIVE_ZOOM,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
  });
  satLayer = L.tileLayer(
    'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: MAP_MAX_ZOOM, maxNativeZoom: MAP_NATIVE_ZOOM,
      attribution: 'Imagery &copy; Esri — Source: Esri, Maxar, Earthstar Geographics'
    });
  cycLayer = L.tileLayer('https://{s}.tile-cyclosm.openstreetmap.fr/cyclosm/{z}/{x}/{y}.png', {
    maxZoom: MAP_MAX_ZOOM, maxNativeZoom: MAP_NATIVE_ZOOM,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> · style: CyclOSM'
  });
    /* stacked Leaflet layers, one per county — only visible-area tiles are fetched */
  const nlsLayers = NLS_COUNTIES.map(x => L.tileLayer(
    `https://mapseries-tilesets.s3.amazonaws.com/os/${x.c}/{z}/{x}/{y}.png`, {
      bounds: L.latLngBounds(x.b[0], x.b[1]).pad(0.5), /* v87: generous margin — my county boxes were approximations */
      maxZoom: MAP_MAX_ZOOM, maxNativeZoom: 20,
      errorTileUrl: 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7',
      attribution: 'Historic 6-inch maps &copy; National Library of Scotland (CC-BY) · OSi'
    }));
  histLayer = L.layerGroup(nlsLayers);
  histOpacity = savedHistOpacity();
  histOn = (histOpacity > 0); /* remembered from last session */
  applyBaseLayer(savedBaseLayer());
  if (histOn) { applyHistOverlay(); }
  markerLayer = L.layerGroup().addTo(map);
  map.on('click', onMapClick);
  map.on('zoom', () => applyHistOverlay()); /* v86: every zoom step */
  map.on('zoomend', histCoverageCheck); /* v89 */
  map.on('moveend', histCoverageCheck); /* v89: catches pans too */
  map.on('dragstart', () => {
    if (headingOn && followHeading) {
      followHeading = false;
      toast('Following paused — tap the compass button to re-centre.');
    }
  });
  renderMapMarkers();
}
/* v85: historic as a semi-transparent overlay over the current base */
function histZoomGate() {
  /* tiles only exist from zoom 13; above 20 they're upscaled but shown */
  if (!map || !histLayer) return 0;
  if (map.getZoom() < 13) return 0;
  const v = (+localStorage.getItem('farm-histopacity') || 0);
  return (v > 0) ? v / 100 : 0;
}
let histDetailWarned = false;
function applyHistOverlay() {
  if (map && histOn && map.getZoom() > 20 && !histDetailWarned) {
    histDetailWarned = true;
    toast('Beyond original detail — the historic map is now stretched. Zoom out for accuracy.', 3500);
  }
  if (map && map.getZoom() <= 20) histDetailWarned = false; /* re-arm */
  if (!map || !histLayer || !osmLayer) return;
  const op = histZoomGate();
  if (op > 0) {
    if (!map.hasLayer(histLayer)) histLayer.addTo(map);
    histLayer.eachLayer(l => l.setOpacity(op));
  } else if (map.hasLayer(histLayer)) {
    map.removeLayer(histLayer);
  }
  const btn = $('btnHist');
  if (btn) btn.classList.toggle('on', histOn);
}
function openHistSlider() {
  histSliderOpen = true;
  const p = $('histSlider');
  if (p) { p.hidden = false; $('histOpacity').value = histOpacity;
           $('histPct').textContent = histOpacity + '%'; }
}
function closeHistSlider() {
  histSliderOpen = false;
  const p = $('histSlider');
  if (p) p.hidden = true;
}
function applyBaseLayer(which) {
  if (!map || !osmLayer) return;
for (const l of [osmLayer, satLayer, cycLayer]) {
    if (l && map.hasLayer(l)) map.removeLayer(l);
  }
  if (which === 'sat') satLayer.addTo(map);
  else if (which === 'cyc') cycLayer.addTo(map);
  else osmLayer.addTo(map);
  if (histOn) applyHistOverlay(); /* v85: re-apply overlay above the new base */
}
function toggleBase() {
  if (!map) ensureMap();
  const cur = map.hasLayer(satLayer) ? 'sat'
    : map.hasLayer(cycLayer) ? 'cyc' : 'map';
  const next = LAYER_CYCLE[(LAYER_CYCLE.indexOf(cur) + 1) % LAYER_CYCLE.length];
  applyBaseLayer(next);
  const after = LAYER_CYCLE[(LAYER_CYCLE.indexOf(next) + 1) % LAYER_CYCLE.length];
  toast(`${LAYER_NAMES[next]}. Tap again for ${LAYER_LABELS[after]}.`);
}
function onMapClick(e) {
  if (Date.now() - markerTapAt < 400) return;
  if (setCentreMode) {
    placePointMarker(e.latlng, null);
    toast('Centre pin placed — tap ✓ to save it as the default, or ✕ to cancel.');
    return;
  }
  if (pickMode) {
    if (pickMode === 'point') placePointMarker(e.latlng, null);
    else addVertex(e.latlng);
    return;
  }
  pickOrigin = 'map';
  setPickMode('point');
  placePointMarker(e.latlng, null);
  toast('Pin placed — tap ✓ to add a record here.');
}
const INVASIVE_STYLE = { stroke: '#c62828', fill: '#f5b7b1' };
function styleFor(r) {
  if (isHighImpact(r)) return INVASIVE_STYLE;
  const s = CAT_STYLE[r.kind || 'plants'];
  return { stroke: r.followup ? FOLLOWUP_STROKE : s.stroke, fill: s.fill };
}
function renderMapMarkers() {
  if (!map) return;
  markerLayer.clearLayers();
  const withLoc = records.filter(r => r.lat != null && r.lon != null);
  for (const r of withLoc) {
    if (!passesTicks(r, mapKinds)) continue;
    if (isKindHidden(r)) continue; /* v80 */
    const st = styleFor(r);
    const open = (e) => {
      if (e && e.originalEvent) L.DomEvent.stopPropagation(e.originalEvent);
      markerTapAt = Date.now();
      if (!pickMode) viewRecord(r.id);
    };
    const shared = isShared(r);
    /* shared records get a white ring behind their marker */
    if (shared) {
      L.circleMarker([r.lat, r.lon], {
        radius: 14, weight: 3, color: '#ffffff', fillColor: '#ffffff',
        fillOpacity: 0.0, opacity: 0.95, interactive: false
      }).addTo(markerLayer);
    }
    if (r.poly && r.poly.length >= 3) {
      L.polygon(r.poly, {
        color: st.stroke, fillColor: st.fill, fillOpacity: 0.4, weight: 2,
        dashArray: shared ? '6 4' : null
      }).addTo(markerLayer).on('click', open);
      L.circleMarker([r.lat, r.lon], {
        radius: 5, weight: 2, color: st.stroke, fillColor: st.fill, fillOpacity: 0.95
      }).addTo(markerLayer).on('click', open);
    } else if (r.line && r.line.length >= 2) {
      L.polyline(r.line, {
        color: st.stroke, weight: 5, opacity: 0.85, lineCap: 'round',
        dashArray: shared ? '6 6' : null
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
  showTab('map');
  pickOrigin = 'form';
  let mode = 'point';
  if (draftPoly && draftPoly.length >= 3) mode = 'area';
  else if (draftLine && draftLine.length >= 2) mode = 'line';
  startPick(mode, true);
}
function startPick(mode, fromDraft) {
  pickMode = mode;
  setPickMode(mode);
  if (fromDraft) {
    if (draftPoly && draftPoly.length >= 3) {
      for (const p of draftPoly) addVertex(L.latLng(p[0], p[1]));
      map.fitBounds(L.latLngBounds(draftPoly.map(p => [p[0], p[1]])).pad(0.3));
    } else if (draftLine && draftLine.length >= 2) {
      for (const p of draftLine) addVertex(L.latLng(p[0], p[1]));
      map.fitBounds(L.latLngBounds(draftLine.map(p => [p[0], p[1]])).pad(0.3));
    } else if (draftLoc.lat != null) {
      placePointMarker(L.latLng(draftLoc.lat, draftLoc.lon),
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
  pickOrigin = 'map';
  startPick(mode, false);
  toast(pickMode === 'point'
    ? 'Tap the map or GPS to place the pin.'
    : `Tap the map for each ${mode === 'area' ? 'corner' : 'bend'}.`);
}
function setPickMode(m) {
  pickMode = m;
  $('areaReadout').hidden = (m === 'point');
  clearTempPick();
  syncPickButtons();
  $('hubCluster').hidden = true;
  $('pickHub').hidden = false;
}
function syncPickButtons() {
  const states = { point: 'btnPickPoint', area: 'btnPickArea', line: 'btnPickHedge' };
  for (const [m, id] of Object.entries(states)) {
    const el = $(id);
    if (el) el.classList.toggle('on', pickMode === m);
  }
}
function placePointMarker(latlng, fix) {
  const acc = fix && fix.acc != null ? fix.acc : null;
  const src = fix && fix.src ? fix.src : 'map';
  const icon = pinIcon(PIN_BLUE);
  if (!pickMarker) {
    pickMarker = L.marker(latlng, { draggable: true, icon }).addTo(map);
    pickMarker.on('dragend', () => {
      pickMarker._src = 'map'; pickMarker._acc = null;
    });
  } else {
    pickMarker.setLatLng(latlng);
  }
  pickMarker._src = src;
  pickMarker._acc = acc;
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
  if (!pickMode || pickMode === 'point') return;
  const m = vertexMarkers.pop();
  if (m) map.removeLayer(m);
  updatePickPoly();
}
function clearShape() {
  clearTempPick();
  updatePickPoly();
}
function clearTempPick() {
  for (const m of vertexMarkers) map.removeLayer(m);
  vertexMarkers = [];
  if (pickMarker) { map.removeLayer(pickMarker); pickMarker = null; }
  if (pickPoly) { map.removeLayer(pickPoly); pickPoly = null; }
}
function endPickSessionUI() {
  pickMode = null;
  setCentreMode = false;
  $('pickHub').hidden = true;
  $('hubCluster').hidden = false;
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
  showTab('add');
}
function cancelPick() {
  const wasForm = (pickOrigin === 'form');
  endPickSessionUI();
  if (wasForm) showTab('add');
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
    kind: r.kind || 'plants',
    fungi_type: r.fungi_type || '',
    plant: r.plant, datetime: r.datetime, method: r.method,
    latin: r.latin || '', latin_author: r.latin_author || '',
    common_name: r.common || '', irish_name: r.irish_name || '',
    family: r.family || '',
    id_organ: r.id_organ || '',
    id_score: (r.id_score != null) ? Math.round(r.id_score * 100) / 100 : null,
    id_source: r.id_source || '',
    gbif_id: r.gbif_id || '',
    griis_introduced: !!(r.griis_introduced ?? r.griis_invasive),
    griis_high_impact_invasive: !!(r.griis_high_impact_invasive ?? r.griis_high_impact),
    native_tree: isNativeTree(r),
    shared: isShared(r), shared_by: r.shared_by || '', shared_on: r.shared_on || '',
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
    planted: !!r.planted,
    felled: !!r.felled,
    accuracy_m: r.acc ?? null, location_source: r.locSrc || '',
    centroid_lat: r.lat, centroid_lon: r.lon,
    notes: r.notes,
    photos_n: (r.photos || (r.photo ? [r.photo] : [])).length,
    created_at: r.createdAt, updated_at: r.updatedAt
  };
}
function buildGeoJSON(list) {
  return {
    type: 'FeatureCollection',
    name: 'rewilder_work',
    features: list.filter(r => r.lat != null && r.lon != null).map(r => {
      if (r.poly && r.poly.length >= 3) {
        const ring = r.poly.map(p => [p[1], p[0]]);
        ring.push(ring[0]);
        return { type: 'Feature', geometry: { type: 'Polygon', coordinates: [ring] }, properties: featureProps(r) };
      }
      if (r.line && r.line.length >= 2) {
        return { type: 'Feature', geometry: { type: 'LineString', coordinates: r.line.map(p => [p[1], p[0]]) }, properties: featureProps(r) };
      }
      return { type: 'Feature', geometry: { type: 'Point', coordinates: [r.lon, r.lat] }, properties: featureProps(r) };
    })
  };
}
function exportGeoJSON() {
  if (!records.length) { toast('Nothing to export yet.'); return; }
  const skipped = records.length - recordsWithCoords().length;
  download(`rewilder-${fileStamp()}.geojson`,
    JSON.stringify(buildGeoJSON(records), null, 2), 'application/geo+json');
  toast(`GeoJSON exported${skipped ? ` — ${skipped} record(s) without location were skipped` : ''}.`);
}
const csvCell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
const CSV_HEAD = ['id', 'kind', 'fungi_type', 'plant',
  'latin', 'latin_author', 'common_name', 'irish_name', 'family',
  'id_organ', 'id_score', 'id_source',
  'gbif_id', 'griis_introduced', 'griis_high_impact_invasive', 'native_tree',
  'shared', 'shared_by', 'shared_on',
  'growth_form', 'lichen_colour',
  'datetime', 'method', 'flowering',
  'health', 'health_other', 'size',
  'amount', 'unit', 'area_m2', 'length_m', 'count', 'count_type', 'density',
  'latitude', 'longitude', 'accuracy_m', 'location_source',
  'has_poly', 'has_line',
  'followup_needed', 'followup_date', 'removed', 'firewood', 'planted', 'felled', 'photos_n', 'notes',
  'created_at', 'updated_at'];
function csvRow(r) {
  return [
    r.id, r.kind || 'plants', r.fungi_type || '', r.plant,
    r.latin || '', r.latin_author || '', r.common || '', r.irish_name || '', r.family || '',
    r.id_organ || '', (r.id_score != null) ? Math.round(r.id_score * 100) / 100 : '',
    r.id_source || '',
    r.gbif_id || '',
    ((r.griis_introduced ?? r.griis_invasive) === true) ? 'yes' : 'no',
    ((r.griis_high_impact_invasive ?? r.griis_high_impact) === true) ? 'yes' : 'no',
    isNativeTree(r) ? 'yes' : 'no',
    isShared(r) ? 'yes' : 'no', r.shared_by || '', r.shared_on || '',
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
    r.removed ? 'yes' : 'no', r.firewood ? 'yes' : 'no', r.planted ? 'yes' : 'no',
    r.felled ? 'yes' : 'no',
    (r.photos || (r.photo ? [r.photo] : [])).length,
    r.notes, r.createdAt, r.updatedAt
  ].map(csvCell).join(',');
}
function csvText(list) {
  return '\uFEFF' + [CSV_HEAD.map(csvCell).join(','), ...list.map(csvRow)].join('\r\n');
}
function exportCSV() {
  if (!records.length) { toast('Nothing to export yet.'); return; }
  download(`rewilder-${fileStamp()}.csv`, csvText(records), 'text/csv');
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
  const shared = await shareOrDownload(name, backupText(), 'application/json', 'Rewilder backup');
  toast(shared
    ? 'Backup handed to the share sheet — choose your destination.'
    : 'Backup saved — move it into your cloud folder to sync.');
}
function askOwnBackup(fileName) {
  return new Promise((resolve) => {
    const isOwn = confirm(
      `Restore "${fileName}"\n\nTap OK if this is YOUR OWN backup (records keep their current marks).\n\n` +
      'Tap Cancel if it came from someone else (its records will be marked "Shared").');
    resolve(isOwn);
  });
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
  const own = await askOwnBackup(file.name);
  const today = new Date().toISOString();
  let added = 0, updated = 0;
  for (const r of incoming) {
    if (!r || !r.id || !r.plant) continue;
    const exists = records.some(x => x.id === r.id);
    const clean = { ...r };
    if (OLD_KIND_MAP[clean.kind]) clean.kind = OLD_KIND_MAP[clean.kind];
    if (clean.kind === 'mushroom') clean.kind = 'fungi';
    clean.photos = Array.isArray(r.photos) ? r.photos : (r.photo ? [r.photo] : []);
    delete clean.photo;
    if (HEALTH_RENAME[clean.health]) clean.health = HEALTH_RENAME[clean.health];
    if (!own) {
      clean.shared = true;
      clean.shared_by = (data.shared_by || '').toString().trim();
      clean.shared_on = clean.shared_on || today;
    }
    clean.updatedAt = today;
    await dbPut(clean);
    exists ? updated++ : added++;
  }
  await refresh();
  toast(`Restore complete: ${added} added, ${updated} updated${own ? '' : ' — marked as shared'}.`);
}
function updateExportStats() {
  $('exportStats').textContent =
    `${records.length} record(s) on this device · ${recordsWithCoords().length} with location`;
}
