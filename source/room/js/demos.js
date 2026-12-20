/* Demo registry, the controls the demos share, and the mission list under each demo. */
(() => {
  'use strict';
  const A = window.App, h = A.h, D = window.Demos = {}, REG = {};
  // meta: { title, blurb, unit, missions: [{ id, text }], mount(host, api) }
  D.reg = (id, meta) => { REG[id] = Object.assign({ id, missions: [] }, meta); };
  D.get = (id) => REG[id];
  D.list = () => Object.values(REG);
  // Keep only the demos a chapter of this course uses, and attach each to that chapter.
  D.keep = (owner) => { Object.keys(REG).forEach((id) => { if (owner[id]) REG[id].unit = owner[id]; else delete REG[id]; }); };
  let n = 0;
  D.slider = (label, min, max, step, val, fmt, oninput) => {
    const id = 'sl' + (++n), out = h('output', { for: id }), inp = h('input', { type: 'range', id, min, max, step, value: val });
    const show = () => { out.textContent = fmt ? fmt(+inp.value) : inp.value; };
    inp.addEventListener('input', () => { show(); if (oninput) oninput(+inp.value); }); show();
    return { el: h('label', { class: 'slider', for: id }, h('span', null, label, out), inp), get: () => +inp.value, set: (v) => { inp.value = v; show(); } };
  };
  D.select = (label, opts, val, onchange) => {
    const id = 'se' + (++n), sel = h('select', { id }, opts.map((o) => h('option', { value: o[0], selected: o[0] === val }, o[1])));
    sel.value = val; sel.addEventListener('change', () => onchange && onchange(sel.value));
    return { el: h('label', { class: 'pick', for: id }, h('span', null, label), sel), get: () => sel.value, set: (v) => { sel.value = v; } };
  };
  D.toggle = (label, val, onchange) => {
    const id = 'tg' + (++n), inp = h('input', { type: 'checkbox', id, checked: !!val });
    inp.addEventListener('change', () => onchange && onchange(inp.checked));
    return { el: h('label', { class: 'check', for: id }, inp, h('span', null, label)), get: () => inp.checked, set: (v) => { inp.checked = !!v; } };
  };
  D.row = (...els) => h('div', { class: 'ctl' }, els.map((e) => (e && e.el) || e));
  D.readout = () => { const el = h('div', { class: 'readout', 'aria-live': 'off' }); return { el, set: (pairs) => el.replaceChildren(...pairs.map((p) => h('span', { class: p[2] || '' }, h('em', null, p[0]), h('b', null, p[1])))) }; };
  D.rng = (seed) => { let s = seed >>> 0 || 1; const u = () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; const nrm = () => Math.sqrt(-2 * Math.log(u() + 1e-12)) * Math.cos(2 * Math.PI * u()); return { u, n: nrm, int: (k) => Math.floor(u() * k) }; };
  D.canvas = (w, hh) => { const c = h('canvas', { class: 'demo-canvas' }), r = Math.min(2, window.devicePixelRatio || 1); c.width = w * r; c.height = hh * r; c.style.aspectRatio = w + ' / ' + hh; const g = c.getContext('2d'); g.scale(r, r); return { el: c, g, W: w, H: hh, pt: (ev) => { const b = c.getBoundingClientRect(); return [(ev.clientX - b.left) / b.width * w, (ev.clientY - b.top) / b.height * hh]; } }; };
  D.css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  // Drag the points of a chart whose svg stays in place (redraw with chart.clear()). opt: { add(p), lock(i), box:[x0,x1,y0,y1] }
  D.draggable = (c, pts, onChange, opt) => {
    opt = opt || {}; let k = -1;
    const near = (ev) => { const r = c.svg.getBoundingClientRect(), mx = (ev.clientX - r.left) / r.width * c.W, my = (ev.clientY - r.top) / r.height * c.H; let best = -1, bd = 26 * 26; pts.forEach((p, i) => { if (opt.lock && opt.lock(i)) return; const d = (c.X(p[0]) - mx) ** 2 + (c.Y(p[1]) - my) ** 2; if (d < bd) { bd = d; best = i; } }); return best; };
    c.svg.style.touchAction = 'none'; c.svg.classList.add('grab');
    c.svg.addEventListener('pointerdown', (ev) => { k = near(ev); if (k < 0) { if (opt.add) { opt.add(c.pt(ev)); onChange(-1); } return; } try { c.svg.setPointerCapture(ev.pointerId); } catch (e) { /* older browsers */ } ev.preventDefault(); });
    c.svg.addEventListener('pointermove', (ev) => { if (k < 0) return; const p = c.pt(ev), b = opt.box || [c.o.x[0], c.o.x[1], c.o.y[0], c.o.y[1]]; pts[k][0] = A.clamp(p[0], b[0], b[1]); pts[k][1] = A.clamp(p[1], b[2], b[3]); onChange(k); });
    const up = () => { if (k >= 0 && opt.drop) opt.drop(k); k = -1; }; c.svg.addEventListener('pointerup', up); c.svg.addEventListener('pointercancel', up);
  };
  // Run a step function on animation frames until it returns false or the reader leaves the page.
  D.loop = (step) => { let on = false, raf = 0; const tick = () => { if (!on) return; if (step() === false) { on = false; return; } raf = requestAnimationFrame(tick); }; const api = { start() { if (!on) { on = true; raf = requestAnimationFrame(tick); } }, stop() { on = false; cancelAnimationFrame(raf); }, running: () => on }; A.onLeave(() => api.stop()); return api; };

  // The framed demo with its missions. Missions are checked by the demo itself through api.done(id).
  D.mount = (id, opt) => {
    const d = REG[id]; opt = opt || {};
    if (!d) return h('p', { class: 'muted' }, 'This demo is not available.');
    const body = h('div', { class: 'demo-body' }), list = h('ul', { class: 'missions' }), u = d.unit && A.unit(d.unit);
    const rows = {};
    const paint = () => d.missions.forEach((m) => { const done = A.isDone('m.' + id + '.' + m.id); rows[m.id].className = 'mission' + (done ? ' done' : ''); rows[m.id].firstChild.replaceChildren(A.ic(done ? 'check' : 'target')); });
    d.missions.forEach((m) => { rows[m.id] = h('li', { class: 'mission' }, h('span', { class: 'mk' }), h('span', null, A.inline(m.text)), h('span', { class: 'xp' }, '+15 points')); list.append(rows[m.id]); });
    let live = false; ['pointerdown', 'input', 'change', 'keydown'].forEach((ev) => body.addEventListener(ev, () => { live = true; }, true)); // a mission counts only after the reader has touched the demo
    const api = { done(mid) { if (!rows[mid] || !live) return; if (A.mark('m.' + id + '.' + mid, 15, 'mission', rows[mid])) { paint(); A.toast('Mission complete: ' + A.plain(d.missions.find((m) => m.id === mid).text), 'good', 'target'); } }, isDone: (mid) => A.isDone('m.' + id + '.' + mid) };
    const box = h('section', { class: 'demo', id: 'demo-' + id }, h('div', { class: 'demo-head' }, h('h3', null, d.title), A.p(d.blurb), opt.link && u ? h('p', { class: 'small' }, 'From ', h('a', { href: '#u-' + u.id + '-play' }, 'chapter ' + u.n + ', ' + u.title)) : null), body, d.missions.length ? h('div', { class: 'missions-box' }, h('strong', null, 'Missions'), list) : null);
    paint();
    try { d.mount(body, api); } catch (e) { if (window.console) console.error(e); body.append(h('p', { class: 'err' }, 'This demo could not start: ' + e.message)); }
    return box;
  };
})();
