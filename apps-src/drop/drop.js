const $ = (s) => document.querySelector(s);
const people = $('#people');
let state = { devices: [], mode: 'off', radio: true, history: [], pc: '' };
const jobs = {};       // job -> { device, count, index, total, before, lastSize, t0 }
const byDevice = {};   // device -> job
const COLORS = [['#64D2FF', '#0A84FF'], ['#FFB340', '#FF6A00'], ['#7DE38E', '#28A745'], ['#DA8FFF', '#8E44EC'], ['#FF8FA3', '#FF2D55'], ['#A5ABB6', '#6E737D']];
const colorFor = (id) => COLORS[[...id].reduce((a, c) => a + c.charCodeAt(0), 0) % COLORS.length];
const PHONE = '<svg viewBox="0 0 24 24"><rect x="7" y="2.5" width="10" height="19" rx="2.6"/><path d="M10.5 18.5h3"/></svg>';
const LAPTOP = '<svg viewBox="0 0 24 24"><rect x="4.5" y="5" width="15" height="10.5" rx="1.6"/><path d="M2.5 19h19"/></svg>';
const CHECK = '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const BOLT = '<svg viewBox="0 0 24 24"><path d="M13.5 2.5L5 13.5h6l-1 8 8.5-11h-6z"/></svg>';
const glyph = (d) => (d.kind === 'Computer' ? LAPTOP : PHONE);

// ── views ──
document.querySelectorAll('.sb-item[data-view]').forEach((b) => b.addEventListener('click', () => showView(b.dataset.view)));
document.querySelector('.sb-item[data-act="downloads"]').addEventListener('click', () => nimbus.send('drop:downloads'));
function showView(v) {
  document.querySelectorAll('.sb-item[data-view]').forEach((b) => b.classList.toggle('active', b.dataset.view === v));
  document.querySelectorAll('.view').forEach((s) => s.classList.toggle('hidden', s.id !== v));
  $('#ttl').textContent = v === 'recents' ? 'Recents' : 'Drop';
  if (v === 'recents') renderHistory();
}

