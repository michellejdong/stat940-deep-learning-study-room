/* STAT 940 study room, core: helpers, saved state, account sync, the game rules, and routing.
   The engine is shared with the Machine Learning for Science field guide. */
(() => {
  'use strict';
  // Never show the words null or undefined on the page: DOM updates skip empty children and unpack lists, as the element helper h() already does.
  [Element.prototype, DocumentFragment.prototype].forEach((P) => ['replaceChildren', 'append', 'prepend'].forEach((m) => { const f = P[m]; if (f) P[m] = function (...k) { return f.apply(this, k.flat(Infinity).filter((x) => x != null && x !== false)); }; }));
  const SM = window.SM, A = window.App = {};
  const KEY = 'stat940-room-v1', OLD_KEY = 'stat940.v1';
  const ENV = A.ENV = { hosted: !!(window.claude && typeof window.claude.use === 'function') };
  // Python and numpy are files of this site, so they run wherever the page is served over http(s), the hosted page included.
  ENV.file = location.protocol === 'file:';
  ENV.python = !ENV.file;
  // Frames of other sites (the lecture player, slide decks) are refused by the hosted viewer and unreliable from a file.
  ENV.frames = !ENV.hosted;
  ENV.video = !ENV.hosted && !ENV.file;

  /* ---------- small helpers ---------- */
  const h = A.h = (tag, at, ...kids) => {
    const e = document.createElement(tag);
    if (at) for (const k in at) {
      const v = at[k];
      if (v == null || v === false) continue;
      if (k === 'class') e.className = v; else if (k === 'html') e.innerHTML = v; else if (k === 'text') e.textContent = v;
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else if (k === 'style' && typeof v === 'object') Object.assign(e.style, v);
      else e.setAttribute(k, v === true ? '' : v);
    }
    for (const c of kids.flat(Infinity)) if (c != null && c !== false) e.append(c.nodeType ? c : document.createTextNode(c));
    return e;
  };
  const ICON = {
    map: 'M3 19l6-11 4 6 3-4 5 9z', book: 'M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z M8 7h7 M8 11h5', play: 'M7 4l12 8-12 8z',
    code: 'M8 7l-5 5 5 5 M16 7l5 5-5 5 M13.5 5l-3 14', target: 'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18z M12 7.5a4.5 4.5 0 1 0 0 9a4.5 4.5 0 0 0 0-9z M12 11.6v.8',
    lib: 'M4 4h5v16H4z M9 4h5v16H9z M15.5 6l3.8-1 2.7 14-3.8 1z', chart: 'M4 4v16h16 M7 15l4-5 3 3 5-7', flame: 'M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-9z',
    timer: 'M12 8v5l3 2 M12 5a8 8 0 1 0 0 16a8 8 0 0 0 0-16z M10 2h4', search: 'M11 4a7 7 0 1 0 0 14a7 7 0 0 0 0-14z M16 16l5 5',
    sun: 'M12 8a4 4 0 1 0 0 8a4 4 0 0 0 0-8z M12 2v2 M12 20v2 M2 12h2 M20 12h2 M5 5l1.5 1.5 M17.5 17.5L19 19 M5 19l1.5-1.5 M17.5 6.5L19 5', moon: 'M20 14a8 8 0 1 1-10-10a6 6 0 0 0 10 10z',
    check: 'M5 12l5 5 9-10', x: 'M6 6l12 12 M18 6L6 18', star: 'M12 3l2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 17l-5.4 2.8 1.1-6.1L3.2 9.4l6.1-.8z', bolt: 'M13 2L5 14h6l-1 8 8-12h-6z',
    flag: 'M6 21V4 M6 4h12l-2.5 4 2.5 4H6', lock: 'M6 11h12v9H6z M8 11V8a4 4 0 0 1 8 0v3', left: 'M15 5l-7 7 7 7', right: 'M9 5l7 7-7 7', down: 'M5 9l7 7 7-7',
    redo: 'M4 12a8 8 0 1 0 3-6.2 M4 4v5h5', copy: 'M9 9h11v11H9z M5 15V4h10', stop: 'M6 6h12v12H6z', bulb: 'M9 18h6 M10 21h4 M12 3a6 6 0 0 0-4 10c1 1 1 2 1 3h6c0-1 0-2 1-3a6 6 0 0 0-4-10z',
    heart: 'M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z', trophy: 'M8 4h8v5a4 4 0 0 1-8 0z M8 6H5a3 3 0 0 0 3 4 M16 6h3a3 3 0 0 1-3 4 M12 13v4 M8 20h8',
    cards: 'M4 8h11v12H4z M8 8V4h12v12h-5', pencil: 'M4 20l1-4L16 5l3 3L8 19z M14 7l3 3', cloud: 'M7 18a4 4 0 0 1 0-8a5 5 0 0 1 10-1a4 4 0 0 1 0 9z',
    info: 'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18z M12 11v6 M12 7.5v.6', golf: 'M8 21V3l9 4-9 4 M5 21h7', eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z M12 9a3 3 0 1 0 0 6a3 3 0 0 0 0-6z',
    planet: 'M12 6a6 6 0 1 0 0 12a6 6 0 0 0 0-12z M3 15c-1.5 2 2 2.7 9 .5s10.5-5 9-7', rocket: 'M12 3c3 2 5 6 4 11l-4 3-4-3c-1-5 1-9 4-11z M12 9v.5 M8 14l-3 3 2 2 3-2 M16 14l3 3-2 2-3-2', minus: 'M5 12h14', compass: 'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18z M15.5 8.5l-2 5-5 2 2-5z',
    grid: 'M4 4h7v7H4z M13 4h7v7h-7z M4 13h7v7H4z M13 13h7v7h-7z', sigma: 'M17 5H7l6 7-6 7h10', steps: 'M4 20h5v-5h5v-5h5V5', pause: 'M7 5v14 M17 5v14', plus: 'M12 5v14 M5 12h14'
  };
  A.ICON = ICON;
  const ic = A.ic = (name, cls) => h('span', { class: 'ic ' + (cls || ''), 'aria-hidden': 'true', html: '<svg viewBox="0 0 24 24"><path d="' + (ICON[name] || ICON.info) + '"/></svg>' });
  const btn = A.btn = (label, onclick, cls, icon) => h('button', { type: 'button', class: 'btn ' + (cls || ''), onclick }, icon ? ic(icon) : null, label);
  const clamp = A.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lsGet = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* storage can be missing */ } };
  const lsDel = (k) => { try { localStorage.removeItem(k); } catch (e) { /* storage can be missing */ } };
  const isObj = (o) => o && typeof o === 'object' && !Array.isArray(o);
  const pad = (n) => (n < 10 ? '0' : '') + n;
  const dayKey = A.dayKey = (t) => { const d = t ? new Date(t) : new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  const addDays = A.addDays = (key, n) => { const p = key.split('-').map(Number), d = new Date(p[0], p[1] - 1, p[2] + n); return dayKey(d.getTime()); };
  A.fmtDay = (key) => { const p = key.split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); };
  A.fmtMin = (m) => (m >= 60 ? Math.floor(m / 60) + ' h ' + (m % 60 ? (m % 60) + ' min' : '') : m + ' min').trim();
  // dusk to lamplight: the one sequential ramp of the room (plum, magenta, coral, amber, butter)
  const VIR = [[59, 42, 107], [104, 54, 148], [158, 62, 150], [209, 79, 128], [240, 114, 92], [247, 150, 78], [250, 186, 84], [252, 222, 132]];
  const ramp = (stops) => (t) => { t = clamp(t, 0, 1) * (stops.length - 1); const i = Math.min(stops.length - 2, Math.floor(t)), f = t - i, a = stops[i], b = stops[i + 1]; return 'rgb(' + [0, 1, 2].map((k) => Math.round(a[k] + (b[k] - a[k]) * f)).join(',') + ')'; };
  A.viridis = ramp(VIR);
  A.diverge = ramp([[33, 102, 172], [103, 169, 207], [209, 229, 240], [226, 226, 226], [253, 219, 199], [239, 138, 98], [178, 24, 43]]);

  /* ---------- data ---------- */
  const units = A.units = SM.units;
  const WORLDS = A.worlds = SM.course.parts;
  A.course = SM.course;
  const byId = {}; units.forEach((u) => { byId[u.id] = u; });
  A.unit = (id) => byId[id];
  A.unitsOf = (w) => units.filter((u) => u.world === w);
  A.out = (id) => (SM.out && SM.out[id]) || null;
  const terms = A.terms = []; const termBy = {};
  units.forEach((u) => u.terms.forEach((t) => { const e = Object.assign({ unit: u.id, key: t.k.toLowerCase() }, t); terms.push(e); termBy[e.key] = e; }));
  A.term = (name) => termBy[String(name).toLowerCase()];
  A.find = (kind, id) => { for (const u of units) { const x = (u[kind] || []).find((e) => e.id === id); if (x) return { unit: u, item: x }; } return null; };
  A.missionsOf = (u) => u.demos.flatMap((d) => ((window.Demos && window.Demos.get(d)) || { missions: [] }).missions.map((m) => 'm.' + d + '.' + m.id));

  /* ---------- saved state ---------- */
  const blank = () => ({ v: 1, done: {}, days: {}, quiz: {}, qq: {}, cards: {}, code: {}, badges: {}, golf: {}, boss: {}, marks: {}, seen: {}, todo: {}, ex: {}, files: {}, pet: null, sessions: [], timer: null, set: { theme: 'auto', goal: 40, t: 0 }, last: null });
  let S = blank();
  A.S = () => S;
  const now = () => Date.now();
  const later = (a, b) => (!a ? b : !b ? a : ((b.t || 0) > (a.t || 0) ? b : a));
  function merge(a, b) {
    const o = blank(); let k;
    for (k in a.done) o.done[k] = a.done[k];
    for (k in (b.done || {})) o.done[k] = o.done[k] ? Math.min(o.done[k], b.done[k]) : b.done[k];
    const dk = new Set(Object.keys(a.days).concat(Object.keys(b.days || {})));
    dk.forEach((d) => { const x = a.days[d] || {}, y = (b.days || {})[d] || {}, q = {}, got = Object.assign({}, x.got, y.got); new Set(Object.keys(x.q || {}).concat(Object.keys(y.q || {}))).forEach((n) => { q[n] = Math.max((x.q || {})[n] || 0, (y.q || {})[n] || 0); }); o.days[d] = { xp: Math.max(x.xp || 0, y.xp || 0), min: Math.max(x.min || 0, y.min || 0), ok: Math.max(x.ok || 0, y.ok || 0), no: Math.max(x.no || 0, y.no || 0), q, got }; });
    new Set(Object.keys(a.quiz).concat(Object.keys(b.quiz || {}))).forEach((u) => { const x = a.quiz[u] || {}, y = (b.quiz || {})[u] || {}; o.quiz[u] = { best: Math.max(x.best || 0, y.best || 0), tries: Math.max(x.tries || 0, y.tries || 0), last: Math.max(x.last || 0, y.last || 0) }; });
    new Set(Object.keys(a.qq).concat(Object.keys(b.qq || {}))).forEach((q) => { const x = a.qq[q] || [0, 0, 0], y = (b.qq || {})[q] || [0, 0, 0]; o.qq[q] = [Math.max(x[0], y[0]), Math.max(x[1], y[1]), Math.max(x[2] || 0, y[2] || 0)]; });
    for (const f of ['cards', 'code']) new Set(Object.keys(a[f]).concat(Object.keys(b[f] || {}))).forEach((n) => { o[f][n] = later(a[f][n], (b[f] || {})[n]); });
    for (k in a.badges) o.badges[k] = a.badges[k];
    for (k in (b.badges || {})) o.badges[k] = o.badges[k] ? Math.min(o.badges[k], b.badges[k]) : b.badges[k];
    new Set(Object.keys(a.golf).concat(Object.keys(b.golf || {}))).forEach((n) => { const x = a.golf[n], y = (b.golf || {})[n]; o.golf[n] = x == null ? y : y == null ? x : Math.min(x, y); });
    new Set(Object.keys(a.boss).concat(Object.keys(b.boss || {}))).forEach((n) => { o.boss[n] = Math.max(a.boss[n] || 0, (b.boss || {})[n] || 0); });
    // marks on key ideas, watched videos, to-dos, wiki exercises and the pointers to your own files: each entry carries its own time, and the later one wins (cleared entries stay as markers)
    for (const f of ['marks', 'seen', 'todo', 'ex', 'files']) new Set(Object.keys(a[f] || {}).concat(Object.keys(b[f] || {}))).forEach((n) => { const x = (a[f] || {})[n], y = (b[f] || {})[n]; o[f][n] = !x ? y : !y ? x : ((y.t || 0) > (x.t || 0) ? y : x); });
    o.pet = later(a.pet, b.pet) || null;
    const ses = {}; a.sessions.concat(b.sessions || []).forEach((s) => { if (s && s.s) ses[s.s] = s; });
    o.sessions = Object.values(ses).sort((x, y) => x.s - y.s).slice(-400);
    o.timer = a.timer || b.timer || null;
    o.set = Object.assign({}, blank().set, later(a.set, b.set));
    o.last = later(a.last, b.last) || null;
    return o;
  }
  const stable = (o) => JSON.stringify(o);
  function loadLocal() { try { const r = JSON.parse(lsGet(KEY) || 'null'); if (isObj(r) && r.v === 1) S = merge(blank(), r); else carryOver(); } catch (e) { S = blank(); } }
  // Progress saved by the first version of this site (the whiteboard one) is carried over once, item by item.
  function carryOver() {
    let o = null; try { o = JSON.parse(lsGet(OLD_KEY) || 'null'); } catch (e) { o = null; }
    if (!isObj(o)) return;
    const t = now(), idOf = SM.course.idOf || {}, unitOf = (n) => byId[idOf[n]];
    Object.keys(o.watched || {}).forEach((n) => { const u = unitOf(n); if (u) S.seen[u.id + ':lecture'] = { v: 1, t }; });
    Object.keys(o.read || {}).forEach((n) => { const u = unitOf(n); if (u) u.notes.forEach((x, i) => { S.done['r.' + u.id + '.' + i] = t; }); });
    Object.keys(o.quiz || {}).forEach((k) => { const p = k.split('.'), u = unitOf(p[0]); if (u && u.quiz[+p[1]]) S.qq[u.id + '.' + p[1]] = o.quiz[k] === 'r' ? [1, 0, t] : [0, 1, t]; });
    Object.keys(o.f || {}).forEach((fid) => { for (const u of units) { const k = (u.keys || []).find((x) => x.id.endsWith(':eq:' + fid)); if (k) { S.marks[k.id] = { v: o.f[fid] === 'ok' ? 'c' : 'f', t }; break; } } });
    Object.keys(o.labs || {}).forEach((id) => { S.done['t.lab-' + id] = t; });
    Object.keys(o.code || {}).forEach((id) => { if (typeof o.code[id] === 'string') S.code['lab-' + id] = { s: o.code[id], t }; });
    Object.keys(o.ex || {}).forEach((id) => { S.ex[id] = { v: 1, t }; });
    if (o.ui && typeof o.ui.bookShift === 'number') S.set.bookShift = o.ui.bookShift;
    lsSet(KEY, JSON.stringify(S));
  }
  // Saved code drafts travel in a document of their own, so that a long draft can never block the syncing of progress.
  const save = A.save = (what) => { lsSet(KEY, JSON.stringify(S)); Remote.queue(what === 'code' ? 'code' : 'state'); };
  const noCode = (o) => stable(Object.assign({}, o, { code: {} }));
  const codeBody = () => { const all = Object.keys(S.code).map((k) => [k, S.code[k]]).filter((e) => isObj(e[1]) && (e[1].s == null || (typeof e[1].s === 'string' && e[1].s.length < 20000))).sort((x, y) => (y[1].t || 0) - (x[1].t || 0)), out = {}; let size = 0; for (const e of all) { size += (e[1].s ? e[1].s.length : 0) + 60; if (size > 180000) break; out[e[0]] = e[1]; } return { v: 1, t: now(), code: out }; };

  /* ---------- account sync: where Claude hosts the page, progress is kept with the reader's account ---------- */
  const openDocs = [];
  const Remote = A.Remote = {
    col: null, mode: ENV.hosted ? 'wait' : 'device', fresh: false, tries: 0, busy: {}, dirty: {}, timers: {}, bodies: { state: () => { const c = JSON.parse(JSON.stringify(S)); delete c.code; return c; }, code: codeBody }, lastPull: 0,
    init() {
      paintSync(); if (this.mode === 'device') return;
      Promise.all([window.claude.use('db'), window.claude.use('user')]).then((r) => { if (!r[0] || !r[1]) throw new Error('absent'); this.db = r[0]; return r[1].id(); })
        .then((uid) => { if (!uid) throw new Error('absent'); this.col = this.db.collection('data/users/' + uid); return this.pull(); })
        .then(() => { openDocs.forEach((f) => f()); })
        .catch(() => { this.col = null; this.mode = 'device'; paintSync(); });
    },
    pull() {
      this.lastPull = now();
      return this.col.doc('state').get().then((snap) => {
        const cached = !!(snap.metadata && snap.metadata.fromCache), before = stable(S), remote = snap.exists ? snap.data() : null;
        if (isObj(remote) && remote.v === 1) S = merge(S, remote);
        const after = stable(S);
        if (after !== before) { lsSet(KEY, after); paintTheme(); A.refresh(); }
        // An answer from this browser's cache can be older than what another device saved, and a save replaces the whole
        // document. So nothing is written until the account itself has answered: read again shortly, and keep changes waiting.
        if (cached) { this.fresh = false; this.again(); paintSync(); return true; }
        this.fresh = true; this.tries = 0; this.mode = 'ok';
        if (noCode(S) !== noCode(blank()) && (!remote || noCode(merge(blank(), remote)) !== noCode(S))) this.flush('state');
        Object.keys(this.dirty).forEach((id) => { if (this.dirty[id]) this.flush(id); });
        paintSync();
        return false;
      }).then((waiting) => (waiting ? null : this.pullCode())).catch((e) => this.fail(e));
    },
    again() { clearTimeout(this.retry); this.tries = (this.tries || 0) + 1; this.retry = setTimeout(() => { if (this.col) this.pull(); }, Math.min(60000, 3000 * this.tries)); },
    pullCode() {
      if (!this.col) return null;
      return this.col.doc('code').get().then((snap) => {
        const r = snap.exists ? snap.data() : null, theirs = isObj(r) && isObj(r.code) ? r.code : {}; let changed = false;
        Object.keys(theirs).forEach((k) => { const best = later(S.code[k], theirs[k]); if (best !== S.code[k]) { S.code[k] = JSON.parse(JSON.stringify(best)); changed = true; } });
        if (changed) { lsSet(KEY, stable(S)); A.refresh(); }
        const canon = (o) => stable(Object.keys(o).sort().map((k) => [k, o[k] && o[k].s, o[k] && o[k].t]));
        if (Object.keys(S.code).length && canon(codeBody().code) !== canon(theirs)) this.flush('code');
      }).catch(() => { /* drafts stay in this browser */ });
    },
    queue(id) { if (!this.col) return; clearTimeout(this.timers[id]); this.timers[id] = setTimeout(() => { this.timers[id] = 0; this.flush(id); }, 1500); },
    flush(id) {
      if (!this.col || !this.bodies[id]) return;
      if (!this.fresh) { this.dirty[id] = true; return; } // waits for the first answer from the account itself
      if (this.busy[id]) { this.dirty[id] = true; return; }
      this.busy[id] = true; this.dirty[id] = false;
      const body = this.bodies[id](), ref = this.col.doc(id);
      (body === null ? ref.delete() : ref.set(body)).then(() => { this.mode = 'ok'; }, (e) => this.fail(e, id))
        .then(() => { this.busy[id] = false; if (this.dirty[id] && this.col) this.flush(id); paintSync(); });
    },
    fail(e, id) {
      const code = e && e.code;
      if (code === 'invalid_argument' || code === 'quota_exceeded') this.mode = 'error';
      else if (code === 'unavailable' || code === 'resource_exhausted') { this.mode = 'error'; setTimeout(() => { if (this.col && id) this.flush(id); }, 30000); }
      else { this.col = null; this.mode = 'device'; }
      paintSync();
    }
  };
  function paintSync() {
    const el = document.getElementById('sync'); if (!el) return;
    const text = Remote.mode === 'ok' ? 'Progress is saved to your Claude account' : Remote.mode === 'error' ? 'Saved in this browser. Account sync is having trouble.' : Remote.mode === 'wait' ? 'Checking your account' : 'Progress is saved in this browser';
    el.className = 'sync ' + Remote.mode; el.title = text; el.setAttribute('aria-label', text);
  }
  A.syncText = () => (Remote.mode === 'ok' ? 'Saved to your Claude account, so it follows you across devices.' : Remote.mode === 'error' ? 'Saved in this browser. Account sync is having trouble right now.' : 'Saved in this browser only.');
  // A longer piece of writing (your notes for a unit) lives in its own document.
  A.textDoc = (id, onLoad) => {
    const lk = KEY + '-doc-' + id; let cur = null;
    try { cur = JSON.parse(lsGet(lk) || 'null'); } catch (e) { cur = null; }
    const remote = () => { if (!Remote.col) return; Remote.col.doc(id).get().then((snap) => { const r = snap.exists ? snap.data() : null; if (isObj(r) && typeof r.t === 'number' && (!cur || r.t > (cur.t || 0))) { cur = r; lsSet(lk, JSON.stringify(r)); onLoad(cur, true); } }).catch(() => { /* keep the local copy */ }); };
    onLoad(cur, false); remote(); openDocs.push(remote);
    return { get: () => cur, set(body) { if (body) { body.t = now(); lsSet(lk, JSON.stringify(body)); } else lsDel(lk); cur = body; Remote.bodies[id] = () => cur; Remote.queue(id); } };
  };

  /* ---------- progress ---------- */
  const today = A.today = () => { const k = dayKey(); if (!S.days[k]) S.days[k] = { xp: 0, min: 0, ok: 0, no: 0, q: {}, got: {} }; const d = S.days[k]; d.q = d.q || {}; d.got = d.got || {}; return d; };
  A.isDone = (k) => !!S.done[k];
  A.xp = () => Object.values(S.days).reduce((s, d) => s + (d.xp || 0), 0);
  const LEVELS = A.LEVELS = [[0, 'Random initialization'], [100, 'First gradient'], [250, 'Warm-up'], [500, 'Steady descent'], [850, 'Momentum'], [1300, 'Out of the saddle'], [1900, 'Regularized'], [2600, 'Generalizing'], [3500, 'Fine-tuned'], [4600, 'Converged']];
  A.level = () => { const x = A.xp(); let i = 0; while (i + 1 < LEVELS.length && x >= LEVELS[i + 1][0]) i++; return { n: i + 1, name: LEVELS[i][1], xp: x, lo: LEVELS[i][0], hi: LEVELS[i + 1] ? LEVELS[i + 1][0] : null }; };
  A.streak = () => { let k = dayKey(), n = 0; if (!(S.days[k] && S.days[k].xp > 0)) k = addDays(k, -1); while (S.days[k] && S.days[k].xp > 0) { n++; k = addDays(k, -1); } return n; };
  A.unitStats = (u) => {
    const read = u.notes.filter((s, i) => S.done['r.' + u.id + '.' + i]).length;
    const ms = A.missionsOf(u), mdone = ms.filter((k) => S.done[k]).length;
    const tasks = u.tasks.filter((t) => S.done['t.' + t.id]).length, cells = u.py.filter((p) => S.done['s.' + p.id]).length, runs = ENV.python ? 1 : 0;
    const best = (S.quiz[u.id] || {}).best || 0, codeAll = u.tasks.length * 3 + u.py.length * runs;
    const parts = { learn: u.notes.length ? read / u.notes.length : 1, play: ms.length ? mdone / ms.length : null, code: codeAll ? (tasks * 3 + cells * runs) / codeAll : null, quiz: u.quiz.length ? best / 100 : null };
    const W = { learn: 0.25, play: 0.2, code: 0.3, quiz: 0.25 }; let s = 0, w = 0;
    for (const k in W) if (parts[k] != null) { s += W[k] * parts[k]; w += W[k]; }
    const exAll = A.exercisesOf(u), exDone = exAll.filter((e) => (S.ex[e.key] || {}).v === 1).length, watched = !!((S.seen[u.id + ':lecture'] || {}).v);
    return { parts, mastery: w ? s / w : 0, counts: { read, sections: u.notes.length, missions: mdone, missionsAll: ms.length, tasks, tasksAll: u.tasks.length, cells, cellsAll: u.py.length, best, ex: exDone, exAll: exAll.length, watched }, started: read + mdone + tasks + cells + exDone > 0 || best > 0 || watched };
  };
  A.exercisesOf = (u) => (u.lec.wiki || []).flatMap((k) => (SM.course.wikiSets[k - 1] || { ex: [] }).ex);
  A.overall = () => units.reduce((s, u) => s + A.unitStats(u).mastery, 0) / units.length;
  A.nextUp = () => {
    for (const u of units) {
      const st = A.unitStats(u), p = st.parts;
      if (p.learn < 1) return { unit: u, stage: 'learn', text: 'Read the next section' };
      if (p.play != null && p.play < 1) return { unit: u, stage: 'play', text: 'Finish the missions' };
      if (p.code != null && p.code < 1) return { unit: u, stage: 'code', text: 'Solve the coding exercises' };
      if (p.quiz != null && p.quiz < 0.8) return { unit: u, stage: 'quiz', text: 'Pass the quiz' };
    }
    return null;
  };

  /* ---------- the game: points, levels, daily quests, badges ---------- */
  const QUESTS = [
    { id: 'read2', text: 'Read 2 sections', k: 'read', n: 2 }, { id: 'mission1', text: 'Complete a mission in a demo', k: 'mission', n: 1 }, { id: 'task1', text: 'Solve a coding exercise', k: 'task', n: 1 },
    { id: 'quiz8', text: 'Answer 8 quiz questions correctly', k: 'quizok', n: 8 }, { id: 'cards10', text: 'Review 10 flashcards', k: 'cards', n: 10 }, { id: 'run3', text: 'Run 3 Python cells', k: 'run', n: 3 }, { id: 'combo4', text: 'Get 4 quiz answers right in a row', k: 'combo', n: 4 }, { id: 'ex2', text: 'Work through 2 course exercises', k: 'ex', n: 2 }, { id: 'drill5', text: 'Answer 5 quick drills', k: 'drill', n: 5 }
  ];
  A.quests = (key) => {
    key = key || dayKey(); let seed = key.split('-').reduce((s, p) => s * 31 + Number(p), 7) >>> 0;
    const pool = QUESTS.filter((q) => ENV.python || q.k !== 'run'), out = [];
    while (out.length < 3) { seed = (seed * 1664525 + 1013904223) >>> 0; out.push(pool.splice(seed % pool.length, 1)[0]); }
    const d = S.days[key] || { q: {}, got: {} };
    return out.map((q) => Object.assign({ have: Math.min(q.n, (d.q || {})[q.k] || 0), done: !!(d.got || {})[q.id] }, q));
  };
  const BADGES = A.BADGES = [
    { id: 'first', name: 'First step', text: 'Read your first section', icon: 'flag', test: () => count('r.') >= 1 },
    ENV.python ? { id: 'runner', name: 'It runs', text: 'Run a Python cell in the page', icon: 'play', test: () => count('s.') >= 1 } : null,
    { id: 'solver', name: 'Green checks', text: 'Solve a coding exercise', icon: 'check', test: () => count('t.') >= 1 },
    { id: 'ten', name: 'Ten for ten', text: 'Solve 10 coding exercises', icon: 'code', test: () => count('t.') >= 10 },
    { id: 'field', name: 'Field work', text: 'Complete 10 demo missions', icon: 'target', test: () => count('m.') >= 10 },
    { id: 'proof', name: 'Line by line', text: 'Step through 5 derivations', icon: 'steps', test: () => count('d.') >= 5 },
    { id: 'plots10', name: 'Hands on', text: 'Move 10 of the plots under the equations', icon: 'chart', test: () => count('g.') >= 10 },
    { id: 'plots40', name: 'Every dial', text: 'Move 40 plots', icon: 'sliders', test: () => count('g.') >= 40 },
    { id: 'perfect', name: 'No loss', text: 'Finish a quiz round without a mistake', icon: 'star', test: () => !!S.done['x.perfect'] },
    { id: 'combo', name: 'On a roll', text: 'Get 6 quiz answers right in a row', icon: 'bolt', test: () => !!S.done['x.combo6'] },
    { id: 's3', name: 'Three lights', text: 'Study on 3 days of one week', icon: 'flame', test: () => (A.week ? A.week().filter(Boolean).length : 0) >= 3 },
    { id: 's7', name: 'Five lights', text: 'Study on 5 days of one week', icon: 'flame', test: () => (A.week ? A.week().filter(Boolean).length : 0) >= 5 },
    { id: 'par', name: 'Under par', text: 'Beat par on a hole of gradient golf', icon: 'golf', test: () => !!S.done['x.underpar'] },
    ...WORLDS.map((w) => ({ id: 'w-' + w.id, name: 'Checkpoint: ' + w.name, text: 'Pass the checkpoint of this part with 80%', icon: 'trophy', test: () => (S.boss[w.id] || 0) >= 80 })),
    { id: 'ex10', name: 'Ten worked', text: 'Work through 10 course exercises', icon: 'pencil', test: () => count('e.') >= 10 },
    { id: 'ex50', name: 'Fifty worked', text: 'Work through 50 course exercises', icon: 'pencil', test: () => count('e.') >= 50 },
    { id: 'watch5', name: 'Front row', text: 'Watch 5 lectures', icon: 'eye', test: () => count('w.') >= 5 },
    { id: 'break', name: 'Tea break', text: 'Take a breathing break', icon: 'heart', test: () => !!S.done['x.break'] },
    { id: 'tune', name: 'Needle down', text: 'Play the lo-fi radio while you study', icon: 'play', test: () => !!S.done['x.music'] },
    { id: 'half', name: 'Halfway there', text: 'Reach 50% overall mastery', icon: 'map', test: () => A.overall() >= 0.5 },
    { id: 'min', name: 'Global minimum', text: 'Reach 90% overall mastery', icon: 'map', test: () => A.overall() >= 0.9 }
  ].filter(Boolean);
  const count = (prefix) => Object.keys(S.done).filter((k) => k.startsWith(prefix)).length;
  A.countDone = count;
  // Some labs belong to two chapters, so the number of different coding tasks is smaller than the sum over chapters.
  A.taskTotal = () => new Set(units.flatMap((u) => u.tasks.map((t) => t.id))).size;
  A.exSolved = () => Object.keys(S.ex).filter((k) => S.ex[k] && S.ex[k].v === 1).length;
  function checkBadges(quiet) {
    BADGES.forEach((b) => { if (!S.badges[b.id] && b.test()) { S.badges[b.id] = now(); if (!quiet) { A.toast('Badge earned: ' + b.name, 'gold', b.icon); A.cheer(); } } });
  }
  function checkQuests() {
    const d = today(), qs = A.quests();
    qs.forEach((q) => { if (!d.got[q.id] && (d.q[q.k] || 0) >= q.n) { d.got[q.id] = 1; d.xp += 15; A.toast('Done for today: ' + q.text + ' (+15 points)', 'good', 'check'); } });
    if (!d.got.all && qs.every((q) => d.got[q.id])) { d.got.all = 1; d.xp += 30; A.toast('All three of today\'s small things are done (+30 points)', 'gold', 'star'); A.cheer(); }
  }
  // Add points. bump names a daily counter to advance (read, mission, task, quizok, cards, run); combo sets a best-of-day value.
  A.gain = (n, why, bump, at) => {
    const d = today(), before = A.level().n;
    d.xp += n;
    if (bump) d.q[bump] = (d.q[bump] || 0) + 1;
    checkQuests(); checkBadges(); save(); paintHud();
    if (n > 0) floatXP(n, at);
    const after = A.level();
    if (after.n > before) { A.toast('Level ' + after.n + ': ' + after.name, 'gold', 'bolt'); A.cheer(); }
  };
  A.bump = (k, v) => { const d = today(); d.q[k] = Math.max(d.q[k] || 0, v); checkQuests(); save(); };
  A.mark = (key, xp, bump, at) => { if (S.done[key]) return false; S.done[key] = now(); A.gain(xp, key, bump, at); return true; };
  A.unmark = (key) => { delete S.done[key]; save(); };
  A.flag = (key) => { if (!S.done[key]) { S.done[key] = now(); checkBadges(); save(); } };

  /* ---------- feedback: toasts, floating points, confetti ---------- */
  A.toast = (text, kind, icon) => {
    const box = document.getElementById('toasts'); if (!box) return;
    const t = h('div', { class: 'toast ' + (kind || '') }, icon ? ic(icon) : null, h('span', null, text));
    box.append(t); setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 400); }, 3800);
  };
  function floatXP(n, at) {
    const anchor = at || document.getElementById('xpbar'); if (!anchor) return;
    const r = anchor.getBoundingClientRect(), f = h('div', { class: 'xpfloat' }, '+' + n);
    f.style.left = clamp(r.left + r.width / 2, 40, innerWidth - 40) + 'px'; f.style.top = (r.top + (at ? -6 : r.height + 4)) + 'px';
    document.body.append(f); setTimeout(() => f.remove(), 1300);
  }
  const still = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  A.still = still;
  A.cheer = () => {
    if (still()) return;
    const c = h('canvas', { class: 'confetti' }); document.body.append(c);
    const W = c.width = innerWidth, H = c.height = innerHeight, g = c.getContext('2d');
    const bits = Array.from({ length: 90 }, (_, i) => ({ x: W / 2 + (Math.random() - 0.5) * 240, y: H * 0.3, vx: (Math.random() - 0.5) * 11, vy: -Math.random() * 11 - 3, c: A.viridis(0.25 + 0.75 * Math.random()), r: 3 + Math.random() * 4, a: Math.random() * 6, i }));
    let n = 0;
    (function step() {
      g.clearRect(0, 0, W, H);
      bits.forEach((b) => { b.vy += 0.32; b.x += b.vx; b.y += b.vy; b.a += 0.2; g.save(); g.translate(b.x, b.y); g.rotate(b.a); g.fillStyle = b.c; g.fillRect(-b.r, -b.r / 2, b.r * 2, b.r); g.restore(); });
      if (++n < 110) requestAnimationFrame(step); else c.remove();
    })();
  };

  /* ---------- text: math, inline markup, glossary links ---------- */
  A.tex = (src, display) => {
    const s = h('span', { class: display ? 'texd' : 'tex' });
    try { window.katex.render(src, s, { displayMode: !!display, throwOnError: false, strict: false }); } catch (e) { s.textContent = src; }
    return s;
  };
  // A display equation fitted to its column. If it is too wide it is first broken at its wide gaps (\qquad at the top level),
  // then set a little smaller, and only if that is not enough left to scroll sideways.
  const splitTop = (tex) => { const out = []; let depth = 0, env = 0, lr = 0, cur = '';
    for (let i = 0; i < tex.length; i++) { const ch = tex[i];
      if (ch === '\\') { const m = tex.slice(i).match(/^\\(begin|end)\{[a-zA-Z*]+\}/); if (m) { env += m[1] === 'begin' ? 1 : -1; cur += m[0]; i += m[0].length - 1; continue; }
        const c = tex.slice(i).match(/^\\([a-zA-Z]+)/), name = c ? c[1] : '';
        if (name === 'left') lr++; else if (name === 'right') lr--;
        if (name === 'qquad' && depth === 0 && env === 0 && lr === 0) { out.push(cur); cur = ''; i += 5; continue; }
        if (c) { cur += c[0]; i += c[0].length - 1; } else { cur += ch + (tex[i + 1] || ''); i++; } continue; }
      if (ch === '{') depth++; else if (ch === '}') depth--; cur += ch; }
    out.push(cur); return out.map((s) => s.trim()).filter(Boolean); };
  const fitEq = (box) => {
    const w = box.clientWidth; if (!w) { if (!box.isConnected && EQS) EQS.unobserve(box); return; } if (box._w === w) return; box._w = w;
    const set = (tex) => { box.replaceChildren(A.tex(tex, true)); }, fits = () => box.scrollWidth <= w + 1;
    box.style.fontSize = ''; box.classList.remove('scrolls', 'broken'); set(box._tex); if (fits()) return;
    if (box._parts.length > 1) { set('\\begin{gathered}' + box._parts.join(' \\\\[0.55em] ') + '\\end{gathered}'); box.classList.add('broken'); if (fits()) return; }
    const k = w / box.scrollWidth; if (k >= 0.8) { box.style.fontSize = Math.floor(k * 100 - 1) + '%'; if (fits()) return; }
    box.style.fontSize = '88%'; box.classList.add('scrolls');
  };
  const EQS = window.ResizeObserver ? new ResizeObserver((es) => es.forEach((e) => fitEq(e.target))) : null;
  A.eq = (tex, cls) => { const box = h('div', { class: 'eq' + (cls ? ' ' + cls : '') }, A.tex(tex, true)); box._tex = tex; box._parts = splitTop(tex); if (EQS) EQS.observe(box); return box; };
  const INLINE = /`[^`]+`|\$(?:[^$\\]|\\.)+?\$|\*\*.+?\*\*|\*[^*\s](?:[^*]*[^*\s])?\*|\[\[[^\]]+\]\]|\[[^\]]+\]\(https:\/\/[^)\s]+\)/g;
  const inline = A.inline = (str) => {
    const f = document.createDocumentFragment(), re = new RegExp(INLINE.source, 'g'); let last = 0, m; // a fresh matcher per call: this function calls itself for bold and italic
    str = String(str == null ? '' : str);
    while ((m = re.exec(str))) {
      if (m.index > last) f.append(str.slice(last, m.index));
      const t = m[0];
      if (t[0] === '`') f.append(h('code', null, t.slice(1, -1)));
      else if (t[0] === '$') f.append(A.tex(t.slice(1, -1)));
      else if (t.startsWith('**')) f.append(h('strong', null, inline(t.slice(2, -2))));
      else if (t[0] === '*') f.append(h('em', null, inline(t.slice(1, -1))));
      else if (t[1] !== '[') { const k = t.indexOf(']('); f.append(h('a', { href: t.slice(k + 2, -1), target: '_blank', rel: 'noopener noreferrer' }, inline(t.slice(1, k)))); }
      else { const p = t.slice(2, -2).split('|'), name = p[0].trim(); f.append(h('button', { type: 'button', class: 'termlink', onclick: (e) => A.termPop(name, e.currentTarget) }, p[1] || p[0])); }
      last = m.index + t.length;
    }
    if (last < str.length) f.append(str.slice(last));
    return f;
  };
  A.p = (str, cls) => h('p', { class: cls }, inline(str));
  // Shorten text at a word boundary that is not inside $...$, so a formula is never cut in half.
  A.clip = (str, n) => {
    if (!str || str.length <= n) return str || '';
    let inMath = false, cut = -1;
    for (let i = 0; i < str.length && i <= n; i++) { const c = str[i]; if (c === '$' && str[i - 1] !== '\\') inMath = !inMath; else if (c === ' ' && !inMath) cut = i; }
    return (cut > 0 ? str.slice(0, cut) : str.slice(0, n)).replace(/[,;:]$/, '') + ' ...';
  };
  // Plain text for places that cannot show formulas (toasts, titles): drop the markup and keep the words.
  A.plain = (str) => String(str || '').replace(/\$([^$]*)\$/g, (m, t) => t.replace(/\\[a-zA-Z]+\s*/g, '').replace(/[{}]/g, '')).replace(/\*\*|\[\[|\]\]/g, '').replace(/\|[^\]]*?(?=\s|$)/g, '');

  /* ---------- dialogs ---------- */
  A.overlay = (node, opt) => {
    opt = opt || {};
    const prev = document.activeElement;
    const close = () => { back.remove(); document.removeEventListener('keydown', key); if (opt.onClose) opt.onClose(); if (prev && prev.focus) prev.focus(); };
    const key = (e) => { if (e.key === 'Escape') close(); };
    const box = h('div', { class: 'dialog ' + (opt.cls || ''), role: 'dialog', 'aria-modal': 'true', 'aria-label': opt.title || 'Dialog' },
      h('div', { class: 'dialog-head' }, h('strong', null, opt.title || ''), h('button', { type: 'button', class: 'iconbtn', 'aria-label': 'Close', onclick: close }, ic('x'))), h('div', { class: 'dialog-body' }, node));
    const back = h('div', { class: 'backdrop', onmousedown: (e) => { if (e.target === back) close(); } }, box);
    document.body.append(back); document.addEventListener('keydown', key);
    const f = box.querySelector('input, textarea, button.pri, button'); if (f) f.focus();
    return close;
  };
  A.confirm = (title, text, label, go) => { let close; const body = h('div', null, h('p', null, text), h('div', { class: 'ctl end' }, btn('Cancel', () => close()), btn(label, () => { close(); go(); }, 'danger'))); close = A.overlay(body, { title, cls: 'narrow' }); };

  /* ---------- theme, comfort settings, study timer ---------- */
  function paintTheme() {
    const t = S.set.theme, dark = t === 'dark' || (t === 'auto' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches), root = document.documentElement;
    root.dataset.theme = dark ? 'dark' : 'light';
    root.dataset.size = S.set.size || 'm'; root.dataset.lh = S.set.lh || 'n'; root.dataset.col = S.set.col || 'n';
    root.classList.toggle('calm', !!S.set.calm); // calm: no points, levels or streaks on screen
    window.dispatchEvent(new Event('themechange'));
  }
  A.isDark = () => document.documentElement.dataset.theme === 'dark';
  A.setTheme = (t) => { S.set.theme = t; S.set.t = now(); save(); paintTheme(); paintHud(); };
  A.setOpt = (k, v) => { S.set[k] = v; S.set.t = now(); save(); paintTheme(); paintHud(); };
  A.opt = (k, d) => (S.set[k] == null ? d : S.set[k]);
  A.timerToggle = () => {
    if (S.timer) { const m = Math.round((now() - S.timer) / 60000); if (m >= 1) { today().min += m; S.sessions.push({ s: S.timer, e: now(), m }); A.toast('Logged ' + A.fmtMin(m) + ' of study time', 'good', 'timer'); } S.timer = null; }
    else S.timer = now();
    save(); paintHud();
  };
  function paintHud() { if (A.shell) A.shell.paint(); }
  A.paintHud = paintHud;

  /* ---------- routing: plain #name hashes only ---------- */
  const views = A.views = {};
  let leave = [];
  A.onLeave = (f) => { leave.push(f); };
  A.STAGES = ['watch', 'learn', 'play', 'code', 'quiz', 'ex'];
  const UNIT_RE = new RegExp('^u-([a-z]+?)(?:-(' + A.STAGES.join('|') + '))?$');
  const LIB = ['derivation', 'sky', 'cheatsheet', 'web', 'videos', 'library'], PRAC = ['boss', 'cards', 'match', 'drills', 'practice'], PLAY = ['demo', 'golf', 'play'];
  function parse() {
    const s = (location.hash || '').replace(/^#/, ''); let m;
    if (!s || s === 'map' || s === 'home') return ['room'];
    if ((m = s.match(UNIT_RE))) return ['unit', m[1], m[2] || 'learn'];
    if ((m = s.match(/^demo-([a-z0-9]+)$/))) return ['demo', m[1]];
    if ((m = s.match(/^d-([a-z0-9-]+)$/))) return ['derivation', m[1]];
    if ((m = s.match(/^boss-([a-z]+)$/))) return ['boss', m[1]];
    if (s === 'glossary' || s === 'formulas' || s === 'derivations') return ['library', s];
    if ((m = s.match(/^plots(?:-([a-z0-9]+))?$/))) return ['library', 'plots', m[1] || null];
    if ((m = s.match(/^cheatsheet(?:-([a-z]+))?$/))) return ['cheatsheet', m[1] || null];
    if ((m = s.match(/^web(?:-(.+))?$/))) { let f = m[1] || null; try { f = f && decodeURIComponent(f); } catch (e) { /* keep it raw */ } return ['web', f]; }
    if ((m = s.match(/^exercises(?:-(\d+))?$/))) return ['exercises', m[1] || null];
    if ((m = s.match(/^shelf(?:-([a-z]+))?$/))) return ['shelf', m[1] || null];
    return [s];
  }
  function route(keepScroll) {
    const r = parse(), main = document.getElementById('main'), y = window.scrollY;
    leave.splice(0).forEach((f) => { try { f(); } catch (e) { /* a view's cleanup must not block the next view */ } });
    const view = views[r[0]] || views.room;
    let node;
    try { node = view(r[1], r[2]); } catch (e) { if (window.console) console.error(e); node = h('div', { class: 'page' }, h('h1', null, 'This page could not be drawn'), h('p', null, String(e && e.message))); }
    main.replaceChildren(node);
    const top = r[0] === 'unit' ? 'u-' + r[1] : PLAY.includes(r[0]) ? 'play' : LIB.includes(r[0]) ? 'library' : PRAC.includes(r[0]) ? 'practice' : views[r[0]] ? r[0] : 'room';
    A.here = { view: views[r[0]] ? r[0] : 'room', a: r[1], b: r[2], top };
    document.body.dataset.view = A.here.view;
    if (A.shell) A.shell.mark(A.here);
    if (keepScroll) window.scrollTo(0, y); else { window.scrollTo(0, 0); }
    S.last = { h: location.hash, t: now() };
  }
  A.refresh = () => { paintHud(); route(true); };
  A.go = (hash) => { if (location.hash === '#' + hash) route(false); else location.hash = hash; };
  A.route = parse;

  A.start = () => {
    loadLocal(); checkBadges(true); paintTheme();
    if (A.shell) A.shell.init();
    paintHud(); route(false);
    window.addEventListener('hashchange', () => route(false));
    if (window.matchMedia) matchMedia('(prefers-color-scheme: dark)').addEventListener('change', paintTheme);
    document.addEventListener('visibilitychange', () => { if (!document.hidden && Remote.col && now() - Remote.lastPull > 60000) Remote.pull(); });
    document.addEventListener('keydown', (e) => {
      const t = e.target, typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
      if ((e.key === '/' && !typing) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')) { e.preventDefault(); if (A.search) A.search(); }
      else if (!typing && !e.ctrlKey && !e.metaKey && !e.altKey && (e.key === '[' || e.key === ']') && A.here && A.here.view === 'unit') { const i = units.findIndex((u) => u.id === A.here.a), u = units[i + (e.key === ']' ? 1 : -1)]; if (u) A.go('u-' + u.id); }
    });
    Remote.init();
  };
  A.reset = () => { S = blank(); save(); Remote.queue('code'); paintTheme(); A.refresh(); };
  A.exportState = () => JSON.stringify(S);
  A.importState = (text) => { const o = JSON.parse(text); if (!isObj(o) || o.v !== 1) throw new Error('This is not a progress file of the study room.'); S = merge(S, o); save(); Remote.queue('code'); paintTheme(); A.refresh(); };
})();
