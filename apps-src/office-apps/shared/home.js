/* Home screen for Write, Cells and Slides (start screen in the spirit of Office's, with our Apple-style look):
   left sidebar (Home, New, Open, Account, Settings), template designs, recent files that reopen in one click. */
(function () {
  'use strict';
  const app = location.pathname.includes('/cells/') ? 'cells' : location.pathname.includes('/slides/') ? 'slides' : 'write';
  const NAME = { write: 'Write', cells: 'Cells', slides: 'Slides' }[app];
  const KIND = { write: 'document', cells: 'workbook', slides: 'presentation' }[app];
  const API = () => app === 'write' ? window.LumenWrite : app === 'cells' ? window.LumenCells : window.LumenSlides;
  const host = !!(window.chrome && window.chrome.webview);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const svg = (n) => window.LumenIcons ? LumenIcons.svg(n) : '';
  const toast = (m, t) => window.Lumen && Lumen.toast(m, t);
  const appOf = (name) => { const e = (String(name).match(/\.([^.]+)$/) || [, ''])[1].toLowerCase(); return ['xlsx', 'xlsm', 'csv', 'tsv'].includes(e) ? 'cells' : e === 'pptx' ? 'slides' : 'write'; };

  /* ================= recent files ================= */
  const RKEY = 'lumen-recent';
  const readList = () => { try { return JSON.parse(localStorage.getItem(RKEY) || '[]'); } catch (e) { return []; } };
  const writeList = (l) => { try { localStorage.setItem(RKEY, JSON.stringify(l.slice(0, 40))); } catch (e) { } };
  let dbp = null;
  function db() {
    if (!dbp) dbp = new Promise((res, rej) => { const r = indexedDB.open('lumen-office', 1); r.onupgradeneeded = () => r.result.createObjectStore('handles'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    return dbp;
  }
  async function idb(mode, fn) { const d = await db(); return new Promise((res, rej) => { const tx = d.transaction('handles', mode); const st = tx.objectStore('handles'); const r = fn(st); tx.oncomplete = () => res(r && r.result); tx.onerror = () => rej(tx.error); }); }
  const Recent = {
    list: () => readList(),
    async add(name, handle) {
      if (!name) return;
      const path = handle && handle.path ? handle.path : null;
      const isFsHandle = handle && typeof handle.getFile === 'function';
      if (!path && !isFsHandle) return;  // dropped files can't be reopened later
      let l = readList();
      let old = path ? l.find(x => x.path === path) : null;
      if (!old && isFsHandle) {
        for (const x of l) {
          if (x.path || x.name !== name) continue;
          try { const h = await idb('readonly', st => st.get(x.id)); if (h && await h.isSameEntry(handle)) { old = x; break; } } catch (e) { }
        }
      }
      const id = old ? old.id : 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      l = l.filter(x => x.id !== id);
      l.unshift({ id, name, app: appOf(name), when: Date.now(), path, pinned: old ? !!old.pinned : false });
      writeList(l);
      if (isFsHandle) try { await idb('readwrite', st => st.put(handle, id)); } catch (e) { }
      if (overlay && !overlay.hidden) render();
    },
    remove(id) { writeList(readList().filter(x => x.id !== id)); idb('readwrite', st => st.delete(id)).catch(() => { }); render(); },
    pin(id) { const l = readList(); const x = l.find(y => y.id === id); if (x) { x.pinned = !x.pinned; writeList(l); render(); } },
  };
  window.LumenRecent = Recent;

  async function openRecent(e) {
    const L = API();
    if (L.state && L.state.dirty && !(await Lumen.confirmBox('Discard changes?', 'This ' + KIND + ' has unsaved changes. Open another file anyway?', 'Discard'))) return;
    try {
      if (e.path) {
        if (!host) { toast('Reopening by location works in the installed apps.'); return; }
        const r = await fetch('/_reopen', { method: 'POST', headers: { 'X-Lumen': '1', 'Content-Type': 'application/json' }, body: JSON.stringify({ path: e.path }) });
        if (!r.ok) { toast('"' + e.name + '" was moved or deleted.', 5000); return; }
        const tok = (await r.json()).token;
        const fr = await fetch('/_file/' + tok);
        const file = new File([await fr.blob()], e.name);
        await L.loadFile(file, { lumenToken: tok, name: e.name, path: e.path });
        Recent.add(e.name, { path: e.path });
        hide(); return;
      }
      const h = await idb('readonly', st => st.get(e.id));
      if (h) {
        let p = await h.queryPermission({ mode: 'readwrite' });
        if (p !== 'granted') p = await h.requestPermission({ mode: 'readwrite' });
        if (p === 'granted') { const f = await h.getFile(); await L.loadFile(f, h); Recent.add(f.name, h); hide(); return; }
      }
    } catch (err) { console.warn(err); }
    toast('Could not reopen "' + e.name + '". Use Open to find it.', 5000);
  }

  /* ================= templates ================= */
  const PB = '<div class="pb" contenteditable="false"></div>';
  const P = (t, st) => '<p' + (st ? ' style="' + st + '"' : '') + '>' + t + '</p>';
  const S = (t, st) => '<span style="' + st + '">' + t + '</span>';
  const WRITE = [
    { id: 'blank', name: 'Blank document', html: '<p><br></p>' },
    {
      id: 'project', name: 'School project', title: 'Physics Project',
      html: P(S('YOUR SCHOOL NAME', 'font-size:16pt;color:#1f3864'), 'text-align:center') + P(S('Affiliated to Central Board of Secondary Education', 'font-size:10pt;color:#595959'), 'text-align:center') + '<p><br></p><p><br></p>' +
        P(S('<b>PHYSICS INVESTIGATORY PROJECT</b>', 'font-size:24pt;color:#2f5496'), 'text-align:center') + P(S('Topic: Your project title', 'font-size:16pt'), 'text-align:center') + '<p><br></p><p><br></p>' +
        P(S('Submitted by', 'font-size:12pt;color:#595959'), 'text-align:center') + P(S('<b>Student Name</b>', 'font-size:14pt'), 'text-align:center') + P('Class XII · Roll No. 00', 'text-align:center') + '<p><br></p>' +
        P(S('Under the guidance of', 'font-size:12pt;color:#595959'), 'text-align:center') + P(S('<b>Teacher Name</b>', 'font-size:14pt'), 'text-align:center') + P('Department of Physics', 'text-align:center') + P('Session 2026–27', 'text-align:center') + PB +
        P(S('<b>CERTIFICATE</b>', 'font-size:18pt;color:#2f5496'), 'text-align:center') + '<p>This is to certify that <b>Student Name</b> of Class XII has completed the project titled "<b>Your project title</b>" under my guidance during the academic session 2026–27, as part of the Physics practical examination conducted by CBSE.</p><p><br></p><p>Teacher\'s signature ____________________ &nbsp;&nbsp;&nbsp;&nbsp; Examiner\'s signature ____________________</p>' + PB +
        P(S('<b>ACKNOWLEDGEMENT</b>', 'font-size:18pt;color:#2f5496'), 'text-align:center') + '<p>I would like to express my sincere gratitude to my Physics teacher, <b>Teacher Name</b>, for guidance and support throughout this project. I also thank our Principal and the school for providing the lab facilities, and my family and friends for their encouragement.</p>' + PB +
        P(S('<b>INDEX</b>', 'font-size:18pt;color:#2f5496'), 'text-align:center') +
        '<table><tr><td><b>S. No.</b></td><td><b>Topic</b></td><td><b>Page</b></td></tr>' + ['Introduction', 'Aim', 'Apparatus', 'Theory', 'Procedure', 'Observations', 'Result', 'Precautions', 'Bibliography'].map((t, i) => '<tr><td>' + (i + 1) + '</td><td>' + t + '</td><td></td></tr>').join('') + '</table>' + PB +
        '<h1>Introduction</h1><p>Write a short introduction to your topic here.</p><h1>Aim</h1><p>To study …</p><h1>Apparatus</h1><ul><li>Item one</li><li>Item two</li></ul><h1>Theory</h1><p>Explain the physics behind the experiment.</p><h1>Procedure</h1><ol><li>First step</li><li>Second step</li></ol><h1>Observations</h1><table><tr><td><b>S. No.</b></td><td><b>Reading 1</b></td><td><b>Reading 2</b></td></tr><tr><td>1</td><td></td><td></td></tr><tr><td>2</td><td></td><td></td></tr></table><h1>Result</h1><p>State your result.</p><h1>Precautions</h1><ul><li>Precaution one</li></ul><h1>Bibliography</h1><ul><li>NCERT Physics, Class XII</li></ul>',
    },
    {
      id: 'resume', name: 'Modern résumé', title: 'Résumé',
      html: P(S('<b>Your Name</b>', 'font-size:30pt;color:#1f3864'), 'margin-bottom:0') + P(S('Product Designer', 'font-size:14pt;color:#2f5496')) + P(S('you@example.com · +91 98765 43210 · City, Country · linkedin.com/in/you', 'font-size:10pt;color:#595959')) + '<hr>' +
        '<h2>Profile</h2><p>Two or three lines about who you are, what you are good at and what you are looking for.</p>' +
        '<h2>Experience</h2><p><b>Job title</b> — Company · 2024–present</p><ul><li>An achievement with a number in it</li><li>Another result you are proud of</li></ul><p><b>Job title</b> — Company · 2021–2024</p><ul><li>What you did and the impact it had</li></ul>' +
        '<h2>Education</h2><p><b>Degree, subject</b> — University · 2021</p>' +
        '<h2>Skills</h2><p>Skill one · Skill two · Skill three · Skill four · Skill five</p>',
    },
    {
      id: 'letter', name: 'Cover letter', title: 'Cover letter',
      html: P(S('<b>Your Name</b>', 'font-size:20pt;color:#1f3864')) + P(S('Street address · City · you@example.com · +91 98765 43210', 'font-size:10pt;color:#595959')) + '<p><br></p><p>12 November 2026</p><p><br></p><p>Hiring Manager<br>Company Name<br>Street address<br>City</p><p><br></p><p>Dear Hiring Manager,</p><p>I am writing to apply for the position of <b>Job Title</b>. In my current role I … (one paragraph about your experience).</p><p>What excites me about Company Name is … (one paragraph about why them).</p><p>I would welcome the chance to discuss how I can help. Thank you for your time and consideration.</p><p><br></p><p>Sincerely,</p><p><br></p><p><b>Your Name</b></p>',
    },
    {
      id: 'report', name: 'Report', title: 'Report',
      html: '<p class="title">Report title</p><p class="subtitle">Subtitle or one-line summary</p>' + P(S('Author name · 12 November 2026', 'color:#595959')) + '<p><br></p><h1>Summary</h1><p>The main findings and recommendations in a few sentences.</p><h1>Introduction</h1><p>Background and the question this report answers.</p><h1>Findings</h1><h2>First finding</h2><p>Evidence and explanation.</p><h2>Second finding</h2><p>Evidence and explanation.</p><h1>Recommendations</h1><ol><li>First recommendation</li><li>Second recommendation</li></ol><h1>Conclusion</h1><p>Wrap up.</p>',
    },
    {
      id: 'essay', name: 'Essay', title: 'Essay',
      html: P(S('<b>Essay title</b>', 'font-size:20pt'), 'text-align:center') + P('Your Name · Class · 12 November 2026', 'text-align:center') + '<p><br></p><p style="text-indent:48px;line-height:2">Opening paragraph: hook, context and your main argument.</p><p style="text-indent:48px;line-height:2">Body paragraph: one idea, with evidence and explanation.</p><p style="text-indent:48px;line-height:2">Body paragraph: a second idea, with evidence and explanation.</p><p style="text-indent:48px;line-height:2">Conclusion: restate the argument and why it matters.</p><h2>Works cited</h2><p>Author, A. (2024). <i>Title of the book</i>. Publisher.</p>',
    },
    {
      id: 'notes', name: 'Meeting notes', title: 'Meeting notes',
      html: P(S('<b>Meeting notes</b>', 'font-size:24pt;color:#1f3864')) + '<table class="nb"><tr><td><b>Date</b></td><td>12 November 2026</td></tr><tr><td><b>Time</b></td><td>10:00 – 11:00</td></tr><tr><td><b>Attendees</b></td><td>Names</td></tr></table><h2>Agenda</h2><ol><li>First topic</li><li>Second topic</li><li>Any other business</li></ol><h2>Notes</h2><ul><li>Key point</li><li>Decision made</li></ul><h2>Action items</h2><table><tr><td><b>Task</b></td><td><b>Owner</b></td><td><b>Due</b></td></tr><tr><td>Do something</td><td>Name</td><td>Date</td></tr><tr><td><br></td><td></td><td></td></tr></table>',
    },
    {
      id: 'newsletter', name: 'Newsletter', title: 'Newsletter',
      html: P(S('<b>THE MONTHLY</b>', 'font-size:34pt;color:#c2410c;letter-spacing:2pt'), 'text-align:center;margin-bottom:0') + P(S('News and stories from our community · November 2026', 'color:#595959'), 'text-align:center') + '<hr>' + P(S('<b>Headline of the lead story</b>', 'font-size:20pt')) + '<p>Introduce the most important news of the month in a short, friendly paragraph. Add a picture with Insert → Picture.</p><h2>In this issue</h2><ul><li>First story</li><li>Second story</li><li>Upcoming events</li></ul><h2>Upcoming events</h2><table><tr><td><b>Date</b></td><td><b>Event</b></td><td><b>Place</b></td></tr><tr><td>20 Nov</td><td>Event name</td><td>Hall</td></tr></table>',
    },
  ];

  const CELLS = [
    { id: 'blank', name: 'Blank workbook', rows: [] },
    {
      id: 'budget', name: 'Monthly budget', title: 'Monthly budget', tint: 'DCF2E3', widths: [180, 110, 110, 110],
      rows: [['Monthly budget'], [], ['Category', 'Budget', 'Actual', 'Difference'],
        ...[['Rent', 15000, 15000], ['Groceries', 6000, 6450], ['Transport', 2500, 2100], ['Utilities', 2000, 1850], ['Phone & internet', 1000, 999], ['Eating out', 2500, 3200], ['Savings', 8000, 8000], ['Other', 1500, 900]].map((r, i) => [r[0], r[1], r[2], '=B' + (i + 4) + '-C' + (i + 4)]),
        ['Total', '=SUM(B4:B11)', '=SUM(C4:C11)', '=B12-C12']],
      title1: true, header: 2, total: 11, money: [1, 2, 3],
    },
    {
      id: 'marks', name: 'Marks & grades', title: 'Marks', tint: 'DCE8FA', widths: [150, 80, 90, 80, 80, 80, 80, 100, 70],
      rows: [['Class XII · Term marks'], [], ['Student', 'Physics', 'Chemistry', 'Maths', 'English', 'CS', 'Total', 'Percentage', 'Grade'],
        ...[['Aarav', 88, 79, 92, 85, 95], ['Diya', 91, 88, 85, 90, 89], ['Ishaan', 72, 68, 75, 80, 77], ['Meera', 95, 92, 98, 88, 97], ['Rohan', 64, 70, 58, 72, 69], ['Sara', 81, 85, 79, 91, 84]].map((r, i) => { const n = i + 4; return [...r, '=SUM(B' + n + ':F' + n + ')', '=G' + n + '/500', '=IF(H' + n + '>=0.9,"A1",IF(H' + n + '>=0.8,"A2",IF(H' + n + '>=0.7,"B1",IF(H' + n + '>=0.6,"B2","C"))))']; }),
        ['Class average', '=AVERAGE(B4:B9)', '=AVERAGE(C4:C9)', '=AVERAGE(D4:D9)', '=AVERAGE(E4:E9)', '=AVERAGE(F4:F9)', '=AVERAGE(G4:G9)', '=AVERAGE(H4:H9)']],
      title1: true, header: 2, total: 9, pct: [7], dec: [1, 2, 3, 4, 5, 6],
    },
    {
      id: 'invoice', name: 'Invoice', title: 'Invoice', tint: 'FDE7D6', widths: [240, 70, 110, 120],
      rows: [['INVOICE'], ['Invoice no. 0001 · 12 November 2026'], ['Bill to: Customer name, City'], [], ['Description', 'Qty', 'Unit price', 'Amount'],
        ['Design work', 10, 1500, '=B6*C6'], ['Printing', 200, 12, '=B7*C7'], ['Delivery', 1, 500, '=B8*C8'], [], ['', '', 'Subtotal', '=SUM(D6:D8)'], ['', '', 'GST 18%', '=D10*0.18'], ['', '', 'Total', '=D10+D11']],
      title1: true, header: 4, total: 11, money: [2, 3],
    },
    {
      id: 'tasks', name: 'Task tracker', title: 'Tasks', tint: 'EDE4FB', widths: [240, 120, 110, 110, 90],
      rows: [['Task tracker'], [], ['Task', 'Owner', 'Due', 'Status', 'Priority'],
        ['Plan the project', 'You', '15/11/2026', 'Done', 'High'], ['Collect data', 'Team', '20/11/2026', 'In progress', 'High'], ['Write the report', 'You', '28/11/2026', 'Not started', 'Medium'], ['Review', 'Teacher', '02/12/2026', 'Not started', 'Low']],
      title1: true, header: 2,
    },
    {
      id: 'expenses', name: 'Expense tracker', title: 'Expenses', tint: 'FFF4CC', widths: [110, 220, 140, 110],
      rows: [['Expense tracker'], [], ['Date', 'Description', 'Category', 'Amount'],
        ['01/11/2026', 'Groceries', 'Food', 1250], ['03/11/2026', 'Metro card', 'Transport', 500], ['05/11/2026', 'Movie', 'Fun', 350], ['08/11/2026', 'Books', 'Study', 899], [], ['', '', 'Total', '=SUM(D4:D8)']],
      title1: true, header: 2, total: 9, money: [3],
    },
  ];

  const SLIDES = [
    { id: 'blank', name: 'Blank presentation', theme: 'office', slides: [] },
    { id: 'school', name: 'School presentation', theme: 'ocean', slides: [['title', 'Topic of the presentation', 'Your Name · Class XII · School'], ['content', 'Introduction', ['What the topic is about', 'Why it matters', 'What we will cover']], ['content', 'Key points', ['First key point', 'Second key point', 'Third key point']], ['content', 'Conclusion', ['Summary of what we learned', 'One thing to remember']], ['title', 'Thank you', 'Questions?']] },
    { id: 'pitch', name: 'Pitch deck', theme: 'midnight', slides: [['title', 'Company name', 'Pitch deck · 2026'], ['content', 'The problem', ['Who has the problem', 'How painful it is today']], ['content', 'Our solution', ['What we built', 'Why it is better']], ['content', 'Market', ['Size of the opportunity', 'Who we sell to first']], ['content', 'Team', ['Founder one — role', 'Founder two — role']], ['title', 'Thank you', 'name@company.com']] },
    { id: 'minimal', name: 'Minimal', theme: 'paper', slides: [['title', 'A simple, elegant title', 'Subtitle'], ['content', 'One idea per slide', ['Keep text short', 'Let pictures speak']], ['title', 'The end', '']] },
    { id: 'bold', name: 'Bold', theme: 'sunset', slides: [['title', 'Make it bold', 'A presentation with energy'], ['content', 'Big ideas', ['First idea', 'Second idea']], ['title', 'Let\'s go', '']] },
    { id: 'update', name: 'Project update', theme: 'charcoal', slides: [['title', 'Project update', 'November 2026'], ['content', 'Progress', ['Done this month', 'In progress', 'Blocked']], ['content', 'Next steps', ['Next milestone', 'Help needed']], ['title', 'Thank you', '']] },
    { id: 'nature', name: 'Nature', theme: 'forest', slides: [['title', 'Title of your talk', 'Speaker name'], ['content', 'Overview', ['Point one', 'Point two', 'Point three']], ['title', 'Thank you', '']] },
  ];
  const TPL = { write: WRITE, cells: CELLS, slides: SLIDES }[app];

  async function useTemplate(t) {
    const L = API();
    if (L.state && L.state.dirty && !(await Lumen.confirmBox('Discard changes?', 'This ' + KIND + ' has unsaved changes. Start a new one anyway?', 'Discard'))) return;
    if (app === 'write') {
      L.useTemplate({ html: t.html, title: t.id === 'blank' ? 'Document1' : t.title });
    } else if (app === 'cells') {
      const F = window.Formula, wb = new F.Workbook(), sh = wb.sheets[0], MAXC = F.MAXC;
      const st = (o) => wb.styleId(o);
      const tint = t.tint || 'DCE8FA';
      t.rows.forEach((row, r) => row.forEach((v, c) => {
        if (v === '' || v == null) return;
        const cell = typeof v === 'string' && v[0] === '=' ? { f: v.slice(1) } : { v };
        let s = {};
        if (t.title1 && r === 0) s = { b: true, size: 18 };
        else if (t.header != null && r === t.header) s = { b: true, bg: tint, bb: 'thin:9AA5B1' };
        else if (t.total != null && r === t.total) s = { b: true, bt: 'thin:9AA5B1' };
        if (r > (t.header == null ? -1 : t.header)) {
          if ((t.money || []).includes(c)) s.nf = '#,##0.00';
          if ((t.pct || []).includes(c)) s.nf = '0.0%';
          if ((t.dec || []).includes(c) && r === t.total) s.nf = '0.0';
        }
        if (Object.keys(s).length) cell.s = st(s);
        sh.cells.set(r * MAXC + c, cell);
      }));
      (t.widths || []).forEach((w, c) => sh.colW.set(c, w));
      if (t.header != null) sh.freeze = { r: t.header + 1, c: 0 };
      L.setWorkbook(wb);
      L.setTitle(t.id === 'blank' ? 'Book1' : t.title);
      L.markClean();
    } else {
      const th = JSON.parse(JSON.stringify(L.THEMES[t.theme] || L.THEMES.office));
      const p = { w: 1280, h: 720, media: {}, theme: th, slides: [] };
      L.setPres(p);  // makes the theme current, so new slides use its fonts and colours
      if (t.slides.length) {
        p.slides = t.slides.map(def => {
          const sl = L.makeSlide(def[0] === 'title' ? 'title' : 'titleContent');
          for (const s of sl.shapes) {
            if (s.ph === 'ctrTitle') s.html = '<p style="text-align:center">' + esc(def[1]) + '</p>';
            else if (s.ph === 'subTitle') s.html = '<p style="text-align:center">' + (esc(def[2]) || '<br>') + '</p>';
            else if (s.ph === 'title') s.html = '<p>' + esc(def[1]) + '</p>';
            else if (s.ph === 'body') s.html = def[2].map(b => '<p data-bu="dot" style="margin-left:28px;text-indent:-28px;--ind:28px;margin-bottom:10pt">' + esc(b) + '</p>').join('');
          }
          return sl;
        });
        L.setPres(p);
      }
      L.setTitle(t.id === 'blank' ? 'Presentation1' : t.name);
      L.markClean();
    }
    hide();
  }

  /* thumbnails: small live previews of each template */
  function thumb(t) {
    if (app === 'write') return '<div class="th-doc"><div class="th-page">' + t.html + '</div></div>';
    if (app === 'cells') {
      if (!t.rows.length) return '<div class="th-sheet blank">' + '<i></i>'.repeat(36) + '</div>';
      const rows = t.rows.slice(0, 11);
      return '<div class="th-sheet"><table>' + rows.map((r, i) => '<tr class="' + (t.title1 && i === 0 ? 't' : i === t.header ? 'h' : i === t.total ? 's' : '') + '"' + (i === t.header ? ' style="background:#' + t.tint + '"' : '') + '>' +
        [0, 1, 2, 3].map(c => { const v = r[c]; return '<td>' + (v == null ? '' : typeof v === 'string' && v[0] === '=' ? '' : esc(String(v)).slice(0, 18)) + '</td>'; }).join('') + '</tr>').join('') + '</table></div>';
    }
    const th = (API() && API().THEMES[t.theme]) || {};
    const first = t.slides[0] || ['title', '', ''];
    return '<div class="th-slide" style="background:#' + (th.bg || 'fff') + ';color:#' + (th.fg || '000') + '"><b style="font-family:\'' + (th.major || 'Segoe UI') + '\'">' + esc(first[1] || 'Click to add title') + '</b><span style="color:#' + (th.sub || '595959') + '">' + esc(first[2] || '') + '</span><i style="background:#' + ((th.acc || ['4472C4'])[0]) + '"></i></div>';
  }

  /* ================= the screen ================= */
  let overlay = null, page = 'home', query = '';
  const greet = () => { const h = new Date().getHours(); return h < 5 ? 'Good evening' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; };
  const userName = () => (window.LumenSettings && LumenSettings.get('author')) || '';
  const initials = (n) => (n || '').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('') || '🙂';
  const when = (t) => {
    const d = new Date(t), now = new Date(), days = Math.floor((new Date(now.toDateString()) - new Date(d.toDateString())) / 864e5);
    const time = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    return days === 0 ? 'Today, ' + time : days === 1 ? 'Yesterday, ' + time : days < 7 ? d.toLocaleDateString([], { weekday: 'long' }) : d.toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' });
  };
  const folderOf = (p) => p ? p.replace(/[\\/][^\\/]*$/, '').replace(/^C:\\Users\\[^\\]+/i, '~') : 'Opened from this PC';

  function recentHtml(limit) {
    let l = readList().filter(x => x.app === app);
    if (query) l = l.filter(x => x.name.toLowerCase().includes(query.toLowerCase()));
    l.sort((a, b) => (b.pinned - a.pinned) || (b.when - a.when));
    if (limit) l = l.slice(0, limit);
    if (!l.length) return '<div class="hm-empty">' + (query ? 'No recent files match "' + esc(query) + '".' : 'Files you open or save appear here.') + '</div>';
    return '<div class="hm-list"><div class="hm-row hm-head"><span>Name</span><span>Location</span><span>Opened</span><span></span></div>' + l.map(x =>
      '<div class="hm-row" data-open="' + x.id + '" tabindex="0"><span class="hm-name"><img src="../icons/' + x.app + '-192.png" alt="">' + esc(x.name) + (x.pinned ? ' <em title="Pinned">●</em>' : '') + '</span><span class="hm-loc" title="' + esc(x.path || '') + '">' + esc(folderOf(x.path)) + '</span><span>' + esc(when(x.when)) + '</span>' +
      '<span class="hm-acts"><button type="button" data-pin="' + x.id + '" title="' + (x.pinned ? 'Unpin' : 'Pin to top') + '">' + (x.pinned ? '★' : '☆') + '</button><button type="button" data-rm="' + x.id + '" title="Remove from list">×</button></span></div>').join('') + '</div>';
  }
  function cards(list) { return '<div class="hm-cards">' + list.map(t => '<button type="button" class="hm-card" data-tpl="' + t.id + '"><div class="hm-thumb ' + app + '">' + thumb(t) + '</div><span>' + esc(t.name) + '</span></button>').join('') + '</div>'; }

  function render() {
    if (!overlay) return;
    const nav = (id, icon, label) => '<button type="button" class="hm-nav' + (page === id ? ' on' : '') + '" data-page="' + id + '">' + svg(icon) + '<span>' + label + '</span></button>';
    const others = ['write', 'cells', 'slides'].filter(a => a !== app).map(a => '<a class="hm-app" href="../' + a + '/index.html" title="' + { write: 'Write', cells: 'Cells', slides: 'Slides' }[a] + '"><img src="../icons/' + a + '-192.png" alt=""></a>').join('');
    let main = '';
    if (page === 'home') {
      main = '<header class="hm-top"><h1>' + greet() + (userName() ? ', ' + esc(userName().split(' ')[0]) : '') + '</h1><input class="hm-search" type="search" placeholder="Search recent files" value="' + esc(query) + '"></header>' +
        '<section><div class="hm-h"><h2>New</h2><button type="button" class="hm-more" data-page="new">More templates ›</button></div>' + cards(TPL.slice(0, 6)) + '</section>' +
        '<section><div class="hm-h"><h2>Recent</h2></div>' + recentHtml(12) + '</section>';
    } else if (page === 'new') {
      main = '<header class="hm-top"><h1>New</h1></header><section>' + cards(TPL) + '</section>';
    } else if (page === 'open') {
      main = '<header class="hm-top"><h1>Open</h1><input class="hm-search" type="search" placeholder="Search recent files" value="' + esc(query) + '"></header>' +
        '<section><div class="hm-opens"><button type="button" class="hm-open-btn" data-act="browse">' + svg('folder') + '<span><b>Browse this PC</b><small>Pick a ' + KIND + ' from any folder</small></span></button></div></section>' +
        '<section><div class="hm-h"><h2>Recent</h2></div>' + recentHtml(0) + '</section>';
    } else if (page === 'account') {
      const n = userName();
      main = '<header class="hm-top"><h1>Account</h1></header>' +
        '<section class="hm-acc"><div class="hm-card2"><div class="hm-avatar">' + esc(initials(n)) + '</div><div class="hm-who"><label>Your name<input class="hm-name-in" value="' + esc(n) + '" placeholder="Used for comments and tracked changes"></label><small>Your profile stays on this PC. There is no online account and nothing is sent anywhere.</small></div></div>' +
        '<div class="hm-card2"><h3>Theme</h3><div class="hm-seg">' + ['system:Auto', 'light:Light', 'dark:Dark'].map(x => { const [v, l] = x.split(':'); return '<button type="button" data-theme="' + v + '" class="' + ((window.LumenSettings && LumenSettings.get('theme')) === v ? 'on' : '') + '">' + l + '</button>'; }).join('') + '</div></div>' +
        '<div class="hm-card2 hm-prod"><h3>Product information</h3><div class="hm-prod-row"><img src="../icons/' + app + '-192.png" alt=""><div><b>' + NAME + '</b> <span class="hm-ver">version …</span><br><small>Part of Office Apps (Write, Cells, Slides)</small></div></div>' +
        '<p class="hm-lic">✓ Free to use. No activation, product key or subscription needed.</p>' +
        '<div class="hm-prod-btns"><button type="button" data-act="update">Check for updates</button><button type="button" data-act="settings">Settings</button></div></div></section>';
    }
    overlay.innerHTML = '<aside class="hm-side"><div class="hm-brand"><img src="../icons/' + app + '-192.png" alt=""><b>' + NAME + '</b></div>' +
      nav('home', 'grid', 'Home') + nav('new', 'newdoc', 'New') + nav('open', 'folder', 'Open') +
      '<div class="hm-spacer"></div>' + nav('account', 'people', 'Account') +
      '<button type="button" class="hm-nav" data-act="settings">' + svg('sliders') + '<span>Settings</span></button>' +
      '<div class="hm-others">' + others + '</div></aside><main class="hm-main">' + main + '</main>' +
      (leftOnce || (API() && API().state && (API().state.handle || API().state.dirty)) ? '<button type="button" class="hm-close" data-act="close" title="Back to your ' + KIND + ' (Esc)">×</button>' : '');
    if (page === 'account') fetch('../version.json', { cache: 'no-store' }).then(r => r.json()).then(v => { const e = overlay.querySelector('.hm-ver'); if (e) e.textContent = 'version ' + v.version; }).catch(() => { });
    const s = overlay.querySelector('.hm-search');
    if (s && document.activeElement && document.activeElement.classList && document.activeElement.classList.contains('hm-search')) { s.focus(); s.setSelectionRange(s.value.length, s.value.length); }
  }

  function build() {
    overlay = document.createElement('div');
    overlay.id = 'home'; overlay.hidden = true;
    document.body.appendChild(overlay);
    overlay.addEventListener('click', e => {
      const b = e.target.closest('[data-page],[data-tpl],[data-open],[data-rm],[data-pin],[data-act],[data-theme]');
      if (!b) return;
      if (b.dataset.rm) { e.stopPropagation(); return Recent.remove(b.dataset.rm); }
      if (b.dataset.pin) { e.stopPropagation(); return Recent.pin(b.dataset.pin); }
      if (b.dataset.page) { page = b.dataset.page; return render(); }
      if (b.dataset.tpl) return useTemplate(TPL.find(t => t.id === b.dataset.tpl));
      if (b.dataset.open) { const x = readList().find(y => y.id === b.dataset.open); if (x) openRecent(x); return; }
      if (b.dataset.theme) { if (window.LumenSettings) LumenSettings.set('theme', b.dataset.theme); return render(); }
      const a = b.dataset.act;
      if (a === 'browse') return browse();
      if (a === 'settings') { if (window.LumenSettings) LumenSettings.open(); return; }
      if (a === 'update') { if (window.Lumen && Lumen.checkUpdates) Lumen.checkUpdates(true); return; }
      if (a === 'close') hide();
    });
    overlay.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset && e.target.dataset.open) e.target.click(); });
    overlay.addEventListener('input', e => {
      if (e.target.classList.contains('hm-search')) { query = e.target.value; const l = overlay.querySelector('.hm-list, .hm-empty'); if (l) { const tmp = document.createElement('div'); tmp.innerHTML = recentHtml(page === 'home' ? 12 : 0); l.replaceWith(tmp.firstChild); } }
    });
    overlay.addEventListener('change', e => { if (e.target.classList.contains('hm-name-in') && window.LumenSettings) { LumenSettings.set('author', e.target.value.trim()); render(); } });
    document.addEventListener('keydown', e => {
      if (overlay.hidden) return;
      if (e.key === 'Escape' && !document.querySelector('.modal-back') && !(document.getElementById('lumen-settings') && !document.getElementById('lumen-settings').hidden)) { e.preventDefault(); hide(); }
    }, true);
  }
  async function browse() {
    const L = API();
    const before = L.state ? L.state.handle : null;
    if (typeof L.openDialog === 'function') await L.openDialog();
    if (L.state && L.state.handle !== before) hide();
  }
  function show(p) { if (!overlay) build(); page = p || 'home'; query = ''; overlay.hidden = false; document.body.classList.add('home-open'); render(); }
  let leftOnce = false;  // after the first visit there is always a document behind Home to go back to
  function hide() { if (!overlay) return; overlay.hidden = true; leftOnce = true; document.body.classList.remove('home-open'); }
  window.LumenHome = { show, hide, templates: TPL, useTemplate: (id) => useTemplate(TPL.find(t => t.id === id)) };

  function init() {
    // the grid button in the title row opens Home (Ctrl+Shift+H too)
    const home = document.querySelector('.appbar a.home');
    if (home) { home.title = 'Home'; home.setAttribute('aria-label', 'Home'); home.addEventListener('click', e => { e.preventDefault(); show('home'); }); }
    document.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'h') { e.preventDefault(); overlay && !overlay.hidden ? hide() : show('home'); } });
    const launched = /[?&]open=/.test(location.search) || document.documentElement.dataset.launchFile === '1';
    const want = !window.LumenSettings || LumenSettings.get('startHome') !== false;
    if (!launched && want) show('home');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
