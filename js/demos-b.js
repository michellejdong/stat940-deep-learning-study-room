/* Demos for the Neural networks world. */
(() => {
  'use strict';
  const A = window.App, h = A.h, D = window.Demos, P = window.Plot;

  /* ---------- unit 9: a one-hidden-layer network learning a curve ---------- */
  D.reg('mlp', {
    title: 'A hidden layer learns its own features', unit: 'nn',
    blurb: 'A network with one tanh hidden layer is trained live on the dashed target. Thin lines are the individual hidden units, each scaled by its output weight. Their sum, plus a constant, is the bold curve.',
    missions: [{ id: 'sine', text: 'Fit the sine with a loss below 0.005' }, { id: 'step', text: 'Fit the step with at most 6 units and a loss below 0.01' }, { id: 'starve', text: 'Give the sine a single unit, train 600 steps, and see that the loss stays above 0.1' }],
    mount(host, api) {
      const TG = { sine: (x) => Math.sin(4 * x), step: (x) => (x > 0.1 ? 0.8 : -0.8), bump: (x) => 1.6 * Math.exp(-16 * x * x) - 0.6, kink: (x) => 1.6 * Math.abs(x) - 0.8 }, xs = Array.from({ length: 81 }, (_, i) => -1 + i / 40);
      const c = P.chart({ w: 640, h: 360, x: [-1, 1], y: [-2, 2], xl: 'x', yl: 'output', label: 'Target, network output and the contribution of each hidden unit' }), out = D.readout(); let p, st, steps, seed = 2, loss = 0;
      const tg = D.select('Target', [['sine', 'Sine'], ['step', 'Step'], ['bump', 'Bump'], ['kink', 'Kink']], 'sine', init), m = D.slider('Hidden units', 1, 20, 1, 8, null, init), lr = D.slider('Learning rate', -3, -0.7, 0.1, -1.5, (v) => Math.pow(10, v).toPrecision(2)), parts = D.toggle('Show each unit', true, draw);
      function init() { run.stop(); const r = D.rng(seed), k = m.get(); p = { w1: [], b1: [], w2: [], b2: 0 }; for (let j = 0; j < k; j++) { p.w1.push(3 * r.n()); p.b1.push(4 * r.u() - 2); p.w2.push(r.n() / Math.sqrt(k)); } st = { t: 0, mo: new Array(3 * k + 1).fill(0), v: new Array(3 * k + 1).fill(0) }; steps = 0; loss = measure(); draw(); }
      const net = (x) => { let s = p.b2; for (let j = 0; j < p.w1.length; j++) s += p.w2[j] * Math.tanh(p.w1[j] * x + p.b1[j]); return s; };
      const measure = () => { const f = TG[tg.get()]; return xs.reduce((s, x) => s + (net(x) - f(x)) ** 2, 0) / xs.length; };
      function train(n) {
        const f = TG[tg.get()], k = p.w1.length, eta = Math.pow(10, lr.get());
        for (let it = 0; it < n; it++) {
          const g = new Array(3 * k + 1).fill(0);
          xs.forEach((x) => { const hj = p.w1.map((w, j) => Math.tanh(w * x + p.b1[j])), e = 2 * (hj.reduce((s, v, j) => s + p.w2[j] * v, p.b2) - f(x)) / xs.length; for (let j = 0; j < k; j++) { const d = e * p.w2[j] * (1 - hj[j] * hj[j]); g[j] += d * x; g[k + j] += d; g[2 * k + j] += e * hj[j]; } g[3 * k] += e; });
          st.t++; const flat = p.w1.concat(p.b1, p.w2, [p.b2]);
          for (let q = 0; q < flat.length; q++) { st.mo[q] = 0.9 * st.mo[q] + 0.1 * g[q]; st.v[q] = 0.999 * st.v[q] + 0.001 * g[q] * g[q]; flat[q] -= eta * (st.mo[q] / (1 - Math.pow(0.9, st.t))) / (Math.sqrt(st.v[q] / (1 - Math.pow(0.999, st.t))) + 1e-8); }
          p.w1 = flat.slice(0, k); p.b1 = flat.slice(k, 2 * k); p.w2 = flat.slice(2 * k, 3 * k); p.b2 = flat[3 * k];
        }
        steps += n; loss = measure();
        if (tg.get() === 'sine' && loss < 0.005) api.done('sine'); if (tg.get() === 'step' && k <= 6 && loss < 0.01) api.done('step'); if (tg.get() === 'sine' && k === 1 && steps >= 600 && loss > 0.1) api.done('starve');
      }
      function draw() { const f = TG[tg.get()]; c.clear(); if (parts.get()) p.w1.forEach((w, j) => c.fn((x) => p.w2[j] * Math.tanh(w * x + p.b1[j]), 'C' + (j % 8), 1.1, null, 80)); c.fn(f, 'ink', 1.6, '6 4', 200).fn((x) => A.clamp(net(x), -3, 3), 'C7', 3, null, 160); out.set([['steps', String(steps)], ['loss (mean squared error)', loss.toFixed(4), loss < 0.01 ? 'good' : ''], ['parameters', String(3 * p.w1.length + 1)]]); }
      const run = D.loop(() => { train(20); draw(); return steps % 2000 !== 0; });
      host.append(D.row(tg, m, lr, parts), D.row(A.btn('Train', () => run.start(), 'pri', 'play'), A.btn('Pause', () => run.stop(), '', 'pause'), A.btn('New random weights', () => { seed++; init(); }, 'ghost', 'redo')), h('div', null, c.svg), out.el);
      init();
    }
  });
})();

