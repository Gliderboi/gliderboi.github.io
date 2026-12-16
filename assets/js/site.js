(function () {
  const base = window.GLYDE_BASE || '';
  const releaseBase = 'https://github.com/Gliderboi/gliderboi.github.io/releases/latest/download';
  const products = window.GLYDE_PRODUCTS || [];
  const categories = ['Connectivity', 'Productivity', 'Audio', 'System & AI'];
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function renderNav() {
    const mount = document.getElementById('gnavMount');
    if (!mount) return;

    const menuItems = [...categories, 'Downloads'].map((cat) => `
      <div class="gnav-item" data-cat="${cat}">
        <button class="gnav-trigger" type="button" aria-expanded="false">
          ${cat}
          <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M2.5 4.5 6 8l3.5-3.5"/></svg>
        </button>
      </div>
    `).join('');

    mount.innerHTML = `
      <div class="scroll-progress" id="scrollProgress"></div>
      <header class="gnav" id="gnav">
        <div class="gnav-inner">
          <a class="gnav-brand" href="${base}index.html">
            <svg class="gnav-logo" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.5 21 7.6v8.8l-9 5.1-9-5.1V7.6L12 2.5zm0 2.3L5.1 8.7 12 12.6l6.9-3.9L12 4.8z"/></svg>
            Glyde Software
          </a>
          <nav class="gnav-menu" aria-label="Primary">
            ${menuItems}
            <a class="gnav-link" href="${base}forum.html">Forum</a>
          </nav>
          <div style="display:flex;align-items:center;gap:6px">
            <button class="gnav-cta" id="quickDlBtn" type="button" style="border:0;cursor:pointer">Installers</button>
            <button class="gnav-burger" id="gnavBurger" type="button" aria-label="Open menu">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16"/><path d="M4 12h16"/><path d="M4 17h16"/></svg>
            </button>
          </div>
        </div>
      </header>
      <div class="gnav-panel" id="gnavPanel" aria-hidden="true">
        <div class="gnav-panel-inner" id="gnavPanelInner"></div>
      </div>
      <div class="mobile-drawer" id="mobileDrawer" aria-hidden="true">
        ${categories.map((cat) => `
          <div class="mobile-drawer-cat">${cat}</div>
          ${products.filter((p) => p.category === cat).map((p) => `
            <a href="${base}products/${p.id}.html">
              <span class="panel-app-icon" style="background:${p.accent}">${p.icon}</span>
              <span>${p.name}</span>
            </a>
          `).join('')}
        `).join('')}
        <div class="mobile-drawer-cat">Community &amp; Info</div>
        <a href="${base}forum.html"><span>Public Forum &amp; Q&amp;A</span></a>
        <a href="${base}privacy.html"><span>Privacy Policy</span></a>
        <div class="mobile-drawer-cat">Direct Windows Installers (.msi)</div>
        ${products.map((p) => `
          <a href="${releaseBase}/${p.msi}" download style="justify-content:space-between">
            <span>${p.name}</span>
            <span style="font-size:12px;color:#0071e3">${p.size} &darr;</span>
          </a>
        `).join('')}
      </div>
      <div class="nav-curtain" id="navCurtain"></div>
    `;

    const panel = document.getElementById('gnavPanel');
    const panelInner = document.getElementById('gnavPanelInner');
    const curtain = document.getElementById('navCurtain');
    const items = mount.querySelectorAll('.gnav-item');
    let activeCat = null;
    let lastOpenAt = 0;
    let closeTimer = null;

    function openCat(cat) {
      clearTimeout(closeTimer);
      if (activeCat !== cat) lastOpenAt = Date.now();
      activeCat = cat;
      items.forEach((it) => {
        const isOpen = it.dataset.cat === cat;
        it.classList.toggle('open', isOpen);
        it.querySelector('.gnav-trigger').setAttribute('aria-expanded', String(isOpen));
      });

      if (cat === 'Downloads') {
        const left = products.slice(0, 6);
        const right = products.slice(6);
        const renderDlRow = (p) => `
          <a class="panel-app" href="${releaseBase}/${p.msi}" download style="justify-content:space-between">
            <span style="display:flex;align-items:center;gap:12px">
              <span class="panel-app-icon" style="background:${p.accent}">${p.icon}</span>
              <span>
                <strong>${p.name}</strong>
                <span>${p.msi} &middot; ${p.size}${p.crossPlatform ? ' &middot; Win / Android / Linux' : ' &middot; Windows'}</span>
              </span>
            </span>
            <span style="font-size:12px;color:#0071e3;font-weight:600;white-space:nowrap">Download &darr;</span>
          </a>
        `;
        panelInner.style.gridTemplateColumns = '1fr 1fr';
        panelInner.innerHTML = `
          <div>
            <div class="panel-label">Windows Installers (.msi) &mdash; Productivity &amp; Audio</div>
            <div class="panel-list">${left.map(renderDlRow).join('')}</div>
          </div>
          <div>
            <div class="panel-label">Windows Installers (.msi) &mdash; Continuity, Web &amp; AI</div>
            <div class="panel-list">${right.map(renderDlRow).join('')}</div>
          </div>
          <div style="grid-column:1 / -1;font-size:12px;opacity:0.65;padding-top:14px;border-top:1px solid rgba(128,128,138,0.18);display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px">
            <span>Windows SmartScreen tip: installers are currently unsigned &mdash; click <strong>More info &rarr; Run anyway</strong> to install.</span>
            <a href="${base}updates/manifest.json" style="color:#0071e3;font-weight:500">Verify SHA-256 checksums &rsaquo;</a>
          </div>
        `;
      } else {
        panelInner.style.gridTemplateColumns = '1.35fr 1fr';
        const list = products.filter((p) => p.category === cat);
        const feat = list[0];
        panelInner.innerHTML = `
          <div>
            <div class="panel-label">Explore ${cat}</div>
            <div class="panel-list">
              ${list.map((p) => `
                <a class="panel-app" href="${base}products/${p.id}.html" data-preview-id="${p.id}">
                  <span class="panel-app-icon" style="background:${p.accent}">${p.icon}</span>
                  <span>
                    <strong>${p.name}</strong>
                    <span>${p.tagline}</span>
                  </span>
                </a>
              `).join('')}
            </div>
          </div>
          <a class="panel-feature" id="panelPreview" href="${base}products/${feat.id}.html">
            <img id="panelPreviewImg" src="${base}${feat.image}" alt="${feat.name}" />
            <div class="panel-feature-copy">
              <strong id="panelPreviewTitle">${feat.name}</strong>
              <span id="panelPreviewSub">${feat.badge} &middot; ${feat.size} MSI &rsaquo;</span>
            </div>
          </a>
        `;
        // Live-swap preview image on hover so every single product showcases its own unique artwork!
        panelInner.querySelectorAll('[data-preview-id]').forEach((row) => {
          row.addEventListener('mouseenter', () => {
            const p = products.find((x) => x.id === row.dataset.previewId);
            if (!p) return;
            const link = document.getElementById('panelPreview');
            const img = document.getElementById('panelPreviewImg');
            const title = document.getElementById('panelPreviewTitle');
            const sub = document.getElementById('panelPreviewSub');
            if (link) link.href = `${base}products/${p.id}.html`;
            if (img) { img.src = `${base}${p.image}`; img.alt = p.name; }
            if (title) title.textContent = p.name;
            if (sub) sub.textContent = `${p.badge} · ${p.size} MSI ›`;
          });
        });
      }

      panel.classList.add('open');
      curtain.classList.add('open');
      panel.setAttribute('aria-hidden', 'false');
    }

    function closeAll() {
      activeCat = null;
      items.forEach((it) => {
        it.classList.remove('open');
        it.querySelector('.gnav-trigger').setAttribute('aria-expanded', 'false');
      });
      panel.classList.remove('open');
      curtain.classList.remove('open');
      panel.setAttribute('aria-hidden', 'true');
    }

    window.GLYDE_OPEN_DOWNLOADS = () => openCat('Downloads');

    items.forEach((it) => {
      const cat = it.dataset.cat;
      const btn = it.querySelector('.gnav-trigger');
      it.addEventListener('mouseenter', () => openCat(cat));
      btn.addEventListener('click', () => {
        if (activeCat === cat && Date.now() - lastOpenAt < 350) return;
        if (activeCat === cat) closeAll(); else openCat(cat);
      });
    });

    const drawer = document.getElementById('mobileDrawer');
    const burger = document.getElementById('gnavBurger');
    burger?.addEventListener('click', () => {
      const open = drawer.classList.toggle('open');
      drawer.setAttribute('aria-hidden', String(!open));
    });

    document.getElementById('quickDlBtn')?.addEventListener('click', () => {
      if (window.innerWidth <= 960 && drawer) {
        const open = drawer.classList.toggle('open');
        drawer.setAttribute('aria-hidden', String(!open));
        return;
      }
      if (activeCat === 'Downloads') closeAll(); else openCat('Downloads');
    });

    panel.addEventListener('mouseenter', () => clearTimeout(closeTimer));
    panel.addEventListener('mouseleave', () => { closeTimer = setTimeout(closeAll, 140); });
    document.getElementById('gnav').addEventListener('mouseleave', () => { closeTimer = setTimeout(closeAll, 200); });
    curtain.addEventListener('click', closeAll);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeAll(); });
  }

  function initScrollMotion() {
    const progress = document.getElementById('scrollProgress');
    const scrubs = Array.from(document.querySelectorAll('[data-scrub]'));
    let ticking = false;

    function update() {
      ticking = false;
      const y = window.scrollY;
      const vh = window.innerHeight;
      const max = document.documentElement.scrollHeight - vh;
      if (progress && max > 0) progress.style.width = `${Math.min(100, (y / max) * 100)}%`;
      if (reducedMotion) return;

      scrubs.forEach((el) => {
        const rect = el.getBoundingClientRect();
        const prog = Math.max(-1, Math.min(1, (vh - rect.top) / (vh + rect.height)));
        if (el.dataset.scrub === 'hero') {
          const s = 0.96 + Math.min(1, Math.max(0, prog)) * 0.08;
          el.style.transform = `translate3d(0, ${(Math.max(0, y) * 0.09).toFixed(1)}px, 0) scale(${s.toFixed(4)})`;
        } else if (el.dataset.scrub === 'lift') {
          const ty = (0.5 - prog) * 44;
          const s = 0.97 + prog * 0.05;
          el.style.transform = `translate3d(0, ${ty.toFixed(1)}px, 0) scale(${Math.min(1.03, s).toFixed(4)})`;
        }
      });
    }

    window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    update();
  }

  function initReveals() {
    const els = document.querySelectorAll('.reveal');
    if ('IntersectionObserver' in window && !reducedMotion) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
      }, { threshold: 0.12 });
      els.forEach((el) => io.observe(el));
    } else {
      els.forEach((el) => el.classList.add('in'));
    }
  }

  function initStory() {
    const steps = document.querySelectorAll('.story-step');
    const imgs = document.querySelectorAll('.story-visual img');
    if (!steps.length || !imgs.length) return;
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          const idx = e.target.dataset.step;
          steps.forEach((s) => s.classList.toggle('active', s.dataset.step === idx));
          imgs.forEach((im) => im.classList.toggle('active', im.dataset.step === idx));
        }
      });
    }, { rootMargin: '-35% 0px -45% 0px', threshold: 0 });
    steps.forEach((s) => io.observe(s));
  }

  function initDemos() {
    const eqBars = document.getElementById('eqBars');
    if (eqBars) {
      const freqs = ['32', '64', '125', '250', '500', '1k', '2k', '4k', '8k', '16k'];
      const presets = {
        studio: [62, 58, 52, 48, 50, 56, 64, 68, 62, 58],
        flat: [50, 50, 50, 50, 50, 50, 50, 50, 50, 50],
        bass: [88, 84, 72, 58, 48, 48, 54, 58, 56, 52],
        vocal: [38, 42, 46, 56, 74, 82, 78, 66, 54, 48]
      };
      eqBars.innerHTML = freqs.map((f, i) => `<div class="eq-col"><div class="eq-bar" style="height:${presets.studio[i]}%"></div><span>${f}</span></div>`).join('');
      document.querySelectorAll('[data-eq]').forEach((b) => b.addEventListener('click', () => {
        document.querySelectorAll('[data-eq]').forEach((x) => x.classList.remove('active'));
        b.classList.add('active');
        eqBars.querySelectorAll('.eq-bar').forEach((bar, i) => bar.style.height = `${presets[b.dataset.eq][i]}%`);
      }));
    }

    const rFrame = document.getElementById('readerFrame');
    const rSec = document.getElementById('readerSecond');
    document.getElementById('readerSplitBtn')?.addEventListener('click', (e) => {
      const on = rFrame.classList.toggle('split');
      rSec.style.display = on ? 'block' : 'none';
      e.target.classList.toggle('active', on);
    });
    document.getElementById('readerThemeBtn')?.addEventListener('click', (e) => {
      e.target.classList.toggle('active', rFrame.classList.toggle('dark'));
    });

    const arena = document.getElementById('spatialArena');
    const src = document.getElementById('spatialSource');
    if (arena && src) {
      arena.addEventListener('pointermove', (e) => {
        const r = arena.getBoundingClientRect();
        src.style.left = `${Math.max(8, Math.min(92, ((e.clientX - r.left) / r.width) * 100))}%`;
        src.style.top = `${Math.max(10, Math.min(90, ((e.clientY - r.top) / r.height) * 100))}%`;
      });
    }

    const sIn = document.getElementById('searchInput');
    const sOut = document.getElementById('searchResults');
    if (sIn && sOut) {
      const render = () => {
        const q = sIn.value.trim();
        let mathHtml = '';
        const clean = q.replace(/[^0-9+\-*/().\s]/g, '');
        if (clean && /[+\-*/]/.test(clean) && clean === q) {
          try {
            const v = Function(`"use strict";return(${clean})`)();
            if (Number.isFinite(v)) mathHtml = `<div class="spotlight-item top"><strong>= ${v}</strong><small>Calculator</small></div>`;
          } catch {}
        }
        const rows = products.filter((p) => !q || p.name.toLowerCase().includes(q.toLowerCase())).slice(0, mathHtml ? 3 : 5)
          .map((p, i) => `<a class="spotlight-item ${i === 0 && !mathHtml ? 'top' : ''}" href="${base}products/${p.id}.html"><span>${p.name}</span><small>${p.category}</small></a>`).join('');
        sOut.innerHTML = mathHtml + (rows || '<div class="spotlight-item"><span>No matches found</span></div>');
      };
      sIn.addEventListener('input', render);
      render();
    }

    document.querySelectorAll('[data-swap-target]').forEach((btn) => {
      btn.addEventListener('click', () => {
        btn.parentElement.querySelectorAll('.pill-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        const target = document.getElementById(btn.dataset.swapTarget);
        if (target) target.innerHTML = btn.dataset.swapHtml;
      });
    });

    const lid = document.getElementById('lidSlider');
    const veil = document.getElementById('blurVeil');
    if (lid && veil) {
      const sync = () => {
        const px = ((100 - Number(lid.value)) / 100) * 18;
        veil.style.backdropFilter = `blur(${px.toFixed(1)}px)`;
        veil.style.webkitBackdropFilter = `blur(${px.toFixed(1)}px)`;
        veil.style.background = `rgba(0,0,0,${((100 - Number(lid.value)) / 100) * 0.3})`;
      };
      lid.addEventListener('input', sync);
      sync();
    }

    const dropZone = document.getElementById('dropZone');
    const dropText = document.getElementById('dropText');
    if (dropZone && dropText) {
      dropZone.addEventListener('click', () => {
        dropText.textContent = 'Sending report.pdf over local Wi-Fi...';
        setTimeout(() => { dropText.textContent = 'Delivered to Downloads — 148 MB/s'; }, 850);
      });
    }
  }

  function initDownloadNotice() {
    const backdrop = document.createElement('div');
    backdrop.className = 'dl-modal-backdrop';
    backdrop.id = 'dlNoticeModal';
    backdrop.innerHTML = `
      <div class="dl-modal" role="dialog" aria-modal="true" aria-labelledby="dlModalTitle">
        <div id="dlStep1">
          <div class="dl-modal-badge">Before You Install</div>
          <h3 id="dlModalTitle">Important Verification Notice</h3>
          <p>Since <strong>Azure app verification</strong> costs money, apps here do not currently carry Azure verification. Please temporarily allow or disable <strong>Smart App Control / SmartScreen</strong> blocking while installing (or click <strong>More info &rarr; Run anyway</strong>).</p>
          <p>Don't worry &mdash; all apps are tested, local-first, and do not pose any threats. For further questions, please visit our <a href="${base}forum.html" style="color:#0071e3;font-weight:500">public forum</a>.</p>
          <div class="dl-modal-actions">
            <button class="pill-btn" type="button" id="dlCancelBtn">Cancel</button>
            <button class="btn btn-primary btn-sm" type="button" id="dlOkStep1">OK, Continue</button>
          </div>
        </div>
        <div id="dlStep2" style="display:none">
          <div class="dl-modal-badge">Privacy Policy</div>
          <h3>Your Privacy Comes First</h3>
          <p>Glyde Software apps are <strong>100% free</strong>, contain zero ads, and keep your files strictly on your own device. Update checks only read our public version manifest and verify SHA-256 checksums.</p>
          <p>Read the full policy at <a href="${base}privacy.html" target="_blank" rel="noopener" style="color:#0071e3;font-weight:500">Privacy Policy &rsaquo;</a></p>
          <div class="dl-modal-actions">
            <button class="pill-btn" type="button" id="dlBackStep1">Back</button>
            <button class="btn btn-primary btn-sm" type="button" id="dlConfirmDownload">Accept &amp; Download</button>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(backdrop);

    let pendingUrl = '';
    const step1 = backdrop.querySelector('#dlStep1');
    const step2 = backdrop.querySelector('#dlStep2');

    function close() {
      backdrop.classList.remove('open');
      step1.style.display = 'block';
      step2.style.display = 'none';
      pendingUrl = '';
    }

    backdrop.querySelector('#dlCancelBtn').addEventListener('click', close);
    backdrop.addEventListener('click', (e) => { if (e.target === backdrop) close(); });
    backdrop.querySelector('#dlOkStep1').addEventListener('click', () => {
      step1.style.display = 'none';
      step2.style.display = 'block';
    });
    backdrop.querySelector('#dlBackStep1').addEventListener('click', () => {
      step2.style.display = 'none';
      step1.style.display = 'block';
    });
    backdrop.querySelector('#dlConfirmDownload').addEventListener('click', () => {
      const url = pendingUrl;
      close();
      if (url) {
        window.location.assign(url);
      }
    });

    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[href]');
      if (!a || a.dataset.glydeBypass === '1') return;
      const href = a.getAttribute('href') || '';
      if (!/\.(msi|apk|appimage)(\?|$)/i.test(href)) return;
      e.preventDefault();
      pendingUrl = a.href;
      step1.style.display = 'block';
      step2.style.display = 'none';
      backdrop.classList.add('open');
    });
  }

  renderNav();
  initScrollMotion();
  initReveals();
  initStory();
  initDemos();
  initDownloadNotice();

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register(`${base}sw.js`).catch(() => {});
  }
})();

// Dynamic Scrolling: Progress bar, scroll reveals & subtle hero parallax
(function () {
  const line = document.createElement('div');
  line.className = 'glyde-scroll-line';
  document.body.appendChild(line);

  function updateScroll() {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const pct = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    document.documentElement.style.setProperty('--glyde-scroll', pct.toFixed(4));
    line.classList.toggle('active', window.scrollY > 24);
  }
  window.addEventListener('scroll', updateScroll, { passive: true });
  updateScroll();

  const items = document.querySelectorAll('.product-card, .feature-card, .spec-item, .hero-media, .demo-card, section');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry, idx) => {
        if (entry.isIntersecting) {
          entry.target.style.transitionDelay = `${Math.min(idx * 35, 180)}ms`;
          entry.target.classList.add('glyde-dyn-reveal', 'is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.06, rootMargin: '0px 0px -30px 0px' });

    items.forEach((el) => {
      el.classList.add('glyde-dyn-reveal');
      io.observe(el);
    });
  }
})();
