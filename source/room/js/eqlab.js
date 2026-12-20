/* Plots you can move, one under each equation. A plot is a pure function of its sliders, its handles and its view:
   draw(g, p, d) paints the canvas and returns one line of readout. Everything is drawn on a 2D canvas, the 3D
   surfaces too (a small painter's-algorithm renderer), so the plots work everywhere and need no graphics card.

   EqLab.add(id, {
     hint: 'what to try, one sentence',
     three: true,                      // a 3D plot: drag the background to turn it
     h: 240,                           // height in CSS pixels
     p: { eta: ['$\\eta$ step size', 0, 1, 0.01, 0.3] },          // sliders: label, min, max, step, start
     o: { mode: ['Show', [['a', 'This'], ['b', 'That']], 'a'] },  // choices: label, options, start
     x: { seed: 1 },                   // values without a control
     b: [['New data', (p, d) => { p.seed++; }]],                  // buttons
     init: () => ({ pts: [...] }),     // data the handles change
     draw(g, p, d) { ...; return 'readout with **bold** and $tex$'; }
   });
   EqLab.alias(id, target, preset) shows a registered plot under another id (a glossary term) with other start values. */
(() => {
  'use strict';
  const A = window.App, h = A.h, ic = A.ic;
  Object.assign(A.ICON, { cube: 'M12 3l8 4.5v9L12 21l-8-4.5v-9z M12 12l8-4.5 M12 12v9 M12 12L4 7.5', move: 'M12 3v18 M3 12h18 M9 6l3-3 3 3 M9 18l3 3 3-3 M6 9l-3 3 3 3 M18 9l3 3-3 3' });
  const REG = {}, LIVE = new Set();
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

  /* ---------- small math, shared by the plots ---------- */
  const M = {
    clamp, TAU: Math.PI * 2,
    sig: (a) => 1 / (1 + Math.exp(-a)),
    lin: (n, a, b) => Array.from({ length: n }, (_, i) => a + (b - a) * (n === 1 ? 0 : i / (n - 1))),
    sum: (v) => v.reduce((s, x) => s + x, 0),
    mean: (v) => v.reduce((s, x) => s + x, 0) / (v.length || 1),
    dot: (a, b) => a.reduce((s, x, i) => s + x * b[i], 0),
    norm: (a) => Math.sqrt(a.reduce((s, x) => s + x * x, 0)),
    npdf: (x, m, s) => Math.exp(-0.5 * ((x - m) / s) * ((x - m) / s)) / (s * Math.sqrt(2 * Math.PI)),
    softmax: (v, temp) => { const t = temp || 1, mx = Math.max(...v), e = v.map((x) => Math.exp((x - mx) / t)), z = e.reduce((s, x) => s + x, 0); return e.map((x) => x / z); },
    // a small seeded generator, so a plot shows the same "random" data every time until you ask for new data
    rng: (seed) => { let a = (seed * 2654435761) >>> 0; const u = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; u.n = () => Math.sqrt(-2 * Math.log(1 - u())) * Math.cos(2 * Math.PI * u()); return u; },
    entropy: (p) => -p.reduce((s, x) => s + (x > 0 ? x * Math.log(x) : 0), 0),
    // solve A x = b by elimination with partial pivoting (A is n by n and is not changed)
    solve: (A, b) => { const n = b.length, a = A.map((r, i) => r.concat(b[i]));
      for (let c = 0; c < n; c++) { let pv = c; for (let r = c + 1; r < n; r++) if (Math.abs(a[r][c]) > Math.abs(a[pv][c])) pv = r; if (Math.abs(a[pv][c]) < 1e-300) a[pv][c] = 1e-300; const t = a[c]; a[c] = a[pv]; a[pv] = t;
        for (let r = c + 1; r < n; r++) { const m = a[r][c] / a[c][c]; if (m) for (let k = c; k <= n; k++) a[r][k] -= m * a[c][k]; } }
      const x = new Array(n).fill(0); for (let r = n - 1; r >= 0; r--) { let s = a[r][n]; for (let k = r + 1; k < n; k++) s -= a[r][k] * x[k]; x[r] = s / a[r][r]; } return x; },
    // eigenvalues of a symmetric matrix by Jacobi rotations, smallest first
    eigSym: (A) => { const n = A.length, a = A.map((r) => r.slice());
      for (let sweep = 0; sweep < 60; sweep++) { let off = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += a[i][j] * a[i][j]; if (off < 1e-22) break;
        for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) { if (Math.abs(a[p][q]) < 1e-300) continue; const th = (a[q][q] - a[p][p]) / (2 * a[p][q]), t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
          for (let k = 0; k < n; k++) { const x = a[k][p], y = a[k][q]; a[k][p] = c * x - s * y; a[k][q] = s * x + c * y; } for (let k = 0; k < n; k++) { const x = a[p][k], y = a[q][k]; a[p][k] = c * x - s * y; a[q][k] = s * x + c * y; } } }
      return a.map((r, i) => r[i]).sort((x, y) => x - y); },
    erf: (x) => { const t = 1 / (1 + 0.3275911 * Math.abs(x)), y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x); return x >= 0 ? y : -y; }
  };

  /* ---------- numbers and colors ---------- */
  const sup = (n) => String(n).replace(/[-0-9]/g, (ch) => '\u207B\u2070\u00B9\u00B2\u00B3\u2074\u2075\u2076\u2077\u2078\u2079'['-0123456789'.indexOf(ch)]);
  const fmt = (x, d) => {
    if (typeof x !== 'number' || isNaN(x)) return 'n/a'; if (!isFinite(x)) return x > 0 ? '\u221E' : '\u2212\u221E';
    const a = Math.abs(x);
    if (a !== 0 && (a >= 1e5 || a < 1e-3)) { const e = Math.floor(Math.log10(a)), m = x / Math.pow(10, e); return (Math.abs(m - 1) < 0.05 ? '' : m.toFixed(1).replace('-', '\u2212') + ' \u00D7 ') + '10' + sup(e); }
    if (d == null) d = a >= 100 ? 0 : a >= 10 ? 1 : 2;
    const s = x.toFixed(d); return (+s === 0 ? s.replace('-', '') : s).replace('-', '\u2212');
  };
  const nice = (lo, hi, n) => { const span = (hi - lo) || 1, raw = span / (n || 5), mag = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / mag, step = (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10) * mag, out = []; for (let v = Math.ceil(lo / step - 1e-9) * step; v <= hi + step * 1e-9; v += step) out.push(Math.abs(v) < step * 1e-9 ? 0 : v); out.step = step; return out; };
  const tick = (v, step) => { const d = clamp(-Math.floor(Math.log10(step) + 1e-9), 0, 4); return v.toFixed(d).replace('-', '\u2212'); };
  const hex = (s) => { s = String(s).trim(); if (s[0] === '#') { if (s.length === 4) s = '#' + s[1] + s[1] + s[2] + s[2] + s[3] + s[3]; return [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)]; } const m = s.match(/[\d.]+/g) || [0, 0, 0]; return [+m[0], +m[1], +m[2]]; };
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const rgb = (c, al) => 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + (al == null ? 1 : al) + ')';
  // dusk to lamplight: the room's own sequential ramp, dark for low values and bright for high ones
  const RAMP = ['#43307c', '#7b3d95', '#c24a86', '#ef6f5e', '#f7a54a', '#fcdf86'].map(hex);
  const ramp = (t) => { t = clamp(isFinite(t) ? t : 0, 0, 1) * (RAMP.length - 1); const i = Math.min(RAMP.length - 2, Math.floor(t)); return mix(RAMP[i], RAMP[i + 1], t - i); };
  let PAL = null;
  const pal = () => {
    if (PAL) return PAL;
    const cs = getComputedStyle(document.documentElement), v = (n) => cs.getPropertyValue(n).trim();
    PAL = { ink: v('--ink'), ink2: v('--ink2'), line: v('--line'), line2: v('--line2'), surface: v('--surface'), surface2: v('--surface2'), accent: v('--accent'), gold: v('--gold'), good: v('--good'), bad: v('--bad'), s: [v('--b1'), v('--b2'), v('--b3'), v('--b4')], font: v('--font') || 'sans-serif', dark: document.documentElement.dataset.theme === 'dark' };
    PAL.neutral = hex(PAL.surface2); PAL.inkc = hex(PAL.ink); PAL.cold = hex(PAL.dark ? '#45bdb8' : '#2a9d9a'); PAL.warm = hex(PAL.dark ? '#f58672' : '#ea6450');
    return PAL;
  };
  // two-sided values: teal below zero, coral above, the surface color at zero
  const diverge = (t) => { const P = pal(); t = clamp(isFinite(t) ? t : 0, -1, 1); return t < 0 ? mix(P.neutral, P.cold, -t) : mix(P.neutral, P.warm, t); };

  /* ---------- the drawing surface handed to every plot ---------- */
  function G(lab) { this.lab = lab; this.c = lab.cv.getContext('2d'); }
  G.prototype = {
    begin(w, hh, dpr) {
      const c = this.c; this.w = w; this.h = hh; this.P = pal(); this.handles = []; this.frames = []; this.fr = null; this.v3 = null;
      c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, hh); c.lineJoin = 'round'; c.lineCap = 'round'; c.globalAlpha = 1; c.setLineDash([]);
      this.small = w < 420;
    },
    col(k) { const P = this.P; return k == null ? P.s[0] : typeof k === 'number' ? P.s[k % 4] : P[k] || k; },
    font(size, bold) { this.c.font = (bold ? '700 ' : '500 ') + (size || 12.5) + 'px ' + this.P.font; },
    fmt, ramp, diverge, rgb, mix, hex,

    /* --- flat plots: a frame maps data to a box of the canvas (box in fractions: left, top, right, bottom) --- */
    frame(o) {
      const c = this.c, P = this.P, b = o.box || [0, 0, 1, 1], m = Object.assign({ l: o.bare ? 10 : o.yl ? 58 : 42, r: 14, t: o.title ? 26 : 12, b: o.bare ? 10 : o.xl ? 40 : 26 }, o.m || {});
      const px = [b[0] * this.w + m.l, b[2] * this.w - m.r], py = [b[3] * this.h - m.b, b[1] * this.h + m.t];
      // equal: one unit is as long across as it is up, so circles stay round (the range of one axis is widened to fill the box)
      if (o.equal) { const ux = (px[1] - px[0]) / (o.x[1] - o.x[0]), uy = (py[0] - py[1]) / (o.y[1] - o.y[0]), u = Math.min(ux, uy), mx = (o.x[0] + o.x[1]) / 2, my = (o.y[0] + o.y[1]) / 2, hx = (px[1] - px[0]) / u / 2, hy = (py[0] - py[1]) / u / 2; o = Object.assign({}, o, { x: [mx - hx, mx + hx], y: [my - hy, my + hy] }); }
      const T = (v, log) => (log ? Math.log10(Math.max(v, 1e-300)) : v);
      const fr = this.fr = { x: o.x, y: o.y, px, py, logx: !!o.logx, logy: !!o.logy, fns: [], o };
      fr.X = (x) => px[0] + (T(x, fr.logx) - T(o.x[0], fr.logx)) / (T(o.x[1], fr.logx) - T(o.x[0], fr.logx)) * (px[1] - px[0]);
      fr.Y = (y) => py[0] + (T(y, fr.logy) - T(o.y[0], fr.logy)) / (T(o.y[1], fr.logy) - T(o.y[0], fr.logy)) * (py[1] - py[0]);
      fr.iX = (sx) => { const t = (sx - px[0]) / (px[1] - px[0]), a = T(o.x[0], fr.logx), bb = T(o.x[1], fr.logx), v = a + t * (bb - a); return fr.logx ? Math.pow(10, v) : v; };
      fr.iY = (sy) => { const t = (sy - py[0]) / (py[1] - py[0]), a = T(o.y[0], fr.logy), bb = T(o.y[1], fr.logy), v = a + t * (bb - a); return fr.logy ? Math.pow(10, v) : v; };
      this.frames.push(fr);
      if (o.title) { this.font(12.5, true); c.fillStyle = P.ink; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillText(o.title, b[0] * this.w + (o.bare ? 10 : m.l), b[1] * this.h + 16); }
      if (o.bare) return this;
      this.font(11.5); c.lineWidth = 1;
      const pow = (lo, hi) => { const out = []; for (let e = Math.ceil(Math.log10(lo) - 1e-9); e <= Math.floor(Math.log10(hi) + 1e-9); e++) out.push(Math.pow(10, e)); return out; };
      const xt = o.cats ? [] : o.xt || (fr.logx ? pow(o.x[0], o.x[1]) : nice(o.x[0], o.x[1], clamp(Math.floor((px[1] - px[0]) / 62), 2, 8)));
      const yt = o.yt || (fr.logy ? pow(o.y[0], o.y[1]) : nice(o.y[0], o.y[1], clamp(Math.floor((py[0] - py[1]) / 36), 2, 6)));
      const gapOf = (a) => { let m = Infinity; for (let i = 1; i < a.length; i++) m = Math.min(m, Math.abs(a[i] - a[i - 1]) || Infinity); return isFinite(m) ? m : 1; };
      const lab = (v, st, log, lo, hi) => { if (!log) return tick(v, st || 1); const e = Math.log10(v), whole = Math.abs(e - Math.round(e)) < 1e-9; if (whole && (Math.abs(e) > 3.5 || Math.log10(hi / lo) > 4.5)) return '10' + sup(Math.round(e)); return Number.isInteger(v) && v < 1e6 ? String(v) : String(+v.toPrecision(3)); };
      c.strokeStyle = P.line; c.beginPath();
      if (o.grid !== false) { xt.forEach((v) => { const X = Math.round(fr.X(v)) + 0.5; c.moveTo(X, py[0]); c.lineTo(X, py[1]); }); yt.forEach((v) => { const Y = Math.round(fr.Y(v)) + 0.5; c.moveTo(px[0], Y); c.lineTo(px[1], Y); }); }
      c.stroke();
      c.strokeStyle = P.line2; c.beginPath(); c.moveTo(px[0] + 0.5, py[1]); c.lineTo(px[0] + 0.5, py[0] + 0.5); c.lineTo(px[1], py[0] + 0.5); c.stroke();
      // a zero line, when zero lies inside the range
      if (!fr.logy && o.y[0] < 0 && o.y[1] > 0) { c.strokeStyle = P.line2; c.beginPath(); const Y = Math.round(fr.Y(0)) + 0.5; c.moveTo(px[0], Y); c.lineTo(px[1], Y); c.stroke(); }
      c.fillStyle = P.ink2; c.textBaseline = 'top'; c.textAlign = 'center';
      const xs = xt.step || gapOf(xt), ys = yt.step || gapOf(yt);
      xt.forEach((v) => c.fillText(lab(v, xs, fr.logx, o.x[0], o.x[1]), fr.X(v), py[0] + 5));
      if (o.cats) { const n = o.cats.length; o.cats.forEach((s, i) => c.fillText(String(s), fr.X(o.x[0] + (i + 0.5) * (o.x[1] - o.x[0]) / n), py[0] + 5)); }
      c.textAlign = 'right'; c.textBaseline = 'middle';
      yt.forEach((v) => c.fillText(lab(v, ys, fr.logy, o.y[0], o.y[1]), px[0] - 6, fr.Y(v)));
      c.fillStyle = P.ink2; this.font(12);
      if (o.xl) { c.textAlign = 'center'; c.textBaseline = 'bottom'; c.fillText(o.xl, (px[0] + px[1]) / 2, b[3] * this.h - 3); }
      if (o.yl) { c.save(); c.translate(b[0] * this.w + 12, (py[0] + py[1]) / 2); c.rotate(-Math.PI / 2); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(o.yl, 0, 0); c.restore(); }
      return this;
    },
    clip(on) { const c = this.c, f = this.fr; if (on === false) { c.restore(); return; } c.save(); c.beginPath(); c.rect(f.px[0], f.py[1], f.px[1] - f.px[0], f.py[0] - f.py[1]); c.clip(); },
    style(o, dflt) { const c = this.c; o = o || {}; c.strokeStyle = this.col(o.c == null ? dflt : o.c); c.lineWidth = o.w || 2; c.setLineDash(o.dash ? (o.dash === true ? [5, 5] : o.dash) : []); c.globalAlpha = o.al == null ? 1 : o.al; return o; },
    // a curve y = f(x) over the frame (or from..to); a name puts it in the readout that follows the pointer
    fn(f, o) {
      const c = this.c, fr = this.fr; o = this.style(o, 0);
      const a = o.from == null ? fr.x[0] : o.from, b = o.to == null ? fr.x[1] : o.to, n = o.n || 160; let pen = false;
      this.clip(); c.beginPath();
      for (let i = 0; i <= n; i++) { const t = i / n, x = fr.logx ? a * Math.pow(b / a, t) : a + (b - a) * t, y = f(x); if (!isFinite(y)) { pen = false; continue; } const X = fr.X(x), Y = clamp(fr.Y(y), -4000, 4000); if (pen) c.lineTo(X, Y); else { c.moveTo(X, Y); pen = true; } }
      c.stroke(); this.clip(false); c.setLineDash([]); c.globalAlpha = 1;
      if (o.name) fr.fns.push({ f, c: this.col(o.c == null ? 0 : o.c), name: o.name });
      return this;
    },
    // the area between two curves (or a curve and a level)
    band(f1, f2, o) {
      const c = this.c, fr = this.fr; o = o || {}; const a = o.from == null ? fr.x[0] : o.from, b = o.to == null ? fr.x[1] : o.to, n = 120, g2 = typeof f2 === 'function' ? f2 : () => f2 || 0;
      const at = (i) => (fr.logx ? a * Math.pow(b / a, i / n) : a + (b - a) * i / n);
      this.clip(); c.beginPath();
      for (let i = 0; i <= n; i++) { const x = at(i); c.lineTo(fr.X(x), clamp(fr.Y(f1(x)), -4000, 4000)); }
      for (let i = n; i >= 0; i--) { const x = at(i); c.lineTo(fr.X(x), clamp(fr.Y(g2(x)), -4000, 4000)); }
      c.closePath(); c.globalAlpha = o.al == null ? 0.18 : o.al; c.fillStyle = this.col(o.c == null ? 0 : o.c); c.fill(); c.globalAlpha = 1; this.clip(false); return this;
    },
    path(pts, o) {
      const c = this.c, fr = this.fr; o = this.style(o, 0); if (!pts.length) return this;
      if (!o.free) this.clip();
      c.beginPath(); pts.forEach((q, i) => { const X = fr.X(q[0]), Y = fr.Y(q[1]); if (i) c.lineTo(X, Y); else c.moveTo(X, Y); });
      if (o.close) c.closePath();
      if (o.fill != null) { c.fillStyle = this.col(o.fill); c.globalAlpha = o.fal == null ? 0.2 : o.fal; c.fill(); c.globalAlpha = o.al == null ? 1 : o.al; }
      if (o.w !== 0) c.stroke();
      if (!o.free) this.clip(false);
      c.setLineDash([]); c.globalAlpha = 1; return this;
    },
    seg(x0, y0, x1, y1, o) {
      const c = this.c, fr = this.fr; o = this.style(o, 'ink2'); const X0 = fr.X(x0), Y0 = fr.Y(y0), X1 = fr.X(x1), Y1 = fr.Y(y1);
      c.beginPath(); c.moveTo(X0, Y0); c.lineTo(X1, Y1); c.stroke();
      if (o.arrow) { const a = Math.atan2(Y1 - Y0, X1 - X0), L = o.head || 8; if (Math.hypot(X1 - X0, Y1 - Y0) > 4) { c.setLineDash([]); c.beginPath(); c.moveTo(X1, Y1); c.lineTo(X1 - L * Math.cos(a - 0.42), Y1 - L * Math.sin(a - 0.42)); c.lineTo(X1 - L * Math.cos(a + 0.42), Y1 - L * Math.sin(a + 0.42)); c.closePath(); c.fillStyle = c.strokeStyle; c.fill(); } }
      c.setLineDash([]); c.globalAlpha = 1; return this;
    },
    vline(x, o) { const f = this.fr; return this.seg(x, f.y[0], x, f.y[1], Object.assign({ c: 'ink2', w: 1.2, dash: [4, 4] }, o)); },
    hline(y, o) { const f = this.fr; return this.seg(f.x[0], y, f.x[1], y, Object.assign({ c: 'ink2', w: 1.2, dash: [4, 4] }, o)); },
    rect(x0, y0, x1, y1, o) {
      const c = this.c, fr = this.fr; o = o || {}; const X0 = fr.X(x0), Y0 = fr.Y(y0), X1 = fr.X(x1), Y1 = fr.Y(y1), x = Math.min(X0, X1), y = Math.min(Y0, Y1), w = Math.abs(X1 - X0), hh = Math.abs(Y1 - Y0);
      c.globalAlpha = o.al == null ? 1 : o.al;
      if (o.fill != null) { c.fillStyle = Array.isArray(o.fill) ? rgb(o.fill) : this.col(o.fill); if (o.round) { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, hh, o.round) : c.rect(x, y, w, hh); c.fill(); } else c.fillRect(x, y, w, hh); }
      if (o.c != null) { c.strokeStyle = this.col(o.c); c.lineWidth = o.w || 1.5; c.setLineDash(o.dash || []); c.strokeRect(x, y, w, hh); c.setLineDash([]); }
      c.globalAlpha = 1; return this;
    },
    dot(x, y, o) {
      const c = this.c, fr = this.fr; o = o || {}; const X = fr.X(x), Y = fr.Y(y), r = o.r || 4.5;
      c.globalAlpha = o.al == null ? 1 : o.al; c.beginPath(); c.arc(X, Y, r, 0, 7); c.fillStyle = Array.isArray(o.c) ? rgb(o.c) : this.col(o.c == null ? 0 : o.c);
      if (o.hollow) { c.fillStyle = this.P.surface; c.fill(); c.lineWidth = 2; c.strokeStyle = this.col(o.c == null ? 0 : o.c); c.stroke(); } else { c.fill(); if (o.ring !== false) { c.lineWidth = 1.5; c.strokeStyle = this.P.surface; c.stroke(); } }
      c.globalAlpha = 1; if (o.label) this.text(x, y, o.label, Object.assign({ dx: o.lx == null ? r + 5 : o.lx, dy: o.ly || 0, a: 'left' }, o.lo)); return this;
    },
    // words inside a frame, at a data position; dx and dy nudge in pixels; halo keeps them readable over lines
    text(x, y, s, o) {
      const c = this.c, fr = this.fr; o = o || {}; this.font(o.size || 12, o.bold);
      let X = (o.px ? x : fr.X(x)) + (o.dx || 0), Y = (o.px ? y : fr.Y(y)) + (o.dy || 0);
      c.textAlign = o.a || 'center'; c.textBaseline = o.b || 'middle';
      if (o.keep !== false) { const w = c.measureText(s).width, l = c.textAlign === 'center' ? X - w / 2 : c.textAlign === 'right' ? X - w : X; if (l < 2) X += 2 - l; if (l + w > this.w - 2) X -= l + w - this.w + 2; }
      if (o.halo !== false) { c.lineWidth = 3.5; c.strokeStyle = this.P.surface; c.globalAlpha = 0.9; c.strokeText(s, X, Y); c.globalAlpha = 1; }
      c.fillStyle = typeof o.c === 'number' && !this.P.dark ? rgb(mix(hex(this.P.s[o.c % 4]), this.P.inkc, 0.38)) : this.col(o.c == null ? 'ink' : o.c); c.fillText(s, X, Y); return this;
    },
    // level lines of f(x, y) in the current frame (marching squares)
    contour(f, levels, o) {
      const c = this.c, fr = this.fr; o = this.style(Object.assign({ w: 1.2 }, o), 'ink2'); const n = o.n || 44, xs = M.lin(n + 1, fr.x[0], fr.x[1]), ys = M.lin(n + 1, fr.y[0], fr.y[1]), Z = xs.map((x) => ys.map((y) => f(x, y)));
      const ip = (a, b, va, vb, L) => a + (b - a) * (L - va) / ((vb - va) || 1e-12);
      this.clip(); c.beginPath();
      levels.forEach((L) => { for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        const v0 = Z[i][j], v1 = Z[i + 1][j], v2 = Z[i + 1][j + 1], v3 = Z[i][j + 1], q = [];
        if ((v0 < L) !== (v1 < L)) q.push([ip(xs[i], xs[i + 1], v0, v1, L), ys[j]]);
        if ((v1 < L) !== (v2 < L)) q.push([xs[i + 1], ip(ys[j], ys[j + 1], v1, v2, L)]);
        if ((v3 < L) !== (v2 < L)) q.push([ip(xs[i], xs[i + 1], v3, v2, L), ys[j + 1]]);
        if ((v0 < L) !== (v3 < L)) q.push([xs[i], ip(ys[j], ys[j + 1], v0, v3, L)]);
        for (let k = 0; k + 1 < q.length; k += 2) { c.moveTo(fr.X(q[k][0]), fr.Y(q[k][1])); c.lineTo(fr.X(q[k + 1][0]), fr.Y(q[k + 1][1])); } } });
      c.stroke(); this.clip(false); c.setLineDash([]); c.globalAlpha = 1; return this;
    },
    // f(x, y) as a field of color behind a flat plot
    field(f, o) {
      o = o || {}; const c = this.c, fr = this.fr, n = o.n || 36, X0 = fr.px[0], Y0 = fr.py[1], W = fr.px[1] - fr.px[0], H = fr.py[0] - fr.py[1], cw = W / n, ch = H / n, vals = [];
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) vals.push(f(fr.iX(X0 + (i + 0.5) * cw), fr.iY(Y0 + (j + 0.5) * ch)));
      const fin = vals.filter(isFinite), lo = o.min == null ? Math.min(...fin) : o.min, hi = o.max == null ? Math.max(...fin) : o.max, ab = Math.max(Math.abs(lo), Math.abs(hi)) || 1;
      c.globalAlpha = o.al == null ? 0.85 : o.al;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const v = vals[i * n + j]; if (!isFinite(v)) continue; c.fillStyle = rgb(o.div ? diverge(v / ab) : ramp((v - lo) / ((hi - lo) || 1))); c.fillRect(X0 + i * cw - 0.3, Y0 + j * ch - 0.3, cw + 0.6, ch + 0.6); }
      c.globalAlpha = 1; return this;
    },
    // a histogram of values as a density over the frame's x range
    hist(vals, o) {
      o = o || {}; const fr = this.fr, n = o.n || 28, a = fr.x[0], wd = (fr.x[1] - fr.x[0]) / n, cnt = new Array(n).fill(0); vals.forEach((v) => { const k = Math.floor((v - a) / wd); if (k >= 0 && k < n) cnt[k]++; });
      this.clip(); cnt.forEach((k, i) => { if (k) this.rect(a + i * wd, 0, a + (i + 1) * wd, k / (vals.length * wd), { fill: o.c == null ? 0 : o.c, al: o.al == null ? 0.55 : o.al }); }); this.clip(false); return this;
    },
    // bars over categories 0..n-1 of the current frame (set the frame with cats and x: [0, n])
    bars(vals, o) {
      o = o || {}; const fr = this.fr, n = o.n || vals.length, wd = (fr.x[1] - fr.x[0]) / n, gap = o.gap == null ? 0.2 : o.gap, off = o.off || 0, k = o.k || 1, base = o.base || 0;
      vals.forEach((v, i) => { const x0 = fr.x[0] + (i + gap / 2 + (1 - gap) * off / k) * wd, x1 = x0 + (1 - gap) * wd / k; const col = typeof o.c === 'function' ? o.c(v, i) : o.c == null ? 0 : o.c;
        const lo = fr.logy ? fr.y[0] : base, c = this.c, X0 = fr.X(x0) + 1, X1 = fr.X(x1) - 1, Y0 = fr.Y(lo), Y1 = clamp(fr.Y(fr.logy ? Math.max(v, fr.y[0]) : v), fr.py[1] - 2, fr.py[0] + 2000), top = Math.min(Y0, Y1), hh = Math.abs(Y1 - Y0), r = Math.max(0, Math.min(4, (X1 - X0) / 2, hh));
        c.globalAlpha = o.al == null ? 1 : o.al; c.fillStyle = Array.isArray(col) ? rgb(col) : this.col(col); c.beginPath();
        if (c.roundRect) c.roundRect(X0, top, Math.max(1, X1 - X0), hh, v >= lo ? [r, r, 0, 0] : [0, 0, r, r]); else c.rect(X0, top, Math.max(1, X1 - X0), hh);
        c.fill(); c.globalAlpha = 1;
        if (o.val) this.text((x0 + x1) / 2, v, typeof o.val === 'function' ? o.val(v, i) : fmt(v), { dy: v >= lo ? -9 : 10, size: 11, c: 'ink2' }); });
      return this;
    },
    // a matrix as colored cells inside a box of the canvas; returns the cell geometry (for hit tests and labels)
    heat(Mx, o) {
      o = o || {}; const c = this.c, P = this.P, b = o.box || [0, 0, 1, 1], m = Object.assign({ l: o.rows ? 34 : 10, r: 10, t: o.title ? 26 : (o.cols ? 22 : 8), b: o.xl ? 22 : 8 }, o.m || {});
      const R = Mx.length, C = Mx[0].length; let x0 = b[0] * this.w + m.l, y0 = b[1] * this.h + m.t, W = (b[2] - b[0]) * this.w - m.l - m.r, H = (b[3] - b[1]) * this.h - m.t - m.b;
      let cw = W / C, ch = H / R; if (o.square !== false) { cw = ch = Math.min(cw, ch); x0 += (W - cw * C) / 2; }
      const flat = [].concat(...Mx).filter(isFinite), lo = o.min == null ? Math.min(...flat) : o.min, hi = o.max == null ? Math.max(...flat) : o.max, span = (hi - lo) || 1, ab = Math.max(Math.abs(lo), Math.abs(hi)) || 1;
      const dense = Math.min(cw, ch) < 9, gap = dense ? 0 : 1.5;
      for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) { const v = Mx[i][j]; c.fillStyle = !isFinite(v) ? P.surface2 : rgb(o.div ? diverge(v / ab) : ramp((v - lo) / span)); if (dense) { c.fillRect(x0 + j * cw - 0.3, y0 + i * ch - 0.3, cw + 0.6, ch + 0.6); } else { c.beginPath(); const rr = Math.min(3, cw / 5); if (c.roundRect) c.roundRect(x0 + j * cw + gap / 2, y0 + i * ch + gap / 2, cw - gap, ch - gap, rr); else c.rect(x0 + j * cw, y0 + i * ch, cw - gap, ch - gap); c.fill(); }
        if (!isFinite(v) && o.cross !== false) { c.strokeStyle = P.line2; c.lineWidth = 1; c.beginPath(); c.moveTo(x0 + j * cw + cw * 0.3, y0 + i * ch + ch * 0.3); c.lineTo(x0 + j * cw + cw * 0.7, y0 + i * ch + ch * 0.7); c.stroke(); }
        if (o.num && cw >= 26 && isFinite(v)) { this.font(Math.min(12, cw / 2.6)); const t = (v - lo) / span; c.fillStyle = o.div ? (P.dark && Math.abs(v) / ab > 0.5 ? '#1b1530' : P.ink) : (t > 0.55 ? '#2b2140' : '#fff'); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(typeof o.num === 'function' ? o.num(v) : fmt(v, 2), x0 + (j + 0.5) * cw, y0 + (i + 0.5) * ch); } }
      this.font(11.5); c.fillStyle = P.ink2;
      if (o.rows) { c.textAlign = 'right'; c.textBaseline = 'middle'; o.rows.forEach((s, i) => { if (ch >= 11 || i % Math.ceil(11 / ch) === 0) c.fillText(String(s), x0 - 6, y0 + (i + 0.5) * ch); }); }
      if (o.cols) { c.textAlign = 'center'; c.textBaseline = 'bottom'; o.cols.forEach((s, j) => { if (cw >= 13 || j % Math.ceil(13 / cw) === 0) c.fillText(String(s), x0 + (j + 0.5) * cw, y0 - 4); }); }
      if (o.title) { this.font(12.5, true); c.fillStyle = P.ink; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillText(o.title, b[0] * this.w + 10, b[1] * this.h + 16); }
      if (o.xl) { this.font(12); c.fillStyle = P.ink2; c.textAlign = 'center'; c.textBaseline = 'bottom'; c.fillText(o.xl, x0 + cw * C / 2, b[3] * this.h - 3); }
      const geo = { x0, y0, cw, ch, R, C, cell: (sx, sy) => [clamp(Math.floor((sy - y0) / ch), 0, R - 1), clamp(Math.floor((sx - x0) / cw), 0, C - 1)], cx: (j) => x0 + (j + 0.5) * cw, cy: (i) => y0 + (i + 0.5) * ch };
      geo.mark = (i, j, col, w) => { c.strokeStyle = this.col(col == null ? 'ink' : col); c.lineWidth = w || 2.5; c.strokeRect(x0 + j * cw + 1, y0 + i * ch + 1, cw - 2, ch - 2); };
      geo.box = (i0, j0, i1, j1, col, w) => { c.strokeStyle = this.col(col == null ? 'ink' : col); c.lineWidth = w || 2.5; c.strokeRect(x0 + j0 * cw + 1, y0 + i0 * ch + 1, (j1 - j0 + 1) * cw - 2, (i1 - i0 + 1) * ch - 2); };
      return geo;
    },
    // free drawing in pixels, for diagrams
    pix() { const self = this, c = this.c, P = this.P; return {
      line(x0, y0, x1, y1, o) { o = self.style(o, 'ink2'); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); if (o.arrow) { const a = Math.atan2(y1 - y0, x1 - x0), L = o.head || 8; c.setLineDash([]); c.beginPath(); c.moveTo(x1, y1); c.lineTo(x1 - L * Math.cos(a - 0.42), y1 - L * Math.sin(a - 0.42)); c.lineTo(x1 - L * Math.cos(a + 0.42), y1 - L * Math.sin(a + 0.42)); c.closePath(); c.fillStyle = c.strokeStyle; c.fill(); } c.setLineDash([]); c.globalAlpha = 1; },
      box(x, y, w, hh, o) { o = o || {}; c.globalAlpha = o.al == null ? 1 : o.al; c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, hh, o.round == null ? 8 : o.round); else c.rect(x, y, w, hh); if (o.fill != null) { c.fillStyle = Array.isArray(o.fill) ? rgb(o.fill) : self.col(o.fill); c.fill(); } if (o.c != null) { c.strokeStyle = self.col(o.c); c.lineWidth = o.w || 1.5; c.setLineDash(o.dash || []); c.stroke(); c.setLineDash([]); } c.globalAlpha = 1; },
      circle(x, y, r, o) { o = o || {}; c.globalAlpha = o.al == null ? 1 : o.al; c.beginPath(); c.arc(x, y, r, 0, 7); if (o.fill != null) { c.fillStyle = Array.isArray(o.fill) ? rgb(o.fill) : self.col(o.fill); c.fill(); } if (o.c != null) { c.strokeStyle = self.col(o.c); c.lineWidth = o.w || 1.5; c.stroke(); } c.globalAlpha = 1; },
      text(x, y, s, o) { self.text(x, y, s, Object.assign({ px: true }, o)); }
    }; },
    // a small legend in a corner of the current frame: [[color, words, dashed?], ...]
    legend(items, o) {
      const c = this.c, fr = this.fr; o = o || {}; this.font(11.5); const lh = 16, wmax = Math.max(...items.map((it) => c.measureText(it[1]).width)) + 30;
      const right = o.at !== 'left', top = o.v !== 'bottom', x = right ? fr.px[1] - wmax - 4 : fr.px[0] + 8, y = top ? fr.py[1] + 6 : fr.py[0] - items.length * lh - 6;
      c.fillStyle = this.P.surface; c.globalAlpha = 0.86; c.beginPath(); if (c.roundRect) c.roundRect(x - 5, y - 3, wmax + 8, items.length * lh + 6, 6); else c.rect(x - 5, y - 3, wmax + 8, items.length * lh + 6); c.fill(); c.globalAlpha = 1;
      items.forEach((it, i) => { const Y = y + i * lh + lh / 2; c.strokeStyle = Array.isArray(it[0]) ? rgb(it[0]) : this.col(it[0]); c.lineWidth = 2.5; c.setLineDash(it[2] ? [4, 3] : []); c.beginPath(); c.moveTo(x, Y); c.lineTo(x + 18, Y); c.stroke(); c.setLineDash([]); c.fillStyle = this.P.ink; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(it[1], x + 24, Y); });
      return this;
    },
    // a point you can drag. on(x, y) gets the new data position; it returns new slider values, or changes d itself
    handle(id, x, y, o) {
      const c = this.c, fr = this.fr; o = o || {}; const X = o.px ? x : fr.X(x), Y = o.px ? y : fr.Y(y), col = Array.isArray(o.c) ? rgb(o.c) : this.col(o.c == null ? 'accent' : o.c), r = o.r || 7, hot = this.lab.hot === id;
      c.beginPath(); c.arc(X, Y, r + (hot ? 7 : 5), 0, 7); c.fillStyle = col; c.globalAlpha = hot ? 0.3 : 0.16; c.fill(); c.globalAlpha = 1;
      c.beginPath(); c.arc(X, Y, r, 0, 7); c.fillStyle = col; c.fill(); c.lineWidth = 2.2; c.strokeStyle = this.P.surface; c.stroke();
      this.handles.push({ id, sx: X, sy: Y, fr: o.px ? null : fr, on: o.on, tap: o.tap });
      if (o.label) this.text(X, Y, o.label, Object.assign({ px: true, dx: 0, dy: -(r + 11), bold: true }, o.lo)); return this;
    },
    // an invisible area that answers a tap or a drag (cells of a grid, bars); on(sx, sy) gets pixels
    pick(id, geo, fn, o) { return this.zone(id, geo.x0, geo.y0, geo.cw * geo.C, geo.ch * geo.R, (sx, sy, p, d) => { const q = geo.cell(sx, sy); return fn(q[0], q[1], p, d); }, o); },
    zone(id, x, y, w, hh, on, o) { this.handles.push({ id, zone: [x, y, w, hh], sx: x + w / 2, sy: y + hh / 2, on, raw: true, once: !!(o && o.once) }); return this; },

    /* --- 3D: an orthographic view of a box of data, turned by lab.view (yaw, pitch) --- */
    view3(o) {
      const c = this.c, P = this.P, v = this.lab.view, w = this.w, hh = this.h, zs = o.zs == null ? 0.6 : o.zs;
      const V = this.v3 = { o, zs, ct: Math.cos(v.yaw), st: Math.sin(v.yaw), cp: Math.cos(v.pitch), sp: Math.sin(v.pitch), s: Math.min(w * 0.3, hh * 0.37) * (o.zoom || 1), cx: w * (o.cx == null ? 0.5 : o.cx), cy: hh * (o.cy == null ? 0.53 : o.cy) };
      V.n = (x, y, z) => [2 * (x - o.x[0]) / (o.x[1] - o.x[0]) - 1, 2 * (y - o.y[0]) / (o.y[1] - o.y[0]) - 1, (2 * (z - o.z[0]) / (o.z[1] - o.z[0]) - 1) * zs];
      if (o.bare) return this;
      // the floor, with a light grid
      const x = o.x, y = o.y, z0 = o.z[0], F = [[x[0], y[0]], [x[1], y[0]], [x[1], y[1]], [x[0], y[1]]].map((q) => this.P3(q[0], q[1], z0));
      c.beginPath(); F.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); c.closePath(); c.fillStyle = P.surface2; c.globalAlpha = 0.55; c.fill(); c.globalAlpha = 1;
      c.strokeStyle = P.line2; c.lineWidth = 1; c.beginPath();
      nice(x[0], x[1], 4).forEach((t) => { const a = this.P3(t, y[0], z0), b = this.P3(t, y[1], z0); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); });
      nice(y[0], y[1], 4).forEach((t) => { const a = this.P3(x[0], t, z0), b = this.P3(x[1], t, z0); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); });
      c.globalAlpha = 0.6; c.stroke(); c.globalAlpha = 1;
      // labels sit on the two floor edges nearest to you, and the height scale on the left-most corner
      const edge = (a, b, name, tks, at) => { const pa = this.P3(a[0], a[1], z0), pb = this.P3(b[0], b[1], z0), mx = (pa[0] + pb[0]) / 2, my = (pa[1] + pb[1]) / 2, dx = mx - V.cx, dy = my - (this.P3((x[0] + x[1]) / 2, (y[0] + y[1]) / 2, z0)[1]), L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
        this.font(11); c.fillStyle = P.ink2; c.textAlign = 'center'; c.textBaseline = 'middle';
        tks.forEach((t) => { const q = at(t); c.fillText(tick(t, tks.step), q[0] + ux * 13, q[1] + uy * 11 + 3); });
        if (name) this.text(mx + ux * 40, my + uy * 30 + 8, name, { px: true, bold: true, size: 12.5 }); };
      const yNear = this.P3((x[0] + x[1]) / 2, y[0], z0)[2] < this.P3((x[0] + x[1]) / 2, y[1], z0)[2] ? y[0] : y[1], xNear = this.P3(x[0], (y[0] + y[1]) / 2, z0)[2] < this.P3(x[1], (y[0] + y[1]) / 2, z0)[2] ? x[0] : x[1];
      const xt = nice(x[0], x[1], 3), yt = nice(y[0], y[1], 3);
      edge([x[0], yNear], [x[1], yNear], o.xl, xt, (t) => this.P3(t, yNear, z0)); edge([xNear, y[0]], [xNear, y[1]], o.yl, yt, (t) => this.P3(xNear, t, z0));
      const corner = [[x[0], y[0]], [x[1], y[0]], [x[1], y[1]], [x[0], y[1]]].map((q) => ({ q, p: this.P3(q[0], q[1], z0) })).sort((a, b) => a.p[0] - b.p[0])[0], top = this.P3(corner.q[0], corner.q[1], o.z[1]);
      c.strokeStyle = P.line2; c.lineWidth = 1.2; c.beginPath(); c.moveTo(corner.p[0], corner.p[1]); c.lineTo(top[0], top[1]); c.stroke();
      this.font(11); c.fillStyle = P.ink2; c.textAlign = 'right'; c.textBaseline = 'middle'; const zt = nice(o.z[0], o.z[1], 3);
      zt.forEach((t) => { const q = this.P3(corner.q[0], corner.q[1], t); c.fillText(tick(t, zt.step), q[0] - 6, q[1]); c.beginPath(); c.moveTo(q[0] - 3, q[1]); c.lineTo(q[0], q[1]); c.stroke(); });
      if (o.zl) this.text(top[0], top[1] - 6, o.zl, { px: true, bold: true, size: 12.5, b: 'bottom' });
      return this;
    },
    P3(x, y, z) { const V = this.v3, n = V.n(x, y, z), xr = n[0] * V.ct - n[1] * V.st, yr = n[0] * V.st + n[1] * V.ct; return [V.cx + V.s * xr, V.cy - V.s * (yr * V.sp + n[2] * V.cp), yr * V.cp - n[2] * V.sp]; },
    // from a screen point back to (x, y) on the level set of normalized height zn
    inv3(sx, sy, z) { const V = this.v3, R = V.o, zn = (2 * (z - R.z[0]) / (R.z[1] - R.z[0]) - 1) * V.zs, xr = (sx - V.cx) / V.s, yr = ((V.cy - sy) / V.s - zn * V.cp) / V.sp, X = xr * V.ct + yr * V.st, Y = -xr * V.st + yr * V.ct; return [R.x[0] + (X + 1) / 2 * (R.x[1] - R.x[0]), R.y[0] + (Y + 1) / 2 * (R.y[1] - R.y[0])]; },
    // the surface z = f(x, y): quads drawn from the back to the front, colored by height and shaded by slope
    surf(f, o) {
      o = o || {}; const c = this.c, V = this.v3, R = V.o, n = o.n || (this.small ? 20 : 26), N = n + 1, P = [], Z = [], zr = R.z, dx = (R.x[1] - R.x[0]) / n, dy = (R.y[1] - R.y[0]) / n;
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const x = R.x[0] + i * dx, y = R.y[0] + j * dy, z = f(x, y); Z.push(z); P.push(this.P3(x, y, clamp(isFinite(z) ? z : zr[0], zr[0], zr[1]))); }
      const quads = [];
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const a = i * N + j, b = a + N, d = a + 1, e = b + 1, zm = (Z[a] + Z[b] + Z[d] + Z[e]) / 4; if (!isFinite(zm)) continue; if (o.cut && (Math.min(Z[a], Z[b], Z[d], Z[e]) > zr[1] || Math.max(Z[a], Z[b], Z[d], Z[e]) < zr[0])) continue;
        // slope shading from the normal in data units scaled to the box
        const sx = ((Z[b] + Z[e]) - (Z[a] + Z[d])) / 2 / (zr[1] - zr[0]) * V.zs * n / 1, sy = ((Z[d] + Z[e]) - (Z[a] + Z[b])) / 2 / (zr[1] - zr[0]) * V.zs * n / 1, nl = Math.sqrt(sx * sx + sy * sy + 4), lit = clamp((0.5 * sx + 0.35 * sy + 2 * 0.8) / nl, 0, 1);
        quads.push([(P[a][2] + P[b][2] + P[d][2] + P[e][2]) / 4, a, b, e, d, zm, lit, i, j]); }
      const al = o.al == null ? 1 : o.al, line = rgb(this.P.inkc, this.P.dark ? 0.16 : 0.13);
      if (o.tri) { // two triangles a cell, split along the diagonal that runs with x = y: a ridge along that diagonal stays a clean line
        const tris = []; quads.forEach((q) => { [[q[1], q[2], q[3]], [q[1], q[3], q[4]]].forEach((t) => { const zm = (Z[t[0]] + Z[t[1]] + Z[t[2]]) / 3; tris.push([(P[t[0]][2] + P[t[1]][2] + P[t[2]][2]) / 3, t, zm, q[6]]); }); });
        tris.sort((p, q) => q[0] - p[0]);
        tris.forEach((t) => { let col = o.div ? diverge((t[2] - zr[0]) / (zr[1] - zr[0]) * 2 - 1) : ramp((t[2] - zr[0]) / (zr[1] - zr[0])); const k = 0.7 + 0.36 * t[3]; col = [col[0] * k, col[1] * k, col[2] * k].map((u) => Math.min(255, u)); const v = t[1];
          c.beginPath(); c.moveTo(P[v[0]][0], P[v[0]][1]); c.lineTo(P[v[1]][0], P[v[1]][1]); c.lineTo(P[v[2]][0], P[v[2]][1]); c.closePath(); c.fillStyle = rgb(col, al); c.fill(); c.strokeStyle = rgb(col, al); c.lineWidth = 0.7; c.stroke(); });
        return this; }
      quads.sort((p, q) => q[0] - p[0]);
      c.lineWidth = 0.7;
      quads.forEach((q) => { const t = o.color ? o.color(R.x[0] + (q[7] + 0.5) * dx, R.y[0] + (q[8] + 0.5) * dy, q[5]) : (q[5] - zr[0]) / (zr[1] - zr[0]); let col = Array.isArray(t) ? t : (o.div ? diverge(t) : ramp(t)); const k = 0.66 + 0.4 * q[6]; col = [col[0] * k, col[1] * k, col[2] * k].map((u) => Math.min(255, u));
        c.beginPath(); c.moveTo(P[q[1]][0], P[q[1]][1]); c.lineTo(P[q[2]][0], P[q[2]][1]); c.lineTo(P[q[3]][0], P[q[3]][1]); c.lineTo(P[q[4]][0], P[q[4]][1]); c.closePath(); c.fillStyle = rgb(col, al); c.fill(); if (o.wire !== false) { c.strokeStyle = line; c.stroke(); } else { c.strokeStyle = rgb(col, al); c.stroke(); } });
      return this;
    },
    path3(pts, o) {
      const c = this.c; o = o || {}; if (pts.length < 2) return this; const q = pts.map((p) => this.P3(p[0], p[1], p[2]));
      const run = (col, w, al) => { c.strokeStyle = col; c.lineWidth = w; c.globalAlpha = al; c.setLineDash(o.dash || []); c.beginPath(); q.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke(); };
      if (o.halo !== false) run(this.P.surface, (o.w || 2.4) + 2.6, 0.75); run(Array.isArray(o.c) ? rgb(o.c) : this.col(o.c == null ? 'ink' : o.c), o.w || 2.4, o.al == null ? 1 : o.al); c.globalAlpha = 1; c.setLineDash([]);
      if (o.dots) q.forEach((p) => { c.beginPath(); c.arc(p[0], p[1], o.dots, 0, 7); c.fillStyle = Array.isArray(o.c) ? rgb(o.c) : this.col(o.c == null ? 'ink' : o.c); c.fill(); });
      return this;
    },
    dot3(x, y, z, o) { const c = this.c, p = this.P3(x, y, z); o = o || {}; c.beginPath(); c.arc(p[0], p[1], o.r || 5, 0, 7); c.fillStyle = Array.isArray(o.c) ? rgb(o.c) : this.col(o.c == null ? 'ink' : o.c); c.fill(); c.lineWidth = 1.8; c.strokeStyle = this.P.surface; c.stroke(); if (o.label) this.text(p[0], p[1], o.label, Object.assign({ px: true, dy: -(o.r || 5) - 10, bold: true }, o.lo)); return this; },
    text3(x, y, z, s, o) { const p = this.P3(x, y, z); return this.text(p[0], p[1], s, Object.assign({ px: true }, o)); },
    // a point you can drag over the surface z = f(x, y); on(x, y) gets its new place
    handle3(id, x, y, f, o) { const p = this.P3(x, y, clamp(f(x, y), this.v3.o.z[0], this.v3.o.z[1])); this.handle(id, p[0], p[1], Object.assign({ px: true }, o, { on: null })); const hd = this.handles[this.handles.length - 1]; hd.three = { f, x, y }; hd.on = o.on; return this; },
    // boxes with their sides on the axes (bars, voxels): the far ones first, and only the faces that look at you
    boxes3(list) {
      const c = this.c, V = this.v3, P = this.P;
      list.map((b) => ({ b, d: this.P3((b.x[0] + b.x[1]) / 2, (b.y[0] + b.y[1]) / 2, (b.z[0] + b.z[1]) / 2)[2] })).sort((p, q) => q.d - p.d).forEach(({ b }) => {
        const [x0, x1] = b.x, [y0, y1] = b.y, [z0, z1] = b.z, col = b.c || hex(P.s[0]), al = b.al == null ? 1 : b.al;
        const face = (pts, k) => { c.beginPath(); pts.forEach((q, i) => { const p = this.P3(q[0], q[1], q[2]); if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.closePath(); c.fillStyle = rgb([col[0] * k, col[1] * k, col[2] * k], al); c.fill(); c.strokeStyle = rgb(P.inkc, b.edge == null ? (P.dark ? 0.35 : 0.3) : b.edge); c.lineWidth = b.lw || 0.9; c.stroke(); };
        const xs = V.st < 0 ? x1 : x0, ys = V.ct < 0 ? y1 : y0;
        if (z1 > z0) { face([[xs, y0, z0], [xs, y1, z0], [xs, y1, z1], [xs, y0, z1]], 0.72); face([[x0, ys, z0], [x1, ys, z0], [x1, ys, z1], [x0, ys, z1]], 0.86); }
        face([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], 1);
      });
      return this;
    },

    // after the plot has drawn: what follows the pointer on a plot of named curves
    end() {
      const lab = this.lab, c = this.c, hv = lab.hover; if (!hv || lab.drag) return;
      const fr = this.frames.find((f) => f.fns.length && hv[0] >= f.px[0] && hv[0] <= f.px[1] && hv[1] >= f.py[1] - 4 && hv[1] <= f.py[0] + 4); if (!fr) return;
      const x = fr.iX(hv[0]), rows = fr.fns.map((q) => ({ q, y: q.f(x) })).filter((r) => isFinite(r.y)); if (!rows.length) return;
      c.strokeStyle = this.P.ink2; c.lineWidth = 1; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(hv[0], fr.py[1]); c.lineTo(hv[0], fr.py[0]); c.stroke(); c.setLineDash([]);
      rows.forEach((r) => { const Y = fr.Y(r.y); if (Y < fr.py[1] - 2 || Y > fr.py[0] + 2) return; c.beginPath(); c.arc(hv[0], Y, 4, 0, 7); c.fillStyle = r.q.c; c.fill(); c.lineWidth = 1.5; c.strokeStyle = this.P.surface; c.stroke(); });
      this.font(11.5); const lines = [(fr.o.xn || fr.o.xl || 'x') + ' = ' + fmt(x)].concat(rows.map((r) => r.q.name + ' = ' + fmt(r.y))), wd = Math.max(...lines.map((s) => c.measureText(s).width)) + 26, lh = 16, bh = lines.length * lh + 8;
      let bx = hv[0] + 12; if (bx + wd > this.w - 4) bx = hv[0] - wd - 12; const by = clamp(hv[1] - bh - 8, fr.py[1] + 2, fr.py[0] - bh - 2);
      c.fillStyle = this.P.surface; c.strokeStyle = this.P.line2; c.lineWidth = 1; c.beginPath(); if (c.roundRect) c.roundRect(bx, by, wd, bh, 7); else c.rect(bx, by, wd, bh); c.globalAlpha = 0.95; c.fill(); c.globalAlpha = 1; c.stroke();
      c.textAlign = 'left'; c.textBaseline = 'middle';
      lines.forEach((s, i) => { const Y = by + 4 + lh * i + lh / 2; if (i) { c.fillStyle = rows[i - 1].q.c; c.beginPath(); c.arc(bx + 10, Y, 3.5, 0, 7); c.fill(); } c.fillStyle = this.P.ink; c.fillText(s, bx + (i ? 19 : 8), Y); });
    }
  };

  /* ---------- one plot on the page ---------- */
  const DEFAULT_VIEW = { yaw: -0.62, pitch: 0.58 };
  function Lab(spec, host, opt) {
    const lab = this; opt = opt || {}; lab.spec = spec; lab.host = host; lab.id = opt.id || spec.id;
    const start = () => { lab.p = {}; Object.keys(spec.p || {}).forEach((k) => { lab.p[k] = spec.p[k][4]; }); Object.keys(spec.o || {}).forEach((k) => { lab.p[k] = spec.o[k][2]; }); Object.assign(lab.p, spec.x || {}, opt.preset || {}); lab.d = spec.init ? spec.init(lab.p) : {}; lab.view = Object.assign({}, DEFAULT_VIEW, spec.view || {}); };
    start();
    lab.cv = h('canvas', { class: 'eq-cv', role: 'img', tabindex: spec.three ? '0' : null });
    lab.out = h('p', { class: 'eq-out', 'aria-live': 'off' });
    const sliders = {}, chips = {};
    const ctl = h('div', { class: 'eq-ctl' });
    Object.keys(spec.p || {}).forEach((k) => {
      const q = spec.p[k], inp = h('input', { type: 'range', min: q[1], max: q[2], step: q[3], value: lab.p[k], 'aria-label': String(q[0]).replace(/\$|\\/g, '') }), val = h('output', null);
      inp.addEventListener('input', () => { lab.p[k] = +inp.value; lab.touched(); lab.draw(); });
      sliders[k] = { inp, val, q };
      ctl.append(h('label', { class: 'eq-sl' }, h('span', { class: 'eq-sl-l' }, A.inline(q[0])), val, inp));
    });
    Object.keys(spec.o || {}).forEach((k) => {
      const q = spec.o[k], seg = h('div', { class: 'seg eq-seg', role: 'group', 'aria-label': String(q[0]).replace(/\$|\\/g, '') }, q[1].map(([v, t]) => h('button', { type: 'button', 'data-v': String(v), onclick: () => { lab.p[k] = v; lab.touched(); lab.sync(); lab.draw(); } }, A.inline(t))));
      chips[k] = seg; ctl.append(h('div', { class: 'eq-opt' }, q[0] ? h('span', { class: 'eq-sl-l' }, A.inline(q[0])) : null, seg));
    });
    const acts = h('div', { class: 'eq-acts' }, (spec.b || []).map(([t, f]) => h('button', { type: 'button', class: 'btn sm', onclick: () => { f(lab.p, lab.d, lab); lab.touched(); lab.sync(); lab.draw(); } }, t)),
      h('button', { type: 'button', class: 'btn ghost sm', onclick: () => { start(); lab.sync(); lab.draw(); } }, ic('redo'), 'Reset'));
    const badge = spec.three ? h('span', { class: 'eq-badge' }, ic('cube'), 'Drag to turn') : null;
    lab.stage = h('div', { class: 'eq-stage' + (spec.three ? ' three' : '') }, lab.cv, badge);
    host.replaceChildren(lab.stage, h('div', { class: 'eq-side' }, ctl, lab.out, opt.note ? h('p', { class: 'eq-hint eq-note' }, h('b', null, 'For this idea. '), A.inline(opt.note)) : null, spec.hint ? h('p', { class: 'eq-hint' }, h('b', null, 'Try it. '), A.inline(spec.hint)) : null, acts));
    host.classList.add('on'); host.classList.toggle('wide', !!spec.wide);
    lab.sync = () => {
      Object.keys(sliders).forEach((k) => { const s = sliders[k]; if (+s.inp.value !== lab.p[k]) s.inp.value = lab.p[k]; s.val.textContent = s.q[5] ? s.q[5](lab.p[k]) : fmt(lab.p[k], (String(s.q[3]).split('.')[1] || '').length); });
      Object.keys(chips).forEach((k) => [...chips[k].children].forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === String(lab.p[k])))));
    };
    lab.g = new G(lab);
    lab.touched = () => { if (lab.marked) return; lab.marked = true; if (A.mark) A.mark('g.' + lab.id, 2); };
    let queued = 0;
    lab.draw = () => { if (queued) return; queued = requestAnimationFrame(() => { queued = 0; lab.paint(); }); };
    lab.paint = () => {
      if (!lab.host.isConnected || !lab.stage.clientWidth) return; // not on the page (any more): nothing to draw
      const w = Math.max(200, Math.round(lab.stage.clientWidth)), full = spec.h || (spec.three ? 300 : 240), hh = Math.round(Math.min(full, Math.max(190, w * (spec.three ? 0.86 : 0.74)))), dpr = Math.min(2.5, window.devicePixelRatio || 1);
      if (lab.cv.width !== Math.round(w * dpr) || lab.cv.height !== Math.round(hh * dpr)) { lab.cv.width = Math.round(w * dpr); lab.cv.height = Math.round(hh * dpr); lab.cv.style.height = hh + 'px'; }
      lab.sync(); lab.g.begin(w, hh, dpr);
      let text = '';
      try { text = spec.draw(lab.g, lab.p, lab.d, lab) || ''; lab.g.end(); lab.failed = false; } catch (e) { lab.failed = true; text = 'This plot could not be drawn.'; if (window.console) console.error('plot ' + lab.id, e); }
      if (text !== lab.text) { lab.text = text; lab.out.replaceChildren(A.inline(text)); lab.cv.setAttribute('aria-label', (spec.name ? spec.name + '. ' : 'Interactive plot. ') + text.replace(/\*\*|\$|\\[a-z]+|[{}]/g, '')); }
      if (badge) badge.classList.toggle('gone', !!lab.turned);
      const touch = spec.three || spec.grab || lab.g.handles.some((hd) => !hd.zone) ? 'none' : 'pan-y'; if (lab.cv.style.touchAction !== touch) lab.cv.style.touchAction = touch;
    };
    /* pointer: drag a handle, or turn a 3D view; on plain curves the readout follows the pointer */
    const at = (e) => { const r = lab.cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const hit = (q, touch) => { let best = null, bd = touch ? 30 : 20; lab.g.handles.forEach((hd) => { if (hd.zone) { const z = hd.zone; if (q[0] >= z[0] && q[0] <= z[0] + z[2] && q[1] >= z[1] && q[1] <= z[1] + z[3] && !best) best = hd; return; } const dd = Math.hypot(hd.sx - q[0], hd.sy - q[1]); if (dd < bd) { bd = dd; best = hd; } }); return best; };
    const apply = (patch) => { if (!patch) return; Object.keys(patch).forEach((k) => { const q = (spec.p || {})[k]; let v = patch[k]; if (q && typeof v === 'number') { v = clamp(v, q[1], q[2]); v = Math.round(v / q[3]) * q[3]; v = +v.toFixed(6); } lab.p[k] = v; }); };
    const move = (hd, q) => {
      if (!hd || !hd.on) return;
      if (hd.raw) { apply(hd.on(q[0], q[1], lab.p, lab.d)); return; }
      if (hd.three) { const g = lab.g, R = g.v3.o; let x = hd.three.x, y = hd.three.y; for (let i = 0; i < 5; i++) { const z = clamp(hd.three.f(x, y), R.z[0], R.z[1]), r = g.inv3(q[0], q[1], z); x = clamp(r[0], R.x[0], R.x[1]); y = clamp(r[1], R.y[0], R.y[1]); } hd.three.x = x; hd.three.y = y; apply(hd.on(x, y, lab.p, lab.d)); return; }
      if (hd.fr) apply(hd.on(clamp(hd.fr.iX(q[0]), Math.min(hd.fr.x[0], hd.fr.x[1]), Math.max(hd.fr.x[0], hd.fr.x[1])), clamp(hd.fr.iY(q[1]), Math.min(hd.fr.y[0], hd.fr.y[1]), Math.max(hd.fr.y[0], hd.fr.y[1])), lab.p, lab.d)); else apply(hd.on(q[0], q[1], lab.p, lab.d));
    };
    lab.cv.addEventListener('pointerdown', (e) => {
      if (e.button) return; const q = at(e), hd = hit(q, e.pointerType === 'touch');
      if (hd) { lab.drag = { id: hd.id, kind: 'h', moved: false, q }; lab.hot = hd.id; if (hd.raw) { move(hd, q); lab.touched(); } }
      else if (spec.three) lab.drag = { kind: 'turn', q, yaw: lab.view.yaw, pitch: lab.view.pitch };
      else return;
      try { lab.cv.setPointerCapture(e.pointerId); } catch (er) { /* gone */ }
      lab.stage.classList.add('dragging'); e.preventDefault(); lab.draw();
    });
    lab.cv.addEventListener('pointermove', (e) => {
      const q = at(e), dg = lab.drag;
      if (dg && dg.kind === 'turn') { lab.view.yaw = dg.yaw + (q[0] - dg.q[0]) * 0.011; lab.view.pitch = clamp(dg.pitch + (q[1] - dg.q[1]) * 0.009, 0.16, 1.45); lab.turned = true; lab.touched(); lab.draw(); return; }
      if (dg) { const hd = lab.g.handles.find((x) => x.id === dg.id); if (Math.hypot(q[0] - dg.q[0], q[1] - dg.q[1]) > 2) dg.moved = true; if (hd && (dg.moved || hd.raw) && !hd.once) { move(hd, q); lab.touched(); } lab.draw(); return; }
      const hd = hit(q, false), was = lab.hot; lab.hot = hd ? hd.id : null; lab.cv.style.cursor = hd ? (hd.zone ? 'pointer' : 'grab') : spec.three ? 'grab' : '';
      const hv = lab.g.frames.some((f) => f.fns.length); if (hv) { lab.hover = q; lab.draw(); } else if (was !== lab.hot) lab.draw();
    });
    const up = (e) => { const dg = lab.drag; if (!dg) return; lab.drag = null; lab.stage.classList.remove('dragging'); if (dg.kind === 'h' && !dg.moved) { const hd = lab.g.handles.find((x) => x.id === dg.id); if (hd && hd.tap) { apply(hd.tap(lab.p, lab.d)); lab.touched(); } } lab.draw(); };
    lab.cv.addEventListener('pointerup', up); lab.cv.addEventListener('pointercancel', up);
    lab.cv.addEventListener('pointerleave', () => { if (lab.hover || lab.hot) { lab.hover = null; if (!lab.drag) lab.hot = null; lab.draw(); } });
    if (spec.three) lab.cv.addEventListener('keydown', (e) => { const k = e.key; if (!/^Arrow/.test(k)) return; e.preventDefault(); if (k === 'ArrowLeft') lab.view.yaw -= 0.12; if (k === 'ArrowRight') lab.view.yaw += 0.12; if (k === 'ArrowUp') lab.view.pitch = clamp(lab.view.pitch + 0.08, 0.16, 1.45); if (k === 'ArrowDown') lab.view.pitch = clamp(lab.view.pitch - 0.08, 0.16, 1.45); lab.turned = true; lab.draw(); });
    if (window.ResizeObserver) { lab.ro = new ResizeObserver(() => lab.draw()); lab.ro.observe(lab.stage); }
    LIVE.add(lab); lab.paint();
  }

  /* ---------- the registry and the page hooks ---------- */
  const L = window.EqLab = {
    M, fmt, ramp, diverge, rgb, hex, mix, nice, lib: {},
    add(id, spec) { spec.id = id; REG[id] = spec; },
    alias(id, target, preset, note) { if (REG[target] && !REG[target].alias && !REG[id]) REG[id] = { alias: target, preset: preset || null, note: note || '', id }; },
    target: (id) => (REG[id] && REG[id].alias) || id,
    has: (id) => !!REG[id],
    ids: () => Object.keys(REG),
    spec: (id) => { const r = REG[id]; return r && r.alias ? REG[r.alias] : r; },
    isAlias: (id) => !!(REG[id] && REG[id].alias),
    // the element to put under an equation. It builds the plot when it scrolls into view.
    el(id, opt) {
      const r = REG[id]; if (!r) return null; opt = opt || {};
      const spec = r.alias ? REG[r.alias] : r, preset = r.alias ? r.preset : null;
      const host = h('div', { class: 'eqlab' + (spec.three ? ' is3d' : '') + (opt.cls ? ' ' + opt.cls : ''), 'data-lab': id });
      const make = () => { if (host.lab) return; try { host.lab = new Lab(spec, host, { id, preset: Object.assign({}, preset, opt.preset), note: r.alias ? r.note : '' }); } catch (e) { host.replaceChildren(h('p', { class: 'small muted' }, 'This plot could not be drawn.')); if (window.console) console.error('plot ' + id, e); } };
      host.append(h('button', { type: 'button', class: 'eq-wait', onclick: make }, ic(spec.three ? 'cube' : 'chart'), spec.three ? 'Show the 3D plot' : 'Show the plot'));
      // "tap" keeps the plot folded until it is asked for (a Comfort setting, and the default on flashcards)
      const tap = opt.tap != null ? opt.tap : !!(A.opt && A.opt('plots', 'open') === 'tap');
      if (tap) return host;
      if (opt.now || !window.IntersectionObserver) { setTimeout(make, 0); return host; }
      const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); make(); } }, { rootMargin: '300px' });
      io.observe(host); return host;
    },
    live: LIVE
  };
  // plots follow the theme and the text size; plots that have left the page are let go
  const redraw = () => { PAL = null; LIVE.forEach((lab) => { if (!lab.host.isConnected) { if (lab.ro) lab.ro.disconnect(); LIVE.delete(lab); } else lab.draw(); }); };
  new MutationObserver(redraw).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-size', 'class'] });
  window.addEventListener('hashchange', () => setTimeout(redraw, 400));
})();
