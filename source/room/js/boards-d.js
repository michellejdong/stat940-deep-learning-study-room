/* Boards for units 17 to 20: diffusion in one dimension, signals on a graph, shattering, and the size of a capacity bound. */
(function () {
  'use strict';
  var M = window.Mth;

  Boards.add('diffusion', {
    title: 'Noising and denoising in one dimension', unit: 'diffusion',
    missions: [
      { id: 'noise', text: "Run the forward process to its last step", when: function (t) { var m = t.match(/^Forward process, step (\d+) of (\d+)/); return !!m && m[1] === m[2]; } },
      { id: 'back', text: "Run the reverse process all the way back to step 0", when: function (t) { return /^Reverse process, step 0 of/.test(t); } }
    ],
    blurb: 'The data are a mixture of two bumps. Bars are 600 particles; the line is the exact density at that step.',
    tries: ['Drag the step slider forward: two bumps melt into one standard normal.', 'Press "Run the reverse process": particles start as pure noise and are denoised step by step, here with the exact noise prediction. The two bumps come back.'],
    build: function (ctx) {
      var b = ctx.board({ ratio: 0.42, maxH: 320, label: 'Histogram of particles and the exact density at the current diffusion step' });
      var T = 100, beta = [], abar = [1], comp = [[0.5, -2, 0.3], [0.5, 1.5, 0.5]], r = M.rng(4), n = 600, x0 = [], eps = [], xs = null, tcur = 0, i;
      for (i = 1; i <= T; i++) { beta[i] = 0.002 + (0.08 - 0.002) * (i - 1) / (T - 1); abar[i] = abar[i - 1] * (1 - beta[i]); }
      for (i = 0; i < n; i++) { var c = comp[r() < 0.5 ? 0 : 1]; x0.push(c[1] + c[2] * M.gauss(r)); eps.push(M.gauss(r)); }
      function mix(t) { return comp.map(function (c) { return [c[0], Math.sqrt(abar[t]) * c[1], Math.sqrt(abar[t] * c[2] * c[2] + 1 - abar[t])]; }); }
      function dens(x, t) { return mix(t).reduce(function (s, c) { return s + c[0] * M.normal(x, c[1], c[2]); }, 0); }
      function score(x, t) { var num = 0, den = 0; mix(t).forEach(function (c) { var p = c[0] * M.normal(x, c[1], c[2]); den += p; num += p * -(x - c[1]) / (c[2] * c[2]); }); return den > 1e-300 ? num / den : -x; }
      var ts = ctx.slider('Step t', { min: 0, max: T, step: 1, value: 0 }, function (v) { anim.stop(); xs = null; tcur = v; ctx.redraw(); });
      var anim = ctx.run(function () {
        for (var k = 0; k < 2 && tcur > 0; k++) {
          var t = tcur, a = 1 - beta[t];
          xs = xs.map(function (x) { var e = -Math.sqrt(1 - abar[t]) * score(x, t); return (x - beta[t] / Math.sqrt(1 - abar[t]) * e) / Math.sqrt(a) + (t > 1 ? Math.sqrt(beta[t]) * M.gauss(r) : 0); });
          tcur--;
        }
        ts.set(tcur); ctx.redraw();
        if (tcur <= 0) anim.stop();
      }, 24);
      ctx.button('Run the reverse process', function () { xs = []; for (var k = 0; k < n; k++) xs.push(M.gauss(r)); tcur = T; ts.set(T); anim.play(); }, 'primary');
      ctx.button('Back to the forward process', function () { anim.stop(); xs = null; tcur = 0; ts.set(0); ctx.redraw(); });
      b.draw = function () {
        var t = tcur, pts = xs || x0.map(function (v, k) { return Math.sqrt(abar[t]) * v + Math.sqrt(1 - abar[t]) * eps[k]; }), bins = 70, lo = -5, hi = 5, w = (hi - lo) / bins, cnt = [];
        for (var k = 0; k < bins; k++) cnt.push(0);
        pts.forEach(function (v) { var j = Math.floor((v - lo) / w); if (j >= 0 && j < bins) cnt[j]++; });
        b.view(lo, hi, 0, 0.9); b.axes({ x: 'x at step ' + t, y: 'density', ny: 4 });
        cnt.forEach(function (c, j) { if (c) b.box(lo + j * w, 0, lo + (j + 1) * w, Math.min(0.9, c / (n * w)), b.c.c[0], 0.45); });
        b.line(M.range(lo, hi, 201).map(function (x) { return [x, Math.min(0.9, dens(x, t))]; }), b.c.ink, { w: 2 });
        ctx.say((xs ? 'Reverse process, ' : 'Forward process, ') + 'step <b>' + t + '</b> of ' + T + '. Signal fraction \u221a\u03b1\u0304 = <b>' + Math.sqrt(abar[t]).toFixed(3) + '</b>, noise fraction \u221a(1 \u2212 \u03b1\u0304) = <b>' + Math.sqrt(1 - abar[t]).toFixed(3) + '</b>.' + (xs ? ' Each step removes the predicted noise, then adds a little fresh noise.' : ''));
      };
    },
  });

  // eigen-decomposition of a small symmetric matrix by Jacobi rotations; returns {val, vec} sorted by eigenvalue
  function eig(S) {
    var n = S.length, A = S.map(function (r) { return r.slice(); }), V = S.map(function (_, i) { return S.map(function (_, j) { return i === j ? 1 : 0; }); }), p, q, k;
    for (var sweep = 0; sweep < 80; sweep++) {
      var off = 0; for (p = 0; p < n; p++) for (q = p + 1; q < n; q++) off += A[p][q] * A[p][q];
      if (off < 1e-20) break;
      for (p = 0; p < n; p++) for (q = p + 1; q < n; q++) {
        if (Math.abs(A[p][q]) < 1e-15) continue;
        var th = (A[q][q] - A[p][p]) / (2 * A[p][q]), t = (th >= 0 ? 1 : -1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
        for (k = 0; k < n; k++) { var a = A[k][p], d = A[k][q]; A[k][p] = c * a - s * d; A[k][q] = s * a + c * d; }
        for (k = 0; k < n; k++) { a = A[p][k]; d = A[q][k]; A[p][k] = c * a - s * d; A[q][k] = s * a + c * d; }
        for (k = 0; k < n; k++) { a = V[k][p]; d = V[k][q]; V[k][p] = c * a - s * d; V[k][q] = s * a + c * d; }
      }
    }
    var order = A.map(function (_, i) { return i; }).sort(function (i, j) { return A[i][i] - A[j][j]; });
    return { val: order.map(function (i) { return A[i][i]; }), vec: order.map(function (i) { return V.map(function (r) { return r[i]; }); }) };
  }
  Boards.add('graph', {
    title: 'Frequencies and smoothing on a graph', unit: 'graph',
    missions: [
      { id: 'high', text: "Find the eigenvector with the highest frequency", when: function (t) { return /^Eigenvector 8 of 8/.test(t); } },
      { id: 'smooth', text: "Apply graph convolutions to a signal until its spread falls below 0.05", when: function (t, n) { return /^After/.test(t) && n[1] < 0.05; } }
    ],
    blurb: 'Two tight groups of four nodes joined by one edge. Blue is positive, orange negative; the number is the signal at each node.',
    tries: ['Step through the Laplacian\u2019s eigenvectors. The second one splits the graph at the bridge: that is spectral clustering.', 'Switch to "a signal I choose", click a node, and apply graph convolutions. Count how many it takes before the two groups are indistinguishable.'],
    build: function (ctx) {
      var b = ctx.board({ ratio: 0.46, maxH: 330, pad: { l: 8, r: 8, t: 8, b: 8 }, label: 'An eight-node graph with a value on each node' });
      var pos = [[1, 3], [2.4, 4.3], [2.4, 1.7], [3.8, 3], [6.2, 3], [7.6, 4.3], [7.6, 1.7], [9, 3]], E = [[0, 1], [0, 2], [1, 2], [1, 3], [2, 3], [0, 3], [3, 4], [4, 5], [4, 6], [5, 6], [5, 7], [6, 7], [4, 7]], n = 8, i, j;
      var A = pos.map(function () { return pos.map(function () { return 0; }); });
      E.forEach(function (e) { A[e[0]][e[1]] = A[e[1]][e[0]] = 1; });
      var deg = A.map(function (r) { return r.reduce(function (s, v) { return s + v; }, 0); });
      var Lap = A.map(function (r, i) { return r.map(function (v, j) { return (i === j ? deg[i] : 0) - v; }); }), ev = eig(Lap);
      var P = A.map(function (r, i) { return r.map(function (v, j) { return (v + (i === j ? 1 : 0)) / Math.sqrt((deg[i] + 1) * (deg[j] + 1)); }); });
      var sig = [1, 0, 0, 0, 0, 0, 0, 0], layers = 0;
      var mode = ctx.select('Show', [['eig', 'an eigenvector of the Laplacian'], ['sig', 'a signal I choose']], ctx.redraw);
      var kk = ctx.slider('Eigenvector number', { min: 1, max: n, step: 1, value: 2 }, ctx.redraw);
      ctx.button('Apply one graph convolution', function () { mode.set('sig'); sig = P.map(function (r) { return r.reduce(function (s, v, j) { return s + v * sig[j]; }, 0); }); layers++; ctx.redraw(); }, 'primary');
      ctx.button('Reset the signal', function () { sig = [1, 0, 0, 0, 0, 0, 0, 0]; layers = 0; ctx.redraw(); });
      b.onDown = function (x, y) { for (var k = 0; k < n; k++) if (Math.hypot(x - pos[k][0], y - pos[k][1]) < 0.6) { sig = sig.map(function () { return 0; }); sig[k] = 1; layers = 0; mode.set('sig'); ctx.redraw(); } };
      b.draw = function () {
        b.view(0, 10, 0.6, 5.4);
        var x = mode.value === 'eig' ? ev.vec[kk.value - 1] : sig, mx = Math.max.apply(null, x.map(Math.abs)) || 1, c = b.c;
        E.forEach(function (e) { b.seg(pos[e[0]][0], pos[e[0]][1], pos[e[1]][0], pos[e[1]][1], c.ink2, { w: 2 }); });
        pos.forEach(function (p, k) {
          var g = b.g, px = b.X(p[0]), py = b.Y(p[1]);
          g.fillStyle = c.board; g.beginPath(); g.arc(px, py, 21, 0, 6.2832); g.fill();
          g.globalAlpha = Math.min(1, Math.abs(x[k]) / mx) * 0.85; g.fillStyle = x[k] >= 0 ? c.c[0] : c.c[1]; g.beginPath(); g.arc(px, py, 21, 0, 6.2832); g.fill(); g.globalAlpha = 1;
          g.strokeStyle = c.ink; g.lineWidth = 2; g.beginPath(); g.arc(px, py, 21, 0, 6.2832); g.stroke();
          b.text(x[k].toFixed(2), p[0], p[1], { align: 'center', size: 12, bold: true });
        });
        var quad = 0; E.forEach(function (e) { quad += Math.pow(x[e[0]] - x[e[1]], 2); });
        if (mode.value === 'eig') ctx.say('Eigenvector ' + kk.value + ' of 8 has eigenvalue <b>' + ev.val[kk.value - 1].toFixed(3) + '</b>, which equals its total squared difference across edges, x\u1d40Lx = ' + quad.toFixed(3) + '. Small eigenvalue: smooth. Large: neighbors disagree.');
        else { var rel = x.map(function (v, k) { return v / Math.sqrt(deg[k] + 1); }), spread = Math.max.apply(null, rel) - Math.min.apply(null, rel); ctx.say('After <b>' + layers + '</b> graph convolutions. Spread of the degree-adjusted values across nodes: <b>' + spread.toFixed(4) + '</b>. Each layer averages neighbors, so the spread decays toward zero: oversmoothing.'); }
      };
    },
  });

  Boards.add('shatter', {
    title: 'Can a line realize this labeling?', unit: 'pac',
    missions: [
      { id: 'three', text: "Try five different labelings of the three points: a line manages every one", when: function (t, n, memo) { var m = t.match(/^Labeling ([+\u2212 ]+):/); if (m && /these 3 points/.test(t) && /A line realizes/.test(t)) { memo.seen = memo.seen || {}; memo.seen[m[1]] = 1; } return !!memo.seen && Object.keys(memo.seen).length >= 5; } },
      { id: 'four', text: "With four points, find a labeling that no line can realize", when: function (t) { return /these 4 points/.test(t) && /No line can/.test(t); } }
    ],
    blurb: 'Click a point to flip its label. The board draws a separating line when one exists.',
    tries: ['With three points, try all eight labelings. A line manages every one: the set is shattered.', 'Switch to four points and find a labeling no line can produce. The count below tells you how many there are.'],
    build: function (ctx) {
      var b = ctx.board({ ratio: 0.5, maxH: 340, label: 'Labeled points in the plane and a separating line when one exists' });
      var SETS = { three: [[-1, -0.6], [1, -0.6], [0, 0.9]], quad: [[-1, -0.8], [1, -0.8], [1, 0.8], [-1, 0.8]], inside: [[-1.2, -0.8], [1.2, -0.8], [0, 1], [0, -0.1]] }, pts, lab;
      var which = ctx.select('Points', [['three', 'three points'], ['quad', 'four points, corners of a rectangle'], ['inside', 'four points, one inside the others']], function () { load(); ctx.redraw(); });
      function load() { pts = SETS[which.value]; lab = pts.map(function (_, i) { return pts.length === 3 && i % 2 ? -1 : 1; }); }
      function separate(l) {
        var w = [0, 0, 0];
        for (var it = 0; it < 4000; it++) { var bad = false; for (var i = 0; i < pts.length; i++) if (l[i] * (w[0] * pts[i][0] + w[1] * pts[i][1] + w[2]) <= 0) { w[0] += l[i] * pts[i][0]; w[1] += l[i] * pts[i][1]; w[2] += l[i]; bad = true; } if (!bad) return w; }
        return null;
      }
      b.onDown = function (x, y) { for (var i = 0; i < pts.length; i++) if (Math.hypot(x - pts[i][0], y - pts[i][1]) < 0.3) { lab[i] = -lab[i]; ctx.redraw(); } };
      b.draw = function () {
        b.view(-2.4, 2.4, -1.5, 1.5); b.axes({ grid: false, nx: 4, ny: 3 });
        var w = separate(lab), k = pts.length, ok = 0;
        for (var m = 0; m < (1 << k); m++) if (separate(pts.map(function (_, i) { return (m >> i) & 1 ? 1 : -1; }))) ok++;
        if (w) { var ends = Math.abs(w[1]) > Math.abs(w[0]) ? [[-2.4, (2.4 * w[0] - w[2]) / w[1]], [2.4, (-2.4 * w[0] - w[2]) / w[1]]] : [[(1.5 * w[1] - w[2]) / w[0], -1.5], [(-1.5 * w[1] - w[2]) / w[0], 1.5]]; b.line(ends, b.c.ink, { w: 2.5 }); }
        pts.forEach(function (p, i) { b.dot(p[0], p[1], b.c.c[lab[i] > 0 ? 0 : 1], { r: 10, shape: lab[i] > 0 ? 'o' : 's' }); });
        ctx.say('Labeling ' + lab.map(function (l) { return l > 0 ? '+' : '\u2212'; }).join(' ') + ': ' + (w ? 'A line realizes this labeling. ' : '<b>No line can realize this labeling.</b> ') + 'Of the ' + (1 << k) + ' labelings of these ' + k + ' points, lines achieve <b>' + ok + '</b>' + (ok === (1 << k) ? ': the set is shattered.' : ', so this set is not shattered.'));
      };
      load();
      ctx.legend([['label +1 (circle)', 'var(--b1)', 1], ['label \u22121 (square)', 'var(--b2)', 1]]);
    },
  });

  Boards.add('vcbound', {
    title: 'When does a capacity bound say anything?', unit: 'pac',
    missions: [
      { id: 'useful', text: "For a class of dimension 1,000 or more, find a sample size where the bound on the gap is below 0.1", when: function (t, n) { return n[0] >= 1000 && n[2] < 0.1; } },
      { id: 'vacuous', text: "Raise the dimension until even a million samples leave the bound above 1", when: function (t, n) { return n[1] >= 1e6 && n[2] > 1; } }
    ],
    blurb: 'The classical bound on the gap between training error and true error, for a class of Vapnik\u2013Chervonenkis dimension d, against the number of samples. An error rate cannot exceed 1, so the bound is empty above the dashed line.',
    tries: ['Set d to 3, the dimension of lines in the plane. A few thousand samples already give a useful guarantee.', 'Set d to 10 million, a small modern network, and find the 50,000-sample point of a dataset like CIFAR-10.'],
    build: function (ctx) {
      var b = ctx.board({ ratio: 0.44, maxH: 320, label: 'Generalization gap bound against sample size on logarithmic axes' });
      var hov = null;
      var d = ctx.slider('Dimension d (log scale)', { min: 0, max: 8, step: 0.25, value: 0.5, fmt: function (v) { return Math.round(Math.pow(10, v)).toLocaleString('en-US'); } }, ctx.redraw);
      var conf = ctx.slider('Failure probability \u03b4', { min: 0.001, max: 0.2, step: 0.001, value: 0.05 }, ctx.redraw);
      function gap(lm) { var m = Math.pow(10, lm), dd = Math.round(Math.pow(10, d.value)); return Math.sqrt(8 / m * (dd * Math.log(2 * Math.E * Math.max(m, dd) / dd) + Math.log(4 / conf.value))); }
      b.onHover = function (x) { hov = x; b.redraw(); };
      b.draw = function () {
        b.view(1, 10, -3, 3); b.axes({ x: 'number of samples m', y: 'bound on the gap', xt: function (v) { return '10^' + v; }, yt: function (v) { return v === 0 ? '1' : '10^' + v; }, nx: 9, ny: 6 });
        b.seg(1, 0, 10, 0, b.c.ink2, { w: 1.5, dash: [5, 4] });
        b.line(M.range(1, 10, 181).map(function (lm) { return [lm, Math.max(-3, Math.min(3, Math.log10(gap(lm))))]; }), b.c.c[0], { w: 2.5 });
        var need = null; for (var lm = 1; lm <= 10; lm += 0.01) if (gap(lm) < 1) { need = lm; break; }
        var at = hov == null ? 4.7 : Math.max(1, Math.min(10, hov));
        b.seg(at, -3, at, 3, b.c.ink2, { w: 1, dash: [3, 3] }); b.dot(at, Math.max(-3, Math.min(3, Math.log10(gap(at)))), b.c.c[1], { r: 5 });
        b.text('bound is empty above this line', 1.1, 0, { dy: -9, size: 12, color: b.c.ink2 });
        ctx.say('Dimension <b>' + Math.round(Math.pow(10, d.value)).toLocaleString('en-US') + '</b>. With <b>' + Math.round(Math.pow(10, at)).toLocaleString('en-US') + '</b> samples the bound on the gap is <b>' + (gap(at) > 100 ? gap(at).toExponential(1) : gap(at).toFixed(3)) + '</b>. It drops below 1 only after about <b>' + (need ? Math.round(Math.pow(10, need)).toLocaleString('en-US') : 'more than ten billion') + '</b> samples.');
      };
    },
  });
})();
