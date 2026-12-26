const fs = require('fs');
const path = require('path');

const root = __dirname;
const outDir = path.join(root, 'products');
fs.mkdirSync(outDir, { recursive: true });

global.window = {};
eval(fs.readFileSync(path.join(root, 'assets/js/products.js'), 'utf8'));
const products = global.window.GLYDE_PRODUCTS;

const demos = {
  'dex-bridge': `
    <div id="dexDemoBox" style="border-radius:16px;padding:24px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.12);min-height:140px">
      <strong style="font-size:18px">Desktop Mode</strong>
      <p style="margin:8px 0 0;opacity:0.78">Full multi-window Android workspace running directly on your Windows 11 monitor.</p>
    </div>
    <div class="demo-controls">
      <button class="pill-btn active" data-swap-target="dexDemoBox" data-swap-html="<strong style='font-size:18px'>Desktop Mode</strong><p style='margin:8px 0 0;opacity:0.78'>Full multi-window Android workspace running directly on your Windows 11 monitor.</p>">Desktop</button>
      <button class="pill-btn" data-swap-target="dexDemoBox" data-swap-html="<strong style='font-size:18px'>Mirror Mode</strong><p style='margin:8px 0 0;opacity:0.78'>Low-latency screen streaming with full keyboard and mouse control.</p>">Mirror</button>
      <button class="pill-btn" data-swap-target="dexDemoBox" data-swap-html="<strong style='font-size:18px'>File Bridge</strong><p style='margin:8px 0 0;opacity:0.78'>Drag photos, videos, and PDFs directly between Explorer and phone storage.</p>">File Bridge</button>
    </div>`,
  'glyde-reader': `
    <div class="reader-frame" id="readerFrame">
      <div class="reader-page"><strong>Glyde Handbook &mdash; Ch. 1</strong><div style="margin-top:14px"><div class="rline" style="width:94%"></div><div class="rline" style="width:82%"></div><div class="rline" style="width:88%"></div><div class="rline" style="width:70%"></div></div></div>
      <div class="reader-page" id="readerSecond" style="display:none"><strong>Reference Notes &mdash; Split View</strong><div style="margin-top:14px"><div class="rline" style="width:86%"></div><div class="rline" style="width:92%"></div><div class="rline" style="width:68%"></div></div></div>
    </div>
    <div class="demo-controls">
      <button class="pill-btn" id="readerSplitBtn">Toggle Split View</button>
      <button class="pill-btn" id="readerThemeBtn">Toggle Dark Glass</button>
    </div>`,
  'glyde-eq': `
    <div class="eq-bars" id="eqBars"></div>
    <div class="demo-controls">
      <button class="pill-btn active" data-eq="studio">Studio</button>
      <button class="pill-btn" data-eq="flat">Flat</button>
      <button class="pill-btn" data-eq="bass">Deep Bass</button>
      <button class="pill-btn" data-eq="vocal">Vocal Clarity</button>
    </div>`,
  'office-apps': `
    <div id="officeBox" style="border-radius:16px;padding:24px;background:#fff;border:1px solid rgba(0,0,0,0.08);min-height:140px">
      <strong style="font-size:18px">Write &mdash; Quarterly Brief.docx</strong>
      <p style="margin:8px 0 0;color:#6e6e73">Focused word processor with direct Ctrl + S local saving and crisp typography.</p>
    </div>
    <div class="demo-controls">
      <button class="pill-btn active" data-swap-target="officeBox" data-swap-html="<strong style='font-size:18px'>Write &mdash; Quarterly Brief.docx</strong><p style='margin:8px 0 0;color:#6e6e73'>Focused word processor with direct Ctrl + S local saving and crisp typography.</p>">Write</button>
      <button class="pill-btn" data-swap-target="officeBox" data-swap-html="<strong style='font-size:18px'>Cells &mdash; Budget.xlsx</strong><p style='margin:8px 0 0;color:#6e6e73'>Fast spreadsheet tables with formulas and instant .xlsx / .csv export.</p>">Cells</button>
      <button class="pill-btn" data-swap-target="officeBox" data-swap-html="<strong style='font-size:18px'>Slides &mdash; Keynote.pptx</strong><p style='margin:8px 0 0;color:#6e6e73'>Clean presentation editor designed for clarity and zero cloud lag.</p>">Slides</button>
    </div>`,
  'paperdesk': `
    <div id="paperBox" style="border-radius:16px;padding:24px;background:#fff;border:1px solid rgba(0,0,0,0.08);min-height:140px">
      <strong style="font-size:18px">Single-Side Queue</strong>
      <p style="margin:8px 0 0;color:#6e6e73">Drop any PDF onto the desk and print clean A4 or Letter pages instantly.</p>
    </div>
    <div class="demo-controls">
      <button class="pill-btn active" data-swap-target="paperBox" data-swap-html="<strong style='font-size:18px'>Single-Side Queue</strong><p style='margin:8px 0 0;color:#6e6e73'>Drop any PDF onto the desk and print clean A4 or Letter pages instantly.</p>">Single Side</button>
      <button class="pill-btn" data-swap-target="paperBox" data-swap-html="<strong style='font-size:18px'>Guided Manual Duplex</strong><p style='margin:8px 0 0;color:#6e6e73'>Clear step-by-step flip prompts so front and back line up perfectly every time.</p>">Manual Duplex</button>
      <button class="pill-btn" data-swap-target="paperBox" data-swap-html="<strong style='font-size:18px'>Automatic Booklet Mode</strong><p style='margin:8px 0 0;color:#6e6e73'>Imposes pages in true fold order — print, fold in half, and staple.</p>">Booklet Mode</button>
    </div>`,
  'rockerz': `
    <div id="rzBox" style="border-radius:16px;padding:28px;text-align:center;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.12)">
      <div style="font-size:44px;font-weight:700;letter-spacing:-0.04em">78%</div>
      <div style="opacity:0.75;margin-top:4px">Balanced Profile &middot; Connected</div>
    </div>
    <div class="demo-controls" style="justify-content:center">
      <button class="pill-btn active" data-swap-target="rzBox" data-swap-html="<div style='font-size:44px;font-weight:700;letter-spacing:-0.04em'>78%</div><div style='opacity:0.75;margin-top:4px'>Balanced Profile &middot; Connected</div>">Balanced</button>
      <button class="pill-btn" data-swap-target="rzBox" data-swap-html="<div style='font-size:44px;font-weight:700;letter-spacing:-0.04em'>78%</div><div style='opacity:0.75;margin-top:4px;color:#ff375f'>Signature Bass &middot; Connected</div>">Signature Bass</button>
      <button class="pill-btn" data-swap-target="rzBox" data-swap-html="<div style='font-size:44px;font-weight:700;letter-spacing:-0.04em'>78%</div><div style='opacity:0.75;margin-top:4px;color:#5ac8fa'>Low Latency Gaming &middot; 40 ms</div>">Gaming</button>
    </div>`,
  'spacelight': `
    <div class="spatial-arena" id="spatialArena">
      <div class="spatial-ring" style="width:96px;height:96px"></div>
      <div class="spatial-ring" style="width:186px;height:186px"></div>
      <div class="spatial-listener"></div>
      <div class="spatial-source" id="spatialSource"></div>
    </div>
    <p style="margin:14px 0 0;font-size:13px;opacity:0.65;text-align:center">Move your pointer across the soundstage to steer the audio source around the listener.</p>`,
  'safari': `
    <div style="border-radius:14px;padding:12px 16px;background:#fff;border:1px solid rgba(0,0,0,0.08);text-align:center;font-weight:500" id="safariBox">apple.com</div>
    <div class="demo-controls" style="justify-content:center">
      <button class="pill-btn active" data-swap-target="safariBox" data-swap-html="apple.com">Apple</button>
      <button class="pill-btn" data-swap-target="safariBox" data-swap-html="github.com">GitHub</button>
      <button class="pill-btn" data-swap-target="safariBox" data-swap-html="glyde.local">Glyde</button>
    </div>`,
  'windows-playtool': `
    <div style="position:relative;height:190px;border-radius:18px;background:linear-gradient(135deg,#0071e3,#5e5ce6 52%,#30d158);display:grid;place-items:center;font-size:26px;font-weight:700;overflow:hidden">
      <span>Unfold Blur</span>
      <div id="blurVeil" style="position:absolute;inset:0"></div>
    </div>
    <div style="display:flex;align-items:center;gap:12px;margin-top:16px;font-size:13px;opacity:0.75">
      <span>Closed</span><input type="range" id="lidSlider" min="0" max="100" value="85" style="flex:1;accent-color:#30d158" /><span>Open</span>
    </div>`,
  'glyde-ai': `
    <div id="aiBox" style="border-radius:16px;padding:22px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.12);min-height:110px">
      <div style="font-size:13px;color:#64d2ff;margin-bottom:6px">Prompt: Set my volume to 40%.</div>
      <div>Done &mdash; system volume is now set to 40%.</div>
    </div>
    <div class="demo-controls">
      <button class="pill-btn active" data-swap-target="aiBox" data-swap-html="<div style='font-size:13px;color:#64d2ff;margin-bottom:6px'>Prompt: Set my volume to 40%.</div><div>Done &mdash; system volume is now set to 40%.</div>">Volume</button>
      <button class="pill-btn" data-swap-target="aiBox" data-swap-html="<div style='font-size:13px;color:#64d2ff;margin-bottom:6px'>Prompt: How much space is left on D:?</div><div>Drive D: has 139.4 GB free of 146.5 GB.</div>">Check Drive</button>
      <button class="pill-btn" data-swap-target="aiBox" data-swap-html="<div style='font-size:13px;color:#64d2ff;margin-bottom:6px'>Prompt: Why is RAM usage high?</div><div>Browser tabs and Electron apps account for 58% of active memory.</div>">Inspect RAM</button>
    </div>`,
  'drop': `
    <div id="dropZone" style="height:180px;border-radius:18px;border:1.5px dashed rgba(0,113,227,0.4);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;cursor:pointer;background:rgba(0,113,227,0.04)">
      <strong id="dropText">Click to simulate local Wi-Fi transfer</strong>
      <span style="font-size:13px;opacity:0.68">Direct LAN &middot; Zero cloud &middot; QR paired</span>
    </div>`,
  'search': `
    <div class="spotlight-box">
      <input class="spotlight-input" id="searchInput" type="text" placeholder="Search apps or try 24 * 12..." />
      <div class="spotlight-results" id="searchResults"></div>
    </div>`,
  'app-store': `
    <div id="appStoreDemoBox" style="border-radius:16px;padding:24px;background:rgba(10,132,255,0.1);border:1px solid rgba(10,132,255,0.28);min-height:130px">
      <strong style="font-size:18px">Discover &middot; Animated Hero Reel</strong>
      <p style="margin:8px 0 0;opacity:0.8">Real 512px icons, screenshots, homepage widgets, and PC-ready Android apps tuned for keyboard, mouse, and gamepads.</p>
    </div>
    <div class="demo-controls">
      <button class="pill-btn active" data-swap-target="appStoreDemoBox" data-swap-html="<strong style='font-size:18px'>Discover &middot; Animated Hero Reel</strong><p style='margin:8px 0 0;opacity:0.8'>Real 512px icons, screenshots, homepage widgets, and PC-ready Android apps tuned for keyboard, mouse, and gamepads.</p>">Discover</button>
      <button class="pill-btn" data-swap-target="appStoreDemoBox" data-swap-html="<strong style='font-size:18px'>Remote Install &middot; Google Sync</strong><p style='margin:8px 0 0;opacity:0.8'>Queue downloads from app-store-a02c1.web.app on your phone and watch your PC pick them up in real time.</p>">Remote Sync</button>
      <button class="pill-btn" data-swap-target="appStoreDemoBox" data-swap-html="<strong style='font-size:18px'>Windows Hello &middot; DPAPI Vault</strong><p style='margin:8px 0 0;opacity:0.8'>Every install is protected by Face, Fingerprint, or PIN and logged with a SHA-256 hash inside an encrypted local vault.</p>">Security</button>
    </div>`,
  'pillisland': `
    <div id="pillDemoBox" style="border-radius:22px;padding:18px 22px;background:linear-gradient(135deg,rgba(34,36,54,0.86),rgba(16,18,28,0.82));border:1px solid rgba(255,255,255,0.22);min-height:110px;display:flex;align-items:center;justify-content:space-between;gap:16px">
      <div>
        <div style="font-size:11px;color:#c4b5fd;font-weight:700;letter-spacing:0.06em;text-transform:uppercase">Now Playing &middot; Liquid Glass</div>
        <strong style="font-size:18px;display:block;margin-top:4px">Midnight City &mdash; M83</strong>
        <span style="font-size:13px;opacity:0.74">Instant artwork sync, seekable bar &amp; hover transport controls</span>
      </div>
      <span style="padding:8px 14px;border-radius:999px;background:rgba(255,255,255,0.16);font-weight:700;font-size:13px">&#9198; &nbsp;&#9208; &nbsp;&#9197;</span>
    </div>
    <div class="demo-controls">
      <button class="pill-btn active" data-swap-target="pillDemoBox" data-swap-html="<div><div style='font-size:11px;color:#c4b5fd;font-weight:700;letter-spacing:0.06em;text-transform:uppercase'>Now Playing &middot; Liquid Glass</div><strong style='font-size:18px;display:block;margin-top:4px'>Midnight City &mdash; M83</strong><span style='font-size:13px;opacity:0.74'>Instant artwork sync, seekable bar &amp; hover transport controls</span></div><span style='padding:8px 14px;border-radius:999px;background:rgba(255,255,255,0.16);font-weight:700;font-size:13px'>&#9198; &nbsp;&#9208; &nbsp;&#9197;</span>">Media</button>
      <button class="pill-btn" data-swap-target="pillDemoBox" data-swap-html="<div><div style='font-size:11px;color:#f472b6;font-weight:700;letter-spacing:0.06em;text-transform:uppercase'>Smart 3-Second Peek</div><strong style='font-size:18px;display:block;margin-top:4px'>&#128248; Screenshot Captured</strong><span style='font-size:13px;opacity:0.74'>Also catches downloads, USB/Bluetooth devices, battery &amp; Windows alerts</span></div><span style='padding:6px 12px;border-radius:999px;background:rgba(52,211,153,0.2);color:#6ee7b7;font-weight:700;font-size:12px'>3s Peek</span>">Alerts</button>
      <button class="pill-btn" data-swap-target="pillDemoBox" data-swap-html="<div><div style='font-size:11px;color:#fbbf24;font-weight:700;letter-spacing:0.06em;text-transform:uppercase'>Focus &amp; Reminders</div><strong style='font-size:18px;display:block;margin-top:4px'>&#9200; 25:00 Pomodoro &middot; +15m Alarm</strong><span style='font-size:13px;opacity:0.74'>Includes stopwatch, persistent reminders, auto-saved notes &amp; file shelf</span></div><span style='padding:6px 12px;border-radius:999px;background:rgba(251,191,36,0.2);color:#fcd34d;font-weight:700;font-size:12px'>Active</span>">Focus</button>
      <button class="pill-btn" data-swap-target="pillDemoBox" data-swap-html="<div><div style='font-size:11px;color:#6ee7b7;font-weight:700;letter-spacing:0.06em;text-transform:uppercase'>Windows Playtool Sync</div><strong style='font-size:18px;display:block;margin-top:4px'>&#10022; 44 px MyFinder Clearance</strong><span style='font-size:13px;opacity:0.74'>Background-only process (hidden from Alt+Tab) that launches with Playtool</span></div><span style='padding:6px 12px;border-radius:999px;background:rgba(124,92,255,0.25);color:#c4b5fd;font-weight:700;font-size:12px'>Synced</span>">Playtool</button>
    </div>
    <img src="../assets/images/pillisland-features.jpg" alt="PillIsland features overview" style="width:100%;border-radius:16px;margin-top:18px;border:1px solid rgba(255,255,255,0.12)" />`,
  'airdive': `
    <div id="airdiveDemoBox" style="border-radius:22px;padding:18px 22px;background:linear-gradient(135deg,rgba(14,26,42,0.92),rgba(8,12,20,0.92));border:1px solid rgba(56,189,248,0.34);min-height:110px;display:flex;align-items:center;justify-content:space-between;gap:16px">
      <div>
        <div style="font-size:11px;color:#38bdf8;font-weight:700;letter-spacing:0.06em;text-transform:uppercase">Listening &middot; Parakeet 0.6B + Transparency Mode</div>
        <strong style="font-size:18px;display:block;margin-top:4px">&ldquo;Open Chrome and type YouTube&rdquo;</strong>
        <span style="font-size:13px;opacity:0.74">AirDive opens Chrome, glides its own cursor, and types youtube.com at light speed</span>
      </div>
      <span style="padding:8px 14px;border-radius:999px;background:rgba(56,189,248,0.18);color:#bae6fd;font-weight:700;font-size:12px">0 ms Local</span>
    </div>
    <div class="demo-controls">
      <button class="pill-btn active" data-swap-target="airdiveDemoBox" data-swap-html="<div><div style='font-size:11px;color:#38bdf8;font-weight:700;letter-spacing:0.06em;text-transform:uppercase'>Listening &middot; Parakeet 0.6B + Transparency Mode</div><strong style='font-size:18px;display:block;margin-top:4px'>&ldquo;Open Chrome and type YouTube&rdquo;</strong><span style='font-size:13px;opacity:0.74'>AirDive opens Chrome, glides its own cursor, and types youtube.com at light speed</span></div><span style='padding:8px 14px;border-radius:999px;background:rgba(56,189,248,0.18);color:#bae6fd;font-weight:700;font-size:12px'>0 ms Local</span>">Voice Control</button>
      <button class="pill-btn" data-swap-target="airdiveDemoBox" data-swap-html="<div><div style='font-size:11px;color:#6ee7b7;font-weight:700;letter-spacing:0.06em;text-transform:uppercase'>Transparency Mode &middot; Voice Calibration</div><strong style='font-size:18px;display:block;margin-top:4px'>Background Noise Cut Active</strong><span style='font-size:13px;opacity:0.74'>85 Hz high-pass filter, adaptive noise gate &amp; 4-phrase personal tuning (zero audio saved)</span></div><span style='padding:8px 14px;border-radius:999px;background:rgba(52,211,153,0.18);color:#6ee7b7;font-weight:700;font-size:12px'>Isolated</span>">Transparency</button>
      <button class="pill-btn" data-swap-target="airdiveDemoBox" data-swap-html="<div><div style='font-size:11px;color:#c4b5fd;font-weight:700;letter-spacing:0.06em;text-transform:uppercase'>30-Second Follow-Up Window</div><strong style='font-size:18px;display:block;margin-top:4px'>Hover or say &ldquo;Hey AirDrop&rdquo;</strong><span style='font-size:13px;opacity:0.74'>Sky-blue hairline activates after any task; closes mic cleanly after 30 seconds</span></div><span style='padding:8px 14px;border-radius:999px;background:rgba(167,139,250,0.22);color:#ddd6fe;font-weight:700;font-size:12px'>30s Active</span>">Hey AirDrop</button>
      <button class="pill-btn" data-swap-target="airdiveDemoBox" data-swap-html="<div><div style='font-size:11px;color:#f5f5f7;font-weight:700;letter-spacing:0.06em;text-transform:uppercase'>ChatGPT Plan &middot; Zero API Keys</div><strong style='font-size:18px;display:block;margin-top:4px'>Official Sign in with ChatGPT</strong><span style='font-size:13px;opacity:0.74'>DPAPI-encrypted tokens, live screen guides, Teach Mode &amp; auto-fades on fullscreen video</span></div><span style='padding:8px 14px;border-radius:999px;background:rgba(255,255,255,0.14);color:#f5f5f7;font-weight:700;font-size:12px'>Private</span>">ChatGPT Plan</button>
    </div>`
};

