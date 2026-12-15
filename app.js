// Scroll progress + gentle hero parallax
const progressBar = document.getElementById('scrollProgress');
const heroOrbit = document.getElementById('heroOrbit');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function onScroll() {
  const y = window.scrollY;
  const max = document.documentElement.scrollHeight - window.innerHeight;
  if (progressBar && max > 0) {
    progressBar.style.width = `${Math.min(100, (y / max) * 100)}%`;
  }
  if (heroOrbit && !reducedMotion && y < 900) {
    heroOrbit.style.transform = `translateY(${y * 0.08}px)`;
  }
}
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

// Scroll reveal choreography
const reveals = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window && !reducedMotion) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add('in');
        io.unobserve(e.target);
      }
    });
  }, { threshold: 0.14 });
  reveals.forEach((el) => io.observe(el));
} else {
  reveals.forEach((el) => el.classList.add('in'));
}

// 1. DeX Bridge mode demo
document.querySelectorAll('[data-dex]').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('[data-dex]').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    const [title, sub] = btn.dataset.dex.split('|');
    document.getElementById('dexModeLabel').textContent = title;
    document.getElementById('dexModeSub').textContent = sub;
    const phone = document.getElementById('dexPhone');
    phone.style.transform = title === 'File Sync' ? 'translateX(-8px) scale(1.04)' : 'none';
  });
});

// 2. Glyde Reader demo
const readerFrame = document.getElementById('readerFrame');
const readerSecond = document.getElementById('readerSecond');
document.getElementById('readerSplitBtn')?.addEventListener('click', (e) => {
  const active = readerFrame.classList.toggle('split');
  readerSecond.style.display = active ? 'block' : 'none';
  e.target.classList.toggle('active', active);
});
document.getElementById('readerThemeBtn')?.addEventListener('click', (e) => {
  const active = readerFrame.classList.toggle('dark');
  e.target.classList.toggle('active', active);
});

// 3. Glyde EQ live 10-band visualizer
const eqFreqs = ['32', '64', '125', '250', '500', '1k', '2k', '4k', '8k', '16k'];
const eqPresets = {
  studio: [62, 58, 52, 48, 50, 56, 64, 68, 62, 58],
  flat:   [50, 50, 50, 50, 50, 50, 50, 50, 50, 50],
  bass:   [88, 84, 72, 58, 48, 48, 54, 58, 56, 52],
  vocal:  [38, 42, 46, 56, 74, 82, 78, 66, 54, 48]
};
const eqBars = document.getElementById('eqBars');
if (eqBars) {
  eqFreqs.forEach((f, idx) => {
    const col = document.createElement('div');
    col.className = 'eq-col';
    col.innerHTML = `<div class="eq-bar" style="height:${eqPresets.studio[idx]}%"></div><span>${f}</span>`;
    eqBars.appendChild(col);
  });
  document.querySelectorAll('[data-eq]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-eq]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const vals = eqPresets[btn.dataset.eq];
      eqBars.querySelectorAll('.eq-bar').forEach((bar, i) => {
        bar.style.height = `${vals[i]}%`;
      });
    });
  });
}

// 4. Office Apps demo
const officeViews = {
  write: `<strong style="font-size:15px">Write &mdash; Quarterly Brief</strong>
    <p style="font-size:13px;color:#6e6e73;margin:10px 0 0;line-height:1.6">Clean typography, direct <code>.docx</code> save with Ctrl+S, and zero cloud lag. Distraction-free writing built on native Windows WebView2.</p>`,
  cells: `<strong style="font-size:15px">Cells &mdash; Budget.xlsx</strong>
    <div class="office-grid">
      <div class="office-cell head">Item</div><div class="office-cell head">Q1</div><div class="office-cell head">Q2</div><div class="office-cell head">Total</div>
      <div class="office-cell">Cloud</div><div class="office-cell">$120</div><div class="office-cell">$140</div><div class="office-cell">$260</div>
      <div class="office-cell">Audio</div><div class="office-cell">$80</div><div class="office-cell">$95</div><div class="office-cell">$175</div>
    </div>`,
  slides: `<strong style="font-size:15px">Slides &mdash; Keynote.pptx</strong>
    <div style="margin-top:14px;height:126px;border-radius:12px;background:linear-gradient(135deg,#0071e3,#5e5ce6);color:#fff;display:grid;place-items:center;text-align:center;padding:12px">
      <div><div style="font-size:20px;font-weight:700;letter-spacing:-0.02em">Built for clarity.</div><div style="font-size:12px;opacity:0.85;margin-top:4px">Slide 1 of 12</div></div>
    </div>`
};
const officeCanvas = document.getElementById('officeCanvas');
if (officeCanvas) {
  officeCanvas.innerHTML = officeViews.write;
  document.querySelectorAll('[data-office]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-office]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      officeCanvas.innerHTML = officeViews[btn.dataset.office];
    });
  });
}

