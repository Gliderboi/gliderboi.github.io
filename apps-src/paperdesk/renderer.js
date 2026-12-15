import * as pdfjsLib from './lib/pdf.mjs';
pdfjsLib.GlobalWorkerOptions.workerSrc = new URL('./lib/pdf.worker.mjs', import.meta.url).href;

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const api = window.station;

// ---------------- Constants ----------------
const PAPERS = {
  A4: [210, 297, 'A4'],
  Letter: [215.9, 279.4, 'Letter'],
  Legal: [215.9, 355.6, 'Legal'],
  A3: [297, 420, 'A3'],
  A5: [148, 210, 'A5'],
  Tabloid: [279.4, 431.8, 'Tabloid'],
  '4x6': [101.6, 152.4, { width: 101600, height: 152400 }],
  '5x7': [127, 177.8, { width: 127000, height: 177800 }],
};

const DEFAULTS = {
  printer: '', copies: 1, range: 'all', rangeText: '', paper: 'A4', orientation: 'auto', color: 'color',
  duplex: 'off', flip: 'auto', booklet: false, perSheet: '1', fit: 'max', margin: '3', quality: '220',
  autoRotate: true, reverseBacks: false, rotateBacks: false, collate: true, trim: true, skipHF: true, view: 'single',
  v: 2,
};
let S = { ...DEFAULTS };
// Load saved settings from settings.json (fall back to older browser-storage copy once)
try {
  let saved = api.loadSettings();
  if (!saved || !Object.keys(saved).length) saved = JSON.parse(localStorage.getItem('ps-settings') || '{}');
  for (const k of Object.keys(DEFAULTS)) if (k in saved) S[k] = saved[k];
  if (saved.v !== 2) { S.fit = 'max'; S.skipHF = true; S.v = 2; } // one-time upgrade to the fuller-page defaults
} catch {}
if (!['contain', 'max', 'cover'].includes(S.fit)) S.fit = 'max';
if (!['0', '3', '8'].includes(S.margin)) S.margin = '3';
if (S.trim === undefined) S.trim = true;
S.copies = 1; S.range = 'all'; S.rangeText = '';
let saveTimer;
const save = () => {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { const { copies, range, rangeText, ...keep } = S; try { api.saveSettings(keep); } catch {} }, 200);
};
window.addEventListener('beforeunload', () => { clearTimeout(saveTimer); const { copies, range, rangeText, ...keep } = S; try { api.saveSettings(keep); } catch {} });

// ---------------- Documents ----------------
let docs = [];
let nextId = 1;

async function addFiles(fileList) {
  const files = [...fileList];
  let added = 0;
  for (const file of files) {
    const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
    const isImg = file.type.startsWith('image/') || /\.(jpe?g|png|webp|gif|bmp|avif)$/i.test(file.name);
    try {
      if (isPdf) {
        const data = new Uint8Array(await file.arrayBuffer());
        const pdf = await pdfjsLib.getDocument({ data }).promise;
        const doc = { id: nextId++, name: file.name, kind: 'pdf', pdf, pages: [] };
        for (let i = 0; i < pdf.numPages; i++) {
          const pg = await pdf.getPage(i + 1);
          const vp = pg.getViewport({ scale: 1 });
          doc.pages.push({ doc, idx: i, w: vp.width, h: vp.height });
        }
        await computeTrim(doc);
        docs.push(doc); added++;
      } else if (isImg) {
        const url = URL.createObjectURL(file);
        const img = new Image();
        img.src = url;
        await img.decode();
        const doc = { id: nextId++, name: file.name, kind: 'image', img, pages: [] };
        doc.pages.push({ doc, idx: 0, w: img.naturalWidth, h: img.naturalHeight });
        docs.push(doc); added++;
      } else {
        toast(`Can't open ${file.name}`, 'warn');
      }
    } catch (e) {
      console.error(e);
      toast(`Couldn't read ${file.name}`, 'warn');
    }
  }
  if (added) { renderDocs(); refresh(); }
}

function allPages() { return docs.flatMap((d) => d.pages); }

