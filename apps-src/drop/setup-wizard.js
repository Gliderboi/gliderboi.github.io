(function () {
  var appName = document.title || 'Glyde App';
  var key = 'glyde_setup_done_' + appName.replace(/\W+/g, '_').toLowerCase();
  var alreadyDone = false;
  try { alreadyDone = localStorage.getItem(key) === '1'; } catch (e) {}
  var forceShow = location.search.indexOf('setup=1') !== -1;
  if (alreadyDone && !forceShow) return;

  function applyTheme(t) {
    try { localStorage.setItem('glyde_theme', t); } catch (e) {}
    if (t === 'dark') document.documentElement.style.colorScheme = 'dark';
    else if (t === 'light') document.documentElement.style.colorScheme = 'light';
    else document.documentElement.style.colorScheme = '';
  }

  var overlay = document.createElement('div');
  overlay.id = 'glydeSetupWizard';
  overlay.setAttribute('style', [
    'position:fixed', 'inset:0', 'z-index:2147483647',
    'display:flex', 'align-items:center', 'justify-content:center',
    'padding:20px', 'background:rgba(0,0,0,0.62)',
    'backdrop-filter:blur(18px)', '-webkit-backdrop-filter:blur(18px)',
    'font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif'
  ].join(';'));

  overlay.innerHTML = [
    '<div style="width:100%;max-width:440px;background:#1c1c1e;color:#f5f5f7;border-radius:24px;padding:28px;border:1px solid rgba(255,255,255,0.14);box-shadow:0 32px 80px rgba(0,0,0,0.55);text-align:center">',
    alreadyDone
      ? '<div style="display:inline-block;padding:4px 12px;border-radius:999px;background:rgba(48,209,88,0.18);color:#30d158;font-size:12px;font-weight:600;margin-bottom:12px">Looks like you already got this!</div>'
      : '<div style="display:inline-block;padding:4px 12px;border-radius:999px;background:rgba(0,113,227,0.22);color:#64d2ff;font-size:12px;font-weight:600;margin-bottom:12px">100% Free &middot; Safe &middot; Local-First</div>',
    '<h2 style="margin:0 0 8px;font-size:24px;letter-spacing:-0.03em">Welcome to ' + appName.replace(/</g, '&lt;') + '</h2>',
    '<p style="margin:0 0 20px;font-size:14px;color:#a1a1a6;line-height:1.5">Thank you for using Glyde Software. Zero ads, zero tracking &mdash; your files stay strictly on your device.</p>',
    '<div style="text-align:left;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:16px;padding:14px;margin-bottom:18px">',
    '<div style="font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:0.06em;color:#a1a1a6;margin-bottom:10px">Customize your experience</div>',
    '<div style="display:flex;gap:8px;justify-content:space-between">',
    '<button type="button" data-gtheme="system" style="flex:1;padding:9px;border-radius:10px;border:1px solid rgba(255,255,255,0.18);background:#0071e3;color:#fff;font-size:13px;font-weight:600;cursor:pointer">System</button>',
    '<button type="button" data-gtheme="light" style="flex:1;padding:9px;border-radius:10px;border:1px solid rgba(255,255,255,0.18);background:rgba(255,255,255,0.08);color:#fff;font-size:13px;font-weight:600;cursor:pointer">Light</button>',
    '<button type="button" data-gtheme="dark" style="flex:1;padding:9px;border-radius:10px;border:1px solid rgba(255,255,255,0.18);background:rgba(255,255,255,0.08);color:#fff;font-size:13px;font-weight:600;cursor:pointer">Dark</button>',
    '</div></div>',
    '<p style="margin:0 0 18px;font-size:12px;color:#8e8e93">By continuing, you agree to our <a href="https://gliderboi.github.io/privacy.html" target="_blank" rel="noopener" style="color:#64d2ff">Privacy Policy</a>.</p>',
    '<button type="button" id="glydeSetupGo" style="width:100%;padding:13px;border-radius:999px;border:0;background:#0071e3;color:#fff;font-size:15px;font-weight:600;cursor:pointer">Launch ' + appName.replace(/</g, '&lt;') + '</button>',
    '</div>'
  ].join('');

  function mount() {
    document.body.appendChild(overlay);
    var btns = overlay.querySelectorAll('[data-gtheme]');
    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        btns.forEach(function (x) { x.style.background = 'rgba(255,255,255,0.08)'; });
        b.style.background = '#0071e3';
        applyTheme(b.getAttribute('data-gtheme'));
      });
    });
    document.getElementById('glydeSetupGo').addEventListener('click', function () {
      try { localStorage.setItem(key, '1'); } catch (e) {}
      overlay.remove();
    });
  }

  if (document.body) mount();
  else document.addEventListener('DOMContentLoaded', mount);
})();