/* ---------- unit 10: a physics-informed fit of a damped oscillator ---------- */
(() => {
  'use strict';
  const A = window.App, h = A.h, D = window.Demos, P = window.Plot, LA = window.LA;
  D.reg('pinn', {
    title: 'Five measurements and a differential equation', unit: 'pinn',
    blurb: 'Measurements exist only in the first two seconds (left of the dotted line). One fit uses them alone. The other also demands $\\ddot u + 2\\zeta\\omega\\dot u + \\omega^2 u = 0$ at 120 points across all eight seconds.',
    missions: [{ id: 'few', text: 'With at most 5 measurements and the true frequency, get the error beyond the data below 0.05' }, { id: 'off', text: 'Switch the physics off and watch the error beyond the data exceed 0.5' }, { id: 'inv', text: 'Inverse problem: move the assumed frequency to the minimum of the total loss' }],
    mount(host, api) {
      const zeta = 0.1, w0 = 2, T = 8, wd = w0 * Math.sqrt(1 - zeta * zeta), exact = (t) => Math.exp(-zeta * w0 * t) * (Math.cos(wd * t) + zeta * w0 / wd * Math.sin(wd * t));
      const rf = D.rng(40), m = 50, W = Array.from({ length: m }, () => 6 * rf.u() - 3), B = W.map((w) => -w * T * rf.u());
      const phi = (t) => W.map((w, j) => Math.tanh(w * t + B[j])), res = (t, om) => W.map((w, j) => { const p = Math.tanh(w * t + B[j]), q = 1 - p * p; return (-2 * p * q * w * w + 2 * zeta * om * q * w + om * om * p) / (om * om); });
      const tc = Array.from({ length: 120 }, (_, i) => T * i / 119), grid = Array.from({ length: 200 }, (_, i) => T * i / 199), c = P.chart({ w: 640, h: 340, x: [0, T], y: [-1.6, 1.6], xl: 'time', yl: 'u(t)', label: 'The exact solution, the measurements and two fits' }), right = h('div'), out = D.readout();
      let seed = 1, data = [], touched = false;
      const nd = D.slider('Measurements', 2, 12, 1, 5, null, sample), noise = D.slider('Measurement noise', 0, 0.2, 0.01, 0.02, (v) => v.toFixed(2), sample), on = D.toggle('Physics term on', true, draw), om = D.slider('Assumed frequency ω', 1, 3, 0.01, 2, (v) => v.toFixed(2), () => { touched = true; draw(); });
      function sample() { const r = D.rng(seed * 11 + 5); data = Array.from({ length: nd.get() }, () => 2 * r.u()).sort((a, b) => a - b).map((t) => [t, exact(t) + noise.get() * r.n()]); draw(); }
      const fit = (lam, omega) => { const X = data.map((d) => phi(d[0])), y = data.map((d) => d[1]); if (lam > 0) tc.forEach((t) => { X.push(res(t, omega).map((v) => v * Math.sqrt(lam))); y.push(0); }); const cf = LA.lstsq(X, y, 1e-8); let loss = 0; X.forEach((row, i) => { loss += (LA.dot(row, cf) - y[i]) ** 2; }); return { u: (t) => LA.dot(phi(t), cf), loss }; };
      const errOf = (f) => { let s = 0, n = 0; grid.forEach((t) => { if (t > 2) { s += (f.u(t) - exact(t)) ** 2; n++; } }); return Math.sqrt(s / n); };
      function draw() {
        const plain = fit(0, w0), phys = fit(1, om.get()), e0 = errOf(plain), e1 = errOf(phys), shown = on.get() ? phys : plain;
        c.clear().vline(2, 'mute', '2 4').fn(exact, 'ink', 1.6, '6 4', 240).fn((t) => A.clamp(plain.u(t), -3, 3), 'C0', on.get() ? 1.4 : 2.8, null, 240);
        if (on.get()) c.fn((t) => A.clamp(phys.u(t), -3, 3), 'C1', 2.8, null, 240);
        c.dots(data, 'ink', 5.5);
        const scan = []; for (let o = 1; o <= 3.0001; o += 0.05) scan.push([o, fit(1, o).loss]);
        const best = scan.reduce((b, e) => (e[1] < b[1] ? e : b), scan[0]), c2 = P.chart({ w: 640, h: 230, x: [1, 3], y: [Math.max(1e-6, best[1] * 0.5), Math.max(...scan.map((e) => e[1])) * 1.5], logy: true, xl: 'assumed frequency ω', yl: 'total loss', label: 'Total loss of the physics-informed fit for each assumed frequency' });
        c2.line(scan, 'C6', 2.2).dots([[om.get(), fit(1, om.get()).loss]], 'C6', 6).vline(om.get(), 'mute');
        right.replaceChildren(c2.svg);
        out.set([['error beyond the data, data only', e0.toFixed(3), e0 > 0.5 ? 'bad' : ''], ['with physics', e1.toFixed(3), e1 < 0.05 ? 'good' : ''], ['loss is lowest at ω', best[0].toFixed(2)]]);
        if (on.get() && data.length <= 5 && Math.abs(om.get() - w0) < 0.005 && e1 < 0.05) api.done('few'); if (!on.get() && errOf(shown) > 0.5) api.done('off'); if (touched && on.get() && Math.abs(om.get() - best[0]) < 0.03 && Math.abs(best[0] - w0) < 0.15) api.done('inv');
      }
      host.append(D.row(nd, noise, on, A.btn('New measurements', () => { seed++; sample(); }, '', 'redo')), h('div', null, c.svg, P.legend([['var(--ink)', 'exact solution', 'line', '6 4'], ['var(--c0)', 'data only', 'line'], ['var(--c1)', 'data and physics', 'line'], ['var(--ink)', 'measurements', 'dot']])), D.row(om), right, out.el);
      sample();
    }
  });
})();