// ── phones ──
function avatarHtml(d, size) {
  const [a, b] = colorFor(d.id);
  return `<div class="avatar" style="background:linear-gradient(160deg,${a},${b})${size ? `;width:${size}px;height:${size}px` : ''}">${glyph(d)}<div class="badge-ok">${CHECK}</div></div>`;
}
function render() {
  const list = state.devices;
  $('#btOff').classList.toggle('hidden', state.radio !== false);
  $('#empty').classList.toggle('hidden', list.length > 0);
  // keep existing bubbles (so animations and progress don't restart); add/remove the rest
  const seen = new Set();
  list.forEach((d, i) => {
    seen.add(d.id);
    let el = people.querySelector(`.person[data-id="${CSS.escape(d.id)}"]`);
    if (!el) {
      el = document.createElement('div');
      el.className = 'person';
      el.dataset.id = d.id;
      el.style.animationDelay = `${i * 70}ms`;
      el.title = 'Drop files here, or click to choose files';
      el.innerHTML = `<div class="rw"><svg class="ring" viewBox="0 0 88 88"><circle class="bg" cx="44" cy="44" r="42"/><circle class="fg" cx="44" cy="44" r="42"/></svg>${avatarHtml(d)}</div>
        <div class="pname"></div><div class="pstatus"></div><button class="pcancel">Cancel</button>`;
      el.querySelector('.avatar').insertAdjacentHTML('beforeend', '<div class="fastbadge" title="Fast Wi-Fi transfer (Quick Share)">' + BOLT + '</div>');
      people.appendChild(el);
    }
    el.querySelector('.pname').textContent = d.name;
    el.classList.toggle('fast', d.via === 'quickshare');
    const st = el.querySelector('.pstatus');
    if (!byDevice[d.id] && !st.dataset.sticky) { st.textContent = d.via === 'quickshare' ? 'Fast · Wi-Fi' : 'Bluetooth'; st.className = 'pstatus' + (d.via === 'quickshare' ? ' fasttxt' : ''); }
  });
  people.querySelectorAll('.person').forEach((el) => { if (!seen.has(el.dataset.id)) el.remove(); });
  // sidebar list
  $('#sbPhones').innerHTML = list.map((d) => {
    const [a, b] = colorFor(d.id);
    return `<button class="sb-item sb-phone" data-id="${N.esc(d.id)}"><span class="dot" style="background:linear-gradient(160deg,${a},${b})">${glyph(d)}</span>
      <span class="nm">${N.esc(d.name)}</span>${d.via === 'quickshare' ? '<span class="sbfast" title="Fast Wi-Fi">' + BOLT + '</span>' : d.connected ? '<span class="on" title="Connected"></span>' : ''}</button>`;
  }).join('');
  // discoverability
  $('#mode').value = state.mode === 'everyone' ? 'everyone' : state.mode;
  document.body.classList.toggle('mode-off', state.mode === 'off');
  const chip = $('#recvChip');
  chip.className = 'sb-foot ' + (state.mode === 'everyone' ? 'everyone' : state.mode === 'paired' ? 'on' : '');
  const mins = state.until ? Math.max(1, Math.round((state.until - Date.now()) / 60000)) : 0;
  chip.innerHTML = `<i></i>${state.mode === 'off' ? 'Receiving is off' : state.mode === 'everyone' ? `Discoverable · ${mins} min left` : 'Receiving from paired phones'}`;
  $('#pcName').textContent = state.pc ? `This PC appears as “${state.pc}” on your phone` : '';
  $('#recentCount').textContent = state.history && state.history.length ? state.history.length : '';
}
$('#sbPhones').addEventListener('click', (e) => {
  const b = e.target.closest('.sb-phone');
  if (!b) return;
  showView('nearby');
  const el = people.querySelector(`.person[data-id="${CSS.escape(b.dataset.id)}"]`);
  if (el) { el.classList.remove('over'); void el.offsetWidth; el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; el.style.animationDelay = '0ms'; }
});

function personEl(id) { return id ? people.querySelector(`.person[data-id="${CSS.escape(id)}"]`) : null; }
function setStatus(id, text, cls = '', sticky = 0) {
  const el = personEl(id);
  if (!el) return;
  const s = el.querySelector('.pstatus');
  s.textContent = text; s.className = 'pstatus ' + cls;
  if (sticky) { s.dataset.sticky = '1'; setTimeout(() => { delete s.dataset.sticky; if (!byDevice[id]) { el.classList.remove('sent'); render(); } }, sticky); }
}
function setRing(id, frac) {
  const el = personEl(id);
  if (el) el.querySelector('.ring .fg').style.strokeDashoffset = String(264 * (1 - Math.max(0, Math.min(1, frac))));
}

async function send(id, paths) {
  if (!paths.length) return;
  if (byDevice[id]) { setStatus(id, 'Busy — one at a time', 'bad', 2500); return; }
  const r = await nimbus.invoke('drop:send', id, paths);
  if (!r.ok) setStatus(id, r.error || 'Couldn’t send', 'bad', 4000);
}
people.addEventListener('click', async (e) => {
  const el = e.target.closest('.person');
  if (!el) return;
  if (e.target.closest('.pcancel')) { const j = byDevice[el.dataset.id]; if (j) nimbus.send('drop:cancel', j); return; }
  if (byDevice[el.dataset.id]) return;
  send(el.dataset.id, await nimbus.invoke('drop:pick'));
});
people.addEventListener('dragover', (e) => {
  e.preventDefault();
  const el = e.target.closest('.person');
  people.querySelectorAll('.person').forEach((x) => x.classList.toggle('over', x === el));
  e.dataTransfer.dropEffect = el ? 'copy' : 'none';
});
people.addEventListener('dragleave', (e) => { if (!people.contains(e.relatedTarget)) people.querySelectorAll('.over').forEach((x) => x.classList.remove('over')); });
people.addEventListener('drop', (e) => {
  e.preventDefault();
  const el = e.target.closest('.person');
  people.querySelectorAll('.over').forEach((x) => x.classList.remove('over'));
  if (el) send(el.dataset.id, [...e.dataTransfer.files].map((f) => nimbus.pathFor(f)).filter(Boolean));
});
document.addEventListener('dragover', (e) => e.preventDefault());
document.addEventListener('drop', (e) => e.preventDefault());