// ---------------- Auto-trim (remove the PDF's own white borders) ----------------
// One crop box per document (union of all pages) so text size stays the same on every page.
// Two boxes are kept: `trim` (everything with ink) and `trimBody` (same, but ignoring a
// header band at the very top and a footer band at the very bottom, e.g. page numbers).
async function computeTrim(doc) {
  if (doc.kind !== 'pdf') return;
  const full = { x0: 1, y0: 1, x1: 0, y1: 0 };
  const body = { x0: 1, y0: 1, x1: 0, y1: 0 };
  const grow = (b, a0, a1, c0, c1) => { b.x0 = Math.min(b.x0, a0); b.x1 = Math.max(b.x1, a1); b.y0 = Math.min(b.y0, c0); b.y1 = Math.max(b.y1, c1); };

  // Sample at most 40 pages spread through the document (big PDFs stay fast).
  const N = doc.pages.length;
  const pick = N <= 40 ? doc.pages : Array.from({ length: 40 }, (_, i) => doc.pages[Math.round((i * (N - 1)) / 39)]);

  for (const src of pick) {
    const page = await doc.pdf.getPage(src.idx + 1);
    const vp1 = page.getViewport({ scale: 1 });
    const vp = page.getViewport({ scale: 500 / Math.max(vp1.width, vp1.height) });
    const c = document.createElement('canvas');
    const W = (c.width = Math.round(vp.width)), H = (c.height = Math.round(vp.height));
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
    await page.render({ canvasContext: ctx, viewport: vp }).promise;
    const d = ctx.getImageData(0, 0, W, H).data;
    const ink = new Uint8Array(W * H);
    const rowInk = new Uint32Array(H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      if (d[i] < 235 || d[i + 1] < 235 || d[i + 2] < 235) { ink[y * W + x] = 1; rowInk[y]++; }
    }
    let top = 0; while (top < H && !rowInk[top]) top++;
    if (top >= H) continue; // blank page
    let bot = H - 1; while (!rowInk[bot]) bot--;

    // Header: ink that ends within the top 14% and is followed by a clear gap (>= 1.8% of height).
    const gap = Math.max(4, Math.round(H * 0.018)), zone = H * 0.14;
    const skipBand = (from, dir) => {
      let y = from, run = 0;
      while (y >= 0 && y < H && Math.abs(y - from) < zone) {
        if (rowInk[y]) run = 0; else if (++run >= gap) {
          let k = y; while (k >= 0 && k < H && !rowInk[k]) k += dir; // next ink after the gap
          return k >= 0 && k < H ? k : from;
        }
        y += dir;
      }
      return from;
    };
    const bTop = skipBand(top, 1);
    const bBot = skipBand(bot, -1);

    const cols = (y0, y1) => {
      let a = W, b = -1;
      for (let y = y0; y <= y1; y++) if (rowInk[y]) for (let x = 0; x < W; x++) if (ink[y * W + x]) { if (x < a) a = x; if (x > b) b = x; }
      return [a, b];
    };
    const [fa, fb] = cols(top, bot);
    grow(full, fa / W, (fb + 1) / W, top / H, (bot + 1) / H);
    if (bBot > bTop) {
      const [ba, bb] = cols(bTop, bBot);
      if (bb >= 0) grow(body, ba / W, (bb + 1) / W, bTop / H, (bBot + 1) / H);
    }
  }
  const finish = (b) => {
    if (b.x1 <= b.x0 || b.y1 <= b.y0) return null;
    const pad = 0.008;
    return { x0: Math.max(0, b.x0 - pad), y0: Math.max(0, b.y0 - pad), x1: Math.min(1, b.x1 + pad), y1: Math.min(1, b.y1 + pad) };
  };
  doc.trim = finish(full);
  doc.trimBody = finish(body) || doc.trim;
}

function trimOf(src) {
  if (!S.trim) return null;
  return (S.skipHF ? src.doc.trimBody : src.doc.trim) || null;
}
function dims(src) {
  const t = trimOf(src);
  return t ? { w: src.w * (t.x1 - t.x0), h: src.h * (t.y1 - t.y0) } : { w: src.w, h: src.h };
}

// ---------------- Rendering ----------------
async function rasterize(src, longPx) {
  let c = document.createElement('canvas');
  const ctx = c.getContext('2d');
  if (src.doc.kind === 'pdf') {
    const page = await src.doc.pdf.getPage(src.idx + 1);
    const vp1 = page.getViewport({ scale: 1 });
    const t = trimOf(src);
    const fw = t ? t.x1 - t.x0 : 1, fh = t ? t.y1 - t.y0 : 1;
    const scale = Math.min(longPx / Math.max(vp1.width * fw, vp1.height * fh), 8);
    const vp = page.getViewport({ scale });
    c.width = Math.max(1, Math.round(vp.width));
    c.height = Math.max(1, Math.round(vp.height));
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, c.width, c.height);
    await page.render({ canvasContext: ctx, viewport: vp }).promise;
    if (t) {
      const sx = Math.round(t.x0 * c.width), sy = Math.round(t.y0 * c.height);
      const sw = Math.max(1, Math.round(fw * c.width)), sh = Math.max(1, Math.round(fh * c.height));
      const cc = document.createElement('canvas');
      cc.width = sw; cc.height = sh;
      cc.getContext('2d').drawImage(c, sx, sy, sw, sh, 0, 0, sw, sh);
      c = cc;
    }
  } else {
    const { img } = src.doc;
    const scale = Math.min(1, longPx / Math.max(img.naturalWidth, img.naturalHeight));
    c.width = Math.max(1, Math.round(img.naturalWidth * scale));
    c.height = Math.max(1, Math.round(img.naturalHeight * scale));
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, c.width, c.height);
  }
  return c;
}