/* ---------- unit 11: gradients through time ---------- */
(() => {
  'use strict';
  const A = window.App, h = A.h, D = window.Demos, P = window.Plot, LA = window.LA;
  D.reg('vanish', {
    title: 'A gradient travelling back in time', unit: 'rnn',
    blurb: 'A 24-unit recurrent network runs forward, then a gradient of size 1 is sent backward through every step. The plot shows its size on a logarithmic axis, so an exponential law is a straight line.',
    missions: [{ id: 'keep', text: 'Linear network, at least 50 steps: keep the final gradient between 0.2 and 5' }, { id: 'van', text: 'With tanh units, make the gradient vanish below $10^{-6}$' }, { id: 'exp', text: 'Make the gradient explode above $10^{6}$' }],
    mount(host, api) {
      const n = 24, r = D.rng(6), W0 = Array.from({ length: n }, () => Array.from({ length: n }, () => r.n()));
      let u = Array.from({ length: n }, () => r.n()), acc = 0; for (let k = 0; k < 120; k++) { u = LA.mv(W0, u); const q = Math.hypot(...u); u = u.map((x) => x / q); if (k >= 20) acc += Math.log(q); } const rho0 = Math.exp(acc / 100);
      W0.forEach((row) => row.forEach((x, j) => { row[j] = x / rho0; }));
      const h0 = Array.from({ length: n }, () => 0.3 * r.n()), g0 = Array.from({ length: n }, () => r.n()), slot = h('div', { style: { maxWidth: '680px' } }), out = D.readout();
      const rho = D.slider('Spectral radius of W', 0.3, 2.5, 0.02, 0.8, (x) => x.toFixed(2), draw), T = D.slider('Steps back in time', 10, 100, 5, 50, null, draw), act = D.select('Units', [['tanh', 'tanh'], ['lin', 'linear']], 'tanh', draw);
      function draw() {
        const W = W0.map((row) => row.map((x) => x * rho.get())), lin = act.get() === 'lin', states = []; let hh = h0.slice();
        for (let t = 0; t < T.get(); t++) { hh = LA.mv(W, hh); if (!lin) hh = hh.map(Math.tanh); else { const q = Math.hypot(...hh); if (q > 1e3) hh = hh.map((x) => x / q); } states.push(hh); }
        let g = g0.slice(); const q0 = Math.hypot(...g); g = g.map((x) => x / q0); const pts = [[0, 0]]; let lg = 0;
        for (let t = states.length - 1; t >= 0; t--) { const d = lin ? g : g.map((x, i) => x * (1 - states[t][i] * states[t][i])), ng = new Array(n).fill(0); for (let i = 0; i < n; i++) if (d[i]) for (let j = 0; j < n; j++) ng[j] += W[i][j] * d[i]; const q = Math.hypot(...ng) || 1e-300; lg += Math.log10(q); g = ng.map((x) => x / q); pts.push([states.length - t, lg]); }
        const lo = Math.min(-2, Math.floor(lg) - 1), hi = Math.max(2, Math.ceil(lg) + 1), c = P.chart({ w: 660, h: 340, x: [0, T.get()], y: [lo, hi], xl: 'steps back in time', yl: 'log₁₀ of the gradient norm', label: 'Size of the backpropagated gradient against the number of steps' });
        c.hline(0, 'mute', '5 4', 'size 1').line(pts, lg > 1 ? 'C7' : lg < -1 ? 'C0' : 'C5', 2.6);
        slot.replaceChildren(c.svg);
        out.set([['final gradient norm', '10^' + lg.toFixed(1), Math.abs(lg) < 0.7 ? 'good' : 'bad'], ['average factor per step', Math.pow(10, lg / T.get()).toFixed(3)], ['regime', lg > 1 ? 'exploding' : lg < -1 ? 'vanishing' : 'stable']]);
        if (lin && T.get() >= 50 && lg > Math.log10(0.2) && lg < Math.log10(5)) api.done('keep'); if (!lin && lg < -6) api.done('van'); if (lg > 6) api.done('exp');
      }
      host.append(D.row(rho, T, act), slot, out.el); draw();
    }
  });
})();

