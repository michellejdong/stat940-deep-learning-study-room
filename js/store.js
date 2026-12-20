/* Your own copies: the textbook, slide decks and the text of the class wiki. The site ships none of them.
   A file you add is kept in this browser (IndexedDB). Where Claude hosts the page and your account allows it, a PDF
   is also kept with your private copy of this page, so it is there on your other devices. A copy of the site on your
   computer can also read files you put in its materials folder. */
(() => {
  'use strict';
  const A = window.App, h = A.h, S = () => A.S(), C = A.course;
  const T = A.files = { docs: {}, watchers: new Set(), wiki: null };
  const tell = () => T.watchers.forEach((f) => { try { f(); } catch (e) { /* a view that is gone */ } });
  T.watch = (f) => { T.watchers.add(f); return () => T.watchers.delete(f); };

  /* ---------- names: which file belongs to what ---------- */
  const base = (url) => decodeURIComponent(String(url).split('/').pop());
  // every known file: key, a title, the public address and the file name that address ends in
  T.catalog = () => {
    const out = [{ key: 'pdf', kind: 'book', title: 'Elements of Deep Learning (the textbook)', url: C.bookUrl, name: 'book.pdf' }];
    A.units.forEach((u) => { if (u.lec.s23) out.push({ key: 's23-' + u.n, kind: 'slides', unit: u, title: 'Lecture ' + u.n + ' slides, Fall 2023', url: u.lec.s23, name: base(u.lec.s23) }); });
    const decks = new Set(); A.units.forEach((u) => (u.lec.s26 || []).forEach((n) => decks.add(n)));
    [...decks].sort((a, b) => a - b).forEach((n) => out.push({ key: 's26-' + n, kind: 'deck', n, title: 'Lecture ' + n + ' deck, Fall 2026', url: C.s26 + n + '.pdf', name: 'stat940_lecture_' + n + '.pdf' }));
    return out;
  };
  T.entry = (key) => T.catalog().find((e) => e.key === key);
  // guess what a dropped file is from its name
  T.identify = (name) => {
    const n = name.toLowerCase(); let m;
    if (/\.txt$|\.wiki$|\.html?$/.test(n)) return 'wiki';
    if ((m = n.match(/stat940_lecture_(\d+)/))) return 's26-' + (+m[1]);
    if ((m = n.match(/^lec(\d+)[._]/))) return 's23-' + (+m[1]);
    const e = T.catalog().find((x) => x.name.toLowerCase() === n); if (e) return e.key;
    if (/978-3-032-10738|elements.*deep.*learning|^book\.pdf$/.test(n)) return 'pdf';
    return null;
  };

  /* ---------- this browser ---------- */
  const idb = (mode, fn) => new Promise((ok, no) => {
    let rq; try { rq = indexedDB.open('stat940-book', 1); } catch (e) { no(e); return; }
    rq.onupgradeneeded = () => { rq.result.createObjectStore('f'); };
    rq.onerror = () => no(rq.error);
    rq.onsuccess = () => { let tx, req; try { tx = rq.result.transaction('f', mode); req = fn(tx.objectStore('f')); } catch (e) { no(e); return; } tx.oncomplete = () => ok(req && req.result); tx.onerror = () => no(tx.error); };
  });
  const local = { get: (k) => idb('readonly', (s) => s.get(k)).catch(() => null), put: (k, v) => idb('readwrite', (s) => s.put(v, k)), del: (k) => idb('readwrite', (s) => s.delete(k)).catch(() => null), keys: () => idb('readonly', (s) => s.getAllKeys()).catch(() => []) };

  /* ---------- your private copy of the page, where Claude hosts it ---------- */
  let assets = null;
  if (A.ENV.hosted) window.claude.use('assets').then((a) => { assets = a || null; tell(); }, () => { assets = null; });
  // Where a file is kept with your account, the saved progress holds a small pointer to it: { id, z: size, t: time }.
  const pointers = () => { const s = S(); if (!s.files || typeof s.files !== 'object') s.files = {}; return s.files; };
  T.cloud = () => !!assets;

  /* ---------- the materials folder of a copy on your computer ---------- */
  const folder = !A.ENV.hosted && !A.ENV.file;
  const fromFolder = (name) => (folder ? fetch('materials/' + encodeURIComponent(name)).then((r) => (r.ok ? r.blob() : null)).catch(() => null) : Promise.resolve(null));

  /* ---------- find, add and remove ---------- */
  const have = T.have = {}; // key -> 'here' | 'account' | 'folder'
  // Looks once for what is already here; everything that reads a file waits for it.
  let ready = null;
  T.scan = () => ready || (ready = find());
  const find = () => local.keys().then((keys) => {
    keys.forEach((k) => { have[k] = 'here'; });
    Object.keys(pointers()).forEach((k) => { if (pointers()[k] && pointers()[k].id && !have[k]) have[k] = 'account'; });
    if (!folder) { tell(); return null; }
    // A copy on your computer: the launcher lists the materials folder at materials/index.json (one request, never a miss).
    return fetch('materials/index.json', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).catch(() => null).then((ix) => {
      const names = new Set(((ix && ix.files) || []).map((n) => String(n).toLowerCase()));
      T.catalog().forEach((e) => { if (!have[e.key] && names.has(e.name.toLowerCase())) have[e.key] = 'folder'; });
      if (!have.wiki && names.has('wiki.txt')) have.wiki = 'folder';
      tell();
    });
  });
  T.blob = async (key) => {
    await T.scan();
    const b = await local.get(key); if (b) return b;
    const e = T.entry(key);
    if (have[key] === 'folder') return fromFolder(key === 'wiki' ? 'wiki.txt' : e ? e.name : key);
    const p = pointers()[key];
    if (p && p.id) { try { const r = await fetch('/_blob/' + encodeURIComponent(p.id)); if (r.ok) { const blob = await r.blob(); local.put(key, blob).catch(() => {}); return blob; } } catch (err) { /* not reachable now */ } }
    return null;
  };
  const LIMIT = 32 * 1024 * 1024; // the largest file the account storage takes
  T.add = async (key, file) => {
    const type = key === 'wiki' ? 'text/plain' : 'application/pdf', blob = file.slice(0, file.size, type);
    delete T.docs[key]; let kept = true;
    try { await local.put(key, blob); } catch (e) { kept = false; }
    have[key] = 'here';
    let account = false, why = '';
    if (assets && file.size <= LIMIT) {
      try {
        const old = pointers()[key], name = key === 'wiki' ? 'wiki.txt' : (T.entry(key) || { name: key + '.pdf' }).name;
        const r = await assets.upload(new File([blob], name, { type }));
        pointers()[key] = { id: r.id, z: file.size, t: Date.now() }; A.save(); account = true;
        if (old && old.id && old.id !== r.id) assets.delete(old.id).catch(() => {}); // the copy this one replaces
      } catch (e) { account = false; why = String((e && e.message) || ''); }
    }
    tell();
    return { kept, account, big: file.size > LIMIT, why };
  };
  // Removing is always your own deliberate click: it takes the file out of this browser and out of your account's storage.
  T.remove = async (key) => {
    delete T.docs[key]; delete have[key]; await local.del(key);
    const p = pointers()[key];
    if (p && p.id) { if (assets) { try { await assets.delete(p.id); } catch (e) { /* already gone */ } } pointers()[key] = { t: Date.now() }; A.save(); }
    if (key === 'wiki') T.wiki = null;
    tell();
  };

  /* ---------- reading a PDF ---------- */
  let libP = null;
  const lib = () => libP || (libP = new Promise((ok, no) => { if (window.pdfjsLib) { ok(); return; } const s = document.createElement('script'); s.src = 'vendor/pdf.min.js'; s.onload = () => { window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'vendor/pdf.worker.min.js'; ok(); }; s.onerror = () => { libP = null; no(new Error('The PDF reader could not load.')); }; document.head.append(s); }));
  T.open = (key) => T.docs[key] || (T.docs[key] = (async () => {
    const blob = await T.blob(key); if (!blob) { delete T.docs[key]; return null; }
    await lib();
    const doc = await window.pdfjsLib.getDocument({ data: await blob.arrayBuffer() }).promise;
    if (key === 'pdf') doc.autoOffset = await bookOffset(doc);
    return doc;
  })().catch((e) => { delete T.docs[key]; throw e; }));
  // How many PDF pages come before printed page 1 of the textbook: from the PDF's page labels, or its bookmarks.
  const bookOffset = (d) => d.getPageLabels().then((labels) => {
    const i = labels ? labels.indexOf('1') : -1; if (i >= 0) return i;
    return d.getOutline().then((items) => {
      const first = (items || []).find((it) => /Introduction and History/i.test(it.title)); if (!first || !first.dest) return 0;
      const dest = typeof first.dest === 'string' ? d.getDestination(first.dest) : Promise.resolve(first.dest);
      return dest.then((arr) => (arr ? d.getPageIndex(arr[0]) : 0)).then((idx) => idx - (C.book.chapters[0].page - 1));
    });
  }).catch(() => 0);
  T.bookShift = () => +(S().set.bookShift || 0);

  // The pages of a PDF, drawn a few at a time as they scroll into view. opt: { from, to (PDF pages), title, book }
  T.viewer = (doc, opt) => {
    opt = opt || {};
    const pages = h('div', { class: 'reader-pages', tabindex: '0', 'aria-label': opt.title || 'Pages' }), info = h('span', { class: 'muted small' }); let scale = 1.2, drawn = [];
    const io = new IntersectionObserver((ents) => ents.forEach((en) => { if (en.isIntersecting) { io.unobserve(en.target); draw(en.target); } }), { root: pages, rootMargin: '600px' });
    const draw = (holder) => doc.getPage(+holder.dataset.p).then((page) => {
      const d = Math.min(2, window.devicePixelRatio || 1), fit = Math.min(scale, Math.max(0.5, (pages.clientWidth - 24) / page.getViewport({ scale: 1 }).width) * (scale / 1.2)), vp = page.getViewport({ scale: fit * d }), cv = document.createElement('canvas');
      cv.width = vp.width; cv.height = vp.height; cv.style.width = (vp.width / d) + 'px';
      holder.replaceChildren(cv); holder.style.minHeight = (vp.height / d) + 'px';
      drawn.push(holder); if (drawn.length > 8) { const old = drawn.shift(); old.replaceChildren(); io.observe(old); }
      return page.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise;
    }).catch(() => { holder.textContent = 'This page could not be drawn.'; });
    const build = () => {
      pages.replaceChildren(); drawn = [];
      const off = opt.book ? (doc.autoOffset || 0) + T.bookShift() : 0, a = Math.max(1, Math.min(doc.numPages, (opt.from || 1) + off)), b = Math.max(a, Math.min(doc.numPages, (opt.to || doc.numPages) + off));
      for (let p = a; p <= b; p++) { const holder = h('div', { class: 'reader-page', 'data-p': p }); pages.append(holder); io.observe(holder); }
      info.textContent = opt.book ? 'printed pages ' + opt.from + ' to ' + Math.min(opt.to, doc.numPages - off) : (b - a + 1) + (b - a ? ' pages' : ' page');
    };
    const shift = (k) => { S().set.bookShift = T.bookShift() + k; S().set.t = Date.now(); A.save(); build(); };
    const bar = h('div', { class: 'reader-bar' }, h('b', null, opt.title || ''), info, h('span', { class: 'grow' }),
      A.btn('Smaller', () => { scale = Math.max(0.7, scale - 0.2); build(); }, 'ghost sm'), A.btn('Larger', () => { scale = Math.min(2.6, scale + 0.2); build(); }, 'ghost sm'),
      opt.book ? [A.btn('One page earlier', () => shift(-1), 'ghost sm'), A.btn('One page later', () => shift(1), 'ghost sm')] : null);
    build(); A.onLeave(() => io.disconnect());
    return h('div', { class: 'reader' }, bar, pages);
  };
  // A button that lets you choose one file for a known slot.
  T.picker = (key, label, cls, done) => {
    const inp = h('input', { type: 'file', accept: key === 'wiki' ? '.txt,.wiki,.html,.htm,text/plain,text/html' : 'application/pdf,.pdf', hidden: true });
    inp.addEventListener('change', async () => { const f = inp.files[0]; if (!f) return; const r = await T.add(key, f); A.toast(r.account ? 'Added, and kept with your private copy of this page' : r.kept ? 'Added, and kept in this browser' + (r.big && T.cloud() ? ' only: it is larger than 32 MB' : '') : 'Opened, but this browser would not keep it for next time', 'good', 'check'); if (r.why) A.toast(r.why, '', 'x'); if (done) done(r); });
    return h('span', null, inp, A.btn(label, () => inp.click(), cls == null ? 'pri' : cls, 'plus'));
  };
  T.has = (key) => have[key] || ((pointers()[key] || {}).id ? 'account' : null);
  // In words, for the Shelf: a file can be in this browser and with your page at the same time.
  T.where = (key) => { const w = T.has(key), acc = !!(pointers()[key] || {}).id; return !w ? '' : w === 'folder' ? 'in the materials folder' : acc ? (w === 'here' ? 'with your page, and in this browser' : 'with your page') : 'in this browser'; };
})();
