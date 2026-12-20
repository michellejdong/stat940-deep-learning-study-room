/* Plots for concepts of chapters 10 to 20 that have no formula card of their own, filed under the glossary term they explain. */
(() => {
  'use strict';
  const L = window.EqLab, M = L.M, f = L.fmt, sig = M.sig, clamp = M.clamp;
  const pct = (v) => Math.round(100 * v) + '%', int = (v) => Math.round(v).toLocaleString('en-US');

  /* ---------- chapter 10 ---------- */
  L.add('d:positional encoding', {
    three: true, name: 'How alike two positions look to the model', view: { yaw: 0.62, pitch: 0.62 },
    hint: 'The height is the dot product of the encodings of two positions. Turn it and drag the point: the surface is a ridge along the diagonal, the same at every place. The product depends only on how far apart the two positions are, never on where they are.',
    p: { d: ['$d$ model dimension', 8, 128, 8, 32] },
    x: { a: 12, b: 18 },
    draw(g, p) {
      const om = M.lin(p.d / 2, 0, p.d / 2 - 1).map((i) => Math.pow(10000, -2 * i / p.d)), sim = (a, b) => M.mean(om.map((w) => Math.cos((a - b) * w)));
      g.view3({ x: [0, 40], y: [0, 40], z: [0, 1], xl: 'position p', yl: 'position q', zl: 'PE(p)\u00B7PE(q)' }).surf(sim, { n: 40, tri: true });
      g.handle3('pt', p.a, p.b, sim, { c: 'accent', on: (a, b) => ({ a, b }) });
      const a = Math.round(p.a), b = Math.round(p.b);
      return 'Positions **' + a + '** and **' + b + '** are ' + Math.abs(a - b) + ' apart: their encodings have dot product **' + f(sim(a, b), 3) + '** (scaled so that a position with itself gives 1). Any other pair at the same distance gives the same number, because $\\sin a \\sin b + \\cos a \\cos b = \\cos(a - b)$ in every pair of coordinates.';
    }
  });

  L.add('d:position-wise feedforward network', {
    name: 'What the feed-forward layer can compute',
    hint: 'With one input and one output, the layer is a sum of ramps: each hidden unit switches on at its own place and adds one bend. Raise the number of hidden units and press "New weights": the function stays piecewise linear, with at most one bend per unit.',
    p: { m: ['hidden units', 1, 16, 1, 6] },
    x: { seed: 12 }, b: [['New weights', (p) => { p.seed++; }]],
    draw(g, p) {
      const r = M.rng(p.seed + 220), U = Array.from({ length: 16 }, () => ({ w: (r() < 0.5 ? -1 : 1) * (0.5 + 1.5 * r()), b: 2.5 * r.n(), v: r.n() })).slice(0, p.m), F = (x) => M.sum(U.map((u) => u.v * Math.max(0, u.w * x + u.b)));
      const ys = M.lin(121, -3, 3).map(F), top = Math.max(1, ...ys.map(Math.abs)) * 1.15, kinks = U.map((u) => -u.b / u.w).filter((x) => x > -3 && x < 3);
      g.frame({ x: [-3, 3], y: [-top, top], xl: 'input x', xn: 'x', yl: 'FFN(x)' });
      U.forEach((u, i) => g.fn((x) => u.v * Math.max(0, u.w * x + u.b), { c: 'ink2', w: 1, al: 0.45, n: 300 }));
      g.fn(F, { c: 0, w: 2.8, name: 'FFN(x)', n: 400 }); kinks.forEach((x) => g.dot(x, F(x), { c: 1, r: 4 }));
      g.legend([[0, 'the layer\u2019s output'], ['ink2', 'one hidden unit each'], [1, 'a bend']], { at: 'left' });
      return '**' + p.m + '** hidden ' + (p.m === 1 ? 'unit gives' : 'units give') + ' a piecewise linear function with **' + kinks.length + '** ' + (kinks.length === 1 ? 'bend' : 'bends') + ' in this window (at most ' + p.m + ' anywhere). In the Transformer the input is a vector of dimension $d$ and the hidden layer is usually $4d$ wide, but the layer is the same for every position: it reshapes each token on its own.';
    }
  });

  /* ---------- chapter 12 ---------- */
  L.add('d:value iteration', {
    three: true, name: 'Value iteration, one sweep at a time', view: { yaw: -0.55, pitch: 0.62 },
    hint: 'Step through the sweeps. Each sweep applies the Bellman update once to every cell, so the knowledge of the goal (gold) travels outward by one step per sweep, around the walls, until nothing changes any more.',
    p: { k: ['sweeps done', 0, 14, 1, 2], ga: ['$\\gamma$ discount', 0.5, 0.99, 0.01, 0.9] },
    draw(g, p) {
      const W = L.lib.gw, GW = W.GW, n = GW.n, S = W.solve(p.ga, -0.04, true, p.k), V = S.V, full = W.solve(p.ga, -0.04, true), P = g.P, list = [];
      g.view3({ x: [0, n], y: [0, n], z: [-1, 1], zs: 0.5, bare: true, zoom: 1.12, cy: 0.5 });
      let known = 0, cells = 0;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = [j + 0.06, j + 0.94], y = [n - 1 - i + 0.06, n - i - 0.06];
        if (S.wall(i, j)) list.push({ x, y, z: [-0.02, 0.1], c: L.mix(P.inkc, L.hex(P.surface2), P.dark ? 0.72 : 0.45), al: 0.95 });
        else if (i === GW.goal[0] && j === GW.goal[1]) list.push({ x, y, z: [0, 1], c: L.hex(P.gold) });
        else if (i === GW.pit[0] && j === GW.pit[1]) list.push({ x, y, z: [-1, 0], c: L.hex(P.bad) });
        else { const v = clamp(V[i][j], -1, 1); cells++; if (v > 0) known++; list.push({ x, y, z: v >= 0 ? [0, Math.max(v, 0.012)] : [v, 0], c: L.diverge(v * 0.95) }); } }
      g.boxes3(list);
      let diff = 0; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) diff = Math.max(diff, Math.abs(V[i][j] - full.V[i][j]));
      return 'After **' + p.k + '** ' + (p.k === 1 ? 'sweep' : 'sweeps') + ', ' + known + ' of the ' + cells + ' open cells have learned that the goal is worth reaching; the others still only see the cost of a step. The values are now within **' + f(diff, 3) + '** of the final ones, and that distance shrinks at least by the factor $\\gamma$ = ' + f(p.ga) + ' per sweep. Here the values settle after ' + full.used + ' sweeps.';
    }
  });

  const bandit = (eps, seed) => { const runs = 300, T = 400, K = 10, r = M.rng(seed), avg = new Array(T).fill(0); let optc = 0;
    for (let q = 0; q < runs; q++) { const qs = Array.from({ length: K }, () => r.n()), best = qs.indexOf(Math.max(...qs)), Q = new Array(K).fill(0), N = new Array(K).fill(0);
      for (let t = 0; t < T; t++) { let a; if (r() < eps) a = Math.floor(r() * K); else { a = 0; for (let k = 1; k < K; k++) if (Q[k] > Q[a]) a = k; } const rew = qs[a] + r.n(); N[a]++; Q[a] += (rew - Q[a]) / N[a]; avg[t] += rew / runs; if (t >= T - 100 && a === best) optc++; } }
    return { avg, opt: optc / (runs * 100) }; };
  L.add('d:exploration and exploitation', {
    name: 'Ten slot machines: how much to explore',
    hint: 'An agent pulls one of ten arms 400 times and keeps an average for each. With $\\varepsilon = 0$ it always pulls the arm that looks best so far and often gets stuck on a mediocre one. Slide $\\varepsilon$ up: some random pulls find the best arm, but too many waste reward.',
    p: { eps: ['$\\varepsilon$ share of random pulls', 0, 0.5, 0.01, 0.1] },
    draw(g, p, d) {
      if (!d.greedy) d.greedy = bandit(0, 11); if (d.eps !== p.eps) { d.eps = p.eps; d.cur = bandit(p.eps, 11); }
      const sm = (v) => v.map((_, i) => M.mean(v.slice(Math.max(0, i - 4), i + 5)));
      g.frame({ x: [0, 400], y: [0, 1.6], xl: 'pull', xn: 'pull', yl: 'average reward' }).hline(1.54, { c: 'good' }).text(400, 1.54, 'always the best arm', { a: 'right', dy: 10, dx: -4, size: 11.5, c: 'good' });
      g.path(sm(d.greedy.avg).map((v, t) => [t + 1, v]), { c: 1, w: 2.2 }).path(sm(d.cur.avg).map((v, t) => [t + 1, v]), { c: 0, w: 2.6 }).legend([[0, '\u03B5 = ' + f(p.eps)], [1, 'greedy, \u03B5 = 0']], { v: 'bottom' });
      const last = (v) => M.mean(v.slice(-100));
      return 'With $\\varepsilon$ = ' + f(p.eps) + ' the agent earns **' + f(last(d.cur.avg), 2) + '** per pull over the last 100 pulls and chooses the best arm **' + pct(d.cur.opt) + '** of the time. The purely greedy agent earns ' + f(last(d.greedy.avg), 2) + ' and finds the best arm in ' + pct(d.greedy.opt) + ' of its pulls. (Averages over 300 random ten-armed problems.)';
    }
  });

  /* ---------- chapter 13 ---------- */
  L.add('d:softmax policy', {
    name: 'From preferences to a policy', wide: true, grab: true, h: 280,
    hint: 'Drag the preferences $f_\\theta(s, a)$ in the upper panel. The policy below is their softmax: every action keeps some probability, and only differences between preferences count. Divide them by a small temperature and the policy becomes almost greedy.',
    p: { T: ['temperature', 0.1, 5, 0.05, 1] },
    init: () => ({ f: [1.2, 0.3, -0.5, 0.8] }),
    draw(g, p, d) {
      const pi = M.softmax(d.f, p.T), cats = ['a\u2081', 'a\u2082', 'a\u2083', 'a\u2084'], H = M.entropy(pi), best = pi.indexOf(Math.max(...pi));
      g.frame({ box: [0, 0, 1, 0.46], x: [0, 4], y: [-3, 3], cats, title: 'preferences (drag)', yt: [-2, 0, 2] }).bars(d.f, { c: 1, gap: 0.55 });
      d.f.forEach((v, i) => g.handle('f' + i, i + 0.5, v, { c: 1, r: 5.5, on: (x, y) => { d.f[i] = clamp(Math.round(y * 10) / 10, -3, 3); } }));
      g.frame({ box: [0, 0.46, 1, 1], x: [0, 4], y: [0, 1], cats, title: 'policy \u03C0(a | s)', yt: [0, 0.5, 1] }).bars(pi, { c: 0, gap: 0.55, val: (v) => f(v, 2) });
      return 'The policy picks $a_' + (best + 1) + '$ with probability **' + f(pi[best], 2) + '**. Its entropy is ' + f(H, 2) + ' nats, between 0 (always the same action) and $\\log 4$ = 1.39 (all four equally likely). Adding the same number to every preference changes nothing.';
    }
  });

  /* ---------- chapter 14 ---------- */
  L.add('d:proximal policy optimization', {
    name: 'The clipped objective of PPO',
    hint: 'The horizontal axis is how much more likely the new policy makes an action than the old one did. Drag the point: once the ratio leaves the band around 1 in the direction that would help, the objective stops rewarding it, so one batch of data cannot pull the policy far.',
    p: { r: ['probability ratio, new / old', 0, 2.5, 0.01, 1.4], eps: ['$\\epsilon$ clip range', 0.05, 0.5, 0.01, 0.2] },
    draw(g, p) {
      const clipr = (r) => clamp(r, 1 - p.eps, 1 + p.eps), Lc = (r, A) => Math.min(r * A, clipr(r) * A);
      g.frame({ x: [0, 2.5], y: [-2.6, 2.6], xl: 'probability ratio r = \u03C0_new(a | s) / \u03C0_old(a | s)', xn: 'r', yl: 'objective' }).rect(1 - p.eps, -2.6, 1 + p.eps, 2.6, { fill: 'accent', al: 0.1 });
      g.fn((r) => r, { c: 0, w: 1.2, dash: [4, 4], al: 0.7 }).fn((r) => -r, { c: 1, w: 1.2, dash: [4, 4], al: 0.7 }).fn((r) => Lc(r, 1), { c: 0, w: 2.6, name: 'advantage +1', n: 400 }).fn((r) => Lc(r, -1), { c: 1, w: 2.6, name: 'advantage \u22121', n: 400 });
      g.dot(p.r, Lc(p.r, -1), { c: 1, r: 5 }).handle('r', p.r, Lc(p.r, 1), { c: 0, on: (x) => ({ r: x }) }).legend([[0, 'a good action (advantage +1)'], [1, 'a bad action (advantage \u22121)'], ['ink2', 'without clipping', true]], { at: 'left' });
      return 'At ratio **' + f(p.r) + '**: the objective is ' + f(Lc(p.r, 1)) + ' for the good action and ' + f(Lc(p.r, -1)) + ' for the bad one. ' + (p.r > 1 + p.eps ? 'Above 1 + $\\epsilon$ = ' + f(1 + p.eps) + ' the good action earns nothing more (flat, no gradient), while making the bad action this much more likely is still penalized in full.' : p.r < 1 - p.eps ? 'Below 1 \u2212 $\\epsilon$ = ' + f(1 - p.eps) + ' the bad action earns nothing more for being suppressed further, while suppressing the good one is still penalized in full.' : 'Inside the band the objective is the plain policy-gradient one.');
    }
  });

  /* ---------- chapter 15 ---------- */
  L.add('d:latent variable model', {
    name: 'A simple prior pushed through a decoder',
    hint: 'A code $z$ is drawn from the bell at the bottom, sent through the decoder (the blue curve) and blurred by a little noise. The green shape on the right is the resulting density of $x$. Bend the decoder and one bell turns into two bumps: all the structure of $p(x)$ sits in the decoder.',
    p: { a: ['linear part of the decoder', 0, 1.5, 0.05, 0.3], b: ['bend of the decoder', -2.5, 2.5, 0.05, 1.8], s: ['noise of the decoder', 0.05, 1, 0.05, 0.25] },
    draw(g, p) {
      const dec = (z) => p.a * z + p.b * Math.tanh(2 * z), zs = M.lin(241, -4, 4), wz = zs.map((z) => M.npdf(z, 0, 1)), px = (x) => M.sum(zs.map((z, i) => wz[i] * M.npdf(x, dec(z), p.s))) * (8 / 240);
      g.frame({ x: [-3, 4.2], y: [-4, 4], xl: 'latent code z', yl: 'data x', xt: [-3, -2, -1, 0, 1, 2, 3] });
      g.band((z) => -4 + 2.2 * M.npdf(z, 0, 1), -4, { c: 1, al: 0.3, from: -3, to: 3 }).band((z) => dec(z) + p.s, (z) => dec(z) - p.s, { c: 0, al: 0.16, from: -3, to: 3 }).fn(dec, { c: 0, w: 2.6, from: -3, to: 3 });
      const c = g.c, fr = g.fr, xs = M.lin(161, -4, 4), dn = xs.map(px), mx = Math.max(...dn, 1e-9);
      c.fillStyle = g.col('good'); c.globalAlpha = 0.4; c.beginPath(); c.moveTo(fr.X(3.1), fr.Y(-4)); xs.forEach((x, i) => c.lineTo(fr.X(3.1 + 1.05 * dn[i] / mx), fr.Y(x))); c.lineTo(fr.X(3.1), fr.Y(4)); c.closePath(); c.fill(); c.globalAlpha = 1;
      g.text(3.65, 4, 'p(x)', { dy: 10, size: 12, bold: true, c: 'good' }).text(0, -4, 'prior p(z)', { dy: -30, size: 11.5, c: 1 });
      let modes = 0; for (let i = 1; i < dn.length - 1; i++) if (dn[i] > dn[i - 1] && dn[i] >= dn[i + 1] && dn[i] > 0.05 * mx) modes++;
      return '$p(x) = \\int p(x \\mid z)\\,p(z)\\,dz$ here has **' + modes + '** ' + (modes === 1 ? 'bump' : 'bumps') + ', although the prior has one. Where the decoder is flat, many codes land on nearly the same $x$ and the density piles up; where it is steep, the density is thin. Computing the integral is easy in one dimension and hopeless in hundreds, which is why the VAE settles for a lower bound.';
    }
  });

  const klg = (m1, s1, m2, s2) => Math.log(s2 / s1) + (s1 * s1 + (m1 - m2) * (m1 - m2)) / (2 * s2 * s2) - 0.5;
  L.add('d:kullback-leibler divergence', {
    name: 'The divergence between two bells, in both directions', wide: true, grab: true, h: 290,
    hint: 'Drag the blue density $q$ by its peak and by its side dot. The lower panel shows what is being added up, $q \\log(q/p)$. Make $q$ narrow and then wide: the two directions of the divergence react very differently, which is why it is not a distance.',
    x: { m: 1.2, s: 0.7 },
    draw(g, p) {
      const q = (x) => M.npdf(x, p.m, p.s), pr = (x) => M.npdf(x, 0, 1), integ = (x) => { const a = q(x), b = pr(x); return a > 1e-300 && b > 1e-300 ? a * Math.log(a / b) : 0; }, top = Math.min(2.4, Math.max(0.5, q(p.m)) * 1.15);
      g.frame({ box: [0, 0, 1, 0.54], x: [-5, 5], y: [0, top], xn: 'x', title: 'the two densities' }).band(pr, 0, { c: 1, al: 0.14 }).fn(pr, { c: 1, w: 2.2, name: 'p' }).band(q, 0, { c: 0, al: 0.14 }).fn(q, { c: 0, w: 2.5, name: 'q' });
      g.handle('m', p.m, Math.min(q(p.m), top), { c: 0, on: (x) => ({ m: clamp(x, -4, 4) }) }).handle('s', p.m + p.s, Math.min(q(p.m + p.s), top), { c: 0, r: 5.5, on: (x, y, pp) => ({ s: clamp(Math.abs(x - pp.m), 0.15, 3) }) }).legend([[0, 'q (drag)'], [1, 'p, a standard normal']], { at: p.m > 0 ? 'left' : 'right' });
      const ys = M.lin(201, -5, 5).map(integ), hi = Math.max(0.2, ...ys) * 1.15, lo = Math.min(-0.05, ...ys) * 1.3;
      g.frame({ box: [0, 0.52, 1, 1], x: [-5, 5], y: [lo, hi], xl: 'x', xn: 'x', title: 'q(x) log(q(x) / p(x)): its area is KL(q \u2016 p)' }).band(integ, 0, { c: 2, al: 0.3 }).fn(integ, { c: 2, w: 2, name: 'integrand', n: 300 });
      const a = klg(p.m, p.s, 0, 1), b = klg(0, 1, p.m, p.s);
      return '$\\mathrm{KL}(q \\Vert p)$ = **' + f(a, 3) + '** nats and $\\mathrm{KL}(p \\Vert q)$ = **' + f(b, 3) + '** nats. Both are 0 only when the two densities coincide, and neither is ever negative, although the function being added up dips below 0 where $q < p$. $\\mathrm{KL}(q \\Vert p)$ punishes $q$ for putting mass where $p$ has little; the other direction punishes $q$ for missing places where $p$ has mass.';
    }
  });

  /* ---------- chapter 17 ---------- */
  const SCHED = { T: 1000, lin: (bT) => { const out = [1]; for (let t = 1; t <= 1000; t++) out.push(out[t - 1] * (1 - (1e-4 + (bT - 1e-4) * (t - 1) / 999))); return out; },
    cos: () => { const s = 0.008, fz = (t) => Math.pow(Math.cos((t / 1000 + s) / (1 + s) * Math.PI / 2), 2), f0 = fz(0); return M.lin(1001, 0, 1000).map((t) => fz(t) / f0); } };
  L.add('d:noise schedule', {
    name: 'How much signal is left at each step',
    hint: 'Drag the marker along the steps. The blue curve is how much of the data point survives, the orange one how much noise it carries. Compare the two schedules: the linear one destroys the signal early and spends many late steps on almost pure noise; the cosine one spreads the work more evenly.',
    o: { sc: ['Schedule', [['lin', 'Linear in $\\beta_t$'], ['cos', 'Cosine']], 'lin'] },
    p: { t: ['$t$ step', 0, 1000, 10, 300], bT: ['$\\beta_T$ (linear schedule)', 0.005, 0.05, 0.001, 0.02] },
    draw(g, p) {
      const ab = p.sc === 'lin' ? SCHED.lin(p.bT) : SCHED.cos(), other = p.sc === 'lin' ? SCHED.cos() : SCHED.lin(p.bT), at = (v, t) => v[Math.round(clamp(t, 0, 1000))];
      g.frame({ x: [0, 1000], y: [0, 1.05], xl: 'step t', xn: 't', yl: 'share of the standard deviation' }).fn((t) => Math.sqrt(at(other, t)), { c: 0, w: 1.3, al: 0.45, dash: [5, 4] }).fn((t) => Math.sqrt(1 - at(other, t)), { c: 1, w: 1.3, al: 0.45, dash: [5, 4] });
      g.fn((t) => Math.sqrt(at(ab, t)), { c: 0, w: 2.6, name: 'signal' }).fn((t) => Math.sqrt(1 - at(ab, t)), { c: 1, w: 2.6, name: 'noise' }).vline(p.t, { c: 'ink2' }).dot(p.t, Math.sqrt(1 - ab[p.t]), { c: 1, r: 5 }).handle('t', p.t, Math.sqrt(ab[p.t]), { c: 0, on: (x) => ({ t: x }) });
      g.legend([[0, 'signal \u221A\u0101\u209C'], [1, 'noise \u221A(1 \u2212 \u0101\u209C)'], ['ink2', 'the other schedule', true]], { at: 'left', v: 'bottom' });
      const a = ab[p.t], half = ab.findIndex((v) => v <= 0.5);
      return 'At $t$ = **' + p.t + '**: $\\bar\\alpha_t$ = ' + f(a, 3) + ', so $x_t$ = ' + f(Math.sqrt(a), 2) + '$\\,x_0$ + ' + f(Math.sqrt(1 - a), 2) + '$\\,\\epsilon$ and the signal-to-noise ratio $\\bar\\alpha_t/(1-\\bar\\alpha_t)$ is **' + f(a / Math.max(1e-12, 1 - a)) + '**. Signal and noise are equal at step ' + (half < 0 ? 'none' : half) + '; at the last step $\\bar\\alpha_T$ = ' + f(ab[1000], 4) + '.';
    }
  });

  L.add('d:closed-form forward jump', {
    name: 'Noising a data point in one jump', grab: true,
    hint: 'Drag the data point $x_0$ along the axis and move $t$. No stepping is needed: $x_t$ is drawn directly from a bell centred at $\\sqrt{\\bar\\alpha_t}\\,x_0$. As $t$ grows the centre slides to 0 and the bell widens into the standard normal (dashed), whatever $x_0$ was.',
    p: { t: ['$t$ step', 0, 100, 1, 25] },
    x: { x0: 2.2, seed: 1 }, b: [['New noise', (p) => { p.seed++; }]],
    draw(g, p) {
      const ab = L.lib.diff.abar(0.1)[p.t], mu = Math.sqrt(ab) * p.x0, sd = Math.sqrt(1 - ab), r = M.rng(p.seed + 240), eps = Array.from({ length: 40 }, () => r.n());
      const dens = (x) => (sd < 1e-6 ? 0 : M.npdf(x, mu, sd)), top = 1.3;
      g.frame({ x: [-4, 4], y: [0, top], xl: 'value', xn: 'x', yl: 'density' }).fn((x) => M.npdf(x, 0, 1), { c: 'ink2', w: 1.5, dash: [5, 4], name: 'N(0, 1)' }).band((x) => Math.min(top, dens(x)), 0, { c: 0, al: 0.16 }).fn((x) => Math.min(top * 1.5, dens(x)), { c: 0, w: 2.5, name: 'density of x\u209C', n: 400 });
      eps.forEach((e) => g.dot(mu + sd * e, 0.03, { c: 0, r: 3, ring: false, al: 0.7 }));
      g.seg(p.x0, 0.14, mu, 0.14, { c: 'accent', w: 2, arrow: true }).handle('x0', p.x0, 0.14, { c: 'accent', label: 'x\u2080', on: (x) => ({ x0: clamp(x, -3.5, 3.5) }) }).legend([[0, 'x\u209C given x\u2080'], ['ink2', 'pure noise, N(0, 1)', true]]);
      return 'At $t$ = **' + p.t + '**, $\\bar\\alpha_t$ = ' + f(ab, 3) + ': $x_t$ is centred at $\\sqrt{\\bar\\alpha_t}\\,x_0$ = ' + f(Math.sqrt(ab), 2) + ' \u00D7 ' + f(p.x0) + ' = **' + f(mu) + '** with standard deviation $\\sqrt{1 - \\bar\\alpha_t}$ = **' + f(sd) + '**. The 40 dots are samples made in one jump each, $x_t = \\sqrt{\\bar\\alpha_t}\\,x_0 + \\sqrt{1-\\bar\\alpha_t}\\,\\epsilon$: this is what makes training cheap.';
    }
  });

  /* ---------- chapter 18 ---------- */
  L.add('d:adjacency matrix', {
    name: 'A graph and its matrices', wide: true, grab: true, h: 280,
    hint: 'Tap a cell of the matrix to add or remove an edge, and drag the nodes to tidy the drawing. Then switch between the adjacency matrix, the degree matrix and the two Laplacians built from them.',
    o: { view: ['Matrix', [['A', '$A$'], ['D', '$D$'], ['L', '$L = D - A$'], ['N', '$L_{\\text{sym}}$']], 'A'] },
    init: () => ({ pos: [[-1.1, 0.9], [0.2, 1.2], [1.2, 0.4], [0.9, -0.9], [-0.4, -1.1], [-1.3, -0.2]], A: [[0, 1, 0, 0, 0, 1], [1, 0, 1, 0, 0, 1], [0, 1, 0, 1, 0, 0], [0, 0, 1, 0, 1, 0], [0, 0, 0, 1, 0, 1], [1, 1, 0, 0, 1, 0]] }),
    draw(g, p, d) {
      const n = 6, A = d.A, deg = A.map((r) => M.sum(r)), E = []; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (A[i][j]) E.push([i, j]);
      const Mx = A.map((r, i) => r.map((v, j) => (p.view === 'A' ? v : p.view === 'D' ? (i === j ? deg[i] : 0) : p.view === 'L' ? (i === j ? deg[i] : -v) : (i === j ? (deg[i] ? 1 : 0) : v ? -1 / Math.sqrt(deg[i] * deg[j]) : 0))));
      g.frame({ box: [0, 0, 0.46, 1], x: [-1.8, 1.8], y: [-1.6, 1.6], equal: true, bare: true });
      E.forEach((e) => g.seg(d.pos[e[0]][0], d.pos[e[0]][1], d.pos[e[1]][0], d.pos[e[1]][1], { c: 'ink2', w: 2.2, al: 0.8 }));
      d.pos.forEach((q, i) => g.handle('n' + i, q[0], q[1], { c: i % 4, r: 12, on: (x, y) => { q[0] = clamp(x, -1.7, 1.7); q[1] = clamp(y, -1.5, 1.5); } }).text(q[0], q[1], String(i + 1), { bold: true, size: 12.5, c: 'surface', halo: false }));
      const lab = M.lin(n, 1, n).map(String), geo = g.heat(Mx, { box: [0.46, 0, 1, 1], rows: lab, cols: lab, div: true, num: (v) => (Number.isInteger(v) ? String(v).replace('-', '\u2212') : f(v, 2)), title: { A: 'adjacency matrix A (tap a cell)', D: 'degree matrix D (tap a cell)', L: 'Laplacian L = D \u2212 A (tap a cell)', N: 'normalized Laplacian (tap a cell)' }[p.view], m: { l: 30, t: 44 } });
      g.pick('cell', geo, (i, j, pp, dd) => { if (i !== j) { const v = dd.A[i][j] ? 0 : 1; dd.A[i][j] = v; dd.A[j][i] = v; } }, { once: true });
      return 'This graph has **' + E.length + '** ' + (E.length === 1 ? 'edge' : 'edges') + ', and the degrees of its six nodes are ' + deg.join(', ') + '. ' + { A: '$A$ is symmetric because the edges have no direction, and each row sum is the degree of that node.', D: '$D$ carries the degrees on its diagonal and nothing else.', L: 'Every row of $L$ sums to 0, so a constant signal is sent to 0: it is the smoothest signal there is.', N: 'Dividing by the square roots of the degrees puts 1 on the diagonal and keeps the eigenvalues between 0 and 2, whatever the degrees are.' }[p.view];
    }
  });

  /* ---------- chapter 19 ---------- */
  L.add('d:renormalization trick', {
    name: 'Why the self-loops are added before normalizing', wide: true, h: 290,
    hint: 'The dots are the eigenvalues of the matrix that one layer multiplies by. Without the trick they reach up to 2, so stacking layers doubles some signals again and again. With it they stay between \u22121 and 1. Raise the number of layers and compare the two curves.',
    p: { k: ['layers stacked', 0, 12, 1, 6] },
    draw(g, p, d) {
      if (!d.e1) { const G8 = L.lib.g8, n = 8, A = Array.from({ length: n }, () => new Array(n).fill(0)); G8.edges.forEach((e) => { A[e[0]][e[1]] = A[e[1]][e[0]] = 1; });
        const deg = A.map((r) => M.sum(r)), S1 = A.map((r, i) => r.map((v, j) => (i === j ? 1 : 0) + v / Math.sqrt(deg[i] * deg[j]))), dt = deg.map((v) => v + 1), S2 = A.map((r, i) => r.map((v, j) => ((i === j ? 1 : 0) + v) / Math.sqrt(dt[i] * dt[j])));
        d.e1 = M.eigSym(S1); d.e2 = M.eigSym(S2); const r = M.rng(7), x0 = Array.from({ length: n }, () => r.n()), run = (S) => { let x = x0.slice(); const out = [M.norm(x)]; for (let k = 0; k < 12; k++) { x = S.map((row) => M.dot(row, x)); out.push(M.norm(x)); } return out.map((v) => v / out[0]); }; d.n1 = run(S1); d.n2 = run(S2); }
      g.frame({ box: [0, 0, 1, 0.4], x: [-1.2, 2.2], y: [0, 3], yt: [], title: 'eigenvalues of the propagation matrix', grid: false }).rect(-1, 0, 1, 3, { fill: 'good', al: 0.1 }).vline(1, { c: 'ink2' }).vline(-1, { c: 'ink2' });
      g.seg(-1.2, 2, 2.2, 2, { c: 'line2', w: 2 }).seg(-1.2, 1, 2.2, 1, { c: 'line2', w: 2 }); d.e1.forEach((v) => g.dot(v, 2, { c: 1, r: 6 })); d.e2.forEach((v) => g.dot(v, 1, { c: 0, r: 6 }));
      g.text(-1.18, 2, 'I + D\u207B\u00BD A D\u207B\u00BD', { a: 'left', dy: -14, size: 11.5, bold: true, c: 1 }).text(-1.18, 1, 'with self-loops:  D\u0303\u207B\u00BD (A + I) D\u0303\u207B\u00BD', { a: 'left', dy: -14, size: 11.5, bold: true, c: 0 });
      g.frame({ box: [0, 0.4, 1, 1], x: [0, 12], y: [0.01, 10000], logy: true, xl: 'layers stacked', xn: 'layers', title: 'size of a random signal after k layers', yt: [0.01, 1, 100, 10000] }).hline(1, { c: 'ink2' }).path(d.n1.map((v, k) => [k, v]), { c: 1, w: 2.5 }).path(d.n2.map((v, k) => [k, v]), { c: 0, w: 2.5 }).dot(p.k, d.n1[p.k], { c: 1, r: 5 }).handle('k', p.k, d.n2[p.k], { c: 0, on: (x) => ({ k: x }) });
      return 'Largest eigenvalue: **' + f(d.e1[7], 2) + '** without the trick, **' + f(d.e2[7], 2) + '** with it. After ' + p.k + ' layers a random signal on this 8-node graph has grown by the factor **' + f(d.n1[p.k]) + '** without it and is at **' + f(d.n2[p.k], 2) + '** with it. An eigenvalue above 1 is multiplied in at every layer, which is what makes deep stacks of the plain operator unstable.';
    }
  });

  /* ---------- chapter 20 ---------- */
  L.add('d:probably approximately correct learning', {
    name: 'Probably, and approximately, correct',
    hint: 'A learner sees $m$ random numbers between 0 and 1, labeled by a hidden threshold, and picks a threshold that fits them. The histogram shows its true error over 2,000 different training sets. Raise $m$ and the errors bunch up at 0; the red part, the runs that are worse than $\\epsilon$, shrinks below any $\\delta$ you like.',
    p: { m: ['$m$ training examples', 5, 200, 5, 40], eps: ['$\\epsilon$ accuracy wanted', 0.01, 0.3, 0.01, 0.08] },
    x: { seed: 1 }, b: [['New training sets', (p) => { p.seed++; }]],
    draw(g, p) {
      const r = M.rng(p.seed + 260), R = 2000, errs = []; let badc = 0;
      for (let q = 0; q < R; q++) { let best = 1; for (let i = 0; i < p.m; i++) { const x = r(); if (x >= 0.5 && x < best) best = x; } const e = best - 0.5; errs.push(e); if (e > p.eps) badc++; }
      const n = 40, X = 0.4, cnt = new Array(n).fill(0); errs.forEach((e) => { const k = Math.min(n - 1, Math.floor(e / X * n)); cnt[k]++; }); const top = Math.max(...cnt) / R * 1.15;
      g.frame({ x: [0, X], y: [0, top], xl: 'true error of the learned threshold', yl: 'share of training sets' });
      cnt.forEach((c, k) => { const a = k * X / n, b = (k + 1) * X / n; if (c) g.rect(a, 0, b, c / R, { fill: a >= p.eps ? 'bad' : 0, al: 0.8 }); });
      g.vline(p.eps, { c: 'ink', w: 1.8 }).handle('e', p.eps, top * 0.8, { c: 'ink', label: '\u03B5', on: (x) => ({ eps: x }) });
      const th = Math.pow(1 - p.eps, p.m);
      return 'In **' + f(100 * badc / R, 1) + '%** of the 2,000 training sets the learned threshold has an error above $\\epsilon$ = ' + f(p.eps) + ' (theory: $(1-\\epsilon)^m$ = ' + f(100 * th, 1) + '%). So with $m$ = ' + p.m + ' examples this learner is approximately correct, within ' + f(p.eps) + ', with probability about **' + f(1 - badc / R, 3) + '**. To guarantee a failure rate $\\delta$ it needs $m \\ge \\ln(1/\\delta)/\\epsilon$ examples.';
    }
  });

  L.add('d:shattering', {
    name: 'Which labelings can a straight line produce', grab: true, h: 300,
    hint: 'Drag the points; tap a point to flip its label. The strip at the bottom shows every possible labeling of these points: green if some straight line produces it, red if none does. Three points that are not in a row are shattered. Try to find four points that are: there are none.',
    p: { n: ['number of points', 3, 4, 1, 3] },
    init: () => ({ pts: [[-1.2, -0.6], [1.1, -0.9], [0.1, 1.1], [1.5, 0.9]], lab: [1, -1, 1, -1] }),
    draw(g, p, d) {
      const n = p.n, pts = d.pts.slice(0, n), all = 1 << n, cur = pts.map((q, i) => [q[0], q[1], d.lab[i]]), ok = [];
      for (let m = 0; m < all; m++) { const lb = pts.map((q, i) => [q[0], q[1], (m >> i) & 1 ? 1 : -1]), same = lb.every((q) => q[2] === lb[0][2]); const s = same ? { margin: 1 } : L.lib.sepLine(lb); ok.push(!!(s && s.margin > 1e-3)); }
      const cnt = ok.filter(Boolean).length, mcur = d.lab.slice(0, n).reduce((a, v, i) => a + (v > 0 ? 1 << i : 0), 0), s = cur.every((q) => q[2] === cur[0][2]) ? null : L.lib.sepLine(cur);
      g.frame({ x: [-2.6, 2.6], y: [-2.3, 1.9], equal: true, bare: true, m: { l: 6, r: 6, t: 6, b: 46 } });
      if (s && s.margin > 1e-3) { const t = [-s.w[1], s.w[0]], c0 = [s.c * s.w[0], s.c * s.w[1]]; g.path([[c0[0] - 20 * t[0], c0[1] - 20 * t[1]], [c0[0] + 20 * t[0], c0[1] + 20 * t[1]]], { c: 'ink', w: 2.4 }); }
      else if (!ok[mcur]) g.text(0, 1.75, 'no straight line gives this labeling', { size: 12.5, bold: true, c: 'bad' });
      pts.forEach((q, i) => g.handle('p' + i, q[0], q[1], { c: d.lab[i] > 0 ? 0 : 1, r: 10, on: (x, y) => { q[0] = clamp(x, -2.4, 2.4); q[1] = clamp(y, -1.6, 1.6); }, tap: (pp, dd) => { dd.lab[i] = -dd.lab[i]; } }));
      const P = g.pix(), cw = Math.min(30, (g.w - 20) / all), x0 = (g.w - cw * all) / 2, y0 = g.h - 38;
      for (let m = 0; m < all; m++) { P.box(x0 + m * cw + 2, y0, cw - 4, 22, { fill: ok[m] ? 'good' : 'bad', round: 5, al: m === mcur ? 1 : 0.45, c: m === mcur ? 'ink' : null, w: 2.5 }); }
      g.zone('strip', x0, y0 - 4, cw * all, 30, (sx, sy, pp, dd) => { const m = clamp(Math.floor((sx - x0) / cw), 0, all - 1); for (let i = 0; i < n; i++) dd.lab[i] = (m >> i) & 1 ? 1 : -1; });
      P.text(g.w / 2, g.h - 7, 'all ' + all + ' labelings of these points (tap one)', { size: 11.5, c: 'ink2', halo: false });
      return 'A straight line can produce **' + cnt + '** of the ' + all + ' labelings of these ' + n + ' points, so the set is ' + (cnt === all ? '**shattered**.' : '**not shattered**.') + (n === 3 ? (cnt === all ? ' Some set of 3 points is shattered, so the VC dimension of lines in the plane is at least 3.' : ' These three are in a row; move one off the line and all 8 labelings become possible.') : ' No set of 4 points in the plane is ever shattered by lines (at best 14 of 16), so the VC dimension of lines is exactly 3.');
    }
  });

  L.add('d:uniform convergence', {
    name: 'Training risk and true risk of every hypothesis at once',
    hint: 'Each point on the horizontal axis is one hypothesis: a threshold. The blue curve is its true risk and the orange one its risk on a sample. Raise $m$: the orange curve closes in on the blue one everywhere at the same time, and that is exactly when the best-looking hypothesis is also nearly the best.',
    p: { lm: ['$m$ training examples', 1, 3.5, 0.05, 2, (v) => int(Math.pow(10, v))] },
    x: { seed: 1 }, b: [['New sample', (p) => { p.seed++; }]],
    draw(g, p) {
      const m = Math.round(Math.pow(10, p.lm)), r = M.rng(p.seed + 280), xs = [], ys = []; for (let i = 0; i < m; i++) { const x = r(); xs.push(x); ys.push((x >= 0.5 ? 1 : 0) ^ (r() < 0.15 ? 1 : 0)); }
      const th = M.lin(101, 0, 1), LD = (t) => 0.15 + 0.7 * Math.abs(t - 0.5), LS = th.map((t) => { let e = 0; for (let i = 0; i < m; i++) if ((xs[i] >= t ? 1 : 0) !== ys[i]) e++; return e / m; });
      let sup = 0, at = 0, bi = 0; th.forEach((t, i) => { const gp = Math.abs(LS[i] - LD(t)); if (gp > sup) { sup = gp; at = i; } if (LS[i] < LS[bi]) bi = i; });
      g.frame({ x: [0, 1], y: [0, 0.62], xl: 'hypothesis: threshold \u03B8', xn: '\u03B8', yl: 'risk' }).fn(LD, { c: 0, w: 2.6, name: 'true risk', n: 400 }).path(th.map((t, i) => [t, LS[i]]), { c: 1, w: 2 });
      g.seg(th[at], LD(th[at]), th[at], LS[at], { c: 'bad', w: 3 }).dot(th[bi], LS[bi], { c: 1, r: 5.5 }).dot(th[bi], LD(th[bi]), { c: 0, r: 5.5 }).legend([[0, 'true risk'], [1, 'risk on the sample'], ['bad', 'largest gap']]);
      return 'With $m$ = **' + int(m) + '** examples the largest gap between the two curves, over all 101 hypotheses, is **' + f(sup, 3) + '** (red). The hypothesis with the lowest training risk is $\\theta$ = ' + f(th[bi], 2) + '; its true risk is ' + f(LD(th[bi]), 3) + ', against 0.150 for the best one. It can never be worse than the best by more than twice the largest gap.';
    }
  });
})();
