/* =====================================================================
   Invasive and Natives Logger — app.js
   Data is stored on this device (IndexedDB). No accounts; backups are
   handed to iCloud / Koofr / Drime via the device share/save sheet.
   ===================================================================== */
'use strict';

/* ---------- Settings you can edit ---------- */
const MAP_DEFAULT = { lat: 53.47, lon: -8.42, zoom: 12 }; // ← fallback view
const MAP_LAST_ZOOM = 16;                                 // zoom when centering on last entry
const DEFAULT_PLANT = 'Rhododendron';

/* The four quick choices in the Plant dropdown, in order */
const COMMON_PLANTS = [
  'Rhododendron', 'Himalayan cotoneaster', 'Cherry laurel', 'Lesser knotweed'
];
const PLANT_OTHER = '__other__'; // special dropdown value: reveal the type-your-own box

/* Predictive suggestions for the "Other" box — most common Irish invasives */
const PLANT_SUGGESTIONS = [
  'Japanese knotweed', 'Giant knotweed', 'Bohemian knotweed', 'Giant hogweed',
  'Himalayan balsam', 'Himalayan knotweed', 'Giant rhubarb (Gunnera)',
  'Montbretia', 'American skunk cabbage', "Parrot's feather",
  'New Zealand pigmyweed', 'Curly waterweed', "Nuttall's waterweed", 'Fanwort',
  'Winter heliotrope', "Old man's beard", 'Butterfly-bush', 'Sea buckthorn',
  'Snowberry', 'Sycamore', 'Cotoneaster (other)'
];