// ── live transfer updates ──
const fmtTime = (s) => (s < 60 ? `${Math.max(1, Math.round(s))} s` : `${Math.round(s / 60)} min`);
nimbus.on('drop:job', (m) => {
  if (m.dir === 'in') return incomingJob(m);
  const id = m.device;
  const el = personEl(id);
  if (m.stage === 'connecting') {
    jobs[m.job] = { device: id, count: m.count || 1, index: 0, total: m.total || 0, before: 0, lastSize: 0, t0: Date.now() };
    byDevice[id] = m.job;
    if (el) { el.classList.remove('sent', 'declined'); el.classList.add('busy', 'waiting'); }
    setRing(id, 0.25); setStatus(id, 'Connecting…');
    return;
  }
  const j = jobs[m.job];
  if (m.stage === 'waiting') {
    if (j) { j.before += j.lastSize; j.lastSize = 0; j.index++; }
    if (el) el.classList.add('waiting');
    setStatus(id, m.pin ? `Accept on phone · PIN ${m.pin}` : j && j.index > 1 ? `Waiting… (${j.index} of ${j.count})` : 'Waiting for your phone…');
    return;
  }
  if (m.stage === 'sending') { if (el) el.classList.remove('waiting'); setStatus(id, 'Sending…'); return; }
  // finished
  delete jobs[m.job]; if (byDevice[id] === m.job) delete byDevice[id];
  if (el) el.classList.remove('busy', 'waiting');
  if (m.stage === 'done') { setRing(id, 1); if (el) el.classList.add('sent'); setStatus(id, 'Sent', 'ok', 4500); setTimeout(() => setRing(id, 0), 1600); }
  else {
    setRing(id, 0);
    if (el) { el.classList.remove('declined'); void el.offsetWidth; el.classList.add('declined'); }
    setStatus(id, m.stage === 'declined' ? 'Declined' : m.stage === 'cancelled' ? 'Cancelled' : (m.error || 'Failed'), 'bad', 6000);
  }
});
nimbus.on('drop:progress', (m) => {
  if (m.dir === 'in') return incomingProgress(m);
  const j = jobs[m.job];
  if (!j) return;
  j.lastSize = m.size;
  const done = m.overall ? m.got : j.before + m.got, total = (m.overall ? m.size : j.total) || m.size || 1;
  setRing(j.device, done / total);
  const secs = (Date.now() - j.t0) / 1000, rate = done / Math.max(secs, 0.5);
  const left = rate > 0 ? (total - done) / rate : 0;
  setStatus(j.device, `${Math.round((done / total) * 100)}% · ${N.size(Math.round(rate))}/s${left > 1 ? ` · ${fmtTime(left)} left` : ''}`);
});