// 5. PaperDesk demo
const paperStage = document.getElementById('paperStage');
document.querySelectorAll('[data-paper]').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('[data-paper]').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    paperStage.classList.toggle('booklet', btn.dataset.paper === 'booklet');
  });
});

// 6. Rockerz demo
document.querySelectorAll('[data-rz]').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('[data-rz]').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    const [pct, mode, color] = btn.dataset.rz.split('|');
    document.getElementById('rockerzPct').textContent = `${pct}%`;
    document.getElementById('rockerzMode').textContent = mode;
    document.getElementById('rockerzRing').style.background = `conic-gradient(${color} 0% ${pct}%, rgba(255,255,255,0.1) ${pct}% 100%)`;
  });
});

// 7. Spacelight pointer arena
const spatialArena = document.getElementById('spatialArena');
const spatialSource = document.getElementById('spatialSource');
if (spatialArena && spatialSource) {
  spatialArena.addEventListener('pointermove', (e) => {
    const r = spatialArena.getBoundingClientRect();
    const x = Math.max(8, Math.min(92, ((e.clientX - r.left) / r.width) * 100));
    const y = Math.max(10, Math.min(90, ((e.clientY - r.top) / r.height) * 100));
    spatialSource.style.left = `${x}%`;
    spatialSource.style.top = `${y}%`;
  });
}

// 8. Safari tile click
document.querySelectorAll('.safari-tile').forEach((tile) => {
  tile.addEventListener('click', () => {
    document.getElementById('safariUrl').textContent = tile.dataset.url;
  });
});

// 9. Windows PlayTool Unfold Blur slider
const lidSlider = document.getElementById('lidSlider');
const blurVeil = document.getElementById('blurVeil');
function updateBlur() {
  const open = Number(lidSlider.value);
  const px = ((100 - open) / 100) * 18;
  blurVeil.style.backdropFilter = `blur(${px.toFixed(1)}px)`;
  blurVeil.style.webkitBackdropFilter = `blur(${px.toFixed(1)}px)`;
  blurVeil.style.background = `rgba(0,0,0,${((100 - open) / 100) * 0.28})`;
}
if (lidSlider && blurVeil) {
  lidSlider.addEventListener('input', updateBlur);
  updateBlur();
}

// 10. Glyde AI interactive bubbles
const aiChat = document.getElementById('aiChat');
document.querySelectorAll('[data-ai]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const [q, a] = btn.dataset.ai.split('|');
    aiChat.innerHTML = `<div class="ai-bubble user">${q}</div><div class="ai-bubble bot">${a}</div>`;
  });
});

// 11. Drop local Wi-Fi simulation
const dropZone = document.getElementById('dropZone');
const dropStatus = document.getElementById('dropStatus');
if (dropZone && dropStatus) {
  dropZone.addEventListener('click', () => {
    dropZone.classList.remove('sending');
    void dropZone.offsetWidth;
    dropZone.classList.add('sending');
    dropStatus.textContent = 'Sending presentation.pdf over local Wi-Fi...';
    setTimeout(() => {
      dropStatus.textContent = 'Delivered to Downloads — 148 MB/s';
    }, 950);
  });
}

// 12. Search live filter + safe math evaluator
const searchCatalog = [
  ['DeX Bridge Pro', 'App'],
  ['Glyde Reader', 'App'],
  ['Glyde EQ', 'App'],
  ['Office Apps', 'Suite'],
  ['PaperDesk', 'App'],
  ['Rockerz', 'App'],
  ['Spacelight', 'App'],
  ['Safari', 'Browser'],
  ['Windows PlayTool', 'Utility'],
  ['Glyde AI', 'Assistant'],
  ['Drop', 'Utility'],
  ['Search', 'Utility']
];
const searchInput = document.getElementById('searchInput');
const searchResults = document.getElementById('searchResults');
function safeMath(expr) {
  const clean = expr.replace(/[^0-9+\-*/().\s]/g, '');
  if (!clean || !/[+\-*/]/.test(clean) || clean !== expr.trim()) return null;
  try {
    const val = Function(`"use strict"; return (${clean});`)();
    return Number.isFinite(val) ? val : null;
  } catch {
    return null;
  }
}
function renderSearch() {
  const q = (searchInput.value || '').trim();
  const mathVal = safeMath(q);
  const rows = [];
  if (mathVal !== null) {
    rows.push(`<div class="spotlight-item top"><strong>= ${mathVal}</strong><small>Calculator</small></div>`);
  }
  const matches = searchCatalog.filter(([n]) => !q || n.toLowerCase().includes(q.toLowerCase())).slice(0, mathVal !== null ? 3 : 4);
  matches.forEach(([name, kind], i) => {
    const cls = i === 0 && mathVal === null ? 'spotlight-item top' : 'spotlight-item';
    rows.push(`<div class="${cls}"><span>${name}</span><small>${kind}</small></div>`);
  });
  searchResults.innerHTML = rows.join('') || `<div class="spotlight-item"><span>No matches found</span></div>`;
}
if (searchInput && searchResults) {
  searchInput.addEventListener('input', renderSearch);
  renderSearch();
}