/* ---------- unit 12: an echo state network forecasting the Lorenz system ---------- */
(() => {
  'use strict';
  const A = window.App, h = A.h, D = window.Demos, P = window.Plot, LA = window.LA;
  D.reg('reservoir', {
    title: 'Forecasting chaos with a reservoir', unit: 'reservoir',
    blurb: 'An 80-node random reservoir is driven by 2,000 steps of the Lorenz system, a ridge regression fits the readout, and the loop is closed. The dotted line marks where the forecast leaves the truth.',
    missions: [{ id: 'three', text: 'Forecast at least 3 Lyapunov times' }, { id: 'five', text: 'Forecast at least 5 Lyapunov times' }, { id: 'break', text: 'Break it: choose settings where the forecast fails within half a Lyapunov time' }],
    mount(host, api) {
      const dt = 0.02, lyap = 0.906, ntr = 2000, nte = 600, f = (v) => [10 * (v[1] - v[0]), v[0] * (28 - v[2]) - v[1], v[0] * v[1] - 8 / 3 * v[2]], raw = []; let v = [1, 1, 1];
      for (let k = 0; k < 1000 + ntr + nte + 2; k++) { const k1 = f(v), k2 = f(v.map((x, i) => x + dt / 2 * k1[i])), k3 = f(v.map((x, i) => x + dt / 2 * k2[i])), k4 = f(v.map((x, i) => x + dt * k3[i])); v = v.map((x, i) => x + dt / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i])); if (k >= 1000) raw.push(v); }
      const mu = [0, 1, 2].map((i) => raw.reduce((s, q) => s + q[i], 0) / raw.length), sd = [0, 1, 2].map((i) => Math.sqrt(raw.reduce((s, q) => s + (q[i] - mu[i]) ** 2, 0) / raw.length)), Z = raw.map((q) => q.map((x, i) => (x - mu[i]) / sd[i]));
      const N = 80, r = D.rng(12), W0 = Array.from({ length: N }, () => Array.from({ length: N }, () => (r.u() < 0.2 ? r.n() : 0))), Win0 = Array.from({ length: N }, () => [2 * r.u() - 1, 2 * r.u() - 1, 2 * r.u() - 1]);
      let u0 = Array.from({ length: N }, () => r.n()), acc = 0; for (let k = 0; k < 140; k++) { u0 = LA.mv(W0, u0); const q = Math.hypot(...u0); u0 = u0.map((x) => x / q); if (k >= 40) acc += Math.log(q); } const rho0 = Math.exp(acc / 100);
      const slot = h('div', { style: { maxWidth: '700px' } }), out = D.readout(), note = h('p', { class: 'note' }, 'Change the settings, then train again.');
      const rho = D.slider('Spectral radius', 0.1, 2, 0.05, 0.9, (x) => x.toFixed(2)), leak = D.slider('Leak rate', 0.05, 1, 0.05, 0.6, (x) => x.toFixed(2)), beta = D.slider('Ridge strength', -9, 0, 0.5, -2, (x) => '1e' + x), win = D.slider('Input scale', 0.1, 1.5, 0.1, 0.5, (x) => x.toFixed(1));
      function compute() {
        const W = W0.map((row) => row.map((x) => x * rho.get() / rho0)), a = leak.get(), sc = win.get(); let s = new Array(N).fill(0); const F = [], Y = [];
        const step = (u) => { const ns = new Array(N); for (let i = 0; i < N; i++) { let z = sc * (Win0[i][0] * u[0] + Win0[i][1] * u[1] + Win0[i][2] * u[2]); const row = W[i]; for (let j = 0; j < N; j++) if (row[j]) z += row[j] * s[j]; ns[i] = (1 - a) * s[i] + a * Math.tanh(z); } s = ns; };
        for (let k = 0; k < ntr; k++) { step(Z[k]); if (k >= 200) { F.push(s.concat(s.map((x) => x * x))); Y.push(Z[k + 1]); } }
        const Wout = LA.lstsq(F, Y, Math.pow(10, beta.get())); let u = Z[ntr]; const pred = []; let valid = nte;
        for (let k = 0; k < nte; k++) { step(u); const ft = s.concat(s.map((x) => x * x)); u = [0, 1, 2].map((q) => { let t = 0; for (let j = 0; j < 2 * N; j++) t += ft[j] * Wout[j][q]; return A.clamp(t, -50, 50); }); pred.push(u); const tr = Z[ntr + 1 + k], e = Math.sqrt(((u[0] - tr[0]) ** 2 + (u[1] - tr[1]) ** 2 + (u[2] - tr[2]) ** 2) / 3); if (e > 0.4 && valid === nte) valid = k; }
        const vt = valid * dt * lyap, c = P.chart({ w: 680, h: 330, x: [0, nte * dt * lyap], y: [-2.6, 2.6], xl: 'time, in Lyapunov times', yl: 'x (standardized)', label: 'The x coordinate of the Lorenz system: truth and closed-loop forecast' });
        c.line(pred.map((_, k) => [k * dt * lyap, Z[ntr + 1 + k][0]]), 'ink', 1.6, '6 4').line(pred.map((q, k) => [k * dt * lyap, A.clamp(q[0], -3, 3)]), 'C1', 2.4).vline(vt, 'mute', '2 4', 'forecast leaves the truth');
        slot.replaceChildren(c.svg, P.legend([['var(--ink)', 'truth', 'line', '6 4'], ['var(--c1)', 'reservoir forecast', 'line']]));
        out.set([['valid forecast', vt.toFixed(1) + ' Lyapunov times', vt >= 3 ? 'good' : vt < 0.5 ? 'bad' : ''], ['trained weights', String(2 * N * 3)], ['fixed random weights', String(N * N + 3 * N)]]);
        if (vt >= 3) api.done('three'); if (vt >= 5) api.done('five'); if (vt < 0.5) api.done('break');
      }
      host.append(D.row(rho, leak, beta, win), D.row(A.btn('Train and forecast', compute, 'pri', 'play'), note), slot, out.el); compute();
    }
  });
})();