function needsRotate(src, slotW, slotH) {
  // Only photos get turned sideways; documents keep their reading direction.
  if (!S.autoRotate || src.doc.kind === 'pdf') return false;
  const { w, h } = dims(src);
  const a = w / h;
  if (Math.abs(a - 1) < 0.04) return false;
  return (w > h) !== (slotW > slotH);
}

const previewCache = new Map();
async function slotImage(src, slotW, slotH, dpi, cache) {
  const rot = needsRotate(src, slotW, slotH);
  const t = trimOf(src);
  const key = `${src.doc.id}:${src.idx}:${slotW.toFixed(1)}x${slotH.toFixed(1)}:${rot}:${dpi}:${t ? t.x0 + ',' + t.y0 : ''}:${S.fit}`;
  if (cache && cache.has(key)) return cache.get(key);
  const longPx = (Math.max(slotW, slotH) / 25.4) * dpi;
  let c = await rasterize(src, longPx);
  if (rot) {
    const r = document.createElement('canvas');
    r.width = c.height; r.height = c.width;
    const x = r.getContext('2d');
    x.translate(r.width, 0);
    x.rotate(Math.PI / 2);
    x.drawImage(c, 0, 0);
    c = r;
  }
  if (S.fit === 'max') {
    // "Max": reshape the content toward the paper's shape (at most 10% stretch, invisible on text)
    // so it fills the whole sheet instead of leaving white strips.
    const ratio = (c.width / c.height) / (slotW / slotH);
    const s = Math.min(1.1, Math.max(1 / 1.1, ratio));
    if (Math.abs(s - 1) > 0.002) {
      const r = document.createElement('canvas');
      r.width = c.width; r.height = Math.round(c.height * s);
      const x = r.getContext('2d');
      x.imageSmoothingQuality = 'high';
      x.drawImage(c, 0, 0, r.width, r.height);
      c = r;
    }
  }
  const url = c.toDataURL('image/jpeg', 0.93);
  if (cache) cache.set(key, url);
  return url;
}

// ---------------- Page range ----------------
function parseRange(text, total) {
  const out = [];
  const parts = text.split(/[,;]+/).map((s) => s.trim()).filter(Boolean);
  if (!parts.length) return null;
  for (const p of parts) {
    const m = p.match(/^(\d+)?\s*(?:-\s*(\d+)?)?$/);
    if (!m || (!m[1] && !m[2] && !p.includes('-'))) return null;
    const isRange = p.includes('-');
    const a = m[1] ? +m[1] : 1;
    const b = isRange ? (m[2] ? +m[2] : total) : a;
    if (a < 1 || b < a) return null;
    for (let i = a; i <= Math.min(b, total); i++) out.push(i - 1);
  }
  return out;
}

function selectedPages() {
  const pages = allPages();
  if (S.range !== 'custom') return pages;
  const idx = parseRange(S.rangeText, pages.length);
  $('#rangeText').classList.toggle('bad', S.rangeText.trim() !== '' && !idx);
  if (!idx) return S.rangeText.trim() ? [] : pages;
  return idx.map((i) => pages[i]);
}

