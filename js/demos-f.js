/* More simulations for units 11 to 15 (round two). */
(() => {
  'use strict';
  const A = window.App, h = A.h, D = window.Demos, P = window.Plot, LA = window.LA;
  const phi = (z) => Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI);

  /* ---------- unit 11: attractors of a two-unit network ---------- */
  D.reg('attractor', {
    title: 'Where does a recurrent network remember?', unit: 'rnn',
    blurb: 'Two tanh units with no input: $h_{t+1} = \\tanh(W h_t)$. Each line is one trajectory from a different starting state, and the orange dots are where they are after 300 steps. Set the four entries of $W$, or pick a preset.',
    missions: [{ id: 'forget', text: 'Make the network forget: every trajectory ends at the origin' }, { id: 'cycle', text: 'Make the state settle onto a closed curve and keep moving along it' }, { id: 'bits', text: 'Store two bits: four separate attractors that hold still' }],
    mount(host, api) {
      const sl = ['W₁₁', 'W₁₂', 'W₂₁', 'W₂₂'].map((l, i) => D.slider(l, -2.5, 2.5, 0.05, [0.6, -0.3, 0.3, 0.6][i], (v) => v.toFixed(2), () => { preset.set('custom'); draw(); }));
      const presets = { forget: [0.6, -0.3, 0.3, 0.6], cycle: [1.13, -0.65, 0.65, 1.13], onebit: [1.6, 0, 0, 0.5], twobits: [1.5, 0, 0, 1.5] };
      const preset = D.select('Preset', [['custom', 'your own'], ['forget', 'decay'], ['cycle', 'rotation with gain 1.3'], ['onebit', 'one bit'], ['twobits', 'two bits']], 'forget', (v) => { if (presets[v]) presets[v].forEach((x, i) => sl[i].set(x)); draw(); });
      const c = P.chart({ w: 440, h: 440, x: [-1.1, 1.1], y: [-1.1, 1.1], xl: 'h₁', yl: 'h₂', label: 'Trajectories of the two-unit network from many starting states' }), out = D.readout();
      const starts = []; for (let i = 0; i < 12; i++) { const a = 2 * Math.PI * i / 12 + 0.13; starts.push([0.95 * Math.cos(a), 0.95 * Math.sin(a)], [0.3 * Math.cos(a + 0.26), 0.3 * Math.sin(a + 0.26)]); }
      function draw() {
        const [a, b, cc, d] = sl.map((s) => s.get()), step = (p) => [Math.tanh(a * p[0] + b * p[1]), Math.tanh(cc * p[0] + d * p[1])];
        c.clear().hline(0, 'mute', '2 4').vline(0, 'mute', '2 4');
        const ends = [], moves = [];
        starts.forEach((s) => { let p = s; const path = [p]; for (let t = 0; t < 300; t++) { p = step(p); if (t < 60) path.push(p); } const q = step(p); ends.push(p); moves.push(Math.hypot(q[0] - p[0], q[1] - p[1])); c.line(path, 'C0', 1.1, null, 0.55).dots([s], 'C0', 2.5, true); });
        c.dots(ends, 'C1', 5);
        const tr = a + d, det = a * d - b * cc, disc = tr * tr / 4 - det;
        const eig = disc >= 0 ? [tr / 2 + Math.sqrt(disc), tr / 2 - Math.sqrt(disc)].map((v) => v.toFixed(2)).join(' and ') : (tr / 2).toFixed(2) + ' ± ' + Math.sqrt(-disc).toFixed(2) + 'i', rho = disc >= 0 ? Math.max(Math.abs(tr / 2 + Math.sqrt(disc)), Math.abs(tr / 2 - Math.sqrt(disc))) : Math.sqrt(det);
        const moving = Math.max(...moves) > 1e-4, clusters = []; ends.forEach((p) => { if (!clusters.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.05)) clusters.push(p); });
        const maxEnd = Math.max(...ends.map((p) => Math.hypot(p[0], p[1]))), minEnd = Math.min(...ends.map((p) => Math.hypot(p[0], p[1])));
        out.set([['eigenvalues of W', eig], ['spectral radius', rho.toFixed(2), rho > 1 ? 'bad' : 'good'], ['after 300 steps', moving ? 'still moving' : maxEnd < 0.01 ? 'at the origin' : clusters.length + ' resting states']]);
        if (!moving && maxEnd < 0.01) api.done('forget'); if (moving && minEnd > 0.2) api.done('cycle'); if (!moving && clusters.length >= 4 && minEnd > 0.3) api.done('bits');
      }
      host.append(D.row(preset), D.row(...sl), h('div', { class: 'demo-cols' }, h('div', null, c.svg), h('div', null, out.el, h('p', { class: 'small muted' }, A.inline('With real eigenvalues above 1 each direction becomes a switch with two resting states. With complex eigenvalues of modulus above 1 the origin repels in a spiral and the saturation of tanh caps the growth, so the state circulates. Below 1 in modulus, everything decays to $0$.')))));
      draw();
    }
  });

  /* ---------- unit 12: echo state property and memory ---------- */
  D.reg('echo', {
    title: 'Does the reservoir forget, and what does it remember?', unit: 'reservoir',
    blurb: 'A 50-node reservoir receives a stream of random inputs. Left: two copies started from different states get the same input, and the plot shows the distance between them. Right: how well a linear readout recovers the input from $k$ steps ago, and the total, the memory capacity.',
    missions: [{ id: 'echo', text: 'Make the two copies agree to within $10^{-6}$ within 300 steps' }, { id: 'noecho', text: 'Break the echo state property: the copies still differ by more than 0.1 after 300 steps' }, { id: 'cap', text: 'Reach a memory capacity above 25' }],
    mount(host, api) {
      const N = 50;
      let seed = 1, W, win;
      const rS = D.slider('Spectral radius', 0.1, 1.6, 0.01, 0.9, (v) => v.toFixed(2), draw), inS = D.slider('Input scaling', 0.05, 2, 0.05, 0.5, (v) => v.toFixed(2), draw), lin = D.toggle('Linear (no tanh)', false, draw);
      const c1 = P.chart({ w: 440, h: 280, x: [0, 300], y: [1e-12, 100], logy: true, xl: 'step', yl: 'distance', label: 'Distance between two copies of the reservoir driven by the same input' });
      const c2 = P.chart({ w: 440, h: 280, x: [0.5, 40.5], y: [0, 1.05], xl: 'delay k', yl: 'memory function', label: 'How well the input k steps back is recovered' }), out = D.readout();
      const make = () => { const r = D.rng(seed * 7919 + 1); W = Array.from({ length: N }, () => Array.from({ length: N }, () => r.n())); W.rho0 = specRadius(W); win = Array.from({ length: N }, () => 2 * r.u() - 1); };
      // spectral radius by the power method on M^k, robust to complex leading eigenvalues
      function specRadius(M) { let v = Array.from({ length: N }, (_, i) => Math.sin(i + 1)), lg = 0; const K = 400; for (let it = 0; it < K; it++) { v = LA.mv(M, v); const nr = Math.hypot(...v); lg += Math.log(nr); v = v.map((x) => x / nr); } return Math.exp(lg / K); }
      function draw() {
        const rho = rS.get(), sc = inS.get(), linear = lin.get(), f = linear ? (x) => x : Math.tanh, g = rho / W.rho0, ru = D.rng(seed * 31 + 9);
        const step = (s, u) => { const o = new Array(N); for (let i = 0; i < N; i++) { let a = win[i] * sc * u; const row = W[i]; for (let j = 0; j < N; j++) a += g * row[j] * s[j]; o[i] = f(a); } return o; };
        // two copies, same input
        let s1 = Array.from({ length: N }, () => 2 * ru.u() - 1), s2 = Array.from({ length: N }, () => 2 * ru.u() - 1);
        const dist = [], us = []; let blew = false;
        for (let t = 0; t <= 300; t++) { const d = Math.hypot(...s1.map((x, i) => x - s2[i])); dist.push([t, A.clamp(d, 1.1e-12, 90)]); if (!isFinite(d) || d > 1e6) { blew = true; break; } const u = 2 * ru.u() - 1; us.push(u); s1 = step(s1, u); s2 = step(s2, u); }
        c1.clear().line(dist, 'C0', 2.4).hline(1e-6, 'mute', '4 4');
        // memory function from one long run
        let m = [], mc = NaN;
        if (!(linear && rho >= 1)) {
          const T = 1500, wash = 100, K = 40, rm = D.rng(seed * 101 + 3), u = Array.from({ length: T }, () => 2 * rm.u() - 1), R = []; let s = new Array(N).fill(0);
          for (let t = 0; t < T; t++) { s = step(s, u[t]); R.push(s); }
          const rows = R.slice(wash + K), G = Array.from({ length: N }, () => new Array(N).fill(0)), B = Array.from({ length: N }, () => new Array(K).fill(0));
          rows.forEach((r, q) => { const t = wash + K + q; for (let a = 0; a < N; a++) { const ra = r[a]; for (let b = a; b < N; b++) G[a][b] += ra * r[b]; for (let k = 1; k <= K; k++) B[a][k - 1] += ra * u[t - k]; } });
          for (let a = 0; a < N; a++) { for (let b = 0; b < a; b++) G[a][b] = G[b][a]; G[a][a] += 1e-6; }
          const Wout = LA.solve(G, B);
          for (let k = 1; k <= K; k++) { let sy = 0, sp = 0, syy = 0, spp = 0, syp = 0; rows.forEach((r, q) => { const y = u[wash + K + q - k]; let p = 0; for (let a = 0; a < N; a++) p += r[a] * Wout[a][k - 1]; sy += y; sp += p; syy += y * y; spp += p * p; syp += y * p; }); const n = rows.length, cov = syp / n - sy * sp / n / n, vy = syy / n - (sy / n) ** 2, vp = spp / n - (sp / n) ** 2; m.push(vp > 1e-14 ? A.clamp(cov * cov / (vy * vp), 0, 1) : 0); }
          mc = m.reduce((x, y) => x + y, 0);
        }
        c2.clear(); m.forEach((v, k) => c2.bars([[k + 1, v]], 0.7, 'C1', 0.5, 0.9));
        const dEnd = dist[dist.length - 1][1], hit = dist.find((p) => p[1] < 1e-6);
        out.set([['distance after 300 steps', blew ? 'diverged' : dEnd.toExponential(1), dEnd < 1e-6 ? 'good' : dEnd > 0.1 ? 'bad' : ''], ['copies agree after', hit ? hit[0] + ' steps' : 'not within 300'], ['memory capacity', isNaN(mc) ? 'a linear reservoir with radius ≥ 1 diverges' : mc.toFixed(1) + ' of at most 50', mc > 25 ? 'good' : '']]);
        if (hit) api.done('echo'); if (!lin.get() && dEnd > 0.1) api.done('noecho'); if (mc > 25) api.done('cap');
      }
      make();
      host.append(D.row(rS, inS, lin, A.btn('New reservoir', () => { seed++; make(); draw(); }, '', 'redo')), h('div', { class: 'demo-cols' }, h('div', null, c1.svg), h('div', null, c2.svg)), out.el);
      draw();
    }
  });

  /* ---------- unit 13: receptive fields of a one-dimensional stack ---------- */
  D.reg('receptive', {
    title: 'What does one output unit see?', unit: 'cnn',
    blurb: 'A one-dimensional stack of convolutions, input at the bottom. The orange units are the ones the top unit depends on, and the bars under the input count the paths from each input to the top: the influence profile, or effective receptive field.',
    missions: [{ id: 'far', text: 'Reach a receptive field of at least 32 inputs with at most 4 layers' }, { id: 'holes', text: 'Build a stack whose receptive field has holes: inputs inside it that the top unit never sees' }, { id: 'core', text: 'With at least 5 layers and no dilation, see that the middle half of the receptive field carries over 80% of the influence' }],
    mount(host, api) {
      const n = 64;
      const Ls = D.slider('Layers', 1, 6, 1, 3, null, draw), kS = D.slider('Filter width k', 2, 5, 1, 3, null, draw), dil = D.select('Dilation', [['none', 'none'], ['double', 'doubling: 1, 2, 4, …'], ['two', '2 in every layer']], 'none', draw), str = D.toggle('Stride 2 in layer 1', false, draw);
      const host2 = h('div'), out = D.readout();
      function draw() {
        const L = Ls.get(), k = kS.get(), mode = dil.get(), s1 = str.get() ? 2 : 1, W = 700, H = 70 + 52 * L, x0 = 26, dx = (W - 2 * x0) / (n - 1), Y = (l) => H - 46 - 52 * l;
        const ds = Array.from({ length: L }, (_, l) => (mode === 'double' ? 2 ** l : mode === 'two' ? 2 : 1)), jumps = [1]; for (let l = 0; l < L; l++) jumps.push(jumps[l] * (l === 0 ? s1 : 1));
        // dependency sets from the top down, with path counts
        const top = 32, sets = new Array(L + 1); sets[L] = new Map([[top, 1]]);
        const lo = Math.floor((k - 1) / 2);
        for (let l = L; l >= 1; l--) { const m = new Map(); sets[l].forEach((cnt, p) => { for (let j = 0; j < k; j++) { const q = p + (j - lo) * ds[l - 1] * jumps[l - 1]; m.set(q, (m.get(q) || 0) + cnt); } }); sets[l - 1] = m; }
        const s = P.svg(W, H, 'Units of the stack, with the units that the top unit depends on highlighted'), el = P.el;
        for (let l = L; l >= 1; l--) sets[l].forEach((_, p) => { for (let j = 0; j < k; j++) { const q = p + (j - lo) * ds[l - 1] * jumps[l - 1]; if (q >= 0 && q < n && p >= 0 && p < n) s.append(el('line', { x1: x0 + p * dx, y1: Y(l), x2: x0 + q * dx, y2: Y(l - 1), style: 'stroke:var(--c1);stroke-width:1;opacity:.35' })); } });
        for (let l = 0; l <= L; l++) { for (let p = 0; p < n; p += jumps[l]) { const on = sets[l].has(p); s.append(el('circle', { cx: x0 + p * dx, cy: Y(l), r: on ? 3.6 : 2, style: 'fill:' + (on ? 'var(--c1)' : 'var(--ink3)') + ';opacity:' + (on ? 1 : 0.5) })); } P.text(s, 4, Y(l) + 4, l === 0 ? 'in' : String(l), 'tk'); }
        const prof = sets[0], keys = [...prof.keys()], mn = Math.min(...keys), mx = Math.max(...keys), span = mx - mn + 1, maxC = Math.max(...prof.values()), tot = [...prof.values()].reduce((a, b) => a + b, 0);
        prof.forEach((cnt, q) => { if (q >= 0 && q < n) s.append(el('rect', { x: x0 + q * dx - dx * 0.35, y: Y(0) + 8, width: dx * 0.7, height: 30 * cnt / maxC, rx: 1, style: 'fill:var(--c0)' })); });
        host2.replaceChildren(s);
        const mean = [...prof].reduce((a, [q, c]) => a + q * c, 0) / tot, sd = Math.sqrt([...prof].reduce((a, [q, c]) => a + c * (q - mean) ** 2, 0) / tot);
        const quarter = span / 4, core = [...prof].reduce((a, [q, c]) => a + (Math.abs(q - mean) <= quarter ? c : 0), 0) / tot, holes = span - prof.size;
        out.set([['receptive field', span + ' inputs', span >= 32 ? 'good' : ''], ['inputs actually reached', String(prof.size), holes ? 'bad' : ''], ['paths to the top', String(tot)], ['effective width (std)', sd.toFixed(1)], ['influence in the middle half', Math.round(100 * core) + '%']]);
        if (span >= 32 && L <= 4) api.done('far'); if (holes > 0) api.done('holes'); if (L >= 5 && mode === 'none' && core > 0.8) api.done('core');
      }
      host.append(D.row(Ls, kS, dil, str), host2, out.el);
      draw();
    }
  });

  /* ---------- unit 14: attention as a kernel smoother ---------- */
  D.reg('smoother', {
    title: 'Attention smooths noisy data', unit: 'attention',
    blurb: 'The dots are 40 noisy readings of $\\sin 2\\pi x$: the keys are their positions and the values their heights. Every query position attends to every key with the score $-(x - x_j)^2/2h^2$. The ring sizes show the weights of the selected query, and the orange curve is the attention output everywhere.',
    missions: [{ id: 'copy', text: 'Make the bandwidth so small that the curve copies the noisy readings, with an error above 0.2' }, { id: 'best', text: 'Find a bandwidth whose error is within 10% of the best possible for these data' }, { id: 'lag', text: 'Switch on the causal mask and find the best bandwidth again: within 10% of the best causal error' }],
    mount(host, api) {
      let seed = 2, xs, ys;
      const grid = Array.from({ length: 241 }, (_, i) => i / 240), truth = (x) => Math.sin(2 * Math.PI * x);
      const hS = D.slider('Bandwidth h', -2.5, -0.4, 0.01, -0.75, (v) => Math.pow(10, v).toFixed(3), draw), qS = D.slider('Selected query', 0, 1, 0.01, 0.4, (v) => v.toFixed(2), draw), nS = D.slider('Noise', 0, 0.6, 0.01, 0.3, (v) => v.toFixed(2), () => { make(); draw(); }), causal = D.toggle('Causal mask', false, draw);
      const c = P.chart({ w: 640, h: 300, x: [0, 1], y: [-2, 2], xl: 'position x', yl: 'value', label: 'Noisy readings, the attention output, and the weights of one query' });
      const c2 = P.chart({ w: 640, h: 150, x: [0, 1], y: [0, 1], xl: 'key position', yl: 'weight', label: 'Attention weights of the selected query' }), out = D.readout();
      const make = () => { const r = D.rng(seed * 17 + 3); xs = Array.from({ length: 40 }, () => r.u()).sort((a, b) => a - b); ys = xs.map((x) => truth(x) + nS.get() * r.n()); };
      const weights = (x, hh, cz) => { let mx = -Infinity; const s = xs.map((k) => (cz && k > x ? -Infinity : -((x - k) ** 2) / (2 * hh * hh))); s.forEach((v) => { if (v > mx) mx = v; }); if (mx === -Infinity) return null; const w = s.map((v) => Math.exp(v - mx)), z = w.reduce((a, b) => a + b, 0); return w.map((v) => v / z); };
      const curve = (hh, cz) => grid.map((x) => { const w = weights(x, hh, cz); return w ? w.reduce((a, v, j) => a + v * ys[j], 0) : null; });
      const err = (f) => { let s = 0, n = 0; f.forEach((v, i) => { if (v != null) { s += (v - truth(grid[i])) ** 2; n++; } }); return Math.sqrt(s / Math.max(n, 1)); };
      let bestCache = null;
      const best = (cz) => { const key = seed + ':' + nS.get() + ':' + cz; if (bestCache && bestCache.key === key) return bestCache.v; let b = Infinity; for (let v = -2.5; v <= -0.4; v += 0.02) b = Math.min(b, err(curve(Math.pow(10, v), cz))); bestCache = { key, v: b }; return b; };
      function draw() {
        const hh = Math.pow(10, hS.get()), q = qS.get(), cz = causal.get(), f = curve(hh, cz), w = weights(q, hh, cz) || xs.map(() => 0), e = err(f), out0 = w.reduce((a, v, j) => a + v * ys[j], 0);
        c.clear().fn(truth, 'ink', 1.4, '6 4', 200).dots(xs.map((x, j) => [x, ys[j]]), 'C0', 3.2);
        xs.forEach((x, j) => { if (w[j] > 0.005) c.dots([[x, ys[j]]], 'C1', 3.5 + 22 * Math.sqrt(w[j]), true, 0.9); });
        c.line(grid.map((x, i) => [x, f[i]]).filter((p) => p[1] != null), 'C1', 2.6).vline(q, 'mute', '4 4', 'query').dots([[q, out0]], 'C1', 7);
        c2.clear(); xs.forEach((x, j) => c2.bars([[x, w[j]]], 0.012, 'C1', 0, 0.9)); c2.vline(q, 'mute', '4 4');
        const neff = 1 / w.reduce((a, v) => a + v * v, 0), b = best(cz);
        out.set([['bandwidth', hh.toFixed(3)], ['error against the true curve', e.toFixed(3), e <= 1.1 * b ? 'good' : ''], ['best possible here', b.toFixed(3)], ['keys the query really uses', isFinite(neff) ? neff.toFixed(1) : '-']]);
        if (e > 0.2 && hh < 0.02) api.done('copy'); if (!cz && e <= 1.1 * b) api.done('best'); if (cz && e <= 1.1 * b) api.done('lag');
      }
      make();
      host.append(D.row(hS, qS), D.row(nS, causal, A.btn('New data', () => { seed++; make(); draw(); }, '', 'redo')), c.svg, c2.svg, P.legend([['var(--c0)', 'keys and values', 'dot'], ['var(--c1)', 'attention output', 'line'], ['var(--ink)', 'true curve', 'line', '6 4']]), out.el);
      draw();
    }
  });

  /* ---------- unit 15: shape a Gaussian with a one-dimensional flow ---------- */
  D.reg('flow', {
    title: 'Shape a Gaussian into the data', unit: 'generative',
    blurb: 'The flow maps $z \\sim \\mathcal{N}(0, 1)$ to $x = f(z)$, a smooth increasing curve through 13 knots that you can drag up and down. The density of $x$ follows from the change of variables, $p(x) = \\varphi(z) / f\'(z)$. The bars are 600 data points from a mixture of two Gaussians.',
    missions: [{ id: 'beat', text: 'By dragging alone, explain the data better than the best single Gaussian' }, { id: 'fit', text: 'Press Fit and reach a log-likelihood within 0.03 of the true density' }, { id: 'two', text: 'Make the flow density bimodal: two peaks with a dip between them' }],
    mount(host, api) {
      const NK = 13, hh = 0.5, zk = Array.from({ length: NK }, (_, i) => -3 + hh * i), r = D.rng(5);
      const data = Array.from({ length: 600 }, () => (r.u() < 0.6 ? -1.5 + 0.5 * r.n() : 1.4 + 0.7 * r.n()));
      const truePdf = (x) => 0.6 * phi((x + 1.5) / 0.5) / 0.5 + 0.4 * phi((x - 1.4) / 0.7) / 0.7;
      const trueLL = data.reduce((a, x) => a + Math.log(truePdf(x)), 0) / data.length;
      const mu = data.reduce((a, b) => a + b, 0) / data.length, sd = Math.sqrt(data.reduce((a, b) => a + (b - mu) ** 2, 0) / data.length), gaussLL = data.reduce((a, x) => a + Math.log(phi((x - mu) / sd) / sd), 0) / data.length;
      let knots = zk.map((z) => [z, z]), fitting = false, fitIt = 0, eta = 0.05;
      // a monotone cubic through the knots: harmonic-mean slopes keep it increasing (Fritsch and Carlson)
      const slopes = (xs) => { const d = []; for (let k = 0; k < NK - 1; k++) d.push((xs[k + 1] - xs[k]) / hh); const m = [d[0]]; for (let k = 1; k < NK - 1; k++) m.push(2 / (1 / d[k - 1] + 1 / d[k])); m.push(d[NK - 2]); return m; };
      const seg = (xs, m, k, t) => { const t2 = t * t, t3 = t2 * t; return [(2 * t3 - 3 * t2 + 1) * xs[k] + (t3 - 2 * t2 + t) * hh * m[k] + (-2 * t3 + 3 * t2) * xs[k + 1] + (t3 - t2) * hh * m[k + 1], ((6 * t2 - 6 * t) * xs[k] + (3 * t2 - 4 * t + 1) * hh * m[k] + (-6 * t2 + 6 * t) * xs[k + 1] + (3 * t2 - 2 * t) * hh * m[k + 1]) / hh]; };
      const fwd = (xs, m, z) => { if (z <= zk[0]) return xs[0] + m[0] * (z - zk[0]); if (z >= zk[NK - 1]) return xs[NK - 1] + m[NK - 1] * (z - zk[NK - 1]); const k = Math.min(NK - 2, Math.floor((z - zk[0]) / hh)); return seg(xs, m, k, (z - zk[k]) / hh)[0]; };
      const inv = (xs, m, x) => { if (x < xs[0]) return [zk[0] + (x - xs[0]) / m[0], m[0]]; if (x >= xs[NK - 1]) return [zk[NK - 1] + (x - xs[NK - 1]) / m[NK - 1], m[NK - 1]]; let k = 0; while (k < NK - 2 && x >= xs[k + 1]) k++; let lo = 0, hi = 1; for (let it = 0; it < 22; it++) { const mid = (lo + hi) / 2; if (seg(xs, m, k, mid)[0] < x) lo = mid; else hi = mid; } const t = (lo + hi) / 2; return [zk[k] + hh * t, seg(xs, m, k, t)[1]]; };
      const ll = (xs) => { const m = slopes(xs); let S = 0; for (const x of data) { const [z, df] = inv(xs, m, x); S += Math.log(phi(z)) - Math.log(Math.max(df, 1e-12)); } return S / data.length; };
      const c = P.chart({ w: 420, h: 380, x: [-3.5, 3.5], y: [-5, 5], xl: 'z', yl: 'x = f(z)', label: 'The flow: an increasing map from z to x through draggable knots' });
      const c2 = P.chart({ w: 440, h: 380, x: [-5, 5], y: [0, 0.75], xl: 'x', yl: 'density', label: 'Histogram of the data and the density of the flow' }), out = D.readout();
      const fix = (i) => { for (let k = i + 1; k < NK; k++) knots[k][1] = Math.max(knots[k][1], knots[k - 1][1] + 0.03); for (let k = i - 1; k >= 0; k--) knots[k][1] = Math.min(knots[k][1], knots[k + 1][1] - 0.03); knots.forEach((p, k) => { p[0] = zk[k]; }); };
      const bins = Array.from({ length: 40 }, (_, i) => -5 + 0.25 * i), hist = bins.map((b) => data.filter((x) => x >= b && x < b + 0.25).length / data.length / 0.25);
      function draw(dragged) {
        const xsK = knots.map((p) => p[1]), m = slopes(xsK), L = ll(xsK);
        const zs = Array.from({ length: 141 }, (_, i) => -3.5 + 0.05 * i);
        c.clear().line([[-3.5, -3.5], [3.5, 3.5]], 'mute', 1, '4 4').band(zs.map((z) => [z, -5]), zs.map((z) => [z, -5 + 2.2 * phi(z)]), 'C0', 0.35).line(zs.map((z) => [z, A.clamp(fwd(xsK, m, z), -5.5, 5.5)]), 'C1', 2.6).dots(knots, 'C1', 6);
        c2.clear(); hist.forEach((v, i) => c2.bars([[bins[i] + 0.125, v]], 0.23, 'C0', 0.5, 0.45));
        const xg = Array.from({ length: 401 }, (_, i) => -5 + 0.025 * i), dg = xg.map((x) => { const [z, df] = inv(xsK, m, x); return phi(z) / Math.max(df, 1e-9); });
        c2.line(xg.map((x, i) => [x, Math.min(0.74, dg[i])]), 'C1', 2.4).fn((x) => Math.min(0.74, truePdf(x)), 'ink', 1.4, '6 4', 300);
        const peaks = []; for (let i = 2; i < 399; i++) if (dg[i] > dg[i - 1] && dg[i] >= dg[i + 1] && dg[i] > 0.04) peaks.push(i);
        let bimodal = false; if (peaks.length >= 2) { const a = peaks[0], b = peaks[peaks.length - 1], dip = Math.min(...dg.slice(a, b + 1)); bimodal = dip < 0.7 * Math.min(dg[a], dg[b]) && xg[b] - xg[a] > 1; }
        out.set([['log-likelihood per point', L.toFixed(3), L > gaussLL ? 'good' : ''], ['best single Gaussian', gaussLL.toFixed(3)], ['true density', trueLL.toFixed(3)], ['fit steps', String(fitIt)]]);
        if (dragged && !fitIt && L > gaussLL) api.done('beat'); if (fitIt > 0 && L > trueLL - 0.03) api.done('fit'); if (bimodal) api.done('two');
      }
      D.draggable(c, knots, (i) => { if (i >= 0) { knots[i][0] = zk[i]; fix(i); } draw(true); }, { box: [-3.5, 3.5, -5, 5] });
      // gradient ascent on the log-likelihood, with the knots written as a start and log increments so that they stay ordered;
      // the step grows after a success and halves after a failure, so the likelihood never drops
      const params = () => [knots[0][1]].concat(knots.slice(1).map((p, k) => Math.log(Math.max(1e-3, p[1] - knots[k][1])))), toX = (th) => { const o = [th[0]]; for (let k = 1; k < NK; k++) o.push(o[k - 1] + Math.exp(th[k])); return o; };
      const loop = D.loop(() => {
        if (!fitting) return false;
        for (let rep = 0; rep < 2; rep++) {
          const th = params(), L0 = ll(toX(th)), g = th.map((_, i) => { const a = th.slice(), b = th.slice(); a[i] += 1e-5; b[i] -= 1e-5; return (ll(toX(a)) - ll(toX(b))) / 2e-5; }), trial = th.map((v, i) => v + eta * g[i]);
          if (ll(toX(trial)) > L0) { toX(trial).forEach((x, k) => { knots[k][1] = x; }); eta = Math.min(eta * 1.3, 10); } else eta *= 0.5;
          fitIt++;
        }
        draw(false); if (fitIt >= 160) { fitting = false; fitB.textContent = 'Fit by maximum likelihood'; return false; } return true;
      });
      const fitB = A.btn('Fit by maximum likelihood', () => { fitting = !fitting; fitB.textContent = fitting ? 'Pause' : 'Fit by maximum likelihood'; if (fitting) { if (fitIt >= 160) fitIt = 0; loop.start(); } }, 'pri', 'play');
      host.append(D.row(fitB, A.btn('Reset to the identity', () => { fitting = false; fitIt = 0; eta = 0.05; knots.forEach((p, k) => { p[0] = zk[k]; p[1] = zk[k]; }); fitB.textContent = 'Fit by maximum likelihood'; draw(false); }, '', 'redo')), h('div', { class: 'demo-cols' }, h('div', null, c.svg, P.legend([['var(--c1)', 'the map f', 'line'], ['var(--c0)', 'density of z', 'box']])), h('div', null, c2.svg, P.legend([['var(--c0)', 'data', 'box'], ['var(--c1)', 'flow density', 'line'], ['var(--ink)', 'true density', 'line', '6 4']]))), out.el);
      draw(false);
    }
  });
})();