/* ---------- unit 13: a convolution you can edit ---------- */
(() => {
  'use strict';
  const A = window.App, h = A.h, D = window.Demos, P = window.Plot;
  D.reg('conv', {
    title: 'Edit a filter, watch the feature map', unit: 'cnn',
    blurb: 'The nine numbers are the filter. It slides over the 24 by 24 input on the left, and the feature map on the right shows its response at every position: red is positive, blue is negative.',
    missions: [{ id: 'edge', text: 'On the bars image, build a filter whose entries sum to zero and whose mean response size exceeds 0.5' }, { id: 'half', text: 'Choose stride and padding that give a 12 by 12 output' }, { id: 'blur', text: 'Make a blur: nine equal positive entries that sum to 1' }],
    mount(host, api) {
      const n = 24, r = D.rng(9), IMG = {
        bars: (i, j) => (Math.floor(j / 4) % 2 ? 1 : 0), disc: (i, j) => ((i - 11.5) ** 2 + (j - 11.5) ** 2 < 49 ? 1 : 0), rows: (i) => (Math.floor(i / 4) % 2 ? 1 : 0),
        spins: (() => { const s = Array.from({ length: n }, () => Array.from({ length: n }, () => (r.u() < 0.5 ? 1 : 0))); for (let sweep = 0; sweep < 5; sweep++) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const t = s[(i + 1) % n][j] + s[(i + n - 1) % n][j] + s[i][(j + 1) % n] + s[i][(j + n - 1) % n]; if (t !== 2) s[i][j] = t > 2 ? 1 : 0; } return (i, j) => s[i][j]; })()
      };
      const PRE = { identity: [0, 0, 0, 0, 1, 0, 0, 0, 0], vertical: [-1, 0, 1, -2, 0, 2, -1, 0, 1], horizontal: [-1, -2, -1, 0, 0, 0, 1, 2, 1], laplace: [0, 1, 0, 1, -4, 1, 0, 1, 0], sharpen: [0, -1, 0, -1, 5, -1, 0, -1, 0], neighbors: [0, 1, 0, 1, 0, 1, 0, 1, 0] };
      const cells = Array.from({ length: 9 }, (_, q) => h('input', { type: 'number', step: '0.1', value: PRE.identity[q], 'aria-label': 'Filter entry row ' + (Math.floor(q / 3) + 1) + ', column ' + (q % 3 + 1), oninput: draw }));
      const img = D.select('Input', [['bars', 'Vertical bars'], ['rows', 'Horizontal bars'], ['disc', 'Disc'], ['spins', 'Spin domains']], 'bars', draw), pre = D.select('Preset filter', [['identity', 'Identity'], ['vertical', 'Vertical edges'], ['horizontal', 'Horizontal edges'], ['laplace', 'Laplacian'], ['sharpen', 'Sharpen'], ['neighbors', 'Sum of neighbors']], 'identity', (v) => { PRE[v].forEach((x, q) => { cells[q].value = x; }); draw(); });
      const stride = D.select('Stride', [['1', '1'], ['2', '2']], '1', draw), pad = D.toggle('Pad with zeros', false, draw), relu = D.toggle('Apply ReLU', false, draw), a = h('img', { class: 'pix', alt: 'The input image' }), b = h('img', { class: 'pix', alt: 'The feature map' }), out = D.readout();
      function draw() {
        const k = cells.map((c) => parseFloat(c.value) || 0), f = IMG[img.get()], p = pad.get() ? 1 : 0, s = +stride.get(), x = (i, j) => (i < 0 || j < 0 || i >= n || j >= n ? 0 : f(i, j)), m = Math.floor((n + 2 * p - 3) / s) + 1, z = []; let tot = 0, top = 1e-9;
        for (let i = 0; i < m; i++) { const row = []; for (let j = 0; j < m; j++) { let v = 0; for (let q = 0; q < 9; q++) v += k[q] * x(i * s - p + Math.floor(q / 3), j * s - p + q % 3); if (relu.get()) v = Math.max(0, v); row.push(v); tot += Math.abs(v); top = Math.max(top, Math.abs(v)); } z.push(row); }
        a.src = P.heat(Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => f(i, j))), 0, 1, P.cmap('gray')); b.src = P.heat(z, -top, top, A.diverge);
        const sum = k.reduce((u, v) => u + v, 0), mean = tot / (m * m);
        out.set([['output size', m + ' by ' + m], ['filter entries sum to', sum.toFixed(2)], ['mean response size', mean.toFixed(2)], ['weights in this layer', '9, for any image size']]);
        if (img.get() === 'bars' && Math.abs(sum) < 1e-9 && mean > 0.5) api.done('edge'); if (m === 12) api.done('half'); if (k.every((v) => v > 0 && Math.abs(v - k[0]) < 1e-9) && Math.abs(sum - 1) < 0.02) api.done('blur');
      }
      host.append(D.row(img, pre, stride, pad, relu), h('div', { class: 'convgrid' }, h('figure', null, a, h('figcaption', null, 'Input, 24 by 24')), h('div', { class: 'kgrid', role: 'group', 'aria-label': 'Filter weights' }, cells), h('figure', null, b, h('figcaption', null, 'Feature map'))), out.el); draw();
    }
  });
})();

