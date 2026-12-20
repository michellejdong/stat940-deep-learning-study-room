/* Key ideas: the panel at the top of each unit, the cheat sheet, the marks (confident, or needs more study) and the concept web. */
(() => {
  'use strict';
  const A = window.App, h = A.h, ic = A.ic, btn = A.btn, V = A.views, S = () => A.S(), SM = window.SM, WEB = SM.web, D = window.Demos;
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, at, ...kids) => { const e = document.createElementNS(NS, tag); for (const k in at || {}) if (at[k] != null) e.setAttribute(k, at[k]); kids.flat(Infinity).forEach((c) => { if (c != null) e.append(c); }); return e; };
  const KIND = {
    def: { one: 'Definition', many: 'Definitions', icon: 'book' },
    eq: { one: 'Equation', many: 'Equations', icon: 'sigma' },
    thm: { one: 'Theorem or result', many: 'Theorems and results', icon: 'star' },
    algo: { one: 'Algorithm', many: 'Algorithms', icon: 'steps' }
  };
  const ORDER = ['def', 'eq', 'thm', 'algo'];
  const lsGet = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } };
  const plural = (n, one, many) => n + ' ' + (n === 1 ? one : many);

  /* ---------- every key idea in one list ---------- */
  const items = A.keyItems = [], byId = {}, byUnit = {};
  const secOf = (u, name) => { const n = '[[' + name.toLowerCase(); for (let i = 0; i < u.notes.length; i++) { const t = JSON.stringify(u.notes[i].blocks).toLowerCase(); if (t.includes(n + ']]') || t.includes(n + '|')) return i + 1; } return 0; };
  A.units.forEach((u) => {
    const list = byUnit[u.id] = [];
    const add = (it) => { it.u = u; items.push(it); byId[it.id] = it; list.push(it); };
    u.terms.forEach((t) => add({ id: 'd:' + t.k.toLowerCase(), k: 'def', name: t.k, sym: t.sym, tex: t.eq, s: t.d, ex: t.ex, sec: secOf(u, t.k), uses: [] }));
    (u.keys || []).forEach((x) => add(Object.assign({}, x)));
  });
  A.keyById = (id) => byId[id];
  A.keysOf = (u) => byUnit[u.id] || [];

  /* ---------- the web as a graph ---------- */
  const N = WEB.nodes, E = WEB.edges, nodeOf = {};
  N.forEach((n, i) => { n.i = i; n.item = n.k === 'def' ? byId['d:' + n.id] : byId[n.id]; if (n.item) nodeOf[n.item.id] = n; });
  const out = N.map(() => []), inn = N.map(() => []), nb = N.map(() => []);
  E.forEach(([i, j]) => { out[i].push(j); inn[j].push(i); nb[i].push(j); nb[j].push(i); });
  const termKey = (it) => (it.k === 'def' ? it.name.toLowerCase() : null);
  const usedBy = (it) => { const k = termKey(it); return k ? items.filter((x) => (x.k === 'eq' || x.k === 'algo') && x.uses.includes(k)) : []; };
  A.webNodeOf = (id) => nodeOf[id] || null;

  /* ---------- marks ---------- */
  const listeners = new Set();
  A.onMarks = (f) => { listeners.add(f); return () => listeners.delete(f); };
  const markOf = A.markOf = (id) => { const m = S().marks[id]; return (m && m.v) || ''; };
  A.setMark = (id, v) => { S().marks[id] = { v, t: Date.now() }; A.save(); listeners.forEach((f) => { try { f(id, v); } catch (e) { /* a stale view must not block the others */ } }); };
  A.markCounts = (list) => { list = list || items; let c = 0, f = 0; list.forEach((it) => { const v = markOf(it.id); if (v === 'c') c++; else if (v === 'f') f++; }); return { c, f, n: list.length, none: list.length - c - f }; };
  const marks = A.markButtons = (it, onChange) => {
    const name = A.plain(it.name);
    const tick = h('button', { type: 'button', class: 'mk ok', title: 'I am confident about this', 'aria-label': 'Confident about ' + name }, ic('check'));
    const flag = h('button', { type: 'button', class: 'mk fl', title: 'Flag it for more study', 'aria-label': 'Needs more study: ' + name }, ic('flag'));
    const paint = () => { const v = markOf(it.id); tick.setAttribute('aria-pressed', String(v === 'c')); flag.setAttribute('aria-pressed', String(v === 'f')); };
    const set = (v, e) => { e.stopPropagation(); A.setMark(it.id, markOf(it.id) === v ? '' : v); };
    tick.addEventListener('click', (e) => set('c', e)); flag.addEventListener('click', (e) => set('f', e));
    paint();
    const off = A.onMarks((id) => { if (id === it.id) { paint(); if (onChange) onChange(markOf(id)); } });
    A.onLeave(off);
    return h('span', { class: 'mks' }, tick, flag);
  };

  /* ---------- pieces of a key idea ---------- */
  A.goSection = (u, sec) => {
    const go = () => { const t = document.getElementById('sec-' + (sec - 1)); if (t) t.scrollIntoView({ behavior: A.still() ? 'auto' : 'smooth', block: 'start' }); };
    const r = A.route(); if (r[0] === 'unit' && r[1] === u.id && r[2] === 'learn') { go(); return; }
    location.hash = 'u-' + u.id; setTimeout(go, 120);
  };
  const where = (it) => (it.sec ? h('a', { class: 'kwhere', href: '#u-' + it.u.id, onclick: (e) => { e.preventDefault(); A.goSection(it.u, it.sec); } }, ic('book'), 'Chapter ' + it.u.n + ', section ' + it.sec + ': ' + it.u.notes[it.sec - 1].h) : h('a', { class: 'kwhere', href: '#u-' + it.u.id }, ic('book'), 'Chapter ' + it.u.n + ': ' + it.u.title));
  const chip = (it, onPick) => h('button', { type: 'button', class: 'kchip k-' + it.k + (markOf(it.id) ? ' m' + markOf(it.id) : ''), onclick: () => (onPick ? onPick(it) : it.k === 'def' ? A.termPop(it.name) : A.keyPop(it)) }, A.inline(it.name));
  const chips = (label, list, onPick) => (list.length ? h('div', { class: 'kchips' }, h('span', { class: 'kchips-l' }, label), list.map((x) => chip(x, onPick))) : null);
  const linksOf = (it) => {
    const n = nodeOf[it.id];
    const builds = n ? out[n.i].map((j) => N[j].item) : it.uses.map((k) => byId['d:' + k]).filter(Boolean);
    const leads = n ? inn[n.i].map((j) => N[j].item).filter((x) => x.k === 'def') : [];
    const results = n ? inn[n.i].map((j) => N[j].item).filter((x) => x.k === 'thm') : [];
    return { builds, leads, results, used: usedBy(it) };
  };
  // the full content of a key idea; opt.links adds what it builds on and what builds on it
  const detail = A.keyDetail = (it, opt) => {
    opt = opt || {}; const parts = [];
    if (it.k === 'def') {
      parts.push(A.p(it.s, 'kdef'));
      if (it.tex) parts.push(A.eq(it.tex));
      if (it.ex && !opt.brief) parts.push(h('p', { class: 'example' }, h('b', null, 'Example. '), A.inline(it.ex)));
    } else if (it.k === 'algo') parts.push(h('ol', { class: 'ksteps' }, it.steps.map((s) => h('li', null, A.inline(s)))));
    else { if (it.tex) parts.push(A.eq(it.tex)); parts.push(A.p(it.s, 'kdef')); }
    if (!opt.brief && window.EqLab && window.EqLab.has(it.id)) parts.push(window.EqLab.el(it.id, { tap: opt.plot === 'tap' ? true : undefined }));
    if (opt.links) {
      const L = linksOf(it), w = (it.k === 'def' ? A.watchFor(termKey(it), it.u) : [...new Set(it.uses.flatMap((k) => A.watchFor(k, it.u)))]).slice(0, 3);
      parts.push(chips(it.k === 'thm' ? 'Uses' : 'Builds on', L.builds, opt.onPick), chips('Leads to', L.leads, opt.onPick), chips('Results', L.results, opt.onPick), chips('Used in', L.used, opt.onPick));
      if (w.length) parts.push(h('div', { class: 'kwatch' }, h('span', { class: 'kchips-l' }, 'Watch'), A.watchList(w, { brief: true, unit: true })));

    }
    if (!opt.noWhere) parts.push(h('p', { class: 'kfoot' }, where(it), nodeOf[it.id] && !opt.noWeb ? h('a', { class: 'kwhere', href: '#web-' + encodeURIComponent(nodeOf[it.id].id) }, ic('compass'), 'In the concept web') : null));
    return parts.filter(Boolean);
  };
  A.keyPop = (it) => A.overlay(h('div', { class: 'kpop' }, h('p', { class: 'kkind' }, ic(KIND[it.k].icon), KIND[it.k].one), h('div', { class: 'kpop-h' }, h('h3', null, A.inline(it.name)), marks(it)), detail(it, { links: true })), { title: KIND[it.k].one, cls: 'narrow' });
  const glance = (it) => {
    if (it.k === 'def') return it.sym ? h('span', { class: 'kgl' }, A.tex(it.sym)) : null;
    if (it.k === 'algo') return h('span', { class: 'kgl muted' }, plural(it.steps.length, 'step', 'steps'));
    return null;
  };

  /* ---------- the panel at the top of a unit ---------- */
  const row = (it) => {
    const body = h('div', { class: 'krow-body', hidden: true }); let filled = false;
    const head = h('button', { type: 'button', class: 'krow-h', 'aria-expanded': 'false' }, h('span', { class: 'krow-n' }, A.inline(it.name)), glance(it), ic('down', 'krow-chev'));
    const li = h('li', { class: 'krow k-' + it.k + (markOf(it.id) ? ' m' + markOf(it.id) : '') });
    const mk = marks(it, (v) => { li.className = 'krow k-' + it.k + (v ? ' m' + v : ''); });
    const toggle = (open) => { if (open && !filled) { body.append(...detail(it, { links: true })); filled = true; } body.hidden = !open; head.setAttribute('aria-expanded', String(open)); li.classList.toggle('open', open); };
    head.addEventListener('click', () => toggle(body.hidden));
    li.append(h('div', { class: 'krow-top' }, head, mk));
    // equations and results show their formula even when folded: that is the point of a list at a glance
    if ((it.k === 'eq' || it.k === 'thm') && it.tex) li.append(h('div', { class: 'krow-eq' }, A.tex(it.tex, true)));
    li.append(body);
    li.toggle = toggle;
    return li;
  };
  A.keyPanel = (u) => {
    const list = A.keysOf(u); if (!list.length) return null;
    const open = lsGet('stat940-keys-open') !== '0';
    const bar = h('span', { class: 'kbar', role: 'img' }), sum = h('span', { class: 'ksum' });
    const paintSum = () => {
      const c = A.markCounts(list);
      bar.replaceChildren(h('i', { class: 'c', style: { width: (100 * c.c / c.n) + '%' } }), h('i', { class: 'f', style: { width: (100 * c.f / c.n) + '%' } }));
      bar.setAttribute('aria-label', c.c + ' confident, ' + c.f + ' to study, ' + c.none + ' not marked');
      sum.textContent = c.c || c.f ? c.c + ' confident, ' + c.f + ' to study, ' + c.none + ' not marked yet' : 'Tick what you are confident about and flag what needs more study.';
    };
    paintSum(); A.onLeave(A.onMarks((id) => { if (list.some((x) => x.id === id)) paintSum(); }));
    const rows = [];
    const groups = ORDER.map((k) => { const its = list.filter((x) => x.k === k); if (!its.length) return null; const r = its.map(row); rows.push(...r); return h('div', { class: 'kgroup' }, h('h3', null, ic(KIND[k].icon), KIND[k].many, h('small', null, String(its.length))), h('ul', { class: 'krows' }, r)); });
    let all = false; const expand = btn('Open every item', () => { all = !all; rows.forEach((r) => r.toggle(all)); expand.lastChild.textContent = all ? 'Fold every item' : 'Open every item'; }, 'ghost sm', 'eye');
    const derive = u.derive.map((d) => h('a', { class: 'kwhere', href: '#d-' + d.id }, ic('steps'), 'Derivation: ' + d.title));
    const det = h('details', { class: 'keys', open },
      h('summary', null, h('span', { class: 'keys-t' }, ic('star'), 'Key ideas'), h('span', { class: 'keys-n' }, plural(list.length, 'idea', 'ideas'))),
      h('div', { class: 'keys-in' },
        h('div', { class: 'keys-top' }, bar, sum),
        h('div', { class: 'kgrid' }, groups),
        h('div', { class: 'keys-foot' }, expand, h('a', { class: 'btn ghost sm', href: '#cheatsheet-' + u.id }, ic('cards'), 'Review in the cheat sheet'), h('a', { class: 'btn ghost sm', href: '#web-u:' + u.id }, ic('compass'), 'See this chapter in the concept web'), u.watch && u.watch.length ? h('a', { class: 'btn ghost sm', href: '#u-' + u.id, onclick: (e) => { e.preventDefault(); const t = document.getElementById('watch'); if (t) t.scrollIntoView({ behavior: A.still() ? 'auto' : 'smooth', block: 'start' }); } }, ic('play'), 'Videos for this chapter (' + u.watch.length + ')') : null, derive)));
    det.addEventListener('toggle', () => lsSet('stat940-keys-open', det.open ? '1' : '0'));
    return det;
  };

  /* ---------- cheat sheet ---------- */
  const seg = (opts, val, on) => {
    const bs = opts.map(([v, l]) => h('button', { type: 'button', class: 'segb', 'aria-pressed': String(v === val), onclick: () => { bs.forEach((b, i) => b.setAttribute('aria-pressed', String(opts[i][0] === v))); on(v); } }, l));
    return h('div', { class: 'seg', role: 'group' }, bs);
  };
  const card = (it, st) => {
    const art = h('article', { class: 'kc k-' + it.k + (markOf(it.id) ? ' m' + markOf(it.id) : '') });
    const mk = marks(it, (v) => { art.className = 'kc k-' + it.k + (v ? ' m' + v : ''); });
    const inner = h('div', { class: 'kc-body' });
    const fill = () => inner.replaceChildren(...detail(it, { brief: true, noWhere: true }));
    if (st.recall) inner.append(h('button', { type: 'button', class: 'kc-reveal', onclick: () => fill() }, ic('eye'), it.k === 'def' ? 'Say the definition, then check' : it.k === 'algo' ? 'List the steps, then check' : 'Write it down, then check'));
    else fill();
    art.append(h('header', { class: 'kc-h' }, h('span', { class: 'kkind' }, ic(KIND[it.k].icon), KIND[it.k].one), mk), h('h3', null, A.inline(it.name), it.sym ? h('span', { class: 'sym' }, A.tex(it.sym)) : null), inner, h('footer', null, where(it)));
    return art;
  };
  V.cheatsheet = (unitId) => {
    const st = { q: '', status: 'all', kinds: new Set(ORDER), unit: unitId && A.unit(unitId) ? unitId : '', recall: lsGet('stat940-recall') === '1' };
    const search = h('input', { type: 'search', placeholder: 'Search ' + items.length + ' key ideas', 'aria-label': 'Search the key ideas' });
    const status = seg([['all', 'All'], ['f', 'To study'], ['none', 'Not marked'], ['c', 'Confident']], 'all', (v) => { st.status = v; paint(); });
    const kinds = h('div', { class: 'kfilter', role: 'group', 'aria-label': 'Kinds of idea' }, ORDER.map((k) => h('button', { type: 'button', class: 'kf k-' + k, 'aria-pressed': 'true', onclick: (e) => { if (st.kinds.has(k)) st.kinds.delete(k); else st.kinds.add(k); e.currentTarget.setAttribute('aria-pressed', String(st.kinds.has(k))); paint(); } }, ic(KIND[k].icon), KIND[k].many)));
    const unitSel = D.select('Unit', [['', 'Every chapter']].concat(A.units.map((u) => [u.id, u.n + '. ' + u.title])), st.unit, (v) => { st.unit = v; paint(); });
    const recall = D.toggle('Recall mode: hide the answers', st.recall, (v) => { st.recall = !!v; lsSet('stat940-recall', v ? '1' : '0'); paint(); });
    const bar = h('span', { class: 'kbar big', role: 'img' }), legend = h('p', { class: 'cs-legend' });
    const paintTop = () => {
      const c = A.markCounts();
      bar.replaceChildren(h('i', { class: 'c', style: { width: (100 * c.c / c.n) + '%' } }), h('i', { class: 'f', style: { width: (100 * c.f / c.n) + '%' } }));
      bar.setAttribute('aria-label', c.c + ' confident, ' + c.f + ' to study, ' + c.none + ' not marked, out of ' + c.n);
      legend.replaceChildren(h('span', { class: 'lg c' }, h('i'), c.c + ' confident'), h('span', { class: 'lg f' }, h('i'), c.f + ' to study'), h('span', { class: 'lg n' }, h('i'), c.none + ' not marked yet'));
    };
    paintTop(); A.onLeave(A.onMarks(paintTop));
    const body = h('div', { class: 'cs-body' }); let io = null, pending = [];
    const renderAll = () => { pending.forEach((f) => f()); pending = []; };
    const paint = () => {
      if (io) io.disconnect(); pending = [];
      const q = st.q.trim().toLowerCase();
      const ok = (it) => st.kinds.has(it.k) && (!st.unit || it.u.id === st.unit) && (st.status === 'all' || (st.status === 'none' ? !markOf(it.id) : markOf(it.id) === st.status)) && (!q || (it.name + ' ' + (it.s || '') + ' ' + (it.steps || []).join(' ')).toLowerCase().includes(q));
      body.replaceChildren(); let total = 0;
      io = 'IntersectionObserver' in window ? new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.fill(); io.unobserve(e.target); } }), { rootMargin: '700px 0px' }) : null;
      A.units.forEach((u) => {
        const its = byUnit[u.id].filter(ok); if (!its.length) return; total += its.length;
        const grid = h('div', { class: 'cs-grid', style: { minHeight: Math.min(1400, its.length * 70) + 'px' } });
        const sec = h('section', { class: 'cs-unit' }, h('h2', null, A.station(u), h('a', { href: '#u-' + u.id }, u.title), h('small', null, plural(its.length, 'idea', 'ideas'))), grid);
        let done = false; sec.fill = () => { if (done) return; done = true; grid.style.minHeight = ''; grid.append(...its.map((it) => card(it, st))); };
        pending.push(sec.fill);
        body.append(sec); if (io) io.observe(sec); else sec.fill();
      });
      if (!total) body.append(h('p', { class: 'muted cs-empty' }, st.status === 'f' ? 'Nothing is flagged here. Flag an idea with the flag button whenever it needs another look, and it will wait for you here.' : st.status === 'c' ? 'Nothing is ticked here yet. Tick an idea once you can explain it without looking.' : 'No key idea matches. Try fewer words or another filter.'));
    };
    let t = 0; search.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { st.q = search.value; paint(); }, 140); });
    const before = () => renderAll(); window.addEventListener('beforeprint', before); A.onLeave(() => { window.removeEventListener('beforeprint', before); if (io) io.disconnect(); });
    paint();
    return h('div', { class: 'page wide cheatsheet' },
      h('p', { class: 'crumbs' }, h('a', { href: '#library' }, 'Library'), ' / Cheat sheet'),
      h('h1', null, 'Cheat sheet'),
      h('p', { class: 'lead' }, 'Every key definition, equation, theorem and algorithm on one page. Tick an idea when you can explain it without looking, and flag it when it needs more study. The same marks appear in each chapter and in the concept web.'),
      h('div', { class: 'cs-top' }, bar, legend),
      h('div', { class: 'cs-ctl' }, search, status, kinds, h('div', { class: 'cs-ctl2' }, unitSel.el, recall.el, btn('Print', () => { renderAll(); setTimeout(() => window.print(), 50); }, 'ghost sm'))),
      body);
  };

  /* ---------- concept web ---------- */
  // short names for the unit labels on the map, where the full titles would collide
  const SHORT = {}; A.units.forEach((u) => { SHORT[u.id] = u.short; });
  const bfs = (a, b) => { const prev = new Int32Array(N.length).fill(-1), q = [a]; prev[a] = a; for (let k = 0; k < q.length; k++) { const x = q[k]; if (x === b) break; for (const y of nb[x]) if (prev[y] < 0) { prev[y] = x; q.push(y); } } if (prev[b] < 0) return null; const p = [b]; while (p[p.length - 1] !== a) p.push(prev[p[p.length - 1]]); return p.reverse(); };
  const nameOf = (n) => A.plain(n.item.name);
  V.web = (focus) => {
    const W = WEB.W, H = WEB.H, view = { x: 0, y: 0, w: W, h: H }; let aspect = H / W;
    const map = el('svg', { class: 'cw-map', role: 'img', 'aria-label': 'Concept web: ' + N.length + ' ideas and ' + E.length + ' links between them. Use the search box to pick an idea.' });
    const setView = () => { const cw = map.clientWidth || 900, ch = map.clientHeight || 600; aspect = ch / cw; view.h = view.w * aspect; map.setAttribute('viewBox', [view.x, view.y, view.w, view.h].map((v) => v.toFixed(1)).join(' ')); map.style.setProperty('--k', (view.w / cw).toFixed(3)); map.classList.toggle('near', view.w / cw < 0.8); };
    const halos = el('g', { class: 'cw-halos' }), edges = el('g', { class: 'cw-edges' }), nodes = el('g', { class: 'cw-nodes' });
    WEB.clusters.forEach((c) => { const u = A.unit(c.u); halos.append(el('g', { class: 'cw-halo w-' + u.world, 'data-u': u.id }, el('circle', { cx: c.x, cy: c.y, r: c.r }), el('text', { x: c.x, y: c.y - c.r - 8, 'text-anchor': 'middle' }, el('title', null, 'Chapter ' + u.n + ': ' + u.title), u.n + '. ' + (SHORT[u.id] || u.title)))); });
    const eEls = E.map(([i, j, t]) => {
      const a = N[i], b = N[j], dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1, bend = a.u === b.u ? 0 : Math.min(60, 0.14 * len);
      const mx = (a.x + b.x) / 2 - dy / len * bend, my = (a.y + b.y) / 2 + dx / len * bend;
      const p = el('path', { d: 'M' + a.x + ' ' + a.y + ' Q' + mx.toFixed(1) + ' ' + my.toFixed(1) + ' ' + b.x + ' ' + b.y, class: 'cw-e t' + t + (a.u === b.u ? '' : ' x') });
      edges.append(p); return p;
    });
    const nEls = N.map((n) => {
      const u = A.unit(n.u), g = el('g', { class: 'cw-n k-' + n.k + ' w-' + u.world, transform: 'translate(' + n.x + ' ' + n.y + ')' });
      g.append(el('circle', { r: 15, class: 'hit' }), el('circle', { r: 10, class: 'ring' }));
      g.append(n.k === 'thm' ? el('path', { d: 'M0 -8 L8 0 L0 8 L-8 0 Z', class: 'dot' }) : el('circle', { r: 6, class: 'dot' }));
      g.append(el('text', { x: 11, y: -9, class: 'lab' }, nameOf(n)));
      g.addEventListener('click', (e) => { e.stopPropagation(); pick(n, true); });
      g.addEventListener('pointerenter', () => g.classList.add('hov')); g.addEventListener('pointerleave', () => g.classList.remove('hov'));
      nodes.append(g); return g;
    });
    map.append(halos, edges, nodes);
    const paintMarks = () => N.forEach((n, i) => { const v = markOf(n.item.id); nEls[i].classList.toggle('mc', v === 'c'); nEls[i].classList.toggle('mf', v === 'f'); });
    paintMarks(); A.onLeave(A.onMarks(paintMarks));

    // side panel
    const side = h('aside', { class: 'cw-side', 'aria-live': 'polite' });
    const intro = () => side.replaceChildren(h('h2', null, 'Pick an idea'), h('p', null, 'Every dot is a definition and every diamond is a theorem or result. A line means one idea is defined through the other. Pick one to see what it builds on and what it leads to.'), h('p', { class: 'muted small' }, 'Drag to move around, scroll or pinch to zoom, and pick a chapter name to fly to it.'), h('ul', { class: 'cw-key' }, h('li', null, h('i', { class: 'sw w-found' }), 'Foundations'), h('li', null, h('i', { class: 'sw w-deep' }), 'Neural networks'), h('li', null, h('i', { class: 'sw w-sci' }), 'Frontier of scientific ML'), h('li', null, h('i', { class: 'sw dia' }), 'Theorem or result'), h('li', null, h('i', { class: 'sw ring c' }), 'You are confident'), h('li', null, h('i', { class: 'sw ring f' }), 'Flagged for study')));
    let sel = null, trail = null;
    const clearMarks = () => { map.classList.remove('focus', 'trail'); nEls.forEach((g) => g.classList.remove('sel', 'nb', 'tr')); eEls.forEach((p) => p.classList.remove('on', 'tr')); };
    const pick = (n, fromMap) => {
      sel = n; trail = null; clearMarks();
      if (!n) { intro(); return; }
      map.classList.add('focus'); nEls[n.i].classList.add('sel');
      nb[n.i].forEach((j) => nEls[j].classList.add('nb'));
      E.forEach(([i, j], k) => { if (i === n.i || j === n.i) eEls[k].classList.add('on'); });
      const it = n.item, u = it.u;
      side.replaceChildren(
        h('p', { class: 'kkind' }, ic(KIND[it.k].icon), KIND[it.k].one + ', chapter ' + u.n),
        h('div', { class: 'kpop-h' }, h('h2', null, A.inline(it.name), it.sym ? h('span', { class: 'sym' }, A.tex(it.sym)) : null), marks(it)),
        ...detail(it, { links: true, noWeb: true, onPick: (x) => { const m = nodeOf[x.id]; if (m) { pick(m); fly(m.x, m.y, Math.min(view.w, 760)); } else A.keyPop(x); } }),
        h('div', { class: 'ctl' }, btn('Find a path from here', () => { from.value = nameOf(n); to.focus(); }, 'ghost sm', 'compass')));
      if (!fromMap) fly(n.x, n.y, Math.min(view.w, 700));
      history.replaceState(null, '', '#web-' + encodeURIComponent(n.id));
    };
    const showTrail = (p) => {
      clearMarks(); trail = p; sel = null; map.classList.add('trail');
      p.forEach((i) => nEls[i].classList.add('tr'));
      for (let k = 0; k + 1 < p.length; k++) E.forEach(([i, j], e) => { if ((i === p[k] && j === p[k + 1]) || (j === p[k] && i === p[k + 1])) eEls[e].classList.add('tr'); });
      const xs = p.map((i) => N[i].x), ys = p.map((i) => N[i].y), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
      fit(x0 - 80, y0 - 80, x1 + 80, y1 + 80);
      side.replaceChildren(h('h2', null, 'A path in ' + plural(p.length - 1, 'step', 'steps')), h('ol', { class: 'cw-path' }, p.map((i) => h('li', null, h('button', { type: 'button', class: 'kchip k-' + N[i].k, onclick: () => pick(N[i]) }, A.inline(N[i].item.name)), h('small', null, 'Chapter ' + N[i].item.u.n)))), h('p', { class: 'muted small' }, 'Each step is a definition used inside another, or a result that uses an idea. Pick any stop to read it.'));
    };

    // pan and zoom
    const clampV = () => { view.w = Math.max(240, Math.min(W * 1.4, view.w)); view.h = view.w * aspect; view.x = Math.max(-W * 0.2, Math.min(W * 1.2 - view.w, view.x)); view.y = Math.max(-H * 0.2, Math.min(H * 1.2 - view.h, view.y)); };
    let anim = 0;
    const flyTo = (x, y, w, now) => { cancelAnimationFrame(anim); const h2 = w * aspect, t = { x: x - w / 2, y: y - h2 / 2, w }; if (now || A.still()) { Object.assign(view, t); clampV(); setView(); return; } const s = { x: view.x, y: view.y, w: view.w }, t0 = performance.now(); const step = (now) => { const q = Math.min(1, (now - t0) / 420), e = q < 0.5 ? 2 * q * q : 1 - Math.pow(-2 * q + 2, 2) / 2; view.x = s.x + (t.x - s.x) * e; view.y = s.y + (t.y - s.y) * e; view.w = s.w + (t.w - s.w) * e; clampV(); setView(); if (q < 1) anim = requestAnimationFrame(step); }; anim = requestAnimationFrame(step); };
    const fly = (x, y, w) => flyTo(x, y, w);
    const fit = (x0, y0, x1, y1, now) => { const w = Math.max(x1 - x0, (y1 - y0) / aspect, 320); flyTo((x0 + x1) / 2, (y0 + y1) / 2, w, now); };
    const zoom = (f, px, py) => { const nw = Math.max(240, Math.min(W * 1.4, view.w * f)); px = px == null ? view.x + view.w / 2 : px; py = py == null ? view.y + view.h / 2 : py; view.x = px - (px - view.x) * nw / view.w; view.y = py - (py - view.y) * nw / view.w; view.w = nw; clampV(); setView(); };
    const toMap = (cx, cy) => { const b = map.getBoundingClientRect(); return [view.x + (cx - b.left) / b.width * view.w, view.y + (cy - b.top) / b.height * view.h]; };
    map.addEventListener('wheel', (ev) => { ev.preventDefault(); const p = toMap(ev.clientX, ev.clientY); zoom(ev.deltaY > 0 ? 1.15 : 1 / 1.15, p[0], p[1]); }, { passive: false });
    const ptrs = new Map(); let drag = null, pinch = null, moved = 0;
    map.addEventListener('pointerdown', (ev) => { ptrs.set(ev.pointerId, [ev.clientX, ev.clientY]); moved = 0; if (ptrs.size === 1) drag = { x: ev.clientX, y: ev.clientY, vx: view.x, vy: view.y }; else if (ptrs.size === 2) { const [p, q] = [...ptrs.values()]; pinch = { d: Math.hypot(p[0] - q[0], p[1] - q[1]), w: view.w }; drag = null; } });
    map.addEventListener('pointermove', (ev) => {
      if (!ptrs.has(ev.pointerId)) return; ptrs.set(ev.pointerId, [ev.clientX, ev.clientY]);
      if (pinch && ptrs.size === 2) { const [p, q] = [...ptrs.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]), m = toMap((p[0] + q[0]) / 2, (p[1] + q[1]) / 2); zoom(pinch.w * pinch.d / Math.max(20, d) / view.w, m[0], m[1]); moved = 99; return; }
      if (!drag) return; moved = Math.max(moved, Math.hypot(ev.clientX - drag.x, ev.clientY - drag.y));
      if (moved > 4) { if (!map.hasPointerCapture(ev.pointerId)) { try { map.setPointerCapture(ev.pointerId); } catch (e) { /* gone */ } } map.classList.add('dragging'); const b = map.getBoundingClientRect(); view.x = drag.vx - (ev.clientX - drag.x) / b.width * view.w; view.y = drag.vy - (ev.clientY - drag.y) / b.height * view.h; clampV(); setView(); }
    });
    const up = (ev) => { ptrs.delete(ev.pointerId); if (ptrs.size < 2) pinch = null; if (!ptrs.size) { drag = null; map.classList.remove('dragging'); } };
    map.addEventListener('pointerup', up); map.addEventListener('pointercancel', up);
    map.addEventListener('click', (ev) => { if (moved > 4) return; const hl = ev.target.closest && ev.target.closest('.cw-halo'); if (hl) { const c = WEB.clusters.find((q) => q.u === hl.dataset.u); fit(c.x - c.r, c.y - c.r - 30, c.x + c.r, c.y + c.r); return; } pick(null); history.replaceState(null, '', '#web'); });
    map.addEventListener('dblclick', (ev) => { const p = toMap(ev.clientX, ev.clientY); zoom(0.6, p[0], p[1]); });

    // controls: search, highlight, paths
    const names = N.map(nameOf), dl = h('datalist', { id: 'cw-names' }, [...new Set(names)].sort((a, b) => a.localeCompare(b)).map((s) => h('option', { value: s })));
    const byName = (s) => { s = String(s || '').trim().toLowerCase(); if (!s) return null; return N.find((n) => nameOf(n).toLowerCase() === s) || N.find((n) => nameOf(n).toLowerCase().startsWith(s)) || N.find((n) => nameOf(n).toLowerCase().includes(s)) || null; };
    const find = h('input', { type: 'search', list: 'cw-names', placeholder: 'Find an idea', 'aria-label': 'Find an idea in the web' });
    find.addEventListener('change', () => { const n = byName(find.value); if (n) pick(n); });
    find.addEventListener('keydown', (e) => { if (e.key === 'Enter') { const n = byName(find.value); if (n) pick(n); } });
    const hl = D.select('Highlight', [['', 'Nothing'], ['f', 'Flagged for study'], ['c', 'Confident'], ['none', 'Not marked yet'], ['thm', 'Theorems and results']], '', (v) => { map.dataset.hl = v; });
    const from = h('input', { type: 'search', list: 'cw-names', placeholder: 'From', 'aria-label': 'Path from' }), to = h('input', { type: 'search', list: 'cw-names', placeholder: 'To', 'aria-label': 'Path to' });
    const msg = h('span', { class: 'small muted', role: 'status' });
    const route = () => { const a = byName(from.value), b = byName(to.value); if (!a || !b) { msg.textContent = 'Pick two ideas from the list.'; return; } const p = bfs(a.i, b.i); if (!p) { msg.textContent = 'These two are not connected.'; return; } msg.textContent = ''; from.value = nameOf(a); to.value = nameOf(b); showTrail(p); };
    const surprise = () => { const defs = N.filter((n) => n.k === 'def'); for (let k = 0; k < 400; k++) { const a = defs[Math.floor(Math.random() * defs.length)], b = defs[Math.floor(Math.random() * defs.length)]; if (A.unit(a.u).world === A.unit(b.u).world) continue; const p = bfs(a.i, b.i); if (p && p.length >= 5 && p.length <= 8) { from.value = nameOf(a); to.value = nameOf(b); msg.textContent = ''; showTrail(p); return; } } };
    const tools = h('div', { class: 'cw-zoom' }, A.btn('', () => zoom(1 / 1.4), 'ghost sm', 'plus'), A.btn('', () => zoom(1.4), 'ghost sm', 'minus'), A.btn('Whole web', () => fit(0, 0, W, H), 'ghost sm', 'compass'));
    tools.children[0].setAttribute('aria-label', 'Zoom in'); tools.children[1].setAttribute('aria-label', 'Zoom out');
    const ro = 'ResizeObserver' in window ? new ResizeObserver(() => setView()) : null; if (ro) { ro.observe(map); A.onLeave(() => ro.disconnect()); }
    A.onLeave(() => cancelAnimationFrame(anim));
    setView(); intro();
    // where to start: a unit, an idea, or the whole web
    requestAnimationFrame(() => {
      setView();
      if (focus && focus.startsWith('u:')) { const c = WEB.clusters.find((q) => q.u === focus.slice(2)); if (c) fit(c.x - c.r - 20, c.y - c.r - 40, c.x + c.r + 20, c.y + c.r + 20, true); }
      else if (focus) { const n = N.find((q) => q.id === focus); if (n) { pick(n, true); flyTo(n.x, n.y, 640, true); } }
      else if (map.clientWidth < 640) fit(WEB.clusters[0].x - 200, WEB.clusters[0].y - 200, WEB.clusters[0].x + 200, WEB.clusters[0].y + 200, true);
      else fit(0, 0, W, H, true);
    });
    return h('div', { class: 'page wide cweb' },
      h('p', { class: 'crumbs' }, h('a', { href: '#library' }, 'Library'), ' / Concept web'),
      h('h1', null, 'Concept web'),
      h('p', { class: 'lead' }, 'All ' + N.length + ' definitions and formulas of the course, joined wherever one idea is built from another. Follow a thread across chapters, or ask how two distant ideas are connected.'),
      h('div', { class: 'cw-ctl' }, find, dl, hl.el, h('div', { class: 'cw-pathctl' }, h('span', { class: 'cw-pl' }, 'Connect two ideas'), from, to, btn('Find a path', route, 'sm', 'compass'), btn('Surprise me', surprise, 'ghost sm', 'star'), msg)),
      h('div', { class: 'cw-wrap' }, h('div', { class: 'cw-stage' }, map, tools), side));
  };

  /* ---------- videos and other resources ---------- */
  const WKIND = { course: ['Course lecture', 'play'], video: ['Explainer', 'play'], talk: ['Research talk', 'play'], notes: ['Lecture notes', 'book'] };
  const allWatch = A.watchAll = [];
  A.units.forEach((u) => (u.watch || []).forEach((r) => { r.u = u; allWatch.push(r); }));
  const seenOf = A.isSeen = (id) => { const m = S().seen[id]; return !!(m && m.v); };
  A.setSeen = (id, v) => { S().seen[id] = { v: v ? 1 : 0, t: Date.now() }; A.save(); listeners.forEach((f) => { try { f('w:' + id, v); } catch (e) { /* ignore */ } }); };
  A.watchFor = (key, unit) => { const k = String(key).toLowerCase(); const own = unit ? allWatch.filter((r) => r.u === unit && r.about.includes(k)) : []; const rest = allWatch.filter((r) => r.about.includes(k) && own.indexOf(r) < 0); return own.concat(rest); };
  const host = (url) => { try { return new URL(url).hostname.replace(/^www\./, '').replace(/^m\./, ''); } catch (e) { return ''; } };
  A.watchRow = (r, opt) => {
    opt = opt || {};
    const li = h('li', { class: 'wrow' + (seenOf(r.id) ? ' seen' : '') });
    const mark = h('button', { type: 'button', class: 'wseen', 'aria-pressed': String(seenOf(r.id)), title: 'Mark as watched', 'aria-label': 'Watched: ' + r.title }, ic('check'));
    const paint = () => { const v = seenOf(r.id); mark.setAttribute('aria-pressed', String(v)); li.classList.toggle('seen', v); };
    mark.addEventListener('click', () => { A.setSeen(r.id, !seenOf(r.id)); paint(); });
    A.onLeave(A.onMarks((id) => { if (id === 'w:' + r.id) paint(); }));
    const link = h('a', { class: 'wlink', href: r.url, target: '_blank', rel: 'noopener noreferrer' }, ic(WKIND[r.k][1], 'wic'), h('span', { class: 'wt' }, r.title));
    li.append(h('div', { class: 'wmain' }, link, h('span', { class: 'wwho' }, WKIND[r.k][0] + ', ' + r.who + (opt.unit ? '. Chapter ' + r.u.n : '') + '. ', h('span', { class: 'whost' }, host(r.url))), r.note && !opt.brief ? h('span', { class: 'wnote' }, A.inline(r.note)) : null), mark);
    return li;
  };
  A.watchList = (list, opt) => h('ul', { class: 'wlist' }, list.map((r) => A.watchRow(r, opt)));
  A.watchSection = (u) => {
    if (!u.watch || !u.watch.length) return null;
    return h('section', { class: 'sec watch', id: 'watch' }, h('h2', null, ic('play'), 'Watch and explore'), h('p', { class: 'muted small' }, 'The recorded lecture and second explanations from other courses. Links open in a new tab. Tick one once you have watched it.'), A.watchList(u.watch));
  };
  A.watchRail = (u) => (u.watch && u.watch.length ? h('div', { class: 'railbox' }, h('strong', null, 'Videos'), h('ul', { class: 'raillist' }, u.watch.slice(0, 6).map((r) => h('li', null, h('a', { href: r.url, target: '_blank', rel: 'noopener noreferrer', class: 'raillink' }, ic(WKIND[r.k][1]), r.title)))), u.watch.length > 6 ? h('a', { class: 'raillink', href: '#u-' + u.id + '-watch' }, ic('play'), 'All ' + u.watch.length + ' on the Watch page') : null) : null);
  V.videos = () => {
    const st = { q: '', kind: '', todo: false };
    const search = h('input', { type: 'search', placeholder: 'Search ' + allWatch.length + ' videos and notes', 'aria-label': 'Search videos' });
    const kind = seg([['', 'All'], ['course', 'Course lectures'], ['video', 'Explainers'], ['talk', 'Research talks'], ['notes', 'Notes']], '', (v) => { st.kind = v; paint(); });
    const todo = D.toggle('Only the ones I have not watched', false, (v) => { st.todo = !!v; paint(); });
    const count = h('p', { class: 'cs-legend' });
    const paintCount = () => { const n = allWatch.filter((r) => seenOf(r.id)).length; count.replaceChildren(h('span', { class: 'lg c' }, h('i'), n + ' watched'), h('span', { class: 'lg n' }, h('i'), (allWatch.length - n) + ' to watch')); };
    paintCount(); A.onLeave(A.onMarks((id) => { if (String(id).startsWith('w:')) paintCount(); }));
    const body = h('div');
    const paint = () => {
      const q = st.q.trim().toLowerCase(); body.replaceChildren(); let n = 0;
      A.units.forEach((u) => {
        const rs = (u.watch || []).filter((r) => (!st.kind || r.k === st.kind) && (!st.todo || !seenOf(r.id)) && (!q || (r.title + ' ' + r.who + ' ' + r.note + ' ' + r.about.join(' ')).toLowerCase().includes(q)));
        if (!rs.length) return; n += rs.length;
        body.append(h('section', { class: 'cs-unit' }, h('h2', null, A.station(u), h('a', { href: '#u-' + u.id }, u.title), h('small', null, plural(rs.length, 'link', 'links'))), A.watchList(rs)));
      });
      if (!n) body.append(h('p', { class: 'muted cs-empty' }, st.todo ? 'You have watched everything that matches. Nothing left on this list.' : 'Nothing matches. Try fewer words.'));
    };
    let t = 0; search.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { st.q = search.value; paint(); }, 140); });
    paint();
    return h('div', { class: 'page wide videos' },
      h('p', { class: 'crumbs' }, h('a', { href: '#library' }, 'Library'), ' / Videos'),
      h('h1', null, 'Videos and lectures'),
      h('p', { class: 'lead' }, 'The twenty recorded lectures of Fall 2023 and second explanations from other courses, sorted by chapter. Tick one once you have watched it.'),
      h('div', { class: 'cs-top' }, count),
      h('div', { class: 'cs-ctl' }, search, kind, todo.el),
      body);
  };
})();