// incoming (phone -> PC)
const inCards = {};
function inCard(name, peer) {
  let c = inCards[name];
  if (!c) {
    c = document.createElement('div');
    c.className = 'in-card';
    c.innerHTML = `<div class="ic"><svg viewBox="0 0 24 24"><path d="M12 4v12M7 11l5 5 5-5M5 20h14"/></svg></div><div class="tx"><b></b><span></span><div class="bar"><i></i></div></div>`;
    $('#incoming').prepend(c);
    inCards[name] = c;
  }
  c.querySelector('b').textContent = name;
  if (peer) c.dataset.peer = peer;
  return c;
}
function incomingJob(m) {
  const c = inCard(m.name, m.peer);
  const span = c.querySelector('span');
  if (m.stage === 'receiving') span.textContent = `From ${m.peer} · starting…`;
  else if (m.stage === 'done') {
    c.classList.add('done'); span.textContent = `From ${c.dataset.peer || m.peer} · saved to Downloads`;
    c.querySelector('.bar i').style.width = '100%';
    setTimeout(() => { c.classList.add('out'); setTimeout(() => { c.remove(); delete inCards[m.name]; }, 450); }, 5000);
  } else {
    span.textContent = m.error === 'declined' ? 'Declined' : `Failed — ${m.error || 'connection lost'}`;
    setTimeout(() => { c.classList.add('out'); setTimeout(() => { c.remove(); delete inCards[m.name]; }, 450); }, 4000);
  }
}
function incomingProgress(m) {
  const c = inCard(m.name);
  const pct = m.size ? Math.min(100, Math.round((m.got / m.size) * 100)) : 0;
  c.querySelector('.bar i').style.width = pct + '%';
  c.querySelector('span').textContent = `From ${c.dataset.peer || 'phone'} · ${N.size(m.got)}${m.size ? ' of ' + N.size(m.size) : ''}`;
}

// ── discoverability ──
$('#mode').addEventListener('change', (e) => nimbus.send('drop:mode', e.target.value));
$('#radioOn').addEventListener('click', async () => {
  const ok = await nimbus.invoke('drop:radio-on');
  if (!ok) nimbus.send('drop:bt-settings');
});

// ── recents ──
const ARROW_IN = '<svg viewBox="0 0 16 16"><path d="M8 3v10M4 9l4 4 4-4"/></svg>';
const ARROW_OUT = '<svg viewBox="0 0 16 16"><path d="M8 13V3M4 7l4-4 4 4"/></svg>';
function renderHistory() {
  const h = state.history || [];
  $('#recEmpty').classList.toggle('hidden', h.length > 0);
  $('#clearHist').classList.toggle('hidden', !h.length);
  $('#recList').innerHTML = h.map((it, i) => `<div class="rec" data-i="${i}" style="animation-delay:${Math.min(i, 12) * 30}ms">
      <div class="ph" data-thumb="${N.esc(it.path || '')}"></div>
      <div class="tx"><div class="nm">${N.esc(it.name)}</div>
        <div class="mt">${it.dir === 'in' ? ARROW_IN : ARROW_OUT}${it.dir === 'in' ? 'From' : 'To'} ${N.esc(it.peer || 'phone')} · ${N.size(it.size || 0)} · ${N.esc(N.date(new Date(it.time).toISOString()))}</div></div>
      <div class="acts">${it.path ? '<button data-a="open">Open</button><button data-a="reveal">Show</button>' : ''}</div></div>`).join('');
  $('#recList').querySelectorAll('[data-thumb]').forEach(async (ph) => {
    if (!ph.dataset.thumb) return;
    const src = await nimbus.invoke('drop:thumb', ph.dataset.thumb);
    if (src && ph.isConnected) { const img = new Image(); img.src = src; ph.replaceWith(img); }
  });
}
$('#recList').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-a]');
  if (!b) return;
  const it = state.history[Number(b.closest('.rec').dataset.i)];
  nimbus.send(b.dataset.a === 'open' ? 'drop:open' : 'drop:reveal', it.path);
});
$('#recList').addEventListener('dblclick', (e) => {
  const r = e.target.closest('.rec');
  if (r) { const it = state.history[Number(r.dataset.i)]; if (it.path) nimbus.send('drop:open', it.path); }
});
$('#clearHist').addEventListener('click', () => nimbus.send('drop:clear-history'));