const METHODS = [
  'Stem injection (Saw)', 'Stem injection (drill)',
  'Stem injection (hatchet)', 'Hand-pulled'
];
const UNITS = ['plants', 'm²', 'ha', 'm of hedge', 'bags', 'hours'];
const SIZES = ['Small', 'Medium', 'Large'];
const NATIVE_TREES = [ // 27 native Irish trees — edit to taste
  'Alder', 'Alder buckthorn', 'Ash', 'Aspen', 'Bird cherry', 'Blackthorn',
  'Crab apple', 'Downy birch', 'Elder', 'Goat willow', 'Grey willow',
  'Hawthorn', 'Hazel', 'Holly', 'Juniper', 'Pedunculate oak',
  'Purging buckthorn', 'Rowan', "Scot's pine", 'Sessile oak',
  'Silver birch', 'Spindle', 'Strawberry tree', 'Wych elm', 'Whitebeam',
  'Wild cherry', 'Yew'
];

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
function todayForInput(d = new Date()) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
function fmtDT(iso) {
  if (!iso) return '';
  /* date-only strings ("2026-12-15") must be parsed as LOCAL midnight,
     otherwise UTC parsing shifts the shown day in negative timezones */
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

/* ---------- Local database (IndexedDB) ---------- */
const DB_NAME = 'farm-log', DB_STORE = 'records'; // unchanged: keeps your existing records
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
let photoData = null;
let draftLoc = { lat: null, lon: null, acc: null, src: 'none' };
let draftSize = '';
let formKind = 'invasive';
let fSearch = '', fKind = 'all', fFollowupOnly = false;
let map = null, markerLayer = null, pickMarker = null, pickMode = false;

/* ---------- Init ---------- */
async function init() {
  fillPlantSelect();
  for (const p of PLANT_SUGGESTIONS) $('plantList').append(new Option(p));
  for (const m of METHODS) $('fMethod').append(new Option(m, m));
  for (const u of UNITS) $('fUnit').append(new Option(u, u));
  for (const t of NATIVE_TREES) $('fNative').append(new Option(t, t));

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
  $('fPlantSel').addEventListener('change', syncPlantOtherVisibility);
  $('fPhoto').addEventListener('change', onPhotoPicked);
  $('photoRemove').addEventListener('click', clearPhoto);
  $('btnGPS').addEventListener('click', useGPS);
  $('btnPickMap').addEventListener('click', pickOnMap);
  $('btnCancelEdit').addEventListener('click', resetForm);
  $('btnRepeatLast').addEventListener('click', repeatLast);
  document.querySelectorAll('#segSize button').forEach(b =>
    b.addEventListener('click', () => setSize(b.dataset.size)));
  $('btnUseNative').addEventListener('click', () => {
    const t = $('fNative').value;
    if (!t) { toast('Choose a species first.'); return; }
    setNativeKind(t);
    toast('Logging native tree: ' + t);
  });
  $('kindChipClear').addEventListener('click', clearNativeKind);
  $('locStatus').addEventListener('click', e => {
    if (e.target && e.target.id === 'btnClearLoc') {
      draftLoc = { lat: null, lon: null, acc: null, src: 'none' };
      showLocStatus();
    }
  });

  /* list wiring */
  $('fSearch').addEventListener('input', e => { fSearch = e.target.value.toLowerCase(); renderList(); });
  document.querySelectorAll('#segKind button').forEach(b =>
    b.addEventListener('click', () => {
      fKind = b.dataset.kind;
      document.querySelectorAll('#segKind button').forEach(x => x.classList.toggle('active', x === b));
      renderList();
    }));
  $('btnFollowupFilter').addEventListener('click', () => {
    fFollowupOnly = !fFollowupOnly;
    $('btnFollowupFilter').classList.toggle('on', fFollowupOnly);
    renderList();
  });
  $('recordList').addEventListener('click', onListClick);

  /* map wiring */
  $('btnLocate').addEventListener('click', locateOnMap);
  $('btnPickDone').addEventListener('click', confirmPick);
  $('btnPickCancel').addEventListener('click', cancelPick);

  /* export wiring */
  $('btnCloud').addEventListener('click', saveToCloud);
  $('btnGeoJSON').addEventListener('click', exportGeoJSON);
  $('btnCSV').addEventListener('click', exportCSV);
  $('importFile').addEventListener('change', importBackup);

  /* tabs + modal */
  document.querySelectorAll('.tabbar button').forEach(b =>
    b.addEventListener('click', () => showTab(b.dataset.tab)));
  $('viewModal').addEventListener('click', e => { if (e.target === $('viewModal')) closeModal(); });

  /* online / offline badge (saving works either way) */
  const net = () => {
    const on = navigator.onLine;
    $('netBadge').textContent = on ? 'Online' : 'Offline — saving still works';
    $('netBadge').className = 'net ' + (on ? 'online' : 'offline');
  };
  window.addEventListener('online', net);
  window.addEventListener('offline', net);
  net();

  /* offline app shell — needs HTTPS or localhost */
  if ('serviceWorker' in navigator &&
      (location.protocol === 'https:' || ['localhost', '127.0.0.1'].includes(location.hostname))) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }

  await refresh();
  resetForm();
  showTab('add');
}
document.addEventListener('DOMContentLoaded', init);

function syncThemeIcon() {
  const dark = document.documentElement.dataset.theme === 'dark';
  $('btnTheme').textContent = dark ? '☀️' : '🌙';
}

async function refresh() {
  records = await dbAll();
  $('storageNote').textContent =
    `${records.length} record${records.length === 1 ? '' : 's'} saved on this device only`;
  renderList();
  renderMapMarkers();
  updateExportStats();
}

function showTab(name) {
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  document.querySelectorAll('.tabbar button').forEach(b =>
    b.classList.toggle('active', b.dataset.tab === name));
  $(`view-${name}`).classList.add('active');
  if (name === 'map') {
    ensureMap();
    const last = lastLocated();
    if (last) map.setView([last.lat, last.lon], MAP_LAST_ZOOM);
    setTimeout(() => map.invalidateSize(), 60);
  }
}