/* ---------- unit 14: attention as geometry ---------- */
(() => {
  'use strict';
  const A = window.App, h = A.h, D = window.Demos, P = window.Plot;
  D.reg('attention', {
    title: 'Attention is a dot product and a softmax', unit: 'attention',
    blurb: 'The dark arrow is a query, the colored arrows are five keys. Each weight is the softmax of the dot product of the query with a key. Drag any arrow tip. The gold arrow is the output: the weighted average of the keys.',
    missions: [{ id: 'one', text: 'Make the query attend more than 90% to a single key' }, { id: 'even', text: 'Spread the attention evenly: all five weights within 5 percentage points' }, { id: 'sharp', text: 'Reset, then reach 95% on one key using only the sharpness slider' }],
    mount(host, api) {
      const start = () => [[2.2, 0.6], [0.8, 2.1], [-1.6, 1.5], [-1.9, -1.2], [1.0, -2.0], [1.0, 0.7]], pts = start(), names = ['a', 'b', 'c', 'd', 'e']; let moved = false;
      const c = P.chart({ w: 480, h: 462, x: [-3.2, 3.2], y: [-3.2, 3.2], label: 'Query and key vectors in the plane' }), right = h('div'), out = D.readout();
      const beta = D.slider('Sharpness (inverse temperature)', 0.1, 6, 0.1, 0.5, (v) => v.toFixed(1), () => draw(-2));
      function draw(k) {
        if (k >= 0) moved = true;
        const q = pts[5], sc = pts.slice(0, 5).map((p) => beta.get() * (p[0] * q[0] + p[1] * q[1])), mx = Math.max(...sc), e = sc.map((s) => Math.exp(s - mx)), tot = e.reduce((a, b) => a + b, 0), w = e.map((v) => v / tot), o = [0, 1].map((i) => w.reduce((s, v, j) => s + v * pts[j][i], 0));
        c.clear(); pts.slice(0, 5).forEach((p, j) => { c.arrow([0, 0], p, 'C' + j, 1.5 + 4 * w[j]); c.label(p[0] * 1.12, p[1] * 1.12, names[j], 'ink', 'mid'); });
        c.arrow([0, 0], o, 'gold', 4).arrow([0, 0], q, 'ink', 3).dots(pts.slice(0, 5).map((p, j) => [p[0], p[1], 'var(--c' + j + ')']), null, 6).dots([q], 'ink', 8).label(q[0] * 1.14, q[1] * 1.14 + 0.1, 'query', 'ink', 'mid');
        const c2 = P.chart({ w: 480, h: 462, x: [0.4, 5.6], y: [0, 1], xt: [1, 2, 3, 4, 5], xtl: names, xl: 'key', yl: 'attention weight', yf: (v) => Math.round(v * 100) + '%', label: 'Attention weight on each key' });
        c2.bars(w.map((v, j) => [j + 1, v, 'var(--c' + j + ')']), 0.7, 'C0'); w.forEach((v, j) => c2.label(j + 1, Math.min(0.95, v + 0.04), Math.round(v * 100) + '%', 'ink', 'mid'));
        right.replaceChildren(c2.svg);
        const hi = Math.max(...w), lo = Math.min(...w), ent = -w.reduce((s, v) => s + (v > 0 ? v * Math.log(v) : 0), 0);
        out.set([['largest weight', Math.round(hi * 100) + '%', hi > 0.9 ? 'good' : ''], ['entropy of the weights', ent.toFixed(2) + ' of ' + Math.log(5).toFixed(2)], ['scores', sc.map((s) => s.toFixed(1)).join(', ')]]);
        if (hi > 0.9) api.done('one'); if (hi - lo < 0.05) api.done('even'); if (!moved && hi > 0.95) api.done('sharp');
      }
      D.draggable(c, pts, draw, { box: [-3, 3, -3, 3] });
      host.append(D.row(beta, A.btn('Reset the arrows', () => { start().forEach((p, i) => { pts[i][0] = p[0]; pts[i][1] = p[1]; }); moved = false; beta.set(0.5); draw(-2); }, '', 'redo')), h('div', { class: 'demo-cols' }, h('div', null, c.svg), right), out.el); draw(-2);
    }
  });
})();

