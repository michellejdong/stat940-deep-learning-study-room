/* Plots for the equations of chapters 16 to 20: adversarial networks, diffusion, graphs and learning theory. */
(() => {
  'use strict';
  const L = window.EqLab, M = L.M, f = L.fmt, sig = M.sig, clamp = M.clamp;
  const pct = (v) => Math.round(100 * v) + '%', int = (v) => Math.round(v).toLocaleString('en-US'), sup = (n) => String(n).replace(/[-0-9]/g, (ch) => '\u207B\u2070\u00B9\u00B2\u00B3\u2074\u2075\u2076\u2077\u2078\u2079'['-0123456789'.indexOf(ch)]);

  /* ---------- chapter 16 ---------- */
  L.add('gan:eq:gan', {
    three: true, name: 'A min\u2013max game on a saddle',
    hint: 'The simplest game of this kind: $V = \\theta\\psi$. The generator\u2019s $\\theta$ walks downhill on $V$ while the discriminator\u2019s $\\psi$ walks uphill. Drag the starting point and turn the saddle: with simultaneous steps the pair spirals away from the equilibrium at the centre. Then try alternating steps.',
    p: { eta: ['$\\eta$ step size', 0.02, 0.6, 0.01, 0.15], k: ['steps', 0, 150, 1, 60] },
    o: { upd: ['Updates', [['sim', 'Simultaneous'], ['alt', 'Alternating']], 'sim'] },
    x: { sx: 0.6, sy: 0.3 },
    draw(g, p) {
      const V = (a, b) => a * b;
      g.view3({ x: [-2, 2], y: [-2, 2], z: [-4, 4], xl: 'generator \u03B8', yl: 'discriminator \u03C8', zl: 'V' }).surf(V, { n: 24, div: true, color: (x, y, z) => z / 4 });
      let a = p.sx, b = p.sy, out = false; const pts = [[a, b, V(a, b)]];
      for (let i = 0; i < p.k; i++) { const na = a - p.eta * b, nb = b + p.eta * (p.upd === 'alt' ? na : a); a = na; b = nb; if (Math.abs(a) > 2 || Math.abs(b) > 2) { out = true; break; } pts.push([a, b, V(a, b)]); }
      g.path3(pts, { c: 'ink', w: 2.2 }).dot3(0, 0, 0, { c: 'good', r: 5 });
      if (!out) g.dot3(a, b, V(a, b), { c: 'ink', r: 4.5 });
      g.handle3('s', p.sx, p.sy, V, { c: 'accent', on: (x, y) => ({ sx: x, sy: y }) });
      const d0 = Math.hypot(p.sx, p.sy), d1 = Math.hypot(a, b);
      return 'Distance from the equilibrium (green): ' + f(d0) + ' at the start, ' + (out ? 'and the path **leaves the picture** after ' + (pts.length - 1) + ' steps. ' : '**' + f(d1) + '** after ' + p.k + ' steps. ') + (p.upd === 'sim' ? 'With simultaneous steps the distance grows by the factor $\\sqrt{1+\\eta^2}$ = ' + f(Math.sqrt(1 + p.eta * p.eta), 3) + ' at every step, however small $\\eta$ is.' : 'With alternating steps the pair stays on a closed curve around the equilibrium: it neither escapes nor arrives.');
    }
  });

  L.add('gan:eq:ganopt', {
    name: 'The best discriminator and the Jensen\u2013Shannon divergence', wide: true, grab: true, h: 300,
    hint: 'Drag the orange generator density by its peak, and its side dot to change the width. Where it is far from the data the best discriminator is sure of itself; when the two densities coincide it can only say one half everywhere.',
    x: { m: 1.8, s: 0.8 },
    draw(g, p) {
      const pd = (x) => M.npdf(x, 0, 1), pg = (x) => M.npdf(x, p.m, p.s), D = (x) => { const a = pd(x), b = pg(x); return a + b > 1e-300 ? a / (a + b) : 0.5; };
      let js = 0; const n = 2000, h = 20 / n; for (let i = 0; i <= n; i++) { const x = -10 + i * h, a = pd(x), b = pg(x), mm = (a + b) / 2; js += h * 0.5 * ((a > 1e-300 ? a * Math.log(a / mm) : 0) + (b > 1e-300 ? b * Math.log(b / mm) : 0)); }
      js = Math.max(0, js); const top = Math.min(2.2, Math.max(0.5, pg(p.m)) * 1.15);
      g.frame({ box: [0, 0, 1, 0.56], x: [-5, 6], y: [0, top], title: 'densities', xn: 'x' }).band(pd, 0, { c: 0, al: 0.14 }).fn(pd, { c: 0, w: 2.4, name: 'p_data' }).band(pg, 0, { c: 1, al: 0.14 }).fn(pg, { c: 1, w: 2.4, name: 'p_g' });
      g.handle('m', p.m, Math.min(pg(p.m), top), { c: 1, on: (x) => ({ m: clamp(x, -4, 5) }) }).handle('s', p.m + p.s, Math.min(pg(p.m + p.s), top), { c: 1, r: 5.5, on: (x, y, pp) => ({ s: clamp(Math.abs(x - pp.m), 0.2, 3) }) }).legend([[0, 'data'], [1, 'generator (drag)']], { at: p.m > 0.5 ? 'left' : 'right' });
      g.frame({ box: [0, 0.54, 1, 1], x: [-5, 6], y: [0, 1.05], xl: 'x', xn: 'x', title: 'best discriminator D*(x)', yt: [0, 0.5, 1] }).hline(0.5, { c: 'ink2' }).fn(D, { c: 2, w: 2.6, name: 'D*' });
      return 'Jensen\u2013Shannon divergence **' + f(js, 3) + '** nats (it cannot exceed $\\log 2$ = 0.693), so against the best discriminator the generator\u2019s criterion is $-\\log 4 + 2\\,\\mathrm{JSD}$ = **' + f(-Math.log(4) + 2 * js, 3) + '**. Its lowest possible value, $-\\log 4$ = \u22121.386, is reached only when the generator matches the data.';
    }
  });

  /* ---------- chapter 17 ---------- */
  const DIFF = { T: 100, mu: [-1.5, 1.5], w: [0.5, 0.5], s0: 0.25 };
  const abar = (bmax) => { const out = [1]; for (let t = 1; t <= DIFF.T; t++) out.push(out[t - 1] * (1 - (1e-4 + (bmax - 1e-4) * (t - 1) / (DIFF.T - 1)))); return out; };
  const betaAt = (bmax, t) => 1e-4 + (bmax - 1e-4) * (t - 1) / (DIFF.T - 1);
  const qt = (x, ab) => { const v = ab * DIFF.s0 * DIFF.s0 + 1 - ab; return DIFF.mu.reduce((s, m, k) => s + DIFF.w[k] * M.npdf(x, Math.sqrt(ab) * m, Math.sqrt(v)), 0); };
  L.lib.diff = { abar, T: DIFF.T };
  // E[eps | x_t]: the best possible noise prediction, known in closed form for this two-bump data set
  const epsStar = (x, ab) => { const v = ab * DIFF.s0 * DIFF.s0 + 1 - ab, sv = Math.sqrt(v), wk = DIFF.mu.map((m, k) => DIFF.w[k] * M.npdf(x, Math.sqrt(ab) * m, sv)), z = M.sum(wk) || 1e-300; return DIFF.mu.reduce((s, m, k) => s + wk[k] / z * Math.sqrt(1 - ab) * (x - Math.sqrt(ab) * m) / v, 0); };

  L.add('diffusion:eq:forward', {
    three: true, name: 'The data distribution dissolving into noise', view: { yaw: -0.95, pitch: 0.5 },
    hint: 'Turn the surface: at the front the data has two sharp bumps, and step by step they widen and merge into one bell. Move $t$ to slide the black slice. Then lower the last noise step and see that the bumps do not have time to merge.',
    p: { t: ['$t$ step', 0, 100, 1, 30], bm: ['$\\beta_T$, the last noise step', 0.01, 0.2, 0.005, 0.1] },
    draw(g, p) {
      const ab = abar(p.bm), at = (t) => ab[Math.round(clamp(t, 0, DIFF.T))], fz = (x, t) => Math.min(1.1, qt(x, at(t)));
      g.view3({ x: [-4, 4], y: [0, DIFF.T], z: [0, 1.1], xl: 'x', yl: 'step t', zl: 'density', zoom: 0.9, cy: 0.5 }).surf(fz, { n: 34 });
      g.path3(M.lin(81, -4, 4).map((x) => [x, p.t, fz(x, p.t) + 0.004]), { c: 'ink', w: 2.6 });
      const a = ab[p.t];
      return 'At $t$ = **' + p.t + '**: $\\bar\\alpha_t$ = **' + f(a, 3) + '**. A data point $x_0$ has been shrunk to ' + f(Math.sqrt(a), 2) + '$\\,x_0$ and carries noise of standard deviation ' + f(Math.sqrt(1 - a), 2) + '. At the last step $\\bar\\alpha_T$ = ' + f(ab[DIFF.T], 3) + (ab[DIFF.T] > 0.05 ? ': too much of the data is left, so sampling could not start from pure noise.' : ', so $x_T$ is as good as a standard normal draw.');
    }
  });

  L.add('diffusion:eq:ddpmloss', {
    name: 'What the network is asked to predict',
    hint: 'Each dot is one training example: a data point noised in a single jump to step $t$, plotted against the noise that was used. The black curve is the best possible prediction. Move $t$: early on the noise is almost readable from $x_t$, at the end it is nearly $x_t$ itself, and in between it is hardest.',
    p: { t: ['$t$ step', 1, 100, 1, 35] },
    x: { seed: 1 }, b: [['New examples', (p) => { p.seed++; }]],
    draw(g, p) {
      const ab = abar(0.1)[p.t], r = M.rng(p.seed + 1700), pts = Array.from({ length: 320 }, () => { const k = r() < DIFF.w[0] ? 0 : 1, x0 = DIFF.mu[k] + DIFF.s0 * r.n(), e = r.n(); return [Math.sqrt(ab) * x0 + Math.sqrt(1 - ab) * e, e, k]; });
      g.frame({ x: [-4, 4], y: [-3.6, 3.6], xl: 'noised point x\u209C', xn: 'x\u209C', yl: 'noise \u03B5 that was added' });
      pts.forEach((q) => g.dot(q[0], q[1], { c: q[2] ? 1 : 0, r: 2.6, ring: false, al: 0.6 }));
      g.fn((x) => epsStar(x, ab), { c: 'ink', w: 2.6, name: 'best prediction' }).legend([['ink', 'best prediction E[\u03B5 | x\u209C]'], [0, 'from the left bump'], [1, 'from the right bump']], { at: 'left' });
      let e2 = 0; const n = 1200, h = 16 / n; for (let i = 0; i <= n; i++) { const x = -8 + i * h, es = epsStar(x, ab); e2 += h * es * es * qt(x, ab); }
      const irr = clamp(1 - e2, 0, 1);
      return 'Step $t$ = **' + p.t + '**, $\\bar\\alpha_t$ = ' + f(ab, 3) + '. Even the best possible network keeps a loss of **' + f(irr, 3) + '**: the part of the noise that $x_t$ does not reveal, mostly because one cannot tell which bump the point came from. Always answering 0 would cost 1.';
    }
  });

  L.add('diffusion:eq:ddpmsample', {
    name: 'Samples walking back from noise to data', wide: true,
    hint: 'Drag the marker to the right to run the reverse steps. Every path starts as a standard normal draw; about halfway each one commits to a bump. The network is replaced here by the exact best prediction, which is known for this small data set.',
    p: { k: ['reverse steps done', 0, 100, 1, 100] },
    o: { nz: ['Fresh noise', [['b', '$\\sigma_t^2 = \\beta_t$'], ['0', 'None']], 'b'] },
    x: { seed: 1 }, b: [['New samples', (p) => { p.seed++; }]],
    draw(g, p, d) {
      const key = p.seed + p.nz; if (d.key !== key) { d.key = key; const ab = abar(0.1), r = M.rng(p.seed + 1900);
        d.tr = Array.from({ length: 36 }, () => { let x = r.n(); const path = [x]; for (let t = DIFF.T; t >= 1; t--) { const b = betaAt(0.1, t), mean = (x - b / Math.sqrt(1 - ab[t]) * epsStar(x, ab[t])) / Math.sqrt(1 - b), z = r.n(); x = mean + (p.nz === 'b' && t > 1 ? Math.sqrt(b) * z : 0); path.push(x); } return path; }); }
      g.frame({ x: [0, 108], y: [-3.6, 3.6], xl: 'reverse steps done  (t runs from 100 down to 0)', yl: 'x', xt: [0, 20, 40, 60, 80, 100] });
      const c = g.c, fr = g.fr;
      // the data density, drawn sideways at the right edge
      c.fillStyle = g.col('good'); c.globalAlpha = 0.35; c.beginPath(); c.moveTo(fr.X(101), fr.Y(-3.6)); for (let i = 0; i <= 120; i++) { const y = -3.6 + 7.2 * i / 120; c.lineTo(fr.X(101 + 6.5 * Math.min(1, qt(y, 1) / 0.8)), fr.Y(y)); } c.lineTo(fr.X(101), fr.Y(3.6)); c.closePath(); c.fill(); c.globalAlpha = 1;
      g.text(104.5, 3.6, 'data', { dy: 10, size: 11.5, c: 'good', bold: true });
      d.tr.forEach((path) => g.path(path.slice(0, p.k + 1).map((x, i) => [i, x]), { c: path[p.k] > 0 ? 1 : 0, w: 1.3, al: 0.75 }));
      d.tr.forEach((path) => g.dot(p.k, path[p.k], { c: path[p.k] > 0 ? 1 : 0, r: 3, ring: false }));
      g.vline(p.k, { c: 'ink2' }).handle('k', p.k, 3.2, { c: 'accent', r: 6, on: (x) => ({ k: clamp(x, 0, 100) }) });
      const now = d.tr.map((q) => q[p.k]), up = now.filter((v) => v > 0), dn = now.filter((v) => v <= 0), sd = (v, m) => (v.length ? Math.sqrt(M.mean(v.map((x) => (x - m) * (x - m)))) : 0);
      return p.k === 0 ? 'No step taken yet: the 36 samples are draws from $\\mathcal{N}(0, 1)$.' : 'After **' + p.k + '** of 100 reverse steps, ' + up.length + ' samples are above 0 and ' + dn.length + ' below.' + (p.k === 100 ? ' They ended with a spread of ' + f((sd(up, 1.5) + sd(dn, -1.5)) / 2, 2) + ' around the two centres \u00B11.5; the data has 0.25.' + (p.nz === '0' ? ' Without the fresh noise the samples bunch up too tightly: the added noise is part of the sampler.' : '') : '');
    }
  });

  /* ---------- chapter 18 ---------- */
  const G7 = { pos: [[1, 0], [0.5, 0.87], [-0.5, 0.87], [-1, 0], [-0.5, -0.87], [0.5, -0.87], [0, 0]], edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [6, 0], [6, 2], [6, 4]] };
  const powMax = (A) => { let v = A.map((_, i) => 1 + 0.37 * i), s = 0; for (let it = 0; it < 80; it++) { const w = A.map((r) => M.dot(r, v)); s = M.norm(w); if (!s) return 0; v = w.map((x) => x / s); } return s; };
  L.add('graph:eq:laplacian', {
    name: 'A signal on a graph and how rough it is', wide: true, grab: true, h: 280,
    hint: 'Drag the bars: each one is the value at a node. An edge is drawn thick when its two ends disagree. Make all values equal and the quadratic form is 0; make neighbors alternate and it is as large as it can be.',
    init: () => ({ x: [1, 0.6, -0.2, -1, -0.5, 0.4, 0] }),
    draw(g, p, d) {
      const n = 7, x = d.x, e2 = G7.edges.map((e) => (x[e[0]] - x[e[1]]) * (x[e[0]] - x[e[1]])), q = M.sum(e2), nx = M.dot(x, x), big = Math.max(...e2, 1e-9), worst = e2.indexOf(Math.max(...e2));
      const Lm = Array.from({ length: n }, () => new Array(n).fill(0)); G7.edges.forEach((e) => { Lm[e[0]][e[0]]++; Lm[e[1]][e[1]]++; Lm[e[0]][e[1]]--; Lm[e[1]][e[0]]--; });
      const lmax = powMax(Lm), mx = Math.max(1, ...x.map(Math.abs));
      g.frame({ box: [0, 0, 0.44, 1], x: [-1.5, 1.5], y: [-1.4, 1.4], equal: true, bare: true });
      G7.edges.forEach((e, k) => g.seg(G7.pos[e[0]][0], G7.pos[e[0]][1], G7.pos[e[1]][0], G7.pos[e[1]][1], { c: k === worst && e2[k] > 1e-9 ? 'accent' : 'ink2', w: 1.2 + 7 * e2[k] / big, al: 0.85 }));
      G7.pos.forEach((q2, i) => g.dot(q2[0], q2[1], { c: L.diverge(x[i] / mx), r: 13 }).text(q2[0], q2[1], String(i + 1), { bold: true, size: 12.5 }));
      g.frame({ box: [0.44, 0, 1, 1], x: [0, n], y: [-1.5, 1.5], cats: M.lin(n, 1, n).map(String), xl: 'node', title: 'the signal x (drag)', yt: [-1, 0, 1] }).bars(x, { c: (v) => L.diverge(v / mx), gap: 0.4 });
      x.forEach((v, i) => g.handle('x' + i, i + 0.5, v, { c: 'ink', r: 5.5, on: (xx, y) => { d.x[i] = clamp(Math.round(y * 20) / 20, -1.5, 1.5); } }));
      return '$x^\\top L x$ = **' + f(q, 2) + '**, the sum over the ' + G7.edges.length + ' edges of the squared differences; the largest single one, ' + f(e2[worst], 2) + ', is between nodes ' + (Math.min(...G7.edges[worst]) + 1) + ' and ' + (Math.max(...G7.edges[worst]) + 1) + '. Per unit of signal, $x^\\top L x / x^\\top x$ = **' + f(nx > 0 ? q / nx : 0, 2) + '**, on a scale from 0 (constant) to $\\lambda_{\\max}$ = ' + f(lmax, 2) + ' (the roughest signal this graph allows).';
    }
  });

  L.add('graph:eq:gft', {
    three: true, name: 'Fourier modes of a grid graph, and filtering with them', view: { yaw: -0.6, pitch: 0.6 },
    hint: 'Each bar is the value at one node of an 8 \u00D7 8 grid graph. Step through the modes: a low eigenvalue is a smooth pattern, a high one flips from node to node. Then switch to "Filter a signal" and raise $\\tau$: the rough modes are damped and the noise goes.',
    o: { view: ['Show', [['mode', 'One mode'], ['filt', 'Filter a signal']], 'mode'] },
    p: { k: ['mode number along x', 0, 7, 1, 2], l: ['mode number along y', 0, 7, 1, 1], tau: ['$\\tau$ in $g(\\lambda) = e^{-\\tau\\lambda}$', 0, 2, 0.05, 0.4] },
    x: { seed: 1 },
    draw(g, p) {
      const n = 8, cb = (k, i) => Math.sqrt((k ? 2 : 1) / n) * Math.cos(Math.PI * k * (i + 0.5) / n), lam = (k, l) => 4 - 2 * Math.cos(Math.PI * k / n) - 2 * Math.cos(Math.PI * l / n);
      let Z, top, tail;
      if (p.view === 'mode') { const raw = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => cb(p.k, i) * cb(p.l, j))), mx = Math.max(...[].concat(...raw).map(Math.abs)); Z = raw.map((r) => r.map((v) => v / mx)); top = 1;
        tail = 'Mode (' + p.k + ', ' + p.l + ') has eigenvalue $\\lambda$ = **' + f(lam(p.k, p.l), 2) + '**, on a scale from 0 to ' + f(lam(n - 1, n - 1), 2) + ' for this grid. For a unit eigenvector, $u^\\top L u = \\lambda$: the eigenvalue is exactly how much the pattern changes across the edges.'; }
      else { const r = M.rng(p.seed + 2100), X = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => 1.1 * Math.exp(-((i - 2.5) * (i - 2.5) + (j - 4.5) * (j - 4.5)) / 7) - 0.3 + 0.32 * r.n()));
        const hat = Array.from({ length: n }, (_, k) => Array.from({ length: n }, (_, l) => { let s = 0; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) s += X[i][j] * cb(k, i) * cb(l, j); return s; }));
        Z = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => { let s = 0; for (let k = 0; k < n; k++) for (let l = 0; l < n; l++) s += Math.exp(-p.tau * lam(k, l)) * hat[k][l] * cb(k, i) * cb(l, j); return s; })); top = 1.6;
        const rough = (A) => { let s = 0; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { if (i + 1 < n) s += (A[i][j] - A[i + 1][j]) * (A[i][j] - A[i + 1][j]); if (j + 1 < n) s += (A[i][j] - A[i][j + 1]) * (A[i][j] - A[i][j + 1]); } return s; };
        tail = 'The signal is taken apart into the 64 modes, each coefficient is multiplied by $g(\\lambda) = e^{-\\tau\\lambda}$ and the result is put together again. With $\\tau$ = ' + f(p.tau) + ' a mode with $\\lambda = 1$ keeps ' + pct(Math.exp(-p.tau)) + ' and the roughest keeps ' + pct(Math.exp(-p.tau * lam(n - 1, n - 1))) + '. Roughness $x^\\top L x$: ' + f(rough(X), 1) + ' before, **' + f(rough(Z), 1) + '** after.'; }
      g.view3({ x: [0, n], y: [0, n], z: [-top, top], zs: 0.5, bare: true, zoom: 1.1, cy: 0.5 });
      const list = []; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const v = clamp(Z[i][j], -top, top); list.push({ x: [i + 0.08, i + 0.92], y: [j + 0.08, j + 0.92], z: v >= 0 ? [0, Math.max(v, 0.01)] : [v, 0], c: L.diverge(v / top) }); }
      g.boxes3(list);
      return tail;
    }
  });

  L.add('graph:eq:chebnet', {
    name: 'A Chebyshev filter and how far it reaches', wide: true, grab: true, h: 300,
    hint: 'Drag the coefficients $\\theta_k$ on the left. The upper curve is the filter\u2019s response at each graph frequency. Below, the same filter is applied to a single spike on a path graph: raise $K$ and count how many nodes on each side respond.',
    p: { K: ['$K$ order', 0, 5, 1, 2] },
    init: () => ({ th: [0.5, -0.5, 0.3, 0.2, 0.1, 0.05] }),
    draw(g, p, d) {
      const K = p.K, th = d.th.slice(0, K + 1), cheb = (y) => { let a = 1, b = y, s = th[0] + (K >= 1 ? th[1] * y : 0); for (let k = 2; k <= K; k++) { const c = 2 * y * b - a; s += th[k] * c; a = b; b = c; } return s; };
      g.frame({ box: [0, 0, 0.3, 1], x: [0, 6], y: [-1, 1], cats: ['\u03B8\u2080', '\u03B8\u2081', '\u03B8\u2082', '\u03B8\u2083', '\u03B8\u2084', '\u03B8\u2085'], title: 'coefficients (drag)', yt: [-1, 0, 1] }).bars(d.th.map((v, k) => (k <= K ? v : 0)), { c: 0, gap: 0.4 });
      d.th.forEach((v, k) => { if (k <= K) g.handle('t' + k, k + 0.5, v, { c: 0, r: 5.5, on: (x, y) => { d.th[k] = clamp(Math.round(y * 20) / 20, -1, 1); } }); else g.dot(k + 0.5, 0, { c: 'line2', r: 3.5, ring: false }); });
      const resp = M.lin(81, 0, 4).map((l) => cheb(l / 2 - 1)), rm = Math.max(1, ...resp.map(Math.abs)) * 1.1;
      g.frame({ box: [0.3, 0, 1, 0.5], x: [0, 4], y: [-rm, rm], title: 'response g(\u03BB) at each graph frequency', xn: '\u03BB', xt: [0, 1, 2, 3, 4] }).fn((l) => cheb(l / 2 - 1), { c: 2, w: 2.6, name: 'g(\u03BB)' });
      // the same filter applied to a spike at the middle of a path graph, by the three-term recurrence on vectors
      const n = 21, c0 = 10, Lt = (v) => v.map((x, i) => ((i > 0 ? x - v[i - 1] : 0) + (i < n - 1 ? x - v[i + 1] : 0)) / 2 - x), dl = Array.from({ length: n }, (_, i) => (i === c0 ? 1 : 0));
      let a = dl, b = Lt(dl), out = dl.map((v, i) => th[0] * v + (K >= 1 ? th[1] * b[i] : 0)); for (let k = 2; k <= K; k++) { const lb = Lt(b), c = lb.map((v, i) => 2 * v - a[i]); out = out.map((v, i) => v + th[k] * c[i]); a = b; b = c; }
      const om = Math.max(0.5, ...out.map(Math.abs)) * 1.15;
      g.frame({ box: [0.3, 0.5, 1, 1], x: [0, n], y: [-om, om], xl: 'node of a path graph (the spike is at the middle node)', title: 'the filter applied to one spike', xt: [] }).rect(c0 - K, -om, c0 + K + 1, om, { fill: 'accent', al: 0.1 }).bars(out, { c: (v, i) => (Math.abs(i - c0) <= K ? 0 : 'line2'), gap: 0.3 });
      const reach = out.reduce((m, v, i) => (Math.abs(v) > 1e-12 ? Math.max(m, Math.abs(i - c0)) : m), 0);
      return 'Order $K$ = **' + K + '**: the response to the spike is exactly zero beyond **' + K + '** ' + (K === 1 ? 'hop' : 'hops') + ' (here it reaches ' + reach + '), because $T_k(\\tilde L)$ multiplies by the sparse $\\tilde L$ only $k$ times. No eigenvectors are computed: the filter is ' + (K + 1) + (K === 0 ? ' number' : ' numbers') + ' whatever the size of the graph.';
    }
  });

  /* ---------- chapter 19 ---------- */
  const G8 = { pos: [[-1.9, 0.8], [-1.9, -0.8], [-1.0, 0], [-0.35, 0.75], [0.35, -0.75], [1.0, 0], [1.9, 0.8], [1.9, -0.8]], edges: [[0, 1], [0, 2], [1, 2], [2, 3], [0, 3], [3, 4], [4, 5], [5, 6], [5, 7], [6, 7], [4, 7]] };
  L.lib.g8 = G8;
  L.add('gcn:eq:gcn', {
    name: 'Graph convolution averages over neighbors', wide: true, grab: true, h: 290,
    hint: 'Drag the hollow dots to set each node\u2019s feature, then add layers. One or two layers smooth the values inside each cluster, which is what makes the clusters easy to separate. Many layers erase the difference between the clusters as well.',
    p: { l: ['layers applied', 0, 16, 1, 1] },
    init: () => ({ h: [1, 0.7, 1.2, 0.5, -0.6, -1.1, -0.8, -1.3] }),
    draw(g, p, d) {
      const n = 8, A = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))); G8.edges.forEach((e) => { A[e[0]][e[1]] = A[e[1]][e[0]] = 1; });
      const deg = A.map((r) => M.sum(r)), Ah = A.map((r, i) => r.map((v, j) => v / Math.sqrt(deg[i] * deg[j]))); let h = d.h.slice(); for (let k = 0; k < p.l; k++) h = Ah.map((r) => M.dot(r, h));
      const mx = Math.max(1, ...d.h.map(Math.abs)), gapOf = (v) => M.mean(v.slice(0, 4)) - M.mean(v.slice(4)), within = (v) => { const a = v.slice(0, 4), b = v.slice(4), sd = (q) => { const m = M.mean(q); return Math.sqrt(M.mean(q.map((x) => (x - m) * (x - m)))); }; return (sd(a) + sd(b)) / 2; };
      g.frame({ box: [0, 0, 0.46, 1], x: [-2.5, 2.5], y: [-1.5, 1.5], equal: true, bare: true });
      G8.edges.forEach((e) => g.seg(G8.pos[e[0]][0], G8.pos[e[0]][1], G8.pos[e[1]][0], G8.pos[e[1]][1], { c: 'ink2', w: 1.6, al: 0.7 }));
      G8.pos.forEach((q, i) => g.dot(q[0], q[1], { c: L.diverge(h[i] / mx), r: 13 }).text(q[0], q[1], String(i + 1), { bold: true, size: 12.5 }));
      g.frame({ box: [0.46, 0, 1, 1], x: [0, n], y: [-1.5, 1.5], cats: M.lin(n, 1, n).map(String), xl: 'node', title: 'feature of each node after ' + p.l + (p.l === 1 ? ' layer' : ' layers'), yt: [-1, 0, 1] }).bars(h, { c: (v) => L.diverge(v / mx), gap: 0.4 });
      d.h.forEach((v, i) => g.handle('h' + i, i + 0.5, v, { c: 'ink', r: 5, on: (x, y) => { d.h[i] = clamp(Math.round(y * 20) / 20, -1.5, 1.5); } }));
      g.legend([['ink', 'starting feature (drag)']], { v: 'bottom' });
      return 'After **' + p.l + '** ' + (p.l === 1 ? 'layer' : 'layers') + ' (with $W = 1$ and no nonlinearity) the two clusters differ by ' + f(gapOf(h), 2) + ' on average, and the values inside a cluster scatter by ' + f(within(h), 2) + '; at the start: ' + f(gapOf(d.h), 2) + ' and ' + f(within(d.h), 2) + '. ' + (p.l >= 8 ? 'By now every node is close to a multiple of $\\sqrt{\\tilde d_i}$: the features record little more than the degree. This is over-smoothing.' : 'Each layer replaces a node\u2019s value by a weighted average over itself and its neighbors.');
    }
  });

  L.add('gcn:eq:gat', {
    name: 'Attention weights over one neighborhood', wide: true, grab: true, h: 300,
    hint: 'Drag the features of the centre node and its four neighbors. The weights follow the features, where a graph-convolution layer would give every neighbor of the same degree the same weight. Then change the two entries of $a$: the second one decides which neighbors are preferred.',
    p: { a1: ['$a_1$, on the centre\u2019s feature', -2, 2, 0.1, 0.5], a2: ['$a_2$, on the neighbor\u2019s feature', -3, 3, 0.1, 1.5] },
    init: () => ({ h: [0.2, 1.2, -0.4, 0.6, -1.0] }),
    draw(g, p, d) {
      const h = d.h, lr = (u) => (u > 0 ? u : 0.2 * u), e = h.map((v) => lr(p.a1 * h[0] + p.a2 * v)), al = M.softmax(e), out = M.sum(al.map((a, j) => a * h[j])), mx = Math.max(1, ...h.map(Math.abs));
      const pos = [[0, 0], [0, 1.25], [1.25, 0], [0, -1.25], [-1.25, 0]], names = ['i', '1', '2', '3', '4'];
      g.frame({ box: [0, 0, 0.38, 1], x: [-1.9, 1.9], y: [-1.9, 1.9], equal: true, bare: true });
      for (let j = 1; j < 5; j++) g.seg(pos[j][0], pos[j][1], 0, 0, { c: 0, w: 1 + 14 * al[j], al: 0.3 + 0.7 * al[j] });
      g.path(M.lin(49, 0, M.TAU).map((t) => [0.42 * Math.cos(t), 0.42 * Math.sin(t)]), { c: 0, w: 1 + 14 * al[0], al: 0.3 + 0.7 * al[0], free: true });
      pos.forEach((q, j) => g.dot(q[0], q[1], { c: L.diverge(h[j] / mx), r: j ? 13 : 15 }).text(q[0], q[1], names[j], { bold: true, size: 12.5 }));
      g.frame({ box: [0.38, 0, 1, 0.5], x: [0, 5], y: [-1.5, 1.5], cats: ['h\u1D62', 'h\u2081', 'h\u2082', 'h\u2083', 'h\u2084'], title: 'features (drag)', yt: [-1, 0, 1] }).bars(h, { c: (v) => L.diverge(v / mx), gap: 0.5 });
      h.forEach((v, j) => g.handle('h' + j, j + 0.5, v, { c: 'ink', r: 5.5, on: (x, y) => { d.h[j] = clamp(Math.round(y * 20) / 20, -1.5, 1.5); } }));
      g.frame({ box: [0.38, 0.5, 1, 1], x: [0, 5], y: [0, 1], cats: ['itself', '1', '2', '3', '4'], title: 'attention weights \u03B1', yt: [0, 0.5, 1] }).hline(0.2, { c: 'ink2', al: 0.45 }).bars(al, { c: 0, gap: 0.5, val: (v) => f(v, 2) });
      const best = al.indexOf(Math.max(...al));
      return 'The centre gives **' + pct(al[best]) + '** of its attention to ' + (best ? 'neighbor ' + best : 'itself') + '; equal shares would be 20% each (dashed). Its new feature is $\\sum_j \\alpha_{ij} h_j$ = **' + f(out, 2) + '** (here $W = 1$ and no nonlinearity). In this score the centre\u2019s own feature moves all five scores together, so it changes how sharp the weights are but never their order.';
    }
  });

  /* ---------- chapter 20 ---------- */
  L.add('pac:eq:pacfinite', {
    name: 'How many examples a finite class needs',
    hint: 'Drag the point to a smaller $\\epsilon$: the agnostic curve climbs twice as steeply as the realizable one. Then multiply the number of hypotheses by a million: both curves barely move, because only its logarithm enters.',
    p: { le: ['$\\epsilon$ accuracy', -2.3, -0.3, 0.05, -1.3, (v) => f(Math.pow(10, v))], lH: ['$|\\mathcal{H}|$ hypotheses', 1, 12, 1, 6, (v) => '10' + sup(v)], ld: ['$\\delta$ chance of failure', -4, -0.3, 0.1, -1.3, (v) => f(Math.pow(10, v))] },
    draw(g, p) {
      const eps = Math.pow(10, p.le), lnH = p.lH * Math.LN10, dl = Math.pow(10, p.ld), re = (e) => (lnH + Math.log(1 / dl)) / e, ag = (e) => 2 / (e * e) * (Math.log(2) + lnH + Math.log(1 / dl));
      g.frame({ x: [0.005, 0.5], y: [10, 1e8], logx: true, logy: true, xl: 'accuracy \u03B5', xn: '\u03B5', yl: 'examples needed m', xt: [0.005, 0.01, 0.05, 0.1, 0.5], yt: [10, 1e3, 1e5, 1e7] });
      g.fn(ag, { c: 1, w: 2.4, name: 'agnostic' }).fn(re, { c: 0, w: 2.4, name: 'realizable' }).vline(eps, { c: 'ink2' }).dot(eps, clamp(re(eps), 10, 1e8), { c: 0, r: 5 }).handle('e', eps, clamp(ag(eps), 10, 1e8), { c: 1, on: (x) => ({ le: Math.log10(x) }) }).legend([[1, 'agnostic: grows like 1/\u03B5\u00B2'], [0, 'realizable: grows like 1/\u03B5']]);
      const s3 = (v) => String(+v.toPrecision(3));
      return 'For $\\epsilon$ = ' + s3(eps) + ' and $\\delta$ = ' + s3(dl) + ': **' + int(Math.ceil(re(eps))) + '** examples are enough if some hypothesis is perfect, **' + int(Math.ceil(ag(eps))) + '** if none is. Halving $\\epsilon$ doubles the first number and quadruples the second. The size of the class enters as $\\ln|\\mathcal{H}|$ = ' + f(lnH, 1) + '.';
    }
  });

  L.add('pac:eq:fundamental', {
    three: true, name: 'The generalization gap over sample size and VC dimension', view: { yaw: -2.25, pitch: 0.55 },
    hint: 'Drag the point over the surface. The bound falls with more data and rises with a richer class. On the flat plateau it exceeds 1 and says nothing at all: a risk is never above 1.',
    p: { ld: ['$\\delta$ chance of failure', -4, -0.3, 0.1, -1.3, (v) => f(Math.pow(10, v))] },
    x: { lm: 4, d: 20 },
    draw(g, p) {
      const dl = Math.pow(10, p.ld), gap = (lm, d) => { const m = Math.pow(10, lm); if (m <= d) return 1; return Math.min(1, Math.sqrt((d * Math.log(m / d) + Math.log(1 / dl)) / m)); };
      g.view3({ x: [1, 6], y: [1, 100], z: [0, 1], xl: 'log\u2081\u2080 m', yl: 'VC dimension d', zl: 'bound on the gap' }).surf(gap, { n: 30 });
      g.handle3('pt', p.lm, p.d, gap, { c: 'accent', on: (a, b) => ({ lm: a, d: b }) });
      const m = Math.pow(10, p.lm), v = gap(p.lm, p.d);
      return 'With $m$ = **' + int(m) + '** examples and VC dimension $d$ = **' + f(p.d, 0) + '**, the true risk exceeds the training risk by at most about **' + (v >= 1 ? '1 (the bound says nothing here)' : f(v, 3)) + '**, with probability ' + f(1 - dl, 3) + ' and the constant in $O(\\cdot)$ taken as 1. Since the gap shrinks like $\\sqrt{d/m}$ up to a logarithm, halving it takes about four times the data.';
    }
  });
})();
