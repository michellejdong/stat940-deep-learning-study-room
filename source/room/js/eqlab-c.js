/* Plots for the equations of chapters 11 to 15: language-model objectives, reinforcement learning, learning from human feedback,
   random features and variational autoencoders. */
(() => {
  'use strict';
  const L = window.EqLab, M = L.M, f = L.fmt, sig = M.sig, clamp = M.clamp;
  const pct = (v) => Math.round(100 * v) + '%', sp = (u) => (u > 30 ? u : Math.log(1 + Math.exp(u))), int = (v) => Math.round(v).toLocaleString('en-US');

  /* ---------- chapter 11 ---------- */
  L.add('pretrain:eq:lm', {
    name: 'The loss of a language model, token by token', wide: true, h: 300,
    hint: 'Drag one probability down toward 0: its bar in the lower panel shoots up and soon outweighs all the others. The loss punishes being confidently wrong far more than it rewards being confidently right.',
    init: () => ({ p: [0.2, 0.05, 0.3, 0.6, 0.7, 0.4] }),
    draw(g, p, d) {
      const tok = ['the', 'cat', 'sat', 'on', 'the', 'mat'], T = tok.length, nl = d.p.map((v) => -Math.log(v)), Ls = M.sum(nl);
      g.frame({ box: [0, 0, 1, 0.5], x: [0, T], y: [0, 1], cats: tok, title: 'probability the model gave to the token that came next (drag)', yt: [0, 0.5, 1] }).bars(d.p, { c: 0, gap: 0.5 });
      d.p.forEach((v, t) => g.handle('p' + t, t + 0.5, v, { c: 0, r: 5.5, on: (x, y) => { d.p[t] = clamp(Math.round(y * 100) / 100, 0.01, 1); } }));
      g.frame({ box: [0, 0.5, 1, 1], x: [0, T], y: [0, 5], cats: tok, title: 'its share of the loss, \u2212log p', yt: [0, 2, 4] }).bars(nl, { c: 1, gap: 0.5, val: (v) => f(v, 2) });
      const worst = nl.indexOf(Math.max(...nl));
      return 'Loss $\\mathcal{L}$ = **' + f(Ls, 2) + '** nats for ' + T + ' tokens, ' + f(Ls / T, 2) + ' per token. Perplexity $e^{\\mathcal{L}/T}$ = **' + f(Math.exp(Ls / T), 2) + '**: the model is as unsure as if it chose among that many equally likely tokens. "' + tok[worst] + '" alone accounts for ' + pct(nl[worst] / (Ls || 1)) + ' of the loss.';
    }
  });

  L.add('pretrain:eq:mlm', {
    name: 'Which positions a masked language model is trained on', wide: true, h: 190,
    hint: 'Press "New masking" a few times: the count of chosen positions scatters around 15%. Then compare with the line above it in the readout: a causal model is trained on every position of the same text.',
    p: { n: ['tokens in the sequence', 20, 120, 10, 60], rate: ['share of positions chosen', 0.05, 0.5, 0.01, 0.15] },
    x: { seed: 6 }, b: [['New masking', (p) => { p.seed++; }]],
    draw(g, p) {
      const r = M.rng(p.seed + 500), st = Array.from({ length: p.n }, () => { if (r() >= p.rate) return 0; const u = r(); return u < 0.8 ? 1 : u < 0.9 ? 2 : 3; }), cnt = [0, 1, 2, 3].map((k) => st.filter((v) => v === k).length), P = g.pix();
      const per = g.w < 520 ? 20 : 30, rows = Math.ceil(p.n / per), cw = Math.min(28, (g.w - 24) / per), ch = Math.min(28, (g.h - 70) / rows - 4), x0 = (g.w - cw * per) / 2;
      const col = [null, 'accent', 1, 3], name = ['left alone', 'replaced by [MASK]', 'replaced by a random token', 'chosen, token kept'], order = [1, 2, 3, 0];
      g.font(11.5); const items = order.map((k) => ({ k, s: name[k] + ': ' + cnt[k] })), wd = items.map((it) => 19 + g.c.measureText(it.s).width + 18), oneRow = M.sum(wd) <= g.w - 24, legH = oneRow ? 18 : 40, y0 = Math.max(8, (g.h - (rows * (ch + 4) + 14 + legH)) / 2);
      st.forEach((k, i) => { const x = x0 + (i % per) * cw, y = y0 + Math.floor(i / per) * (ch + 4); P.box(x + 1.5, y, cw - 3, ch, { fill: k ? col[k] : 'surface2', c: k ? null : 'line2', round: 5, w: 1 }); if (k === 1 && cw > 15) P.text(x + cw / 2, y + ch / 2, 'M', { size: 10.5, c: 'surface', halo: false, bold: true }); });
      const ly = y0 + rows * (ch + 4) + 14, rowsOf = oneRow ? [items] : [items.slice(0, 2), items.slice(2)];
      rowsOf.forEach((row, ri) => { const tot = M.sum(row.map((it) => wd[items.indexOf(it)])); let lx = Math.max(8, (g.w - tot) / 2); row.forEach((it) => { P.box(lx, ly + ri * 21, 14, 14, { fill: it.k ? col[it.k] : 'surface2', c: it.k ? null : 'line2', round: 4 }); P.text(lx + 19, ly + ri * 21 + 7, it.s, { a: 'left', size: 11.5, halo: false, keep: false }); lx += wd[items.indexOf(it)]; }); });
      const sel = p.n - cnt[0];
      return '**' + sel + '** of ' + p.n + ' positions were chosen (' + f(p.rate * p.n, 1) + ' expected): ' + cnt[1] + ' became [MASK], ' + cnt[2] + ' a random token and ' + cnt[3] + ' kept their token. The loss is summed over these ' + sel + ' positions only. A causal language model reading the same text is trained on all ' + p.n + '.';
    }
  });

  /* ---------- chapter 12 ---------- */
  L.add('rl:eq:return', {
    name: 'Discounted return', wide: true,
    hint: 'Drag the reward bars. A late reward counts for little unless $\\gamma$ is close to 1: move the big reward to the far right, then raise $\\gamma$ and watch its blue bar grow back.',
    p: { ga: ['$\\gamma$ discount', 0, 0.99, 0.01, 0.9] },
    init: () => ({ r: [1, 0, 0, 2, 0, 0, 0, 1, 0, 0, 0, 0, 4, 0, 0] }),
    draw(g, p, d) {
      const n = d.r.length, w = d.r.map((v, k) => v * Math.pow(p.ga, k)), G = M.sum(w);
      g.frame({ x: [0, n], y: [-1, 5], cats: M.lin(n, 0, n - 1).map(String), xl: 'steps into the future, k', yt: [0, 2, 4] }).bars(d.r, { c: 1, k: 2, off: 0, gap: 0.2, al: 0.5 }).bars(w, { c: 0, k: 2, off: 1, gap: 0.2 });
      g.fn((x) => 4.6 * Math.pow(p.ga, x - 0.5), { c: 'ink2', w: 1.4, dash: [4, 4], from: 0.5, to: n - 0.5 });
      d.r.forEach((v, k) => g.handle('r' + k, k + 0.3, v, { c: 1, r: 5, on: (x, y) => { d.r[k] = clamp(Math.round(y * 4) / 4, -1, 5); } }));
      g.legend([[1, 'reward r'], [0, 'what it adds to G: \u03B3\u1D4F r'], ['ink2', 'shape of the weight \u03B3\u1D4F', true]]);
      const half = p.ga > 0 && p.ga < 1 ? Math.log(0.5) / Math.log(p.ga) : 0;
      return '$G_t$ = **' + f(G, 2) + '**, the blue bars added up; without discounting the rewards sum to ' + f(M.sum(d.r), 2) + '. ' + (p.ga === 0 ? 'With $\\gamma = 0$ only the immediate reward counts.' : 'The weight $\\gamma^k$ halves every ' + f(half, 1) + ' steps, and a reward of 1 at every step for ever would be worth $1/(1-\\gamma)$ = ' + f(1 / (1 - p.ga), 1) + '.');
    }
  });

  const GW = { n: 5, goal: [0, 4], pit: [2, 3], walls: [[1, 1], [2, 1]] };
  const gwSolve = (ga, c, opt, sweeps) => {
    const n = GW.n, is = (q, i, j) => q[0] === i && q[1] === j, wall = (i, j) => GW.walls.some((q) => is(q, i, j)), term = (i, j) => is(GW.goal, i, j) || is(GW.pit, i, j);
    let V = Array.from({ length: n }, () => new Array(n).fill(0));
    const step = (i, j, a) => { const ni = i + [-1, 0, 1, 0][a], nj = j + [0, 1, 0, -1][a]; return ni < 0 || nj < 0 || ni >= n || nj >= n || wall(ni, nj) ? [i, j] : [ni, nj]; };
    let used = 0; for (let it = 0; it < (sweeps == null ? 400 : sweeps); it++) { const W = V.map((r) => r.slice()); let dmax = 0; used = it + 1;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { if (wall(i, j) || term(i, j)) continue; const q = [0, 1, 2, 3].map((a) => { const s = step(i, j, a); return c + (is(GW.goal, s[0], s[1]) ? 1 : is(GW.pit, s[0], s[1]) ? -1 : 0) + ga * V[s[0]][s[1]]; }); W[i][j] = opt ? Math.max(...q) : M.mean(q); dmax = Math.max(dmax, Math.abs(W[i][j] - V[i][j])); }
      V = W; if (dmax < 1e-7) break; }
    return { V, wall, term, used };
  };
  L.lib.gw = { GW, solve: gwSolve };
  L.add('rl:eq:bellman', {
    three: true, name: 'The value of every state of a small grid world', view: { yaw: -0.55, pitch: 0.62 },
    hint: 'Turn the grid. The gold cell pays +1 on arrival and the dark red one \u22121; the grey blocks are walls. Lower $\\gamma$ and the values fall off faster with distance from the goal. Then switch to the random policy and look at the cells around the pit.',
    p: { ga: ['$\\gamma$ discount', 0.5, 0.99, 0.01, 0.9], c: ['reward for each step', -0.3, 0, 0.01, -0.04] },
    o: { pol: ['Policy', [['opt', 'Best: V*'], ['rand', 'Random']], 'opt'] },
    draw(g, p) {
      const n = GW.n, S = gwSolve(p.ga, p.c, p.pol === 'opt'), V = S.V, P = g.P, list = [];
      g.view3({ x: [0, n], y: [0, n], z: [-1, 1], zs: 0.5, bare: true, zoom: 1.12, cy: 0.5 });
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = [j + 0.06, j + 0.94], y = [n - 1 - i + 0.06, n - i - 0.06];
        if (S.wall(i, j)) list.push({ x, y, z: [-0.02, 0.1], c: L.mix(P.inkc, L.hex(P.surface2), P.dark ? 0.72 : 0.45), al: 0.95 });
        else if (i === GW.goal[0] && j === GW.goal[1]) list.push({ x, y, z: [0, 1], c: L.hex(P.gold) });
        else if (i === GW.pit[0] && j === GW.pit[1]) list.push({ x, y, z: [-1, 0], c: L.hex(P.bad) });
        else { const v = clamp(V[i][j], -1, 1); list.push({ x, y, z: v >= 0 ? [0, Math.max(v, 0.012)] : [v, 0], c: L.diverge(v * 0.95) }); } }
      g.boxes3(list);
      g.text3(0.5, 0.5, Math.max(0, V[n - 1][0]) + 0.16, 'start', { size: 11.5, bold: true }).text3(GW.goal[1] + 0.5, n - 0.5 - GW.goal[0], 1.16, '+1', { size: 12, bold: true }).text3(GW.pit[1] + 0.5, n - 0.5 - GW.pit[0], 0.16, '\u22121', { size: 12, bold: true });
      const start = V[n - 1][0], near = V[0][3];
      return (p.pol === 'opt' ? 'Under the best policy' : 'Under the policy that picks one of the four moves at random') + ' the start corner is worth **' + f(start, 2) + '** and the cell beside the goal **' + f(near, 2) + '**. ' + (p.pol === 'opt' ? 'Each further step from the goal multiplies the value by $\\gamma$ = ' + f(p.ga) + ' and adds the step reward ' + f(p.c) + '.' : 'Cells near the pit are low or negative: a random walker often falls in. The same equation, with an average over the actions in place of the maximum.');
    }
  });

  L.add('rl:eq:td', {
    name: 'Temporal-difference learning on a random walk', wide: true,
    hint: 'A walker starts in the middle and steps left or right at random; only the right end pays 1. Raise the number of episodes and the bars approach the true values. A large $\\alpha$ learns fast and jitters; a small one is slow and smooth. You can drag the hollow dots, the starting guesses.',
    p: { ep: ['episodes', 0, 300, 5, 40], al: ['$\\alpha$ step size', 0.01, 0.5, 0.01, 0.1] },
    x: { seed: 1 }, b: [['New walks', (p) => { p.seed++; }]],
    init: () => ({ v0: [0.5, 0.5, 0.5, 0.5, 0.5] }),
    draw(g, p, d) {
      const r = M.rng(p.seed + 700), V = [0].concat(d.v0, [0]), truth = [1, 2, 3, 4, 5].map((k) => k / 6);
      for (let e = 0; e < p.ep; e++) { let s = 3; while (s > 0 && s < 6) { const s2 = s + (r() < 0.5 ? -1 : 1), rew = s2 === 6 ? 1 : 0; V[s] += p.al * (rew + V[s2] - V[s]); s = s2; } }
      const est = V.slice(1, 6), rms = Math.sqrt(M.mean(est.map((v, i) => (v - truth[i]) * (v - truth[i]))));
      g.frame({ x: [0, 5], y: [0, 1.05], cats: ['A', 'B', 'C', 'D', 'E'], xl: 'state  (left end pays 0, right end pays 1)', yl: 'value V(s)', yt: [0, 0.5, 1] }).bars(est, { c: 0, gap: 0.45, val: (v) => f(v, 2) });
      g.path(truth.map((v, i) => [i + 0.5, v]), { c: 'ink', w: 1.6, dash: [5, 4] }); truth.forEach((v, i) => g.dot(i + 0.5, v, { c: 'ink', r: 4 }));
      d.v0.forEach((v, i) => g.handle('v' + i, i + 0.86, v, { c: 1, r: 5, on: (x, y) => { d.v0[i] = clamp(Math.round(y * 20) / 20, 0, 1); } }));
      g.legend([[0, 'estimate after ' + p.ep + ' episodes'], ['ink', 'true value k/6', true], [1, 'starting guess (drag)']], { at: 'left' });
      return 'After **' + p.ep + '** episodes with $\\alpha$ = ' + f(p.al) + ' the root-mean-square error against the true values 1/6, 2/6, \u2026, 5/6 is **' + f(rms, 3) + '**. Here $\\gamma = 1$ and every update uses only one step: $V(s) \\leftarrow V(s) + \\alpha\\,[r + V(s\') - V(s)]$.';
    }
  });

  const cliff = (p) => {
    const R = 4, C = 12, r = M.rng(p.seed + 900), Q = Array.from({ length: R * C }, () => [0, 0, 0, 0]), rets = [], dr = [-1, 0, 1, 0], dc = [0, 1, 0, -1], isCliff = (i, j) => i === 3 && j > 0 && j < 11;
    const pick = (s) => { if (r() < p.eps) return Math.floor(r() * 4); const q = Q[s]; let b = 0; for (let a = 1; a < 4; a++) if (q[a] > q[b]) b = a; return b; };
    for (let e = 0; e < p.ep; e++) { let i = 3, j = 0, a = pick(36), ret = 0;
      for (let t = 0; t < 300; t++) { let ni = clamp(i + dr[a], 0, R - 1), nj = clamp(j + dc[a], 0, C - 1), rew = -1, done = false; if (isCliff(ni, nj)) { rew = -100; ni = 3; nj = 0; } else if (ni === 3 && nj === 11) done = true;
        const s = i * C + j, s2 = ni * C + nj, a2 = pick(s2), tgt = done ? rew : rew + (p.mode === 'q' ? Math.max(...Q[s2]) : Q[s2][a2]); Q[s][a] += p.al * (tgt - Q[s][a]); ret += rew; i = ni; j = nj; a = a2; if (done) break; }
      rets.push(ret); }
    const path = [[3, 0]]; let i = 3, j = 0, ok = false;
    for (let t = 0; t < 60; t++) { const q = Q[i * C + j]; let b = 0; for (let a = 1; a < 4; a++) if (q[a] > q[b]) b = a; const ni = clamp(i + dr[b], 0, R - 1), nj = clamp(j + dc[b], 0, C - 1); if (isCliff(ni, nj) || (ni === i && nj === j)) break; i = ni; j = nj; path.push([i, j]); if (i === 3 && j === 11) { ok = true; break; } }
    return { Q, rets, path, ok, isCliff, R, C };
  };
  L.add('rl:eq:qlearning', {
    name: 'Q-learning on the cliff walk', wide: true, h: 230,
    hint: 'The agent walks from S to G; stepping off the cliff costs 100 and sends it back to S. Q-learning learns the shortest path, right along the edge, although its own exploring steps keep throwing it off. Switch the target to the action actually taken (SARSA) and the learned path moves away from the edge.',
    p: { ep: ['episodes', 0, 500, 10, 300], eps: ['$\\varepsilon$ exploring steps', 0, 0.4, 0.01, 0.1], al: ['$\\alpha$ step size', 0.05, 1, 0.05, 0.5] },
    o: { mode: ['Target uses', [['q', 'The best next action'], ['s', 'The action taken']], 'q'] },
    x: { seed: 1 }, b: [['New run', (p) => { p.seed++; }]],
    draw(g, p, d) {
      const key = [p.ep, p.eps, p.al, p.mode, p.seed].join('|'); if (d.key !== key) { d.key = key; d.res = cliff(p); }
      const S = d.res, V = Array.from({ length: S.R }, (_, i) => Array.from({ length: S.C }, (_, j) => (S.isCliff(i, j) ? NaN : Math.max(...S.Q[i * S.C + j])))), fin = [].concat(...V).filter(isFinite), lo = Math.min(-1, ...fin);
      const geo = g.heat(V, { box: [0, 0, 1, 1], min: lo, max: 0, cross: false, m: { l: 10, r: 10, t: 10, b: 10 } }), P = g.pix(), ar = ['\u2191', '\u2192', '\u2193', '\u2190'];
      for (let i = 0; i < S.R; i++) for (let j = 0; j < S.C; j++) { const x = geo.cx(j), y = geo.cy(i);
        if (S.isCliff(i, j)) { P.box(geo.x0 + j * geo.cw + 1, geo.y0 + i * geo.ch + 1, geo.cw - 2, geo.ch - 2, { fill: 'ink', round: 3, al: 0.85 }); continue; }
        if (i === 3 && j === 11) { P.text(x, y, 'G', { bold: true, size: 15, c: '#2b2140', halo: false }); continue; }
        const q = S.Q[i * S.C + j]; if (q.every((v) => v === 0)) continue; let b = 0; for (let a = 1; a < 4; a++) if (q[a] > q[b]) b = a;
        P.text(x, y - (i === 3 && j === 0 ? 8 : 0), ar[b], { size: Math.min(17, geo.cw * 0.5), c: (V[i][j] - lo) / (0 - lo || 1) > 0.55 ? '#2b2140' : '#fff', halo: false, bold: true }); }
      P.text(geo.cx(0), geo.cy(3) + 9, 'S', { bold: true, size: 12, c: '#fff', halo: false }); P.text(geo.cx(5.5), geo.cy(3), 'the cliff: \u2212100, back to S', { size: 12, c: 'surface', halo: false, bold: true });
      if (S.path.length > 1) { const c = g.c; c.strokeStyle = g.col('gold'); c.lineWidth = 3.5; c.globalAlpha = 0.9; c.beginPath(); S.path.forEach((q, k) => { const x = geo.cx(q[1]), y = geo.cy(q[0]) + 0.3 * geo.ch; if (k) c.lineTo(x, y); else c.moveTo(x, y); }); c.stroke(); c.globalAlpha = 1; }
      const last = S.rets.slice(-30), avg = last.length ? M.mean(last) : 0, edge = S.ok && S.path.filter((q) => q[0] === 2).length >= 10;
      return (p.ep === 0 ? 'Nothing has been learned yet.' : (S.ok ? 'After **' + p.ep + '** episodes the greedy path (gold) reaches G in **' + (S.path.length - 1) + '** steps' + (edge ? ', along the edge of the cliff, the shortest route (13).' : S.path.length - 1 > 13 ? ', keeping away from the edge.' : '.') : 'After **' + p.ep + '** episodes the greedy policy does not reach G yet.') + ' While learning, with a random move in ' + pct(p.eps) + ' of the steps, the last ' + last.length + ' episodes returned ' + f(avg, 0) + ' on average.') + (p.mode === 'q' ? ' The target takes the maximum over next actions, so it describes the greedy policy, not the exploring one.' : ' With the action actually taken in the target, this is SARSA: it values the policy it follows, exploring steps included.');
    }
  });

  /* ---------- chapter 13 ---------- */
  L.add('deeprl:eq:dqn', {
    name: 'One deep Q-learning target', wide: true, grab: true,
    hint: 'Drag the bars on the left, the older network\u2019s values for the next state: only the tallest one enters the target. Then drag the estimate on the right and see the update shrink as it nears the target.',
    p: { r: ['$r$ reward', -1, 1, 0.05, 0.5], ga: ['$\\gamma$ discount', 0, 0.99, 0.01, 0.9], al: ['$\\alpha$ step size', 0.05, 1, 0.05, 0.25] },
    x: { q: 0.2 },
    init: () => ({ q: [0.4, 1.2, 0.7, -0.3] }),
    draw(g, p, d) {
      const mx = Math.max(...d.q), best = d.q.indexOf(mx), y = p.r + p.ga * mx, del = y - p.q;
      g.frame({ box: [0, 0, 0.42, 1], x: [0, 4], y: [-1.5, 2.5], cats: ['a\u2081', 'a\u2082', 'a\u2083', 'a\u2084'], title: 'next state: Q from the older copy w\u0304', yt: [-1, 0, 1, 2] }).bars(d.q, { c: (v, i) => (i === best ? 0 : 'ink2'), gap: 0.4, al: 0.9 });
      d.q.forEach((v, i) => g.handle('q' + i, i + 0.5, v, { c: i === best ? 0 : 'ink2', r: 5.5, on: (x, yy) => { d.q[i] = clamp(Math.round(yy * 20) / 20, -1.5, 2.5); } }));
      const top = Math.max(2, Math.min(16, del * del * 1.35));
      g.frame({ box: [0.42, 0, 1, 1], x: [-2, 4], y: [0, top], xl: 'the trained network\u2019s estimate Q(s, a)', xn: 'Q', title: 'loss (target \u2212 Q)\u00B2' }).fn((q) => (y - q) * (y - q), { c: 1, w: 2.4, name: 'loss' }).vline(clamp(y, -2, 4), { c: 'good', w: 1.6 }).text(clamp(y, -1.4, 3.4), top, 'target', { dy: 10, size: 11.5, c: 'good', bold: true });
      g.seg(p.q, top * 0.06, clamp(p.q + p.al * del, -2, 4), top * 0.06, { c: 0, w: 3, arrow: true }).handle('q', p.q, Math.min(del * del, top), { c: 1, on: (x) => ({ q: clamp(x, -2, 4) }) });
      return 'Target = $r + \\gamma \\max_{a\'} Q_{\\bar w}(s\', a\')$ = ' + f(p.r) + ' + ' + f(p.ga) + ' \u00B7 ' + f(mx) + ' = **' + f(y) + '**. The estimate is ' + f(p.q) + ', so the error is ' + f(del) + ' and the loss ' + f(del * del) + '. One step moves the estimate by $\\alpha$ times the error, **' + f(p.al * del) + '** (blue arrow; exact for a table, along $\\nabla_w Q$ for a network). The target does not move during the step: it comes from $\\bar w$.';
    }
  });

  L.add('deeprl:eq:reinforce', {
    name: 'A policy-gradient estimate, with and without a baseline', wide: true, h: 300,
    hint: 'Add a constant to every reward. The true gradient does not change, since which action is better has not changed, but the estimates without a baseline scatter more and more. With the baseline they do not move.',
    p: { th: ['$\\theta$, with $\\pi(1) = \\sigma(\\theta)$', -3, 3, 0.1, 0], gap: ['reward gap, $r_1 - r_0$', -2, 2, 0.1, 1], off: ['constant added to rewards', 0, 10, 0.5, 3] },
    x: { seed: 1 }, b: [['New episodes', (p) => { p.seed++; }]],
    draw(g, p) {
      const r = M.rng(p.seed + 1100), pi = sig(p.th), n = 3000, b = p.off + pi * p.gap, A = [], B = [];
      for (let k = 0; k < n; k++) { const a = r() < pi ? 1 : 0, G = p.off + a * p.gap + 0.5 * r.n(), sc = a - pi; A.push(G * sc); B.push((G - b) * sc); }
      const sd = (v) => { const m = M.mean(v); return Math.sqrt(M.mean(v.map((x) => (x - m) * (x - m)))); }, tru = pi * (1 - pi) * p.gap, X = Math.max(1.5, ...A.map(Math.abs)) * 1.05;
      const dens = (v) => { const cnt = new Array(40).fill(0); v.forEach((x) => { const k = Math.floor((x + X) / (2 * X) * 40); if (k >= 0 && k < 40) cnt[k]++; }); return Math.max(...cnt) / (n * 2 * X / 40); };
      g.frame({ box: [0, 0, 1, 0.5], x: [-X, X], y: [0, dens(A) * 1.2], title: 'without a baseline:  G \u00B7 \u2207log \u03C0(a)', yt: [] }).hist(A, { c: 1, n: 40, al: 0.75 }).vline(tru, { c: 'ink', w: 1.8 });
      g.frame({ box: [0, 0.48, 1, 1], x: [-X, X], y: [0, dens(B) * 1.2], title: 'with the baseline b = E[G]:  (G \u2212 b) \u00B7 \u2207log \u03C0(a)', xl: 'gradient estimate from one episode', yt: [] }).hist(B, { c: 0, n: 40, al: 0.75 }).vline(tru, { c: 'ink', w: 1.8 }).text(tru, 0, 'true gradient', { dy: -12, dx: 6, a: 'left', size: 11.5, bold: true });
      return 'True gradient $\\pi(1-\\pi)\\,\\times$ gap = **' + f(tru, 3) + '**. One-episode estimates scatter with standard deviation **' + f(sd(A), 2) + '** without the baseline and **' + f(sd(B), 2) + '** with it. Both are right on average: over ' + int(n) + ' episodes they come to ' + f(M.mean(A), 3) + ' and ' + f(M.mean(B), 3) + '.';
    }
  });

  /* ---------- chapter 14 ---------- */
  L.add('rlhf:eq:rewardmodel', {
    name: 'The pairwise loss depends only on the difference of the scores', wide: true, grab: true, h: 290,
    hint: 'Drag the two scores on the line. Move both by the same amount and nothing below changes: only the difference counts. Put the rejected answer above the preferred one and the loss grows almost linearly.',
    x: { rw: 1.2, rl: 0.4 },
    draw(g, p) {
      const dlt = p.rw - p.rl, loss = sp(-dlt), pw = sig(dlt);
      g.frame({ box: [0, 0, 1, 0.3], x: [-4, 4], y: [-1, 1], yt: [], title: 'scores from the reward model (drag)', grid: false, m: { b: 24 } }).seg(-4, 0, 4, 0, { c: 'line2', w: 3 }).seg(p.rl, 0, p.rw, 0, { c: dlt >= 0 ? 'good' : 'bad', w: 4, al: 0.7 });
      g.handle('rl', p.rl, 0, { c: 1, label: 'rejected', lo: { dy: 20 }, on: (x) => ({ rl: x }) }).handle('rw', p.rw, 0, { c: 0, label: 'preferred', on: (x) => ({ rw: x }) });
      g.frame({ box: [0, 0.3, 0.5, 1], x: [-6, 6], y: [0, 1.05], xl: 'difference of the scores', xn: 'difference', title: 'probability that the preferred one wins', yt: [0, 0.5, 1] }).fn(sig, { c: 0, w: 2.4, name: '\u03C3(difference)' }).handle('d1', clamp(dlt, -6, 6), sig(clamp(dlt, -6, 6)), { c: 0, r: 6, on: (x, y, pp) => ({ rw: clamp(pp.rl + x, -4, 4) }) });
      g.frame({ box: [0.5, 0.3, 1, 1], x: [-6, 6], y: [0, 6.2], xl: 'difference of the scores', xn: 'difference', title: 'loss  \u2212log \u03C3(difference)', yt: [0, 2, 4, 6] }).fn((u) => sp(-u), { c: 1, w: 2.4, name: 'loss' }).handle('d2', clamp(dlt, -6, 6), sp(-clamp(dlt, -6, 6)), { c: 1, r: 6, on: (x, y, pp) => ({ rw: clamp(pp.rl + x, -4, 4) }) });
      return 'Difference $r(x, y_w) - r(x, y_l)$ = **' + f(dlt) + '**: the model gives the labeler\u2019s choice a probability of **' + f(pw, 3) + '**, and the loss for this pair is **' + f(loss, 3) + '**. The gradient pushes the difference up with strength $\\sigma(-\\text{difference})$ = ' + f(1 - pw, 3) + ', so pairs that are already ordered correctly hardly count.';
    }
  });

  L.add('rlhf:eq:rlhf', {
    name: 'Reward against staying close to the supervised model', wide: true, h: 300,
    hint: 'Drag the rewards and move $\\beta$. A small $\\beta$ lets the policy pile onto the answer with the highest reward, even one the supervised model thought very unlikely. A large $\\beta$ keeps it where it was.',
    p: { lb: ['$\\beta$ penalty', -1.3, 0.9, 0.05, 0, (v) => f(Math.pow(10, v))] },
    init: () => ({ r: [0.2, -0.5, 1.5, 0.8, 2.0] }),
    draw(g, p, d) {
      const beta = Math.pow(10, p.lb), sft = [0.35, 0.25, 0.2, 0.15, 0.05], K = sft.length, lg = sft.map((q, i) => Math.log(q) + d.r[i] / beta), pi = M.softmax(lg), cats = ['y\u2081', 'y\u2082', 'y\u2083', 'y\u2084', 'y\u2085'];
      const er = (q) => M.sum(q.map((v, i) => v * d.r[i])), kl = M.sum(pi.map((v, i) => (v > 0 ? v * Math.log(v / sft[i]) : 0)));
      g.frame({ box: [0, 0, 1, 0.42], x: [0, K], y: [-2, 3], cats, title: 'reward r(x, y) of five possible answers (drag)', yt: [-2, 0, 2] }).bars(d.r, { c: 3, gap: 0.55 });
      d.r.forEach((v, i) => g.handle('r' + i, i + 0.5, v, { c: 3, r: 5.5, on: (x, y) => { d.r[i] = clamp(Math.round(y * 10) / 10, -2, 3); } }));
      g.frame({ box: [0, 0.42, 1, 1], x: [0, K], y: [0, 1], cats, title: 'probability of each answer', yt: [0, 0.5, 1] }).bars(sft, { c: 1, k: 2, off: 0, gap: 0.3 }).bars(pi, { c: 0, k: 2, off: 1, gap: 0.3, val: (v) => f(v, 2) }).legend([[1, 'supervised model'], [0, 'best policy for this \u03B2']]);
      return 'With $\\beta$ = ' + f(beta) + ' the best policy is $\\pi^{\\text{SFT}}(y)\\,e^{r(y)/\\beta}$, normalized. Its expected reward is **' + f(er(pi)) + '** (the supervised model: ' + f(er(sft)) + '), at a Kullback\u2013Leibler distance of **' + f(kl) + '** nats, so the bracket is worth ' + f(er(pi)) + ' \u2212 ' + f(beta) + '\u00B7' + f(kl) + ' = ' + f(er(pi) - beta * kl) + '. The last term of the objective, the pretraining loss, is not drawn.';
    }
  });

  L.add('rlhf:eq:dpo', {
    three: true, name: 'The DPO loss over the two log-ratios',
    hint: 'Drag the point over the surface and turn it. The loss falls only when the preferred answer gains more log-probability than the rejected one, relative to the reference model. Along any line where both change equally, it stays flat.',
    p: { be: ['$\\beta$', 0.1, 2, 0.05, 1] },
    x: { a: 0, b: 0 },
    draw(g, p) {
      const loss = (a, b) => sp(-p.be * (a - b)), top = loss(-3, 3);
      g.view3({ x: [-3, 3], y: [-3, 3], z: [0, top], xl: 'preferred: a', yl: 'rejected: b', zl: 'loss' }).surf(loss, { n: 26 });
      g.path3(M.lin(30, -3, 3).map((t) => [t, t, loss(t, t)]), { c: 'ink', w: 1.6, dash: [5, 4] });
      g.handle3('pt', p.a, p.b, loss, { c: 'accent', on: (a, b) => ({ a, b }) });
      const u = p.be * (p.a - p.b);
      return 'Here $a = \\log\\frac{\\pi_\\theta(y_w)}{\\pi_{\\text{ref}}(y_w)}$ = ' + f(p.a) + ' and $b = \\log\\frac{\\pi_\\theta(y_l)}{\\pi_{\\text{ref}}(y_l)}$ = ' + f(p.b) + ', so $u = \\beta(a - b)$ = ' + f(u) + ' and the loss is $-\\log\\sigma(u)$ = **' + f(loss(p.a, p.b), 3) + '**. The gradient pulls with weight $\\sigma(-u)$ = **' + f(sig(-u), 3) + '**. At the reference model $a = b = 0$ and the loss is $\\log 2$ = 0.693 (dashed line: $a = b$).';
    }
  });

  /* ---------- chapter 15 ---------- */
  L.add('vae:eq:favor', {
    name: 'Estimating the softmax kernel with random features', wide: true, grab: true, h: 270,
    hint: 'Drag the tips of $x$ and $y$. The estimate (blue) settles on the true value $e^{x^\\top y}$ (green) as more random features are averaged. Longer vectors make the kernel larger and the estimate much noisier.',
    p: { e: ['$m$ random features', 0, 12, 1, 8, (v) => int(Math.pow(2, v))] },
    x: { x1: 0.9, x2: 0.3, y1: 0.4, y2: 0.8, seed: 1 }, b: [['New features', (p) => { p.seed++; }]],
    draw(g, p, d) {
      if (d.seed !== p.seed) { d.seed = p.seed; const r = M.rng(p.seed + 1300); d.w = Array.from({ length: 4096 }, () => [r.n(), r.n()]); }
      const x = [p.x1, p.x2], y = [p.y1, p.y2], nx = M.dot(x, x), ny = M.dot(y, y), xy = M.dot(x, y), tru = Math.exp(xy), sd1 = Math.sqrt(Math.max(0, Math.exp(nx + ny + 4 * xy) - Math.exp(2 * xy)));
      let s = 0; const run = d.w.map((w, i) => { s += Math.exp(w[0] * (x[0] + y[0]) + w[1] * (x[1] + y[1]) - (nx + ny) / 2); return s / (i + 1); }), m = Math.pow(2, p.e), est = run[m - 1];
      g.frame({ box: [0, 0, 0.36, 1], x: [-1.7, 1.7], y: [-1.7, 1.7], equal: true, title: 'the two vectors (drag)' }).seg(0, 0, x[0], x[1], { c: 0, w: 2.4, arrow: true }).seg(0, 0, y[0], y[1], { c: 1, w: 2.4, arrow: true });
      g.handle('x', x[0], x[1], { c: 0, label: 'x', on: (a, b) => ({ x1: a, x2: b }) }).handle('y', y[0], y[1], { c: 1, label: 'y', on: (a, b) => ({ y1: a, y2: b }) });
      const top = Math.max(tru * 2.2, tru + 2.2 * sd1 / 4, 0.5);
      g.frame({ box: [0.36, 0, 1, 1], x: [1, 4096], y: [0, top], logx: true, xl: 'number of random features m', title: 'estimate \u03C6(x)\u1D40\u03C6(y)', xt: [1, 16, 256, 4096] });
      g.band((mm) => tru + sd1 / Math.sqrt(mm), (mm) => Math.max(0, tru - sd1 / Math.sqrt(mm)), { c: 2, al: 0.16, from: 1, to: 4096 }).hline(tru, { c: 'good', w: 1.8, dash: null });
      g.path(M.lin(121, 0, 12).map((e) => { const k = Math.max(1, Math.round(Math.pow(2, e))); return [k, run[k - 1]]; }), { c: 0, w: 2.2 }).handle('m', m, clamp(est, 0, top), { c: 0, on: (mm) => ({ e: Math.log2(Math.max(1, mm)) }) });
      g.legend([[0, 'average of the first m features'], ['good', 'true value'], [2, '\u00B1 one standard error']]);
      return 'True value $e^{x^\\top y}$ = **' + f(tru, 3) + '**. With $m$ = ' + int(m) + ' features the estimate is **' + f(est, 3) + '**; its standard error is ' + f(sd1 / Math.sqrt(m), 3) + ' and shrinks like $1/\\sqrt m$. Every term in the average is positive, so the estimate can never turn negative.';
    }
  });

  L.add('vae:eq:performer', {
    name: 'What attention costs as the sequence grows',
    hint: 'Drag the point to longer sequences. The exact product grows with the square of the length; with random features it grows in proportion. Below $n = m$ the exact product is the cheaper one.',
    p: { n: ['$n$ tokens', 4, 16, 0.25, 12, (v) => int(Math.pow(2, v))], m: ['$m$ random features', 4, 10, 1, 8, (v) => int(Math.pow(2, v))], d: ['$d$ dimension', 5, 9, 1, 6, (v) => int(Math.pow(2, v))] },
    draw(g, p) {
      const n = Math.pow(2, p.n), m = Math.pow(2, p.m), d = Math.pow(2, p.d), ex = (k) => k * k * d, fa = (k) => k * m * d;
      g.frame({ x: [16, 65536], y: [1e3, 1e13], logx: true, logy: true, xl: 'sequence length n', xn: 'n', yl: 'multiplications', xt: [16, 256, 4096, 65536], yt: [1e3, 1e5, 1e7, 1e9, 1e11, 1e13] });
      g.fn(ex, { c: 1, w: 2.4, name: 'exact' }).fn(fa, { c: 0, w: 2.4, name: 'random features' }).vline(m, { c: 'ink2' }).text(m, 1e13, 'n = m', { dy: 10, dx: 5, a: 'left', size: 11.5 });
      g.dot(n, fa(n), { c: 0, r: 5 }).handle('n', n, ex(n), { c: 1, on: (x) => ({ n: Math.log2(x) }) }).legend([[1, 'exact: n\u00B2 d'], [0, 'random features: n m d']], { v: 'bottom' });
      return 'For $n$ = ' + int(n) + ' tokens the exact product costs about ' + f(ex(n)) + ' multiplications and the version with $m$ = ' + int(m) + ' random features about ' + f(fa(n)) + ': **' + (n >= m ? f(n / m, n / m >= 10 ? 0 : 1) + ' times fewer' : f(m / n, m / n >= 10 ? 0 : 1) + ' times more') + '**. The attention matrix itself, $n \\times n$ = ' + f(n * n) + ' numbers, is never formed.';
    }
  });

  L.add('vae:eq:elbo', {
    name: 'The evidence lower bound for one data point', wide: true, grab: true, h: 280,
    hint: 'Drag the peak and the side dot of the blue encoder distribution $q$. The bound (ELBO) is highest when $q$ sits exactly on the green true posterior, and there it touches $\\log p(x)$. The model is $z \\sim \\mathcal{N}(0,1)$, $x = z$ + noise.',
    p: { xv: ['$x$ data point', -3, 3, 0.1, 1.5], s: ['noise of the decoder', 0.3, 2, 0.05, 0.8] },
    x: { mu: 0.2, sg: 1.1 },
    draw(g, p) {
      const s2 = p.s * p.s, pm = p.xv / (1 + s2), ps = Math.sqrt(s2 / (1 + s2)), rec = -0.5 * Math.log(2 * Math.PI * s2) - ((p.xv - p.mu) * (p.xv - p.mu) + p.sg * p.sg) / (2 * s2), kl = 0.5 * (p.mu * p.mu + p.sg * p.sg - Math.log(p.sg * p.sg) - 1), elbo = rec - kl, ev = -0.5 * Math.log(2 * Math.PI * (1 + s2)) - p.xv * p.xv / (2 * (1 + s2));
      const q = (z) => M.npdf(z, p.mu, p.sg), top = Math.min(2.2, Math.max(0.6, q(p.mu), M.npdf(pm, pm, ps)) * 1.15);
      g.frame({ box: [0, 0, 0.62, 1], x: [-4, 4], y: [0, top], xl: 'latent code z', xn: 'z' }).fn((z) => M.npdf(z, 0, 1), { c: 'ink2', w: 1.6, dash: [5, 4], name: 'prior' }).fn((z) => M.npdf(z, pm, ps), { c: 'good', w: 2, name: 'true posterior' }).band(q, 0, { c: 0, al: 0.14 }).fn(q, { c: 0, w: 2.5, name: 'q' });
      g.handle('mu', p.mu, Math.min(q(p.mu), top), { c: 0, on: (x) => ({ mu: clamp(x, -3.5, 3.5) }) }).handle('sg', p.mu + p.sg, Math.min(q(p.mu + p.sg), top), { c: 0, r: 5.5, on: (x, y, pp) => ({ sg: clamp(Math.abs(x - pp.mu), 0.15, 3) }) });
      g.legend([[0, 'encoder q(z | x)'], ['good', 'true posterior p(z | x)'], ['ink2', 'prior p(z)', true]], { at: p.mu > 0 ? 'left' : 'right' });
      const vals = [rec, -kl, elbo, ev], lo = Math.min(-0.5, ...vals) * 1.15;
      g.frame({ box: [0.62, 0, 1, 1], x: [0, 4], y: [Math.max(lo, -12), 0.4], cats: ['recon.', '\u2212KL', 'ELBO', 'log p(x)'], title: 'in nats' }).bars(vals.map((v) => Math.max(v, -12)), { c: (v, i) => [1, 2, 0, 'good'][i], gap: 0.3, val: (v, i) => f(vals[i], 2) });
      return 'Reconstruction term **' + f(rec, 2) + '**, minus KL to the prior **' + f(kl, 2) + '**: ELBO = **' + f(elbo, 2) + '**. The true $\\log p(x)$ is ' + f(ev, 2) + ', so the gap is ' + f(ev - elbo, 2) + ', which is exactly the KL from $q$ to the true posterior. The posterior here is $\\mathcal{N}(' + f(pm) + ', ' + f(ps) + '^2)$.';
    }
  });

  L.add('vae:eq:reparam', {
    name: 'The same noise, moved and stretched', grab: true, h: 270,
    hint: 'Drag the two dots on the lower line to change $\\mu$ and $\\sigma$. The noise on the upper line stays where it is; every sample $z$ slides smoothly with the two parameters, which is why a gradient can pass through the sampling step.',
    x: { mu: 1.2, sg: 0.8, seed: 1 }, b: [['New noise', (p) => { p.seed++; }]],
    draw(g, p) {
      const r = M.rng(p.seed + 1500), eps = Array.from({ length: 28 }, () => r.n()).sort((a, b) => a - b), z = eps.map((e) => p.mu + p.sg * e), yT = 0.74, yB = 0.22, pick = eps.length - 5;
      g.frame({ x: [-4.5, 4.5], y: [0, 1], yt: [], grid: false, xl: 'value' });
      g.band((x) => yT + 0.55 * M.npdf(x, 0, 1), yT, { c: 1, al: 0.16 }).fn((x) => yT + 0.55 * M.npdf(x, 0, 1), { c: 1, w: 1.8 }).hline(yT, { c: 'line2', w: 2, dash: null });
      g.band((x) => yB + Math.min(0.4, 0.55 * M.npdf(x, p.mu, p.sg)), yB, { c: 0, al: 0.16 }).fn((x) => yB + Math.min(0.4, 0.55 * M.npdf(x, p.mu, p.sg)), { c: 0, w: 1.8 }).hline(yB, { c: 'line2', w: 2, dash: null });
      eps.forEach((e, i) => g.seg(e, yT, z[i], yB, { c: i === pick ? 'accent' : 'ink2', w: i === pick ? 2.4 : 1, al: i === pick ? 1 : 0.4 }));
      eps.forEach((e, i) => g.dot(e, yT, { c: i === pick ? 'accent' : 1, r: i === pick ? 5 : 3.2 }).dot(z[i], yB, { c: i === pick ? 'accent' : 0, r: i === pick ? 5 : 3.2 }));
      g.text(-4.4, yT + 0.2, '\u03B5 ~ N(0, 1)', { a: 'left', bold: true, size: 12.5 }).text(-4.4, yB + 0.2, 'z = \u03BC + \u03C3\u03B5', { a: 'left', bold: true, size: 12.5 });
      g.handle('mu', p.mu, yB - 0.07, { c: 'ink', r: 6, label: '\u03BC', lo: { dy: 16 }, on: (x) => ({ mu: clamp(x, -3, 3) }) }).handle('sg', clamp(p.mu + p.sg, -4.4, 4.4), yB - 0.07, { c: 2, r: 6, label: '\u03BC + \u03C3', lo: { dy: 16 }, on: (x, y, pp) => ({ sg: clamp(Math.abs(x - pp.mu), 0.05, 3) }) });
      return '$\\mu$ = ' + f(p.mu) + ', $\\sigma$ = ' + f(p.sg) + '. The marked sample has $\\epsilon$ = ' + f(eps[pick]) + ', so $z$ = ' + f(p.mu) + ' + ' + f(p.sg) + '\u00B7' + f(eps[pick]) + ' = **' + f(z[pick]) + '**. For this fixed $\\epsilon$: $\\partial z/\\partial\\mu$ = 1 and $\\partial z/\\partial\\sigma$ = $\\epsilon$ = ' + f(eps[pick]) + '. Had $z$ been drawn directly from $\\mathcal{N}(\\mu, \\sigma^2)$, there would be no such derivative.';
    }
  });
})();
