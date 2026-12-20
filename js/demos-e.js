/* More simulations for units 6 to 10 (round two). */
(() => {
  'use strict';
  const A = window.App, h = A.h, D = window.Demos, P = window.Plot, LA = window.LA;
  // a CSS color (hex, short hex, rgb()) or a --variable, resolved to [r, g, b] through the browser
  const hex = (c) => {
    c = (c || '').trim(); let m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(c); if (m) return [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)];
    m = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(c); if (m) return [parseInt(m[1] + m[1], 16), parseInt(m[2] + m[2], 16), parseInt(m[3] + m[3], 16)];
    const probe = document.createElement('i'); probe.style.color = c; probe.style.display = 'none'; document.body.append(probe); const rgb = getComputedStyle(probe).color; probe.remove();
    m = /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/.exec(rgb); return m ? [+m[1], +m[2], +m[3]] : [128, 128, 128];
  };
  const erf = (x) => { const s = Math.sign(x), a = Math.abs(x), t = 1 / (1 + 0.3275911 * a); return s * (1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-a * a)); };
  const Phi = (z) => 0.5 * (1 + erf(z / Math.SQRT2)), phi = (z) => Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI);
  // a diverging heat map on a canvas: negative values toward --c0, positive toward --c1, zero at the surface color
  const heat = (cv, rows, cols, val, vmax) => {
    const g = cv.g, W = cv.W, H = cv.H, s = hex(D.css('--surface')), lo = hex(D.css('--c0')), hi = hex(D.css('--c1')), cw = W / cols, ch = H / rows;
    for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
      const v = A.clamp(val(i, j) / vmax, -1, 1), t = Math.abs(v), e = v < 0 ? lo : hi;
      g.fillStyle = 'rgb(' + Math.round(s[0] + (e[0] - s[0]) * t) + ',' + Math.round(s[1] + (e[1] - s[1]) * t) + ',' + Math.round(s[2] + (e[2] - s[2]) * t) + ')';
      g.fillRect(j * cw, i * ch, Math.ceil(cw), Math.ceil(ch));
    }
  };

  /* ---------- unit 6: a vibrating string rebuilt from k components ---------- */
  D.reg('pcafield', {
    title: 'Rebuild a vibrating string from k components', unit: 'pca',
    blurb: 'Each picture holds 80 snapshots of a string, one per row, with time running down and 64 positions across. Orange is up and blue is down. The motion is a sum of three waves plus camera noise: standing waves on a pinned string, or waves running around a closed ring. Keep $k$ principal components and compare the rebuilt motion and the spectrum with the noise edge.',
    missions: [{ id: 'three', text: 'With standing waves, find the number of components that rebuilds the clean motion best' }, { id: 'travel', text: 'Switch to waves running around a ring and find the best number of components again' }, { id: 'bury', text: 'Raise the noise until a wave sinks below the noise edge, so fewer singular values stand above it than the motion has' }],
    mount(host, api) {
      const n = 80, d = 64, amp = [1, 0.5, 0.15], kw = [1, 2, 3], phase = [0.3, 1.9, 4.1];
      let X, C, mean, V, vals, errs = [], truthRank = 3;
      const kk = D.slider('Components kept, k', 0, 12, 1, 2, null, draw), nz = D.slider('Camera noise', 0, 1, 0.01, 0.15, (v) => v.toFixed(2), make);
      const mode = D.select('Waves', [['stand', 'standing waves'], ['travel', 'waves running around a ring']], 'stand', make);
      const cvs = [D.canvas(160, 200), D.canvas(160, 200), D.canvas(160, 200)]; cvs.forEach((cv) => { cv.el.style.border = '1px solid var(--line)'; }); const spec = P.chart({ w: 470, h: 300, x: [0.5, 16.5], y: [0.05, 200], logy: true, xl: 'component', yl: 'singular value', label: 'The first sixteen singular values and the noise edge' }), out = D.readout();
      function make() {
        const r = D.rng(17), s = nz.get(), trav = mode.get() === 'travel';
        truthRank = trav ? 6 : 3;
        C = []; X = [];
        for (let i = 0; i < n; i++) {
          const t = 4 * Math.PI * i / n, rc = [], rx = [];
          for (let j = 0; j < d; j++) {
            const x = (j + 0.5) / d; let u = 0;
            for (let m = 0; m < 3; m++) u += trav ? amp[m] * Math.sin(2 * kw[m] * Math.PI * x - kw[m] * t + phase[m]) : amp[m] * Math.sin(kw[m] * Math.PI * x) * Math.cos(kw[m] * t + phase[m]);
            rc.push(u); rx.push(u + s * r.n());
          }
          C.push(rc); X.push(rx);
        }
        mean = Array.from({ length: d }, (_, j) => X.reduce((a, row) => a + row[j], 0) / n);
        const G = Array.from({ length: d }, () => new Array(d).fill(0));
        for (let i = 0; i < n; i++) { const row = X[i]; for (let a = 0; a < d; a++) { const ra = row[a] - mean[a]; for (let b = a; b < d; b++) G[a][b] += ra * (row[b] - mean[b]); } }
        for (let a = 0; a < d; a++) for (let b = 0; b < a; b++) G[a][b] = G[b][a];
        const E = LA.eigSym(G); V = E.vectors; vals = E.values.map((v) => Math.sqrt(Math.max(v, 0)));
        // error of the rank-k rebuild against the clean motion, for every k
        const Z = X.map((row) => row.map((v, j) => v - mean[j])), proj = Z.map((row) => Array.from({ length: 13 }, (_, k) => { let s2 = 0; for (let j = 0; j < d; j++) s2 += row[j] * V[j][k]; return s2; }));
        errs = Array.from({ length: 13 }, (_, k) => { let e = 0; for (let i = 0; i < n; i++) for (let j = 0; j < d; j++) { let v = mean[j]; for (let q = 0; q < k; q++) v += proj[i][q] * V[j][q]; e += (v - C[i][j]) ** 2; } return Math.sqrt(e / (n * d)); });
        draw.proj = proj; draw();
      }
      function draw() {
        if (!X) return;
        const k = kk.get(), proj = draw.proj, s = nz.get(), edge = s * (Math.sqrt(n) + Math.sqrt(d));
        heat(cvs[0], n, d, (i, j) => X[i][j], 1.3);
        heat(cvs[1], n, d, (i, j) => { let v = mean[j]; for (let q = 0; q < k; q++) v += proj[i][q] * V[j][q]; return v; }, 1.3);
        heat(cvs[2], n, d, (i, j) => C[i][j], 1.3);
        spec.clear();
        vals.slice(0, 16).forEach((v, q) => spec.bars([[q + 1, Math.max(0.06, v)]], 0.62, q < k ? 'C1' : 'C0', 0, q < k ? 1 : 0.55));
        if (s > 0) spec.hline(edge, 'ink', '6 4', 'noise edge');
        const above = vals.filter((v) => v > 1.1 * edge).length, best = errs.indexOf(Math.min(...errs)), tot = vals.reduce((a, v) => a + v * v, 0), kept = vals.slice(0, k).reduce((a, v) => a + v * v, 0);
        out.set([['components kept', String(k)], ['error against the clean motion', errs[k].toFixed(3), k === best ? 'good' : ''], ['variance kept', Math.round(100 * kept / tot) + '%'], ['clearly above the edge (by 10%)', s > 0 ? String(above) : '-'], ['waves in the motion', mode.get() === 'travel' ? '3 traveling' : '3 standing']]);
        if (k === best && mode.get() === 'stand' && k === 3) api.done('three'); if (k === best && mode.get() === 'travel' && k >= 5) api.done('travel'); if (s > 0 && above < truthRank) api.done('bury');
      }
      const lab = (t) => h('p', { class: 'small muted', style: { margin: '4px 0 0' } }, t);
      const maps = h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '10px' } }, h('div', null, cvs[0].el, lab('data with noise')), h('div', null, cvs[1].el, lab('rebuilt from k components')), h('div', null, cvs[2].el, lab('clean motion')));
      host.append(D.row(kk, nz, mode), h('div', { class: 'demo-cols' }, h('div', null, maps), h('div', null, spec.svg, P.legend([['var(--c1)', 'kept', 'box'], ['var(--c0)', 'dropped', 'box'], ['var(--ink)', 'noise edge', 'line', '6 4']]))), out.el);
      make();
    }
  });

  /* ---------- unit 7: expectation-maximization, one step at a time ---------- */
  D.reg('em', {
    title: 'Expectation-maximization, one step at a time', unit: 'cluster',
    blurb: 'Each point is colored by its responsibilities: a mix of the colors of the components that may have produced it. Ellipses show one and two standard deviations of each Gaussian. Alternate the two steps, or run them to convergence, and watch the log-likelihood.',
    missions: [{ id: 'climb', text: 'Run EM until it converges and check that the log-likelihood never went down' }, { id: 'elong', text: 'With three components, converge to a fit in which one ellipse is at least three times longer than it is wide' }, { id: 'trap', text: 'Find a start that converges to a worse fit: one group shared by two ellipses while another ellipse covers two groups' }],
    mount(host, api) {
      const r0 = D.rng(8), pts = [], N = 240;
      const groups = [[[-2.2, 0.9], 1.45, 0.3, 0.5, 100], [[2.2, 2.0], 0.5, 0.5, 0, 70], [[1.2, -1.8], 0.65, 0.4, -0.3, 70]];
      groups.forEach(([m, s1, s2, ang, cnt]) => { for (let i = 0; i < cnt; i++) { const a = s1 * r0.n(), b = s2 * r0.n(); pts.push([m[0] + a * Math.cos(ang) - b * Math.sin(ang), m[1] + a * Math.sin(ang) + b * Math.cos(ang)]); } });
      const kS = D.slider('Components', 2, 4, 1, 3, null, () => restart()), cols = ['--c0', '--c1', '--c2', '--c6'];
      let comps = [], R = [], ll = [], phase = 'E', seed = 3, steps = 0, converged = false, running = false, goodLL = null;
      const c = P.chart({ w: 470, h: 380, x: [-5.5, 5.5], y: [-4.2, 4.2], xl: 'x₁', yl: 'x₂', label: 'Data colored by responsibilities, with the ellipses of the fitted Gaussians' });
      const c2 = P.chart({ w: 470, h: 300, x: [0, 30], y: [-4, -2], xl: 'E-steps', yl: 'log-likelihood per point', label: 'Log-likelihood after every E-step' }), out = D.readout();
      const pdf = (x, cp) => { const S = cp.S, det = S[0][0] * S[1][1] - S[0][1] * S[1][0], dx = x[0] - cp.mu[0], dy = x[1] - cp.mu[1], q = (S[1][1] * dx * dx - 2 * S[0][1] * dx * dy + S[0][0] * dy * dy) / det; return Math.exp(-q / 2) / (2 * Math.PI * Math.sqrt(det)); };
      const eStep = () => { let L = 0; R = pts.map((x) => { const p = comps.map((cp) => cp.pi * pdf(x, cp)), s = p.reduce((a, b) => a + b, 0) || 1e-300; L += Math.log(s); return p.map((v) => v / s); }); return L / N; };
      const mStep = () => comps.forEach((cp, j) => { let nj = 0, mx = 0, my = 0; pts.forEach((x, i) => { nj += R[i][j]; mx += R[i][j] * x[0]; my += R[i][j] * x[1]; }); nj = Math.max(nj, 1e-9); mx /= nj; my /= nj; let a = 0, b = 0, d = 0; pts.forEach((x, i) => { const dx = x[0] - mx, dy = x[1] - my; a += R[i][j] * dx * dx; b += R[i][j] * dx * dy; d += R[i][j] * dy * dy; }); cp.mu = [mx, my]; cp.S = [[a / nj + 1e-3, b / nj], [b / nj, d / nj + 1e-3]]; cp.pi = nj / N; });
      const init = (means) => { comps = means.map((m) => ({ mu: m.slice(), S: [[1.5, 0], [0, 1.5]], pi: 1 / means.length })); ll = [eStep()]; phase = 'M'; steps = 0; converged = false; };
      const restart = () => { const r = D.rng(seed * 31 + 7), K = kS.get(), used = new Set(), means = []; while (means.length < K) { const i = Math.floor(r.u() * N); if (!used.has(i)) { used.add(i); means.push(pts[i]); } } init(means); draw(); };
      // the fit reached from the true group centers, as the reference for a good solution with three components
      (() => { init(groups.map((g) => g[0])); for (let t = 0; t < 200; t++) { mStep(); ll.push(eStep()); } goodLL = ll[ll.length - 1]; })();
      const step = () => {
        if (phase === 'E') { ll.push(eStep()); phase = 'M'; const n2 = ll.length; if (n2 > 2 && Math.abs(ll[n2 - 1] - ll[n2 - 2]) < 1e-5) converged = true; } else { mStep(); phase = 'E'; steps++; }
        draw();
      };
      const ellipse = (cp, k) => { const e = LA.eig2(cp.S[0][0], cp.S[0][1], cp.S[1][1]), a = Math.sqrt(Math.max(e.l1, 1e-9)) * k, b = Math.sqrt(Math.max(e.l2, 1e-9)) * k; return Array.from({ length: 73 }, (_, t) => { const th = t / 72 * 2 * Math.PI; return [cp.mu[0] + a * Math.cos(th) * e.v1[0] + b * Math.sin(th) * e.v2[0], cp.mu[1] + a * Math.cos(th) * e.v1[1] + b * Math.sin(th) * e.v2[1]]; }); };
      function draw() {
        const rgb = cols.slice(0, comps.length).map((k) => hex(D.css(k)));
        c.clear().dots(pts.map((x, i) => { const w = R[i] || []; let r = 0, g = 0, b = 0; w.forEach((v, j) => { r += v * rgb[j][0]; g += v * rgb[j][1]; b += v * rgb[j][2]; }); return [x[0], x[1], 'rgb(' + Math.round(r) + ',' + Math.round(g) + ',' + Math.round(b) + ')']; }), 'C0', 3.4);
        comps.forEach((cp, j) => { const col = 'C' + ['0', '1', '2', '6'][j]; c.line(ellipse(cp, 1), col, 2.4).line(ellipse(cp, 2), col, 1.4, '5 4'); c.dots([cp.mu], col, 7); });
        const lo = Math.min(...ll, -3.6), hi = Math.max(...ll, -2.4), c2b = P.chart({ w: 470, h: 300, x: [0, Math.max(10, ll.length)], y: [Math.floor(lo * 4) / 4, Math.ceil(hi * 4) / 4], xl: 'E-steps', yl: 'log-likelihood per point', label: 'Log-likelihood after every E-step' });
        c2b.line(ll.map((v, i) => [i, v]), 'C6', 2.2).dots(ll.map((v, i) => [i, v]), 'C6', 3);
        if (goodLL != null && comps.length === 3) c2b.hline(goodLL, 'mute', '4 4', 'best fit');
        c2.svg.replaceWith(c2b.svg); c2.svg = c2b.svg;
        const ratios = comps.map((cp) => { const e = LA.eig2(cp.S[0][0], cp.S[0][1], cp.S[1][1]); return Math.sqrt(e.l1 / Math.max(e.l2, 1e-12)); }), last = ll[ll.length - 1], mono = ll.every((v, i) => i === 0 || v >= ll[i - 1] - 1e-9);
        out.set([['steps', String(steps)], ['next', phase === 'E' ? 'E-step' : 'M-step'], ['log-likelihood per point', last.toFixed(4)], ['weights', comps.map((cp) => cp.pi.toFixed(2)).join(' / ')], ['status', converged ? 'converged' : 'not converged yet', converged ? 'good' : '']]);
        if (converged && steps >= 4 && mono) api.done('climb');
        if (converged && comps.length === 3 && Math.max(...ratios) >= 3) api.done('elong');
        if (converged && comps.length === 3 && goodLL != null && last < goodLL - 0.05) api.done('trap');
      }
      const loop = D.loop(() => { if (!running) return false; loop.t = (loop.t || 0) + 1; if (loop.t % 6) return true; step(); if (converged || steps > 300) { running = false; runB.textContent = 'Run to convergence'; return false; } return true; });
      const runB = A.btn('Run to convergence', () => { running = !running; runB.textContent = running ? 'Pause' : 'Run to convergence'; if (running) loop.start(); }, 'pri', 'play');
      host.append(D.row(A.btn('E-step', () => { if (phase === 'E') step(); else { step(); step(); } }, '', 'right'), A.btn('M-step', () => { if (phase === 'M') step(); else { step(); step(); } }, '', 'right'), runB, A.btn('New start', () => { running = false; runB.textContent = 'Run to convergence'; seed++; restart(); }, '', 'redo'), kS), h('div', { class: 'demo-cols' }, h('div', null, c.svg), h('div', null, c2.svg, out.el)));
      restart();
    }
  });

  /* ---------- unit 8: find the peak with as few runs as possible ---------- */
  D.reg('bayesopt', {
    title: 'Find the peak in as few runs as you can', unit: 'bayes',
    blurb: 'A hidden landscape has a broad hill and a taller, narrow peak. Click the top plot to run an experiment there, or let the acquisition function choose. The band is the Gaussian process posterior, two standard deviations wide, and the lower plot is the acquisition function.',
    missions: [{ id: 'found', text: 'Get within 0.02 of the highest value in at most 12 runs, the two starting runs included' }, { id: 'auto', text: 'Reach the peak while letting the acquisition function choose at least 5 of the runs' }, { id: 'greedy', text: 'Set κ to 0, let the upper confidence bound choose, and watch the search get stuck on the hill' }],
    mount(host, api) {
      const grid = Array.from({ length: 241 }, (_, i) => i / 240);
      let land = 1, f, fmax, runs = [], auto = 0, reveal = false;
      const makeLand = () => { const r = D.rng(land * 13 + 5); let c1, c2; do { c1 = 0.1 + 0.8 * r.u(); c2 = 0.08 + 0.84 * r.u(); } while (Math.abs(c1 - c2) < 0.32); const w2 = 0.032 + 0.012 * r.u(), b3 = r.u(); f = (x) => 0.78 * Math.exp(-((x - c1) ** 2) / (2 * 0.1 * 0.1)) + Math.exp(-((x - c2) ** 2) / (2 * w2 * w2)) + 0.05 * Math.sin(7 * x + 6 * b3); fmax = Math.max(...Array.from({ length: 2001 }, (_, i) => f(i / 2000))); reveal = false; seedRuns(); };
      const seedRuns = () => { const r = D.rng(land * 29 + 11); runs = []; auto = 0; [0.15 + 0.3 * r.u(), 0.55 + 0.3 * r.u()].forEach((x) => runs.push([x, f(x), false, true])); };
      const ell = D.slider('Length scale ℓ', 0.02, 0.3, 0.01, 0.08, (v) => v.toFixed(2), draw), kap = D.slider('UCB weight κ', 0, 4, 0.1, 2, (v) => v.toFixed(1), draw);
      const acq = D.select('Acquisition', [['ei', 'expected improvement'], ['ucb', 'upper confidence bound']], 'ei', draw), show = D.toggle('Show the hidden landscape', false, (v) => { reveal = v; draw(); });
      const c = P.chart({ w: 640, h: 300, x: [0, 1], y: [-0.6, 1.6], xl: 'setting x', yl: 'outcome', label: 'Gaussian process posterior of the hidden landscape with the runs so far' });
      const c2 = P.chart({ w: 640, h: 150, x: [0, 1], y: [0, 1.05], xl: 'setting x', yl: 'acquisition', label: 'The acquisition function, scaled to its maximum' }), out = D.readout();
      const post = () => {
        const l = ell.get(), n = runs.length, k = (a, b) => Math.exp(-((a - b) ** 2) / (2 * l * l));
        if (!n) return { mu: grid.map(() => 0.4), sd: grid.map(() => 1) };
        const m = runs.reduce((a, q) => a + q[1], 0) / n, K = runs.map((p, i) => runs.map((q, j) => k(p[0], q[0]) + (i === j ? 1e-4 : 0))), Ks = runs.map((p) => grid.map((g) => k(p[0], g)));
        const alpha = LA.solve(K, runs.map((q) => q[1] - m)), Z = LA.solve(K, Ks);
        return { mu: grid.map((g, t) => m + runs.reduce((a, _, i) => a + Ks[i][t] * alpha[i], 0)), sd: grid.map((g, t) => Math.sqrt(Math.max(1e-12, 1 - runs.reduce((a, _, i) => a + Ks[i][t] * Z[i][t], 0)))) };
      };
      const score = (ps) => { const best = runs.length ? Math.max(...runs.map((q) => q[1])) : 0; return grid.map((g, t) => { const mu = ps.mu[t], sd = ps.sd[t]; if (acq.get() === 'ucb') return mu + kap.get() * sd; const z = (mu - best) / sd; return (mu - best) * Phi(z) + sd * phi(z); }); };
      const run = (x, byAcq) => { x = A.clamp(x, 0, 1); runs.push([x, f(x) + 0.004 * D.rng(runs.length * 7 + land).n(), !!byAcq]); if (byAcq) auto++; draw(); };
      function draw() {
        if (!f) return;
        const ps = post(), sc = score(ps), lo = Math.min(...sc), hi = Math.max(...sc), tA = runs.length ? sc.indexOf(hi) : 120, best = runs.length ? Math.max(...runs.map((q) => q[1])) : -Infinity, found = best >= fmax - 0.02;
        if (found) reveal = true;
        c.clear().band(grid.map((g, t) => [g, ps.mu[t] - 2 * ps.sd[t]]), grid.map((g, t) => [g, ps.mu[t] + 2 * ps.sd[t]]), 'C0', 0.18).line(grid.map((g, t) => [g, ps.mu[t]]), 'C0', 2.4);
        if (reveal) c.fn(f, 'ink', 1.6, '6 4', 400);
        c.vline(grid[tA], 'C1', '3 4', 'next suggestion');
        runs.forEach((q, i) => { c.dots([[q[0], q[1]]], q[3] ? 'ink' : q[2] ? 'C6' : 'C1', 5.5); c.label(q[0], q[1] + 0.11, String(i + 1), 'ink', 'middle'); });
        kap.el.style.opacity = acq.get() === 'ucb' ? 1 : 0.45;
        c2.clear().area(grid.map((g, t) => [g, hi > lo ? (sc[t] - lo) / (hi - lo) : 0]), 'C1', 0.3).line(grid.map((g, t) => [g, hi > lo ? (sc[t] - lo) / (hi - lo) : 0]), 'C1', 1.8).vline(grid[tA], 'C1', '3 4');
        out.set([['runs', String(runs.length)], ['best outcome so far', runs.length ? best.toFixed(3) : '-', found ? 'good' : ''], ['highest value in the landscape', reveal ? fmax.toFixed(3) : 'hidden'], ['chosen by the acquisition', String(auto)]]);
        if (found && runs.length <= 12) api.done('found'); if (found && auto >= 5) api.done('auto');
        const last = runs.slice(-3); if (acq.get() === 'ucb' && kap.get() <= 0.1 && last.length === 3 && last.every((q) => q[2]) && Math.max(...last.map((q) => q[0])) - Math.min(...last.map((q) => q[0])) < 0.03 && best < fmax - 0.1) api.done('greedy');
      }
      c.svg.addEventListener('pointerdown', (ev) => { const p = c.pt(ev); if (p[0] >= 0 && p[0] <= 1) run(p[0], false); });
      c.svg.classList.add('grab');
      host.append(D.row(A.btn('Run where the acquisition is highest', () => { const ps = post(), sc = score(ps); run(grid[sc.indexOf(Math.max(...sc))], true); }, 'pri', 'target'), A.btn('Start over', () => { seedRuns(); reveal = show.get(); draw(); }, '', 'redo'), A.btn('New landscape', () => { land++; makeLand(); reveal = show.get(); draw(); }, '', 'compass')), D.row(acq, kap, ell, show), c.svg, c2.svg, P.legend([['var(--c0)', 'posterior mean and 2 sd', 'line'], ['var(--ink)', 'two starting runs', 'dot'], ['var(--c1)', 'your runs', 'dot'], ['var(--c6)', 'runs chosen by the acquisition', 'dot'], ['var(--ink)', 'hidden landscape', 'line', '6 4']]), out.el);
      makeLand(); draw();
    }
  });

  /* ---------- unit 9: keep the signal alive through thirty layers ---------- */
  D.reg('init', {
    title: 'Keep the signal alive through thirty layers', unit: 'nn',
    blurb: 'A batch of 32 random inputs goes forward through 30 layers of 64 units, and a random gradient goes back. Weights are drawn with standard deviation $g/\\sqrt{64}$. The heat map shows the distribution of activations in every layer, and the right plot the size of the signal and of the gradient.',
    missions: [{ id: 'he', text: 'With ReLU, find a weight scale that keeps the forward signal within a factor of 2 from the first layer to the last' }, { id: 'fade', text: 'Make the forward signal shrink by more than a factor of 1000 on its way to the last layer' }, { id: 'sat', text: 'With tanh, make more than half of the units in the last layer saturate, with $|h| > 0.95$' }],
    mount(host, api) {
      const L = 30, n = 64, B = 32, bins = 41;
      let Ws = [], seed = 1;
      const act = D.select('Activation', [['relu', 'ReLU'], ['tanh', 'tanh'], ['lin', 'linear']], 'relu', draw), gS = D.slider('Weight scale g', 0.5, 4, 0.01, 1, (v) => v.toFixed(2), draw);
      const hm = D.canvas(420, 300); hm.el.style.border = '1px solid var(--line)'; const c = P.chart({ w: 420, h: 300, x: [1, 30], y: [1e-6, 1e6], logy: true, xl: 'layer', yl: 'size (RMS)', label: 'Size of the forward signal and of the backward gradient in every layer' }), out = D.readout();
      const makeW = () => { const r = D.rng(seed * 101 + 3); Ws = Array.from({ length: L }, () => { const w = new Float64Array(n * n); for (let i = 0; i < n * n; i++) w[i] = r.n() / Math.sqrt(n); return w; }); };
      const r0 = D.rng(77), X = new Float64Array(B * n).map(() => r0.n()), G0 = new Float64Array(B * n).map(() => r0.n());
      function draw() {
        const g = gS.get(), a = act.get(), f = a === 'relu' ? (z) => (z > 0 ? z : 0) : a === 'tanh' ? Math.tanh : (z) => z, fp = a === 'relu' ? (z) => (z > 0 ? 1 : 0) : a === 'tanh' ? (z) => { const t = Math.tanh(z); return 1 - t * t; } : () => 1;
        const Z = [], Hs = [X];
        let hcur = X; const rms = [], hist = [];
        for (let l = 0; l < L; l++) {
          const W = Ws[l], z = new Float64Array(B * n), hn = new Float64Array(B * n);
          for (let b = 0; b < B; b++) for (let i = 0; i < n; i++) { let s = 0; const wo = i * n, ho = b * n; for (let j = 0; j < n; j++) s += W[wo + j] * hcur[ho + j]; z[ho + i] = g * s; hn[ho + i] = f(g * s); }
          Z.push(z); Hs.push(hn); hcur = hn;
          let s2 = 0; const hb = new Array(bins).fill(0); for (let q = 0; q < hn.length; q++) { const v = hn[q]; s2 += v * v; hb[A.clamp(Math.round((v + 2) / 4 * (bins - 1)), 0, bins - 1)]++; }
          rms.push(Math.sqrt(s2 / hn.length)); hist.push(hb);
        }
        // backward: the gradient with respect to each layer's output
        let gcur = G0; const grms = new Array(L);
        for (let l = L - 1; l >= 0; l--) {
          let s2 = 0; for (let q = 0; q < gcur.length; q++) s2 += gcur[q] * gcur[q]; grms[l] = Math.sqrt(s2 / gcur.length);
          const W = Ws[l], z = Z[l], gn = new Float64Array(B * n);
          for (let b = 0; b < B; b++) { const ho = b * n; for (let i = 0; i < n; i++) { const d = gcur[ho + i] * fp(z[ho + i]) * g; if (!d) continue; const wo = i * n; for (let j = 0; j < n; j++) gn[ho + j] += W[wo + j] * d; } }
          gcur = gn;
        }
        // heat map: rows are layers, columns are value bins from -2 to 2
        const gx = hm.g, cw = 420 / bins, ch = 300 / L, base = hex(D.css('--surface')), top = hex(D.css('--c1'));
        for (let l = 0; l < L; l++) { const hb = hist[l], mx = Math.max(...hb); for (let k = 0; k < bins; k++) { const t = Math.sqrt(hb[k] / (mx || 1)); gx.fillStyle = 'rgb(' + Math.round(base[0] + (top[0] - base[0]) * t) + ',' + Math.round(base[1] + (top[1] - base[1]) * t) + ',' + Math.round(base[2] + (top[2] - base[2]) * t) + ')'; gx.fillRect(k * cw, l * ch, Math.ceil(cw), Math.ceil(ch)); } }
        gx.fillStyle = D.css('--ink3') || '#888'; gx.font = '11px sans-serif'; gx.fillText('-2', 3, 296); gx.fillText('0', 206, 296); gx.fillText('2', 408, 296);
        const cl = (v) => A.clamp(v, 1.1e-6, 9e5);
        c.clear().line(rms.map((v, l) => [l + 1, cl(v)]), 'C0', 2.6).line(grms.map((v, l) => [l + 1, cl(v)]), 'C1', 2.6, '6 4');
        const ratio = rms[L - 1] / rms[0], sat = a === 'tanh' ? Hs[L].reduce((s, v) => s + (Math.abs(v) > 0.95 ? 1 : 0), 0) / (B * n) : 0;
        const fmt = (v) => (v > 1e4 || v < 1e-3 ? v.toExponential(1) : v.toPrecision(3));
        out.set([['signal size, layer 1', fmt(rms[0])], ['signal size, layer 30', fmt(rms[L - 1])], ['last over first', fmt(ratio), ratio >= 0.5 && ratio <= 2 ? 'good' : ratio < 1e-3 || ratio > 1e3 ? 'bad' : ''], ['gradient size, layer 1 over layer 30', fmt(grms[0] / grms[L - 1])], ['saturated units in layer 30', a === 'tanh' ? Math.round(100 * sat) + '%' : '-']]);
        if (a === 'relu' && ratio >= 0.5 && ratio <= 2) api.done('he'); if (ratio < 1e-3) api.done('fade'); if (a === 'tanh' && sat > 0.5) api.done('sat');
      }
      makeW();
      host.append(D.row(act, gS, A.btn('New random weights', () => { seed++; makeW(); draw(); }, '', 'redo')), h('div', { class: 'demo-cols' }, h('div', null, hm.el, h('p', { class: 'small muted' }, 'Activation values from −2 to 2 across, layer 1 at the top to layer 30 at the bottom. Brighter means more units.')), h('div', null, c.svg, P.legend([['var(--c0)', 'forward signal', 'line'], ['var(--c1)', 'backward gradient', 'line', '6 4']]))), out.el);
      draw();
    }
  });

  /* ---------- unit 10: a pinned string with no data ---------- */
  D.reg('poisson', {
    title: 'Solve a pinned string with no data', unit: 'pinn',
    blurb: 'The load is chosen so that the exact shape is $\\sin \\pi x + 0.3 \\sin k\\pi x$. A fixed layer of 24 random tanh features is fitted to the residual of $-u\'\' = f$ at the collocation points, with the ends either built in or held by a penalty.',
    missions: [{ id: 'alias', text: 'Make the residual at every collocation point tiny, below 0.001, while the shape is still wrong, with an error above 0.1' }, { id: 'hard', text: 'With the ends built in, solve a load with $k \\ge 6$ to an error below 0.01' }, { id: 'drift', text: 'Switch to the penalty and lower its weight until an end of the string moves more than 0.05 away from zero' }],
    mount(host, api) {
      const m = 24, r = D.rng(40), W = [], Bc = [];
      for (let q = 0; q < m; q++) { const w = 40 * r.u() - 20; W.push(w); Bc.push(-w * r.u()); }
      const feat = (x) => W.map((w, q) => { const t = Math.tanh(w * x + Bc[q]); return [t, w * (1 - t * t), -2 * w * w * t * (1 - t * t)]; });
      const kS = D.slider('Wiggles in the load, k', 1, 10, 1, 3, null, draw), nS = D.slider('Collocation points', 4, 120, 1, 60, null, draw);
      const hard = D.toggle('Build the ends in', true, draw), lam = D.slider('Penalty weight λ', -6, 2, 0.1, 0, (v) => { const x = Math.pow(10, v); return x < 0.01 || x >= 100 ? x.toExponential(0) : x.toPrecision(2); }, draw);
      const c = P.chart({ w: 640, h: 300, x: [0, 1], y: [-1.5, 2.5], xl: 'x', yl: 'u(x)', label: 'The exact shape of the string, the fitted shape and the collocation points' });
      const c2 = P.chart({ w: 640, h: 200, x: [0, 1], y: [1e-8, 1e4], logy: true, xl: 'x', yl: '|residual|', label: 'Size of the residual of the equation along the string' }), out = D.readout();
      function draw() {
        const k = kS.get(), nc = nS.get(), hd = hard.get(), lb = Math.pow(10, lam.get()), a = 0.3, pi = Math.PI;
        const uex = (x) => Math.sin(pi * x) + a * Math.sin(k * pi * x), f = (x) => pi * pi * Math.sin(pi * x) + a * k * k * pi * pi * Math.sin(k * pi * x);
        const rowOf = (x, F) => F.map(([p, dp, ddp]) => (hd ? -(-2 * p + 2 * (1 - 2 * x) * dp + x * (1 - x) * ddp) : -ddp));
        const X = [], y = [], sc = 1 / Math.sqrt(nc), xs = [];
        for (let i = 0; i < nc; i++) { const x = (i + 0.5) / nc; xs.push(x); X.push(rowOf(x, feat(x)).map((v) => v * sc)); y.push(f(x) * sc); }
        if (!hd) [0, 1].forEach((xb) => { X.push(feat(xb).map(([p]) => p * Math.sqrt(lb))); y.push(0); });
        const cf = LA.lstsq(X, y, 1e-9);
        const u = (x) => { let s = 0; feat(x).forEach(([p], q) => { s += cf[q] * p; }); return hd ? x * (1 - x) * s : s; };
        const res = (x) => { const row = rowOf(x, feat(x)); let s = 0; row.forEach((v, q) => { s += cf[q] * v; }); return s - f(x); };
        const fine = Array.from({ length: 401 }, (_, i) => i / 400), ufine = fine.map(u), rf = fine.map((x) => Math.abs(res(x)));
        let err = 0; fine.forEach((x, i) => { err = Math.max(err, Math.abs(ufine[i] - uex(x))); });
        const rc = Math.max(...xs.map((x) => Math.abs(res(x)))), rmid = Math.max(...rf), u0 = ufine[0], u1 = ufine[400];
        c.clear().hline(0, 'mute', '2 4').fn(uex, 'ink', 1.6, '6 4', 400).line(fine.map((x, i) => [x, A.clamp(ufine[i], -2, 3)]), 'C1', 2.6).dots(xs.map((x) => [x, A.clamp(u(x), -1.45, 2.45)]), 'ink', 2.6);
        c2.clear().line(fine.map((x, i) => [x, A.clamp(rf[i], 1.1e-8, 9e3)]), 'C6', 1.8).dots(xs.map((x) => [x, A.clamp(Math.abs(res(x)), 1.1e-8, 9e3)]), 'ink', 3);
        out.set([['largest error', err.toFixed(err < 0.01 ? 4 : 3), err < 0.01 ? 'good' : err > 0.1 ? 'bad' : ''], ['u(0), u(1)', u0.toFixed(3) + ', ' + u1.toFixed(3), Math.max(Math.abs(u0), Math.abs(u1)) > 0.05 ? 'bad' : ''], ['residual at the collocation points', rc.toExponential(1)], ['residual anywhere on the string', rmid.toExponential(1)], ['features / collocation points', m + ' / ' + nc]]);
        lam.el.style.opacity = hd ? 0.45 : 1;
        if (rc < 1e-3 && err > 0.1) api.done('alias'); if (hd && k >= 6 && err < 0.01) api.done('hard'); if (!hd && Math.max(Math.abs(u0), Math.abs(u1)) > 0.05) api.done('drift');
      }
      host.append(D.row(kS, nS), D.row(hard, lam), c.svg, c2.svg, P.legend([['var(--ink)', 'exact shape', 'line', '6 4'], ['var(--c1)', 'fitted shape', 'line'], ['var(--c6)', 'residual along the string', 'line'], ['var(--ink)', 'collocation points', 'dot']]), out.el);
      draw();
    }
  });
})();