/* newest record that actually has coordinates */
function lastLocated() {
  return records
    .filter(r => r.lat != null && r.lon != null)
    .sort((a, b) => (b.datetime || '').localeCompare(a.datetime || '') ||
                    (b.createdAt || '').localeCompare(a.createdAt || ''))[0] || null;
}

/* ---------- The form ---------- */
function fillPlantSelect() {
  const sel = $('fPlantSel');
  sel.innerHTML = '';
  for (const p of COMMON_PLANTS) sel.append(new Option(p, p));
  sel.append(new Option('✏️ Other / type own…', PLANT_OTHER));
}
function syncPlantOtherVisibility() {
  $('plantOtherWrap').hidden = ($('fPlantSel').value !== PLANT_OTHER);
}
/* current plant name from dropdown / other box */
function currentPlant() {
  return $('fPlantSel').value === PLANT_OTHER
    ? $('fPlantOther').value.trim()
    : $('fPlantSel').value;
}
/* restore dropdown state for a given plant name (edit / repeat) */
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
}

function setSize(s) {
  draftSize = s || '';
  document.querySelectorAll('#segSize button').forEach(x =>
    x.classList.toggle('active', x.dataset.size === draftSize));
}

function updateMethodVisibility() {
  $('methodWrap').hidden = (formKind === 'native');
}

function resetForm() {
  editingId = null;
  photoData = null;
  formKind = 'invasive';
  $('formTitle').textContent = 'New work record';
  $('recordForm').reset();
  $('fDatetime').value = todayForInput();
  $('fPlantSel').hidden = false;
  $('fPlantSel').value = DEFAULT_PLANT;
  $('fPlantOther').value = '';
  $('plantOtherWrap').hidden = true;
  $('kindChip').hidden = true;
  $('nativeSection').open = false;
  updateMethodVisibility();
  $('photoImg').src = '';
  $('photoPreview').hidden = true;
  $('btnCancelEdit').hidden = true;
  draftLoc = { lat: null, lon: null, acc: null, src: 'none' };
  setSize('');
  showLocStatus();
}

function setNativeKind(name) {
  formKind = 'native';
  $('fPlantSel').hidden = true;
  $('plantOtherWrap').hidden = true;
  $('kindChipName').textContent = name;
  $('kindChip').hidden = false;
  $('nativeSection').open = false;
  updateMethodVisibility();
}
function clearNativeKind() {
  formKind = 'invasive';
  $('kindChip').hidden = true;
  $('fPlantSel').hidden = false;
  syncPlantOtherVisibility();
  updateMethodVisibility();
}

function showLocStatus() {
  const { lat, lon, acc, src } = draftLoc;
  if (lat == null) {
    $('locStatus').innerHTML = 'No location yet — tap 📍 Use GPS or 🗺️ Pick on map. Required before saving.';
    return;
  }
  const c = lat.toFixed(6) + ', ' + lon.toFixed(6);
  const s = src === 'gps' ? `📍 GPS · ${c} (±${acc} m)`
    : src === 'map' ? `🗺️ Picked on map · ${c}` : `📌 ${c}`;
  $('locStatus').innerHTML =
    `${s}<button type="button" id="btnClearLoc" style="float:right;background:none;` +
    `border:1px solid var(--line);border-radius:8px;min-height:36px;padding:2px 10px;` +
    `font-weight:700;color:var(--danger)">✕ Clear</button>`;
}

function setDraftLoc(lat, lon, acc, src) {
  draftLoc = { lat: +lat, lon: +lon, acc: acc ?? null, src };
  showLocStatus();
}

function useGPS() {
  if (!('geolocation' in navigator)) { toast('Location not supported in this browser.'); return; }
  if (!window.isSecureContext) {
    toast('GPS needs a secure (HTTPS) page — pick on the map instead for now.');
    return;
  }
  $('btnGPS').disabled = true; $('btnGPS').textContent = 'Locating…';
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      $('btnGPS').disabled = false; $('btnGPS').textContent = '📍 Use GPS';
      setDraftLoc(pos.coords.latitude, pos.coords.longitude, Math.round(pos.coords.accuracy), 'gps');
      toast('Location captured.');
    },
    (err) => {
      $('btnGPS').disabled = false; $('btnGPS').textContent = '📍 Use GPS';
      toast('Could not get GPS: ' + err.message);
    },
    { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
  );
}

