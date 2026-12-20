/* Demos for the Foundations world. */
(() => {
  'use strict';
  const A = window.App, h = A.h, D = window.Demos, P = window.Plot, LA = window.LA;
  const cheb = (x, d) => { const t = [1, x]; for (let k = 2; k <= d; k++) t.push(2 * x * t[k - 1] - t[k - 2]); return t.slice(0, d + 1); };
  const mse = (a, b) => a.reduce((s, v, i) => s + (v - b[i]) ** 2, 0) / a.length;

  D.reg('polyfit', {
    title: 'Bias, variance and the polynomial degree', unit: 'intro',
    blurb: 'Fit a polynomial to noisy samples of a sine curve. Filled points are training data, hollow points are test data the fit never saw.',
    missions: [{ id: 'best', text: 'Set the degree with the lowest test error for this sample' }, { id: 'over', text: 'Overfit: training error below 0.01 while test error is above 0.5' }, { id: 'under', text: 'Underfit: both errors above 0.3' }],
    mount(host, api) {
      const f = (x) => Math.sin(2 * Math.PI * x); let seed = 3, train = [], test = [];
      const c1 = P.chart({ w: 520, h: 330, x: [0, 1], y: [-2, 2], xl: 'x', yl: 'y', label: 'Data, the true curve and the fitted polynomial' });
      const c2 = P.chart({ w: 520, h: 330, x: [0, 12], y: [0.005, 50], logy: true, xl: 'polynomial degree', yl: 'mean squared error', xt: [0, 2, 4, 6, 8, 10, 12], label: 'Training and test error for each degree' });
      const out = D.readout(), fit = (d) => { const X = train.map((p) => cheb(2 * p[0] - 1, d)), w = LA.lstsq(X, train.map((p) => p[1]), 1e-9), g = (x) => LA.dot(cheb(2 * x - 1, d), w); return { g, tr: mse(train.map((p) => g(p[0])), train.map((p) => p[1])), te: mse(test.map((p) => g(p[0])), test.map((p) => p[1])) }; };
      const deg = D.slider('Degree', 0, 12, 1, 1, null, draw), noise = D.slider('Noise', 0.05, 0.6, 0.05, 0.25, (v) => v.toFixed(2), sample), n = D.slider('Training points', 8, 40, 1, 15, null, sample);
      function sample() { const r = D.rng(seed); train = Array.from({ length: n.get() }, () => { const x = r.u(); return [x, f(x) + noise.get() * r.n()]; }); test = Array.from({ length: 60 }, () => { const x = r.u(); return [x, f(x) + noise.get() * r.n()]; }); draw(); }
      function draw() {
        const d = deg.get(), all = Array.from({ length: 13 }, (_, k) => fit(k)), cur = all[d], best = all.reduce((b, e, k) => (e.te < all[b].te ? k : b), 0);
        c1.clear().fn(f, 'mute', 1.5, '5 4').fn((x) => A.clamp(cur.g(x), -5, 5), 'C1', 2.5).dots(test, 'C0', 3, true, 0.7).dots(train, 'C0', 4.5);
        c2.clear().line(all.map((e, k) => [k, Math.max(e.tr, 0.005)]), 'C0', 2).line(all.map((e, k) => [k, Math.min(e.te, 50)]), 'C1', 2).dots([[d, Math.max(cur.tr, 0.005)]], 'C0', 5).dots([[d, Math.min(cur.te, 50)]], 'C1', 5).vline(d, 'mute');
        out.set([['training error', cur.tr.toFixed(3)], ['test error', cur.te.toFixed(3), cur.te > 2 * all[best].te ? 'bad' : 'good'], ['lowest test error at degree', String(best)]]);
        if (d === best) api.done('best'); if (cur.tr < 0.01 && cur.te > 0.5) api.done('over'); if (cur.tr > 0.3 && cur.te > 0.3) api.done('under');
      }
      host.append(D.row(deg, noise, n, A.btn('New sample', () => { seed++; sample(); }, '', 'redo')), h('div', { class: 'demo-cols' }, h('div', null, c1.svg, P.legend([['var(--c0)', 'training data', 'dot'], ['var(--c1)', 'fit', 'line'], ['var(--ink3)', 'truth', 'line', '5 4']])), h('div', null, c2.svg, P.legend([['var(--c0)', 'training error', 'line'], ['var(--c1)', 'test error', 'line']]))), out.el);
      sample();
    }
  });
})();