// ---------------- Layout / imposition ----------------
function computeLayout() {
  const pages = selectedPages();
  if (!pages.length) return null;
  const per = S.booklet ? 2 : +S.perSheet;
  const [pw, ph, pageSize] = PAPERS[S.paper];
  let landscape;
  if (S.booklet) landscape = true;
  else if (S.orientation === 'auto') landscape = per === 2 ? true : per === 4 ? false : dims(pages[0]).w > dims(pages[0]).h;
  else landscape = S.orientation === 'landscape';
  if (S.booklet && S.orientation === 'portrait') landscape = true;

  const paperW = landscape ? Math.max(pw, ph) : Math.min(pw, ph);
  const paperH = landscape ? Math.min(pw, ph) : Math.max(pw, ph);
  let cols = 1, rows = 1;
  if (per === 2) { if (paperW >= paperH) cols = 2; else rows = 2; }
  if (per === 4) { cols = 2; rows = 2; }
  const margin = +S.margin;
  const gutter = S.booklet ? margin * 2 : per > 1 ? 4 : 0;
  const slotW = (paperW - 2 * margin - (cols - 1) * gutter) / cols;
  const slotH = (paperH - 2 * margin - (rows - 1) * gutter) / rows;

  const sides = [];
  if (S.booklet) {
    const n = Math.ceil(pages.length / 4) * 4;
    const p = [...pages, ...Array(n - pages.length).fill(null)];
    for (let s = 0; s < n / 4; s++) {
      sides.push({ slots: [p[n - 1 - 2 * s], p[2 * s]] });
      sides.push({ slots: [p[2 * s + 1], p[n - 2 - 2 * s]] });
    }
  } else {
    for (let i = 0; i < pages.length; i += per) {
      const slots = pages.slice(i, i + per);
      while (slots.length < per) slots.push(null);
      sides.push({ slots });
    }
  }
  return { pages, sides, per, paperW, paperH, pageSize, landscape, cols, rows, margin, gutter, slotW, slotH };
}

function twoSided() { return S.duplex !== 'off'; }

function splitManual(L) {
  const copies = Math.max(1, +S.copies || 1);
  const base = [...L.sides];
  if (base.length % 2) base.push({ slots: Array(L.per).fill(null), blank: true });
  const all = [];
  for (let c = 0; c < copies; c++) all.push(...base);
  const fronts = all.filter((_, i) => i % 2 === 0);
  let backs = all.filter((_, i) => i % 2 === 1).map((s) => ({ ...s, rot: S.rotateBacks }));
  if (S.reverseBacks) backs.reverse();
  else if (backs.length && backs[backs.length - 1].blank) backs.pop(); // trailing blank back: nothing to print
  return { fronts, backs, sheets: fronts.length };
}

function sheetCount(L) {
  if (!L) return 0;
  return twoSided() ? Math.ceil(L.sides.length / 2) : L.sides.length;
}

// ---------------- Docs sidebar ----------------
async function renderDocs() {
  const list = $('#docList');
  list.innerHTML = '';
  for (const d of docs) {
    const el = document.createElement('div');
    el.className = 'doc';
    el.innerHTML = `
      <img class="thumb" alt="">
      <div class="meta">
        <div class="name"></div>
        <div class="info"><svg class="ic"><use href="#i-${d.kind === 'pdf' ? 'doc' : 'photo'}"/></svg>
          ${d.kind === 'pdf' ? `${d.pages.length} page${d.pages.length > 1 ? 's' : ''}` : `${d.pages[0].w}×${d.pages[0].h}`}</div>
      </div>
      <button class="icon-btn rm" title="Remove"><svg class="ic"><use href="#i-x"/></svg></button>`;
    el.querySelector('.name').textContent = d.name;
    el.querySelector('.rm').onclick = () => { docs = docs.filter((x) => x !== d); renderDocs(); refresh(); };
    list.appendChild(el);
    if (!d.thumb) d.thumb = (await rasterize(d.pages[0], 120)).toDataURL('image/jpeg', 0.85);
    el.querySelector('.thumb').src = d.thumb;
  }
}

// ---------------- Preview ----------------
let previewToken = 0;
let previewTimer;
function schedulePreview() { clearTimeout(previewTimer); previewTimer = setTimeout(renderPreview, 80); }

function paperEl(L, side, extra = '') {
  const el = document.createElement('div');
  el.className = 'paper-prev' + (S.color === 'mono' ? ' gray' : '') + extra;
  el.style.aspectRatio = `${L.paperW} / ${L.paperH}`;
  el.style.padding = `${(L.margin / L.paperW) * 100}%`;
  el.style.gap = L.per > 1 && !S.booklet ? '3px' : '0';
  el.style.gridTemplateColumns = `repeat(${L.cols}, 1fr)`;
  el.style.gridTemplateRows = `repeat(${L.rows}, 1fr)`;
  const imgs = [];
  for (const src of side.slots) {
    const s = document.createElement('div');
    s.className = 'slot';
    if (src) {
      const img = document.createElement('img');
      img.style.objectFit = S.fit === 'cover' ? 'cover' : 'contain';
      s.appendChild(img);
      imgs.push([img, src]);
    }
    el.appendChild(s);
  }
  if (S.booklet) { const f = document.createElement('div'); f.className = 'fold'; el.appendChild(f); }
  return { el, imgs };
}

