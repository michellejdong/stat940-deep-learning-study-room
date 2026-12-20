/* Demos for the Frontier world. */
(() => {
  'use strict';
  const A = window.App, h = A.h, D = window.Demos, P = window.Plot, LA = window.LA;

  /* ---------- unit 16: message passing on a small graph ---------- */
  D.reg('msgpass', {
    title: 'Messages spreading through a graph', unit: 'symmetry',
    blurb: 'One node starts with the value 1 and the rest with 0. Each round, every node replaces its value by the mean over itself and its neighbors. Click a node to make it the source.',
    missions: [{ id: 'center', text: 'Pick a source from which every node is reached within 4 rounds' }, { id: 'far', text: 'Pick a source that needs 7 rounds to reach every node' }, { id: 'smooth', text: 'Keep passing messages until all values agree to within 0.02' }],
    mount(host, api) {
      const hex = (k) => [250 + 95 * Math.cos(Math.PI / 3 * k + Math.PI / 6), 170 + 95 * Math.sin(Math.PI / 3 * k + Math.PI / 6)], pos = [0, 1, 2, 3, 4, 5].map(hex).concat([[430, 215], [520, 215], [70, 125], [70, 30]]);
      pos[6] = [hex(0)[0] + 95, hex(0)[1]]; pos[7] = [hex(0)[0] + 190, hex(0)[1]]; pos[8] = [hex(3)[0] - 95, hex(3)[1]]; pos[9] = [hex(3)[0] - 190, hex(3)[1]];
      const E = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [0, 6], [6, 7], [3, 8], [8, 9]], n = 10, nb = Array.from({ length: n }, (_, i) => [i]); E.forEach(([a, b]) => { nb[a].push(b); nb[b].push(a); });
      const s = P.svg(600, 340, 'A graph of ten nodes colored by their current value'), out = D.readout(); let x, src = 6, rounds, reachedAt;
      function reset(k) { src = k; x = new Array(n).fill(0); x[src] = 1; rounds = 0; reachedAt = null; draw(); }
      function step() { x = nb.map((list) => list.reduce((t, j) => t + x[j], 0) / list.length); rounds++; if (reachedAt == null && x.every((v) => v > 1e-12)) { reachedAt = rounds; if (reachedAt <= 4) api.done('center'); if (reachedAt === 7) api.done('far'); } if (Math.max(...x) - Math.min(...x) < 0.02) api.done('smooth'); draw(); }
      function draw() {
        s.replaceChildren(); const top = Math.max(...x);
        E.forEach(([a, b]) => s.append(P.el('line', { x1: pos[a][0], y1: pos[a][1], x2: pos[b][0], y2: pos[b][1], style: 'stroke:var(--line2);stroke-width:3' })));
        pos.forEach((p, i) => { const t = x[i] > 1e-12 ? 0.15 + 0.85 * Math.sqrt(x[i] / top) : 0, g = P.el('g', { style: 'cursor:pointer', tabindex: 0, role: 'button', 'aria-label': 'Node ' + (i + 1) + ', value ' + x[i].toFixed(2) + '. Make it the source.' }); g.append(P.el('circle', { cx: p[0], cy: p[1], r: 24, style: 'fill:' + (x[i] > 1e-12 ? A.viridis(t) : 'var(--surface2)') + ';stroke:' + (i === src ? 'var(--ink)' : 'var(--line2)') + ';stroke-width:' + (i === src ? 4 : 2) }), P.el('text', { x: p[0], y: p[1] + 5, class: 'nl mid', style: 'fill:' + (x[i] > 1e-12 && t < 0.6 ? '#fff' : '#1a1733') + ';pointer-events:none' }, x[i] > 1e-12 ? x[i].toFixed(2) : '0')); g.addEventListener('click', () => { run.stop(); reset(i); }); g.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); run.stop(); reset(i); } }); s.append(g); });
        out.set([['rounds', String(rounds)], ['nodes reached', x.filter((v) => v > 1e-12).length + ' of ' + n], ['all reached after', reachedAt == null ? 'not yet' : reachedAt + ' rounds'], ['largest minus smallest value', (Math.max(...x) - Math.min(...x)).toFixed(3)]]);
      }
      let tick = 0; const run = D.loop(() => { if (tick++ % 10 === 0) step(); return Math.max(...x) - Math.min(...x) >= 0.02 && rounds < 300; });
      host.append(D.row(A.btn('One round', () => { run.stop(); step(); }, 'pri'), A.btn('Keep going', () => run.start(), '', 'play'), A.btn('Start over', () => { run.stop(); reset(src); }, 'ghost', 'redo')), h('div', { style: { maxWidth: '640px' } }, s), out.el); reset(6);
    }
  });

  /* ---------- unit 17: a vector field learned from trajectories ---------- */
  D.reg('node', {
    title: 'A vector field learned from a few trajectories', unit: 'neuralode',
    blurb: 'The gray curves are recordings of a Van der Pol oscillator, $\\ddot x = (1 - x^2)\\dot x - x$. A model with random tanh features is fitted to their derivatives. Drag the dot to launch a new trajectory: the dashed curve is the true motion and the blue curve is what the learned field predicts. The orange tint marks where the learned field is wrong.',
    missions: [{ id: 'inside', text: 'Start on top of the recordings and get the prediction error below 0.05' }, { id: 'outside', text: 'Keep that model and drag the start to where nothing was recorded, until the error exceeds 1' }, { id: 'cover', text: 'Fix it with data: widen the recordings until a start at least 3.3 from the origin lies on one of them and is predicted with error below 0.1' }],
    mount(host, api) {
      const L = 3.6, dt = 0.02, f = (x) => [x[1], (1 - x[0] * x[0]) * x[1] - x[0]];
      const flow = (g, x0, n) => { let x = x0.slice(); const out = [x]; for (let i = 0; i < n; i++) { const k1 = g(x), k2 = g([x[0] + dt / 2 * k1[0], x[1] + dt / 2 * k1[1]]), k3 = g([x[0] + dt / 2 * k2[0], x[1] + dt / 2 * k2[1]]), k4 = g([x[0] + dt * k3[0], x[1] + dt * k3[1]]); x = [x[0] + dt / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]), x[1] + dt / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1])]; if (!(Math.abs(x[0]) < 12 && Math.abs(x[1]) < 12)) break; out.push(x); } return out; };
      const rf = D.rng(99), Aw = Array.from({ length: 100 }, () => [0.6 * rf.n(), 0.6 * rf.n()]), bw = Aw.map(() => 4 * rf.u() - 2);
      let m = 40, C = null, X = [], trajs = [], seed = 1, tint = null;
      const phi = (x) => { const o = new Array(m + 3); for (let j = 0; j < m; j++) o[j] = Math.tanh(Aw[j][0] * x[0] + Aw[j][1] * x[1] + bw[j]); o[m] = x[0]; o[m + 1] = x[1]; o[m + 2] = 1; return o; };
      const model = (x) => { const p = phi(x); let a = 0, b = 0; for (let j = 0; j < p.length; j++) { a += p[j] * C[j][0]; b += p[j] * C[j][1]; } return [a, b]; };
      const near = (x) => { let best = 1e9; for (let i = 0; i < X.length; i += 3) { const d = Math.hypot(X[i][0] - x[0], X[i][1] - x[1]); if (d < best) best = d; } return best; };
      const c = P.chart({ w: 470, h: 450, x: [-L, L], y: [-L, L], xl: 'position x', yl: 'velocity', label: 'Phase plane with the recorded trajectories, the true path and the predicted path from the chosen start' });
      const c2 = P.chart({ w: 470, h: 250, x: [0, 10], y: [-3.6, 3.6], xl: 'time', yl: 'position x', label: 'Position against time for the true and the predicted trajectory' });
      const pts = [[1.2, 0.6]], out = D.readout();
      const feat = D.slider('Features in the model', 5, 80, 5, 40, null, fit), ntr = D.slider('Recorded trajectories', 1, 8, 1, 5, null, fit), spread = D.slider('Spread of their starting points', 1, 3.4, 0.2, 2, (v) => v.toFixed(1), fit), showTint = D.toggle('Show where the learned field is wrong', true, draw);
      function fit() {
        m = feat.get(); const r = D.rng(seed * 7 + 3), s = spread.get(), Y = []; X = []; trajs = [];
        for (let k = 0; k < ntr.get(); k++) {
          const tr = flow(f, [s * (2 * r.u() - 1), s * (2 * r.u() - 1)], 300).map((p) => [p[0] + 0.005 * r.n(), p[1] + 0.005 * r.n()]); trajs.push(tr);
          for (let i = 1; i < tr.length - 1; i++) { X.push(tr[i]); Y.push([(tr[i + 1][0] - tr[i - 1][0]) / (2 * dt), (tr[i + 1][1] - tr[i - 1][1]) / (2 * dt)]); }
        }
        C = LA.lstsq(X.map(phi), Y, 1e-6);
        const n = 44, cv = document.createElement('canvas'); cv.width = n; cv.height = n; const g = cv.getContext('2d'), im = g.createImageData(n, n);
        for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = [-L + 2 * L * (j + 0.5) / n, L - 2 * L * (i + 0.5) / n], a = f(x), b = model(x), rel = Math.hypot(a[0] - b[0], a[1] - b[1]) / (Math.hypot(a[0], a[1]) + 1), q = 4 * (i * n + j); im.data[q] = 244; im.data[q + 1] = 114; im.data[q + 2] = 48; im.data[q + 3] = Math.round(150 * A.clamp(rel / 0.5, 0, 1)); }
        g.putImageData(im, 0, 0); tint = cv.toDataURL(); draw();
      }
      function draw() {
        const x0 = pts[0], tru = flow(f, x0, 500), mod = flow(model, x0, 500), gone = mod.length < tru.length, n = Math.min(tru.length, mod.length); let s = 0;
        for (let i = 0; i < n; i++) s += (tru[i][0] - mod[i][0]) ** 2 + (tru[i][1] - mod[i][1]) ** 2;
        const err = gone ? Infinity : Math.sqrt(s / n / 2), d = near(x0), rad = Math.hypot(x0[0], x0[1]);
        c.clear(); if (showTint.get() && tint) c.image(tint, [-L, L, -L, L], true);
        trajs.forEach((tr) => c.line(tr, 'mute', 1.3)); c.line(mod, 'C0', 3.2).line(tru, 'ink', 1.6, '5 5').dots(pts, 'C0', 8);
        c2.clear().line(mod.map((p, i) => [i * dt, p[0]]), 'C0', 3.2).line(tru.map((p, i) => [i * dt, p[0]]), 'ink', 1.6, '5 5');
        out.set([['prediction error over 10 time units', gone ? 'the prediction runs away' : err.toFixed(3), err < 0.05 ? 'good' : err > 1 ? 'bad' : ''], ['distance from the start to the nearest recording', d.toFixed(2), d > 1 ? 'bad' : ''], ['start is this far from the origin', rad.toFixed(2)], ['derivative samples used', String(X.length)]]);
        if (d < 0.3 && err < 0.05) api.done('inside'); if (d > 1 && err > 1) api.done('outside'); if (spread.get() > 2.05 && rad >= 3.3 && d < 0.3 && err < 0.1) api.done('cover');
      }
      D.draggable(c, pts, draw, { box: [-L, L, -L, L] });
      host.append(D.row(feat, ntr, spread, A.btn('New recordings', () => { seed++; fit(); }, '', 'redo')), D.row(showTint), h('div', { class: 'demo-cols' }, h('div', null, c.svg, P.legend([['var(--ink3)', 'recorded trajectories', 'line'], ['var(--ink)', 'true path', 'line', '6 4'], ['var(--c0)', 'predicted path', 'line'], ['rgba(244,114,48,.6)', 'learned field off by half or more', 'box']])), h('div', null, c2.svg, out.el)));
      fit();
    }
  });

  /* ---------- unit 18: sparse regression on predators and prey ---------- */
  D.reg('sindy', {
    title: 'Find the predator-prey equations', unit: 'discovery',
    blurb: 'Prey $x$ and predators $y$ follow $\\dot x = 1.1x - 0.4xy$ and $\\dot y = 0.1xy - 0.4y$. The method sees only noisy measurements. It estimates the derivatives, regresses them on six candidate terms and zeroes every coefficient smaller than the threshold. The table shows what it finds.',
    missions: [{ id: 'clean', text: 'With noise at 2% or less, raise the threshold until exactly the four true terms survive' }, { id: 'kill', text: 'Raise the threshold further, until a true term is thrown out' }, { id: 'rescue', text: 'Set the noise to 20% and still recover exactly the four true terms. Smoothing helps.' }],
    mount(host, api) {
      const Pm = [1.1, 0.4, 0.1, 0.4], f = (s) => [Pm[0] * s[0] - Pm[1] * s[0] * s[1], Pm[2] * s[0] * s[1] - Pm[3] * s[1]], dt = 0.02, N = 1500, names = ['1', 'x', 'y', 'x²', 'xy', 'y²'], TRUE = [[0, 0], [1.1, 0], [0, -0.4], [0, 0], [-0.4, 0.1], [0, 0]];
      const rk = (g, s0, n, hh) => { let s = s0.slice(); const out = [s]; for (let i = 0; i < n; i++) { const k1 = g(s), k2 = g([s[0] + hh / 2 * k1[0], s[1] + hh / 2 * k1[1]]), k3 = g([s[0] + hh / 2 * k2[0], s[1] + hh / 2 * k2[1]]), k4 = g([s[0] + hh * k3[0], s[1] + hh * k3[1]]); s = [s[0] + hh / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]), s[1] + hh / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1])]; if (!(Math.abs(s[0]) < 1e3 && Math.abs(s[1]) < 1e3)) break; out.push(s); } return out; };
      const clean = rk(f, [10, 5], N, dt), slow = rk(f, [10, 5], 600, 0.05), sd = [0, 1].map((j) => { const m = clean.reduce((t, q) => t + q[j], 0) / clean.length; return Math.sqrt(clean.reduce((t, q) => t + (q[j] - m) ** 2, 0) / clean.length); });
      const lib = (s) => [1, s[0], s[1], s[0] * s[0], s[0] * s[1], s[1] * s[1]], trueDx = clean.map((q, i) => [i * dt, f(q)[0]]);
      const stlsq = (Th, dX, lam) => { const Xi = LA.lstsq(Th, dX, 1e-10); for (let it = 0; it < 10; it++) for (let j = 0; j < 2; j++) { const keep = []; for (let i = 0; i < 6; i++) { if (Math.abs(Xi[i][j]) >= lam) keep.push(i); else Xi[i][j] = 0; } if (!keep.length) continue; const w = LA.lstsq(Th.map((r) => keep.map((i) => r[i])), dX.map((r) => r[j]), 1e-10); keep.forEach((i, a) => { Xi[i][j] = w[a]; }); } return Xi; };
      const c1 = P.chart({ w: 470, h: 230, x: [0, 30], y: [-13, 10], xl: 'time', yl: 'rate of change of the prey', label: 'The estimated derivative of the prey population against the true one' });
      const c2 = P.chart({ w: 470, h: 300, x: [0, 15], y: [0, 7.5], xl: 'prey x', yl: 'predators y', label: 'Measured states, the true cycle and the cycle of the discovered equations' });
      const table = h('div', { class: 'tablewrap' }), out = D.readout(); let seed = 1;
      const noise = D.slider('Measurement noise', 0, 20, 1, 2, (v) => v + '%', draw), lam = D.slider('Threshold', 0, 0.2, 0.005, 0, (v) => v.toFixed(3), draw), win = D.slider('Smoothing window', 1, 61, 2, 1, (v) => (v === 1 ? 'off' : v + ' samples'), draw);
      function draw() {
        const r = D.rng(seed * 13 + 1), nz = noise.get() / 100, data = clean.map((q) => [q[0] + nz * sd[0] * r.n(), q[1] + nz * sd[1] * r.n()]), k = (win.get() - 1) / 2, S = [], dS = [], T = [];
        if (k === 0) { for (let i = 1; i < data.length - 1; i++) { S.push(data[i]); T.push(i * dt); dS.push([(data[i + 1][0] - data[i - 1][0]) / (2 * dt), (data[i + 1][1] - data[i - 1][1]) / (2 * dt)]); } }
        else { const den = (2 * k + 3) * (2 * k + 1) * (2 * k - 1), s2 = k * (k + 1) * (2 * k + 1) / 3; for (let i = k; i < data.length - k; i++) { const v = [0, 0], d = [0, 0]; for (let j = -k; j <= k; j++) { const cf = (3 * (3 * k * k + 3 * k - 1) - 15 * j * j) / den; v[0] += cf * data[i + j][0]; v[1] += cf * data[i + j][1]; d[0] += j * data[i + j][0]; d[1] += j * data[i + j][1]; } S.push(v); T.push(i * dt); dS.push([d[0] / (s2 * dt), d[1] / (s2 * dt)]); } }
        const Xi = stlsq(S.map(lib), dS, lam.get()); let terms = 0, extra = 0, lost = 0, cerr = 0;
        for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) { const a = Xi[i][j] !== 0, b = TRUE[i][j] !== 0; if (a) terms++; if (a && !b) extra++; if (!a && b) lost++; cerr = Math.max(cerr, Math.abs(Xi[i][j] - TRUE[i][j])); }
        const model = (s) => { const q = lib(s); let a = 0, b = 0; for (let i = 0; i < 6; i++) { a += q[i] * Xi[i][0]; b += q[i] * Xi[i][1]; } return [a, b]; }, sim = rk(model, [10, 5], 600, 0.05), gone = sim.length < slow.length; let e2 = 0;
        if (!gone) sim.forEach((q, i) => { e2 += ((q[0] - slow[i][0]) / sd[0]) ** 2 + ((q[1] - slow[i][1]) / sd[1]) ** 2; });
        const terr = gone ? Infinity : Math.sqrt(e2 / sim.length / 2);
        c1.clear().line(dS.map((d, i) => [T[i], A.clamp(d[0], -40, 40)]), 'C1', 1.2).line(trueDx, 'ink', 1.8, '6 4');
        c2.clear().dots(data.filter((q, i) => i % 5 === 0), 'mute', 1.8, false, 0.55).line(sim, 'C0', 2.8).line(clean, 'ink', 1.6, '5 5');
        const cell = (i, j) => { const a = Xi[i][j], b = TRUE[i][j]; return h('td', { class: a !== 0 && b !== 0 ? 'hit' : a !== 0 || b !== 0 ? 'off' : 'nil' }, a === 0 ? (b !== 0 ? 'removed' : '0') : (a > 0 ? '+' : '−') + Math.abs(a).toFixed(3)); }, tru = (v) => h('td', { class: 'nil' }, v === 0 ? '0' : (v > 0 ? '+' : '−') + Math.abs(v).toFixed(1));
        table.replaceChildren(h('table', { class: 'coef' }, h('thead', null, h('tr', null, h('th', null, 'term'), h('th', null, 'found in dx/dt'), h('th', null, 'true'), h('th', null, 'found in dy/dt'), h('th', null, 'true'))), h('tbody', null, names.map((nm, i) => h('tr', null, h('th', { scope: 'row' }, nm), cell(i, 0), tru(TRUE[i][0]), cell(i, 1), tru(TRUE[i][1]))))));
        out.set([['terms in the discovered model', terms + ' (the true law has 4)', terms === 4 && !extra ? 'good' : ''], ['wrong terms kept', String(extra), extra ? 'bad' : ''], ['true terms removed', String(lost), lost ? 'bad' : ''], ['largest coefficient error', cerr.toFixed(3)], ['error of the simulated cycle', gone ? 'the model runs away' : terr.toFixed(3), terr > 0.5 ? 'bad' : terr < 0.1 ? 'good' : '']]);
        const right = !extra && !lost; if (right && noise.get() <= 2 && lam.get() > 0) api.done('clean'); if (lost && lam.get() >= 0.1) api.done('kill'); if (right && noise.get() >= 20) api.done('rescue');
      }
      host.append(D.row(noise, lam, win, A.btn('New measurements', () => { seed++; draw(); }, '', 'redo')), h('div', { class: 'demo-cols' }, h('div', null, c1.svg, P.legend([['var(--c1)', 'derivative estimated from the data', 'line'], ['var(--ink)', 'true derivative', 'line', '6 4']]), c2.svg, P.legend([['var(--ink3)', 'measurements', 'dot'], ['var(--ink)', 'true cycle', 'line', '5 5'], ['var(--c0)', 'cycle of the discovered equations', 'line']])), h('div', null, table, out.el)));
      draw();
    }
  });

  /* ---------- unit 19: a Fourier layer learns its multipliers ---------- */
  D.reg('operator', {
    title: 'Which wavenumbers did the training set cover?', unit: 'operator',
    blurb: 'The unknown operator carries a profile one unit to the right and diffuses it a little. A Fourier layer learns one multiplier per wavenumber from a few solved examples whose inputs contain wavenumbers up to a limit you choose. Then it meets a test profile it has never seen.',
    missions: [{ id: 'cover', text: 'Raise the highest wavenumber in the training inputs until the top hat is predicted with error below 2%' }, { id: 'fine', text: 'Keep that model and evaluate it on a grid of 256 points, with the error still below 2%' }, { id: 'one', text: 'Train on a single input function and still predict the top hat with error below 5%' }],
    mount(host, api) {
      const nu = 0.01, cs = 1, n = 64, TAU = 2 * Math.PI, half = n / 2;
      const dft = (u, kmax) => { const m = u.length, re = [], im = []; for (let k = 0; k <= kmax; k++) { let a = 0, b = 0; for (let j = 0; j < m; j++) { const ph = TAU * k * j / m; a += u[j] * Math.cos(ph); b -= u[j] * Math.sin(ph); } re.push(a / m); im.push(b / m); } return { re, im }; };
      const synth = (F, m, mult) => { const o = new Array(m).fill(0); for (let k = 0; k < F.re.length; k++) { const a = F.re[k] * mult.re[k] - F.im[k] * mult.im[k], b = F.re[k] * mult.im[k] + F.im[k] * mult.re[k], w = k === 0 || 2 * k === m ? 1 : 2; for (let j = 0; j < m; j++) { const ph = TAU * k * j / m; o[j] += w * (a * Math.cos(ph) - b * Math.sin(ph)); } } return o; };
      const exact = (kmax) => { const re = [], im = []; for (let k = 0; k <= kmax; k++) { const d = Math.exp(-nu * k * k); re.push(d * Math.cos(cs * k)); im.push(-d * Math.sin(cs * k)); } return { re, im }; };
      const shapes = { hat: (x) => (x > 1.2 && x < 2.6 ? 1 : 0), bump: (x) => Math.exp(-((x - 2) ** 2) / (2 * 0.35 ** 2)), two: (x) => Math.exp(-((x - 1.5) ** 2) / 0.08) - 0.6 * Math.exp(-((x - 4) ** 2) / 0.5) };
      let seed = 1, R = null;
      const nf = D.slider('Solved examples', 1, 10, 1, 5, null, fit), kt = D.slider('Highest wavenumber in their inputs', 1, 24, 1, 4, null, fit), shape = D.select('Test profile', [['hat', 'Top hat'], ['bump', 'Smooth bump'], ['two', 'Two bumps']], 'hat', draw), grid = D.select('Test grid', [['64', '64 points'], ['128', '128 points'], ['256', '256 points']], '64', draw);
      const c1 = P.chart({ w: 470, h: 300, x: [0, TAU], y: [-0.8, 1.35], xl: 'x', yl: 'profile', label: 'The test profile, the exact result of the operator and the prediction of the learned multipliers' });
      const c2 = P.chart({ w: 470, h: 300, x: [-0.5, 24.5], y: [0, 1.15], xl: 'wavenumber k', yl: 'size of the multiplier', label: 'Learned and exact multiplier for each wavenumber' }), out = D.readout();
      function fit() {
        const r = D.rng(seed * 17 + 5), K = kt.get(), num = { re: new Array(half + 1).fill(0), im: new Array(half + 1).fill(0) }, den = new Array(half + 1).fill(0), ex = exact(half);
        for (let q = 0; q < nf.get(); q++) {
          const u = new Array(n).fill(r.n()); for (let k = 1; k <= K; k++) { const a = r.n() / Math.sqrt(k), b = r.n() / Math.sqrt(k); for (let j = 0; j < n; j++) { const x = TAU * j / n; u[j] += a * Math.cos(k * x) + b * Math.sin(k * x); } }
          const F = dft(u, half), v = synth(F, n, ex), rms = Math.sqrt(v.reduce((t, w) => t + w * w, 0) / n); for (let j = 0; j < n; j++) v[j] += 0.01 * rms * r.n();
          const G = dft(v, half); for (let k = 0; k <= half; k++) { num.re[k] += F.re[k] * G.re[k] + F.im[k] * G.im[k]; num.im[k] += F.re[k] * G.im[k] - F.im[k] * G.re[k]; den[k] += F.re[k] ** 2 + F.im[k] ** 2; }
        }
        R = { re: num.re.map((v, k) => v / (den[k] + 1e-4)), im: num.im.map((v, k) => v / (den[k] + 1e-4)) }; draw();
      }
      function draw() {
        const m = +grid.get(), K = kt.get(), xs = Array.from({ length: m }, (_, j) => TAU * j / m), u = xs.map(shapes[shape.get()]), truth = synth(dft(u, m / 2), m, exact(m / 2)), Fl = dft(u, half - 1), pred = synth(Fl, m, R);
        let a = 0, b = 0; for (let j = 0; j < m; j++) { a += (pred[j] - truth[j]) ** 2; b += truth[j] ** 2; } const err = 100 * Math.sqrt(a / b), wrap = (v) => xs.map((x, j) => [x, v[j]]).concat([[TAU, v[0]]]);
        c1.clear().line(wrap(u), 'mute', 1.4).line(wrap(pred), 'C0', 3).line(wrap(truth), 'ink', 1.6, '5 5');
        c2.clear(); if (K < 24) c2.band([[K + 0.5, 0], [24.5, 0]], [[K + 0.5, 1.15], [24.5, 1.15]], 'mute', 0.13).label(Math.min(K + 0.9, 15.5), 1.06, 'never seen in training');
        c2.line(Array.from({ length: 25 }, (_, k) => [k, Math.exp(-nu * k * k)]), 'ink', 1.6, '5 5').dots(Array.from({ length: 25 }, (_, k) => [k, Math.hypot(R.re[k], R.im[k])]), 'C0', 4.5);
        out.set([['error on this test profile', err.toFixed(1) + '%', err < 2 ? 'good' : err > 10 ? 'bad' : ''], ['multipliers backed by data', (K + 1) + ' of 32'], ['test grid', m + ' points']]);
        if (shape.get() === 'hat') { if (err < 2) api.done('cover'); if (err < 2 && m === 256) api.done('fine'); if (err < 5 && nf.get() === 1) api.done('one'); }
      }
      host.append(D.row(nf, kt, A.btn('New examples', () => { seed++; fit(); }, '', 'redo')), D.row(shape, grid), h('div', { class: 'demo-cols' }, h('div', null, c1.svg, P.legend([['var(--ink3)', 'test profile', 'line'], ['var(--ink)', 'exact result', 'line', '5 5'], ['var(--c0)', 'prediction', 'line']])), h('div', null, c2.svg, P.legend([['var(--c0)', 'learned multiplier', 'dot'], ['var(--ink)', 'exact multiplier', 'line', '5 5']]))), out.el);
      fit();
    }
  });

  /* ---------- unit 20: inference by simulation alone ---------- */
  D.reg('abc', {
    title: 'Keep the simulations that match', unit: 'uq',
    blurb: 'Twenty decay times were measured. Decay rates are drawn from the prior, an experiment is simulated for each, and a rate is kept when the summary of its simulation lands within the tolerance of the measured summary. The bars show the kept rates. The dashed curve is the exact posterior, which is known for this problem.',
    missions: [{ id: 'prior', text: 'Loosen the tolerance until more than 80% of the simulations are kept, and watch the answer fall back to the prior' }, { id: 'match', text: 'With the mean decay time as summary, match the exact posterior: mean within 2% and width within 6%, with at least 300 rates kept' }, { id: 'lossy', text: 'Switch the summary to the longest decay time, with tolerance 0.05 or less: the answer stays at least 20% wider than the exact posterior' }],
    mount(host, api) {
      const n = 20, a0 = 2, b0 = 1, kinds = ['mean', 'median', 'max', 'first'], summ = (t) => { const s = t.slice().sort((p, q) => p - q); return [t.reduce((u, v) => u + v, 0) / n, (s[n / 2 - 1] + s[n / 2]) / 2, s[n - 1], t[0]]; };
      let seed = 1, cache = null, obs = null, post = null;
      const tol = D.slider('Tolerance ε', -2, 0.3, 0.02, -0.3, (v) => Math.pow(10, v).toFixed(v < -1 ? 3 : 2), draw), ns = D.slider('Simulations', 2000, 40000, 2000, 10000, (v) => v.toLocaleString('en-US'), draw), kind = D.select('Summary of an experiment', [['mean', 'Mean decay time'], ['median', 'Median decay time'], ['max', 'Longest decay time'], ['first', 'First decay time only']], 'mean', draw);
      const c = P.chart({ w: 640, h: 330, x: [0, 6], y: [0, 1.5], xl: 'decay rate', yl: 'probability density', label: 'Histogram of the kept decay rates with the exact posterior and the prior' }), out = D.readout();
      function simulate() {
        const N = ns.get(), key = seed + ':' + N; if (cache && cache.key === key) return cache;
        const r0 = D.rng(seed * 31 + 7), times = Array.from({ length: n }, () => -Math.log(1 - r0.u()) / 1.5); obs = summ(times);
        const sum = times.reduce((u, v) => u + v, 0), ap = a0 + n, bp = b0 + sum; let lg = 0; for (let i = 2; i < ap; i++) lg += Math.log(i);
        post = { mean: ap / bp, sd: Math.sqrt(ap) / bp, pdf: (x) => Math.exp(ap * Math.log(bp) + (ap - 1) * Math.log(x) - bp * x - lg) };
        const r = D.rng(seed * 977 + 13), rate = new Float64Array(N), S = kinds.map(() => new Float64Array(N)), t = new Array(n);
        for (let i = 0; i < N; i++) { const lam = -Math.log(1 - r.u()) - Math.log(1 - r.u()); rate[i] = lam; for (let j = 0; j < n; j++) t[j] = -Math.log(1 - r.u()) / lam; const q = summ(t); for (let k = 0; k < 4; k++) S[k][i] = q[k]; }
        cache = { key, N, rate, S }; return cache;
      }
      function draw() {
        const sim = simulate(), k = kinds.indexOf(kind.get()), eps = Math.pow(10, tol.get()), S = sim.S[k], target = obs[k], bins = new Array(48).fill(0); let cnt = 0, m1 = 0, m2 = 0;
        for (let i = 0; i < sim.N; i++) if (Math.abs(S[i] - target) < eps) { const v = sim.rate[i]; cnt++; m1 += v; m2 += v * v; if (v < 6) bins[Math.floor(v * 8)]++; }
        const mean = cnt ? m1 / cnt : NaN, sd = cnt > 1 ? Math.sqrt(Math.max(0, m2 / cnt - mean * mean)) : NaN, frac = cnt / sim.N, ratio = sd / post.sd;
        c.clear(); if (cnt) c.bars(bins.map((v, i) => [(i + 0.5) / 8, Math.min(1.5, v / cnt * 8)]), 1 / 8, 'C0', 0.5, 0.75);
        c.fn((x) => x * Math.exp(-x), 'mute', 1.6, '2 4').fn((x) => (x > 0.02 ? post.pdf(x) : 0), 'ink', 2, '6 4', 300).vline(1.5, 'C1', '', 'rate behind the data');
        out.set([['rates kept', cnt.toLocaleString('en-US') + ' of ' + sim.N.toLocaleString('en-US') + ' (' + (100 * frac).toFixed(frac < 0.1 ? 1 : 0) + '%)', cnt < 50 ? 'bad' : ''], ['kept rates: mean and width', cnt > 1 ? mean.toFixed(3) + ' and ' + sd.toFixed(3) : 'too few'], ['exact posterior: mean and width', post.mean.toFixed(3) + ' and ' + post.sd.toFixed(3)], ['width compared with the exact one', cnt > 1 ? ratio.toFixed(2) + ' times' : 'too few', ratio < 1.06 && ratio > 0.94 ? 'good' : ratio > 1.5 ? 'bad' : '']]);
        if (frac > 0.8) api.done('prior'); if (kind.get() === 'mean' && cnt >= 300 && Math.abs(mean / post.mean - 1) < 0.02 && Math.abs(ratio - 1) < 0.06) api.done('match'); if (kind.get() === 'max' && eps <= 0.0501 && cnt >= 30 && ratio > 1.2) api.done('lossy');
      }
      host.append(D.row(tol, ns, kind, A.btn('New experiment', () => { seed++; draw(); }, '', 'redo')), h('div', { style: { maxWidth: '760px' } }, c.svg, P.legend([['var(--c0)', 'kept rates', 'box'], ['var(--ink)', 'exact posterior', 'line', '6 4'], ['var(--ink3)', 'prior', 'line', '2 4'], ['var(--c1)', 'rate used to make the data', 'line']])), out.el);
      draw();
    }
  });
})();
