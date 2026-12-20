/* Plots for the equations of chapters 6 to 10: convolution, normalization, recurrent networks, attention and the Transformer. */
(() => {
  'use strict';
  const L = window.EqLab, M = L.M, f = L.fmt, sig = M.sig, clamp = M.clamp;
  const pct = (v) => Math.round(100 * v) + '%';

  /* ---------- chapter 6 ---------- */
  const IMG = ['00000000', '01110000', '01000000', '01000100', '01001100', '00011100', '00000000', '00000000'].map((r) => [...r].map(Number));
  const KER = { edge: [[-1, 0, 1], [-2, 0, 2], [-1, 0, 1]], shift: [[0, 0, 0], [0, 0, 1], [0, 0, 0]], blur: [[1, 1, 1], [1, 1, 1], [1, 1, 1]].map((r) => r.map((v) => v / 9)), corner: [[1, 1, 0], [1, 0, 0], [0, 0, 0]] };
  L.add('cnn:eq:conv', {
    name: 'Convolution and cross-correlation', wide: true, h: 250,
    hint: 'Choose the "Shift" kernel and switch between the two operations: one moves the picture left, the other right. With "Blur" nothing changes, because that kernel looks the same turned by 180°. Tap any cell to move the window.',
    o: { op: ['Operation', [['corr', 'Cross-correlation'], ['conv', 'Convolution']], 'corr'], ker: ['Kernel', [['edge', 'Edge'], ['shift', 'Shift'], ['blur', 'Blur'], ['corner', 'Corner']], 'edge'] },
    x: { i: 2, j: 3 },
    draw(g, p) {
      const K = KER[p.ker], flip = K.map((r, a) => r.map((v, b) => K[2 - a][2 - b])), use = p.op === 'conv' ? flip : K;
      const out = (Kx) => Array.from({ length: 6 }, (_, i) => Array.from({ length: 6 }, (_, j) => { let s = 0; for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) s += IMG[i + a][j + b] * Kx[a][b]; return s; }));
      const O = out(use), other = out(p.op === 'conv' ? K : flip), i = clamp(p.i, 0, 5), j = clamp(p.j, 0, 5);
      const g1 = g.heat(IMG, { box: [0, 0, 0.38, 1], title: 'input I', min: 0, max: 1.6 });
      g1.box(i, j, i + 2, j + 2, 'accent', 3);
      g.pick('in', g1, (a, b) => ({ i: clamp(a - 1, 0, 5), j: clamp(b - 1, 0, 5) }));
      g.heat(use, { box: [0.38, 0.12, 0.64, 0.88], title: p.op === 'conv' ? 'K turned by 180\u00B0' : 'kernel K', div: true, num: (v) => (Number.isInteger(v) ? String(v).replace('-', '\u2212') : f(v, 2)) });
      const g3 = g.heat(O, { box: [0.64, 0, 1, 1], title: 'output', div: true });
      g3.mark(i, j, 'accent', 3);
      g.pick('out', g3, (a, b) => ({ i: a, j: b }));
      const same = other.every((r, a) => r.every((v, b) => Math.abs(v - O[a][b]) < 1e-9));
      return (p.op === 'conv' ? 'Convolution' : 'Cross-correlation') + ' at the marked position: the 3 \u00D7 3 window times the ' + (p.op === 'conv' ? 'turned kernel' : 'kernel') + ', summed, is **' + f(O[i][j], 2) + '**. ' + (same ? 'This kernel looks the same turned by 180\u00B0, so the two operations agree everywhere.' : (p.op === 'conv' ? 'Cross-correlation' : 'Convolution') + ' gives **' + f(other[i][j], 2) + '** at the same place.');
    }
  });

  L.add('cnn:eq:convshape', {
    name: 'Output size of a convolution layer', wide: true, h: 200,
    hint: 'Set the stride to 2 and change $n_{\\text{in}}$ by one: every second value leaves a cell at the end that no window reaches. Then choose $p = (k-1)/2$ with stride 1 and the output is as wide as the input.',
    p: { n: ['$n_{\\text{in}}$ input width', 4, 24, 1, 10], k: ['$k$ kernel width', 1, 7, 1, 3], pad: ['$p$ padding', 0, 3, 1, 1], s: ['$s$ stride', 1, 4, 1, 2], cin: ['$C_{\\text{in}}$', 1, 64, 1, 3], cout: ['$C_{\\text{out}}$', 1, 128, 1, 16] },
    x: { sel: 1 },
    draw(g, p) {
      const N = p.n + 2 * p.pad, nout = N >= p.k ? Math.floor((N - p.k) / p.s) + 1 : 0, P = g.pix(), W = g.w, cw = Math.min(42, (W - 36) / N), x0 = (W - cw * N) / 2, ch = Math.min(cw, 32), lanes0 = Math.min(Math.max(1, Math.ceil(p.k / p.s)), 6), y1 = Math.max(30, (g.h - (2 * ch + 36 + lanes0 * 9)) / 2 + 4);
      const sel = clamp(p.sel, 0, Math.max(0, nout - 1)), covered = nout ? (nout - 1) * p.s + p.k : 0, lanes = Math.min(Math.max(1, Math.ceil(p.k / p.s)), 6), y2 = y1 + ch + 14 + lanes * 9 + 22;
      P.text(x0, y1 - 14, 'input, ' + p.n + ' wide' + (p.pad ? ', with ' + p.pad + (p.pad === 1 ? ' cell' : ' cells') + ' of padding on each side' : ''), { a: 'left', size: 12, bold: true, halo: false });
      for (let c = 0; c < N; c++) { const padc = c < p.pad || c >= p.pad + p.n, inSel = nout && c >= sel * p.s && c < sel * p.s + p.k, lost = c >= covered;
        P.box(x0 + c * cw + 1, y1, cw - 2, ch, { fill: inSel ? 'accent' : lost ? 'bad' : padc ? 'surface' : 'surface2', c: padc ? 'line2' : 'ink2', dash: padc ? [3, 3] : null, round: 5, al: inSel ? 0.85 : lost ? 0.5 : 1, w: 1.2 }); }
      for (let o = 0; o < nout; o++) { const lane = o % lanes, a = x0 + o * p.s * cw + 3, b = x0 + (o * p.s + p.k) * cw - 3, y = y1 + ch + 10 + lane * 9, cx = (a + b) / 2, col = o === sel ? 'accent' : o % 2 ? 1 : 0;
        P.line(a, y, b, y, { c: col, w: o === sel ? 4 : 3 }); P.line(cx, y, cx, y2 - 2, { c: col, w: 1.2, al: 0.7 });
        P.box(cx - Math.min(cw, 22) / 2, y2, Math.min(cw, 22), ch, { fill: o === sel ? 'accent' : 'surface2', c: 'ink2', round: 5, w: 1.2 }); }
      if (nout) { g.zone('o', x0, y2 - 6, cw * N, ch + 12, (sx) => ({ sel: clamp(Math.round((sx - x0 - p.k * cw / 2) / (p.s * cw)), 0, nout - 1) })); P.text(x0, y2 + ch + 14, 'output, ' + nout + ' wide', { a: 'left', size: 12, bold: true, halo: false }); }
      const par = (p.k * p.k * p.cin + 1) * p.cout;
      if (!nout) return 'The kernel (' + p.k + ' wide) does not fit into the padded input (' + N + ' wide), so there is no output. Parameters of a ' + p.k + ' \u00D7 ' + p.k + ' layer: (' + p.k + '\u00B7' + p.k + '\u00B7' + p.cin + ' + 1)\u00B7' + p.cout + ' = **' + par.toLocaleString('en-US') + '**.';
      return '$n_{\\text{out}}$ = \u230A(' + p.n + ' + 2\u00B7' + p.pad + ' \u2212 ' + p.k + ') / ' + p.s + '\u230B + 1 = **' + nout + '**.' + (covered < N ? ' The last ' + (N - covered === 1 ? 'cell' : (N - covered) + ' cells') + ' of the padded input (red) ' + (N - covered === 1 ? 'is' : 'are') + ' never under a window.' : '') + ' Parameters of a ' + p.k + ' \u00D7 ' + p.k + ' layer: (' + p.k + '\u00B7' + p.k + '\u00B7' + p.cin + ' + 1)\u00B7' + p.cout + ' = **' + par.toLocaleString('en-US') + '**, whatever the width of the input.';
    }
  });

  L.add('cnn:eq:receptive', {
    name: 'Receptive field of stacked layers', wide: true, h: 260,
    hint: 'Add layers with stride 1 and the field grows by $k - 1$ each time. Then put a stride of 2 after layer 2: every later layer adds twice as much.',
    p: { L: ['layers', 1, 6, 1, 3], k: ['$k$ kernel width', 2, 7, 1, 3] },
    o: { st: ['Stride', [['1', 'All 1'], ['pool', '2 in layer 2'], ['2', 'All 2']], '1'] },
    draw(g, p) {
      const s = (l) => (p.st === '2' ? 2 : p.st === 'pool' && l === 2 ? 2 : 1), r = [1], j = [1];
      for (let l = 1; l <= p.L; l++) { r.push(r[l - 1] + (p.k - 1) * j[l - 1]); j.push(j[l - 1] * s(l)); }
      // half-width of the cone and the offset of each layer's lattice, in input pixels, seen from one unit of the top layer
      const w = new Array(p.L + 1).fill(0), off = new Array(p.L + 1).fill(0);
      for (let l = p.L; l >= 1; l--) { w[l - 1] = w[l] + (p.k - 1) / 2 * j[l - 1]; off[l - 1] = off[l] - (p.k - 1) / 2 * j[l - 1]; }
      const X = Math.max(7, w[0] * 1.18 + 2);
      g.frame({ x: [-X, X], y: [-0.7, p.L + 0.7], bare: true, m: { l: 58, r: 54, t: 6, b: 6 } });
      const fr = g.fr, unit = Math.abs(fr.X(1) - fr.X(0));
      g.path(w.map((v, l) => [-(v + j[l] / 2), l]).concat(w.map((v, l) => [v + j[l] / 2, l]).reverse()), { c: 'accent', w: 0, fill: 'accent', fal: 0.12, close: true });
      for (let l = 0; l <= p.L; l++) {
        const step = j[l], first = Math.ceil((-X - off[l]) / step) * step + off[l], hw = step * (step * unit > 5 ? 0.42 : 0.5);
        for (let c = first; c <= X + 1e-9; c += step) { const inn = Math.abs(c) <= w[l] + 1e-9; g.rect(c - hw, l - 0.26, c + hw, l + 0.26, { fill: inn ? (l === p.L ? 'accent' : l === 0 ? 1 : 0) : 'surface2', al: inn ? 1 : 0.9, round: step * unit > 9 ? 3 : 0 }); }
        g.text(fr.px[0] - 8, fr.Y(l), l === 0 ? 'input' : 'layer ' + l, { px: true, a: 'right', size: 11.5, c: 'ink2', halo: false }).text(fr.px[1] + 8, fr.Y(l), 'r = ' + r[l], { px: true, a: 'left', size: 11.5, bold: l === p.L, halo: false });
      }
      return 'Field: ' + r.join(' \u2192 ') + '. Jump: ' + j.join(' \u2192 ') + '. One unit of layer ' + p.L + ' sees **' + r[p.L] + '** input ' + (r[p.L] === 1 ? 'pixel' : 'pixels') + ' (orange), and neighboring units of that layer are ' + j[p.L] + (j[p.L] === 1 ? ' pixel' : ' pixels') + ' apart.';
    }
  });

  L.add('cnn:eq:resnet', {
    name: 'What the identity path does to the gradient',
    hint: 'Keep $\\partial F/\\partial x$ small and drag the point to deeper stacks: the plain stack loses the gradient, the residual stack does not. Then make it negative and see that the residual factor $1 + \\partial F/\\partial x$ can shrink too.',
    p: { a: ['$\\partial F/\\partial x$ of one block', -0.9, 0.9, 0.05, 0.1], n: ['blocks', 1, 60, 1, 20] },
    draw(g, p) {
      const lo = 1e-12, hi = 1e12, plain = (n) => Math.pow(Math.abs(p.a), n), res = (n) => Math.pow(Math.abs(1 + p.a), n), cl = (v) => clamp(v, lo, hi);
      g.frame({ x: [0, 60], y: [lo, hi], logy: true, xl: 'number of blocks', xn: 'blocks', yl: 'factor on the gradient', yt: [1e-12, 1e-8, 1e-4, 1, 1e4, 1e8, 1e12] });
      g.hline(1, { c: 'ink2' }).fn((n) => cl(plain(n)), { c: 1, w: 2.4, name: 'plain stack' }).fn((n) => cl(res(n)), { c: 0, w: 2.4, name: 'with identity path' });
      g.dot(p.n, cl(plain(p.n)), { c: 1, r: 5 }).handle('n', p.n, cl(res(p.n)), { c: 0, on: (x) => ({ n: x }) }).legend([[0, 'y = x + F(x): factor 1 + \u2202F/\u2202x'], [1, 'y = F(x): factor \u2202F/\u2202x']], { at: 'left', v: res(p.n) > 1 ? 'bottom' : 'top' });
      return 'A scalar stand-in for the Jacobian. Through **' + p.n + '** blocks a plain stack multiplies the gradient by $' + f(Math.abs(p.a)) + '^{' + p.n + '}$ = **' + f(plain(p.n)) + '**. With the identity path each block multiplies it by 1 + ' + f(p.a) + ' = ' + f(1 + p.a) + ', in total **' + f(res(p.n)) + '**.';
    }
  });

  /* ---------- chapter 7 ---------- */
  L.add('norms:eq:normfamily', {
    three: true, name: 'Which entries share their mean and variance', view: { yaw: -0.5, pitch: 0.45 },
    hint: 'Switch between the four kinds and turn the block. Only batch normalization reaches across examples; the other three stay inside one example, so they behave the same in training and at test time.',
    o: { kind: ['Normalization', [['batch', 'Batch'], ['layer', 'Layer'], ['instance', 'Instance'], ['group', 'Group']], 'batch'] },
    p: { gi: ['groups (group norm)', 0, 3, 1, 1, (v) => String([1, 2, 3, 6][v])], n: ['example $n$', 1, 4, 1, 1], c: ['channel $c$', 1, 6, 1, 2] },
    draw(g, p) {
      const N = 4, C = 6, HW = 4, G = [1, 2, 3, 6][p.gi], per = C / G, n0 = p.n - 1, c0 = p.c - 1, P = g.P;
      const inS = (n, c) => (p.kind === 'batch' ? c === c0 : p.kind === 'layer' ? n === n0 : p.kind === 'instance' ? n === n0 && c === c0 : n === n0 && Math.floor(c / per) === Math.floor(c0 / per));
      g.view3({ x: [0, C], y: [-1, 5], z: [0, HW], zs: 0.667, bare: true, zoom: 1.08, cy: 0.5 });
      const hi = L.hex(P.s[0]), ref = L.hex(P.gold), dim = L.hex(P.surface2), list = [];
      for (let n = 0; n < N; n++) for (let c = 0; c < C; c++) for (let k = 0; k < HW; k++) { const on = inS(n, c), me = n === n0 && c === c0 && k === HW - 1;
        list.push({ x: [c + 0.07, c + 0.93], y: [n + 0.07, n + 0.93], z: [k + 0.07, k + 0.93], c: me ? ref : on ? hi : dim, al: on ? 1 : 0.16, edge: on ? 0.45 : 0.1 }); }
      g.boxes3(list);
      const near = (a, b) => (g.P3(a[0], a[1], a[2])[2] < g.P3(b[0], b[1], b[2])[2] ? a : b), yN = near([C / 2, 0, 0], [C / 2, N, 0])[1], xN = near([0, N / 2, 0], [C, N / 2, 0])[0];
      g.text3(C / 2, yN === 0 ? -0.9 : N + 0.9, -0.2, 'C: channels', { bold: true, size: 12.5 }).text3(xN === 0 ? -0.8 : C + 0.8, N / 2, -0.2, 'N: examples', { bold: true, size: 12.5 }).text3(xN === 0 ? -0.5 : C + 0.5, yN === 0 ? N + 0.5 : -0.5, HW / 2, 'H\u00D7W', { bold: true, size: 12.5 });
      const cnt = p.kind === 'batch' ? N * HW : p.kind === 'layer' ? C * HW : p.kind === 'instance' ? HW : per * HW;
      const what = { batch: 'every example and every position of channel ' + p.c + ': N\u00B7H\u00B7W', layer: 'every channel and every position of example ' + p.n + ': C\u00B7H\u00B7W', instance: 'the positions of channel ' + p.c + ' in example ' + p.n + ': H\u00B7W', group: 'the positions of the ' + (per === 1 ? 'one channel' : per + ' channels') + ' in the group of channel ' + p.c + ', in example ' + p.n + ': (C/G)\u00B7H\u00B7W' }[p.kind];
      return 'The gold entry is normalized with the mean and variance of the **' + cnt + '** blue and gold entries, ' + what + ' = ' + cnt + '.' + (p.kind === 'group' ? (G === 1 ? ' With one group this is layer normalization.' : G === C ? ' With one channel per group this is instance normalization.' : '') : p.kind === 'batch' ? ' It is the only kind whose statistics depend on the other examples in the batch.' : '');
    }
  });

  L.add('norms:eq:frn', {
    name: 'Filter response normalization and the threshold', wide: true,
    hint: 'Change the scale of the channel: the right panel does not move. Change its mean: now it does, because nothing is subtracted. That shift is what the learned threshold $\\tau$ is for.',
    p: { mu: ['mean of the channel', -3, 3, 0.1, 0.8], sd: ['scale of the channel', 0.3, 3, 0.1, 1.5], tau: ['$\\tau$ threshold', -2, 2, 0.05, -0.5] },
    x: { seed: 2 }, b: [['New values', (p) => { p.seed++; }]],
    draw(g, p) {
      const r = M.rng(p.seed + 9), base = Array.from({ length: 400 }, () => r.n()), x = base.map((v) => p.mu + p.sd * v), nu = Math.sqrt(M.mean(x.map((v) => v * v)) + 1e-6), y = x.map((v) => v / nu), z = y.map((v) => Math.max(v, p.tau)), below = y.filter((v) => v < p.tau).length / y.length;
      g.frame({ box: [0, 0, 0.5, 1], x: [-9, 9], y: [0, 1.4], xl: 'x', title: 'one channel, H \u00D7 W values', yt: [0, 0.5, 1] }).hist(x, { c: 1, n: 36, al: 0.7 }).vline(nu, { c: 'ink' }).vline(-nu, { c: 'ink' }).text(nu, 1.4, '\u00B1\u03BD', { dy: 10, dx: 14, size: 11.5 });
      g.frame({ box: [0.5, 0, 1, 1], x: [-3.5, 3.5], y: [0, 1.4], xl: 'value', title: 'after dividing by \u03BD, then max(y, \u03C4)', yt: [0, 0.5, 1] }).hist(y, { c: 0, n: 35, al: 0.3 }).hist(z, { c: 2, n: 35, al: 0.75 }).vline(p.tau, { c: 'accent', w: 2 }).handle('tau', p.tau, 0.7, { c: 'accent', on: (x1) => ({ tau: x1 }), label: '\u03C4' });
      return 'Root mean square of the channel: $\\nu$ = **' + f(nu) + '**. Divided by it, the values have mean square 1 whatever the scale was, but their mean is still ' + f(M.mean(y)) + '. **' + pct(below) + '** of them lie below $\\tau$ = ' + f(p.tau) + ' and are raised to it (the tall violet bar). Here $\\gamma = 1$ and $\\beta = 0$.';
    }
  });

  L.add('norms:eq:agc', {
    name: 'Adaptive gradient clipping', grab: true, h: 280,
    hint: 'Drag the tip of the gradient $G$ out of the dashed circle: it is pulled back to the circle and keeps its direction. Then shorten the weight vector $W$ and the circle shrinks with it.',
    p: { lam: ['$\\lambda$', 0.05, 1, 0.01, 0.4] },
    x: { wx: 1.9, wy: 1.2, gx: -1.4, gy: 2.1 },
    draw(g, p) {
      const wn = Math.hypot(p.wx, p.wy), gn = Math.hypot(p.gx, p.gy), R = p.lam * wn, clip = gn > R && gn > 0, k = clip ? R / gn : 1, cx = p.gx * k, cy = p.gy * k;
      g.frame({ x: [-3.2, 3.2], y: [-2.6, 2.6], equal: true });
      g.path(M.lin(97, 0, M.TAU).map((t) => [R * Math.cos(t), R * Math.sin(t)]), { c: 'ink2', w: 1.5, dash: [5, 4], fill: 0, fal: 0.07 });
      g.seg(0, 0, p.wx, p.wy, { c: 'ink', w: 2.4, arrow: true }).seg(0, 0, p.gx, p.gy, { c: 1, w: 2, arrow: true, al: clip ? 0.55 : 1, dash: clip ? [5, 4] : null });
      if (clip) g.seg(0, 0, cx, cy, { c: 0, w: 3, arrow: true });
      g.handle('w', p.wx, p.wy, { c: 'ink', label: 'W', on: (x, y) => ({ wx: x, wy: y }) }).handle('g', p.gx, p.gy, { c: 1, label: 'G', on: (x, y) => ({ gx: x, gy: y }) });
      g.legend(clip ? [['ink', 'weights W'], [1, 'gradient G', true], [0, 'clipped gradient'], ['ink2', 'radius \u03BB\u2016W\u2016', true]] : [['ink', 'weights W'], [1, 'gradient G'], ['ink2', 'radius \u03BB\u2016W\u2016', true]], { at: 'left', v: 'bottom' });
      const ratio = wn > 0 ? gn / wn : Infinity;
      return '$\\lVert G \\rVert / \\lVert W \\rVert$ = ' + f(gn) + ' / ' + f(wn) + ' = **' + f(ratio) + '**, ' + (clip ? 'above $\\lambda$ = ' + f(p.lam) + ', so the gradient is scaled by ' + f(k) + ' to length $\\lambda\\lVert W \\rVert$ = **' + f(R) + '**. Its direction does not change.' : 'not above $\\lambda$ = ' + f(p.lam) + ', so the gradient is left as it is.') + ' In practice $\\lambda$ is small, about 0.01 to 0.1.';
    }
  });

  /* ---------- chapter 8 ---------- */
  L.add('rnn:eq:rnn', {
    name: 'A recurrent unit remembers through its own weight', wide: true, h: 300,
    hint: 'Drag the input bars. With $W$ near 1 a single pulse is remembered for many steps; near 0 it is forgotten at once; above 1 the unit latches; below 0 the state flips sign at every step.',
    p: { w: ['$W$ state to state', -2, 2, 0.05, 0.9], u: ['$U$ input to state', 0, 2, 0.05, 1], b: ['$b$ bias', -1, 1, 0.05, 0] },
    init: () => ({ x: [0, 0, 1.5, 0, 0, 0, 0, 0, 0, -1.2, 0, 0, 0, 0, 0, 0] }),
    draw(g, p, d) {
      const T = d.x.length, hs = []; let h = 0; d.x.forEach((x) => { h = Math.tanh(p.w * h + p.u * x + p.b); hs.push(h); });
      g.frame({ box: [0, 0, 1, 0.46], x: [0, T], y: [-2, 2], title: 'input x\u209C (drag the bars)', yt: [-2, 0, 2], xt: [] }).bars(d.x, { c: 1, gap: 0.45 });
      d.x.forEach((x, t) => g.handle('x' + t, t + 0.5, x, { c: 1, r: 5, on: (xx, y) => { d.x[t] = Math.round(y * 20) / 20; } }));
      g.frame({ box: [0, 0.44, 1, 1], x: [0, T], y: [-1.1, 1.1], xl: 'time step t', title: 'hidden state h\u209C', yt: [-1, 0, 1], xt: M.lin(T / 2 + 1, 0, T) }).path(hs.map((v, t) => [t + 0.5, v]), { c: 0, w: 2.5 });
      hs.forEach((v, t) => g.dot(t + 0.5, v, { c: 0, r: 3.5 }));
      const a = Math.abs(p.w); let tail = '';
      if (a < 1e-9) tail = 'With $W = 0$ the state depends on the current input only.';
      else if (a < 1) tail = 'A state is multiplied by at most $|W|$ = ' + f(a) + ' per step, so it halves in about **' + f(Math.log(0.5) / Math.log(a), 1) + '** steps' + (p.w < 0 ? ', changing sign each time.' : '.');
      else if (a === 1) tail = 'With $|W| = 1$ a small state decays only through the bend of the tanh.';
      else { let s = 1; for (let i = 0; i < 200; i++) s = Math.tanh(a * s); tail = 'With $|W| > 1$ the unit can hold itself at about \u00B1**' + f(s) + '** without any input: it latches' + (p.w < 0 ? ', flipping sign each step.' : '.'); }
      return 'State after the last step: **' + f(hs[T - 1], 3) + '**. ' + tail;
    }
  });

  const spec2 = (A, n) => { let v = new Array(n).fill(1); let s = 0; for (let it = 0; it < 40; it++) { const Av = A.map((r) => M.dot(r, v)), w = v.map((_, j) => A.reduce((t, r, i) => t + r[j] * Av[i], 0)); s = M.norm(w); if (s < 1e-300) return 0; v = w.map((x) => x / s); } return Math.sqrt(s); };
  L.add('rnn:eq:bptt', {
    name: 'The product of Jacobians over many steps',
    hint: 'Set $\\sigma_{\\max}$ below 1: the gradient has to vanish, at least as fast as the dashed bound. Above 1 it may explode. Then make the inputs larger: saturated tanh units have slope $1 - h^2$ near 0 and pull the product down again.',
    p: { s: ['$\\sigma_{\\max}(W)$', 0.3, 2.5, 0.05, 0.9], a: ['size of the inputs', 0, 2, 0.1, 0.3], t: ['$t - k$ steps apart', 1, 40, 1, 20] },
    x: { seed: 1 }, b: [['New weights', (p) => { p.seed++; }]],
    draw(g, p) {
      const n = 6, r = M.rng(p.seed + 20), W0 = Array.from({ length: n }, () => Array.from({ length: n }, () => r.n())), s0 = spec2(W0, n), W = W0.map((row) => row.map((v) => v * p.s / s0));
      let h = Array.from({ length: n }, () => 0.3 * r.n()), Pm = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))); const norms = [1];
      for (let t = 1; t <= 40; t++) { const pre = W.map((row) => M.dot(row, h) + p.a * r.n()); h = pre.map(Math.tanh); const J = W.map((row, i) => row.map((v) => (1 - h[i] * h[i]) * v)); Pm = J.map((row) => Pm[0].map((_, j) => row.reduce((acc, v, k) => acc + v * Pm[k][j], 0))); norms.push(spec2(Pm, n)); }
      const lo = 1e-12, hi = 1e12, cl = (v) => clamp(v, lo, hi), act = (t) => cl(norms[Math.round(clamp(t, 0, 40))]);
      g.frame({ x: [0, 40], y: [lo, hi], logy: true, xl: 'steps between the two states, t \u2212 k', xn: 't \u2212 k', yl: 'size of \u2202h\u209C/\u2202h\u2096', yt: [1e-12, 1e-8, 1e-4, 1, 1e4, 1e8, 1e12] }).hline(1, { c: 'ink2' });
      g.fn((t) => cl(Math.pow(p.s, t)), { c: 1, w: 2, dash: [6, 4], name: 'bound' }).path(norms.map((v, t) => [t, cl(v)]), { c: 0, w: 2.5 });
      g.fr.fns.push({ f: act, c: g.col(0), name: 'actual' });
      g.handle('t', p.t, act(p.t), { c: 0, on: (x) => ({ t: x }) }).legend([[0, 'largest singular value of the product'], [1, 'bound \u03C3max^(t\u2212k)', true]], { at: 'left', v: p.s > 1 ? 'top' : 'bottom' });
      return 'Across **' + p.t + '** steps a gradient is multiplied by at most **' + f(norms[p.t]) + '** (the bound allows ' + f(Math.pow(p.s, p.t)) + '). ' + (p.s < 1 ? 'With $\\sigma_{\\max} < 1$ both go to zero: the gradient vanishes.' : p.s === 1 ? 'With $\\sigma_{\\max} = 1$ the bound stays at 1 and only the tanh slopes shrink the product.' : 'With $\\sigma_{\\max} > 1$ the bound grows, and whether the product follows it depends on how saturated the units are.');
    }
  });

  L.add('rnn:eq:lstm', {
    name: 'The cell state of an LSTM', wide: true, h: 300,
    hint: 'Set the forget gate $f$ to 1 and the input gate $i$ to 0 after the pulse has passed: the cell holds its value for ever. Lower $f$ a little and it leaks. Drag the bars to write something else into the cell.',
    p: { f: ['$f$ forget gate', 0, 1, 0.01, 0.95], i: ['$i$ input gate', 0, 1, 0.01, 0.6], o: ['$o$ output gate', 0, 1, 0.01, 1] },
    init: () => ({ x: [0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -0.8, 0, 0, 0, 0, 0, 0, 0, 0] }),
    draw(g, p, d) {
      const T = d.x.length, cs = [], hs = []; let c = 0; d.x.forEach((x) => { c = p.f * c + p.i * x; cs.push(c); hs.push(p.o * Math.tanh(c)); });
      const top = Math.max(1.2, ...cs.map(Math.abs)) * 1.1;
      g.frame({ box: [0, 0, 1, 0.42], x: [0, T], y: [-1, 1], title: 'candidate content c\u0303\u209C (drag the bars)', yt: [-1, 0, 1], xt: [] }).bars(d.x, { c: 1, gap: 0.45 });
      d.x.forEach((x, t) => g.handle('x' + t, t + 0.5, x, { c: 1, r: 4.5, on: (xx, y) => { d.x[t] = Math.round(y * 20) / 20; } }));
      g.frame({ box: [0, 0.4, 1, 1], x: [0, T], y: [-top, top], xl: 'time step t', xt: M.lin(T / 4 + 1, 0, T) }).path(cs.map((v, t) => [t + 0.5, v]), { c: 0, w: 2.6 }).path(hs.map((v, t) => [t + 0.5, v]), { c: 2, w: 2 }).legend([[0, 'cell state c\u209C = f\u00B7c\u209C\u208B\u2081 + i\u00B7c\u0303\u209C'], [2, 'hidden state h\u209C = o\u00B7tanh(c\u209C)']], { v: 'bottom' });
      return 'Each step keeps the fraction $f$ = ' + f(p.f) + ' of the cell, so after 10 steps **' + pct(Math.pow(p.f, 10)) + '** of what was stored is left. Going backward, the gradient along the cell picks up the same factor $f$ per step and nothing else: no weight matrix and no tanh slope. Here the three gates are held fixed; in the network they are computed at every step from $h_{t-1}$ and $x_t$.';
    }
  });

  L.add('rnn:eq:gru', {
    name: 'One GRU step as a map of the state', grab: true, h: 300,
    hint: 'Drag $h_0$ and follow the staircase to where the state settles. A small $z$ hugs the diagonal: the unit changes slowly and remembers. Then set $r$ to 0: the candidate no longer looks at the old state, and every start ends at the same place.',
    p: { z: ['$z$ update gate', 0.02, 1, 0.01, 0.3], r: ['$r$ reset gate', 0, 1, 0.01, 1], x: ['$x$ input, held fixed', -2, 2, 0.05, 0] },
    x: { h0: -0.35 },
    draw(g, p) {
      const w = 2.2, cand = (h) => Math.tanh(w * p.r * h + p.x), F = (h) => (1 - p.z) * h + p.z * cand(h);
      g.frame({ x: [-1.15, 1.15], y: [-1.15, 1.15], equal: true, xl: 'state before the step, h\u209C\u208B\u2081', yl: 'state after, h\u209C' });
      g.fn((h) => h, { c: 'ink2', w: 1.4, dash: [5, 4], from: -1.15, to: 1.15 }).fn(cand, { c: 1, w: 1.8, al: 0.8, from: -1.15, to: 1.15 }).fn(F, { c: 0, w: 2.6, from: -1.15, to: 1.15 });
      const web = [[p.h0, p.h0]]; let h = p.h0, steps = 0, settled = null;
      for (let i = 0; i < 60; i++) { const nx = F(h); web.push([h, nx], [nx, nx]); if (settled == null && Math.abs(nx - h) < 0.005) settled = i; h = nx; steps++; }
      g.path(web, { c: 'ink', w: 1.5 }).dot(h, h, { c: 'good', r: 5 }).handle('h0', p.h0, p.h0, { c: 'accent', label: 'h\u2080', on: (x) => ({ h0: clamp(x, -1.1, 1.1) }) });
      g.legend([[0, 'h\u209C = (1 \u2212 z)h\u209C\u208B\u2081 + z\u00B7h\u0303\u209C'], [1, 'candidate h\u0303\u209C'], ['ink2', 'h\u209C = h\u209C\u208B\u2081', true]], { at: 'left' });
      let cross = 0, last = 0; for (let i = 0; i <= 400; i++) { const a = -1.1 + 2.2 * i / 400, sgn = Math.sign(F(a) - a); if (!sgn) continue; if (last && sgn !== last) cross++; last = sgn; }
      return 'Each step moves the state the fraction $z$ = ' + f(p.z) + ' of the way to the candidate. From $h_0$ = ' + f(p.h0) + ' it ' + (settled == null ? 'is still moving after 60 steps (now at **' + f(h) + '**).' : 'settles at **' + f(h) + '** after about ' + (settled + 1) + (settled === 0 ? ' step.' : ' steps.')) + (cross >= 3 ? ' The curve crosses the diagonal three times: two resting states, so the unit keeps the sign it started with.' : ' The curve crosses the diagonal once: one resting state, whatever the start.');
    }
  });

  /* ---------- chapter 9 ---------- */
  L.add('attention:eq:bahdanau', {
    name: 'Alignment weights from an additive scorer', wide: true, h: 250,
    hint: 'Tap a row to see where the decoder looks while it writes that word. Raise the size of $v$: the weights turn from a blur into a pick. The scorer here is set by hand, two tanh units that form a bump, to show what the additive form can express.',
    p: { k: ['sharpness of the tanh units', 0.2, 4, 0.1, 1.5], a: ['size of $v$', 0.5, 10, 0.1, 4] },
    x: { t: 1 },
    draw(g, p) {
      const src = ['la', 'maison', 'rouge', 'est', 'grande'], tgt = ['the', 'red', 'house', 'is', 'big'], want = [0, 2, 1, 3, 4];
      // e_tj = v . tanh(W_s s + W_h h_j): with h_j = j, s = the wanted position, two units give a bump around j = s
      const e = (t, j) => p.a * (Math.tanh(p.k * (j - want[t]) + p.k / 2) - Math.tanh(p.k * (j - want[t]) - p.k / 2)), A = tgt.map((_, t) => M.softmax(src.map((_, j) => e(t, j)))), t = clamp(p.t, 0, 4);
      const geo = g.heat(A, { box: [0, 0, 0.56, 1], rows: tgt, cols: src, min: 0, max: 1, num: (v) => Math.round(100 * v), m: { l: 52, t: 40 }, title: 'attention weights \u03B1 (percent)' });
      geo.box(t, 0, t, 4, 'accent', 3); g.pick('row', geo, (i) => ({ t: i }));
      g.frame({ box: [0.56, 0, 1, 1], x: [0, 5], y: [0, 1], cats: src, title: 'while writing "' + tgt[t] + '"', yt: [0, 0.5, 1] }).bars(A[t], { c: (v, j) => (j === want[t] ? 0 : 'ink2'), gap: 0.3, al: 0.9 });
      const best = A[t].indexOf(Math.max(...A[t]));
      return 'To write "**' + tgt[t] + '**" the decoder puts **' + pct(A[t][best]) + '** of its attention on "' + src[best] + '". The context vector $c_t$ is the average of the five encoder states with these weights. "red" and "house" look at each other\'s places: the alignment follows the meaning, not the word order.';
    }
  });

  L.add('attention:eq:attention', {
    name: 'A soft lookup', wide: true, grab: true, h: 270,
    hint: 'Drag the query $q$. It is compared with every key by a dot product, and the output is a blend of the values. Pull $q$ far from the origin: the scores grow, the softmax sharpens and the blend becomes a pick.',
    x: { qx: 0.9, qy: 0.7 },
    draw(g, p) {
      const ang = [15, 75, 150, 215, 295].map((a) => a * Math.PI / 180), keys = ang.map((a) => [Math.cos(a), Math.sin(a)]), vals = [1, 2, 3, 4, 5], sc = keys.map((k) => p.qx * k[0] + p.qy * k[1]), al = M.softmax(sc), out = M.sum(al.map((a, i) => a * vals[i])), col = (i) => L.ramp(0.12 + 0.19 * i);
      g.frame({ box: [0, 0, 0.56, 1], x: [-2.1, 2.1], y: [-2.1, 2.1], equal: true, title: 'keys (dots), their values, and the query' });
      keys.forEach((k, i) => g.seg(p.qx, p.qy, k[0], k[1], { c: 'ink2', w: 1 + 5 * al[i], al: 0.25 + 0.6 * al[i] }));
      g.seg(0, 0, p.qx, p.qy, { c: 'accent', w: 2.2, arrow: true });
      keys.forEach((k, i) => g.dot(k[0], k[1], { c: col(i), r: 6 + 13 * al[i] }).text(k[0] * 1.55, k[1] * 1.55, 'v = ' + vals[i], { size: 11.5, bold: true }));
      g.handle('q', p.qx, p.qy, { c: 'accent', label: 'q', on: (x, y) => ({ qx: x, qy: y }) });
      g.frame({ box: [0.56, 0, 1, 1], x: [0, 5], y: [0, 1], cats: vals.map((v) => 'v=' + v), title: 'weights \u03B1 = softmax(q\u00B7k)', yt: [0, 0.5, 1] }).bars(al, { c: (v, i) => col(i), gap: 0.3, val: (v) => f(v, 2) });
      const best = al.indexOf(Math.max(...al));
      return 'Output $\\sum_i \\alpha_i v_i$ = **' + f(out) + '**. The largest weight, ' + f(al[best], 2) + ', is on the key with value ' + vals[best] + '. The query has length ' + f(Math.hypot(p.qx, p.qy)) + ': ' + (al[best] > 0.85 ? 'long enough that the lookup is almost a hard pick.' : al[best] < 0.32 ? 'so short that the output is close to the plain average, 3.' : 'the output is a blend of the nearest keys.');
    }
  });

  L.add('attention:eq:sdpa', {
    name: 'Why the scores are divided by the square root of the dimension', wide: true,
    hint: 'Raise $d_k$. Without the division the largest weight goes to 1: the softmax saturates and passes almost no gradient. With it, the weights keep the same spread at every dimension.',
    p: { e: ['$d_k$', 0, 9, 1, 6, (v) => String(Math.pow(2, v))] },
    x: { seed: 1 }, b: [['New vectors', (p) => { p.seed++; }]],
    draw(g, p, d) {
      const n = 8, dk = Math.pow(2, p.e);
      if (d.seed !== p.seed) { // the averages over many random queries, once per set of vectors
        d.seed = p.seed; const r = M.rng(p.seed + 300); d.g = Array.from({ length: 512 }, () => r.n()); d.z = Array.from({ length: n }, () => r.n()); d.raw = []; d.scl = [];
        for (let e = 0; e <= 9; e++) { const dd = Math.pow(2, e); let a = 0, b = 0; const R = 60; for (let k = 0; k < R; k++) { let q2 = 0; for (let l = 0; l < dd; l++) { const v = r.n(); q2 += v * v; } const z = Array.from({ length: n }, () => r.n()), q = Math.sqrt(q2); a += Math.max(...M.softmax(z.map((v) => q * v))); b += Math.max(...M.softmax(z.map((v) => q * v / Math.sqrt(dd)))); } d.raw.push(a / R); d.scl.push(b / R); }
      }
      let q2 = 0; for (let l = 0; l < dk; l++) q2 += d.g[l] * d.g[l]; const q = Math.sqrt(q2), raw = M.softmax(d.z.map((v) => q * v)), scl = M.softmax(d.z.map((v) => q * v / Math.sqrt(dk)));
      g.frame({ box: [0, 0, 0.52, 1], x: [0, n], y: [0, 1], cats: M.lin(n, 1, n).map(String), xl: 'key', title: 'one query: its ' + n + ' weights', yt: [0, 0.5, 1] }).bars(raw, { c: 1, k: 2, off: 0, gap: 0.24 }).bars(scl, { c: 0, k: 2, off: 1, gap: 0.24 }).legend([[1, 'softmax(q\u00B7k)'], [0, 'softmax(q\u00B7k / \u221Ad\u2096)']]);
      g.frame({ box: [0.52, 0, 1, 1], x: [1, 512], y: [0, 1.05], logx: true, xl: 'd\u2096', title: 'largest weight, on average', xt: [1, 8, 64, 512], yt: [0, 0.5, 1] });
      g.path(d.raw.map((v, e) => [Math.pow(2, e), v]), { c: 1, w: 2.4 }).path(d.scl.map((v, e) => [Math.pow(2, e), v]), { c: 0, w: 2.4 }).vline(dk, { c: 'ink2' }).dot(dk, d.raw[p.e], { c: 1, r: 5 }).dot(dk, d.scl[p.e], { c: 0, r: 5 });
      return 'Entries of $q$ and $k$ are drawn with variance 1, so a score $q^\\top k$ has variance $d_k$ = ' + dk + '. For this query the largest weight is **' + f(Math.max(...raw), 3) + '** without the division and **' + f(Math.max(...scl), 3) + '** with it. Averaged over 60 random queries: ' + f(d.raw[p.e], 2) + ' against ' + f(d.scl[p.e], 2) + '.';
    }
  });

  /* ---------- chapter 10 ---------- */
  L.add('transformer:eq:multihead', {
    name: 'Three heads, three ways of looking', wide: true, h: 250,
    hint: 'Tap a row to choose the query token. Each head has its own projections, so each can ask a different question: who is before me, who is after me, who is of my type. The weights are set by hand to show the idea.',
    p: { b: ['size of the projections', 1, 14, 0.5, 7] },
    x: { i: 3 },
    draw(g, p) {
      const types = ['A', 'B', 'A', 'A', 'B', 'B', 'A', 'B'], n = types.length, phi = M.TAU / 12, th = types.map((_, i) => i * phi), i0 = clamp(p.i, 0, n - 1), lab = types.map((t, i) => (i + 1) + t);
      // token = [cos, sin of its position angle, one-hot type]; head 1 turns the query back one position, head 2 forward, head 3 reads the type
      const heads = [(i, j) => p.b * Math.cos(th[j] - th[i] + phi), (i, j) => p.b * Math.cos(th[j] - th[i] - phi), (i, j) => p.b * 0.6 * (types[i] === types[j] ? 1 : 0)].map((s) => types.map((_, i) => M.softmax(types.map((_, j) => s(i, j)))));
      const names = ['head 1: the token before', 'head 2: the token after', 'head 3: the same type'];
      heads.forEach((A, k) => { const geo = g.heat(A, { box: [k / 3, 0, (k + 1) / 3, 1], rows: lab, cols: lab, min: 0, max: 1, title: names[k], m: { l: 30, t: 44, r: 6 } }); geo.box(i0, 0, i0, n - 1, 'accent', 2.5); g.pick('h' + k, geo, (i) => ({ i })); });
      const top = (A) => { const row = A[i0], m = Math.max(...row); return row.map((v, j) => [v, j]).filter((q) => q[0] > 0.6 * m).map((q) => lab[q[1]]); };
      return 'Query: token **' + lab[i0] + '**. Head 1 looks mostly at ' + top(heads[0]).join(', ') + ' (' + pct(Math.max(...heads[0][i0])) + '), head 2 at ' + top(heads[1]).join(', ') + ' (' + pct(Math.max(...heads[1][i0])) + '), head 3 at ' + top(heads[2]).join(', ') + '. A single head has one softmax per query and could not hold all three patterns at once. With $d_k = d/h$ the three small heads cost about as much as one full-width head.';
    }
  });

  L.add('transformer:eq:encoder', {
    name: 'One token through an encoder block', grab: true, h: 300,
    hint: 'Drag $x$ around the circle, and drag the tip of the orange arrow to change what attention adds. After each sub-layer the sum is put back on the circle. The faint arrows show what the feed-forward layer would add at each place: it is the same function for every token.',
    p: { c: ['size of the feed-forward update', 0, 2, 0.05, 1] },
    x: { ax: 0.5, ux: -0.75, uy: 0.55 },
    draw(g, p) {
      const W1 = [[1.2, 0.4], [-0.7, 1.1], [0.3, -1.3], [-1.0, -0.6]], b1 = [0.1, -0.2, 0.3, 0], W2 = [[0.5, -0.6, 0.2, 0.4], [0.3, 0.5, -0.6, 0.35]], b2 = [-0.05, 0.05];
      const ffn = (u) => { const hdn = W1.map((r, i) => Math.max(0, r[0] * u[0] + r[1] * u[1] + b1[i])); return W2.map((r, i) => p.c * (M.dot(r, hdn) + b2[i])); };
      const unit = (v) => { const n = Math.hypot(v[0], v[1]) || 1; return [v[0] / n, v[1] / n]; }, deg = (a, b) => { let d = (Math.atan2(b[1], b[0]) - Math.atan2(a[1], a[0])) * 180 / Math.PI; while (d > 180) d -= 360; while (d < -180) d += 360; return d; };
      const x = [Math.cos(p.ax), Math.sin(p.ax)], s1 = [x[0] + p.ux, x[1] + p.uy], u = unit(s1), fu = ffn(u), s2 = [u[0] + fu[0], u[1] + fu[1]], y = unit(s2);
      g.frame({ x: [-2.1, 2.1], y: [-1.75, 1.75], equal: true, bare: true });
      g.path(M.lin(121, 0, M.TAU).map((t) => [Math.cos(t), Math.sin(t)]), { c: 'line2', w: 2 });
      for (let k = 0; k < 24; k++) { const a = k * M.TAU / 24, q = [Math.cos(a), Math.sin(a)], v = ffn(q); g.seg(q[0], q[1], q[0] + 0.45 * v[0], q[1] + 0.45 * v[1], { c: 2, w: 1.3, al: 0.45, arrow: true, head: 5 }); }
      g.seg(0, 0, s1[0], s1[1], { c: 'ink2', w: 1, dash: [3, 4], al: 0.8 }).seg(0, 0, s2[0], s2[1], { c: 'ink2', w: 1, dash: [3, 4], al: 0.8 });
      g.seg(x[0], x[1], s1[0], s1[1], { c: 1, w: 2.4, arrow: true }).seg(u[0], u[1], s2[0], s2[1], { c: 2, w: 2.4, arrow: true });
      g.dot(u[0], u[1], { c: 0, r: 6, label: 'u', lo: { bold: true } }).dot(y[0], y[1], { c: 'good', r: 6.5, label: 'y', lo: { bold: true } });
      g.handle('x', x[0], x[1], { c: 'ink', label: 'x', on: (a, b) => ({ ax: Math.atan2(b, a) }) }).handle('a', s1[0], s1[1], { c: 1, r: 6, on: (a, b, pp) => ({ ux: a - Math.cos(pp.ax), uy: b - Math.sin(pp.ax) }) });
      g.legend([[1, '+ attention'], [2, '+ feed-forward'], ['line2', 'length \u221Ad after LayerNorm']], { at: 'left' });
      return 'Attention turns the token by **' + f(deg(x, u), 0) + '\u00B0** and the feed-forward layer by another **' + f(deg(u, y), 0) + '\u00B0**; $x$ and $y$ end up ' + f(Math.abs(deg(x, y)), 0) + '\u00B0 apart. Each sub-layer adds to the token, and layer normalization then puts the sum back at length $\\sqrt d$. (Drawn in two dimensions, with the centering step of the normalization left out.)';
    }
  });

  L.add('transformer:eq:causalmask', {
    name: 'The causal mask', wide: true, h: 250,
    hint: 'Tap a row: with the mask on, the query at that position has weights only on itself and on earlier positions, and they still sum to 1. Switch the mask off to see how much weight would have gone to the future.',
    p: { n: ['sequence length', 3, 9, 1, 6] },
    o: { mask: ['Mask', [['on', 'On'], ['off', 'Off']], 'on'] },
    x: { i: 2, seed: 1 }, b: [['New scores', (p) => { p.seed++; }]],
    draw(g, p) {
      const n = p.n, r = M.rng(p.seed + 60), S = Array.from({ length: 9 }, () => Array.from({ length: 9 }, () => 1.3 * r.n())).slice(0, n).map((row) => row.slice(0, n)), on = p.mask === 'on', i0 = clamp(p.i, 0, n - 1);
      const Sm = S.map((row, i) => row.map((v, j) => (on && j > i ? NaN : v))), Wt = Sm.map((row) => { const keep = row.map((v) => (isNaN(v) ? -Infinity : v)), mx = Math.max(...keep), e = keep.map((v) => Math.exp(v - mx)), z = M.sum(e); return e.map((v) => v / z); }), free = S.map((row) => M.softmax(row));
      const lab = M.lin(n, 1, n).map(String);
      const g1 = g.heat(Sm, { box: [0, 0, 0.5, 1], rows: lab, cols: lab, div: true, title: on ? 'scores + M  (crossed: \u2212\u221E)' : 'scores', m: { l: 30, t: 44 }, xl: 'key j' });
      const g2 = g.heat(Wt, { box: [0.5, 0, 1, 1], rows: lab, cols: lab, min: 0, max: 1, title: 'after the softmax', num: n <= 7 ? (v) => (v < 0.005 ? '0' : v > 0.995 ? '1' : v.toFixed(2).replace(/^0/, '')) : null, m: { l: 30, t: 44 }, xl: 'key j' });
      g1.box(i0, 0, i0, n - 1, 'accent', 2.5); g2.box(i0, 0, i0, n - 1, 'accent', 2.5); g.pick('a', g1, (i) => ({ i })).pick('b', g2, (i) => ({ i }));
      const fut = M.sum(free[i0].slice(i0 + 1));
      return on ? 'The query at position **' + (i0 + 1) + '** may look at ' + (i0 === 0 ? 'key 1 only, so its weight there is 1' : 'keys 1 to ' + (i0 + 1) + ': its weights are ' + Wt[i0].slice(0, i0 + 1).map((v) => f(v, 2)).join(', ') + ' and sum to 1') + '. ' + (i0 < n - 1 ? 'Later keys get exactly 0. ' : '') + 'Without the mask, ' + pct(fut) + ' of this row would sit on later positions.'
        : 'Without the mask, the query at position **' + (i0 + 1) + '** puts **' + pct(fut) + '** of its weight on later positions, which do not exist yet when the model generates text from left to right.';
    }
  });

  L.add('transformer:eq:posenc', {
    name: 'Sinusoidal positional encoding', wide: true, h: 260,
    hint: 'Drag across the picture to move the position. The top rows flicker from one position to the next, the bottom rows hardly change: the fast pairs tell neighbors apart, the slow pairs tell far positions apart.',
    p: { pos: ['position', 0, 63, 1, 12], d: ['$d$ model dimension', 8, 64, 8, 32] },
    draw(g, p) {
      const d = p.d, om = (i) => Math.pow(10000, -2 * i / d), PE = (pos, k) => (k % 2 === 0 ? Math.sin(pos * om(k / 2)) : Math.cos(pos * om((k - 1) / 2)));
      const Mx = Array.from({ length: d }, (_, k) => Array.from({ length: 64 }, (_, pos) => PE(pos, k)));
      const geo = g.heat(Mx, { box: [0, 0, 0.64, 1], square: false, div: true, min: -1, max: 1, title: 'PE(pos, k): rows are coordinates k, columns are positions', m: { l: 12, t: 28, b: 22 }, xl: 'position 0 to 63' });
      geo.box(0, p.pos, d - 1, p.pos, 'accent', 2.5); g.pick('pos', geo, (i, j) => ({ pos: j }));
      const P = g.pix(), pairs = [0, Math.round(d / 8), Math.round(d / 4), d / 2 - 1].filter((v, i, a) => a.indexOf(v) === i), x0 = g.w * 0.66, cw = (g.w - x0 - 8) / 2, R = Math.max(6, Math.min(cw / 2 - 16, (g.h - 76) / 4 - 2));
      P.text(x0 + 4, 16, 'four of the ' + d / 2 + ' pairs', { a: 'left', bold: true, size: 12.5, halo: false });
      pairs.forEach((i, k) => { const cx = x0 + cw * (k % 2) + cw / 2, cy = 38 + R + Math.floor(k / 2) * (2 * R + 34), a = p.pos * om(i); P.circle(cx, cy, R, { c: 'line2', w: 1.5, fill: 'surface2' }); P.line(cx, cy, cx + R * Math.cos(a), cy - R * Math.sin(a), { c: 'ink2', w: 1.5 }); P.circle(cx + R * Math.cos(a), cy - R * Math.sin(a), 5, { fill: k });
        P.text(cx, cy + R + 11, 'pair ' + i + ': ' + f(a / M.TAU, a / M.TAU >= 10 ? 1 : 2) + ' turns', { size: 11, c: 'ink2', halo: false }); });
      return 'Position **' + p.pos + '** is stored as ' + d / 2 + ' points on circles. Pair 0 turns by 1 radian per position and has gone round ' + f(p.pos / M.TAU, 2) + ' times; the slowest pair turns by ' + f(om(d / 2 - 1)) + ' radians per position and has moved ' + f(p.pos * om(d / 2 - 1), 3) + ' radians.';
    }
  });
})();