async function renderPreview() {
  const token = ++previewToken;
  const L = computeLayout();
  const hasDocs = docs.length > 0;
  $('#empty').hidden = hasDocs;
  $('#preview').hidden = !hasDocs;
  updateInfo(L);
  const box = $('#sheets');
  box.innerHTML = '';
  if (!L) {
    if (hasDocs) box.innerHTML = '<div class="more">No pages match that range.</div>';
    return;
  }

  const pair = twoSided();
  box.style.gridTemplateColumns = pair ? 'repeat(auto-fill, minmax(280px, 1fr))' : 'repeat(auto-fill, minmax(170px, 1fr))';
  $('#previewTitle').textContent = S.booklet ? 'Booklet Preview' : 'Preview';
  const sheets = sheetCount(L);
  $('#previewSub').textContent = `${L.pages.length} page${L.pages.length > 1 ? 's' : ''} → ${sheets} sheet${sheets > 1 ? 's' : ''}${S.booklet ? ' · fold in half & staple' : ''}`;

  const single = S.view !== 'grid';
  $('#single').hidden = !single;
  box.hidden = single;
  if (single) return renderSingle(L, pair, sheets, token);

  const MAX = 60;
  const queue = [];
  const dpi = Math.max(24, Math.min(96, 300 / (Math.max(L.slotW, L.slotH) / 25.4)));
  if (pair) {
    for (let i = 0, n = 0; i < L.sides.length && n < MAX; i += 2, n++) {
      const card = document.createElement('div');
      card.className = 'sheet-card';
      const row = document.createElement('div');
      row.className = 'side-pair';
      const f = paperEl(L, L.sides[i]);
      const b = paperEl(L, L.sides[i + 1] || { slots: Array(L.per).fill(null) });
      row.append(f.el, b.el);
      queue.push(...f.imgs, ...b.imgs);
      const lbl = document.createElement('div');
      lbl.className = 'sheet-label';
      lbl.innerHTML = `<b>Sheet ${n + 1}</b><span class="tag front">Front</span><span class="tag back">Back</span>`;
      card.append(row, lbl);
      const idx = n;
      card.onclick = () => { curSheet = idx; set('view', 'single'); };
      box.appendChild(card);
    }
  } else {
    L.sides.slice(0, MAX).forEach((side, i) => {
      const card = document.createElement('div');
      card.className = 'sheet-card';
      const p = paperEl(L, side);
      queue.push(...p.imgs);
      const lbl = document.createElement('div');
      lbl.className = 'sheet-label';
      lbl.innerHTML = `<b>Sheet ${i + 1}</b>`;
      card.append(p.el, lbl);
      card.onclick = () => { curSheet = i; set('view', 'single'); };
      box.appendChild(card);
    });
  }
  if (sheets > MAX) {
    const m = document.createElement('div');
    m.className = 'more';
    m.textContent = `+ ${sheets - MAX} more sheets`;
    box.appendChild(m);
  }
  for (const [img, src] of queue) {
    if (token !== previewToken) return;
    img.src = await slotImage(src, L.slotW, L.slotH, Math.round(dpi), previewCache);
  }
}

// Large single-sheet preview (front + back side by side when two-sided)
let curSheet = 0;
let lastSheetCount = 1;
async function renderSingle(L, pair, sheets, token) {
  lastSheetCount = sheets;
  curSheet = Math.max(0, Math.min(curSheet, sheets - 1));
  const area = $('#singleArea');
  area.innerHTML = '';
  const sides = pair
    ? [L.sides[curSheet * 2], L.sides[curSheet * 2 + 1] || { slots: Array(L.per).fill(null) }]
    : [L.sides[curSheet]];

  const gap = 28, caption = pair ? 30 : 0;
  const W = area.clientWidth - 4, H = area.clientHeight - caption - 4;
  if (W < 40 || H < 40) return;
  const ratio = L.paperW / L.paperH;
  let ph = H, pw = ph * ratio;
  if (pw * sides.length + gap * (sides.length - 1) > W) {
    pw = (W - gap * (sides.length - 1)) / sides.length;
    ph = pw / ratio;
  }
  const dpi = Math.round(Math.min(200, Math.max(60, (ph * devicePixelRatio) / (L.paperH / 25.4))) / 10) * 10;

  const queue = [];
  sides.forEach((side, k) => {
    const wrap = document.createElement('div');
    wrap.className = 'big-wrap';
    const p = paperEl(L, side);
    p.el.style.width = pw + 'px';
    p.el.style.height = ph + 'px';
    wrap.appendChild(p.el);
    if (pair) {
      const t = document.createElement('div');
      t.className = 'sheet-label';
      t.innerHTML = k === 0 ? '<span class="tag front">Front</span>' : '<span class="tag back">Back</span>';
      wrap.appendChild(t);
    }
    area.appendChild(wrap);
    queue.push(...p.imgs);
  });

  $('#sheetPos').textContent = `Sheet ${curSheet + 1} of ${sheets}`;
  $('#prevSheet').disabled = curSheet === 0;
  $('#nextSheet').disabled = curSheet >= sheets - 1;

  for (const [img, src] of queue) {
    if (token !== previewToken) return;
    img.src = await slotImage(src, L.slotW, L.slotH, dpi, previewCache);
  }
}