const winIcon = `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 5.5 10.5 4.4v7.1H3V5.5zm8.6-1.3L21 2.8v8.7h-9.4V4.2zM3 12.6h7.5v7.1L3 18.6v-6zm8.6 0H21v8.7l-9.4-1.4v-7.3z"/></svg>`;
const androidIcon = `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7.2 8.2 5.7 5.7a.5.5 0 1 1 .9-.5l1.6 2.6a7.7 7.7 0 0 1 7.6 0l1.6-2.6a.5.5 0 1 1 .9.5l-1.5 2.5A6.9 6.9 0 0 1 19 13v.5H5V13a6.9 6.9 0 0 1 2.2-4.8zM9 11a.9.9 0 1 0 0 1.8.9.9 0 0 0 0-1.8zm6 0a.9.9 0 1 0 0 1.8.9.9 0 0 0 0-1.8zM5 14.5h14V19a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-4.5z"/></svg>`;
const linuxIcon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/></svg>`;

function renderOsPills(p) {
  const baseRel = 'https://github.com/Gliderboi/gliderboi.github.io/releases/latest/download';
  const extLabel = p.ext || '.msi';
  const winPill = `<a class="os-pill primary" href="${baseRel}/${p.msi}" download>${winIcon}<span>Windows</span><small>${extLabel}</small></a>`;
  const androidPill = p.apk
    ? `<a class="os-pill android" href="${baseRel}/${p.apk}" download>${androidIcon}<span>Android</span><small>.apk</small></a>`
    : (p.crossPlatform ? `<a class="os-pill soon" href="https://github.com/Gliderboi/gliderboi.github.io/blob/main/CROSS_PLATFORM.md">${androidIcon}<span>Android</span><small>Soon</small></a>` : '');
  const linuxPill = p.appimage
    ? `<a class="os-pill linux" href="${baseRel}/${p.appimage}" download>${linuxIcon}<span>Linux</span><small>.AppImage</small></a>`
    : (p.crossPlatform ? `<a class="os-pill soon" href="https://github.com/Gliderboi/gliderboi.github.io/blob/main/CROSS_PLATFORM.md">${linuxIcon}<span>Linux</span><small>Soon</small></a>` : '');
  return `<div class="os-pills">${winPill}${androidPill}${linuxPill}</div>`;
}

for (const p of products) {
  const isDark = p.theme === 'dark';
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${p.name} — Glyde Software</title>
  <meta name="description" content="${p.description}" />
  <link rel="stylesheet" href="../assets/css/site.css" />
</head>
<body class="${isDark ? 'theme-dark' : ''}">
  <div id="gnavMount"></div>

  <nav class="lnav">
    <div class="lnav-inner">
      <span class="lnav-title">${p.name}</span>
      <div class="lnav-links">
        <a href="#overview">Overview</a>
        <a href="#features">Features</a>
        <a href="#demo">Demo</a>
        <a href="#specs">Specs</a>
        <a class="btn btn-primary btn-sm" href="https://github.com/Gliderboi/gliderboi.github.io/releases/latest/download/${p.msi}" download>Download ${p.ext || '.msi'}</a>
      </div>
    </div>
  </nav>

  <main id="overview">
    <section class="p-hero">
      <div class="p-hero-badge">${p.badge} &middot; v${p.version}</div>
      <h1>${p.name}</h1>
      <p>${p.description}</p>
      ${renderOsPills(p)}
      <div class="p-hero-img" data-scrub="hero">
        <img src="../${p.image}" alt="${p.name}" />
      </div>
    </section>

    <section class="p-section reveal" id="features">
      <h2>Built for how you work.</h2>
      <p class="sub">${p.tagline}</p>
      <div class="feat-grid">
        ${p.features.map(([t, d]) => `
          <article class="feat-card">
            <h3>${t}</h3>
            <p>${d}</p>
          </article>
        `).join('')}
      </div>
    </section>

    <section class="p-section reveal" id="demo">
      <h2>Interactive preview.</h2>
      <p class="sub">Try a live mockup of ${p.name} right in your browser before installing.</p>
      <div class="demo-shell">
        <div class="window-dots"><i></i><i></i><i></i></div>
        ${demos[p.id]}
      </div>
    </section>

    <section class="p-section reveal" id="specs">
      <h2>Technical specifications.</h2>
      <p class="sub">Standalone per-user Windows Installer with Desktop &amp; Start Menu shortcuts.</p>
      <div class="specs-table">
        ${p.specs.map(([k, v]) => `<div class="spec-row"><span>${k}</span><span>${v}</span></div>`).join('')}
        ${p.crossPlatform ? `<div class="spec-row"><span>Other Platforms</span><span>Android (.apk) &amp; Linux (.AppImage) &mdash; <a href="https://github.com/Gliderboi/gliderboi.github.io/blob/main/CROSS_PLATFORM.md" style="color:#0071e3">Build roadmap</a></span></div>` : ''}
        <div class="spec-row"><span>Setup File</span><span><code>${p.msi}</code></span></div>
      </div>
      <div style="text-align:center;margin-top:44px">
        ${renderOsPills(p)}
        <p style="margin:14px auto 0;max-width:520px;font-size:12px;opacity:0.62">Unsigned preview build: if Windows SmartScreen appears, click <strong>More info &rarr; Run anyway</strong>. <a href="../updates/manifest.json" style="color:#0071e3">SHA-256 manifest</a>.</p>
      </div>
    </section>
  </main>

  <footer>
    <p>Glyde Software &middot; <a href="../index.html">Home</a> &middot; <a href="../forum.html">Public Forum</a> &middot; <a href="../privacy.html">Privacy Policy</a> &middot; <a href="#" onclick="window.GLYDE_OPEN_DOWNLOADS && window.GLYDE_OPEN_DOWNLOADS(); return false;">Downloads</a></p>
  </footer>

  <script>window.GLYDE_BASE = '../';</script>
  <script src="../assets/js/products.js"></script>
  <script src="../assets/js/site.js?v=2"></script>
</body>
</html>
`;
  fs.writeFileSync(path.join(outDir, `${p.id}.html`), html, 'utf8');
}
console.log(`Generated ${products.length} dedicated product pages in ${outDir}`);
