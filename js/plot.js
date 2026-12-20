/* Drawing: a small SVG chart, the renderer for figures made by Python cells, contour lines, the figure registry, and linear algebra for the demos. */
(() => {
  'use strict';
  const A = window.App, h = A.h, NS = 'http://www.w3.org/2000/svg', P = window.Plot = {}, FIGS = {};
  const el = P.el = (tag, at, text) => { const e = document.createElementNS(NS, tag); for (const k in at) if (at[k] != null) e.setAttribute(k, at[k]); if (text != null) e.textContent = text; return e; };
  P.svg = (w, hh, label) => el('svg', { viewBox: '0 0 ' + w + ' ' + hh, role: 'img', 'aria-label': label || 'Diagram', class: 'plot' });
  const TOKENS = { ink: 'var(--ink)', mute: 'var(--ink3)', surface: 'var(--surface)', accent: 'var(--accent)', good: 'var(--good)', bad: 'var(--bad)', gold: 'var(--gold)', line: 'var(--line)' };
  const col = P.col = (c) => (c == null ? 'var(--c0)' : /^C\d$/.test(c) ? 'var(--c' + c[1] + ')' : TOKENS[c] || c);
  const fmt = P.fmt = (v) => { if (v === 0) return '0'; const a = Math.abs(v); if (a >= 1e5 || a < 1e-3) return v.toExponential(1).replace('e+', 'e'); return String(+v.toPrecision(a < 1 ? 2 : 3)); };
  function nice(lo, hi, n) {
    if (lo > hi) { const t = lo; lo = hi; hi = t; }
    const span = hi - lo || 1; let step = Math.pow(10, Math.floor(Math.log10(span / n))); const err = span / n / step, out = [];
    if (err >= 7.5) step *= 10; else if (err >= 3.5) step *= 5; else if (err >= 1.5) step *= 2;
    for (let v = Math.ceil(lo / step - 1e-9) * step; v <= hi + step * 1e-9; v += step) out.push(+v.toPrecision(12));
    return out;
  }
  function logTicks(lo, hi) { const out = []; for (let e = Math.ceil(Math.log10(lo) - 1e-9); e <= Math.floor(Math.log10(hi) + 1e-9); e++) out.push(Math.pow(10, e)); return out.length > 7 ? out.filter((_, i) => i % Math.ceil(out.length / 6) === 0) : out; }

  // A chart with axes. o: { w, h, x:[lo,hi], y:[lo,hi], xl, yl, xt, yt, xf, yf, logx, logy, ml, noGrid, off, label }
  P.chart = (o) => {
    const W = o.w || 560, H = o.h || 320, m = { l: o.off ? 4 : o.ml || 52, r: o.mr || 14, t: 12, b: o.off ? 4 : o.xl ? 44 : 26 };
    const s = P.svg(W, H, o.label || 'Chart'), back = el('g'), g = el('g'), api = { svg: s, g, W, H, m, o };
    const tx = o.logx ? Math.log10 : (v) => v, ty = o.logy ? Math.log10 : (v) => v;
    const x0 = tx(o.x[0]), x1 = tx(o.x[1]), y0 = ty(o.y[0]), y1 = ty(o.y[1]);
    const X = api.X = (v) => m.l + (tx(v) - x0) / (x1 - x0 || 1) * (W - m.l - m.r);
    const Y = api.Y = (v) => H - m.b - (ty(v) - y0) / (y1 - y0 || 1) * (H - m.t - m.b);
    api.inv = (px, py) => { const fx = (px - m.l) / (W - m.l - m.r), fy = (H - m.b - py) / (H - m.t - m.b), vx = x0 + fx * (x1 - x0), vy = y0 + fy * (y1 - y0); return [o.logx ? Math.pow(10, vx) : vx, o.logy ? Math.pow(10, vy) : vy]; };
    api.pt = (ev) => { const r = s.getBoundingClientRect(); return api.inv((ev.clientX - r.left) / r.width * W, (ev.clientY - r.top) / r.height * H); };
    if (!o.off) {
      const yt = o.yt || (o.logy ? logTicks(Math.min(o.y[0], o.y[1]), Math.max(o.y[0], o.y[1])) : nice(o.y[0], o.y[1], 5)), xt = o.xt || (o.logx ? logTicks(o.x[0], o.x[1]) : nice(o.x[0], o.x[1], W < 420 ? 4 : 6));
      yt.forEach((v, i) => { if (!o.noGrid) back.append(el('line', { x1: m.l, x2: W - m.r, y1: Y(v), y2: Y(v), class: 'grid' })); back.append(el('text', { x: m.l - 7, y: Y(v) + 4, class: 'tk end' }, o.ytl ? o.ytl[i] : o.yf ? o.yf(v) : fmt(v))); });
      xt.forEach((v, i) => { back.append(el('line', { x1: X(v), x2: X(v), y1: H - m.b, y2: H - m.b + 4, class: 'ax' }), el('text', { x: X(v), y: H - m.b + 17, class: 'tk mid' }, o.xtl ? o.xtl[i] : o.xf ? o.xf(v) : fmt(v))); });
      back.append(el('path', { class: 'ax', d: 'M' + m.l + ' ' + m.t + 'V' + (H - m.b) + 'H' + (W - m.r) }));
      if (o.xl) back.append(el('text', { x: (m.l + W - m.r) / 2, y: H - 6, class: 'lab mid' }, o.xl));
      if (o.yl) back.append(el('text', { x: 13, y: (m.t + H - m.b) / 2, class: 'lab mid', transform: 'rotate(-90 13 ' + (m.t + H - m.b) / 2 + ')' }, o.yl));
    }
    const clip = 'clip' + Math.random().toString(36).slice(2, 8);
    s.append(el('defs', null)); s.firstChild.append(el('clipPath', { id: clip })); s.firstChild.firstChild.append(el('rect', { x: m.l, y: m.t - 4, width: W - m.l - m.r, height: H - m.t - m.b + 8 }));
    g.setAttribute('clip-path', 'url(#' + clip + ')'); s.append(back, g);
    const ok = (p) => isFinite(p[0]) && isFinite(p[1]) && (!o.logx || p[0] > 0) && (!o.logy || p[1] > 0);
    const path = (pts) => { let d = '', pen = false; pts.forEach((p) => { if (!p || !ok(p)) { pen = false; return; } d += (pen ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1); pen = true; }); return d; };
    api.line = (pts, c, w, dash, op) => { const e = el('path', { d: path(pts), fill: 'none', stroke: col(c), 'stroke-width': w || 2, 'stroke-dasharray': dash || null, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', opacity: op }); g.append(e); return api; };
    api.fn = (f, c, w, dash, n) => { const pts = []; n = n || 160; for (let i = 0; i <= n; i++) { const fx = x0 + (x1 - x0) * i / n, x = o.logx ? Math.pow(10, fx) : fx; pts.push([x, f(x)]); } return api.line(pts, c, w, dash); };
    api.dots = (pts, c, r, hollow, op) => { pts.forEach((p) => { if (ok(p)) g.append(el('circle', { cx: X(p[0]).toFixed(1), cy: Y(p[1]).toFixed(1), r: r || 4, fill: hollow ? 'var(--surface)' : col(p[2] || c), stroke: hollow ? col(p[2] || c) : 'var(--surface)', 'stroke-width': hollow ? 2 : 1, opacity: op })); }); return api; };
    api.band = (lo, hi, c, op) => { const a = lo.filter(ok), b = hi.filter(ok).reverse(); if (a.length) g.append(el('path', { d: path(a) + path(b).replace(/M/g, 'L') + 'Z', fill: col(c), opacity: op == null ? 0.2 : op, stroke: 'none' })); return api; };
    api.area = (pts, c, op) => api.band(pts.map((p) => [p[0], Math.max(o.logy ? o.y[0] : Math.min(o.y[0], o.y[1]), 0)]), pts, c, op);
    api.bars = (pts, bw, c, gap, op) => { pts.forEach((p) => { const top = Y(p[1]), base = Y(o.logy ? o.y[0] : clampY(0)), xa = X(p[0] - bw / 2), xb = X(p[0] + bw / 2), gp = gap == null ? 1 : gap; g.append(el('rect', { x: (xa + gp).toFixed(1), y: Math.min(top, base).toFixed(1), width: Math.max(1, xb - xa - 2 * gp).toFixed(1), height: Math.max(0.5, Math.abs(base - top)).toFixed(1), fill: col(p[2] || c), opacity: op, rx: gp ? 2 : 0 })); }); return api; };
    const clampY = (v) => Math.max(Math.min(o.y[0], o.y[1]), Math.min(Math.max(o.y[0], o.y[1]), v));
    api.vline = (x, c, dash, label) => { g.append(el('line', { x1: X(x), x2: X(x), y1: m.t, y2: H - m.b, stroke: col(c || 'mute'), 'stroke-width': 1.5, 'stroke-dasharray': dash == null ? '5 4' : dash || null })); if (label) s.append(el('text', { x: X(x) + 5, y: m.t + 11, class: 'tk halo' }, label)); return api; };
    api.hline = (y, c, dash, label) => { g.append(el('line', { x1: m.l, x2: W - m.r, y1: Y(y), y2: Y(y), stroke: col(c || 'mute'), 'stroke-width': 1.5, 'stroke-dasharray': dash == null ? '5 4' : dash || null })); if (label) s.append(el('text', { x: W - m.r - 4, y: Y(y) - 5, class: 'tk end halo' }, label)); return api; };
    api.label = (x, y, str, c, anchor) => { s.append(el('text', { x: X(x), y: Y(y), class: 'tk halo ' + (anchor || ''), style: 'fill:' + col(c || 'ink') + ';font-weight:650' }, str)); return api; };
    api.seg = (a, b, c, w, dash) => { g.append(el('line', { x1: X(a[0]), y1: Y(a[1]), x2: X(b[0]), y2: Y(b[1]), stroke: col(c || 'ink'), 'stroke-width': w || 1.5, 'stroke-dasharray': dash || null, 'stroke-linecap': 'round' })); return api; };
    api.arrow = (a, b, c, w) => { const x1 = X(a[0]), y1 = Y(a[1]), x2 = X(b[0]), y2 = Y(b[1]), an = Math.atan2(y2 - y1, x2 - x1), L = 7; g.append(el('path', { d: 'M' + x1.toFixed(1) + ' ' + y1.toFixed(1) + 'L' + x2.toFixed(1) + ' ' + y2.toFixed(1) + 'M' + (x2 - L * Math.cos(an - 0.45)).toFixed(1) + ' ' + (y2 - L * Math.sin(an - 0.45)).toFixed(1) + 'L' + x2.toFixed(1) + ' ' + y2.toFixed(1) + 'L' + (x2 - L * Math.cos(an + 0.45)).toFixed(1) + ' ' + (y2 - L * Math.sin(an + 0.45)).toFixed(1), fill: 'none', stroke: col(c || 'ink'), 'stroke-width': w || 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })); return api; };
    api.image = (url, ext, smooth) => { const xa = X(ext[0]), xb = X(ext[1]), ya = Y(ext[2]), yb = Y(ext[3]); const im = el('image', { x: Math.min(xa, xb), y: Math.min(ya, yb), width: Math.abs(xb - xa), height: Math.abs(yb - ya), preserveAspectRatio: 'none', href: url, style: smooth ? null : 'image-rendering:pixelated' }); g.append(im); return api; };
    api.contours = (z, ext, levels, color, w) => {
      const ny = z.length, nx = z[0].length, gx = (c) => ext[0] + (ext[1] - ext[0]) * c / (nx - 1), gy = (r) => ext[2] + (ext[3] - ext[2]) * r / (ny - 1);
      const lo = Math.min(...levels), hi = Math.max(...levels);
      levels.forEach((lv) => { const segs = P.contour(z, lv); let d = ''; segs.forEach((q) => { d += 'M' + X(gx(q[0])).toFixed(1) + ' ' + Y(gy(q[1])).toFixed(1) + 'L' + X(gx(q[2])).toFixed(1) + ' ' + Y(gy(q[3])).toFixed(1); }); if (d) g.append(el('path', { d, fill: 'none', stroke: typeof color === 'function' ? color((lv - lo) / (hi - lo || 1)) : col(color || 'ink'), 'stroke-width': w || 1.3, 'stroke-linecap': 'round' })); });
      return api;
    };
    api.clear = () => { g.replaceChildren(); s.querySelectorAll('text.halo').forEach((t) => t.remove()); return api; };
    return api;
  };

  // Marching squares: line segments of the level set z = lv, in (column, row) units.
  P.contour = (z, lv) => {
    const out = [], ny = z.length, nx = z[0].length, t = (a, b) => (lv - a) / (b - a);
    for (let r = 0; r < ny - 1; r++) for (let c = 0; c < nx - 1; c++) {
      const a = z[r][c], b = z[r][c + 1], d = z[r + 1][c + 1], e = z[r + 1][c];
      if (a == null || b == null || d == null || e == null) continue;
      const k = (a > lv ? 1 : 0) | (b > lv ? 2 : 0) | (d > lv ? 4 : 0) | (e > lv ? 8 : 0);
      if (k === 0 || k === 15) continue;
      const T = [c + t(a, b), r], R = [c + 1, r + t(b, d)], B = [c + t(e, d), r + 1], L = [c, r + t(a, e)];
      const add = (p, q) => out.push([p[0], p[1], q[0], q[1]]);
      switch (k) { case 1: case 14: add(L, T); break; case 2: case 13: add(T, R); break; case 3: case 12: add(L, R); break; case 4: case 11: add(R, B); break; case 6: case 9: add(T, B); break; case 7: case 8: add(L, B); break; case 5: add(L, T); add(R, B); break; case 10: add(T, R); add(L, B); break; }
    }
    return out;
  };
  // Paint a 2D array to a data URL with a colormap. rows are drawn top to bottom as given.
  P.heat = (z, lo, hi, cmap, levels) => {
    const ny = z.length, nx = z[0].length, c = document.createElement('canvas'); c.width = nx; c.height = ny;
    const g = c.getContext('2d'), im = g.createImageData(nx, ny), f = cmap || A.viridis, span = hi - lo || 1;
    for (let r = 0; r < ny; r++) for (let q = 0; q < nx; q++) {
      let v = z[r][q], i = 4 * (r * nx + q);
      if (v == null) { im.data[i + 3] = 0; continue; }
      let t = (v - lo) / span;
      if (levels) { let b = 0; while (b < levels.length && v > levels[b]) b++; t = levels.length ? b / levels.length : t; }
      const rgb = f(t).match(/\d+/g); im.data[i] = +rgb[0]; im.data[i + 1] = +rgb[1]; im.data[i + 2] = +rgb[2]; im.data[i + 3] = 255;
    }
    g.putImageData(im, 0, 0); return c.toDataURL();
  };
  P.cmap = (name) => {
    const n = String(name || 'viridis').toLowerCase(), rev = n.endsWith('_r'), base = n.replace(/_r$/, '');
    let f = A.viridis;
    if (/^(gray|grey|greys|binary|bone)$/.test(base)) f = (t) => { const v = Math.round(255 * (base === 'gray' || base === 'grey' || base === 'bone' ? t : 1 - t)); return 'rgb(' + v + ',' + v + ',' + v + ')'; };
    else if (/^(coolwarm|bwr|seismic)$/.test(base)) f = A.diverge;
    else if (/^(rdbu|rdylbu|spectral)$/.test(base)) f = (t) => A.diverge(1 - t);
    return rev ? (t) => f(1 - t) : f;
  };

  /* ---------- figures produced by Python cells ---------- */
  const DASH = { '--': '7 5', ':': '2 4', '-.': '8 4 2 4' };
  function extent(ax) {
    let xa = Infinity, xb = -Infinity, ya = Infinity, yb = -Infinity;
    const X = (v) => { if (v != null && isFinite(v)) { if (ax.xscale === 'log' && v <= 0) return; xa = Math.min(xa, v); xb = Math.max(xb, v); } }, Y = (v) => { if (v != null && isFinite(v)) { if (ax.yscale === 'log' && v <= 0) return; ya = Math.min(ya, v); yb = Math.max(yb, v); } };
    ax.items.forEach((it) => {
      if (it.t === 'line' || it.t === 'scatter') { it.x.forEach(X); it.y.forEach(Y); }
      else if (it.t === 'bar') { it.x.forEach((v) => { X(v - it.w / 2); X(v + it.w / 2); }); it.h.forEach(Y); if (ax.yscale !== 'log') Y(0); }
      else if (it.t === 'fill') { it.x.forEach(X); it.y1.forEach(Y); it.y2.forEach(Y); }
      else if (it.t === 'err') { it.x.forEach(X); it.y.forEach((v, i) => { Y(v - it.e[i]); Y(v + it.e[i]); }); }
      else if (it.t === 'image' || it.t === 'contour') { const e = it.ext; X(e[0]); X(e[1]); Y(e[2]); Y(e[3]); }
      else if (it.t === 'hline') Y(it.y); else if (it.t === 'vline') X(it.x); else if (it.t === 'text') { X(it.x); Y(it.y); }
    });
    if (!isFinite(xa)) { xa = 0; xb = 1; } if (!isFinite(ya)) { ya = 0; yb = 1; }
    const img = ax.items.some((it) => it.t === 'image' || (it.t === 'contour'));
    const padr = (a, b, log) => { if (a === b) { return log ? [a / 2, b * 2] : [a - 1, b + 1]; } if (img) return [a, b]; if (log) { const f = Math.pow(b / a, 0.04); return [a / f, b * f]; } const p = (b - a) * 0.04; return [a - p, b + p]; };
    let xr = padr(xa, xb, ax.xscale === 'log'), yr = padr(ya, yb, ax.yscale === 'log');
    if (ax.xlim) xr = [ax.xlim[0] == null ? xr[0] : ax.xlim[0], ax.xlim[1] == null ? xr[1] : ax.xlim[1]];
    if (ax.ylim) yr = [ax.ylim[0] == null ? yr[0] : ax.ylim[0], ax.ylim[1] == null ? yr[1] : ax.ylim[1]];
    return [xr, yr];
  }
  function drawAxes(ax, W, aspect) {
    ax.items.forEach((it) => {
      if (it.t === 'image') { const ny = it.z.length, nx = it.z[0].length; it.ext = it.extent ? it.extent.slice() : [-0.5, nx - 0.5, -0.5, ny - 0.5]; }
      if (it.t === 'contour') it.ext = it.extent;
    });
    let [xr, yr] = extent(ax);
    const first = ax.items.find((it) => it.t === 'image');
    if (first && !first.extent && first.origin !== 'lower' && !ax.ylim) yr = [Math.max(yr[0], yr[1]), Math.min(yr[0], yr[1])];
    if (ax.yflip) yr = [yr[1], yr[0]];
    let H = Math.round(W * aspect);
    const ml = 54, mb = ax.xlabel ? 44 : 26;
    if (ax.equal) { const pw = W - ml - 14, ratio = Math.abs(yr[1] - yr[0]) / Math.abs(xr[1] - xr[0] || 1); H = Math.round(Math.min(W * 1.25, pw * ratio + 12 + mb)); }
    const o = { w: W, h: H, x: xr, y: yr, xl: ax.xlabel, yl: ax.ylabel, logx: ax.xscale === 'log', logy: ax.yscale === 'log', off: ax.off, noGrid: !!first, label: ax.title || 'Figure from the Python cell' };
    if (ax.xticks) { o.xt = ax.xticks.pos; if (ax.xticks.labels) o.xtl = ax.xticks.labels; }
    if (ax.yticks) { o.yt = ax.yticks.pos; if (ax.yticks.labels) o.ytl = ax.yticks.labels; }
    const c = P.chart(o), legend = [], hover = [];
    const zip = (x, y) => x.map((v, i) => (v == null || y[i] == null ? null : [v, y[i]]));
    const note = (pts, label, color) => { if (hover.length < 6000) pts.forEach((p) => { if (p) hover.push([p[0], p[1], label, color]); }); };
    ax.items.forEach((it) => {
      const cc = col(it.color);
      if (it.t === 'line') {
        let pts = zip(it.x, it.y);
        if (it.step) { const s2 = []; pts.forEach((p, i) => { if (i && p && pts[i - 1]) s2.push([p[0], pts[i - 1][1]]); s2.push(p); }); pts = s2; }
        if (it.ls !== '') c.line(pts, cc, it.lw || 2, DASH[it.ls], it.alpha);
        if (it.marker) c.dots(pts.filter(Boolean), cc, it.ms ? it.ms / 1.6 : (it.marker === '.' ? 2.5 : 4), false, it.alpha);
        if (it.label) legend.push([cc, it.label, it.ls === '' ? 'dot' : 'line', DASH[it.ls]]);
        note(pts, it.label, cc);
      } else if (it.t === 'scatter') {
        const r = it.s ? clampN(Math.sqrt(it.s) / 1.6, 1.5, 9) : 3.6;
        if (it.c) {
          const vals = it.c.filter((v) => v != null), uniq = Array.from(new Set(vals)).sort((a, b) => a - b), classes = uniq.length <= 8 && uniq.every((v) => Number.isInteger(v));
          const lo = it.vmin != null ? it.vmin : Math.min(...vals), hi = it.vmax != null ? it.vmax : Math.max(...vals), cm = P.cmap(it.cmap);
          const pts = it.x.map((v, i) => [v, it.y[i], classes ? 'var(--c' + uniq.indexOf(it.c[i]) + ')' : cm((it.c[i] - lo) / (hi - lo || 1))]);
          c.dots(pts, null, r, false, it.alpha == null ? 0.85 : it.alpha);
          if (classes && uniq.length > 1) uniq.forEach((u, i) => legend.push(['var(--c' + i + ')', (it.label ? it.label + ' ' : 'class ') + u, 'dot']));
          pts.forEach((p, i) => { if (hover.length < 6000) hover.push([p[0], p[1], classes ? 'class ' + it.c[i] : 'value ' + fmt(it.c[i]), p[2]]); });
        } else { const pts = zip(it.x, it.y).filter(Boolean); c.dots(pts, cc, r, false, it.alpha == null ? 0.85 : it.alpha); if (it.label) legend.push([cc, it.label, 'dot']); note(pts, it.label, cc); }
      } else if (it.t === 'bar') {
        const pts = it.x.map((v, i) => [v, it.h[i]]); c.bars(pts, it.w, cc, it.flush ? 0 : 1, it.alpha);
        if (it.e) it.x.forEach((v, i) => c.seg([v, it.h[i] - it.e[i]], [v, it.h[i] + it.e[i]], 'ink', 1.5));
        if (it.label) legend.push([cc, it.label, 'box']); note(pts, it.label, cc);
      } else if (it.t === 'fill') { c.band(zip(it.x, it.y1).filter(Boolean), zip(it.x, it.y2).filter(Boolean), cc, it.alpha); if (it.label) legend.push([cc, it.label, 'box']); }
      else if (it.t === 'err') { const pts = zip(it.x, it.y).filter(Boolean); it.x.forEach((v, i) => c.seg([v, it.y[i] - it.e[i]], [v, it.y[i] + it.e[i]], cc, 1.5)); if (it.ls) c.line(pts, cc, 1.5, DASH[it.ls]); c.dots(pts, cc, 3.6); if (it.label) legend.push([cc, it.label, 'dot']); note(pts, it.label, cc); }
      else if (it.t === 'hline') { c.hline(it.y, cc, DASH[it.ls] || ''); if (it.label) legend.push([cc, it.label, 'line', DASH[it.ls]]); }
      else if (it.t === 'vline') { c.vline(it.x, cc, DASH[it.ls] || ''); if (it.label) legend.push([cc, it.label, 'line', DASH[it.ls]]); }
      else if (it.t === 'text') c.label(it.x, it.y, it.s, it.color, it.ha === 'center' ? 'mid' : it.ha === 'right' ? 'end' : '');
      else if (it.t === 'image' || it.t === 'contour') {
        const flat = it.z.flat().filter((v) => v != null), lo = it.vmin != null ? it.vmin : Math.min(...flat), hi = it.vmax != null ? it.vmax : Math.max(...flat), cm = P.cmap(it.cmap);
        if (it.t === 'image') c.image(P.heat(it.origin === 'lower' ? it.z.slice().reverse() : it.z, lo, hi, cm), it.ext, false);
        else { if (it.filled) { const rows = it.z.slice().reverse(); const im = el('image', { x: c.X(it.ext[0]), y: c.Y(it.ext[3]), width: c.X(it.ext[1]) - c.X(it.ext[0]), height: c.Y(it.ext[2]) - c.Y(it.ext[3]), preserveAspectRatio: 'none', href: P.heat(rows, lo, hi, cm, it.levels), opacity: it.alpha }); c.g.append(im); } else c.contours(it.z, it.ext, it.levels, it.color ? it.color : (t) => cm(t), it.lw || 1.4); }
        if (it.colorbar) c.bar = { lo, hi, cm, label: it.colorbar === true ? '' : it.colorbar };
      }
    });
    const tip = h('div', { class: 'plot-tip', hidden: true }), ring = el('circle', { r: 6, fill: 'none', stroke: 'var(--ink)', 'stroke-width': 2, visibility: 'hidden' });
    c.svg.append(ring);
    const wrap = h('div', { class: 'pyax' }, ax.title ? h('div', { class: 'pyax-title' }, ax.title) : null, h('div', { class: 'plot-wrap' }, c.svg, tip));
    if (c.bar) wrap.append(h('div', { class: 'cbar' }, h('span', null, fmt(c.bar.lo)), h('i', { style: { background: 'linear-gradient(90deg,' + [0, 0.25, 0.5, 0.75, 1].map(c.bar.cm).join(',') + ')' } }), h('span', null, fmt(c.bar.hi)), c.bar.label ? h('em', null, c.bar.label) : null));
    if (hover.length) {
      const px = hover.map((p) => [c.X(p[0]), c.Y(p[1])]);
      c.svg.addEventListener('pointermove', (ev) => {
        const r = c.svg.getBoundingClientRect(), mx = (ev.clientX - r.left) / r.width * c.W, my = (ev.clientY - r.top) / r.height * c.H; let best = -1, bd = 900;
        for (let i = 0; i < px.length; i++) { const d = (px[i][0] - mx) ** 2 + (px[i][1] - my) ** 2; if (d < bd) { bd = d; best = i; } }
        if (best < 0) { tip.hidden = true; ring.setAttribute('visibility', 'hidden'); return; }
        const p = hover[best]; ring.setAttribute('cx', px[best][0]); ring.setAttribute('cy', px[best][1]); ring.setAttribute('visibility', 'visible');
        tip.replaceChildren(p[2] ? h('b', null, p[2]) : null, h('span', null, (ax.xlabel ? ax.xlabel.split(' (')[0] : 'x') + ' ' + fmt(p[0]) + ', ' + (ax.ylabel ? ax.ylabel.split(' (')[0] : 'y') + ' ' + fmt(p[1])));
        tip.hidden = false; tip.style.left = clampN(px[best][0] / c.W * 100, 12, 88) + '%'; tip.style.top = (px[best][1] / c.H * 100) + '%';
      });
      c.svg.addEventListener('pointerleave', () => { tip.hidden = true; ring.setAttribute('visibility', 'hidden'); });
    }
    if ((ax.legend || legend.length > 1) && legend.length) wrap.append(P.legend(legend));
    return wrap;
  }
  const clampN = (v, a, b) => Math.max(a, Math.min(b, v));
  P.legend = (items) => h('div', { class: 'legend' }, items.map((it) => h('span', null, h('i', { class: 'sw ' + (it[2] || 'box'), style: { background: it[2] === 'line' && it[3] ? 'repeating-linear-gradient(90deg,' + it[0] + ' 0 5px,transparent 5px 8px)' : it[0] } }), it[1])));
  P.pyfig = (spec) => {
    const n = spec.axes.length, cols = Math.max(1, spec.cols || 1), W = cols > 1 ? 400 : 560, aspect = spec.size ? clampN(spec.size[1] / spec.size[0] * (cols > 1 ? cols * 0.9 : 1), 0.4, 1.2) : (cols > 1 ? 0.8 : 0.62);
    const grid = h('div', { class: 'pygrid', style: { gridTemplateColumns: 'repeat(' + cols + ', minmax(0, 1fr))', maxWidth: (cols > 1 ? Math.min(980, cols * 440) : 600) + 'px' } });
    spec.axes.forEach((ax) => { try { grid.append(drawAxes(ax, W, aspect)); } catch (e) { grid.append(h('p', { class: 'muted' }, 'This panel could not be drawn: ' + e.message)); } });
    return h('figure', { class: 'pyfig' }, spec.suptitle ? h('div', { class: 'pyfig-title' }, spec.suptitle) : null, grid, n ? null : h('p', { class: 'muted' }, 'Empty figure'));
  };

  /* ---------- figures drawn for the notes ---------- */
  window.Fig = (id, make) => { FIGS[id] = make; };
  P.figure = (id) => { if (!FIGS[id]) return null; try { return FIGS[id](); } catch (e) { if (window.console) console.error(id, e); return null; } };
  P.hasFigure = (id) => !!FIGS[id];
  // diagram pieces: boxes, round nodes, arrows, labels
  P.box = (s, x, y, w, hh, label, cls, sub) => { const g = el('g', { class: 'node ' + (cls || '') }); g.append(el('rect', { x, y, width: w, height: hh, rx: 8 })); if (label != null) g.append(el('text', { x: x + w / 2, y: y + hh / 2 + (sub ? -3 : 5), class: 'nl mid' }, label)); if (sub) g.append(el('text', { x: x + w / 2, y: y + hh / 2 + 14, class: 'tk mid' }, sub)); s.append(g); return g; };
  P.dot = (s, cx, cy, r, label, cls) => { const g = el('g', { class: 'node ' + (cls || '') }); g.append(el('circle', { cx, cy, r })); if (label != null) g.append(el('text', { x: cx, y: cy + 5, class: 'nl mid' }, label)); s.append(g); return g; };
  P.arrow = (s, x1, y1, x2, y2, cls, label, dx, dy) => { const an = Math.atan2(y2 - y1, x2 - x1), L = 8; s.append(el('path', { class: 'arr ' + (cls || ''), d: 'M' + x1 + ' ' + y1 + 'L' + x2 + ' ' + y2 + 'M' + (x2 - L * Math.cos(an - 0.45)).toFixed(1) + ' ' + (y2 - L * Math.sin(an - 0.45)).toFixed(1) + 'L' + x2 + ' ' + y2 + 'L' + (x2 - L * Math.cos(an + 0.45)).toFixed(1) + ' ' + (y2 - L * Math.sin(an + 0.45)).toFixed(1) })); if (label) s.append(el('text', { x: (x1 + x2) / 2 + (dx || 0), y: (y1 + y2) / 2 + (dy == null ? -7 : dy), class: 'tk mid halo' }, label)); };
  P.text = (s, x, y, str, cls, fill) => { const t = el('text', { x, y, class: cls || 'tk mid', style: fill ? 'fill:' + col(fill) : null }, str); s.append(t); return t; };
  P.path = (s, d, cls, at) => { const p = el('path', Object.assign({ d, class: cls || 'ln' }, at || {})); s.append(p); return p; };

  /* ---------- linear algebra for the demos ---------- */
  const LA = window.LA = {};
  LA.solve = (M, b) => { // Gaussian elimination with partial pivoting. M is n x n (array of rows), b a vector or matrix of right-hand sides.
    const n = M.length, Aug = M.map((r, i) => r.concat(Array.isArray(b[i]) ? b[i] : [b[i]])), w = Aug[0].length;
    for (let c = 0; c < n; c++) {
      let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(Aug[r][c]) > Math.abs(Aug[p][c])) p = r;
      if (Math.abs(Aug[p][c]) < 1e-12) Aug[p][c] = 1e-12;
      const t = Aug[c]; Aug[c] = Aug[p]; Aug[p] = t;
      for (let r = c + 1; r < n; r++) { const f = Aug[r][c] / Aug[c][c]; if (f) for (let k = c; k < w; k++) Aug[r][k] -= f * Aug[c][k]; }
    }
    for (let c = n - 1; c >= 0; c--) { for (let k = n; k < w; k++) { let s = Aug[c][k]; for (let j = c + 1; j < n; j++) s -= Aug[c][j] * Aug[j][k]; Aug[c][k] = s / Aug[c][c]; } }
    return Array.isArray(b[0]) ? Aug.map((r) => r.slice(n)) : Aug.map((r) => r[n]);
  };
  // Least squares with an optional ridge term: minimizes |X w - y|^2 + lam |w|^2. y may have several columns.
  LA.lstsq = (X, y, lam) => {
    const n = X.length, p = X[0].length, G = Array.from({ length: p }, () => new Array(p).fill(0)), multi = Array.isArray(y[0]), q = multi ? y[0].length : 1, R = Array.from({ length: p }, () => new Array(q).fill(0));
    for (let i = 0; i < n; i++) { const r = X[i]; for (let a = 0; a < p; a++) { const ra = r[a]; if (!ra) continue; for (let b2 = a; b2 < p; b2++) G[a][b2] += ra * r[b2]; for (let k = 0; k < q; k++) R[a][k] += ra * (multi ? y[i][k] : y[i]); } }
    for (let a = 0; a < p; a++) { for (let b2 = 0; b2 < a; b2++) G[a][b2] = G[b2][a]; G[a][a] += lam || 1e-10; }
    const W = LA.solve(G, R); return multi ? W : W.map((r) => r[0]);
  };
  LA.dot = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
  LA.mv = (M, v) => M.map((r) => LA.dot(r, v));
  LA.eig2 = (a, b, d) => { const tr = a + d, det = a * d - b * b, disc = Math.sqrt(Math.max(0, tr * tr / 4 - det)), l1 = tr / 2 + disc, l2 = tr / 2 - disc; let v = Math.abs(b) > 1e-12 ? [l1 - d, b] : (a >= d ? [1, 0] : [0, 1]); const n = Math.hypot(v[0], v[1]); return { l1, l2, v1: [v[0] / n, v[1] / n], v2: [-v[1] / n, v[0] / n] }; };
  // Symmetric eigenproblem by cyclic Jacobi rotations. Returns { values, vectors } with values in decreasing order;
  // vectors[i][k] is component i of eigenvector k. Fine for matrices up to about 100 x 100.
  LA.eigSym = (M) => {
    const n = M.length, a = M.map((r) => Float64Array.from(r)), v = Array.from({ length: n }, (_, i) => { const r = new Float64Array(n); r[i] = 1; return r; });
    let total = 0; for (let p = 0; p < n; p++) for (let q = 0; q < n; q++) total += a[p][q] * a[p][q];
    for (let sweep = 0; sweep < 80; sweep++) {
      let off = 0; for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) off += a[p][q] * a[p][q];
      if (off <= 1e-26 * total || off === 0) break;
      for (let p = 0; p < n - 1; p++) for (let q = p + 1; q < n; q++) {
        const apq = a[p][q]; if (Math.abs(apq) < 1e-300) continue;
        const th = (a[q][q] - a[p][p]) / (2 * apq), t = (th >= 0 ? 1 : -1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
        for (let k = 0; k < n; k++) { const x = a[k][p], y = a[k][q]; a[k][p] = c * x - s * y; a[k][q] = s * x + c * y; }
        for (let k = 0; k < n; k++) { const x = a[p][k], y = a[q][k]; a[p][k] = c * x - s * y; a[q][k] = s * x + c * y; }
        for (let k = 0; k < n; k++) { const x = v[k][p], y = v[k][q]; v[k][p] = c * x - s * y; v[k][q] = s * x + c * y; }
      }
    }
    const order = Array.from({ length: n }, (_, i) => i).sort((i, j) => a[j][j] - a[i][i]);
    return { values: order.map((i) => a[i][i]), vectors: v.map((r) => order.map((i) => r[i])) };
  };
})();
