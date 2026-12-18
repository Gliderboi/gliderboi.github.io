// Drop-in UI helper for all Glyde web/WebView2/Electron apps:
// 1. Shows a small frosted-glass box near the top-right corner when an update is available.
// 2. Shows a "What's New" modal the first time the app opens after an update.
(function (global) {
  function isNewer(latest, current) {
    const a = String(latest || '').split('.').map(Number);
    const b = String(current || '').split('.').map(Number);
    for (let i = 0; i < Math.max(a.length, b.length); i++) {
      const diff = (a[i] || 0) - (b[i] || 0);
      if (diff !== 0) return diff > 0;
    }
    return false;
  }

  function injectStyles() {
    if (document.getElementById('glyde-update-ui-css')) return;
    const st = document.createElement('style');
    st.id = 'glyde-update-ui-css';
    st.textContent = `
      .glyde-upd-toast {
        position: fixed; top: 14px; right: 14px; z-index: 99999;
        width: 290px; padding: 12px 14px; border-radius: 14px;
        background: rgba(28, 28, 32, 0.88); color: #f5f5f7;
        backdrop-filter: blur(20px) saturate(160%); -webkit-backdrop-filter: blur(20px) saturate(160%);
        border: 1px solid rgba(255, 255, 255, 0.14);
        box-shadow: 0 12px 32px rgba(0, 0, 0, 0.36);
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif;
        animation: glydeUpdSlide 0.3s cubic-bezier(0.22, 1, 0.36, 1);
      }
      @keyframes glydeUpdSlide { from { opacity: 0; transform: translateY(-10px) scale(0.96); } to { opacity: 1; transform: none; } }
      .glyde-upd-head { display: flex; align-items: center; justify-content: space-between; font-size: 12.5px; font-weight: 700; }
      .glyde-upd-close { border: none; background: transparent; color: #a1a1a6; font-size: 16px; cursor: pointer; line-height: 1; }
      .glyde-upd-body { font-size: 12px; color: #c7c7cc; margin: 6px 0 10px; line-height: 1.4; }
      .glyde-upd-actions { display: flex; gap: 8px; justify-content: flex-end; }
      .glyde-upd-btn { border: none; border-radius: 999px; padding: 5px 12px; font-size: 11.5px; font-weight: 600; cursor: pointer; }
      .glyde-upd-btn.primary { background: #0a84ff; color: #fff; text-decoration: none; }
      .glyde-upd-btn.ghost { background: rgba(255, 255, 255, 0.12); color: #f5f5f7; }
      .glyde-wn-backdrop {
        position: fixed; inset: 0; z-index: 100000;
        background: rgba(0, 0, 0, 0.48); backdrop-filter: blur(8px);
        display: grid; place-items: center; padding: 20px;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif;
      }
      .glyde-wn-card {
        width: min(440px, 100%); border-radius: 20px; padding: 26px 26px 22px;
        background: #1c1c1e; color: #f5f5f7;
        border: 1px solid rgba(255, 255, 255, 0.14);
        box-shadow: 0 24px 70px rgba(0, 0, 0, 0.55);
      }
      .glyde-wn-badge { display: inline-block; font-size: 11px; font-weight: 700; color: #0a84ff; background: rgba(10, 132, 255, 0.16); padding: 3px 9px; border-radius: 999px; margin-bottom: 10px; }
      .glyde-wn-title { margin: 0 0 8px; font-size: 21px; font-weight: 700; letter-spacing: -0.02em; }
      .glyde-wn-list { margin: 12px 0 20px; padding-left: 18px; font-size: 13px; color: #d1d1d6; line-height: 1.55; }
      .glyde-wn-btn { width: 100%; height: 38px; border: none; border-radius: 10px; background: #0a84ff; color: #fff; font-size: 13.5px; font-weight: 600; cursor: pointer; }
    `;
    document.head.appendChild(st);
  }

  function showUpdateToast(entry, appId = 'app', force = false) {
    const seenKey = `glyde_upd_seen_${appId}_${entry.version}`;
    if (!force) {
      try {
        if (localStorage.getItem(seenKey) === '1') return;
        localStorage.setItem(seenKey, '1');
      } catch {}
    }
    injectStyles();
    if (document.querySelector('.glyde-upd-toast')) return;
    const box = document.createElement('div');
    box.className = 'glyde-upd-toast';
    box.innerHTML = `
      <div class="glyde-upd-head">
        <span>Update Available · v${entry.version}</span>
        <button type="button" class="glyde-upd-close" aria-label="Dismiss">&times;</button>
      </div>
      <div class="glyde-upd-body">${entry.notes || `${entry.name || 'A new update'} is ready to download.`}</div>
      <div class="glyde-upd-actions">
        <button type="button" class="glyde-upd-btn ghost">Later</button>
        <a class="glyde-upd-btn primary" id="glydeUpdAction" href="${entry.url}" target="_blank" rel="noopener noreferrer">Update</a>
      </div>
    `;
    box.querySelector('.glyde-upd-close').onclick = () => box.remove();
    box.querySelector('.ghost').onclick = () => box.remove();
    const act = box.querySelector('#glydeUpdAction');
    if (typeof global.GlydeUpdateUI?.onInstallClick === 'function') {
      act.addEventListener('click', (e) => {
        e.preventDefault();
        act.textContent = 'Updating…';
        act.style.pointerEvents = 'none';
        global.GlydeUpdateUI.onInstallClick(entry, box, act);
      });
    } else if (global.chrome?.webview?.postMessage && location.hostname === 'app.safari') {
      act.addEventListener('click', (e) => {
        e.preventDefault();
        act.textContent = 'Updating…';
        act.style.pointerEvents = 'none';
        global.chrome.webview.postMessage(JSON.stringify({ t: 'action', a: 'installUpdate' }));
      });
    }
    document.body.appendChild(box);
  }

  function showWhatsNewModal(appName, version, bullets) {
    const key = `glyde_whatsnew_seen_${appName}_${version}`;
    try { if (localStorage.getItem(key) === '1') return; localStorage.setItem(key, '1'); } catch {}
    injectStyles();
    const wrap = document.createElement('div');
    wrap.className = 'glyde-wn-backdrop';
    wrap.innerHTML = `
      <div class="glyde-wn-card" role="dialog" aria-modal="true">
        <span class="glyde-wn-badge">What’s New in v${version}</span>
        <h2 class="glyde-wn-title">${appName} Updated</h2>
        <ul class="glyde-wn-list">${(bullets || []).map((b) => `<li>${b}</li>`).join('')}</ul>
        <button type="button" class="glyde-wn-btn">Continue</button>
      </div>
    `;
    wrap.querySelector('.glyde-wn-btn').onclick = () => wrap.remove();
    document.body.appendChild(wrap);
  }

  async function init(opts) {
    const { appId, appName, currentVersion, manifestUrl, whatsNewBullets } = opts || {};
    if (Array.isArray(whatsNewBullets) && whatsNewBullets.length) {
      showWhatsNewModal(appName || appId, currentVersion, whatsNewBullets);
    }
    if (!manifestUrl) return;
    try {
      const sep = manifestUrl.includes('?') ? '&' : '?';
      const res = await fetch(`${manifestUrl}${sep}t=${Date.now()}`, { cache: 'no-store' });
      const data = await res.json();
      const entry = data?.apps?.[appId];
      if (entry && isNewer(entry.version, currentVersion)) {
        showUpdateToast(entry, appId, false);
      }
    } catch {}
  }

  async function checkNow(opts) {
    const { appId, currentVersion, manifestUrl } = opts || {};
    if (!manifestUrl) return { ok: false, message: 'No manifest URL configured.' };
    try {
      const sep = manifestUrl.includes('?') ? '&' : '?';
      const res = await fetch(`${manifestUrl}${sep}t=${Date.now()}`, { cache: 'no-store' });
      const data = await res.json();
      const entry = data?.apps?.[appId];
      if (entry && isNewer(entry.version, currentVersion)) {
        showUpdateToast(entry, appId, true);
        return { ok: true, hasUpdate: true, version: entry.version, url: entry.url };
      }
      return { ok: true, hasUpdate: false, version: currentVersion };
    } catch (e) {
      return { ok: false, message: e?.message || 'Could not reach update server.' };
    }
  }

  global.GlydeUpdateUI = { init, checkNow, showUpdateToast, showWhatsNewModal };
})(window);
