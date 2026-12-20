/* The night sky outside the window: every term of the course is a star, and every chapter a constellation.
   A star lights up when you read the section where the term first appears. */
(() => {
  'use strict';
  const A = window.App, h = A.h, ic = A.ic, V = A.views, S = A.S;
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, at, ...kids) => { const e = document.createElementNS(NS, tag); for (const k in at || {}) if (at[k] != null) e.setAttribute(k, at[k]); kids.flat(Infinity).forEach((c) => { if (c != null) e.append(c); }); return e; };
  const hash = (str) => { let x = 2166136261; for (let i = 0; i < str.length; i++) { x ^= str.charCodeAt(i); x = Math.imul(x, 16777619); } return x >>> 0; };
  const rng = (seed) => { let s = seed || 7; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; }; };
  const pct = (v) => Math.round(100 * v) + '%';

  /* ---------- which stars are lit ---------- */
  let FIRST = null;
  const firstSection = () => {
    if (FIRST) return FIRST;
    FIRST = {};
    A.terms.forEach((t) => { const u = A.unit(t.unit); let idx = -1; for (let i = 0; i < u.notes.length && idx < 0; i++) if (JSON.stringify(u.notes[i]).toLowerCase().includes('[[' + t.key)) idx = i; FIRST[t.key] = idx; });
    return FIRST;
  };
  const isLit = (t) => { const idx = firstSection()[t.key], u = A.unit(t.unit); if (idx >= 0) return A.isDone('r.' + u.id + '.' + idx); const st = A.unitStats(u); return st.parts.learn >= 1; };
  A.starsLit = () => A.terms.filter(isLit).length;
  // Reading a section can chart new stars: say so.
  const markBase = A.mark;
  A.mark = function (key) {
    const before = typeof key === 'string' && key.startsWith('r.') ? new Set(A.terms.filter(isLit).map((t) => t.key)) : null;
    const res = markBase.apply(this, arguments);
    if (before) { const fresh = A.terms.filter((t) => isLit(t) && !before.has(t.key)); if (fresh.length) A.toast(fresh.length === 1 ? 'A new star outside your window: ' + fresh[0].k : fresh.length + ' new stars outside your window, among them ' + fresh[0].k, 'gold', 'star'); }
    return res;
  };

  let LAYOUT = null;
  const layout = () => {
    if (LAYOUT) return LAYOUT;
    const stars = [], cons = [], byKey = {};
    A.units.forEach((u, i) => {
      const col = i % 5, row = Math.floor(i / 5), r = rng(hash('sky' + u.id)), ux = 150 + col * 300 + (r() - 0.5) * 36, uy = 140 + row * 250 + (r() - 0.5) * 36, ts = A.terms.filter((t) => t.unit === u.id), base = r() * 6.283;
      const pts = ts.map((t, k) => { const a = base + k * 2.39996, rad = 18 + 78 * Math.sqrt((k + 0.6) / ts.length) + (r() - 0.5) * 12; const s = { t, x: ux + Math.cos(a) * rad, y: uy + Math.sin(a) * rad * 0.8, u, mag: 2 + r() * 2.2 }; byKey[t.key] = s; stars.push(s); return s; });
      // constellation lines: a minimum spanning tree over the unit's stars
      const inT = [0], lines = []; while (inT.length < pts.length) { let best = null; inT.forEach((a) => pts.forEach((p, j) => { if (inT.includes(j)) return; const d = Math.hypot(pts[a].x - p.x, pts[a].y - p.y); if (!best || d < best[0]) best = [d, a, j]; })); lines.push([pts[best[1]], pts[best[2]]]); inT.push(best[2]); }
      cons.push({ u, x: ux, y: uy, lines, pts });
    });
    const links = []; stars.forEach((s) => { const txt = (s.t.d + ' ' + (s.t.ex || '')).toLowerCase(); for (const m of txt.matchAll(/\[\[([^\]|]+)/g)) { const o = byKey[m[1].trim()]; if (o && o !== s && o.u !== s.u) links.push([s, o]); } });
    LAYOUT = { stars, cons, links, W: 1500, H: 1080 };
    return LAYOUT;
  };

  V.sky = () => {
    const L = layout(), lit = new Set(L.stars.filter((s) => isLit(s.t)).map((s) => s.t.key)), n = lit.size;
    const svg = el('svg', { class: 'skychart', role: 'img', 'aria-label': 'Night sky of all ' + L.stars.length + ' terms, ' + n + ' charted' }), view = { x: 0, y: 0, w: L.W, h: L.H };
    const setView = () => svg.setAttribute('viewBox', [view.x, view.y, view.w, view.h].map((v) => v.toFixed(1)).join(' '));
    const r = rng(77), bg = el('g');
    for (let i = 0; i < 420; i++) bg.append(el('circle', { cx: (r() * L.W).toFixed(0), cy: (r() * L.H).toFixed(0), r: (0.5 + r() * 1.1).toFixed(2), class: 'star', opacity: (0.15 + r() * 0.45).toFixed(2) }));
    svg.append(bg);
    const linkG = el('g', { class: 'xlinks' }); L.links.forEach(([a, b]) => { if (lit.has(a.t.key) && lit.has(b.t.key)) linkG.append(el('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y })); }); svg.append(linkG);
    const panel = h('div', { class: 'sky-panel' }, h('p', { class: 'muted' }, 'Pick a star. Bright stars are terms you have met in the notes. Faint ones are waiting in sections you have not read yet.'));
    const choose = (s) => {
      svg.querySelectorAll('.st.sel').forEach((e) => e.classList.remove('sel')); s.node.classList.add('sel');
      if (lit.has(s.t.key)) panel.replaceChildren(h('p', { class: 'orb-k' }, 'Chapter ' + s.u.n + ', ' + s.u.title), A.termCard(s.t), h('a', { class: 'btn sm', href: '#u-' + s.u.id }, ic('rocket'), 'Open this chapter'));
      else { const idx = firstSection()[s.t.key]; panel.replaceChildren(h('p', { class: 'orb-k' }, 'A faint star'), h('p', null, 'This star is somewhere in chapter ' + s.u.n + ', ' + s.u.title + (idx >= 0 ? ': read the section “' + s.u.notes[idx].h + '” to chart it.' : '.')), h('a', { class: 'btn pri sm', href: '#u-' + s.u.id }, ic('rocket'), 'Go and find it')); }
    };
    L.cons.forEach((c) => {
      const g = el('g', { class: 'cons' }), any = c.pts.some((p) => lit.has(p.t.key));
      c.lines.forEach(([a, b]) => g.append(el('line', { x1: a.x.toFixed(1), y1: a.y.toFixed(1), x2: b.x.toFixed(1), y2: b.y.toFixed(1), class: lit.has(a.t.key) && lit.has(b.t.key) ? 'on' : '' })));
      g.append(el('text', { x: c.x, y: c.y + 112, class: 'cons-name' + (any ? ' on' : '') }, c.u.n + '. ' + (c.u.short || c.u.title)));
      c.pts.forEach((s) => {
        const on = lit.has(s.t.key), node = el('g', { class: 'st' + (on ? ' on' : ''), tabindex: 0, role: 'button', 'aria-label': on ? s.t.k : 'A faint star in chapter ' + s.u.n });
        node.append(el('circle', { cx: s.x.toFixed(1), cy: s.y.toFixed(1), r: 16, class: 'hit' }), el('circle', { cx: s.x.toFixed(1), cy: s.y.toFixed(1), r: on ? s.mag + 1.8 : 2.6, class: 'core' }));
        if (on) node.append(el('text', { x: (s.x + 7).toFixed(1), y: (s.y - 7).toFixed(1), class: 'st-name' }, s.t.k));
        s.node = node; node.addEventListener('click', () => choose(s)); node.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(s); } });
        g.append(node);
      });
      svg.append(g);
    });
    setView();
    // pan and zoom
    let drag = null;
    const zoom = (f, px, py) => { const nw = Math.max(260, Math.min(L.W, view.w * f)), nh = nw * L.H / L.W; px = px == null ? view.x + view.w / 2 : px; py = py == null ? view.y + view.h / 2 : py; view.x = px - (px - view.x) * nw / view.w; view.y = py - (py - view.y) * nh / view.h; view.w = nw; view.h = nh; clampV(); setView(); svg.classList.toggle('near', view.w < 900); };
    const clampV = () => { view.x = Math.max(-200, Math.min(L.W - view.w + 200, view.x)); view.y = Math.max(-200, Math.min(L.H - view.h + 200, view.y)); };
    const toSky = (ev) => { const b = svg.getBoundingClientRect(); return [view.x + (ev.clientX - b.left) / b.width * view.w, view.y + (ev.clientY - b.top) / b.height * view.h]; };
    svg.addEventListener('wheel', (ev) => { ev.preventDefault(); const p = toSky(ev); zoom(ev.deltaY > 0 ? 1.15 : 1 / 1.15, p[0], p[1]); }, { passive: false });
    svg.addEventListener('pointerdown', (ev) => { if (ev.target.closest('.st')) return; drag = { x: ev.clientX, y: ev.clientY, vx: view.x, vy: view.y }; svg.setPointerCapture(ev.pointerId); svg.classList.add('dragging'); });
    svg.addEventListener('pointermove', (ev) => { if (!drag) return; const b = svg.getBoundingClientRect(); view.x = drag.vx - (ev.clientX - drag.x) / b.width * view.w; view.y = drag.vy - (ev.clientY - drag.y) / b.height * view.h; clampV(); setView(); });
    const end = () => { drag = null; svg.classList.remove('dragging'); }; svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', end);
    svg.addEventListener('dblclick', (ev) => { const p = toSky(ev); zoom(0.6, p[0], p[1]); });
    const tools = h('div', { class: 'sky-tools' }, A.btn('', () => zoom(1 / 1.4), 'ghost sm', 'plus'), A.btn('', () => zoom(1.4), 'ghost sm', 'minus'), A.btn('Whole sky', () => { view.x = 0; view.y = 0; view.w = L.W; view.h = L.H; setView(); svg.classList.remove('near'); }, 'ghost sm', 'compass'));
    tools.children[0].setAttribute('aria-label', 'Zoom in'); tools.children[1].setAttribute('aria-label', 'Zoom out');
    // On a narrow screen the whole sky is too small to read: start close to the constellation to explore next.
    requestAnimationFrame(() => { if (svg.clientWidth && svg.clientWidth < 560) { const nx = A.nextUp(), c = L.cons.find((q) => nx && q.u === nx.unit) || L.cons[0]; view.w = 560; view.h = view.w * L.H / L.W; view.x = c.x - view.w / 2; view.y = c.y - view.h / 2; clampV(); setView(); svg.classList.add('near'); } });
    return h('div', { class: 'page wide' }, h('p', { class: 'crumbs' }, h('a', { href: '#library' }, 'Library'), ' / Night sky'), h('h1', null, 'The night sky'),
      h('p', { class: 'lead' }, 'Every term of the course is a star, and every chapter is a constellation. A star lights up when you read the section where it first appears. Lines between constellations show where one idea is defined through another.'),
      h('div', { class: 'goalline' }, h('div', { class: 'bar' }, h('i', { style: { width: pct(n / L.stars.length) } })), h('span', null, n + ' of ' + L.stars.length + ' stars lit')),
      h('div', { class: 'sky-layout' }, h('div', { class: 'sky-box' }, svg, tools), panel));
  };
})();