function goSheet(d) {
  const n = Math.max(0, Math.min(curSheet + d, lastSheetCount - 1));
  if (n !== curSheet) { curSheet = n; renderPreview(); }
}

function updateInfo(L) {
  const total = allPages().length;
  $('#summary').textContent = docs.length
    ? `${docs.length} document${docs.length > 1 ? 's' : ''} · ${total} page${total > 1 ? 's' : ''}`
    : 'No documents';
  const btn = $('#printBtn');
  btn.disabled = !L || !S.printer;
  if (!L) { $('#printInfo').textContent = docs.length ? 'Nothing to print' : 'Add files to begin'; return; }
  const copies = Math.max(1, +S.copies || 1);
  const sheets = sheetCount(L) * copies;
  const mode = S.duplex === 'manual' ? 'Manual two-sided' : S.duplex === 'auto' ? 'Two-sided' : 'One-sided';
  $('#printInfo').innerHTML = `<b style="color:var(--text)">${sheets} sheet${sheets > 1 ? 's' : ''}</b> of paper<br>${mode}${S.booklet ? ' · Booklet' : ''}`;
}

// ---------------- Printers ----------------
let knownPrinters = null;
async function loadPrinters(manual = false) {
  const list = await api.getPrinters();
  const sel = $('#printerSelect');
  const names = list.map((p) => p.name);
  if (knownPrinters) {
    for (const n of names) if (!knownPrinters.includes(n)) toast(`Printer connected: ${n}`, 'check');
    for (const n of knownPrinters) if (!names.includes(n)) toast(`Printer removed: ${n}`, 'warn');
  }
  const changed = !knownPrinters || knownPrinters.join('|') !== names.join('|');
  knownPrinters = names;
  if (changed || manual) {
    sel.innerHTML = '';
    if (!list.length) {
      sel.innerHTML = '<option value="">No printers found</option>';
    }
    for (const p of list) {
      const o = document.createElement('option');
      o.value = p.name;
      o.textContent = p.displayName + (p.isDefault ? '  (Default)' : '');
      sel.appendChild(o);
    }
    if (!names.includes(S.printer)) S.printer = (list.find((p) => p.isDefault) || list[0] || {}).name || '';
    sel.value = S.printer;
  }
  const cur = list.find((p) => p.name === S.printer);
  const st = $('#printerStatus');
  if (!cur) st.innerHTML = `<span class="dot" style="background:var(--red)"></span>No printer connected`;
  else {
    const ok = !cur.status;
    const loc = cur.options && (cur.options['printer-location'] || cur.options.location);
    st.innerHTML = `<span class="dot" style="background:${ok ? 'var(--green)' : 'var(--orange)'}"></span>${ok ? 'Ready' : 'Busy'}${cur.isDefault ? ' · System default' : ''}${loc ? ' · ' + loc : ''} · ${list.length} printer${list.length !== 1 ? 's' : ''} found`;
  }
  if (manual) toast(`${list.length} printer${list.length !== 1 ? 's' : ''} found`, 'printer');
  updateInfo(computeLayout());
}

// ---------------- Printing ----------------
async function materialize(sides, L, dpi, onStep) {
  const cache = new Map();
  const out = [];
  for (const side of sides) {
    const slots = [];
    for (const src of side.slots) {
      slots.push(src ? await slotImage(src, L.slotW, L.slotH, dpi, cache) : null);
      onStep();
    }
    out.push({ slots, rot: !!side.rot });
  }
  return out;
}