// Populate Download Center grid
const products = [
  { name: 'DeX Bridge Pro', file: 'DeXBridgePro-Setup.msi', ver: '1.0.0', icon: 'D', bg: 'linear-gradient(135deg,#0071e3,#5e5ce6)', desc: 'Android desktop bridge and screen mirror for Windows 11.' },
  { name: 'Glyde Reader', file: 'GlydeReader-Setup.msi', ver: '1.6.0', icon: 'R', bg: 'linear-gradient(135deg,#30b0c7,#0071e3)', desc: 'Liquid-glass PDF reader with split view and tabs (formerly Glass Reader).' },
  { name: 'Glyde EQ', file: 'GlydeEQ-Setup.msi', ver: '1.0.0', icon: 'EQ', bg: 'linear-gradient(135deg,#5e5ce6,#bf5af2)', desc: 'System-wide 32-bit float equalizer for Windows 11 (formerly GlassEQ).' },
  { name: 'Office Apps', file: 'OfficeApps-Setup.msi', ver: '1.0.0', icon: 'O', bg: 'linear-gradient(135deg,#ff9f0a,#ff375f)', desc: 'Write, Cells, and Slides native suite for .docx, .xlsx, .csv, and .pptx.' },
  { name: 'PaperDesk', file: 'PaperDesk-Setup.msi', ver: '1.0.0', icon: 'P', bg: 'linear-gradient(135deg,#6e6e73,#1d1d1f)', desc: 'Drag, drop, and print with guided manual duplex and booklet mode.' },
  { name: 'Rockerz', file: 'Rockerz-Setup.msi', ver: '1.0.0', icon: 'Z', bg: 'linear-gradient(135deg,#bf5af2,#ff2d55)', desc: 'Minimalist headphone control center and sound profile switcher.' },
  { name: 'Spacelight', file: 'Spacelight-Setup.msi', ver: '1.0.0', icon: 'S', bg: 'linear-gradient(135deg,#1d1d1f,#5e5ce6)', desc: 'Immersive spatial media theater and acoustic engine.' },
  { name: 'Safari', file: 'Safari-Setup.msi', ver: '1.0.0', icon: 'Sf', bg: 'linear-gradient(135deg,#32ade6,#0071e3)', desc: 'Fast, clean WebView2 browser built natively on .NET 10.' },
  { name: 'Windows PlayTool', file: 'WindowsPlayTool-Setup.msi', ver: '1.0.0', icon: 'PT', bg: 'linear-gradient(135deg,#34c759,#0071e3)', desc: 'Search, Space-to-preview, Drop, and Unfold Blur in one tray app.' },
  { name: 'Glyde AI', file: 'GlydeAI-Setup.msi', ver: '1.0.0', icon: 'AI', bg: 'linear-gradient(135deg,#5e5ce6,#32ade6)', desc: 'Conversational Windows assistant summoned with Alt + Space.' },
  { name: 'Drop', file: 'Drop-Setup.msi', ver: '1.0.0', icon: 'Dr', bg: 'linear-gradient(135deg,#007aff,#5ac8fa)', desc: 'Direct local Wi-Fi file drop between your PC and phone.' },
  { name: 'Search', file: 'Search-Setup.msi', ver: '1.0.0', icon: '⌕', bg: 'linear-gradient(135deg,#8e8e93,#2c2c2e)', desc: 'Spotlight-fast app launcher, file finder, and instant calculator.' }
];

const dlGrid = document.getElementById('dlGrid');
if (dlGrid) {
  dlGrid.innerHTML = products.map((p) => `
    <article class="dl-card reveal">
      <div>
        <div class="dl-card-top">
          <div class="icon-tile" style="background:${p.bg}">${p.icon}</div>
          <div>
            <h3>${p.name}</h3>
            <small>v${p.ver} &middot; Windows x64</small>
          </div>
        </div>
        <p style="margin-top:14px">${p.desc}</p>
      </div>
      <div class="dl-row" style="justify-content:space-between">
        <a class="btn btn-primary btn-sm" href="./installers/${p.file}" download>Download .msi</a>
        <small style="color:#6e6e73">${p.file}</small>
      </div>
    </article>
  `).join('');
  if ('IntersectionObserver' in window && !reducedMotion) {
    const io2 = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add('in'); io2.unobserve(e.target); }
      });
    }, { threshold: 0.1 });
    dlGrid.querySelectorAll('.reveal').forEach((el) => io2.observe(el));
  } else {
    dlGrid.querySelectorAll('.reveal').forEach((el) => el.classList.add('in'));
  }
}
