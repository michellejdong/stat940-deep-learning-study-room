/* Plots for concepts of chapters 1 to 8 that have no formula card of their own. They are filed under the glossary term they explain. */
(() => {
  'use strict';
  const L = window.EqLab, M = L.M, f = L.fmt, sig = M.sig, clamp = M.clamp;
  const pct = (v) => Math.round(100 * v) + '%', int = (v) => Math.round(v).toLocaleString('en-US');

  // the widest street between two classes of points in the plane, found by trying every direction; null if no line separates them
  const sepLine = L.lib.sepLine = (pts) => {
    let best = null; const pos = pts.filter((q) => q[2] > 0), neg = pts.filter((q) => q[2] <= 0); if (!pos.length || !neg.length) return null;
    for (let k = 0; k < 720; k++) { const th = Math.PI * k / 720, w = [Math.cos(th), Math.sin(th)], pp = pos.map((q) => q[0] * w[0] + q[1] * w[1]), pn = neg.map((q) => q[0] * w[0] + q[1] * w[1]);
      const a = Math.min(...pp) - Math.max(...pn), b = Math.min(...pn) - Math.max(...pp);
      if (a > 0 && (!best || a / 2 > best.margin)) best = { w, c: (Math.min(...pp) + Math.max(...pn)) / 2, margin: a / 2 };
      if (b > 0 && (!best || b / 2 > best.margin)) best = { w: [-w[0], -w[1]], c: -(Math.min(...pn) + Math.max(...pp)) / 2, margin: b / 2 }; }
    return best;
  };
  const drawLine = (g, s, o) => { const t = [-s.w[1], s.w[0]], c = [s.c * s.w[0], s.c * s.w[1]]; g.path([[c[0] - 20 * t[0], c[1] - 20 * t[1]], [c[0] + 20 * t[0], c[1] + 20 * t[1]]], o); };

  /* ---------- chapter 1 ---------- */
  L.add('d:artificial neuron', {
    three: true, name: 'One neuron over the input plane',
    hint: 'Turn the surface and move the weights. The output changes only across one straight line, drawn on the floor: $w$ sets its direction and steepness, $b$ slides it sideways. That one line is all a single neuron can draw.',
    p: { w1: ['$w_1$', -3, 3, 0.1, 1.5], w2: ['$w_2$', -3, 3, 0.1, 1], b: ['$b$ bias', -3, 3, 0.1, 0] },
    o: { act: ['Activation $\\phi$', [['sig', 'Sigmoid'], ['tanh', 'Tanh'], ['relu', 'ReLU']], 'sig'] },
    draw(g, p) {
      const phi = { sig, tanh: Math.tanh, relu: (a) => Math.max(0, a) }[p.act], zr = p.act === 'sig' ? [0, 1] : p.act === 'tanh' ? [-1, 1] : [0, Math.max(1, 2 * (Math.abs(p.w1) + Math.abs(p.w2)) + p.b)], fz = (x, y) => phi(p.w1 * x + p.w2 * y + p.b);
      g.view3({ x: [-2, 2], y: [-2, 2], z: zr, xl: 'x\u2081', yl: 'x\u2082', zl: 'z' }).surf(fz, { n: 28 });
      const nn = Math.hypot(p.w1, p.w2);
      if (nn > 1e-9) { const c = [-p.b * p.w1 / (nn * nn), -p.b * p.w2 / (nn * nn)], t = [-p.w2 / nn, p.w1 / nn], pts = M.lin(60, -4, 4).map((s) => [c[0] + s * t[0], c[1] + s * t[1]]).filter((q) => Math.abs(q[0]) <= 2 && Math.abs(q[1]) <= 2); if (pts.length > 1) g.path3(pts.map((q) => [q[0], q[1], zr[0]]), { c: 'ink', w: 2.4 }); }
      return nn < 1e-9 ? 'With $w = 0$ the neuron ignores its input and always answers $\\phi(b)$ = **' + f(phi(p.b)) + '**.' : 'The output depends on the input only through $w^\\top x + b$. Along the black line, where that is 0, it equals $\\phi(0)$ = ' + f(phi(0)) + '; the line lies ' + f(Math.abs(p.b) / nn) + ' from the origin. The length of $w$, **' + f(nn) + '**, sets how sharply the output changes across it.';
    }
  });

  const ACT = { sig: ['Sigmoid', sig, (a) => sig(a) * (1 - sig(a)), 'It flattens on both sides: a unit far from 0 passes almost no gradient, and its largest slope is only 0.25.'],
    tanh: ['Tanh', Math.tanh, (a) => 1 - Math.tanh(a) * Math.tanh(a), 'Like the sigmoid it saturates, but it is centered at 0 and its largest slope is 1.'],
    relu: ['ReLU', (a) => Math.max(0, a), (a) => (a > 0 ? 1 : 0), 'The slope is exactly 1 for positive inputs, so gradients pass unchanged; for negative inputs it is 0 and the unit is silent.'],
    leaky: ['Leaky ReLU', (a) => (a > 0 ? a : 0.1 * a), (a) => (a > 0 ? 1 : 0.1), 'A small slope (here 0.1) for negative inputs keeps a silent unit trainable.'],
    gelu: ['GELU', (a) => a * 0.5 * (1 + M.erf(a / Math.SQRT2)), (a) => 0.5 * (1 + M.erf(a / Math.SQRT2)) + a * M.npdf(a, 0, 1), 'A smooth relative of ReLU, $a\\,\\Phi(a)$, used in Transformers; it dips slightly below 0 for small negative inputs.'] };
  L.add('d:activation function', {
    name: 'Activation functions and their slopes',
    hint: 'Choose a function and drag the point. The orange curve is the slope, the factor a gradient is multiplied by when it passes back through the unit.',
    o: { fn: ['Function', Object.keys(ACT).map((k) => [k, ACT[k][0]]), 'relu'] },
    p: { a: ['$a$ input', -5, 5, 0.1, 1.2] },
    draw(g, p) {
      const A = ACT[p.fn];
      g.frame({ x: [-5, 5], y: [-1.3, 3], xl: 'a', xn: 'a' }).fn(A[1], { c: 0, w: 2.6, name: '\u03C6(a)' }).fn(A[2], { c: 1, w: 2, name: '\u03C6\u2032(a)', n: 400 }).vline(p.a, { al: 0.5 }).dot(p.a, A[2](p.a), { c: 1 }).handle('a', p.a, clamp(A[1](p.a), -1.3, 3), { c: 0, on: (x) => ({ a: x }) }).legend([[0, A[0]], [1, 'its slope']], { at: 'left' });
      return A[0] + ' at $a$ = ' + f(p.a) + ': value **' + f(A[1](p.a), 3) + '**, slope **' + f(A[2](p.a), 3) + '**. ' + A[3];
    }
  });

  L.add('d:representation learning', {
    name: 'A hidden layer moves the points', wide: true, h: 270,
    hint: 'Left: the four points of XOR, which no single line separates. Right: the same four points as two hidden units see them. Move the two thresholds until the orange and blue points can be split by one line in the right panel.',
    p: { t1: ['threshold of unit 1', -0.5, 2.5, 0.05, 0.5], t2: ['threshold of unit 2', -0.5, 2.5, 0.05, 1.5], k: ['sharpness', 1, 12, 0.5, 6] },
    draw(g, p) {
      const X = [[0, 0, -1], [1, 1, -1], [0, 1, 1], [1, 0, 1]], h1 = (q) => sig(p.k * (q[0] + q[1] - p.t1)), h2 = (q) => sig(p.k * (q[0] + q[1] - p.t2)), H = X.map((q) => [h1(q), h2(q), q[2]]), s = sepLine(H);
      g.frame({ box: [0, 0, 0.5, 1], x: [-0.6, 1.6], y: [-0.6, 1.6], equal: true, xl: 'x\u2081', yl: 'x\u2082', title: 'the inputs' });
      [[p.t1, 2], [p.t2, 3]].forEach(([t, c]) => g.path([[t + 3, -3], [t - 3, 3]], { c, w: 1.8, dash: [5, 4] }));
      X.forEach((q) => g.dot(q[0], q[1], { c: q[2] > 0 ? 1 : 0, r: 8 }));
      g.legend([[2, 'unit 1 switches on here', true], [3, 'unit 2 switches on here', true]], { at: 'left', v: 'bottom' });
      g.frame({ box: [0.5, 0, 1, 1], x: [-0.25, 1.25], y: [-0.25, 1.25], equal: true, xl: 'output of hidden unit 1', yl: 'hidden unit 2', title: 'what the hidden layer passes on' });
      if (s) drawLine(g, s, { c: 'good', w: 2.4 });
      H.forEach((q, i) => g.dot(q[0], q[1], { c: q[2] > 0 ? 1 : 0, r: 8, al: 0.9 }).text(q[0], q[1], '(' + X[i][0] + ',' + X[i][1] + ')', { dy: -15, size: 11 }));
      return (s && s.margin > 0.02 ? 'In the space of the two hidden units one straight line (green) now separates the classes, with a margin of **' + f(s.margin, 2) + '**. ' : 'With these thresholds the four points are **not** separable in the hidden space either. ') + 'The points (0,1) and (1,0) have the same sum, so both hidden units treat them alike and they land on the same spot: the layer has learned the feature that matters.';
    }
  });

  L.add('d:loss function', {
    name: 'Two losses for a true label of 1',
    hint: 'Drag the point toward a confident wrong answer, $\\hat y \\to 0$. The cross-entropy climbs without limit while the squared error levels off at 1, which is why classification uses the first.',
    p: { q: ['$\\hat y$ for the true class', 0.01, 1, 0.01, 0.3] },
    draw(g, p) {
      const ce = (q) => -Math.log(q), se = (q) => (1 - q) * (1 - q);
      g.frame({ x: [0, 1], y: [0, 5], xl: 'predicted probability of the true class', xn: '\u0177', yl: 'loss' }).fn(ce, { c: 0, w: 2.5, name: 'cross-entropy', from: 0.004, to: 1 }).fn(se, { c: 1, w: 2.5, name: 'squared error' }).dot(p.q, se(p.q), { c: 1, r: 5 }).handle('q', p.q, Math.min(5, ce(p.q)), { c: 0, on: (x) => ({ q: clamp(x, 0.01, 1) }) }).legend([[0, 'cross-entropy: \u2212log \u0177'], [1, 'squared error: (1 \u2212 \u0177)\u00B2']]);
      return 'At $\\hat y$ = ' + f(p.q) + ': cross-entropy **' + f(ce(p.q), 2) + '**, squared error **' + f(se(p.q), 2) + '**. Their slopes there are ' + f(-1 / p.q, 1) + ' and ' + f(-2 * (1 - p.q), 1) + ': the cross-entropy pushes much harder on a confident mistake.';
    }
  });

  /* ---------- chapter 2 ---------- */
  L.add('d:margin', {
    name: 'The widest street between two classes', grab: true, h: 290,
    hint: 'Drag the points. The black line is the separator that keeps the largest distance to the nearest point of either class; that distance is the margin. Drag a blue point in among the orange ones and no line is left.',
    init: () => ({ pts: [[-2.0, 1.4, 1], [-1.1, 2.0, 1], [-0.4, 0.9, 1], [-1.8, 0.1, 1], [0.9, -0.3, -1], [1.8, 0.6, -1], [1.3, -1.5, -1], [2.4, -0.9, -1]] }),
    draw(g, p, d) {
      const s = sepLine(d.pts);
      g.frame({ x: [-3.2, 3.2], y: [-2.4, 2.6], equal: true, xl: 'x\u2081', yl: 'x\u2082' });
      if (s) { const t = [-s.w[1], s.w[0]], band = [1, -1].map((sg) => [s.c + sg * s.margin].map((c) => [[c * s.w[0] - 20 * t[0], c * s.w[1] - 20 * t[1]], [c * s.w[0] + 20 * t[0], c * s.w[1] + 20 * t[1]]])[0]);
        g.path([band[0][0], band[0][1], band[1][1], band[1][0]], { c: 'accent', w: 0, fill: 'accent', fal: 0.12, close: true }); band.forEach((b) => g.path(b, { c: 'ink2', w: 1.2, dash: [4, 4] })); drawLine(g, s, { c: 'ink', w: 2.4 }); }
      d.pts.forEach((q, i) => { const dist = s ? Math.abs(q[0] * s.w[0] + q[1] * s.w[1] - s.c) : 9; if (s && dist < s.margin + 0.03) g.pix().circle(g.fr.X(q[0]), g.fr.Y(q[1]), 12, { c: 'gold', w: 2.5 }); g.handle('p' + i, q[0], q[1], { c: q[2] > 0 ? 0 : 1, r: 6, on: (x, y) => { q[0] = x; q[1] = y; } }); });
      return s ? 'Margin $\\gamma$ = **' + f(s.margin, 2) + '**: every point is at least that far from the line, and the ringed points are exactly that far. They alone fix the line; the others could move without changing it.' : 'These points are **not linearly separable**: no straight line has all the blue points on one side and all the orange ones on the other, so the margin is not defined and the perceptron would never stop updating.';
    }
  });

  L.add('d:weight initialization', {
    name: 'How the size of the signal travels through 30 layers',
    hint: 'Slide the variance. With a rectifier, 2 keeps the signal the same size at every layer; a little less and it dies out, a little more and it blows up. Switch to tanh: there the right value is 1.',
    p: { c: ['variance of a weight, times $n_{\\text{in}}$', 0.5, 4, 0.05, 2] },
    o: { act: ['Activation', [['relu', 'ReLU'], ['tanh', 'Tanh']], 'relu'] },
    x: { seed: 3 }, b: [['New weights', (p) => { p.seed++; }]],
    draw(g, p, d) {
      const n = 160, Ld = 30; if (d.seed !== p.seed) { d.seed = p.seed; const r = M.rng(p.seed + 40); d.z = Array.from({ length: Ld }, () => { const z = new Float32Array(n * n); for (let i = 0; i < n * n; i++) z[i] = r.n(); return z; }); const x = Array.from({ length: n }, () => r.n()), s0 = Math.sqrt(M.mean(x.map((v) => v * v))); d.x = x.map((v) => v / s0); }
      let h = Float64Array.from(d.x); const rms = [1], sd = Math.sqrt(p.c / n), relu = p.act === 'relu';
      for (let l = 0; l < Ld; l++) { const z = d.z[l], o = new Float64Array(n); let ss = 0; for (let i = 0; i < n; i++) { let a = 0; const off = i * n; for (let j = 0; j < n; j++) a += z[off + j] * h[j]; a *= sd; const v = relu ? (a > 0 ? a : 0) : Math.tanh(a); o[i] = v; ss += v * v; } h = o; rms.push(Math.sqrt(ss / n)); }
      const lo = 1e-8, hi = 1e8, cl = (v) => clamp(v, lo, hi), th = (l) => rms[0] * Math.pow(p.c / 2, l / 2);
      g.frame({ x: [0, Ld], y: [lo, hi], logy: true, xl: 'layer', xn: 'layer', yl: 'size of the activations', yt: [1e-8, 1e-4, 1, 1e4, 1e8] }).hline(1, { c: 'ink2' });
      if (p.act === 'relu') g.fn((l) => cl(th(l)), { c: 1, w: 2, dash: [6, 4], name: 'theory' });
      g.path(rms.map((v, l) => [l, cl(v)]), { c: 0, w: 2.5 }); rms.forEach((v, l) => g.dot(l, cl(v), { c: 0, r: 2.6, ring: false }));
      g.legend(relu ? [[0, 'a random network, ' + n + ' units wide'], [1, 'theory: \u00D7 \u221A(c/2) per layer', true]] : [[0, 'a random network, ' + n + ' units wide']], { at: 'left', v: p.c > (p.act === 'relu' ? 2 : 1) ? 'bottom' : 'top' });
      return 'After 30 layers the activations have root-mean-square size **' + f(rms[Ld]) + '**, from 1 at the input. ' + (p.act === 'relu' ? 'A rectifier lets through half of the mean square, so each layer multiplies it by about $c/2$ = ' + f(p.c / 2) + ': only $c = 2$, a variance of $2/n_{\\text{in}}$, keeps it steady (up to the chance wobble of one random network).' : 'Tanh has slope 1 at 0, so a variance of $1/n_{\\text{in}}$ keeps small signals steady; larger weights push the units into saturation, where the size stops growing but the gradients die.');
    }
  });

  /* ---------- chapter 3 ---------- */
  L.add('d:stochastic gradient descent', {
    name: 'A noisy gradient, and what a mini-batch does to it', grab: true,
    hint: 'The orange path uses the exact gradient. The blue one adds the noise of a mini-batch. Raise the batch size $B$: the noise shrinks like $1/\\sqrt{B}$. Lower $\\eta$: the cloud it ends in tightens. You can drag the starting point.',
    p: { lb: ['$B$ batch size', 0, 8, 1, 2, (v) => String(Math.pow(2, v))], eta: ['$\\eta$ step size', 0.02, 0.45, 0.01, 0.15] },
    x: { sx: -2.4, sy: 1.3, seed: 1 }, b: [['New noise', (p) => { p.seed++; }]],
    draw(g, p) {
      const B = Math.pow(2, p.lb), r = M.rng(p.seed + 60), sg = 3 / Math.sqrt(B), Q = (x, y) => 0.5 * (x * x + 4 * y * y), n = 120;
      g.frame({ x: [-3, 3], y: [-1.8, 1.8], xl: 'w\u2081', yl: 'w\u2082' }).contour(Q, [0.1, 0.5, 1.2, 2.5, 4.5, 7, 10], { c: 'line2', w: 1.3 });
      let x = p.sx, y = p.sy, a = p.sx, b = p.sy; const gd = [[a, b]], sgd = [[x, y]];
      for (let i = 0; i < n; i++) { a -= p.eta * a; b -= p.eta * 4 * b; gd.push([a, b]); x -= p.eta * (x + sg * r.n()); y -= p.eta * (4 * y + sg * r.n()); sgd.push([clamp(x, -9, 9), clamp(y, -9, 9)]); }
      g.path(gd, { c: 1, w: 2, dash: [5, 4] }).path(sgd, { c: 0, w: 1.5, al: 0.85 });
      sgd.slice(-60).forEach((q) => g.dot(q[0], q[1], { c: 0, r: 2.2, ring: false, al: 0.7 }));
      g.dot(0, 0, { c: 'good', r: 5 }).handle('s', p.sx, p.sy, { c: 'accent', on: (xx, yy) => ({ sx: xx, sy: yy }) }).legend([[0, 'mini-batch gradient'], [1, 'exact gradient', true]]);
      const tail = sgd.slice(-60), rad = Math.sqrt(M.mean(tail.map((q) => q[0] * q[0] + q[1] * q[1])));
      return 'With $B$ = ' + B + ' the noise in each gradient has standard deviation ' + f(sg) + ' (it falls like $1/\\sqrt B$). After the first approach the iterates do not settle: over the last 60 steps they stay about **' + f(rad, 2) + '** from the minimum. That distance shrinks with a smaller $\\eta$ or a larger $B$, which is why the step size is decayed during training.';
    }
  });

  L.add('d:saddle point', {
    three: true, name: 'Gradient descent near a saddle point',
    hint: 'Drag the starting point and turn the surface. Start close to the ridge line $w_2 = 0$: the path first runs toward the centre, where the gradient vanishes, lingers there, and only then slides off. A little noise gets it away sooner.',
    p: { eta: ['$\\eta$ step size', 0.02, 0.4, 0.01, 0.12], k: ['steps', 0, 150, 1, 70] },
    o: { nz: ['Noise in the gradient', [['0', 'None'], ['1', 'A little']], '0'] },
    x: { sx: -1.7, sy: 0.002, seed: 1 },
    draw(g, p) {
      const Q = (x, y) => 0.5 * (x * x - y * y), r = M.rng(p.seed + 80), nz = p.nz === '1' ? 0.05 : 0;
      g.view3({ x: [-2, 2], y: [-2, 2], z: [-2, 2], xl: 'w\u2081', yl: 'w\u2082', zl: 'Q' }).surf(Q, { n: 24, div: true, color: (x, y, z) => z / 2 });
      let x = p.sx, y = p.sy, out = -1, slow = 0; const pts = [[x, y, Q(x, y)]];
      for (let i = 0; i < p.k; i++) { x -= p.eta * (x + nz * r.n()); y -= p.eta * (-y + nz * r.n()); if (Math.hypot(x, y) < 0.15) slow++; if (Math.abs(y) > 2 || Math.abs(x) > 2) { out = i + 1; break; } pts.push([x, y, Q(x, y)]); }
      g.path3(pts, { c: 'ink', w: 2.2, dots: 1.8 }).dot3(0, 0, 0, { c: 'gold', r: 5 });
      g.handle3('s', p.sx, p.sy, Q, { c: 'accent', on: (a, b) => ({ sx: a, sy: b }) });
      return 'At the centre the gradient is zero, yet it is no minimum: the curvature is +1 along $w_1$ and \u22121 along $w_2$. From this start the path spends **' + slow + '** steps within 0.15 of the saddle' + (out > 0 ? ' and leaves the picture after ' + out + ' steps.' : ' and is at (' + f(x) + ', ' + f(y) + ') after ' + p.k + ' steps.') + ' Each step multiplies $w_1$ by ' + f(1 - p.eta, 2) + ' and $w_2$ by ' + f(1 + p.eta, 2) + ', so the smaller the starting $w_2$, the longer the wait.';
    }
  });

  L.add('d:newton\'s method', {
    name: 'A Newton step against a gradient step', grab: true,
    hint: 'Drag the point. Newton\u2019s method fits a parabola to the curve at that point (dashed) and jumps to its lowest point; the gradient step only knows the slope. Close to the minimum the Newton jump is almost perfect.',
    p: { eta: ['$\\eta$ for the gradient step', 0.05, 1.5, 0.05, 0.3] },
    x: { w: -2.4 },
    draw(g, p) {
      const F = (w) => Math.sqrt(1 + (w - 1) * (w - 1)) + 0.5 * w * w, d1 = (w) => (w - 1) / Math.sqrt(1 + (w - 1) * (w - 1)) + w, d2 = (w) => Math.pow(1 + (w - 1) * (w - 1), -1.5) + 1;
      let lo = -4, hi = 4; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (d1(m) > 0) hi = m; else lo = m; } const ws = (lo + hi) / 2;
      const w0 = p.w, wn = w0 - d1(w0) / d2(w0), wg = w0 - p.eta * d1(w0), model = (w) => F(w0) + d1(w0) * (w - w0) + 0.5 * d2(w0) * (w - w0) * (w - w0);
      g.frame({ x: [-3.5, 4], y: [0, 12], xl: 'w', xn: 'w', yl: 'Q(w)' }).fn(F, { c: 0, w: 2.6, name: 'Q(w)' }).fn(model, { c: 'ink2', w: 1.6, dash: [5, 4], name: 'parabola' }).vline(ws, { c: 'good' });
      g.seg(w0, F(w0), clamp(wn, -3.5, 4), model(wn), { c: 2, w: 1.5, al: 0.6 }).dot(clamp(wn, -3.5, 4), F(clamp(wn, -3.5, 4)), { c: 2, r: 6, label: 'Newton', lo: { dy: -14, dx: 0, a: 'center' }, lx: 0 }).dot(clamp(wg, -3.5, 4), F(clamp(wg, -3.5, 4)), { c: 1, r: 6, label: 'gradient', lo: { dy: 16, dx: 0, a: 'center' }, lx: 0 }).handle('w', w0, F(w0), { c: 0, on: (x) => ({ w: clamp(x, -3.4, 3.9) }) });
      const seq = [w0]; for (let i = 0; i < 4; i++) seq.push(seq[i] - d1(seq[i]) / d2(seq[i]));
      return 'From $w$ = ' + f(w0) + ' the Newton step lands at **' + f(wn, 3) + '** and the gradient step at **' + f(wg, 3) + '**; the minimum is at ' + f(ws, 3) + '. Distances to the minimum over four Newton steps: ' + seq.map((w) => f(Math.abs(w - ws), Math.abs(w - ws) < 0.001 ? 5 : 3)).join(' \u2192 ') + '. Once close, each step roughly squares the error.';
    }
  });

  /* ---------- chapter 4 ---------- */
  L.add('d:l1 penalty', {
    name: 'Why an L1 penalty gives exact zeros', grab: true, h: 290,
    hint: 'Drag $w^*$, the minimum without a penalty, and raise $\\lambda$. The L2 solution (orange) shrinks toward the origin but never reaches an axis. The L1 solution (blue) snaps onto an axis as soon as one coordinate of $w^*$ is smaller than $\\lambda$: a corner of the diamond.',
    p: { lam: ['$\\lambda$ penalty', 0, 2, 0.02, 0.6] },
    x: { ax: 1.5, ay: 0.4 },
    draw(g, p) {
      const st = (v) => Math.sign(v) * Math.max(Math.abs(v) - p.lam, 0), l1 = [st(p.ax), st(p.ay)], l2 = [p.ax / (1 + p.lam), p.ay / (1 + p.lam)], r1 = Math.abs(l1[0]) + Math.abs(l1[1]), r2 = Math.hypot(l2[0], l2[1]);
      g.frame({ x: [-2.2, 2.2], y: [-1.8, 1.8], equal: true, xl: 'w\u2081', yl: 'w\u2082' });
      [0.4, 0.8, 1.2, 1.6, 2.0, 2.4].forEach((R) => g.path(M.lin(73, 0, M.TAU).map((t) => [p.ax + R * Math.cos(t), p.ay + R * Math.sin(t)]), { c: 'line2', w: 1.2 }));
      if (r1 > 1e-9) g.path([[r1, 0], [0, r1], [-r1, 0], [0, -r1]], { c: 0, w: 2, fill: 0, fal: 0.1, close: true });
      if (r2 > 1e-9) g.path(M.lin(73, 0, M.TAU).map((t) => [r2 * Math.cos(t), r2 * Math.sin(t)]), { c: 1, w: 2, dash: [5, 4] });
      g.dot(l2[0], l2[1], { c: 1, r: 6 }).dot(l1[0], l1[1], { c: 0, r: 6.5 }).handle('a', p.ax, p.ay, { c: 'ink', label: 'w*', on: (x, y) => ({ ax: x, ay: y }) });
      g.legend([[0, 'L1: the diamond through its solution'], [1, 'L2: the circle through its solution', true], ['line2', 'levels of the loss']], { at: 'left', v: 'bottom' });
      const zeros = l1.filter((v) => v === 0).length;
      return 'L1 gives (**' + f(l1[0]) + '**, **' + f(l1[1]) + '**): each coordinate of $w^*$ is moved toward 0 by $\\lambda$ = ' + f(p.lam) + ' and set to exactly 0 if it was smaller' + (zeros ? ', as ' + (zeros === 2 ? 'both are' : 'one is') + ' here.' : '.') + ' L2 gives (' + f(l2[0]) + ', ' + f(l2[1]) + '): everything is divided by 1 + $\\lambda$, and nothing becomes exactly 0. (The loss here is $\\tfrac12\\lVert w - w^*\\rVert^2$.)';
    }
  });

  L.add('d:early stopping', {
    name: 'Training and test error over the steps of gradient descent',
    hint: 'Drag the marker. The training error can only fall, and in the end it drops below the noise level: the model is fitting the noise. The test error turns upward at that point. Raise the noise and the best moment to stop comes earlier.',
    p: { lt: ['$\\tau$ steps taken', 0, 4, 0.02, 1.5, (v) => int(Math.pow(10, v))], sg: ['noise in the labels', 0.2, 2, 0.05, 1] },
    draw(g, p) {
      // linear regression in the eigenbasis of the inputs: direction i has curvature lam_i and the truth has size 1/sqrt(i) there. After t steps
      // gradient descent has learned the share s_i(t) = 1 - (1 - eta lam_i)^t of the least-squares answer along it, signal and noise alike.
      const K = 30, n = 40, eta = 0.5, s2 = p.sg * p.sg, lam = M.lin(K, 1, K).map((i) => Math.pow(i, -1.5)), w2 = M.lin(K, 1, K).map((i) => 1 / i), nv = lam.map((l) => s2 / (n * l));
      const s = (l, t) => 1 - Math.pow(1 - eta * l, t), test = (t) => s2 + M.sum(lam.map((l, i) => l * (Math.pow(1 - s(l, t), 2) * w2[i] + Math.pow(s(l, t), 2) * nv[i]))), train = (t) => s2 * (1 - K / n) + M.sum(lam.map((l, i) => l * Math.pow(1 - s(l, t), 2) * (w2[i] + nv[i])));
      const ts = M.lin(161, 0, 4).map((e) => Math.pow(10, e)), best = ts.reduce((b, t) => (test(t) < test(b) ? t : b), ts[0]), tau = Math.pow(10, p.lt), top = Math.max(test(1), test(1e4)) * 1.08;
      g.frame({ x: [1, 1e4], y: [0, top], logx: true, xl: 'gradient steps', xn: 'steps', yl: 'mean squared error' }).hline(s2, { c: 'ink2' }).text(1e4, s2, 'noise level', { a: 'right', dy: -9, dx: -4, size: 11.5, c: 'ink2' });
      g.fn(train, { c: 1, w: 2.4, name: 'training' }).fn(test, { c: 0, w: 2.6, name: 'test' }).vline(best, { c: 'good' }).text(best, top, 'best', { dy: 10, dx: 5, a: 'left', size: 11.5, c: 'good', bold: true });
      g.dot(tau, train(tau), { c: 1, r: 5 }).handle('t', tau, test(tau), { c: 0, on: (x) => ({ lt: Math.log10(Math.max(1, x)) }) }).legend([[0, 'test error'], [1, 'training error']], { at: 'left', v: 'bottom' });
      return 'After **' + int(tau) + '** steps the test error is **' + f(test(tau), 3) + '** and the training error ' + f(train(tau), 3) + '; the noise alone accounts for ' + f(s2, 2) + '. The test error is lowest at about ' + int(best) + ' steps (' + f(test(best), 3) + '), and stopping there acts like weight decay with $\\alpha \\approx 1/(\\tau\\eta)$ = ' + f(1 / (best * eta), 3) + '. (A linear model with 30 weights and 40 training points, computed exactly.)';
    }
  });

  L.add('d:label smoothing', {
    name: 'A smoothed target', wide: true,
    hint: 'Raise $\\epsilon$: a little of the target\u2019s mass moves from the true class to all the others. The right panel shows what that does to the logits: with a one-hot target the best gap between the true class and the rest is infinite, with smoothing it is a finite number.',
    p: { eps: ['$\\epsilon$ smoothing', 0, 0.5, 0.01, 0.1], K: ['$K$ classes', 2, 10, 1, 5] },
    draw(g, p) {
      const K = p.K, hi = 1 - p.eps + p.eps / K, lo = p.eps / K, tgt = Array.from({ length: K }, (_, k) => (k === 0 ? hi : lo)), gap = (e) => Math.log((1 - e + e / K) / (e / K));
      g.frame({ box: [0, 0, 0.5, 1], x: [0, K], y: [0, 1.05], cats: M.lin(K, 1, K).map((k) => (k === 1 ? 'true' : String(k))), title: 'target distribution', yt: [0, 0.5, 1] }).bars(tgt, { c: (v, k) => (k === 0 ? 0 : 1), gap: 0.3, val: (v) => f(v, 2) });
      g.frame({ box: [0.5, 0, 1, 1], x: [0, 0.5], y: [0, 10], xl: '\u03B5', xn: '\u03B5', title: 'best gap between the true logit and the others', yt: [0, 5, 10] }).fn((e) => (e > 0 ? Math.min(10, gap(e)) : 10), { c: 2, w: 2.5, name: 'gap', from: 0.0005, to: 0.5 });
      if (p.eps > 0) g.handle('e', p.eps, Math.min(10, gap(p.eps)), { c: 2, on: (x) => ({ eps: x }) }); else g.handle('e', 0, 10, { c: 2, on: (x) => ({ eps: x }) });
      return 'The true class gets $1 - \\epsilon + \\epsilon/K$ = **' + f(hi, 3) + '** and each of the other ' + (K - 1) + ' gets $\\epsilon/K$ = **' + f(lo, 3) + '**. ' + (p.eps > 0 ? 'The cross-entropy is then smallest when the true logit exceeds the others by $\\log$(' + f(hi, 3) + ' / ' + f(lo, 3) + ') = **' + f(gap(p.eps), 2) + '**, so the weights are no longer pushed to grow for ever.' : 'With $\\epsilon = 0$ the loss can always be lowered by making the logit gap larger, without end.');
    }
  });

  const legendre = (x, K) => { const P = [1, x]; for (let k = 1; k < K; k++) P.push(((2 * k + 1) * x * P[k] - k * P[k - 1]) / (k + 1)); return P.slice(0, K + 1); };
  L.add('d:generalization gap', {
    name: 'Fitting polynomials of growing degree', wide: true, h: 280,
    hint: 'Drag the marker in the right panel to raise the degree. The training error keeps falling; the test error turns and climbs as the curve on the left starts to chase the noise. The distance between the two curves is the generalization gap.',
    p: { k: ['degree', 0, 14, 1, 3], n: ['training points', 10, 60, 1, 16], sg: ['noise', 0.05, 0.6, 0.05, 0.25] },
    x: { seed: 3 }, b: [['New data', (p) => { p.seed++; }]],
    draw(g, p, d) {
      const tr = (x) => Math.sin(2.5 * x) + 0.3 * x, key = [p.n, p.sg, p.seed].join('|');
      if (d.key !== key) { d.key = key; const r = M.rng(p.seed + 120); d.xs = Array.from({ length: p.n }, () => -1 + 2 * r()).sort((a, b) => a - b); d.ys = d.xs.map((x) => tr(x) + p.sg * r.n()); d.fit = {};
        const grid = M.lin(201, -1, 1); d.err = [];
        for (let k = 0; k <= Math.min(14, p.n - 1); k++) { const Ph = d.xs.map((x) => legendre(x, k)), A = Array.from({ length: k + 1 }, (_, i) => Array.from({ length: k + 1 }, (_, j) => M.sum(Ph.map((r2) => r2[i] * r2[j])) + (i === j ? 1e-9 : 0))), b = Array.from({ length: k + 1 }, (_, i) => M.sum(Ph.map((r2, q) => r2[i] * d.ys[q]))), c = M.solve(A, b), fh = (x) => M.dot(legendre(x, k), c);
          d.fit[k] = fh; d.err.push([M.mean(d.xs.map((x, q) => Math.pow(fh(x) - d.ys[q], 2))), M.mean(grid.map((x) => Math.pow(fh(x) - tr(x), 2))) + p.sg * p.sg]); } }
      const kmax = d.err.length - 1, k = Math.min(p.k, kmax), fh = d.fit[k];
      g.frame({ box: [0, 0, 0.5, 1], x: [-1, 1], y: [-2.2, 2.2], xl: 'x', xn: 'x', title: 'the fit of degree ' + k }).fn(tr, { c: 'ink2', w: 1.6, dash: [5, 4], name: 'truth' }).fn((x) => clamp(fh(x), -30, 30), { c: 0, w: 2.5, name: 'fit', n: 300 });
      d.xs.forEach((x, q) => g.dot(x, d.ys[q], { c: 1, r: 3.6 }));
      g.frame({ box: [0.5, 0, 1, 1], x: [0, 14], y: [0.001, 100], logy: true, xl: 'degree', xn: 'degree', title: 'mean squared error', yt: [0.001, 0.01, 0.1, 1, 10, 100] }).hline(p.sg * p.sg, { c: 'ink2' });
      g.path(d.err.map((e, i) => [i, clamp(e[0], 0.001, 100)]), { c: 1, w: 2.4 }).path(d.err.map((e, i) => [i, clamp(e[1], 0.001, 100)]), { c: 0, w: 2.6 }).dot(k, clamp(d.err[k][0], 0.001, 100), { c: 1, r: 5 }).handle('k', k, clamp(d.err[k][1], 0.001, 100), { c: 0, on: (x) => ({ k: clamp(Math.round(x), 0, kmax) }) }).legend([[0, 'test'], [1, 'training'], ['ink2', 'noise level', true]], { at: 'left', v: 'bottom' });
      const bestK = d.err.reduce((b, e, i) => (e[1] < d.err[b][1] ? i : b), 0);
      return 'Degree **' + k + '**: training error ' + f(d.err[k][0], 3) + ', test error ' + f(d.err[k][1], 3) + ', so the gap is **' + f(d.err[k][1] - d.err[k][0], 3) + '**. The test error is lowest at degree ' + bestK + '. With ' + p.n + ' points, degree ' + (p.n - 1) + ' can pass through every one of them.' + (p.k > kmax ? ' (Degrees above that are not drawn.)' : '');
    }
  });

  L.add('d:double descent', {
    name: 'Test error past the point of perfect fit',
    hint: 'A linear model on $p$ of 60 features is fitted to $n$ points; beyond $p = n$ it fits them exactly and the smallest such solution is taken. Drag the marker across the dashed line: the test error peaks there and then comes down again. More label noise makes the peak higher.',
    p: { pf: ['$p$ features used', 2, 60, 2, 12], n: ['$n$ training points', 12, 40, 2, 24], sg: ['label noise', 0, 1, 0.05, 0.3] },
    x: { seed: 1 }, b: [['New data', (p) => { p.seed++; }]],
    draw(g, p, d) {
      const D = 60, key = [p.n, p.sg, p.seed].join('|');
      if (d.key !== key) { d.key = key; const r = M.rng(p.seed + 140), T = 6, n = p.n, beta = Array.from({ length: D }, () => 1 / Math.sqrt(D)); d.ps = M.lin(30, 2, 60); d.test = d.ps.map(() => 0); d.train = d.ps.map(() => 0);
        for (let t = 0; t < T; t++) { const X = Array.from({ length: n }, () => Array.from({ length: D }, () => r.n())), y = X.map((row) => M.dot(row, beta) + p.sg * r.n());
          d.ps.forEach((pp, qi) => { const Xp = X.map((row) => row.slice(0, pp)); let w;
            if (pp <= n) { const A = Array.from({ length: pp }, (_, i) => Array.from({ length: pp }, (_, j) => { let s = 0; for (let q = 0; q < n; q++) s += Xp[q][i] * Xp[q][j]; return s + (i === j ? 1e-8 : 0); })), b = Array.from({ length: pp }, (_, i) => { let s = 0; for (let q = 0; q < n; q++) s += Xp[q][i] * y[q]; return s; }); w = M.solve(A, b); }
            else { const A = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => M.dot(Xp[i], Xp[j]) + (i === j ? 1e-8 : 0))), a = M.solve(A, y); w = Array.from({ length: pp }, (_, j) => { let s = 0; for (let q = 0; q < n; q++) s += Xp[q][j] * a[q]; return s; }); }
            let e = p.sg * p.sg; for (let j = 0; j < D; j++) { const df = (j < pp ? w[j] : 0) - beta[j]; e += df * df; } d.test[qi] += e / T; d.train[qi] += M.mean(Xp.map((row, q) => Math.pow(M.dot(row, w) - y[q], 2))) / T; }); } }
      const lo = 0.003, hi = 300, cl = (v) => clamp(v, lo, hi), qi = clamp(Math.round((p.pf - 2) / 2), 0, 29);
      g.frame({ x: [0, 60], y: [lo, hi], logy: true, xl: 'number of features p', xn: 'p', yl: 'mean squared error', yt: [0.01, 0.1, 1, 10, 100] }).vline(p.n, { c: 'ink' }).text(p.n, hi, 'p = n', { dy: 10, dx: 5, a: 'left', size: 11.5, bold: true });
      g.path(d.ps.map((pp, i) => [pp, cl(d.train[i])]), { c: 1, w: 2.2 }).path(d.ps.map((pp, i) => [pp, cl(d.test[i])]), { c: 0, w: 2.6 }).dot(d.ps[qi], cl(d.train[qi]), { c: 1, r: 5 }).handle('p', d.ps[qi], cl(d.test[qi]), { c: 0, on: (x) => ({ pf: clamp(Math.round(x / 2) * 2, 2, 60) }) }).legend([[0, 'test'], [1, 'training']], { v: 'bottom' });
      return 'With **' + d.ps[qi] + '** features and ' + p.n + ' training points: training error ' + f(d.train[qi], 3) + ', test error **' + f(d.test[qi], 2) + '**. ' + (d.ps[qi] < p.n ? 'Below $p = n$ this is the classical picture: more features, lower training error.' : d.ps[qi] === p.n ? 'At $p = n$ the model can only just fit the data, and the one solution that does is wild.' : 'Past $p = n$ every model fits the training data exactly; among them the one with the smallest weights gets smoother as $p$ grows, and the test error falls again.') + ' (Average of 6 random data sets.)';
    }
  });

  /* ---------- chapter 5 ---------- */
  L.add('d:dropout', {
    name: 'One of the thinned networks', wide: true, h: 260,
    hint: 'Press "New mask" a few times: each training step uses a different thinned network, and all of them share the same weights. Lower $p$ and fewer units survive. With the inverted form the surviving units are scaled up so that the next layer receives the same total on average.',
    p: { p: ['$p$ probability of keeping a unit', 0.1, 1, 0.05, 0.6] },
    o: { inv: ['Scale the survivors by $1/p$', [['0', 'No'], ['1', 'Yes']], '1'] },
    x: { seed: 12 }, b: [['New mask', (p) => { p.seed++; }]],
    draw(g, p) {
      const sizes = [4, 6, 6, 2], r = M.rng(p.seed + 160), keep = sizes.map((n, l) => Array.from({ length: n }, () => (l === 0 || l === 3 ? true : r() < p.p))), P = g.pix(), W = g.w, H = g.h;
      const X = (l) => W * (0.12 + 0.76 * l / 3), Y = (l, i) => H * (0.5 + (i - (sizes[l] - 1) / 2) * (0.78 / 6));
      for (let l = 0; l < 3; l++) for (let i = 0; i < sizes[l]; i++) for (let j = 0; j < sizes[l + 1]; j++) { const on = keep[l][i] && keep[l + 1][j]; P.line(X(l), Y(l, i), X(l + 1), Y(l + 1, j), { c: on ? 0 : 'line2', w: on ? 1.3 : 0.8, al: on ? 0.75 : 0.5, dash: on ? null : [2, 4] }); }
      sizes.forEach((n, l) => keep[l].forEach((k, i) => { P.circle(X(l), Y(l, i), 11, { fill: k ? (l === 0 ? 'ink2' : l === 3 ? 'good' : 0) : 'surface', c: k ? 'surface' : 'line2', w: 2 }); if (!k) { P.line(X(l) - 5, Y(l, i) - 5, X(l) + 5, Y(l, i) + 5, { c: 'bad', w: 2 }); P.line(X(l) + 5, Y(l, i) - 5, X(l) - 5, Y(l, i) + 5, { c: 'bad', w: 2 }); } }));
      ['inputs', 'hidden layer 1', 'hidden layer 2', 'outputs'].forEach((s, l) => P.text(X(l), H - 12, s, { size: 11.5, c: 'ink2', halo: false }));
      const kept = M.sum(keep[1].map(Number)) + M.sum(keep[2].map(Number)), k2 = M.sum(keep[2].map(Number)), sc = p.inv === '1' ? 1 / p.p : 1;
      return 'This mask keeps **' + kept + '** of the 12 hidden units: one of $2^{12}$ = 4,096 thinned networks. If every unit of hidden layer 2 sent out 1, an output unit would now receive ' + k2 + (p.inv === '1' ? ' \u00D7 1/' + f(p.p) + ' = **' + f(k2 * sc, 1) + '**, against 6 without dropout: the same on average, so nothing has to change at test time.' : ', against 6 without dropout: on average only the fraction $p$ = ' + f(p.p) + ' arrives, so at test time the weights have to be multiplied by $p$.');
    }
  });

  L.add('d:lipschitz continuity', {
    name: 'A bound on how fast a function can change', grab: true,
    hint: 'Drag the point along the curve. For a Lipschitz function the whole graph has to stay inside the shaded cone, wherever the point is. Lower the constant until the curve breaks out (red). Then switch to smoothness, where the bound is a pair of parabolas around the tangent.',
    o: { mode: ['Bound', [['lip', 'Lipschitz: a cone'], ['smooth', 'Smooth: parabolas']], 'lip'] },
    p: { c: ['constant $L$ or $\\beta$', 0.3, 4, 0.05, 1.3] },
    x: { x0: -0.6 },
    draw(g, p) {
      const F = (x) => Math.sin(1.5 * x) + 0.4 * x, d1 = (x) => 1.5 * Math.cos(1.5 * x) + 0.4, x0 = p.x0, y0 = F(x0), lip = p.mode === 'lip', need = lip ? 1.9 : 2.25;
      const up = (x) => (lip ? y0 + p.c * Math.abs(x - x0) : y0 + d1(x0) * (x - x0) + 0.5 * p.c * (x - x0) * (x - x0)), dn = (x) => (lip ? y0 - p.c * Math.abs(x - x0) : y0 + d1(x0) * (x - x0) - 0.5 * p.c * (x - x0) * (x - x0));
      g.frame({ x: [-3.5, 3.5], y: [-3, 3], xl: 'x', xn: 'x' }).band(up, dn, { c: 3, al: 0.16 }).fn(up, { c: 3, w: 1.4, n: 300 }).fn(dn, { c: 3, w: 1.4, n: 300 }).fn(F, { c: 0, w: 2.6, name: 'f(x)' });
      let bad = 0; const xs = M.lin(281, -3.5, 3.5), seg = []; xs.forEach((x) => { const out = F(x) > up(x) + 1e-9 || F(x) < dn(x) - 1e-9; if (out) { bad++; seg.push([x, F(x)]); } else if (seg.length) { g.path(seg.splice(0), { c: 'bad', w: 4 }); } }); if (seg.length) g.path(seg, { c: 'bad', w: 4 });
      g.handle('x', x0, y0, { c: 0, on: (x) => ({ x0: clamp(x, -3.4, 3.4) }) });
      return (lip ? '$\\lvert f(x) - f(y) \\rvert \\le L\\,\\lvert x - y \\rvert$ with $L$ = ' + f(p.c) + ': ' : '$\\lVert \\nabla f(x) - \\nabla f(y) \\rVert \\le \\beta\\,\\lVert x - y \\rVert$ with $\\beta$ = ' + f(p.c) + ': ') + (bad ? 'from this point the curve **leaves the bound** (red).' : 'from this point the curve stays inside the bound.') + ' For this function the smallest constant that works from every point is **' + need + '**, ' + (lip ? 'its steepest slope.' : 'its largest curvature. A smooth function cannot bend away from its tangent faster than a parabola, which is what guarantees progress for gradient descent with step $1/\\beta$.');
    }
  });

  /* ---------- chapter 6 ---------- */
  const PIMG = ['00000000', '00110000', '01111000', '01111100', '00111110', '00011110', '00001100', '00000000'].map((r) => [...r].map(Number));
  L.add('d:pooling', {
    name: 'Pooling a feature map', wide: true, h: 240,
    hint: 'Tap a cell on the right to see the 2 \u00D7 2 block it summarizes. Then shift the picture by one pixel: many pooled values do not change at all, which is the small tolerance to shifts that pooling buys.',
    o: { op: ['Pool with', [['max', 'Maximum'], ['avg', 'Average']], 'max'] },
    p: { sh: ['shift the picture right by', 0, 3, 1, 0] },
    x: { i: 1, j: 1 },
    draw(g, p) {
      const img = (s) => PIMG.map((r) => r.map((_, j) => (j - s >= 0 ? r[j - s] : 0))), pool = (I) => Array.from({ length: 4 }, (_, a) => Array.from({ length: 4 }, (_, b) => { const v = [I[2 * a][2 * b], I[2 * a][2 * b + 1], I[2 * a + 1][2 * b], I[2 * a + 1][2 * b + 1]]; return p.op === 'max' ? Math.max(...v) : M.mean(v); }));
      const I = img(p.sh), O = pool(I), O0 = pool(img(0)), i = clamp(p.i, 0, 3), j = clamp(p.j, 0, 3);
      const g1 = g.heat(I, { box: [0, 0, 0.56, 1], title: 'feature map, 8 \u00D7 8', min: 0, max: 1.5 }); g1.box(2 * i, 2 * j, 2 * i + 1, 2 * j + 1, 'accent', 3); g.pick('in', g1, (a, b) => ({ i: Math.floor(a / 2), j: Math.floor(b / 2) }));
      const g2 = g.heat(O, { box: [0.56, 0.1, 1, 0.9], title: 'after 2 \u00D7 2 pooling, stride 2', min: 0, max: 1.5, num: (v) => (Number.isInteger(v) ? String(v) : f(v, 2)) }); g2.mark(i, j, 'accent', 3); g.pick('out', g2, (a, b) => ({ i: a, j: b }));
      let same = 0; O.forEach((r, a) => r.forEach((v, b) => { if (Math.abs(v - O0[a][b]) < 1e-9) same++; }));
      return 'The marked output is the ' + (p.op === 'max' ? 'largest' : 'average') + ' of its four inputs: **' + f(O[i][j], 2) + '**. 64 numbers become 16.' + (p.sh ? ' With the picture shifted by ' + p.sh + (p.sh === 1 ? ' pixel' : ' pixels') + ', **' + same + '** of the 16 pooled values are the same as before the shift' + (p.sh === 2 ? ' (a shift by the stride moves the whole pooled map by one cell).' : '.') : '');
    }
  });

  L.add('d:parameter sharing', {
    name: 'What sharing the kernel saves',
    hint: 'Drag the point to larger images. A fully connected layer needs a weight for every pair of input and output positions, so its size grows with the fourth power of the width. A convolution reuses one small kernel everywhere: its size does not depend on the image at all.',
    p: { ln: ['image width $n$', 3, 9, 0.25, 5, (v) => int(Math.pow(2, v))], k: ['$k$ kernel width', 1, 7, 2, 3], C: ['channels in and out', 1, 64, 1, 16] },
    draw(g, p) {
      const n = Math.pow(2, p.ln), fc = (w) => Math.pow(w * w * p.C, 2), cv = () => p.k * p.k * p.C * p.C + p.C;
      g.frame({ x: [8, 512], y: [1, 1e14], logx: true, logy: true, xl: 'image width n (pixels)', xn: 'n', yl: 'weights in one layer', xt: [8, 32, 128, 512], yt: [1, 1e3, 1e6, 1e9, 1e12] }).fn(fc, { c: 1, w: 2.5, name: 'fully connected' }).fn(cv, { c: 0, w: 2.5, name: 'convolution' }).dot(n, cv(), { c: 0, r: 5 }).handle('n', n, fc(n), { c: 1, on: (x) => ({ ln: Math.log2(x) }) }).legend([[1, 'fully connected: (n\u00B2C)\u00B2'], [0, 'convolution: k\u00B2C\u00B2 + C']], { at: 'left' });
      return 'For a ' + int(n) + ' \u00D7 ' + int(n) + ' image with ' + p.C + ' channels in and out: a fully connected layer has about **' + f(fc(n)) + '** weights, a ' + p.k + ' \u00D7 ' + p.k + ' convolution **' + int(cv()) + '**. The same kernel is applied at every position, so what it learns in one corner it knows everywhere.';
    }
  });

  L.add('d:translation equivariance', {
    name: 'Shift the input and the feature map shifts with it', wide: true, h: 290,
    hint: 'Drag the bump sideways. The response of the edge detector below moves by exactly the same amount. Its maximum over all positions does not change at all: that is how a convolution followed by pooling recognizes a pattern wherever it is.',
    p: { s: ['position of the bump', 6, 33, 1, 14] },
    draw(g, p) {
      const n = 40, x = Array.from({ length: n }, (_, i) => Math.max(0, 1 - Math.abs(i - p.s) / 4)), y = x.map((_, i) => (i > 0 && i < n - 1 ? x[i + 1] - x[i - 1] : 0)), mx = Math.max(...y), at = y.indexOf(mx);
      g.frame({ box: [0, 0, 1, 0.5], x: [0, n], y: [-0.2, 1.2], title: 'input', yt: [0, 1], xt: [] }).bars(x, { c: 0, gap: 0.2 }).handle('s', p.s + 0.5, 1, { c: 'accent', on: (xx) => ({ s: Math.round(xx - 0.5) }) });
      g.frame({ box: [0, 0.48, 1, 1], x: [0, n], y: [-0.7, 0.7], title: 'after the kernel (\u22121, 0, 1)', xl: 'position', yt: [-0.5, 0, 0.5], xt: [0, 10, 20, 30, 40] }).bars(y, { c: (v) => (v >= 0 ? 1 : 2), gap: 0.2 }).hline(mx, { c: 'good' }).text(n, mx, 'maximum', { a: 'right', dy: -9, dx: -4, size: 11.5, c: 'good', bold: true });
      return 'The bump is at position **' + p.s + '**; the feature map has its largest response, ' + f(mx, 2) + ', at position **' + at + '**, always ' + (p.s - at) + ' to the left of the bump. Moving the input moves the output by the same amount, $f(Tx) = Tf(x)$, and the maximum itself stays ' + f(mx, 2) + ' wherever the bump is.';
    }
  });

  L.add('d:dense block', {
    name: 'Channels piling up in a dense block', wide: true,
    hint: 'Every layer reads the outputs of all the layers before it, stacked as channels, and adds a few of its own. Raise the growth rate or the number of layers and watch the input of the last layer grow, although no single layer is wide.',
    p: { k: ['growth rate $k$', 4, 48, 4, 12], Ln: ['layers', 2, 12, 1, 6], k0: ['channels entering the block', 8, 64, 8, 24] },
    draw(g, p) {
      const Ln = p.Ln, tot = p.k0 + Ln * p.k, top = tot * 1.1;
      g.frame({ x: [0, Ln + 1], y: [0, top], cats: M.lin(Ln, 1, Ln).map((l) => 'layer ' + l).concat(['out']), yl: 'channels read' });
      for (let l = 0; l <= Ln; l++) { g.rect(l + 0.2, 0, l + 0.8, p.k0, { fill: 'ink2', al: 0.75 }); for (let q = 0; q < l; q++) g.rect(l + 0.2, p.k0 + q * p.k, l + 0.8, p.k0 + (q + 1) * p.k - top * 0.006, { fill: q % 2 ? 1 : 0 }); g.text(l + 0.5, p.k0 + l * p.k, String(p.k0 + l * p.k), { dy: -9, size: 11.5, bold: l === Ln }); }
      g.legend([['ink2', 'the block\u2019s input'], [0, 'added by earlier layers'], [1, '(alternating colors)']], { at: 'left' });
      return 'Layer ' + Ln + ' reads ' + p.k0 + ' + ' + (Ln - 1) + '\u00B7' + p.k + ' = **' + (p.k0 + (Ln - 1) * p.k) + '** channels and adds ' + p.k + '; the block hands on **' + tot + '**. There are $L(L+1)/2$ = ' + (Ln * (Ln + 1) / 2) + ' direct connections among its ' + Ln + ' layers, so every layer gets the gradient straight from the loss.';
    }
  });

  /* ---------- chapter 7 ---------- */
  L.add('d:gradient clipping', {
    name: 'Clipping the gradient by its norm', grab: true, h: 270,
    hint: 'Drag the tip of the gradient. Inside the circle of radius $c$ nothing happens. Outside it the vector is shortened to the circle; its direction is kept, so the step is smaller but still downhill.',
    p: { c: ['$c$ threshold', 0.3, 3, 0.05, 1.2] },
    x: { gx: 2.1, gy: 1.5 },
    draw(g, p) {
      const gn = Math.hypot(p.gx, p.gy), clip = gn > p.c, k = clip ? p.c / gn : 1;
      g.frame({ x: [-3.2, 3.2], y: [-2.6, 2.6], equal: true });
      g.path(M.lin(97, 0, M.TAU).map((t) => [p.c * Math.cos(t), p.c * Math.sin(t)]), { c: 'ink2', w: 1.5, dash: [5, 4], fill: 0, fal: 0.07 });
      g.seg(0, 0, p.gx, p.gy, { c: 1, w: 2, arrow: true, al: clip ? 0.55 : 1, dash: clip ? [5, 4] : null }); if (clip) g.seg(0, 0, p.gx * k, p.gy * k, { c: 0, w: 3, arrow: true });
      g.handle('g', p.gx, p.gy, { c: 1, label: 'g', on: (x, y) => ({ gx: x, gy: y }) }).legend(clip ? [[1, 'gradient', true], [0, 'clipped gradient'], ['ink2', 'radius c', true]] : [[1, 'gradient'], ['ink2', 'radius c', true]], { at: 'left', v: 'bottom' });
      return '$\\lVert g \\rVert$ = **' + f(gn) + '**, ' + (clip ? 'above $c$ = ' + f(p.c) + ': the gradient is multiplied by $c/\\lVert g \\rVert$ = **' + f(k) + '**.' : 'not above $c$ = ' + f(p.c) + ': the gradient is used as it is.') + ' A single huge gradient, as on the cliff of an exploding recurrent network, can then no longer throw the weights far away.';
    }
  });

  /* ---------- chapter 8 ---------- */
  L.add('d:echo state network', {
    name: 'The echo of one pulse in a random reservoir',
    hint: 'The recurrent weights are random and are never trained; only their overall scale is chosen. Keep it below about 1 and the pulse fades: the state is an echo of recent inputs. Push it above 1 and the reservoir keeps itself busy, whatever the input was.',
    p: { rho: ['scale of the recurrent weights', 0.3, 1.8, 0.05, 0.9], u: ['size of the input pulse', 0.2, 2, 0.1, 1] },
    x: { seed: 1 }, b: [['New reservoir', (p) => { p.seed++; }]],
    draw(g, p, d) {
      const n = 40, T = 60; if (d.seed !== p.seed) { d.seed = p.seed; const r = M.rng(p.seed + 200); d.W = Array.from({ length: n }, () => Array.from({ length: n }, () => r.n() / Math.sqrt(n))); d.U = Array.from({ length: n }, () => r.n()); }
      let h = new Array(n).fill(0); const tr = [], nm = [];
      for (let t = 0; t < T; t++) { const x = t === 3 ? p.u : 0; h = d.W.map((row, i) => Math.tanh(p.rho * M.dot(row, h) + d.U[i] * x)); tr.push(h.slice(0, 6)); nm.push(M.norm(h) / Math.sqrt(n)); }
      g.frame({ x: [0, T], y: [-1.05, 1.05], xl: 'time step', xn: 't', yl: 'state of six of the 40 units', yt: [-1, 0, 1] }).vline(3, { c: 'accent', w: 1.6 }).text(3, 1.05, 'pulse', { dy: 10, dx: 5, a: 'left', size: 11.5, c: 'accent', bold: true });
      for (let k = 0; k < 6; k++) g.path(tr.map((row, t) => [t, row[k]]), { c: k % 4, w: 1.5, al: 0.85 });
      g.path(nm.map((v, t) => [t, v]), { c: 'ink', w: 2.6 }).legend([['ink', 'average size of the whole state']]);
      const late = M.mean(nm.slice(-10));
      return 'Fifty steps after the pulse the state has average size **' + f(late) + '**. ' + (late < 0.01 ? 'It has faded: the reservoir forgets, so its state depends on recent inputs only. That fading memory is the echo state property, and it is what lets a simple linear readout be trained on top.' : late < 0.2 ? 'It fades slowly: the reservoir has a long memory and is close to the edge.' : 'It has not faded: the reservoir sustains its own activity, and its state no longer tells you what the input was.');
    }
  });
})();