/* ---------- unit 2: the Bayes classifier and least squares ---------- */
(() => {
  'use strict';
  const A = window.App, h = A.h, D = window.Demos, P = window.Plot, LA = window.LA;
  D.reg('bayes2', {
    title: 'The Bayes classifier for two Gaussian classes', unit: 'linear',
    blurb: 'Class A is centered at 0. Each curve is a prior times a class density, and the classifier picks whichever curve is higher. The shaded overlap is the error no classifier can avoid.',
    missions: [{ id: 'low', text: 'Bring the Bayes error below 5%' }, { id: 'prior', text: 'Keep the default mean and widths, and push the threshold above 1.5 using only the prior' }, { id: 'two', text: 'Make the best rule need two thresholds' }],
    mount(host, api) {
      const g = (x, m, s) => Math.exp(-0.5 * ((x - m) / s) ** 2) / (s * Math.sqrt(2 * Math.PI)), slot = h('div'), out = D.readout();
      const mu = D.slider('Mean of class B', -1, 5, 0.1, 2, (v) => v.toFixed(1), draw), s1 = D.slider('Width of class A', 0.4, 2, 0.1, 1, (v) => v.toFixed(1), draw), s2 = D.slider('Width of class B', 0.4, 2, 0.1, 1, (v) => v.toFixed(1), draw), pr = D.slider('Prior of class A', 0.05, 0.95, 0.05, 0.5, (v) => Math.round(v * 100) + '%', draw);
      function draw() {
        const a = (x) => pr.get() * g(x, 0, s1.get()), b = (x) => (1 - pr.get()) * g(x, mu.get(), s2.get()), N = 700, lo = -5, hi = 8, xs = Array.from({ length: N + 1 }, (_, i) => lo + (hi - lo) * i / N);
        let err = 0, top = 0; const cuts = [];
        xs.forEach((x, i) => { const va = a(x), vb = b(x), d0 = i ? a(xs[i - 1]) - b(xs[i - 1]) : 0; err += Math.min(va, vb) * (hi - lo) / N; top = Math.max(top, va, vb); if (i && (va - vb) * d0 < 0 && Math.max(va, vb) > 1e-4) cuts.push(xs[i - 1] + (x - xs[i - 1]) * d0 / (d0 - (va - vb))); });
        const c = P.chart({ w: 640, h: 300, x: [lo, hi], y: [0, top * 1.12], xl: 'measurement x', yl: 'prior × density', label: 'Prior-weighted densities of the two classes with the decision thresholds' });
        c.band(xs.map((x) => [x, 0]), xs.map((x) => [x, Math.min(a(x), b(x))]), 'bad', 0.35).fn(a, 'C0', 2.5, null, 300).fn(b, 'C1', 2.5, null, 300);
        cuts.forEach((x) => c.vline(x, 'ink', '5 4', 'x = ' + x.toFixed(2)));
        slot.replaceChildren(c.svg, P.legend([['var(--c0)', 'class A', 'line'], ['var(--c1)', 'class B', 'line'], ['var(--bad)', 'unavoidable error', 'box']]));
        out.set([['Bayes error', (100 * err).toFixed(1) + '%', err < 0.05 ? 'good' : ''], ['thresholds', cuts.length ? cuts.map((x) => x.toFixed(2)).join(', ') : 'none: one class always wins']]);
        if (err < 0.05) api.done('low'); if (cuts.length >= 2) api.done('two');
        if (Math.abs(mu.get() - 2) < 1e-9 && s1.get() === 1 && s2.get() === 1 && cuts.length === 1 && cuts[0] > 1.5) api.done('prior');
      }
      host.append(D.row(mu, s1, s2, pr), slot, out.el); draw();
    }
  });

  D.reg('lsq', {
    title: 'Least squares, one point at a time', unit: 'linear',
    blurb: 'Drag the points, or click empty space to add one. The line minimizes the total area of the squares, which is why a single far-away point pulls so hard.',
    missions: [{ id: 'flip', text: 'Make the slope negative by dragging a single point' }, { id: 'tight', text: 'Arrange the points so that $R^2$ exceeds 0.97' }, { id: 'out', text: 'Add one outlier that changes the slope by more than 0.3' }],
    mount(host, api) {
      const r = D.rng(11), start = Array.from({ length: 8 }, (_, i) => [1 + i * 1.1, A.clamp(2 + 0.6 * (1 + i * 1.1) + 0.7 * r.n(), 0.5, 9.5)]), pts = start.map((p) => p.slice());
      const c = P.chart({ w: 520, h: 510, x: [0, 10], y: [0, 10], xl: 'x', yl: 'y', label: 'Draggable points with their least-squares line' }), out = D.readout(), sq = D.toggle('Show the squares', true, draw);
      let moved = new Set(), slopeBeforeAdd = null;
      const fit = () => { const n = pts.length, mx = pts.reduce((s, p) => s + p[0], 0) / n, my = pts.reduce((s, p) => s + p[1], 0) / n; let sxy = 0, sxx = 0, syy = 0; pts.forEach((p) => { sxy += (p[0] - mx) * (p[1] - my); sxx += (p[0] - mx) ** 2; syy += (p[1] - my) ** 2; }); const m = sxy / (sxx || 1e-9), b = my - m * mx; let rss = 0; pts.forEach((p) => { rss += (p[1] - m * p[0] - b) ** 2; }); return { m, b, rss, r2: syy ? 1 - rss / syy : 1 }; };
      function draw(k) {
        if (k >= 0) moved.add(k);
        const f = fit(); c.clear();
        if (sq.get()) pts.forEach((p) => { const yh = f.m * p[0] + f.b, e = Math.abs(p[1] - yh), x0 = c.X(p[0]), w = c.X(p[0] + e) - x0, y0 = c.Y(Math.max(p[1], yh)); c.g.append(P.el('rect', { x: x0, y: y0, width: w, height: w, style: 'fill:var(--c7);opacity:.16;stroke:var(--c7);stroke-width:1' })); });
        c.fn((x) => f.m * x + f.b, 'C1', 2.5).dots(pts, 'C0', 7);
        out.set([['slope', f.m.toFixed(2), f.m < 0 ? 'bad' : ''], ['intercept', f.b.toFixed(2)], ['sum of squares', f.rss.toFixed(2)], ['R²', f.r2.toFixed(3)]]);
        if (f.m < 0 && moved.size === 1 && pts.length === 8) api.done('flip');
        if (f.r2 > 0.97 && pts.length >= 6) api.done('tight');
        if (slopeBeforeAdd != null && pts.length === 9 && Math.abs(f.m - slopeBeforeAdd) > 0.3) api.done('out');
      }
      D.draggable(c, pts, draw, { add: (p) => { if (pts.length < 14) { if (pts.length === 8) slopeBeforeAdd = fit().m; pts.push([A.clamp(p[0], 0, 10), A.clamp(p[1], 0, 10)]); } } });
      host.append(D.row(sq, A.btn('Reset the points', () => { pts.length = 0; start.forEach((p) => pts.push(p.slice())); moved = new Set(); slopeBeforeAdd = null; draw(-1); }, '', 'redo')), h('div', { style: { maxWidth: '520px' } }, c.svg), out.el); draw(-1);
    }
  });
})();

