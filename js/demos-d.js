/* More simulations for the Foundations world (round two). */
(() => {
  'use strict';
  const A = window.App, h = A.h, D = window.Demos, P = window.Plot, LA = window.LA;
  // error function (Abramowitz and Stegun 7.1.26) and the normal distribution
  const erf = (x) => { const s = Math.sign(x), a = Math.abs(x), t = 1 / (1 + 0.3275911 * a); return s * (1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-a * a)); };
  const Phi = (x) => 0.5 * (1 + erf(x / Math.SQRT2)), phi = (x) => Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI);

  /* ---------- unit 1: many training sets, many fits ---------- */
  D.reg('bvdraw', {
    title: 'Twenty training sets, twenty fits', unit: 'intro',
    blurb: 'Each thin curve is a polynomial fitted to a different noisy sample of the same curve, $\\sin(2\\pi x)$. Their spread is the variance. The gap between their average, in orange, and the truth is the bias.',
    missions: [{ id: 'var', text: 'Find a degree where the variance is more than four times the squared bias' }, { id: 'best', text: 'With 20 points and noise 0.3, find the degree with the lowest expected test error' }, { id: 'data', text: 'Keep degree 9 and add data until the variance drops below 0.02' }],
    mount(host, api) {
      const f = (x) => Math.sin(2 * Math.PI * x), grid = Array.from({ length: 81 }, (_, i) => i / 80), K = 20;
      let seed = 1;
      const deg = D.slider('Polynomial degree', 0, 9, 1, 3, null, draw), ns = D.slider('Points per training set', 5, 200, 1, 20, null, draw), nz = D.slider('Noise', 0, 0.6, 0.05, 0.3, (v) => v.toFixed(2), draw);
      const c = P.chart({ w: 470, h: 300, x: [0, 1], y: [-2, 2], xl: 'x', yl: 'y', label: 'Twenty fitted polynomials, their average and the true curve' });
      const c2 = P.chart({ w: 470, h: 300, x: [-0.3, 9.3], y: [0, 0.6], xl: 'polynomial degree', yl: 'error', label: 'Squared bias, variance and expected test error against the degree' }), out = D.readout();
      const fitSet = (d, n, s, KK) => {
        const r = D.rng(seed * 101 + n * 7 + Math.round(s * 100)), preds = [], K = KK || 20;
        for (let k = 0; k < K; k++) {
          const X = [], y = [];
          for (let i = 0; i < n; i++) { const x = r.u(), t = 2 * x - 1; X.push(Array.from({ length: d + 1 }, (_, j) => Math.pow(t, j))); y.push(f(x) + s * r.n()); }
          const w = LA.lstsq(X, y, 1e-9);
          preds.push(grid.map((x) => { const t = 2 * x - 1; let v = 0; for (let j = 0; j <= d; j++) v += w[j] * Math.pow(t, j); return v; }));
        }
        const avg = grid.map((_, g) => preds.reduce((a, p) => a + p[g], 0) / K);
        let b2 = 0, va = 0; grid.forEach((x, g) => { b2 += (avg[g] - f(x)) ** 2; preds.forEach((p) => { va += (p[g] - avg[g]) ** 2 / (K - 1); }); });
        // the average of K fits is itself noisy: remove that share (variance / K) from the squared gap
        va /= grid.length; b2 = Math.max(0, b2 / grid.length - va / K);
        return { preds, avg, b2, va };
      };
      function draw() {
        const d = deg.get(), n = ns.get(), s = nz.get(), cur = fitSet(d, n, s), cl = (v) => A.clamp(v, -2.4, 2.4);
        c.clear(); cur.preds.forEach((p) => c.line(grid.map((x, g) => [x, cl(p[g])]), 'C0', 1, null, 0.35));
        c.line(grid.map((x) => [x, f(x)]), 'ink', 1.8, '6 4').line(grid.map((x, g) => [x, cl(cur.avg[g])]), 'C1', 3);
        const curve = Array.from({ length: 10 }, (_, k) => (k === d ? cur : fitSet(k, n, s))), tot = curve.map((q) => q.b2 + q.va + s * s), best = tot.indexOf(Math.min(...tot));
        c2.clear().line(curve.map((q, k) => [k, Math.min(0.6, q.b2)]), 'C2', 2.2).line(curve.map((q, k) => [k, Math.min(0.6, q.va)]), 'C6', 2.2).line(tot.map((v, k) => [k, Math.min(0.6, v)]), 'ink', 2.6).vline(d, 'C1', '4 4');
        const f3 = (v) => (v > 99 ? 'over 99' : v.toFixed(3));
        out.set([['squared bias', f3(cur.b2)], ['variance', f3(cur.va), cur.va > 4 * cur.b2 ? 'bad' : ''], ['noise', (s * s).toFixed(3)], ['expected test error', f3(cur.b2 + cur.va + s * s), d === best ? 'good' : ''], ['best degree here', String(best)]]);
        if (cur.va > 4 * cur.b2 && cur.va > 0.01) api.done('var'); if (n === 20 && Math.abs(s - 0.3) < 1e-9 && d === best) api.done('best'); if (d === 9 && cur.va < 0.02) api.done('data');
      }
      host.append(D.row(deg, ns, nz, A.btn('New samples', () => { seed++; draw(); }, '', 'redo')), h('div', { class: 'demo-cols' }, h('div', null, c.svg, P.legend([['var(--c0)', 'one fit per training set', 'line'], ['var(--c1)', 'average fit', 'line'], ['var(--ink)', 'truth', 'line', '6 4']])), h('div', null, c2.svg, P.legend([['var(--c2)', 'squared bias', 'line'], ['var(--c6)', 'variance', 'line'], ['var(--ink)', 'expected test error', 'line']]))), out.el);
      draw();
    }
  });

  /* ---------- unit 2: leverage and error bars ---------- */
  D.reg('leverage', {
    title: 'Leverage and error bars', unit: 'linear',
    blurb: 'Every measurement carries noise of standard deviation 0.3. Drag the points, or click empty space to add one. The band is the 95% confidence band of the fitted line, and each point is drawn larger the more leverage it has.',
    missions: [{ id: 'lev', text: 'Make a single point carry a leverage above 0.5' }, { id: 'tight', text: 'With at least six points, get the slope error bar below 0.40' }, { id: 'flare', text: 'Make the band at least three times wider at an edge of the plot than at its narrowest' }],
    mount(host, api) {
      const sig = 0.3, r = D.rng(5), pts = Array.from({ length: 7 }, (_, i) => { const x = 0.1 + 0.8 * i / 6; return [x, 1 + 2 * x + sig * r.n()]; });
      const c = P.chart({ w: 560, h: 340, x: [0, 1], y: [-1, 5], xl: 'x', yl: 'y', label: 'Draggable data points, the fitted line and its confidence band' }), out = D.readout();
      function draw() {
        const n = pts.length; c.clear();
        if (n < 3) { c.dots(pts, 'C1', 6); out.set([['points', String(n) + ' (add at least 3)']]); return; }
        let sx = 0, sxx = 0, sy = 0, sxy = 0; pts.forEach(([x, y]) => { sx += x; sxx += x * x; sy += y; sxy += x * y; });
        const det = n * sxx - sx * sx, inv = [[sxx / det, -sx / det], [-sx / det, n / det]], b = (n * sxy - sx * sy) / det, a = (sy - b * sx) / n;
        const q = (x) => inv[0][0] + 2 * inv[0][1] * x + inv[1][1] * x * x, half = (x) => 1.96 * sig * Math.sqrt(Math.max(0, q(x)));
        const g = Array.from({ length: 61 }, (_, i) => i / 60), hs = g.map(half), ratio = Math.max(hs[0], hs[60]) / Math.min(...hs);
        c.band(g.map((x, i) => [x, a + b * x - hs[i]]), g.map((x, i) => [x, a + b * x + hs[i]]), 'C0', 0.2).line(g.map((x) => [x, a + b * x]), 'C0', 2.6);
        const lev = pts.map(([x]) => q(x)), maxL = Math.max(...lev);
        pts.forEach((p, i) => c.dots([p], lev[i] > 0.5 ? 'C1' : 'C2', 4 + 14 * lev[i]));
        const seB = sig * Math.sqrt(inv[1][1]);
        out.set([['slope', b.toFixed(2) + ' ± ' + seB.toFixed(2), seB < 0.4 ? 'good' : ''], ['intercept', a.toFixed(2) + ' ± ' + (sig * Math.sqrt(inv[0][0])).toFixed(2)], ['largest leverage', maxL.toFixed(2), maxL > 0.5 ? 'bad' : ''], ['band at its widest edge vs narrowest', ratio.toFixed(1) + ' times'], ['points', String(n)]]);
        if (maxL > 0.5) api.done('lev'); if (n >= 6 && seB < 0.4) api.done('tight'); if (ratio >= 3) api.done('flare');
      }
      D.draggable(c, pts, draw, { add: (p) => { if (pts.length < 30) pts.push([A.clamp(p[0], 0, 1), A.clamp(p[1], -1, 5)]); } });
      host.append(c.svg, P.legend([['var(--c0)', 'fit and 95% band', 'line'], ['var(--c2)', 'point, sized by leverage', 'dot'], ['var(--c1)', 'leverage above 0.5', 'dot']]), D.row(A.btn('Remove the last point', () => { if (pts.length) { pts.pop(); draw(); } }, 'ghost', 'x')), out.el);
      draw();
    }
  });

  /* ---------- unit 3: thresholds and the ROC curve ---------- */
  D.reg('roc', {
    title: 'Where to draw the line', unit: 'logistic',
    blurb: 'Background events score like a standard normal variable and signal events score higher by the separation. Everything above the threshold is flagged. The orange area is background flagged by mistake and the green area is signal caught.',
    missions: [{ id: 'good', text: 'Reach a recall of at least 0.9 with a false positive rate of at most 0.1' }, { id: 'rare', text: 'Make signal rarer than 2%, and find a threshold where accuracy is above 0.97 but precision is below 0.5' }, { id: 'cost', text: 'Make a miss cost at least 9 times a false alarm, then set the threshold within 0.1 of the cheapest one' }],
    mount(host, api) {
      const sep = D.slider('Separation of the two classes', 0, 4, 0.05, 1.5, (v) => v.toFixed(2), draw), thr = D.slider('Threshold', -3, 6, 0.05, 1, (v) => v.toFixed(2), draw), frac = D.slider('Share of signal', 0.01, 0.5, 0.01, 0.05, (v) => Math.round(v * 100) + '%', draw), cost = D.slider('Cost of a miss / cost of a false alarm', 1, 20, 1, 1, null, draw);
      const c1 = P.chart({ w: 470, h: 300, x: [-4, 7], y: [0, 0.45], xl: 'classifier score', yl: 'density', label: 'Score distributions of background and signal with the threshold' });
      const c2 = P.chart({ w: 400, h: 300, x: [0, 1], y: [0, 1], xl: 'false positive rate', yl: 'recall', label: 'ROC curve with the current threshold marked' }), out = D.readout();
      function draw() {
        const d = sep.get(), t = thr.get(), pi = frac.get(), cr = cost.get(), xs = Array.from({ length: 221 }, (_, i) => -4 + i * 0.05);
        const tpr = 1 - Phi(t - d), fpr = 1 - Phi(t), prec = pi * tpr / (pi * tpr + (1 - pi) * fpr || 1), acc = pi * tpr + (1 - pi) * (1 - fpr);
        const tStar = d > 0.05 ? d / 2 + Math.log((1 - pi) / (cr * pi)) / d : NaN, auc = Phi(d / Math.SQRT2), right = xs.filter((x) => x >= t);
        c1.clear(); if (right.length > 1) c1.area(right.map((x) => [x, phi(x)]), 'C1', 0.35).area(right.map((x) => [x, phi(x - d)]), 'C2', 0.35);
        c1.line(xs.map((x) => [x, phi(x)]), 'C1', 2.2).line(xs.map((x) => [x, phi(x - d)]), 'C2', 2.2).vline(t, 'ink', '5 4', 'threshold');
        const ts = Array.from({ length: 121 }, (_, i) => 8 - i * 0.12);
        c2.clear().line([[0, 0], [1, 1]], 'mute', 1.2, '4 4').line(ts.map((u) => [1 - Phi(u), 1 - Phi(u - d)]), 'C0', 2.6).dots([[fpr, tpr]], 'C1', 6);
        out.set([['recall', tpr.toFixed(2), tpr >= 0.9 ? 'good' : ''], ['false positive rate', fpr.toFixed(3)], ['precision', prec.toFixed(2), prec < 0.5 ? 'bad' : ''], ['accuracy', acc.toFixed(3)], ['area under the ROC curve', auc.toFixed(3)], ['cheapest threshold', isFinite(tStar) ? tStar.toFixed(2) : '-']]);
        if (tpr >= 0.9 && fpr <= 0.1) api.done('good'); if (pi < 0.02 && acc > 0.97 && prec < 0.5) api.done('rare'); if (cr >= 9 && isFinite(tStar) && Math.abs(t - tStar) < 0.1) api.done('cost');
      }
      host.append(D.row(sep, thr), D.row(frac, cost), h('div', { class: 'demo-cols' }, h('div', null, c1.svg, P.legend([['var(--c1)', 'background', 'line'], ['var(--c2)', 'signal', 'line']])), h('div', null, c2.svg)), out.el);
      draw();
    }
  });

  /* ---------- unit 3: a live Ising model ---------- */
  D.reg('ising', {
    title: 'A live Ising model', unit: 'logistic',
    blurb: 'A 64 by 64 lattice of spins, updated by the Metropolis algorithm as you watch. Orange spins point up and blue spins point down. Change the temperature and see order appear, melt, and fluctuate at every scale near $T_c$.',
    missions: [{ id: 'order', text: 'Cool a hot lattice below 2.0 and wait until one phase takes over, with average magnetization above 0.8. If stripes form, warm it a little and cool again.' }, { id: 'melt', text: 'Heat an ordered lattice above 2.6 and watch the order melt, until the magnetization is below 0.1' }, { id: 'crit', text: 'Hold the temperature within 0.05 of 2.27 for ten seconds and watch clusters of every size' }],
    mount(host, api) {
      const L = 64, s = new Int8Array(L * L), r = D.rng(11), off = document.createElement('canvas'); off.width = off.height = L;
      const og = off.getContext('2d'), img = og.createImageData(L, L), cv = D.canvas(320, 320), hist = [];
      let T = 3, critFrom = 0, wasOrdered = false, wasHot = false, visible = true;
      const hot = () => { for (let i = 0; i < s.length; i++) s[i] = r.u() < 0.5 ? 1 : -1; }, cold = () => { s.fill(1); };
      hot();
      const temp = D.slider('Temperature', 1, 4, 0.01, 3, (v) => v.toFixed(2), (v) => { T = v; });
      const out = D.readout(), ch = P.chart({ w: 460, h: 250, x: [0, 300], y: [0, 1], xl: 'recent frames', yl: '|m|', label: 'Magnetization over the last frames' });
      const sweep = () => {
        const p4 = Math.exp(-4 / T), p8 = Math.exp(-8 / T);
        for (let k = 0; k < L * L * 6; k++) {
          const i = (r.u() * L) | 0, j = (r.u() * L) | 0, id = i * L + j, nb = s[((i + 1) % L) * L + j] + s[((i + L - 1) % L) * L + j] + s[i * L + (j + 1) % L] + s[i * L + (j + L - 1) % L], dE = 2 * s[id] * nb;
          if (dE <= 0 || (dE === 4 ? r.u() < p4 : r.u() < p8)) s[id] = -s[id];
        }
      };
      const paint = () => {
        let m = 0, e = 0;
        for (let i = 0; i < L; i++) for (let j = 0; j < L; j++) { const v = s[i * L + j], q = 4 * (i * L + j); m += v; e -= v * (s[((i + 1) % L) * L + j] + s[i * L + (j + 1) % L]); if (v > 0) { img.data[q] = 255; img.data[q + 1] = 180; img.data[q + 2] = 84; } else { img.data[q] = 43; img.data[q + 1] = 58; img.data[q + 2] = 143; } img.data[q + 3] = 255; }
        og.putImageData(img, 0, 0); cv.g.imageSmoothingEnabled = false; cv.g.drawImage(off, 0, 0, 320, 320);
        const am = Math.abs(m) / (L * L); hist.push(am); if (hist.length > 300) hist.shift();
        const recent = hist.slice(-30), avg = recent.reduce((a, b) => a + b, 0) / recent.length;
        if (avg > 0.85) wasOrdered = true; if (avg < 0.2) wasHot = true;
        const now = performance.now(); critFrom = Math.abs(T - 2.269) < 0.05 ? critFrom || now : 0;
        ch.clear().line(hist.map((v, k) => [k + 300 - hist.length, v]), 'C1', 2);
        out.set([['temperature', T.toFixed(2) + (Math.abs(T - 2.269) < 0.03 ? ', at the critical point' : T < 2.269 ? ', below the critical point' : ', above the critical point')], ['average |m|', avg.toFixed(2)], ['energy per spin', (e / (L * L)).toFixed(2)]]);
        if (T < 2 && avg > 0.8 && wasHot && hist.length > 30) api.done('order'); if (T > 2.6 && wasOrdered && avg < 0.1) api.done('melt'); if (critFrom && now - critFrom > 10000) api.done('crit');
      };
      const loop = D.loop(() => { if (!visible) return true; sweep(); paint(); return true; });
      if ('IntersectionObserver' in window) { const io = new IntersectionObserver((es) => { visible = es[0].isIntersecting; }); io.observe(cv.el); A.onLeave(() => io.disconnect()); }
      host.append(D.row(temp, A.btn('Start hot', () => { hot(); wasOrdered = false; hist.length = 0; }, '', 'flame'), A.btn('Start ordered', () => { cold(); hist.length = 0; wasHot = false; }, '', 'redo')), h('div', { class: 'demo-cols' }, h('div', null, cv.el), h('div', null, ch.svg, out.el, h('p', { class: 'small muted' }, A.inline('The critical temperature of the infinite lattice is $T_c = 2/\\ln(1 + \\sqrt 2) \\approx 2.269$.')))));
      cv.el.style.imageRendering = 'pixelated'; paint(); loop.start();
    }
  });

  /* ---------- unit 4: the noise cloud of stochastic descent ---------- */
  D.reg('sgd', {
    title: 'The cloud around the minimum', unit: 'optim',
    blurb: 'Stochastic descent on the bowl $L = \\tfrac12(x^2 + 4y^2)$ with noisy gradients: each step sees the true gradient plus noise of variance $1/B$ for a batch of $B$ examples. The orange dots are the last 200 iterates.',
    missions: [{ id: 'decay', text: 'With a batch of 1, use the decaying rate to get the spread below 0.05' }, { id: 'batch', text: 'Keep a constant rate of at least 0.1 and get the spread below 0.1 by raising the batch size' }, { id: 'blow', text: 'Raise the constant rate past $2/\\lambda_{\\max} = 0.5$ and watch the steep direction blow up' }],
    mount(host, api) {
      const lam = [1, 4], r = D.rng(3), trail = [];
      let x = [2.2, 1.2], t = 0, diverged = false;
      const eta = D.slider('Learning rate', 0.01, 0.6, 0.01, 0.1, (v) => v.toFixed(2), reset), bs = D.slider('Batch size', 0, 6, 1, 0, (v) => String(2 ** v), reset), dec = D.toggle('Decay the rate as 1/(1 + t/20)', false, reset);
      const c = P.chart({ w: 720, h: 440, x: [-2.5, 2.5], y: [-1.6, 1.6], xl: 'x', yl: 'y', label: 'Contours of the loss and the cloud of recent iterates' }), out = D.readout();
      function reset() { x = [2.2, 1.2]; t = 0; trail.length = 0; diverged = false; }
      const step = () => {
        const B = 2 ** bs.get(), e = dec.get() ? eta.get() / (1 + t / 20) : eta.get();
        for (let k = 0; k < 3 && !diverged; k++) { for (let i = 0; i < 2; i++) x[i] -= e * (lam[i] * x[i] + r.n() / Math.sqrt(B)); t++; trail.push(x.slice()); if (trail.length > 200) trail.shift(); if (Math.abs(x[0]) > 50 || Math.abs(x[1]) > 50) diverged = true; }
        draw(B, e); return true;
      };
      function draw(B, e) {
        c.clear(); [0.1, 0.4, 1, 2, 3.2].forEach((L0) => c.line(Array.from({ length: 73 }, (_, k) => { const a = k / 72 * 2 * Math.PI; return [Math.sqrt(2 * L0) * Math.cos(a), Math.sqrt(2 * L0 / 4) * Math.sin(a)]; }), 'mute', 1, '3 4'));
        const recent = trail.slice(-200), rms = Math.sqrt(recent.reduce((a, p) => a + p[0] ** 2 + p[1] ** 2, 0) / (recent.length || 1));
        c.dots(recent.filter((p) => Math.abs(p[0]) < 2.5 && Math.abs(p[1]) < 1.6), 'C1', 2.2, false, 0.6).dots([[A.clamp(x[0], -2.5, 2.5), A.clamp(x[1], -1.6, 1.6)]], 'C0', 6);
        const theory = dec.get() ? '-' : Math.sqrt(lam.reduce((a, l) => a + e / B / (l * (2 - e * l)), 0)).toFixed(3);
        out.set([['steps', String(t)], ['current rate', e.toFixed(3)], ['spread of the last 200 steps', diverged ? 'diverged' : rms.toFixed(3), diverged ? 'bad' : rms < 0.05 ? 'good' : ''], ['predicted spread', diverged || eta.get() >= 0.5 ? '-' : theory]]);
        if (diverged && !dec.get() && eta.get() > 0.5) api.done('blow');
        if (t > 400 && !diverged) { if (B === 1 && dec.get() && rms < 0.05) api.done('decay'); if (!dec.get() && eta.get() >= 0.1 && rms < 0.1) api.done('batch'); }
      }
      const loop = D.loop(step);
      host.append(D.row(eta, bs, dec, A.btn('Restart', reset, '', 'redo')), c.svg, P.legend([['var(--c1)', 'last 200 iterates', 'dot'], ['var(--c0)', 'current point', 'dot']]), out.el);
      loop.start();
    }
  });

  /* ---------- unit 5: the lift behind the kernel trick ---------- */
  D.reg('lift', {
    title: 'Lift the ring into three dimensions', unit: 'svm',
    blurb: 'Core points (blue) and ring points (orange) cannot be split by a line. Raise every point to the height $z = x_1^2 + x_2^2$: now a flat plane at height $c$ can separate them. On the left, the same plane seen from above is a circle.',
    missions: [{ id: 'split', text: 'Find a plane height that separates the two classes perfectly' }, { id: 'side', text: 'Tilt the view down to the side (below 10 degrees) and see the plane as a line between two layers' }, { id: 'noisy', text: 'Raise the noise to at least 0.15 and still classify at least 95% of the points correctly' }],
    mount(host, api) {
      let pts = [];
      const make = () => { const r = D.rng(21), nz = noise.get(); pts = []; for (let i = 0; i < 160; i++) { const ring = i % 2, a = r.u() * 2 * Math.PI, rad = ring ? 0.85 + 0.25 * r.u() : 0.55 * Math.sqrt(r.u()); const x = rad * Math.cos(a) + nz * r.n(), y = rad * Math.sin(a) + nz * r.n(); pts.push({ x, y, z: x * x + y * y, ring }); } };
      const noise = D.slider('Noise', 0, 0.3, 0.01, 0.05, (v) => v.toFixed(2), () => { make(); draw(); }), hgt = D.slider('Plane height c', 0, 1.6, 0.01, 0.2, (v) => v.toFixed(2), draw), elev = D.slider('View elevation', 0, 90, 1, 28, (v) => v + '°', draw), spin = D.toggle('Turn slowly', true, () => {});
      const c2 = P.chart({ w: 300, h: 300, x: [-1.5, 1.5], y: [-1.5, 1.5], xl: 'x1', yl: 'x2', label: 'The data in the plane with the circle induced by the plane' }), cv = D.canvas(420, 340), out = D.readout();
      let az = 0.6;
      function draw() {
        const cc = hgt.get(), e = elev.get() * Math.PI / 180, g = cv.g, W = 420, H = 340, s = 92, ce = Math.cos(e), se = Math.sin(e), base = H / 2 + 0.6 * s * ce;
        const pr = (x, y, z) => { const xr = x * Math.cos(az) - y * Math.sin(az), yr = x * Math.sin(az) + y * Math.cos(az); return [W / 2 + s * xr, base - s * (z * ce - yr * se), yr * ce + z * se]; };
        g.clearRect(0, 0, W, H);
        const corners = [[-1.5, -1.5], [1.5, -1.5], [1.5, 1.5], [-1.5, 1.5]].map(([x, y]) => pr(x, y, cc)), col = (k) => D.css(k);
        const drawPts = (above) => pts.filter((p) => (p.z > cc) === above).map((p) => ({ p, q: pr(p.x, p.y, p.z) })).sort((a, b) => a.q[2] - b.q[2]).forEach(({ p, q }) => { g.beginPath(); g.arc(q[0], q[1], 3.6, 0, 2 * Math.PI); g.fillStyle = p.ring ? col('--c1') : col('--c0'); g.fill(); });
        drawPts(false);
        g.beginPath(); corners.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.closePath(); g.fillStyle = 'rgba(150, 160, 230, 0.28)'; g.fill(); g.strokeStyle = 'rgba(150, 160, 230, 0.8)'; g.stroke();
        drawPts(true);
        let ok = 0; pts.forEach((p) => { if ((p.z > cc) === !!p.ring) ok++; });
        const accv = ok / pts.length;
        c2.clear().dots(pts.map((p) => [p.x, p.y, ((p.z > cc) === !!p.ring) ? (p.ring ? 'C1' : 'C0') : 'ink']), 'C0', 3).line(Array.from({ length: 91 }, (_, k) => { const a = k / 90 * 2 * Math.PI, R = Math.sqrt(cc); return [R * Math.cos(a), R * Math.sin(a)]; }), 'ink', 2);
        out.set([['correctly classified', Math.round(accv * 100) + '%', accv === 1 ? 'good' : ''], ['circle radius', Math.sqrt(cc).toFixed(2)]]);
        if (accv === 1) api.done('split'); if (elev.get() < 10) api.done('side'); if (noise.get() >= 0.15 && accv >= 0.95) api.done('noisy');
      }
      const loop = D.loop(() => { if (spin.get()) { az += 0.006; draw(); } return true; });
      make();
      host.append(D.row(hgt, elev, noise, spin), h('div', { class: 'demo-cols' }, h('div', null, c2.svg, P.legend([['var(--c0)', 'core', 'dot'], ['var(--c1)', 'ring', 'dot'], ['var(--ink)', 'misclassified', 'dot']])), h('div', null, cv.el)), out.el);
      draw(); loop.start();
    }
  });
})();