async function sendJob(sides, L, opts) {
  const pageSize = PAPERS[S.paper][2];
  return api.print({
    deviceName: S.printer,
    sides,
    layout: {
      paperW: L.paperW, paperH: L.paperH, cols: L.cols, rows: L.rows,
      margin: L.margin, gutter: L.gutter, fit: S.fit === 'cover' ? 'cover' : 'contain', gray: S.color === 'mono',
    },
    options: {
      copies: opts.copies, collate: S.collate, color: S.color === 'color', landscape: L.landscape,
      pageSize, dpi: +S.quality, duplexMode: opts.duplexMode || 'simplex',
    },
  });
}

async function runPass(title, sides, L, copies, duplexMode) {
  const total = sides.reduce((n, s) => n + s.slots.length, 0) || 1;
  let done = 0;
  progress(title, `Rendering pages at ${S.quality} dpi…`, 0);
  const data = await materialize(sides, L, +S.quality, () => progress(title, `Rendering ${Math.min(++done, total)} of ${total}…`, done / total));
  progress(title, `Sending to ${S.printer}…`, 1);
  const res = await sendJob(data, L, { copies, duplexMode });
  if (!res.success) throw new Error(res.failureReason || 'Print failed');
}

let printing = false;
async function doPrint() {
  if (printing) return;
  const L = computeLayout();
  if (!L || !S.printer) return;
  printing = true;
  const copies = Math.max(1, +S.copies || 1);
  try {
    if (S.duplex === 'manual') {
      const { fronts, backs, sheets } = splitManual(L);
      await runPass('Printing front sides', fronts, L, 1);
      hideProgress();
      if (!backs.length) { toast('Done — all pages printed', 'check'); return; }
      const go = await askFlip(sheets);
      if (!go) { toast('Back sides cancelled', 'warn'); return; }
      await runPass('Printing back sides', backs, L, 1);
      hideProgress();
      toast(S.booklet ? 'Booklet ready — fold it in half!' : 'Done — two-sided print complete', 'check');
    } else {
      let duplexMode = 'simplex';
      if (S.duplex === 'auto') {
        duplexMode = S.flip === 'long' ? 'longEdge' : S.flip === 'short' ? 'shortEdge' : L.landscape ? 'shortEdge' : 'longEdge';
      }
      await runPass('Printing', L.sides, L, copies, duplexMode);
      hideProgress();
      toast(`Sent to ${S.printer}`, 'check');
    }
  } catch (e) {
    hideProgress();
    toast(`Print failed: ${e.message}`, 'warn');
  } finally {
    printing = false;
  }
}

function progress(title, text, frac) {
  $('#progressModal').hidden = false;
  $('#progTitle').textContent = title;
  $('#progText').textContent = text;
  $('#progBar').style.width = `${Math.round(frac * 100)}%`;
}
function hideProgress() { $('#progressModal').hidden = true; }

function askFlip(sheets) {
  return new Promise((resolve) => {
    const edge = S.booklet ? 'short' : 'long';
    $('#flipText').innerHTML = `Wait for the printer to finish all <b>${sheets} sheet${sheets > 1 ? 's' : ''}</b>. Take the stack out <b>without changing its order</b>, flip it over along the <b>${edge} edge</b>, and put it back in the paper tray. Then continue.`;
    $('#flipModal').hidden = false;
    const close = (v) => { $('#flipModal').hidden = true; $('#flipOk').onclick = $('#flipCancel').onclick = null; resolve(v); };
    $('#flipOk').onclick = () => close(true);
    $('#flipCancel').onclick = () => close(false);
  });
}

// ---------------- Toast ----------------
let toastTimer;
function toast(msg, icon = 'check') {
  const t = $('#toast');
  t.innerHTML = `<svg class="ic"><use href="#i-${icon}"/></svg><span></span>`;
  t.querySelector('span').textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2800);
}

// ---------------- UI wiring ----------------
const HINTS = {
  off: 'Prints on one side of each sheet.',
  auto: 'Your printer flips the paper by itself. Needs a printer with built-in duplex.',
  manual: 'Prints all front sides first, then asks you to flip the stack and prints the backs. Works with any printer.',
};

