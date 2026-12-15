// Shared helpers for Windows Playtool windows
window.N = {
  lights() {
    return `<div class="lights nodrag">
      <button class="c" title="Close" data-send="win:close"><svg viewBox="0 0 8 8"><path d="M1.5 1.5l5 5M6.5 1.5l-5 5"/></svg></button>
      <button class="m" title="Minimize" data-send="win:min"><svg viewBox="0 0 8 8"><path d="M1.2 4h5.6"/></svg></button>
      <button class="z" title="Zoom" data-send="win:max"><svg viewBox="0 0 8 8"><path d="M2 6V2.6L5.4 6zM6 2v3.4L2.6 2z" fill="rgba(0,0,0,.55)" stroke="none"/></svg></button>
    </div>`;
  },
  initials(name) {
    const w = String(name || '?').replace(/[’'].*$/, '').split(/\s+/).filter(Boolean);
    return ((w[0] || '?')[0] + (w[1] ? w[1][0] : '')).toUpperCase();
  },
  size(b) {
    if (b == null) return '';
    if (b < 1000) return `${b} bytes`;
    const u = ['KB', 'MB', 'GB', 'TB'];
    let i = -1;
    do { b /= 1000; i++; } while (b >= 1000 && i < u.length - 1);
    return `${b >= 100 ? Math.round(b) : b.toFixed(1)} ${u[i]}`;
  },
  date(iso) {
    if (!iso) return '';
    const d = new Date(iso), now = new Date();
    const t = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    const day = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
    const diff = (day(now) - day(d)) / 864e5;
    if (diff === 0) return `Today at ${t}`;
    if (diff === 1) return `Yesterday at ${t}`;
    return `${d.toLocaleDateString([], { day: 'numeric', month: 'long', year: 'numeric' })} at ${t}`;
  },
  esc(s) { return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); },
};
window.addEventListener('blur', () => document.body.classList.add('blurred'));
window.addEventListener('focus', () => document.body.classList.remove('blurred'));
// buttons with data-send="channel" message the main process (no inline handlers needed)
document.addEventListener('click', (e) => {
  const b = e.target.closest && e.target.closest('[data-send]');
  if (b) nimbus.send(b.dataset.send);
});