// ── sheets ──
const back = $('#sheetBack'), sheet = $('#sheet');
function openSheet(html) { sheet.innerHTML = html; back.classList.add('show'); }
function closeSheet() { back.classList.remove('show'); }
back.addEventListener('click', (e) => { if (e.target === back) closeSheet(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSheet(); });

function addPhone() {
  nimbus.send('drop:mode', 'everyone'); // be discoverable while pairing
  openSheet(`<h2>Add a Phone</h2>
    <div class="sub">Drop works with Android’s built-in sharing — nothing to install on the phone.</div>
    <div class="discover-live"><i></i>This PC is discoverable as <b>“${N.esc(state.pc)}”</b> for 10 minutes</div>
    <div class="sub"><b>⚡ Fast (Quick Share over Wi-Fi)</b> — keep the phone on the same Wi-Fi as this PC.</div>
    <ol class="steps">
      <li><div><b>Phone → PC:</b> Share a file → <b>Quick Share</b> → tap <code>${N.esc(state.pc)}</code>.</div></li>
      <li><div><b>PC → Phone:</b> swipe down on the phone → <b>Quick Share</b> → <b>Everyone (10 minutes)</b>. It appears here with ⚡ — drop files on it.</div></li>
    </ol>
    <div class="sub"><b>Bluetooth (works anywhere, slower)</b> — pair once:</div>
    <ol class="steps">
      <li><div>On the phone: <b>Settings → Connections → Bluetooth</b>, tap <code>${N.esc(state.pc)}</code>.</div></li>
      <li><div>Check the code matches, tap <b>Pair</b> on the phone, then <b>Allow</b> on this PC.</div></li>
    </ol>
    <div class="row"><button class="btn" id="sOpenBt">Open Bluetooth Settings</button><button class="btn primary" id="sDone">Done</button></div>`);
  $('#sOpenBt').onclick = () => nimbus.send('drop:bt-settings');
  $('#sDone').onclick = async () => { closeSheet(); apply(await nimbus.invoke('drop:refresh')); };
}
$('#addPhone').addEventListener('click', addPhone);
$('#emptyAdd').addEventListener('click', addPhone);

// Explorer "Send with Drop" / Preview → choose a phone
nimbus.on('drop:share', (paths) => {
  showView('nearby');
  const names = paths.map((p) => p.split(/[\\/]/).pop());
  const list = state.devices;
  openSheet(`<h2>Send ${paths.length === 1 ? '1 item' : paths.length + ' items'}</h2>
    <div class="chips">${names.slice(0, 8).map((n) => `<span class="chip">${N.esc(n)}</span>`).join('')}${names.length > 8 ? `<span class="chip">+${names.length - 8} more</span>` : ''}</div>
    ${list.length ? `<div class="sub">Choose a phone:</div><div class="pick">${list.map((d, i) => `<div class="person" data-id="${N.esc(d.id)}" style="animation-delay:${i * 60}ms"><div class="rw">${avatarHtml(d)}</div><div class="pname">${N.esc(d.name)}</div></div>`).join('')}</div>`
      : '<div class="sub">No paired phones yet — add your phone first.</div>'}
    <div class="row">${list.length ? '' : '<button class="btn" id="sAdd">Add Phone…</button>'}<button class="btn" id="sCancel">Cancel</button></div>`);
  sheet.querySelectorAll('.pick .person').forEach((el) => el.addEventListener('click', () => { closeSheet(); send(el.dataset.id, paths); }));
  $('#sCancel').onclick = closeSheet;
  const a = $('#sAdd'); if (a) a.onclick = addPhone;
});

// ── state ──
function apply(s) { if (!s) return; state = { ...state, ...s }; render(); if (!$('#recents').classList.contains('hidden')) renderHistory(); }
nimbus.on('drop:devices', apply);
nimbus.on('drop:history', (h) => { state.history = h; render(); if (!$('#recents').classList.contains('hidden')) renderHistory(); });
nimbus.invoke('drop:state').then(apply);
setInterval(() => { if (document.visibilityState === 'visible') nimbus.invoke('drop:refresh').then(apply); }, 20000);
setInterval(render, 30000); // keeps the "minutes left" label fresh
window.addEventListener('focus', () => nimbus.invoke('drop:refresh').then(apply));