/* ---------- unit 15: a diffusion model with the exact score ---------- */
(() => {
  'use strict';
  const A = window.App, h = A.h, D = window.Demos, P = window.Plot;
  D.reg('diffusion', {
    title: 'Noise it, then undo the noise', unit: 'generative',
    blurb: 'The data are six clusters on a ring. Slide time forward to dissolve them into noise. Then generate: 300 particles start as pure noise and follow the reverse process, using the exact score of this distribution in place of a trained network.',
    missions: [{ id: 'fwd', text: 'Run the forward process until no structure is left (time above 0.95)' }, { id: 'gen', text: 'Generate with at most 60 steps and land at least 90% of the particles on a cluster' }, { id: 'few', text: 'Generate with 6 steps or fewer and see fewer than 70% land' }],
    mount(host, api) {
      const K = 6, s0 = 0.16, C = Array.from({ length: K }, (_, k) => [2 * Math.cos(2 * Math.PI * k / K), 2 * Math.sin(2 * Math.PI * k / K)]), N = 300, r = D.rng(77);
      const x0 = Array.from({ length: N }, () => { const c = C[r.int(K)]; return [c[0] + s0 * r.n(), c[1] + s0 * r.n()]; }), e0 = Array.from({ length: N }, () => [r.n(), r.n()]), ab = (t) => Math.exp(-(0.1 * t + 9.95 * t * t));
      const epsHat = (x, t) => { const a = ab(t), va = a * s0 * s0 + 1 - a, sq = Math.sqrt(a); let mx = -Infinity; const lg = C.map((c) => { const v = -((x[0] - sq * c[0]) ** 2 + (x[1] - sq * c[1]) ** 2) / (2 * va); mx = Math.max(mx, v); return v; }); let tot = 0, gx = 0, gy = 0; lg.forEach((v, k) => { const w = Math.exp(v - mx); tot += w; gx += w * (sq * C[k][0] - x[0]); gy += w * (sq * C[k][1] - x[1]); }); const f = -Math.sqrt(1 - a) / (va * tot); return [f * gx, f * gy]; };
      const cv = D.canvas(460, 460), X = (v) => (v + 4) / 8 * cv.W, Y = (v) => cv.H - (v + 4) / 8 * cv.H, out = D.readout(); let pts = x0, run = null, label = 'data';
      const time = D.slider('Forward time', 0, 1, 0.01, 0, (v) => v.toFixed(2), () => { if (run) run.stop(); const a = ab(time.get()); pts = x0.map((p, i) => [Math.sqrt(a) * p[0] + Math.sqrt(1 - a) * e0[i][0], Math.sqrt(a) * p[1] + Math.sqrt(1 - a) * e0[i][1]]); label = 'forward process'; draw(); if (time.get() >= 0.95) api.done('fwd'); }), steps = D.slider('Reverse steps', 3, 200, 1, 40, null);
      const quality = () => pts.filter((p) => C.some((c) => Math.hypot(p[0] - c[0], p[1] - c[1]) < 3 * s0)).length / N;
      function draw(extra) {
        const g = cv.g; g.clearRect(0, 0, cv.W, cv.H); g.fillStyle = D.css('--surface2'); g.fillRect(0, 0, cv.W, cv.H);
        g.strokeStyle = D.css('--line2'); g.lineWidth = 1; C.forEach((c) => { g.beginPath(); g.arc(X(c[0]), Y(c[1]), 3 * s0 / 8 * cv.W, 0, 7); g.stroke(); });
        g.fillStyle = D.css('--c6'); g.globalAlpha = 0.8; pts.forEach((p) => { g.beginPath(); g.arc(X(A.clamp(p[0], -4, 4)), Y(A.clamp(p[1], -4, 4)), 3, 0, 7); g.fill(); }); g.globalAlpha = 1;
        out.set([['showing', label], ['particles on a cluster', Math.round(100 * quality()) + '%', quality() >= 0.9 ? 'good' : '']].concat(extra || []));
      }
      function generate() {
        if (run) run.stop(); const n = steps.get(), rz = D.rng(5 + n), ts = Array.from({ length: n + 1 }, (_, k) => 1 - (1 - 0.002) * k / n); let k = 0; pts = Array.from({ length: N }, () => [rz.n(), rz.n()]); label = 'reverse process';
        run = D.loop(() => {
          for (let rep = 0; rep < Math.max(1, Math.round(n / 70)) && k < n; rep++, k++) { const t = ts[k], a = ab(t), an = ab(ts[k + 1]), b = 1 - a / an; pts = pts.map((p) => { const e = epsHat(p, t), z = k < n - 1 ? [rz.n(), rz.n()] : [0, 0]; return [(p[0] - b / Math.sqrt(1 - a) * e[0]) / Math.sqrt(1 - b) + Math.sqrt(b) * z[0], (p[1] - b / Math.sqrt(1 - a) * e[1]) / Math.sqrt(1 - b) + Math.sqrt(b) * z[1]]; }); }
          draw([['step', k + ' of ' + n]]);
          if (k >= n) { const q = quality(); if (n <= 60 && q >= 0.9) api.done('gen'); if (n <= 6 && q < 0.7) api.done('few'); return false; }
        });
        run.start();
      }
      cv.el.setAttribute('role', 'img'); cv.el.setAttribute('aria-label', 'Particles in the plane and the six clusters of the data distribution');
      host.append(D.row(time, steps, A.btn('Generate from noise', generate, 'pri', 'play'), A.btn('Show the data', () => { if (run) run.stop(); pts = x0; label = 'data'; time.set(0); draw(); }, 'ghost', 'redo')), h('div', { style: { maxWidth: '460px' } }, cv.el), out.el); draw();
    }
  });
})();