function syncUI() {
  $$('.seg[data-key]').forEach((seg) => {
    const k = seg.dataset.key;
    seg.querySelectorAll('button').forEach((b) => b.classList.toggle('on', String(S[k]) === b.dataset.v));
  });
  $$('input[type=checkbox][data-key]').forEach((c) => (c.checked = !!S[c.dataset.key]));
  $('[data-key=perSheet]').classList.toggle('disabled', S.booklet);
  if (S.booklet) $$('[data-key=perSheet] button').forEach((b) => b.classList.toggle('on', b.dataset.v === '2'));
  $('[data-key=orientation]').classList.toggle('disabled', S.booklet);
  $('#rangeText').hidden = S.range !== 'custom';
  $('#hfRow').hidden = !S.trim;
  $('#manualOpts').classList.toggle('show', S.duplex === 'manual');
  $('#autoOpts').classList.toggle('show', S.duplex === 'auto');
  $('#duplexHint').textContent = HINTS[S.duplex] + (S.booklet && S.duplex === 'off' ? ' Booklets need two-sided printing.' : '');
  $('#paper').value = S.paper;
  $('#copies').value = S.copies;
}

function set(key, v) {
  S[key] = v;
  if (key === 'booklet' && v && S.duplex === 'off') S.duplex = 'manual';
  save();
  syncUI();
  schedulePreview();
}

function refresh() { syncUI(); schedulePreview(); }

$$('.seg[data-key]').forEach((seg) =>
  seg.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b && !b.disabled) set(seg.dataset.key, b.dataset.v);
  })
);
$$('input[type=checkbox][data-key]').forEach((c) => c.addEventListener('change', () => set(c.dataset.key, c.checked)));
$('#paper').onchange = (e) => set('paper', e.target.value);
$('#printerSelect').onchange = (e) => { S.printer = e.target.value; save(); loadPrinters(); };
$('#refreshPrinters').onclick = () => { knownPrinters = null; loadPrinters(true); };
$('#rangeText').oninput = (e) => { S.rangeText = e.target.value; schedulePreview(); };
$('#copies').oninput = (e) => { S.copies = Math.max(1, Math.min(999, +e.target.value || 1)); updateInfo(computeLayout()); };
$$('.stepper button').forEach((b) => (b.onclick = () => { S.copies = Math.max(1, Math.min(999, (+S.copies || 1) + +b.dataset.step)); syncUI(); updateInfo(computeLayout()); }));
$('#printBtn').onclick = doPrint;
$('#clearAll').onclick = () => { docs = []; previewCache.clear(); renderDocs(); refresh(); };

const fileInput = $('#fileInput');
$('#addBtn').onclick = $('#browseBtn').onclick = () => fileInput.click();
fileInput.onchange = () => { addFiles(fileInput.files); fileInput.value = ''; };

// Drag & drop anywhere
let dragDepth = 0;
window.addEventListener('dragenter', (e) => { e.preventDefault(); dragDepth++; $('#dropOverlay').classList.add('show'); });
window.addEventListener('dragleave', (e) => { e.preventDefault(); if (--dragDepth <= 0) { dragDepth = 0; $('#dropOverlay').classList.remove('show'); } });
window.addEventListener('dragover', (e) => e.preventDefault());
window.addEventListener('drop', (e) => {
  e.preventDefault();
  dragDepth = 0;
  $('#dropOverlay').classList.remove('show');
  if (e.dataTransfer.files.length) addFiles(e.dataTransfer.files);
});

$('#prevSheet').onclick = () => goSheet(-1);
$('#nextSheet').onclick = () => goSheet(1);
let lastArea = '';
new ResizeObserver(() => {
  const a = $('#singleArea');
  const key = a.clientWidth + 'x' + a.clientHeight;
  if (key === lastArea) return;
  lastArea = key;
  if (S.view !== 'grid' && docs.length) schedulePreview();
}).observe($('#singleArea'));

// Ctrl+P / Ctrl+O / arrows
window.addEventListener('keydown', (e) => {
  if (!e.target.closest('input, select')) {
    if (e.key === 'ArrowLeft' || e.key === 'PageUp') goSheet(-1);
    if (e.key === 'ArrowRight' || e.key === 'PageDown') goSheet(1);
  }
  if (e.ctrlKey && e.key.toLowerCase() === 'p') { e.preventDefault(); doPrint(); }
  if (e.ctrlKey && e.key.toLowerCase() === 'o') { e.preventDefault(); fileInput.click(); }
});

// Window controls
$$('[data-win]').forEach((b) => (b.onclick = () => api.win(b.dataset.win)));
$('.titlebar').addEventListener('dblclick', (e) => { if (!e.target.closest('.traffic')) api.win('max'); });

// ---------------- Boot ----------------
syncUI();
renderPreview();
loadPrinters();
setInterval(() => { if (!printing) loadPrinters(); }, 5000);