/* ---------- unit 3: logistic regression and nearest neighbors ---------- */
(() => {
  'use strict';
  const A = window.App, h = A.h, D = window.Demos, P = window.Plot;
  const sig = (z) => 1 / (1 + Math.exp(-z));
  D.reg('logreg', {
    title: 'Gradient descent on a logistic regression', unit: 'logistic',
    blurb: 'Each step moves the weights against the gradient of the cross-entropy. The solid line is where the model says 50%, the dashed lines 10% and 90%.',
    missions: [{ id: 'fast', text: 'Get the loss below 0.25 in at most 40 steps' }, { id: 'div', text: 'Pick a learning rate that makes the loss rise three steps in a row' }, { id: 'sep', text: 'Separate the classes fully and train until the weight norm passes 8' }],
    mount(host, api) {
      let pts = [], w = [0, 0, 0], hist = [], ups = 0;
      const c = P.chart({ w: 500, h: 400, x: [-5, 5], y: [-4, 4], xl: 'feature 1', yl: 'feature 2', label: 'Two classes and the current decision boundary' }), right = h('div'), out = D.readout();
      const eta = D.slider('Learning rate', -2, 1.6, 0.1, -0.3, (v) => Math.pow(10, v).toPrecision(2)), gap = D.slider('Class separation', 0.4, 3.2, 0.1, 1.5, (v) => v.toFixed(1), reset);
      const loss = () => pts.reduce((s, p) => { const q = A.clamp(sig(w[0] * p[0] + w[1] * p[1] + w[2]), 1e-12, 1 - 1e-12); return s - (p[2] ? Math.log(q) : Math.log(1 - q)); }, 0) / pts.length;
      function reset() { const r = D.rng(5), g = gap.get(); pts = []; for (let i = 0; i < 40; i++) { pts.push([-g + r.n(), -g / 2 + r.n(), 0]); pts.push([g + r.n(), g / 2 + r.n(), 1]); } w = [0, 0, 0]; hist = [loss()]; ups = 0; draw(); }
      function step() { const g = [0, 0, 0], lr = Math.pow(10, eta.get()); pts.forEach((p) => { const e = sig(w[0] * p[0] + w[1] * p[1] + w[2]) - p[2]; g[0] += e * p[0]; g[1] += e * p[1]; g[2] += e; }); for (let k = 0; k < 3; k++) w[k] -= lr * g[k] / pts.length; const L = loss(); ups = L > hist[hist.length - 1] + 1e-9 ? ups + 1 : 0; hist.push(L); if (ups >= 3) api.done('div'); if (L < 0.25 && hist.length - 1 <= 40) api.done('fast'); if (Math.hypot(w[0], w[1]) > 8 && gap.get() >= 2.6) api.done('sep'); }
      function draw() {
        c.clear().dots(pts.map((p) => [p[0], p[1], p[2] ? 'var(--c1)' : 'var(--c0)']), null, 4.5);
        const nrm = Math.hypot(w[0], w[1]);
        if (nrm > 1e-6) [[0, 'ink', null, 2.4], [Math.log(9), 'mute', '5 4', 1.4], [-Math.log(9), 'mute', '5 4', 1.4]].forEach((q) => { const f = Math.abs(w[1]) > Math.abs(w[0]) ? [[-5, (q[0] - w[2] + 5 * w[0]) / w[1]], [5, (q[0] - w[2] - 5 * w[0]) / w[1]]] : [[(q[0] - w[2] + 4 * w[1]) / w[0], -4], [(q[0] - w[2] - 4 * w[1]) / w[0], 4]]; c.line(f, q[1], q[3], q[2]); });
        const n = hist.length - 1, c2 = P.chart({ w: 500, h: 400, x: [0, Math.max(50, n)], y: [0, Math.max(1, Math.min(6, Math.max(...hist) * 1.1))], xl: 'step', yl: 'cross-entropy loss', label: 'Loss after each step' });
        c2.line(hist.map((v, i) => [i, Math.min(v, 6)]), 'C6', 2.2).hline(0.25, 'mute', '5 4', 'mission target');
        right.replaceChildren(c2.svg);
        out.set([['step', String(n)], ['loss', hist[n].toFixed(3)], ['weight norm', nrm.toFixed(2)], ['accuracy', Math.round(100 * pts.filter((p) => (w[0] * p[0] + w[1] * p[1] + w[2] > 0) === !!p[2]).length / pts.length) + '%']]);
      }
      const run = D.loop(() => { step(); draw(); return hist.length % 50 !== 1; });
      host.append(D.row(eta, gap, A.btn('Step', () => { step(); draw(); }, 'pri'), A.btn('Run 50 steps', () => run.start(), '', 'play'), A.btn('Reset the weights', () => { run.stop(); reset(); }, 'ghost', 'redo')), h('div', { class: 'demo-cols' }, h('div', null, c.svg), right), out.el);
      reset();
    }
  });

  D.reg('knn', {
    title: 'Nearest neighbors and the choice of k', unit: 'logistic',
    blurb: 'The colored regions show what a k-nearest-neighbor classifier predicts everywhere. Click the picture to add a training point of the selected class.',
    missions: [{ id: 'best', text: 'Set $k$ to the value with the best held-out accuracy' }, { id: 'blur', text: 'Raise $k$ until held-out accuracy falls below 80%' }, { id: 'isle', text: 'With $k = 1$, plant one point inside the other class and create an island' }],
    mount(host, api) {
      const r = D.rng(21), moon = (n, cls) => Array.from({ length: n }, () => { const t = Math.PI * r.u(); return cls ? [1 - Math.cos(t) + 0.28 * r.n(), 0.5 - Math.sin(t) + 0.28 * r.n(), 1] : [Math.cos(t) + 0.28 * r.n(), Math.sin(t) + 0.28 * r.n(), 0]; });
      const train = moon(40, 0).concat(moon(40, 1)), test = moon(120, 0).concat(moon(120, 1)), n0 = train.length;
      const cv = D.canvas(520, 400), xr = [-1.9, 2.9], yr = [-1.5, 2], X = (x) => (x - xr[0]) / (xr[1] - xr[0]) * cv.W, Y = (y) => cv.H - (y - yr[0]) / (yr[1] - yr[0]) * cv.H, right = h('div'), out = D.readout();
      const k = D.slider('k', 1, 79, 2, 5, null, draw), cls = D.select('New points are', [['0', 'class A'], ['1', 'class B']], '1');
      const vote = (x, y, kk, skip) => { const d = []; for (let i = 0; i < train.length; i++) if (i !== skip) d.push([(train[i][0] - x) ** 2 + (train[i][1] - y) ** 2, train[i][2]]); d.sort((a, b) => a[0] - b[0]); let s = 0; const m = Math.min(kk, d.length); for (let i = 0; i < m; i++) s += d[i][1]; return s / m; };
      const acc = (set, kk) => set.filter((p) => (vote(p[0], p[1], kk) > 0.5) === !!p[2]).length / set.length;
      function draw() {
        const kk = k.get(), g = cv.g, nx = 52, ny = 40, c0 = D.css('--c0'), c1 = D.css('--c1');
        g.clearRect(0, 0, cv.W, cv.H);
        for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const v = vote(xr[0] + (i + 0.5) / nx * (xr[1] - xr[0]), yr[1] - (j + 0.5) / ny * (yr[1] - yr[0]), kk); g.globalAlpha = 0.1 + 0.3 * Math.abs(v - 0.5) * 2; g.fillStyle = v > 0.5 ? c1 : c0; g.fillRect(i * cv.W / nx, j * cv.H / ny, cv.W / nx + 0.5, cv.H / ny + 0.5); }
        g.globalAlpha = 1;
        train.forEach((p, i) => { g.beginPath(); g.arc(X(p[0]), Y(p[1]), i >= n0 ? 7 : 4.5, 0, 7); g.fillStyle = p[2] ? c1 : c0; g.fill(); g.lineWidth = i >= n0 ? 2.5 : 1.2; g.strokeStyle = D.css(i >= n0 ? '--ink' : '--surface'); g.stroke(); });
        const ks = []; for (let q = 1; q <= 79; q += 2) ks.push([q, acc(test, q)]);
        const best = ks.reduce((b, e) => (e[1] > b[1] ? e : b), ks[0]), cur = ks.find((e) => e[0] === kk);
        const c2 = P.chart({ w: 500, h: 400, x: [0, 80], y: [0.4, 1], xl: 'k', yl: 'held-out accuracy', yf: (v) => Math.round(v * 100) + '%', label: 'Held-out accuracy for each k' });
        c2.line(ks, 'C2', 2.2).dots([cur], 'C2', 6).vline(kk, 'mute');
        right.replaceChildren(c2.svg);
        out.set([['training accuracy', Math.round(100 * acc(train, kk)) + '%'], ['held-out accuracy', Math.round(100 * cur[1]) + '%', cur[1] >= best[1] ? 'good' : ''], ['best k', String(best[0])]]);
        if (kk === best[0]) api.done('best'); if (cur[1] < 0.8) api.done('blur');
        if (kk === 1 && train.slice(n0).some((p) => (vote(p[0], p[1], 3, train.indexOf(p)) > 0.5) !== !!p[2])) api.done('isle');
      }
      cv.el.addEventListener('click', (ev) => { const p = cv.pt(ev); if (train.length < n0 + 12) { train.push([xr[0] + p[0] / cv.W * (xr[1] - xr[0]), yr[1] - p[1] / cv.H * (yr[1] - yr[0]), +cls.get()]); draw(); } });
      cv.el.setAttribute('role', 'img'); cv.el.setAttribute('aria-label', 'Decision regions of the nearest-neighbor classifier with the training points');
      host.append(D.row(k, cls, A.btn('Remove added points', () => { train.length = n0; draw(); }, 'ghost', 'redo')), h('div', { class: 'demo-cols' }, h('div', null, cv.el, P.legend([['var(--c0)', 'class A', 'dot'], ['var(--c1)', 'class B', 'dot']])), right), out.el);
      draw();
    }
  });
})();