function onPhotoPicked(e) {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  resizeImage(file, 1600, 0.72)
    .then(url => { photoData = url; $('photoImg').src = url; $('photoPreview').hidden = false; })
    .catch(() => toast('Could not read that photo.'))
    .finally(() => { e.target.value = ''; });
}
function clearPhoto() {
  photoData = null; $('photoImg').src = ''; $('photoPreview').hidden = true;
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

function repeatLast() {
  const last = [...records].sort((a, b) =>
    (b.datetime || '').localeCompare(a.datetime || ''))[0];
  if (!last) { toast('No previous record yet.'); return; }
  resetForm();
  if (last.kind === 'native') setNativeKind(last.plant);
  else setPlant(last.plant);
  $('fMethod').value = last.method || METHODS[0];
  setSize(last.size || '');
  $('fAmount').value = last.amount != null ? last.amount : '';
  $('fUnit').value = last.unit || UNITS[0];
  $('fFollowup').checked = !!last.followup;
  $('fRemoved').checked = !!last.removed;
  $('fFirewood').checked = !!last.firewood;
  /* notes and photo intentionally not copied; date is fresh */
  toast('Copied from your last record — getting fresh GPS…');
  useGPS();
}

async function saveRecord(e) {
  e.preventDefault();
  const plant = currentPlant();
  const datetime = $('fDatetime').value;
  if (!plant) {
    toast('Please choose a plant, or type the species under “Other”.');
    return;
  }
  if (!datetime) { toast('Please set the date.'); return; }
  if (draftLoc.lat == null || draftLoc.lon == null) {
    toast('A location is required — tap 📍 Use GPS or 🗺️ Pick on map.');
    return;
  }

  const amountTxt = $('fAmount').value.trim();
  const existing = editingId ? records.find(r => r.id === editingId) : null;
  const rec = {
    id: editingId || uid(),
    kind: formKind,
    plant, datetime,
    method: formKind === 'native' ? '' : $('fMethod').value,
    size: draftSize || '',
    amount: amountTxt ? Number(amountTxt) : null,
    unit: amountTxt ? $('fUnit').value : '',
    lat: draftLoc.lat,
    lon: draftLoc.lon,
    acc: draftLoc.acc,
    locSrc: draftLoc.src,
    notes: $('fNotes').value.trim(),
    followup: $('fFollowup').checked,
    removed: $('fRemoved').checked,
    firewood: $('fFirewood').checked,
    photo: photoData,
    createdAt: existing ? existing.createdAt : new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  try {
    await dbPut(rec);
    toast('✓ Saved on this device');
    resetForm();
    await refresh();
    showTab('list');
  } catch (err) {
    toast('Save failed: ' + err);
  }
}

/* ---------- List, filters, view / edit / delete ---------- */
function filteredRecords() {
  return records
    .filter(r => {
      const kind = r.kind || 'invasive';
      if (fKind !== 'all' && kind !== fKind) return false;
      if (fFollowupOnly && !r.followup) return false;
      if (!fSearch) return true;
      return `${r.plant} ${r.method} ${r.size || ''} ${r.notes}`.toLowerCase().includes(fSearch);
    })
    .sort((a, b) => (b.datetime || '').localeCompare(a.datetime || '') ||
                    (b.createdAt || '').localeCompare(a.createdAt || ''));
}
function kindBadge(r) {
  return (r.kind === 'native') ? '<span class="badge native">🌳 Native</span>' : '';
}
function flagBadges(r) {
  let out = '';
  if (r.followup) out += '<span class="badge follow">Follow-up</span>';
  if (r.removed) out += '<span class="badge removed">Removed</span>';
  if (r.firewood) out += '<span class="badge fire">🔥 Fire-wood</span>';
  return out;
}
function locBadge(r) {
  if (r.lat == null) return '<span class="badge noloc">No location</span>';
  const src = r.locSrc === 'gps' ? `±${r.acc ?? '?'} m` : (r.locSrc === 'map' ? 'map' : 'set');
  return `<span class="badge loc">📍 ${esc(src)}</span>`;
}
function renderList() {
  const items = filteredRecords();
  $('listCount').textContent = `${items.length} of ${records.length} record(s), newest first`;
  if (!items.length) {
    $('recordList').innerHTML =
      '<p class="empty">No records match. Add your first entry from the “Add” tab.</p>';
    return;
  }
  $('recordList').innerHTML = items.map(r => `
    <div class="rec" data-id="${r.id}">
      <div class="rec-main" data-act="view">
        <div class="rec-title">${esc(r.plant)}
          ${kindBadge(r)} ${flagBadges(r)}
          ${r.photo ? '<span class="badge">📷</span>' : ''}
        </div>
        <div class="rec-sub">${esc(fmtDT(r.datetime))} · ${esc(r.method || '—')}
          ${r.size ? '· ' + esc(r.size) : ''} ${locBadge(r)}</div>
        ${r.notes ? `<div class="rec-notes">${esc(r.notes)}</div>` : ''}
      </div>
      <div class="rec-actions">
        <button type="button" data-act="view">View</button>
        <button type="button" data-act="edit">Edit</button>
        <button type="button" data-act="del" class="danger">Delete</button>
      </div>
    </div>`).join('');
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
  if (r.followup) f.push('Follow-up needed');
  if (r.removed) f.push('Removed');
  if (r.firewood) f.push('Fire-wood');
  return f.length ? esc(f.join(', ')) : '—';
}
function viewRecord(id) {
  const r = records.find(x => x.id === id);
  if (!r) return;
  $('modalBody').innerHTML = `
    <h3>${esc(r.plant)} ${kindBadge(r)} ${flagBadges(r)}</h3>
    <table class="detail">
      <tr><th>Type</th><td>${r.kind === 'native' ? '🌳 Native tree' : '🌾 Invasive plant'}</td></tr>
      <tr><th>Date</th><td>${esc(fmtDT(r.datetime))}</td></tr>
      <tr><th>Method</th><td>${esc(r.method || '—')}</td></tr>
      <tr><th>Size</th><td>${r.size ? esc(r.size) : '—'}</td></tr>
      <tr><th>Area / quantity</th><td>${r.amount != null ? esc(`${r.amount} ${r.unit}`) : '—'}</td></tr>
      <tr><th>Location</th><td>${r.lat == null ? 'None saved'
        : `${r.lat}, ${r.lon}${r.locSrc === 'gps' ? ` (±${r.acc} m)` : ''}`}</td></tr>
      <tr><th>Flags</th><td>${flagText(r)}</td></tr>
      <tr><th>Notes</th><td>${r.notes ? esc(r.notes) : '—'}</td></tr>
    </table>
    ${r.photo ? `<img class="detail-photo" src="${r.photo}" alt="Photo">` : ''}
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
  resetForm();          // clear everything first (it nulls editingId)
  editingId = r.id;     // set AFTER resetForm so saving updates, not duplicates
  closeModal();
  $('formTitle').textContent = 'Edit record';
  if (r.kind === 'native') setNativeKind(r.plant);
  else setPlant(r.plant);
  /* old records may carry a time — a date input only accepts YYYY-MM-DD */
  $('fDatetime').value = (r.datetime || '').slice(0, 10);
  $('fMethod').value = r.method || METHODS[0];
  setSize(r.size || '');
  $('fAmount').value = r.amount != null ? r.amount : '';
  $('fUnit').value = r.unit || UNITS[0];
  $('fNotes').value = r.notes || '';
  $('fFollowup').checked = !!r.followup;
  $('fRemoved').checked = !!r.removed;
  $('fFirewood').checked = !!r.firewood;
  photoData = r.photo || null;
  if (photoData) { $('photoImg').src = photoData; $('photoPreview').hidden = false; }
  else { $('photoImg').src = ''; $('photoPreview').hidden = true; }
  draftLoc = {
    lat: r.lat, lon: r.lon, acc: r.acc ?? null,
    src: r.locSrc || (r.lat != null ? 'map' : 'none')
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

/* ---------- Map, markers, pick-on-map ---------- */
function ensureMap() {
  if (map) return;
  map = L.map('map').setView([MAP_DEFAULT.lat, MAP_DEFAULT.lon], MAP_DEFAULT.zoom);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
  }).addTo(map);
  markerLayer = L.layerGroup().addTo(map);
  map.on('click', onMapClick);
  renderMapMarkers();
}
function renderMapMarkers() {
  if (!map) return;
  markerLayer.clearLayers();
  const withLoc = records.filter(r => r.lat != null && r.lon != null);
  for (const r of withLoc) {
    const native = r.kind === 'native';
    const color = native ? '#1565c0' : (r.followup ? '#d84315' : '#2e7d32');
    const fill = native ? '#64b5f6' : (r.followup ? '#ff8a65' : '#81c784');
    L.circleMarker([r.lat, r.lon], {
      radius: 9, weight: 2, color, fillColor: fill, fillOpacity: 0.9
    }).addTo(markerLayer).bindPopup(popupHTML(r), { maxWidth: 260 });
  }
  const n = records.length - withLoc.length;
  const el = $('mapNoLoc');
  el.textContent = n ? `${n} old record(s) have no location yet` : '';
  el.hidden = !n;
}
function popupHTML(r) {
  return `<div class="popup">
    <strong>${esc(r.plant)}</strong>${r.kind === 'native' ? ' 🌳' : ''}<br>
    ${esc(fmtDT(r.datetime))}<br>
    ${esc(r.method || '')}${r.size ? ' · ' + esc(r.size) : ''}${r.amount != null ? ' · ' + esc(`${r.amount} ${r.unit}`) : ''}<br>
    ${r.notes ? esc(r.notes) + '<br>' : ''}
    <button type="button" onclick="viewRecord('${r.id}')">View</button>
    <button type="button" onclick="editRecord('${r.id}')">Edit</button>
  </div>`;
}

function pickOnMap() {
  pickMode = true;
  showTab('map');
  $('pickBar').hidden = false;
  if (draftLoc.lat != null) map.setView([draftLoc.lat, draftLoc.lon], Math.max(map.getZoom(), 16));
  toast('Tap the map where the work happened.');
}
function onMapClick(e) {
  if (!pickMode) return;
  if (!pickMarker) pickMarker = L.marker(e.latlng, { draggable: true }).addTo(map);
  else pickMarker.setLatLng(e.latlng);
  pickMarker.bindPopup('Drag to adjust, then tap “Use this location”.').openPopup();
}
function confirmPick() {
  if (!pickMarker) { toast('Tap the map first.'); return; }
  const p = pickMarker.getLatLng();
  setDraftLoc(p.lat, p.lng, null, 'map');
  cancelPick();
  showTab('add');
}
function cancelPick() {
  pickMode = false;
  $('pickBar').hidden = true;
  if (pickMarker) { map.removeLayer(pickMarker); pickMarker = null; }
}
function locateOnMap() {
  if (!window.isSecureContext) { toast('GPS needs HTTPS — see the testing notes.'); return; }
  if (!('geolocation' in navigator)) { toast('Location not supported.'); return; }
  toast('Locating…');
  navigator.geolocation.getCurrentPosition(
    pos => map.setView([pos.coords.latitude, pos.coords.longitude], 17),
    err => toast('Could not get GPS: ' + err.message),
    { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
  );
}

/* ---------- GeoJSON / CSV export, cloud backup, restore ---------- */
const recordsWithCoords = () => records.filter(r => r.lat != null && r.lon != null);

function buildGeoJSON() {
  return {
    type: 'FeatureCollection',
    name: 'invasive_natives_work',
    features: recordsWithCoords().map(r => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [r.lon, r.lat] },
      properties: {
        id: r.id,
        kind: r.kind || 'invasive',
        plant: r.plant, datetime: r.datetime, method: r.method,
        size: r.size || '',
        amount: r.amount, unit: r.unit,
        followup_needed: !!r.followup,
        removed: !!r.removed,
        firewood: !!r.firewood,
        accuracy_m: r.acc, location_source: r.locSrc,
        notes: r.notes, has_photo: !!r.photo,
        created_at: r.createdAt, updated_at: r.updatedAt
      }
    }))
  };
}
function exportGeoJSON() {
  if (!records.length) { toast('Nothing to export yet.'); return; }
  const skipped = records.length - recordsWithCoords().length;
  download(`invasive-natives-${fileStamp()}.geojson`,
    JSON.stringify(buildGeoJSON(), null, 2), 'application/geo+json');
  toast(`GeoJSON exported${skipped ? ` — ${skipped} record(s) without location were skipped` : ''}.`);
}

const csvCell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
function exportCSV() {
  if (!records.length) { toast('Nothing to export yet.'); return; }
  const head = ['id', 'kind', 'plant', 'datetime', 'method', 'size', 'amount', 'unit',
    'latitude', 'longitude', 'accuracy_m', 'location_source',
    'followup_needed', 'removed', 'firewood', 'notes', 'has_photo',
    'created_at', 'updated_at'];
  const rows = records.map(r => [
    r.id, r.kind || 'invasive', r.plant, r.datetime, r.method, r.size || '',
    r.amount, r.unit, r.lat ?? '', r.lon ?? '', r.acc ?? '', r.locSrc ?? '',
    r.followup ? 'yes' : 'no', r.removed ? 'yes' : 'no', r.firewood ? 'yes' : 'no',
    r.notes, r.photo ? 'yes' : 'no', r.createdAt, r.updatedAt
  ].map(csvCell).join(','));
  download(`invasive-natives-${fileStamp()}.csv`,
    '\uFEFF' + [head.map(csvCell).join(','), ...rows].join('\r\n'), 'text/csv');
  toast('CSV exported.');
}

function backupText() {
  return JSON.stringify({
    app: 'invasive-natives-logger', exported_at: new Date().toISOString(), records
  });
}
async function saveToCloud() {
  if (!records.length) { toast('Nothing to back up yet.'); return; }
  const name = `invasive-natives-backup-${fileStamp()}.json`;
  const text = backupText();
  if (navigator.canShare && navigator.share) {
    try {
      const file = new File([text], name, { type: 'application/json' });
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: 'Invasive and Natives Logger backup' });
        toast('Backup handed to the share sheet — choose iCloud Drive, Koofr or Drime.');
        return;
      }
    } catch (err) {
      if (err && err.name === 'AbortError') return;
      /* fall through to the save dialog */
    }
  }
  download(name, text, 'application/json');
  toast('Backup saved — place it in your iCloud / Koofr / Drime folder to sync.');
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
    const clean = { ...r, kind: r.kind === 'native' ? 'native' : 'invasive',
                    updatedAt: new Date().toISOString() };
    await dbPut(clean);
    exists ? updated++ : added++;
  }
  await refresh();
  toast(`Restore complete: ${added} added, ${updated} updated.`);
}
function updateExportStats() {
  $('exportStats').textContent =
    `${records.length} record(s) on this device · ${recordsWithCoords().length} with coordinates`;
}