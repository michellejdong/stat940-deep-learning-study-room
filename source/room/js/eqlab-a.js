/* Plots for the equations of chapters 1 to 5: networks, the perceptron and backpropagation, optimizers,
   regularization, dropout and batch normalization. */
(() => {
  'use strict';
  const L = window.EqLab, M = L.M, f = L.fmt, sig = M.sig, clamp = M.clamp;

  /* ---------- chapter 1 ---------- */
  L.add('intro:eq:network', {
    three: true, name: 'A network as a surface',
    hint: 'Raise $L$ from 1 to 4 and turn the surface. One layer gives smooth ridges, and every further layer folds them again.',
    p: { L: ['$L$ layers', 1, 4, 1, 2], W: ['units per layer', 2, 12, 1, 6], s: ['size of the weights', 0.5, 3, 0.1, 1.6] },
    x: { seed: 4 }, b: [['New weights', (p) => { p.seed++; }]],
    draw(g, p) {
      const r = M.rng(p.seed), big = Array.from({ length: 4 }, () => Array.from({ length: 12 }, () => ({ w: Array.from({ length: 12 }, () => r.n()), b: r.n() * 0.5 }))), v = Array.from({ length: 12 }, () => r.n());
      const net = (x, y) => { let z = [x, y]; for (let l = 0; l < p.L; l++) { const nin = z.length, k = p.s / Math.sqrt(nin), o = []; for (let j = 0; j < p.W; j++) { let a = big[l][j].b; for (let i = 0; i < nin; i++) a += k * big[l][j].w[i] * z[i]; o.push(Math.tanh(a)); } z = o; } let out = 0; for (let j = 0; j < p.W; j++) out += v[j] * z[j]; return out / Math.sqrt(p.W); };
      let lo = Infinity, hi = -Infinity; for (let i = 0; i <= 12; i++) for (let j = 0; j <= 12; j++) { const z = net(-2 + i / 3, -2 + j / 3); lo = Math.min(lo, z); hi = Math.max(hi, z); }
      const pad = (hi - lo) * 0.08 + 0.02;
      g.view3({ x: [-2, 2], y: [-2, 2], z: [lo - pad, hi + pad], xl: 'x\u2081', yl: 'x\u2082', zl: 'f(x)' }).surf(net, { n: 30 });
      const n = 3 * p.W + (p.L - 1) * (p.W + 1) * p.W + p.W;
      return 'A network with **' + p.L + '** ' + (p.L === 1 ? 'layer' : 'layers') + ' of ' + p.W + ' tanh units has **' + n + '** weights. Over this square its output runs from ' + f(lo) + ' to ' + f(hi) + '.';
    }
  });

  L.add('intro:eq:sigmoid', {
    name: 'The sigmoid and its slope',
    hint: 'Drag the point along the curve. The slope is largest in the middle and dies away on both sides: a saturated unit passes almost no gradient.',
    p: { a: ['$a$ input', -6, 6, 0.1, 1] },
    draw(g, p) {
      const s = sig(p.a), d = s * (1 - s);
      g.frame({ x: [-6, 6], y: [-0.08, 1.08], xl: 'a', xn: 'a' }).fn(sig, { c: 0, name: '\u03C3(a)', w: 2.5 }).fn((a) => sig(a) * (1 - sig(a)), { c: 1, name: '\u03C3\u2032(a)' });
      g.path([[p.a - 1.6, s - 1.6 * d], [p.a + 1.6, s + 1.6 * d]], { c: 'ink2', w: 1.5, dash: [4, 4] }).vline(p.a, { al: 0.5 }).dot(p.a, d, { c: 1 }).handle('a', p.a, s, { c: 0, on: (x) => ({ a: x }) });
      g.legend([[0, '\u03C3(a)'], [1, '\u03C3\u2032(a) = \u03C3(1 \u2212 \u03C3)'], ['ink2', 'tangent', true]], { at: 'left' });
      return '$\\sigma(a)$ = **' + f(s, 3) + '** and the slope is ' + f(s, 3) + ' \u00D7 ' + f(1 - s, 3) + ' = **' + f(d, 3) + '**' + (d < 0.02 ? '. The unit is saturated: almost no gradient passes.' : d > 0.24 ? '. That is close to the largest slope the sigmoid has, 0.25.' : '.');
    }
  });

  L.add('intro:eq:erm', {
    name: 'Empirical risk', grab: true, wide: true,
    hint: 'Drag $\\theta$ on the right to the lowest risk. Then drag a data point on the left and watch the whole risk curve move.',
    p: { th: ['$\\theta$ slope', -1, 2, 0.01, 0.1] },
    init: () => ({ pts: [[-2.4, -1.5], [-1.6, -1.4], [-0.8, -0.2], [0, 0.35], [0.9, 0.4], [1.7, 1.5], [2.5, 1.3]] }),
    draw(g, p, d) {
      const risk = (t) => M.mean(d.pts.map((q) => (t * q[0] - q[1]) * (t * q[0] - q[1]))), best = M.sum(d.pts.map((q) => q[0] * q[1])) / (M.sum(d.pts.map((q) => q[0] * q[0])) || 1), split = 0.54;
      g.frame({ box: [0, 0, split, 1], x: [-3, 3], y: [-2.5, 2.5], xl: 'x', title: 'data and the fit \u03B8x' });
      d.pts.forEach((q) => g.seg(q[0], q[1], q[0], p.th * q[0], { c: 1, w: 2, al: 0.85 }));
      g.fn((x) => p.th * x, { c: 0, w: 2.5 });
      d.pts.forEach((q, i) => g.handle('p' + i, q[0], q[1], { c: 'ink', r: 5.5, on: (x, y) => { q[0] = x; q[1] = y; } }));
      const top = Math.max(1.2, risk(-1), risk(2)) * 1.05;
      g.frame({ box: [split, 0, 1, 1], x: [-1, 2], y: [0, top], xl: '\u03B8', xn: '\u03B8', title: 'empirical risk R(\u03B8)' }).fn(risk, { c: 1, w: 2.5, name: 'R(\u03B8)' }).vline(best, { c: 'good', al: 0.9 }).handle('th', p.th, risk(p.th), { c: 0, on: (x) => ({ th: x }) });
      return 'Risk at $\\theta$ = ' + f(p.th) + ': **' + f(risk(p.th), 3) + '**, the mean of the squared orange gaps. The minimizer (green line) is $\\hat\\theta$ = **' + f(best) + '** with risk ' + f(risk(best), 3) + '.';
    }
  });

  /* ---------- chapter 2 ---------- */
  L.add('backprop:eq:perceptron', {
    name: 'The perceptron update', grab: true, h: 290,
    hint: 'Step through the updates one at a time. Drag a point across the line and see which updates it causes. Then change $\\eta$: starting from $w = 0$ it only changes the length of $w$, never the line.',
    p: { k: ['updates done', 0, 30, 1, 3], eta: ['$\\eta$ step size', 0.1, 2, 0.1, 1] },
    init: () => ({ pts: [[-1.8, 1.6, 1], [-0.6, 1.8, 1], [0.6, 1.4, 1], [1.8, 1.7, 1], [2.6, 1.1, 1], [-2.3, 0.3, -1], [-1, 0.5, -1], [0.3, 0.1, -1], [1.5, 0.4, -1], [2.5, -0.2, -1]] }),
    draw(g, p, d) {
      // w = (w1, w2, bias), on inputs with a constant 1 appended; the points are visited in order, round after round
      let w = [0, 0, 0], done = 0, last = null, idx = 0, quiet = 0; const n = d.pts.length, mar = (q) => q[2] * (w[0] * q[0] + w[1] * q[1] + w[2]);
      while (done < p.k && quiet < n) { const q = d.pts[idx % n]; if (mar(q) <= 0) { w = [w[0] + p.eta * q[2] * q[0], w[1] + p.eta * q[2] * q[1], w[2] + p.eta * q[2]]; done++; last = idx % n; quiet = 0; } else quiet++; idx++; }
      let next = null; for (let j = 0; j < n; j++) if (mar(d.pts[(idx + j) % n]) <= 0) { next = (idx + j) % n; break; }
      const wrong = d.pts.filter((q) => mar(q) <= 0).length, nn = Math.hypot(w[0], w[1]), P = g.pix();
      g.frame({ x: [-3.2, 3.2], y: [-1.5, 3], equal: true, xl: 'x\u2081', yl: 'x\u2082' });
      if (nn > 1e-9) { // the line w.x + b = 0, and the side the perceptron calls +1
        const cx = -w[2] * w[0] / (nn * nn), cy = -w[2] * w[1] / (nn * nn), tx = -w[1] / nn, ty = w[0] / nn;
        g.path([[cx - 9 * tx, cy - 9 * ty], [cx + 9 * tx, cy + 9 * ty]], { c: 'ink', w: 2.2 }).seg(cx, cy, cx + w[0] / nn, cy + w[1] / nn, { c: 'ink', w: 2, arrow: true }).text(cx + 1.25 * w[0] / nn, cy + 1.25 * w[1] / nn, 'w', { bold: true, size: 13 });
      }
      d.pts.forEach((q, i) => { if (i === next) P.circle(g.fr.X(q[0]), g.fr.Y(q[1]), 13, { c: 'bad', w: 2.5 }); if (i === last) P.circle(g.fr.X(q[0]), g.fr.Y(q[1]), 10.5, { c: 'gold', w: 2.5 }); g.handle('p' + i, q[0], q[1], { c: q[2] > 0 ? 0 : 1, r: 6, on: (x, y) => { q[0] = x; q[1] = y; } }); });
      g.legend([[0, 'class +1'], [1, 'class \u22121']], { at: 'left' });
      const ups = (k) => k + (k === 1 ? ' update' : ' updates');
      return (done < p.k ? 'Converged after **' + ups(done) + '**: every point is on its own side, so nothing changes any more.' : 'After **' + ups(done) + '**, **' + wrong + '** of ' + n + ' points are on the wrong side' + (next == null ? '.' : '. The red ring marks the point that causes the next update.')) + ' $w$ = (' + f(w[0], 1) + ', ' + f(w[1], 1) + '), bias ' + f(w[2], 1) + '.';
    }
  });

  L.add('backprop:eq:backprop', {
    name: 'Backpropagation along a chain', h: 310, wide: true,
    hint: 'Make $w_2$ large. The middle unit saturates, its slope goes to zero, and the gradient of $w_1$ dies although $w_1$ itself did not change.',
    p: { w1: ['$w_1$', -4, 4, 0.1, 1.2], w2: ['$w_2$', -8, 8, 0.1, 1.5], w3: ['$w_3$', -4, 4, 0.1, 2], y: ['$y$ target', -2, 2, 0.1, 0.5] },
    draw(g, p) {
      const x = 1, z1 = sig(p.w1 * x), z2 = sig(p.w2 * z1), yh = p.w3 * z2, loss = 0.5 * (yh - p.y) * (yh - p.y);
      const d3 = yh - p.y, k2 = z2 * (1 - z2) * p.w3, d2 = k2 * d3, k1 = z1 * (1 - z1) * p.w2, d1 = k1 * d2, gr = [d1 * x, d2 * z1, d3 * z2];
      const P = g.pix(), W = g.w, H = g.h, X = [0.1, 0.36, 0.62, 0.88].map((t) => t * W), bw = Math.min(74, W * 0.17), y1 = H * 0.14, y2 = H * 0.4;
      const node = (cx, cy, top, val, col) => { P.box(cx - bw / 2, cy - 19, bw, 38, { fill: 'surface2', c: col == null ? 'line2' : col, round: 10 }); P.text(cx, cy - 8, top, { size: 11, c: 'ink2', halo: false }); P.text(cx, cy + 8, val, { size: 12.5, bold: true, halo: false }); };
      for (let i = 0; i < 3; i++) { P.line(X[i] + bw / 2 + 3, y1, X[i + 1] - bw / 2 - 5, y1, { c: 'ink2', w: 1.6, arrow: true }); P.text((X[i] + X[i + 1]) / 2, y1 - 12, 'w' + '\u2081\u2082\u2083'[i] + (i < 2 ? ', \u03C3' : ''), { size: 11.5 }); }
      ['x', 'z\u2081', 'z\u2082', '\u0177'].forEach((s, i) => node(X[i], y1, s, f([x, z1, z2, yh][i], 3)));
      [k1, k2].forEach((k, i) => { P.line(X[i + 2] - bw / 2 - 3, y2, X[i + 1] + bw / 2 + 5, y2, { c: 1, w: 1.8, arrow: true }); P.text((X[i + 1] + X[i + 2]) / 2, y2 + 31, '\u00D7 ' + f(k, 3), { size: 11.5, c: 'ink2' }); });
      ['\u03B4\u2081', '\u03B4\u2082', '\u03B4\u2083'].forEach((s, i) => node(X[i + 1], y2, s, f([d1, d2, d3][i], 3), 1));
      P.text(X[0], y2, 'errors flow back', { size: 11.5, c: 'ink2' });
      const m = Math.max(0.05, Math.abs(gr[0]), Math.abs(gr[1]), Math.abs(gr[2])) * 1.3;
      g.frame({ box: [0, 0.55, 1, 1], x: [0, 3], y: [-m, m], cats: ['\u2202\u2113/\u2202w\u2081', '\u2202\u2113/\u2202w\u2082', '\u2202\u2113/\u2202w\u2083'], yl: 'gradient' }).bars(gr, { c: (v) => (v >= 0 ? 0 : 1), val: (v) => f(v, 3), gap: 0.5 });
      return 'Loss $\\tfrac12(\\hat y - y)^2$ = **' + f(loss, 3) + '**. Going back, the error is multiplied by $w_3\\,\\sigma\'$ = ' + f(k2, 3) + ' and then by $w_2\\,\\sigma\'$ = ' + f(k1, 3) + ', so $\\delta_1$ is **' + f(Math.abs(k1 * k2), 3) + '** times the error at the output.';
    }
  });

  /* ---------- chapter 3 ---------- */
  L.add('optim:eq:gdstable', {
    three: true, name: 'Gradient descent on a quadratic bowl',
    hint: 'Push $\\eta\\lambda_{\\max}$ past 2 and the path climbs out of the bowl. Bring it back, raise $\\kappa$, and see how slowly the flat direction moves when the step is safe. You can drag the starting point.',
    p: { kap: ['$\\kappa$ condition number', 1, 20, 0.5, 6], r: ['$\\eta\\,\\lambda_{\\max}$', 0.05, 2.2, 0.01, 1.2], k: ['steps', 0, 40, 1, 14] },
    x: { sx: -1.7, sy: 1.5 },
    draw(g, p) {
      const l1 = 1, l2 = p.kap, eta = p.r / l2, Q = (x, y) => 0.5 * (l1 * x * x + l2 * y * y), zmax = Q(2, 2);
      g.view3({ x: [-2, 2], y: [-2, 2], z: [0, zmax], xl: 'w\u2081 (flat)', yl: 'w\u2082 (steep)', zl: 'Q(w)' }).surf(Q, { n: 26 });
      const pts = [[p.sx, p.sy, Q(p.sx, p.sy)]]; let x = p.sx, y = p.sy, out = false;
      for (let i = 0; i < p.k; i++) { x -= eta * l1 * x; y -= eta * l2 * y; if (Math.abs(y) > 2 || Math.abs(x) > 2) { out = true; pts.push([clamp(x, -2, 2), clamp(y, -2, 2), Math.min(zmax, Q(x, y))]); break; } pts.push([x, y, Q(x, y)]); }
      g.path3(pts, { c: 'ink', dots: 2.6 }); if (!out) g.dot3(x, y, Q(x, y), { c: 'good', r: 4.5 });
      g.handle3('s', p.sx, p.sy, Q, { c: 'accent', on: (a, b) => ({ sx: a, sy: b }) });
      const f1 = Math.abs(1 - eta * l1), f2 = Math.abs(1 - eta * l2);
      return 'Each step multiplies the flat coordinate by **' + f(f1, 3) + '** and the steep one by **' + f(f2, 3) + '**. ' + (f2 >= 1 ? 'The steep factor is not below 1, so **the iterates do not converge**.' : 'Both are below 1, so the error shrinks by ' + f(Math.max(f1, f2), 3) + ' a step.') + ' The best rate for this bowl is ' + f((p.kap - 1) / (p.kap + 1), 3) + ', at $\\eta\\lambda_{\\max}$ = ' + f(2 * l2 / (l1 + l2), 2) + '.';
    }
  });

  L.add('optim:eq:momentum', {
    name: 'Momentum in a ravine', grab: true,
    hint: 'Set $\\beta$ to 0 and the two paths agree. Raise it: the steps along the floor of the ravine add up and the path arrives sooner. Past about 0.8 it overshoots and circles. You can drag the starting point.',
    p: { beta: ['$\\beta$ momentum', 0, 0.95, 0.01, 0.6], eta: ['$\\eta$ step size', 0.005, 0.16, 0.005, 0.1], k: ['steps', 0, 60, 1, 25] },
    x: { sx: -2.5, sy: 1.2 },
    draw(g, p) {
      const kap = 12, Q = (x, y) => 0.5 * (x * x + kap * y * y), inside = (q) => Math.abs(q[0]) <= 3 && Math.abs(q[1]) <= 1.6;
      g.frame({ x: [-3, 3], y: [-1.6, 1.6], xl: 'w\u2081', yl: 'w\u2082' }).contour(Q, [0.1, 0.5, 1.2, 2.5, 4.5, 7, 10, 14], { c: 'line2', w: 1.3 });
      const run = (beta) => { let x = p.sx, y = p.sy, vx = 0, vy = 0; const pts = [[x, y]]; for (let i = 0; i < p.k; i++) { vx = beta * vx - p.eta * x; vy = beta * vy - p.eta * kap * y; x += vx; y += vy; pts.push([x, y]); if (Math.abs(x) > 50 || Math.abs(y) > 50) break; } return pts; };
      const a = run(0), b = run(p.beta), far = (q) => Math.hypot(q[0], q[1]);
      g.path(a, { c: 1, w: 1.8, dash: [5, 4] }).path(b, { c: 0, w: 2.4 });
      a.filter(inside).forEach((q) => g.dot(q[0], q[1], { c: 1, r: 2.2, ring: false })); b.filter(inside).forEach((q) => g.dot(q[0], q[1], { c: 0, r: 2.6, ring: false }));
      g.dot(0, 0, { c: 'good', r: 5 }).handle('s', p.sx, p.sy, { c: 'accent', on: (x, y) => ({ sx: x, sy: y }) }).legend([[0, 'with momentum'], [1, 'plain gradient descent', true]]);
      const lim = 2 * (1 + p.beta);
      return 'After ' + p.k + ' steps the distance to the minimum is **' + f(far(b[b.length - 1]), 3) + '** with momentum and **' + f(far(a[a.length - 1]), 3) + '** without. Here $\\eta\\lambda_{\\max}$ = ' + f(p.eta * kap) + '; plain descent is stable below 2 and momentum below $2(1+\\beta)$ = ' + f(lim) + '.';
    }
  });

  L.add('optim:eq:adam', {
    name: 'What Adam does with a noisy gradient', h: 310, wide: true,
    hint: 'Raise the noise. The mean $\\hat m$ stays near the true gradient while $\\sqrt{\\hat s}$ grows, so the step shrinks: Adam moves by the ratio of signal to noise.',
    p: { b1: ['$\\beta_1$', 0, 0.99, 0.01, 0.9], b2: ['$\\beta_2$', 0.9, 0.999, 0.001, 0.99, (v) => v.toFixed(3)], sd: ['gradient noise', 0, 3, 0.1, 1] },
    x: { seed: 1 }, b: [['New noise', (p) => { p.seed++; }]],
    draw(g, p) {
      const r = M.rng(p.seed), T = 80, gs = [], mh = [], sh = [], st = []; let m = 0, s = 0;
      for (let t = 1; t <= T; t++) { const mu = t <= 40 ? 1 : -0.4, gt = mu + p.sd * r.n(); m = p.b1 * m + (1 - p.b1) * gt; s = p.b2 * s + (1 - p.b2) * gt * gt; const a = m / (1 - Math.pow(p.b1, t)), b = Math.sqrt(s / (1 - Math.pow(p.b2, t))); gs.push([t, gt]); mh.push([t, a]); sh.push([t, b]); st.push([t, a / (b + 1e-8)]); }
      const top = Math.max(2.5, 1 + 2.6 * p.sd);
      g.frame({ box: [0, 0, 1, 0.6], x: [0, T], y: [-top, top], title: 'the gradient, its running mean and its running size' }).path(gs, { c: 'ink2', w: 1, al: 0.6 }).path([[1, 1], [40, 1], [40, -0.4], [80, -0.4]], { c: 'good', w: 1.5, dash: [4, 4] }).path(sh, { c: 1 }).path(mh, { c: 0, w: 2.4 }).legend([[0, 'mean m\u0302'], [1, 'size \u221A\u015D'], ['good', 'true gradient', true]]);
      g.frame({ box: [0, 0.58, 1, 1], x: [0, T], y: [-1.15, 1.15], xl: 'step t', title: 'Adam step \u00F7 \u03B7 = m\u0302 / \u221A\u015D' }).path(st, { c: 2, w: 2.4 });
      const avg = M.mean(st.slice(10, 40).map((q) => Math.abs(q[1])));
      return 'Between steps 10 and 40 the step is on average **' + f(avg, 2) + '** of $\\eta$. Without noise it is exactly $\\eta$; with noise ' + f(p.sd, 1) + ' against a true gradient of 1 it is smaller, because $\\sqrt{\\hat s}$ measures signal and noise together.';
    }
  });

  L.add('optim:eq:sure', {
    name: 'Stein\'s estimate against the true risk',
    hint: 'The orange curve needs the truth; the blue one is computed from the data alone. Raise the noise and check that their lowest points still sit together.',
    p: { sd: ['$\\sigma$ noise', 0.2, 2, 0.05, 1], n: ['$n$ observations', 10, 200, 10, 60], ll: ['$\\lambda$ shrinkage', -2, 2, 0.05, -0.5, (v) => f(Math.pow(10, v))] },
    x: { seed: 2 }, b: [['New sample', (p) => { p.seed++; }]],
    draw(g, p) {
      // the estimate shrinks every observation toward zero: yhat = y / (1 + lambda), so tr(S) = n / (1 + lambda)
      const r = M.rng(77), mu = Array.from({ length: 200 }, () => 1.2 * r.n()).slice(0, p.n), r2 = M.rng(p.seed + 100), y = mu.map((m) => m + p.sd * r2.n());
      const yy = M.sum(y.map((v) => v * v)), mm = M.sum(mu.map((v) => v * v)), n = p.n, s2 = p.sd * p.sd;
      const err = (l) => Math.pow(l / (1 + l), 2) * yy / n, sure = (l) => err(l) - s2 + 2 * s2 / (1 + l), risk = (l) => (Math.pow(l / (1 + l), 2) * mm + n * s2 / Math.pow(1 + l, 2)) / n;
      const lam = Math.pow(10, p.ll), grid = M.lin(200, -2, 2).map((e) => Math.pow(10, e)), arg = (fn) => grid.reduce((b, l) => (fn(l) < fn(b) ? l : b), grid[0]), ls = arg(sure), lr = arg(risk);
      const top = Math.max(risk(0.01), risk(100), sure(0.01), sure(100)) * 1.12, bot = Math.min(0, ...grid.map(sure));
      g.frame({ x: [0.01, 100], y: [bot, top], logx: true, xl: '\u03BB (more shrinkage \u2192)', xn: '\u03BB' }).fn(err, { c: 'ink2', w: 1.6, dash: [5, 4], name: 'training error' }).fn(risk, { c: 1, w: 2.4, name: 'true risk' }).fn(sure, { c: 0, w: 2.4, name: 'SURE' });
      g.dot(lr, risk(lr), { c: 1, r: 5 }).dot(ls, sure(ls), { c: 0, r: 5 }).handle('l', lam, sure(lam), { c: 0, on: (x) => ({ ll: Math.log10(x) }) }).legend([[0, 'SURE (from the data)'], [1, 'true risk'], ['ink2', 'training error', true]], { at: 'left' });
      return 'At $\\lambda$ = ' + f(lam) + ', per observation: training error ' + f(err(lam), 3) + ', SURE **' + f(sure(lam), 3) + '**, true risk **' + f(risk(lam), 3) + '**. SURE is lowest at $\\lambda$ = ' + f(ls) + ' and the true risk at ' + f(lr) + '.';
    }
  });

  /* ---------- chapter 4 ---------- */
  L.add('regular:eq:weightdecay', {
    name: 'Weight decay pulls the minimum toward zero', grab: true,
    hint: 'Raise $\\alpha$ and follow the black point from the unpenalized minimum $w^*$ to the origin. It gives up the flat direction first. You can drag $w^*$.',
    p: { al: ['$\\alpha$ decay', 0, 8, 0.05, 1] },
    x: { ax: 1.9, ay: 1.3 },
    draw(g, p) {
      const h1 = 0.5, h2 = 4, J = (x, y) => 0.5 * (h1 * (x - p.ax) * (x - p.ax) + h2 * (y - p.ay) * (y - p.ay));
      g.frame({ x: [-1, 3], y: [-1, 2.2], equal: true, xl: 'w\u2081 (flat direction of J)', yl: 'w\u2082 (steep)' }).contour(J, [0.05, 0.25, 0.6, 1.2, 2, 3.2], { c: 0, w: 1.4, al: 0.85 });
      [0.5, 1, 1.5, 2, 2.5].forEach((R) => g.path(M.lin(73, 0, M.TAU).map((t) => [R * Math.cos(t), R * Math.sin(t)]), { c: 1, w: 1.1, al: 0.7, dash: [3, 4] }));
      const sol = (a) => [h1 * p.ax / (h1 + a), h2 * p.ay / (h2 + a)], w = sol(p.al);
      g.path([[p.ax, p.ay]].concat(M.lin(120, -2.5, 2.5).map((e) => sol(Math.pow(10, e)))), { c: 'ink', w: 2 }).dot(0, 0, { c: 1, r: 4 }).dot(w[0], w[1], { c: 'ink', r: 6 }).handle('a', p.ax, p.ay, { c: 0, on: (x, y) => ({ ax: x, ay: y }), label: 'w*' });
      g.legend([[0, 'levels of J'], [1, 'levels of \u2016w\u2016\u00B2', true], ['ink', 'the minimizer as \u03B1 grows']], { at: 'left', v: 'bottom' });
      return 'With $\\alpha$ = ' + f(p.al) + ' the minimizer is (**' + f(w[0]) + '**, **' + f(w[1]) + '**). The flat coordinate keeps ' + f(100 * h1 / (h1 + p.al), 0) + '% of its size and the steep one ' + f(100 * h2 / (h2 + p.al), 0) + '%: each is multiplied by $\\lambda_i / (\\lambda_i + \\alpha)$.';
    }
  });

  L.add('regular:eq:noise', {
    name: 'Input noise is a penalty on the slope', wide: true,
    hint: 'Drag the point to a steep part of the curve, then to a flat part: the same noise costs much more where the function is steep. Then lower $\\nu$ and watch the two bars meet.',
    p: { x: ['$x$ input', -3, 3, 0.05, 0.4], nu: ['$\\nu$ size of the noise', 0, 1, 0.01, 0.25] },
    draw(g, p) {
      // the target is the value of the curve itself, so (f(x) - y)^2 = 0 and the whole expected loss comes from the noise
      const fn = (x) => Math.sin(1.6 * x) + 0.25 * x, df = (x) => 1.6 * Math.cos(1.6 * x) + 0.25, y = fn(p.x);
      let ex = 0, ws = 0; for (let i = -60; i <= 60; i++) { const z = i / 15, w = Math.exp(-0.5 * z * z); ex += w * Math.pow(fn(p.x + p.nu * z) - y, 2); ws += w; } ex /= ws;
      const slope = df(p.x), ap = p.nu * p.nu * slope * slope, split = 0.66;
      g.frame({ box: [0, 0, split, 1], x: [-3, 3], y: [-2, 2], xl: 'x', xn: 'x' }).band(() => 2, () => -2, { from: p.x - p.nu, to: p.x + p.nu, c: 1, al: 0.16 }).fn(fn, { c: 0, w: 2.4, name: 'f(x)' });
      g.path([[p.x - 1, y - slope], [p.x + 1, y + slope]], { c: 'ink2', w: 1.5, dash: [4, 4] }).handle('x', p.x, y, { c: 0, on: (x) => ({ x }) });
      g.text(p.x, -2, 'x \u00B1 \u03BD', { dy: -10, size: 11.5, c: 'ink2' });
      g.frame({ box: [split, 0, 1, 1], x: [0, 2], y: [0, Math.max(0.12, ex, ap) * 1.25], cats: ['exact', 'formula'], title: 'expected loss' }).bars([ex, ap], { c: (v, i) => (i ? 1 : 0), val: (v) => f(v, 3), gap: 0.4 });
      return 'Here the target is $y = f(x)$, so without noise the loss is 0. The slope is ' + f(slope) + '. With noise of size ' + f(p.nu) + ' the expected loss is **' + f(ex, 3) + '** exactly and $\\nu^2 f\'(x)^2$ = **' + f(ap, 3) + '** by the formula, which keeps only the first-order term' + (Math.abs(ex - ap) > 0.25 * Math.max(ex, ap, 1e-9) && p.nu > 0 ? ': here the curve bends inside the orange band, so the two differ.' : '.');
    }
  });

  L.add('regular:eq:earlystop', {
    name: 'Early stopping against weight decay',
    hint: 'Move $\\tau$ and $\\eta$: both curves switch from 0 to 1 around the same curvature, $\\lambda = \\alpha$. Stopping after $\\tau$ steps keeps about the directions that a decay of $1/(\\tau\\eta)$ keeps.',
    p: { tau: ['$\\tau$ steps before stopping', 1, 200, 1, 25], eta: ['$\\eta$ step size', 0.01, 0.2, 0.01, 0.1] },
    draw(g, p) {
      const al = 1 / (p.tau * p.eta), ridge = (l) => l / (l + al), stop = (l) => 1 - Math.pow(1 - p.eta * l, p.tau);
      g.frame({ x: [0.01, 5], y: [0, 1.08], logx: true, xl: 'curvature \u03BB of a direction', xn: '\u03BB', yl: 'share of w* that is kept' }).fn(ridge, { c: 1, w: 2.4, name: 'weight decay' }).fn(stop, { c: 0, w: 2.4, name: 'early stopping' });
      if (al >= 0.01 && al <= 5) g.vline(al, { c: 'ink2' }).text(al, 1.08, '\u03BB = \u03B1', { dy: 9, size: 11 });
      g.legend([[0, 'early stopping: 1 \u2212 (1 \u2212 \u03B7\u03BB)^\u03C4'], [1, 'weight decay: \u03BB / (\u03BB + \u03B1)']], { at: 'left' });
      let worst = 0; M.lin(200, -2, Math.log10(5)).forEach((e) => { const l = Math.pow(10, e); worst = Math.max(worst, Math.abs(ridge(l) - stop(l))); });
      return 'Stopping after ' + p.tau + ' steps of size ' + f(p.eta) + ' acts like weight decay with $\\alpha \\approx 1/(\\tau\\eta)$ = **' + f(al, 3) + '**. Directions with curvature well above $\\alpha$ are learned and much flatter ones are left near zero. The match is approximate: in between the curves differ by up to ' + f(worst, 2) + '.';
    }
  });

  L.add('regular:eq:ensemble', {
    name: 'How much an average of k models helps',
    hint: 'Set the correlation to 0 and the error falls like $1/k$. Raise it: the curve flattens at $c$, the part of the error that all the models share.',
    p: { rho: ['correlation $c/v$', 0, 1, 0.01, 0.3], k: ['$k$ models', 1, 30, 1, 5] },
    draw(g, p) {
      const v = 1, c = p.rho * v, e = (k) => v / k + (k - 1) / k * c;
      g.frame({ x: [1, 30], y: [0, 1.08], xl: 'number of models k', xn: 'k', yl: 'expected squared error' }).fn((k) => v / k, { c: 'ink2', w: 1.5, dash: [5, 4], name: 'independent models' }).fn(e, { c: 0, w: 2.5, name: 'this ensemble' }).hline(c, { c: 1 }).text(30, c, 'c = ' + f(c), { a: 'right', dy: 10, dx: -4, size: 11.5 });
      g.handle('k', p.k, e(p.k), { c: 0, on: (x) => ({ k: x }) }).legend([[0, 'v/k + (k \u2212 1)c/k'], ['ink2', 'v/k, no correlation', true]]);
      return 'With **' + p.k + '** ' + (p.k === 1 ? 'model' : 'models') + ' the error of the average is **' + f(e(p.k), 3) + '**, against ' + f(v, 0) + ' for one model alone. No number of models gets below $c$ = ' + f(c) + '.';
    }
  });

  /* ---------- chapter 5 ---------- */
  L.add('dropout:eq:dropoutridge', {
    name: 'Dropout on a linear model is a ridge penalty',
    hint: 'Lower the keep probability $p$: the purple penalty grows and the coefficient $p\\,w$ used at test time shrinks, as in ridge regression. Then press "New masks" a few times and watch the dots scatter around the black curve.',
    p: { p: ['$p$ keep probability', 0.1, 1, 0.01, 0.6], m: ['random masks averaged', 5, 400, 5, 40] },
    x: { seed: 1 }, b: [['New masks', (p) => { p.seed++; }]],
    draw(g, p) {
      const rd = M.rng(5), xs = Array.from({ length: 12 }, () => 0.4 + 1.2 * rd()), ys = xs.map((x) => 1.3 * x + 0.25 * rd.n()), n = xs.length, sxx = M.sum(xs.map((x) => x * x)), sxy = M.sum(xs.map((x, i) => x * ys[i]));
      const fit = (w) => M.sum(xs.map((x, i) => Math.pow(ys[i] - p.p * x * w, 2))) / n, pen = (w) => p.p * (1 - p.p) * w * w * sxx / n, tot = (w) => fit(w) + pen(w);
      const r = M.rng(p.seed + 40), masks = Array.from({ length: p.m }, () => xs.map(() => (r() < p.p ? 1 : 0))), mc = (w) => M.mean(masks.map((mk) => M.sum(xs.map((x, i) => Math.pow(ys[i] - mk[i] * x * w, 2))) / n));
      const wb = sxy / sxx;
      g.frame({ x: [0, 4], y: [0, Math.max(tot(0), tot(4)) * 1.05], xl: 'weight w', xn: 'w', yl: 'expected loss' }).fn(fit, { c: 0, w: 1.8, name: 'fit term' }).fn(pen, { c: 2, w: 1.8, name: 'penalty' }).fn(tot, { c: 'ink', w: 2.6, name: 'fit + penalty' });
      M.lin(13, 0, 4).forEach((w) => g.dot(w, mc(w), { c: 1, r: 4 })); g.vline(wb, { c: 'good' });
      g.legend([['ink', 'fit + penalty (the formula)'], [1, 'average over ' + p.m + ' masks'], [0, 'fit \u2016y \u2212 pXw\u2016\u00B2'], [2, 'penalty p(1 \u2212 p) w\u00B2 \u03A3x\u00B2']], { at: 'left' });
      return 'The curve is lowest at $w$ = ' + f(wb) + ' (green line), so the model used at test time has the coefficient $p\\,w$ = **' + f(p.p * wb) + '**: least squares (' + f(wb) + ') shrunk by the factor $p$, which is what a ridge penalty does. The orange dots are averages over ' + p.m + ' random masks.';
    }
  });

  L.add('dropout:eq:batchnorm', {
    name: 'Batch normalization', h: 250,
    hint: 'Change the mean and the spread of what comes in: the blue output does not move. Only $\\gamma$ and $\\beta$ decide where it sits.',
    p: { mu: ['mean of the inputs', -4, 4, 0.1, 2.5], sd: ['spread of the inputs', 0.3, 3, 0.1, 1.8], ga: ['$\\gamma$ scale', 0.3, 3, 0.1, 1], be: ['$\\beta$ shift', -3, 3, 0.1, 0] },
    x: { seed: 3 }, b: [['New batch', (p) => { p.seed++; }]],
    draw(g, p) {
      const r = M.rng(p.seed), x = Array.from({ length: 64 }, () => p.mu + p.sd * r.n()), mb = M.mean(x), vb = M.mean(x.map((v) => (v - mb) * (v - mb))), y = x.map((v) => p.ga * (v - mb) / Math.sqrt(vb + 1e-5) + p.be), my = M.mean(y);
      g.frame({ x: [-8, 8], y: [0, 1.3], xl: 'value of the unit', yl: 'density' }).hist(x, { c: 1, n: 32 }).hist(y, { c: 0, n: 32 }).vline(mb, { c: 1 }).vline(p.be, { c: 0 }).legend([[1, 'inputs x, a batch of 64'], [0, 'outputs y = \u03B3x\u0302 + \u03B2']]);
      return 'Batch statistics: $\\mu_B$ = ' + f(mb) + ' and $\\sigma_B$ = ' + f(Math.sqrt(vb)) + '. After normalization the outputs have mean **' + f(Math.round(my * 1e6) / 1e6) + '** and spread **' + f(Math.sqrt(M.mean(y.map((v) => (v - my) * (v - my))))) + '**: exactly $\\beta$ and $\\gamma$, whatever came in.';
    }
  });
})();