/* ---------- unit 4: optimizers on loss surfaces (also used by gradient golf), and regularization paths ---------- */
(() => {
  'use strict';
  const A = window.App, h = A.h, D = window.Demos, P = window.Plot, LA = window.LA;
  const SURF = D.surfaces = {
    bowl: { name: 'Round bowl', f: (x, y) => 0.5 * (x * x + y * y), x: [-3, 3], y: [-3, 3], mins: [[0, 0]] },
    ravine: { name: 'Ravine', f: (x, y) => 0.5 * (0.5 * x * x + 12 * y * y), x: [-3, 3], y: [-1.6, 1.6], mins: [[0, 0]] },
    banana: { name: 'Curved valley', f: (x, y) => (1 - x) ** 2 + 5 * (y - x * x) ** 2, x: [-2, 2], y: [-1, 3], mins: [[1, 1]] },
    wells: { name: 'Two wells', f: (x, y) => (x * x - 1) ** 2 + 0.5 * y * y + 0.25 * x, x: [-2, 2], y: [-1.6, 1.6], mins: [[-1.03, 0], [0.966, 0]] },
    ripples: { name: 'Ripples', f: (x, y) => 0.12 * (x * x + y * y) + 0.35 * (1 - Math.cos(2.4 * x) * Math.cos(2.4 * y)), x: [-3, 3], y: [-3, 3], mins: [[0, 0]] }
  };
  const gradOf = (s, x, y) => { const e = 1e-4; return [(s.f(x + e, y) - s.f(x - e, y)) / (2 * e), (s.f(x, y + e) - s.f(x, y - e)) / (2 * e)]; };
  // One optimizer step. st: { p, v, m, s, t }
  const stepOpt = D.stepOpt = (surf, st, kind, eta, beta) => {
    const g = gradOf(surf, st.p[0], st.p[1]); st.t++;
    if (kind === 'gd') { st.p[0] -= eta * g[0]; st.p[1] -= eta * g[1]; }
    else if (kind === 'mom') { for (let k = 0; k < 2; k++) { st.v[k] = beta * st.v[k] - eta * g[k]; st.p[k] += st.v[k]; } }
    else { for (let k = 0; k < 2; k++) { st.m[k] = 0.9 * st.m[k] + 0.1 * g[k]; st.s[k] = 0.999 * st.s[k] + 0.001 * g[k] * g[k]; st.p[k] -= eta * (st.m[k] / (1 - Math.pow(0.9, st.t))) / (Math.sqrt(st.s[k] / (1 - Math.pow(0.999, st.t))) + 1e-8); } }
  };
  const fresh = (p) => ({ p: p.slice(), v: [0, 0], m: [0, 0], s: [0, 0], t: 0 });
  const reached = (surf, p) => surf.mins.some((m) => Math.hypot(p[0] - m[0], p[1] - m[1]) < 0.06);
  // The picture of a surface with contour lines; returns the chart and an overlay layer for paths.
  const picture = D.surfacePicture = (surf, w, hh) => {
    const c = P.chart({ w: w || 520, h: hh || 430, x: surf.x, y: surf.y, noGrid: true, label: 'Contour lines of the loss surface with the path of the optimizer' }), n = 70, z = [];
    for (let r = 0; r < n; r++) { const row = []; for (let q = 0; q < n; q++) row.push(surf.f(surf.x[0] + (surf.x[1] - surf.x[0]) * q / (n - 1), surf.y[0] + (surf.y[1] - surf.y[0]) * r / (n - 1))); z.push(row); }
    const flat = z.flat().sort((a, b) => a - b), levels = Array.from({ length: 13 }, (_, i) => flat[Math.floor(flat.length * Math.pow((i + 0.5) / 13.5, 1.6))]);
    const lo = A.isDark() ? 0.26 : 0; c.contours(z, [surf.x[0], surf.x[1], surf.y[0], surf.y[1]], levels, (t) => A.viridis(lo + (1 - lo) * (1 - t)), 1.2);
    surf.mins.forEach((m) => c.g.append(P.el('circle', { cx: c.X(m[0]), cy: c.Y(m[1]), r: c.X(m[0] + 0.06) - c.X(m[0]), style: 'fill:var(--gold);opacity:.55;stroke:var(--ink);stroke-width:1' })));
    const over = P.el('g'); c.svg.append(over); c.over = over; return c;
  };
  const drawPath = (c, path, color) => { c.over.replaceChildren(P.el('path', { d: path.map((p, i) => (i ? 'L' : 'M') + c.X(A.clamp(p[0], -50, 50)).toFixed(1) + ' ' + c.Y(A.clamp(p[1], -50, 50)).toFixed(1)).join(''), style: 'fill:none;stroke:' + P.col(color || 'C7') + ';stroke-width:2;stroke-linejoin:round' }), ...path.slice(0, 400).map((p) => P.el('circle', { cx: c.X(p[0]), cy: c.Y(p[1]), r: 2.6, style: 'fill:' + P.col(color || 'C7') })), P.el('circle', { cx: c.X(path[path.length - 1][0]), cy: c.Y(path[path.length - 1][1]), r: 6, style: 'fill:var(--gold);stroke:var(--ink);stroke-width:2' })); };
  D.descentKit = { fresh, reached, picture, drawPath };

  D.reg('descent', {
    title: 'Optimizers on a loss surface', unit: 'optim',
    blurb: 'Click the surface to choose a starting point, then run. Yellow lines are low loss. The gold disc marks a minimum.',
    missions: [{ id: 'gd', text: 'On the ravine, reach the minimum in under 60 steps with plain gradient descent' }, { id: 'mom', text: 'On the ravine, reach it in under 25 steps with momentum' }, { id: 'div', text: 'Make gradient descent diverge' }, { id: 'hop', text: 'On the two wells, start on the right and end in the left well' }],
    mount(host, api) {
      const slot = h('div', { style: { maxWidth: '560px' } }), out = D.readout(); let surf, c, st, path, start = [-2.6, 1.2], key = 'ravine';
      const which = D.select('Surface', Object.keys(SURF).map((k) => [k, SURF[k].name]), key, (v) => { key = v; start = v === 'banana' ? [-1.5, 2] : v === 'wells' ? [1.6, 1.2] : [-2.6, 1.2]; build(); });
      const opt = D.select('Optimizer', [['gd', 'Gradient descent'], ['mom', 'Momentum'], ['adam', 'Adam']], 'gd'), eta = D.slider('Learning rate', -3, 0.3, 0.05, -1.3, (v) => Math.pow(10, v).toPrecision(2)), beta = D.slider('Momentum', 0, 0.98, 0.02, 0.8, (v) => v.toFixed(2));
      function build() { surf = SURF[key]; c = picture(surf); c.svg.style.cursor = 'crosshair'; c.svg.addEventListener('click', (ev) => { run.stop(); start = c.pt(ev); reset(); }); slot.replaceChildren(c.svg); reset(); }
      function reset() { st = fresh(start); path = [start.slice()]; show(); }
      function show() { drawPath(c, path); const L = surf.f(st.p[0], st.p[1]); out.set([['steps', String(st.t)], ['loss', isFinite(L) ? L.toExponential(2) : 'overflow', isFinite(L) && L < 1e6 ? '' : 'bad'], ['at a minimum', reached(surf, st.p) ? 'yes' : 'no', reached(surf, st.p) ? 'good' : '']]); }
      const run = D.loop(() => {
        stepOpt(surf, st, opt.get(), Math.pow(10, eta.get()), beta.get()); path.push(st.p.slice()); show();
        const L = surf.f(st.p[0], st.p[1]);
        if (!isFinite(L) || L > 1e6) { if (opt.get() === 'gd') api.done('div'); return false; }
        if (reached(surf, st.p)) { if (key === 'ravine' && opt.get() === 'gd' && st.t < 60) api.done('gd'); if (key === 'ravine' && opt.get() === 'mom' && st.t < 25) api.done('mom'); if (key === 'wells' && start[0] > 0.3 && st.p[0] < 0 && st.t > 3) api.done('hop'); if (Math.hypot(...gradOf(surf, st.p[0], st.p[1])) < 0.02 || st.t > 600) return false; }
        return st.t < 800;
      });
      host.append(D.row(which, opt, eta, beta), D.row(A.btn('Run', () => { if (st.t) reset(); run.start(); }, 'pri', 'play'), A.btn('One step', () => { run.stop(); stepOpt(surf, st, opt.get(), Math.pow(10, eta.get()), beta.get()); path.push(st.p.slice()); show(); }), A.btn('Back to the start', () => { run.stop(); reset(); }, 'ghost', 'redo')), slot, out.el);
      build();
    }
  });

  D.reg('ridge', {
    title: 'What a penalty does to the weights', unit: 'optim',
    blurb: 'A degree-9 polynomial fitted to 14 noisy points. The bars are the nine coefficients above the constant term. Turn up the penalty and watch which coefficients survive.',
    missions: [{ id: 'best', text: 'With the ridge penalty, find the strength with the lowest test error' }, { id: 'three', text: 'With the lasso, leave exactly three coefficients different from zero' }, { id: 'flat', text: 'Regularize so hard that the fit is a flat line' }],
    mount(host, api) {
      const r = D.rng(8), f = (x) => Math.sin(2 * Math.PI * x), mk = (n) => Array.from({ length: n }, () => { const x = r.u(); return [x, f(x) + 0.22 * r.n()]; }), train = mk(14), test = mk(150), dg = 9;
      const feat = (x) => { const t = [1, 2 * x - 1]; for (let k = 2; k <= dg; k++) t.push(2 * (2 * x - 1) * t[k - 1] - t[k - 2]); return t.slice(1); };
      const Xr = train.map((p) => feat(p[0])), mu = Xr[0].map((_, j) => Xr.reduce((s, row) => s + row[j], 0) / Xr.length), Xc = Xr.map((row) => row.map((v, j) => v - mu[j])), ym = train.reduce((s, p) => s + p[1], 0) / train.length, yc = train.map((p) => p[1] - ym), n = train.length;
      const solve = (kind, lam) => {
        if (kind === 'ridge') return LA.lstsq(Xc, yc, lam * n);
        const w = new Array(dg).fill(0), res = yc.slice(), cs = Xc[0].map((_, j) => Xc.reduce((s, row) => s + row[j] * row[j], 0));
        for (let it = 0; it < 400; it++) for (let j = 0; j < dg; j++) { let rho = 0; for (let i = 0; i < n; i++) rho += Xc[i][j] * (res[i] + Xc[i][j] * w[j]); const nw = Math.sign(rho) * Math.max(0, Math.abs(rho) - lam * n / 2) / cs[j]; if (nw !== w[j]) { for (let i = 0; i < n; i++) res[i] += Xc[i][j] * (w[j] - nw); w[j] = nw; } }
        return w;
      };
      const pred = (w, x) => ym + feat(x).reduce((s, v, j) => s + (v - mu[j]) * w[j], 0), err = (w, set) => set.reduce((s, p) => s + (pred(w, p[0]) - p[1]) ** 2, 0) / set.length;
      const kind = D.select('Penalty', [['ridge', 'Ridge (squared weights)'], ['lasso', 'Lasso (absolute weights)']], 'ridge', draw), lam = D.slider('Strength λ', -8, 1, 0.1, -8, (v) => Math.pow(10, v).toExponential(0), draw), slot = h('div', { class: 'demo-cols' }), out = D.readout();
      function draw() {
        const L = Math.pow(10, lam.get()), w = solve(kind.get(), L), te = err(w, test), grid = []; for (let v = -8; v <= 1.001; v += 0.1) grid.push([v, err(solve('ridge', Math.pow(10, v)), test)]);
        const bestV = grid.reduce((b, e) => (e[1] < b[1] ? e : b), grid[0])[0], nz = w.filter((v) => Math.abs(v) > 1e-6).length;
        const c1 = P.chart({ w: 500, h: 360, x: [0, 1], y: [-2, 2], xl: 'x', yl: 'y', label: 'Data and the regularized polynomial fit' });
        c1.fn(f, 'mute', 1.5, '5 4').fn((x) => A.clamp(pred(w, x), -4, 4), 'C1', 2.5).dots(train, 'C0', 4.5);
        const top = Math.max(0.5, ...w.map(Math.abs)), c2 = P.chart({ w: 500, h: 360, x: [0.4, dg + 0.6], y: [-top * 1.1, top * 1.1], xt: [1, 2, 3, 4, 5, 6, 7, 8, 9], xl: 'coefficient of the polynomial of this degree', yl: 'value', label: 'The nine coefficients of the fit' });
        c2.bars(w.map((v, j) => [j + 1, v, Math.abs(v) > 1e-6 ? 'var(--c6)' : 'var(--ink3)']), 0.7, 'C6').hline(0, 'ink', '');
        slot.replaceChildren(h('div', null, c1.svg), h('div', null, c2.svg));
        out.set([['training error', err(w, train).toFixed(3)], ['test error', te.toFixed(3), kind.get() === 'ridge' && Math.abs(lam.get() - bestV) < 0.26 ? 'good' : ''], ['nonzero coefficients', String(nz)]]);
        if (kind.get() === 'ridge' && Math.abs(lam.get() - bestV) < 0.26) api.done('best'); if (kind.get() === 'lasso' && nz === 3) api.done('three'); if (w.every((v) => Math.abs(v) < 0.02)) api.done('flat');
      }
      host.append(D.row(kind, lam), slot, out.el); draw();
    }
  });
})();

/* ---------- unit 5: support vector machines ---------- */
(() => {
  'use strict';
  const A = window.App, h = A.h, D = window.Demos, P = window.Plot;
  // Sequential minimal optimization for the soft-margin dual. K is the kernel matrix, y holds +1 and -1.
  function smo(K, y, C, rnd) {
    const n = y.length, a = new Array(n).fill(0); let b = 0, passes = 0, sweeps = 0;
    const f = (i) => { let s = b; for (let j = 0; j < n; j++) if (a[j]) s += a[j] * y[j] * K[j][i]; return s; };
    while (passes < 6 && sweeps < 120) {
      let changed = 0; sweeps++;
      for (let i = 0; i < n; i++) {
        const Ei = f(i) - y[i];
        if (!((y[i] * Ei < -1e-3 && a[i] < C) || (y[i] * Ei > 1e-3 && a[i] > 0))) continue;
        let j = Math.floor(rnd() * (n - 1)); if (j >= i) j++;
        const Ej = f(j) - y[j], ai = a[i], aj = a[j], L = y[i] !== y[j] ? Math.max(0, aj - ai) : Math.max(0, ai + aj - C), H = y[i] !== y[j] ? Math.min(C, C + aj - ai) : Math.min(C, ai + aj), eta = 2 * K[i][j] - K[i][i] - K[j][j];
        if (H - L < 1e-9 || eta >= 0) continue;
        a[j] = A.clamp(aj - y[j] * (Ei - Ej) / eta, L, H);
        if (Math.abs(a[j] - aj) < 1e-6) { a[j] = aj; continue; }
        a[i] = ai + y[i] * y[j] * (aj - a[j]);
        const b1 = b - Ei - y[i] * (a[i] - ai) * K[i][i] - y[j] * (a[j] - aj) * K[i][j], b2 = b - Ej - y[i] * (a[i] - ai) * K[i][j] - y[j] * (a[j] - aj) * K[j][j];
        b = a[i] > 0 && a[i] < C ? b1 : a[j] > 0 && a[j] < C ? b2 : (b1 + b2) / 2; changed++;
      }
      passes = changed ? 0 : passes + 1;
    }
    return { a, b };
  }
  D.reg('svm', {
    title: 'The widest street, and bending it with a kernel', unit: 'svm',
    blurb: 'The thick line is the boundary and the thin lines are the curbs $f(x) = \\pm 1$. Ringed points are support vectors. Drag any point.',
    missions: [{ id: 'few', text: 'On the two blobs with a linear kernel, raise $C$ until at most three support vectors remain' }, { id: 'ring', text: 'Classify the ring data perfectly with the RBF kernel' }, { id: 'all', text: 'Choose a kernel width that turns every point into a support vector' }],
    mount(host, api) {
      const c = P.chart({ w: 520, h: 500, x: [-3.6, 3.6], y: [-3.6, 3.6], noGrid: true, label: 'Training points, the decision boundary and the margin' }), out = D.readout(); let pts = [];
      const make = (kind) => { const r = D.rng(13), o = []; if (kind === 'ring') { for (let i = 0; i < 18; i++) { o.push([0.5 * r.n(), 0.5 * r.n(), 1]); const t = 2 * Math.PI * r.u(), rad = 2.3 + 0.2 * r.n(); o.push([rad * Math.cos(t), rad * Math.sin(t), -1]); } } else { const g = kind === 'blobs' ? 1.5 : 0.75; for (let i = 0; i < 18; i++) { o.push([-g + 0.7 * r.n(), -g * 0.7 + 0.7 * r.n(), -1]); o.push([g + 0.7 * r.n(), g * 0.7 + 0.7 * r.n(), 1]); } } return o; };
      const data = D.select('Data', [['blobs', 'Two blobs'], ['overlap', 'Overlapping blobs'], ['ring', 'Core and ring']], 'blobs', (v) => { pts.length = 0; make(v).forEach((p) => pts.push(p)); draw(); });
      const kern = D.select('Kernel', [['lin', 'Linear'], ['rbf', 'RBF']], 'lin', draw), Cs = D.slider('C, the price of a violation', -2, 2, 0.1, 0, (v) => Math.pow(10, v).toPrecision(2), draw), gs = D.slider('RBF width γ', -1.3, 1.7, 0.1, 0, (v) => Math.pow(10, v).toPrecision(2), draw);
      function draw() {
        const n = pts.length, g = Math.pow(10, gs.get()), rbf = kern.get() === 'rbf', k = (p, q) => (rbf ? Math.exp(-g * ((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2)) : p[0] * q[0] + p[1] * q[1]);
        const K = pts.map((p) => pts.map((q) => k(p, q))), y = pts.map((p) => p[2]), sol = smo(K, y, Math.pow(10, Cs.get()), D.rng(3).u), f = (x) => { let s = sol.b; for (let j = 0; j < n; j++) if (sol.a[j] > 1e-7) s += sol.a[j] * y[j] * k(pts[j], x); return s; };
        const N = 46, z = []; for (let r = 0; r < N; r++) { const row = []; for (let q = 0; q < N; q++) row.push(f([-3.6 + 7.2 * q / (N - 1), -3.6 + 7.2 * r / (N - 1)])); z.push(row); }
        const sv = pts.map((_, i) => sol.a[i] > 1e-5), nsv = sv.filter(Boolean).length, acc = pts.filter((p) => (f(p) > 0) === (p[2] > 0)).length / n;
        c.clear().contours(z, [-3.6, 3.6, -3.6, 3.6], [-1, 1], 'mute', 1.3).contours(z, [-3.6, 3.6, -3.6, 3.6], [0], 'ink', 2.6);
        pts.forEach((p, i) => { if (sv[i]) c.g.append(P.el('circle', { cx: c.X(p[0]), cy: c.Y(p[1]), r: 10, style: 'fill:none;stroke:var(--gold);stroke-width:3' })); });
        c.dots(pts.map((p) => [p[0], p[1], p[2] > 0 ? 'var(--c1)' : 'var(--c0)']), null, 5.5);
        let wn = null; if (!rbf) { const w = [0, 0]; pts.forEach((p, i) => { w[0] += sol.a[i] * y[i] * p[0]; w[1] += sol.a[i] * y[i] * p[1]; }); wn = Math.hypot(w[0], w[1]); }
        out.set([['support vectors', nsv + ' of ' + n], ['training accuracy', Math.round(acc * 100) + '%', acc === 1 ? 'good' : ''], ['street width', wn ? (2 / wn).toFixed(2) : 'not defined for a curved boundary']]);
        if (data.get() === 'blobs' && !rbf && nsv <= 3 && acc === 1) api.done('few'); if (data.get() === 'ring' && rbf && acc === 1) api.done('ring'); if (rbf && nsv === n) api.done('all');
      }
      make('blobs').forEach((p) => pts.push(p));
      D.draggable(c, pts, draw);
      host.append(D.row(data, kern, Cs, gs), h('div', { style: { maxWidth: '520px' } }, c.svg, P.legend([['var(--c0)', 'class −1', 'dot'], ['var(--c1)', 'class +1', 'dot'], ['var(--gold)', 'support vector', 'dot']])), out.el); draw();
    }
  });
})();

/* ---------- unit 6: principal component analysis ---------- */
(() => {
  'use strict';
  const A = window.App, h = A.h, D = window.Demos, P = window.Plot, LA = window.LA;
  D.reg('pca', {
    title: 'Hunt for the direction of largest variance', unit: 'pca',
    blurb: 'Turn the axis. Each point drops a perpendicular onto it, and the spread of those feet is the variance captured. The curve on the right shows that variance for every direction.',
    missions: [{ id: 'max', text: 'Point the axis along the first principal component, within 3 degrees' }, { id: 'min', text: 'Find the direction of smallest variance, within 3 degrees' }, { id: 'round', text: 'Reshape the cloud until the first component explains less than 60%' }],
    mount(host, api) {
      const r = D.rng(31), base = Array.from({ length: 90 }, () => [r.n(), r.n()]), c = P.chart({ w: 500, h: 482, x: [-5, 5], y: [-5, 5], label: 'A cloud of points and their projections onto the chosen axis' }), right = h('div'), out = D.readout(); let show = false;
      const th = D.slider('Axis angle', 0, 179, 1, 20, (v) => v + '°', draw), stretch = D.slider('Elongation of the cloud', 1, 4, 0.1, 2.6, (v) => v.toFixed(1), draw), tilt = D.slider('Tilt of the cloud', 0, 179, 1, 55, (v) => v + '°', draw);
      function draw() {
        const a = stretch.get(), ph = tilt.get() * Math.PI / 180, pts = base.map((p) => [a * p[0] * Math.cos(ph) - p[1] * Math.sin(ph), a * p[0] * Math.sin(ph) + p[1] * Math.cos(ph)]);
        const n = pts.length, mx = pts.reduce((s, p) => s + p[0], 0) / n, my = pts.reduce((s, p) => s + p[1], 0) / n; let sxx = 0, sxy = 0, syy = 0; pts.forEach((p) => { sxx += (p[0] - mx) ** 2; sxy += (p[0] - mx) * (p[1] - my); syy += (p[1] - my) ** 2; }); sxx /= n - 1; sxy /= n - 1; syy /= n - 1;
        const e = LA.eig2(sxx, sxy, syy), vOf = (deg) => { const t = deg * Math.PI / 180, ux = Math.cos(t), uy = Math.sin(t); return ux * ux * sxx + 2 * ux * uy * sxy + uy * uy * syy; }, t = th.get() * Math.PI / 180, u = [Math.cos(t), Math.sin(t)], v = vOf(th.get());
        const a1 = (Math.atan2(e.v1[1], e.v1[0]) * 180 / Math.PI + 180) % 180, a2 = (a1 + 90) % 180, near = (x, y) => Math.min(Math.abs(x - y), 180 - Math.abs(x - y));
        c.clear().seg([-5 * u[0] + mx, -5 * u[1] + my], [5 * u[0] + mx, 5 * u[1] + my], 'C1', 2.4);
        pts.forEach((p, i) => { const d = (p[0] - mx) * u[0] + (p[1] - my) * u[1], f = [mx + d * u[0], my + d * u[1]]; if (i % 3 === 0) c.seg(p, f, 'line', 1); c.dots([f], 'C1', 2.6, false, 0.8); });
        c.dots(pts, 'C0', 3.6, false, 0.8);
        if (show) { c.arrow([mx, my], [mx + 2 * Math.sqrt(e.l1) * e.v1[0], my + 2 * Math.sqrt(e.l1) * e.v1[1]], 'ink', 2.4); c.arrow([mx, my], [mx + 2 * Math.sqrt(e.l2) * e.v2[0], my + 2 * Math.sqrt(e.l2) * e.v2[1]], 'ink', 2.4); }
        const c2 = P.chart({ w: 500, h: 482, x: [0, 180], y: [0, e.l1 * 1.15], xt: [0, 45, 90, 135, 180], xl: 'axis angle (degrees)', yl: 'variance of the projections', label: 'Variance captured as a function of the axis angle' });
        c2.fn(vOf, 'C1', 2.4).dots([[th.get(), v]], 'C1', 6).vline(th.get(), 'mute'); if (show) c2.hline(e.l1, 'ink', '5 4', 'largest eigenvalue').hline(e.l2, 'ink', '5 4', 'smallest eigenvalue');
        right.replaceChildren(c2.svg);
        out.set([['variance along the axis', v.toFixed(2)], ['share of the total', Math.round(100 * v / (e.l1 + e.l2)) + '%'], ['first component explains', Math.round(100 * e.l1 / (e.l1 + e.l2)) + '%']]);
        if (near(th.get(), a1) <= 3) api.done('max'); if (near(th.get(), a2) <= 3 && e.l1 / e.l2 > 1.3) api.done('min'); if (e.l1 / (e.l1 + e.l2) < 0.6) api.done('round');
      }
      host.append(D.row(th, stretch, tilt, D.toggle('Show the principal axes', false, (v) => { show = v; draw(); })), h('div', { class: 'demo-cols' }, h('div', null, c.svg), right), out.el); draw();
    }
  });
})();

/* ---------- unit 7: k-means ---------- */
(() => {
  'use strict';
  const A = window.App, h = A.h, D = window.Demos, P = window.Plot;
  D.reg('kmeans', {
    title: 'k-means, one step at a time', unit: 'cluster',
    blurb: 'Large discs are the centers. Each step either reassigns every point to its nearest center or moves every center to the mean of its points. Where it ends depends on where it starts.',
    missions: [{ id: 'stuck', text: 'End in a bad local minimum: inertia at least 30% above the best known for that $k$' }, { id: 'pp', text: 'With k-means++ and $k = 4$, converge to the best known inertia' }, { id: 'rand', text: 'Do the same from a random start (try new starts until one works)' }],
    mount(host, api) {
      const r0 = D.rng(17), X = []; [[0, 0, 0.6, 60], [4, 0.5, 0.5, 45], [2, 3.5, 0.7, 55], [6.5, 3.5, 0.5, 30]].forEach((b) => { for (let i = 0; i < b[3]; i++) X.push([b[0] + b[2] * r0.n(), b[1] + b[2] * r0.n()]); });
      const d2 = (p, q) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2, nearest = (p, cs) => { let b = 0; for (let j = 1; j < cs.length; j++) if (d2(p, cs[j]) < d2(p, cs[b])) b = j; return b; };
      const init = (k, kind, rng) => { if (kind === 'bad') return Array.from({ length: k }, (_, j) => X[j * 3].slice()); const cs = [X[rng.int(X.length)].slice()]; while (cs.length < k) { if (kind === 'rand') { cs.push(X[rng.int(X.length)].slice()); continue; } const w = X.map((p) => d2(p, cs[nearest(p, cs)])), tot = w.reduce((a, b) => a + b, 0); let u = rng.u() * tot, i = 0; while (i < X.length - 1 && (u -= w[i]) > 0) i++; cs.push(X[i].slice()); } return cs; };
      const assign = (cs) => X.map((p) => nearest(p, cs)), inertia = (cs, lab) => X.reduce((s, p, i) => s + d2(p, cs[lab[i]]), 0), update = (cs, lab) => cs.map((c, j) => { let sx = 0, sy = 0, n = 0; X.forEach((p, i) => { if (lab[i] === j) { sx += p[0]; sy += p[1]; n++; } }); return n ? [sx / n, sy / n] : c; });
      const solve = (k, kind, rng) => { let cs = init(k, kind, rng), lab = assign(cs); for (let t = 0; t < 60; t++) { cs = update(cs, lab); const nl = assign(cs); if (nl.every((v, i) => v === lab[i])) break; lab = nl; } return inertia(cs, lab); };
      const rb = D.rng(99), best = [0]; for (let k = 1; k <= 8; k++) { let b = Infinity; for (let t = 0; t < 8; t++) b = Math.min(b, solve(k, 'pp', rb)); best.push(b); }
      const c = P.chart({ w: 500, h: 400, x: [-2, 8.5], y: [-2, 5.6], noGrid: true, label: 'Points colored by cluster, with the cluster centers' }), right = h('div'), out = D.readout(); let seed = 1, cs, lab, phase, steps, done;
      const ks = D.slider('Number of clusters k', 1, 8, 1, 4, null, restart), kind = D.select('Starting centers', [['rand', 'Random points'], ['pp', 'k-means++'], ['bad', 'All in one corner']], 'rand', restart);
      function restart() { run.stop(); cs = init(ks.get(), kind.get(), D.rng(seed * 7 + 3)); lab = X.map(() => -1); phase = 'assign'; steps = 0; done = false; draw(); }
      function step() { if (done) return false; if (phase === 'assign') { const nl = assign(cs); if (steps && nl.every((v, i) => v === lab[i])) { done = true; finish(); } lab = nl; phase = 'update'; } else { cs = update(cs, lab); phase = 'assign'; } steps++; draw(); return !done; }
      function finish() { const J = inertia(cs, lab), k = ks.get(); if (k >= 2 && J >= 1.3 * best[k]) api.done('stuck'); if (k === 4 && J <= 1.02 * best[4]) { if (kind.get() === 'pp') api.done('pp'); if (kind.get() === 'rand') api.done('rand'); } }
      function draw() {
        const k = ks.get(), J = lab[0] < 0 ? null : inertia(cs, lab);
        c.clear().dots(X.map((p, i) => [p[0], p[1], lab[i] < 0 ? 'var(--ink3)' : 'var(--c' + lab[i] + ')']), null, 3.6, false, 0.85);
        cs.forEach((q, j) => c.g.append(P.el('circle', { cx: c.X(q[0]), cy: c.Y(q[1]), r: 10, style: 'fill:var(--c' + j + ');stroke:var(--ink);stroke-width:2.5' })));
        const c2 = P.chart({ w: 500, h: 400, x: [0.5, 8.5], y: [0, best[1] * 1.05], xt: [1, 2, 3, 4, 5, 6, 7, 8], xl: 'number of clusters k', yl: 'inertia', label: 'Best known inertia for each k, with the inertia of this run' });
        c2.line(best.slice(1).map((v, i) => [i + 1, v]), 'mute', 2).dots(best.slice(1).map((v, i) => [i + 1, v]), 'mute', 4); if (J != null) c2.dots([[k, Math.min(J, best[1] * 1.05)]], 'C7', 7);
        right.replaceChildren(c2.svg, P.legend([['var(--ink3)', 'best known', 'line'], ['var(--c7)', 'this run', 'dot']]));
        out.set([['step', String(steps)], ['inertia', J == null ? 'not assigned yet' : J.toFixed(1), done && J <= 1.02 * best[k] ? 'good' : done ? 'bad' : ''], ['best known for this k', best[k].toFixed(1)], ['status', done ? 'converged' : phase === 'assign' ? 'next: assign points' : 'next: move centers']]);
      }
      const run = D.loop(() => { let go = true; if (run.n++ % 14 === 0) go = step(); return go; }); run.n = 0;
      host.append(D.row(ks, kind, A.btn('Step', () => { run.stop(); step(); }, 'pri'), A.btn('Run to the end', () => { if (done) restart(); run.start(); }, '', 'play'), A.btn('New start', () => { seed++; restart(); }, 'ghost', 'redo')), h('div', { class: 'demo-cols' }, h('div', null, c.svg), right), out.el);
      restart();
    }
  });
})();

/* ---------- unit 8: Gaussian process regression ---------- */
(() => {
  'use strict';
  const A = window.App, h = A.h, D = window.Demos, P = window.Plot, LA = window.LA;
  const chol = (M) => { const n = M.length, L = M.map(() => new Array(n).fill(0)); for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) { let s = M[i][j]; for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k]; L[i][j] = i === j ? Math.sqrt(Math.max(s, 1e-10)) : s / L[j][j]; } return L; };
  D.reg('gp', {
    title: 'A Gaussian process, one observation at a time', unit: 'bayes',
    blurb: 'Click the plot to add an observation, or drag one. The line is the posterior mean, the band is two standard deviations, and the thin curves are functions drawn from the posterior.',
    missions: [{ id: 'tight', text: 'Add observations until the band is narrower than ±0.4 everywhere' }, { id: 'best', text: 'Set the length scale that maximizes the marginal likelihood' }, { id: 'short', text: 'Shorten the length scale until the model forgets its data between neighboring points' }],
    mount(host, api) {
      const pts = [[1.2, 0.9], [2.8, -0.3], [4.3, 0.7], [7.6, -1.0]], N = 121, xs = Array.from({ length: N }, (_, i) => 10 * i / (N - 1)), M = 61, xm = Array.from({ length: M }, (_, i) => 10 * i / (M - 1)), rz = D.rng(4), Z = [0, 1, 2].map(() => Array.from({ length: M }, () => rz.n()));
      const c = P.chart({ w: 640, h: 360, x: [0, 10], y: [-3, 3], xl: 'x', yl: 'f(x)', label: 'Gaussian process posterior: mean, uncertainty band and sample functions' }), out = D.readout();
      const ell = D.slider('Length scale', 0.15, 3, 0.05, 1, (v) => v.toFixed(2), draw), noise = D.slider('Noise level', 0.02, 0.5, 0.02, 0.1, (v) => v.toFixed(2), draw), samp = D.toggle('Draw sample functions', true, draw);
      const k = (a, b, l) => Math.exp(-0.5 * (a - b) * (a - b) / (l * l));
      const evidence = (l, s) => { const n = pts.length, K = pts.map((p, i) => pts.map((q, j) => k(p[0], q[0], l) + (i === j ? s * s : 0))), L = chol(K), al = LA.solve(K, pts.map((p) => p[1])); let v = -0.5 * n * Math.log(2 * Math.PI); for (let i = 0; i < n; i++) v -= 0.5 * pts[i][1] * al[i] + Math.log(L[i][i]); return v; };
      function draw() {
        const l = ell.get(), s = noise.get(), n = pts.length, y = pts.map((p) => p[1]), K = pts.map((p, i) => pts.map((q, j) => k(p[0], q[0], l) + (i === j ? s * s : 0))), al = LA.solve(K, y);
        const post = (grid) => { const Ks = pts.map((p) => grid.map((g) => k(p[0], g, l))), V = LA.solve(K, Ks), mean = grid.map((_, j) => pts.reduce((a, _p, i) => a + Ks[i][j] * al[i], 0)); return { Ks, V, mean }; };
        const a = post(xs), sd = xs.map((_, j) => Math.sqrt(Math.max(0, 1 - pts.reduce((t, _p, i) => t + a.Ks[i][j] * a.V[i][j], 0))));
        c.clear().band(xs.map((x, j) => [x, a.mean[j] - 2 * sd[j]]), xs.map((x, j) => [x, a.mean[j] + 2 * sd[j]]), 'C0', 0.2);
        if (samp.get()) { const b = post(xm), S = xm.map((u, i) => xm.map((w, j) => k(u, w, l) - pts.reduce((t, _p, q) => t + b.Ks[q][i] * b.V[q][j], 0) + (i === j ? 1e-6 : 0))), L = chol(S); Z.forEach((z) => c.line(xm.map((x, i) => { let v = b.mean[i]; for (let j = 0; j <= i; j++) v += L[i][j] * z[j]; return [x, v]; }), 'C6', 1.1, null, 0.7)); }
        c.line(xs.map((x, j) => [x, a.mean[j]]), 'C0', 2.6).dots(pts, 'ink', 6);
        let bestL = 0.15, bestE = -Infinity; for (let v = 0.15; v <= 3.001; v += 0.05) { const e = evidence(v, s); if (e > bestE) { bestE = e; bestL = v; } }
        const widest = Math.max(...sd);
        out.set([['observations', String(n)], ['widest band', '±' + (2 * widest).toFixed(2), 2 * widest < 0.4 ? 'good' : ''], ['log marginal likelihood', evidence(l, s).toFixed(2), Math.abs(l - bestL) < 0.11 ? 'good' : '']]);
        if (2 * widest < 0.4) api.done('tight'); if (n >= 4 && Math.abs(l - bestL) < 0.11) api.done('best'); if (n >= 3 && l <= 0.2) api.done('short');
      }
      D.draggable(c, pts, draw, { add: (p) => { if (pts.length < 24) pts.push([A.clamp(p[0], 0, 10), A.clamp(p[1], -2.8, 2.8)]); }, box: [0, 10, -2.8, 2.8] });
      host.append(D.row(ell, noise, samp, A.btn('Remove the last point', () => { if (pts.length > 1) { pts.pop(); draw(); } }, 'ghost', 'redo')), h('div', null, c.svg, P.legend([['var(--c0)', 'posterior mean', 'line'], ['var(--c0)', '± 2 standard deviations', 'box'], ['var(--c6)', 'posterior samples', 'line'], ['var(--ink)', 'observations', 'dot']])), out.el); draw();
    }
  });
})();
