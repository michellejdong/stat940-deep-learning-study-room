/* Boards for units 1 to 5: XOR, perceptron, backpropagation, optimizers, polynomial fit, batch normalization. */
(function () {
  'use strict';
  var M = window.Mth;

  Boards.add('xor', {
    title: 'One line cannot do XOR', unit: 'intro',
    missions: [
      { id: 'three', text: "With the single unit, reach three of four with both weights negative", when: function (t) { var m = t.match(/fires where (-?[\d.]+)\u00b7x\u2081 \+ (-?[\d.]+)\u00b7x\u2082/); return /^3 of 4/.test(t) && !!m && +m[1] < 0 && +m[2] < 0; } },
      { id: 'four', text: "Switch on the hidden layer and get all four points right", when: function (t) { return /^4 of 4/.test(t) && /Unit 1 fires/.test(t); } }
    ],
    blurb: 'Blue circles should be off, orange squares on. The shaded region is where the network outputs 1.',
    tries: ['With a single unit, try to get all four points right. Three is the most you can reach.', 'Add the hidden layer: the two thresholds cut a band, and the band is XOR.'],
    build: function (ctx) {
      var b = ctx.board({ ratio: 0.6, maxH: 360, label: 'The four XOR points and the region the network labels as on' });
      var pts = [[0, 0, 0], [1, 1, 0], [1, 0, 1], [0, 1, 1]];
      var hidden = ctx.toggle('Add a hidden layer of two units', false, function () { ctx.redraw(); });
      var w1 = ctx.slider('Weight on x\u2081 / threshold of unit 1', { min: -2, max: 2, step: 0.05, value: 1 }, ctx.redraw);
      var w2 = ctx.slider('Weight on x\u2082 / threshold of unit 2', { min: -2, max: 2, step: 0.05, value: 1.5 }, ctx.redraw);
      var bias = ctx.slider('Bias (single unit only)', { min: -2, max: 2, step: 0.05, value: -0.5 }, ctx.redraw);
      function out(x, y) {
        if (!hidden.value) return w1.value * x + w2.value * y + bias.value > 0 ? 1 : 0;
        var h1 = x + y > w1.value ? 1 : 0, h2 = x + y > w2.value ? 1 : 0;
        return h1 - h2 > 0.5 ? 1 : 0;
      }
      b.draw = function () {
        b.view(-0.6, 1.6, -0.5, 1.5); b.axes({ x: 'x\u2081', y: 'x\u2082', nx: 4, ny: 4 });
        var n = 44, dx = 2.2 / n, dy = 2 / n;
        for (var i = 0; i < n; i++) for (var j = 0; j < n; j++) { var x = -0.6 + (i + 0.5) * dx, y = -0.5 + (j + 0.5) * dy; if (out(x, y)) b.box(x - dx / 2, y - dy / 2, x + dx / 2, y + dy / 2, b.c.c[1], 0.16); }
        var ok = 0;
        pts.forEach(function (p) { if (out(p[0], p[1]) === p[2]) ok++; b.dot(p[0], p[1], b.c.c[p[2]], { r: 8, shape: p[2] ? 's' : 'o' }); });
        ctx.say('<b>' + ok + ' of 4</b> points correct. ' + (hidden.value ? 'Unit 1 fires when x\u2081 + x\u2082 exceeds its threshold, unit 2 likewise, and the output is "unit 1 and not unit 2".' : 'The single unit fires where ' + w1.value.toFixed(2) + '\u00b7x\u2081 + ' + w2.value.toFixed(2) + '\u00b7x\u2082 + ' + bias.value.toFixed(2) + ' > 0.'));
      };
    },
  });

  Boards.add('perceptron', {
    title: 'Perceptron learning', unit: 'backprop',
    missions: [
      { id: 'converge', text: "Run the learning rule until every point is on the right side", when: function (t) { return /Converged/.test(t); } },
      { id: 'stuck', text: "Add a point that makes the classes impossible to separate, then take 60 updates", when: function (t, n) { return n[0] >= 60 && !/Converged/.test(t); } }
    ],
    blurb: 'Click the board to add a point. Each step finds the next misclassified point and adds it to the weights.',
    tries: ['Press Step a few times and watch the line swing toward each mistake.', 'Add an orange square deep inside the blue cloud: the data stop being separable and the line never settles.'],
    build: function (ctx) {
      var b = ctx.board({ ratio: 0.6, maxH: 380, label: 'Two classes of points and the perceptron\u2019s current decision line' });
      var pts, w, mistakes, cursor, rand = M.rng(7);
      function fresh() {
        pts = [];
        for (var i = 0; i < 26; i++) { var x = rand() * 3.6 - 1.8, y = rand() * 2.6 - 1.3, s = 0.9 * x - y + 0.15; if (Math.abs(s) > 0.3) pts.push([x, y, s > 0 ? 1 : -1]); }
        reset();
      }
      function reset() { w = [0, 0, 0]; mistakes = 0; cursor = 0; }
      function wrong(p) { return p[2] * (w[0] * p[0] + w[1] * p[1] + w[2]) <= 0; }
      function step() {
        for (var k = 0; k < pts.length; k++) {
          var p = pts[(cursor + k) % pts.length];
          if (wrong(p)) { w[0] += p[2] * p[0]; w[1] += p[2] * p[1]; w[2] += p[2]; mistakes++; cursor = (cursor + k + 1) % pts.length; return p; }
        }
        return null;
      }
      var last = null;
      var cls = ctx.select('A click adds a', [['1', 'blue circle'], ['-1', 'orange square']]);
      ctx.button('Step', function () { last = step(); ctx.redraw(); }, 'primary');
      var auto = ctx.run(function () { last = step(); ctx.redraw(); if (!last) { auto.stop(); playBtn.textContent = 'Run'; } }, 6);
      var playBtn = ctx.button('Run', function () { if (auto.playing) { auto.stop(); playBtn.textContent = 'Run'; } else { auto.play(); playBtn.textContent = 'Pause'; } });
      ctx.button('Reset weights', function () { reset(); last = null; ctx.redraw(); });
      ctx.button('New points', function () { fresh(); last = null; ctx.redraw(); });
      b.onDown = function (x, y) { if (x < -2 || x > 2 || y < -1.5 || y > 1.5) return; pts.push([x, y, +cls.value]); ctx.redraw(); };
      b.draw = function () {
        b.view(-2, 2, -1.5, 1.5); b.axes({ x: 'x\u2081', y: 'x\u2082' });
        if (w[0] || w[1]) {
          var ends = Math.abs(w[1]) > Math.abs(w[0]) ? [[-2, (2 * w[0] - w[2]) / w[1]], [2, (-2 * w[0] - w[2]) / w[1]]] : [[(1.5 * w[1] - w[2]) / w[0], -1.5], [(-1.5 * w[1] - w[2]) / w[0], 1.5]];
          b.line(ends, b.c.ink, { w: 2.5 });
          var nn = Math.hypot(w[0], w[1]), cx = -w[2] * w[0] / (nn * nn), cy = -w[2] * w[1] / (nn * nn);
          if (Math.abs(cx) < 1.9 && Math.abs(cy) < 1.4) b.seg(cx, cy, cx + 0.45 * w[0] / nn, cy + 0.45 * w[1] / nn, b.c.c[2], { w: 2, arrow: true });
        }
        pts.forEach(function (p) { b.dot(p[0], p[1], b.c.c[p[2] > 0 ? 0 : 1], { r: 5.5, shape: p[2] > 0 ? 'o' : 's' }); });
        if (last) { b.g.strokeStyle = b.c.ink; b.g.lineWidth = 2; b.g.beginPath(); b.g.arc(b.X(last[0]), b.Y(last[1]), 11, 0, 6.2832); b.g.stroke(); }
        var bad = pts.filter(wrong).length;
        ctx.say('<b>' + mistakes + '</b> updates so far, ' + bad + ' of ' + pts.length + ' points on the wrong side. ' + (bad === 0 && mistakes ? 'Converged: for separable data the number of updates is at most (R/\u03b3)\u00b2.' : 'The purple arrow is the weight vector, normal to the line.'));
      };
      ctx.legend([['class +1 (circle)', 'var(--b1)', 1], ['class \u22121 (square)', 'var(--b2)', 1], ['weight vector', 'var(--b3)']]);
      fresh();
    },
  });

  Boards.add('backprop', {
    title: 'Backpropagation on a three-weight path', unit: 'backprop',
    missions: [
      { id: 'fit', text: "Take gradient steps until the loss is below 0.001", when: function (t, n) { return n[0] < 0.001 && /after [1-9]\d* gradient/.test(t); } },
      { id: 'far', text: "Choose an input and a target that start with a loss above 2", when: function (t, n) { return n[0] > 2 && /after 0 gradient/.test(t); } }
    ],
    blurb: 'A network with one input, two tanh hidden units and a linear output. Black numbers flow forward; orange numbers are the error signals flowing back.',
    tries: ['Change the target and see every error signal rescale with (prediction \u2212 target).', 'Press "Take a gradient step" until the loss is near zero. Which weight has the largest gradient at the start, and why?'],
    build: function (ctx) {
      var b = ctx.board({ ratio: 0.5, maxH: 340, pad: { l: 10, r: 10, t: 10, b: 10 }, label: 'A small network annotated with forward values, error signals and gradients' });
      var W = [0.8, -0.6], V = [1.2, 0.7];
      var xs = ctx.slider('Input x', { min: -2, max: 2, step: 0.1, value: 1 }, ctx.redraw);
      var ys = ctx.slider('Target y', { min: -2, max: 2, step: 0.1, value: 1.5 }, ctx.redraw);
      var steps = 0;
      function pass() {
        var x = xs.value, z = W.map(function (w) { return Math.tanh(w * x); }), yhat = V[0] * z[0] + V[1] * z[1], d = yhat - ys.value;
        var dh = z.map(function (zz, j) { return (1 - zz * zz) * V[j] * d; });
        return { x: x, z: z, yhat: yhat, d: d, dh: dh, gV: z.map(function (zz) { return d * zz; }), gW: dh.map(function (v) { return v * x; }), loss: 0.5 * d * d };
      }
      ctx.button('Take a gradient step', function () { var p = pass(), eta = 0.2; for (var j = 0; j < 2; j++) { V[j] -= eta * p.gV[j]; W[j] -= eta * p.gW[j]; } steps++; ctx.redraw(); }, 'primary');
      ctx.button('Reset weights', function () { W = [0.8, -0.6]; V = [1.2, 0.7]; steps = 0; ctx.redraw(); });
      b.draw = function () {
        b.view(0, 10, 0, 6);
        var p = pass(), c = b.c, f = function (v) { return (v >= 0 ? '' : '\u2212') + Math.abs(v).toFixed(2); };
        var nodes = { x: [1.2, 3], h0: [5, 4.6], h1: [5, 1.4], y: [8.8, 3] };
        function edge(a, e, wv, gv, up) {
          b.seg(a[0] + 0.45, a[1], e[0] - 0.45, e[1], c.ink2, { w: 1.5, arrow: true });
          var mx = (a[0] + e[0]) / 2, my = (a[1] + e[1]) / 2;
          b.text('w = ' + f(wv), mx, my, { align: 'center', dy: up ? -22 : 14, bold: true });
          b.text('\u2202\u2113/\u2202w = ' + f(gv), mx, my, { align: 'center', dy: up ? -8 : 28, color: c.c[2] });
        }
        edge(nodes.x, nodes.h0, W[0], p.gW[0], true); edge(nodes.x, nodes.h1, W[1], p.gW[1], false);
        edge(nodes.h0, nodes.y, V[0], p.gV[0], true); edge(nodes.h1, nodes.y, V[1], p.gV[1], false);
        function node(n, label, val, delta) {
          b.g.fillStyle = c.board; b.g.strokeStyle = c.ink; b.g.lineWidth = 2; b.g.beginPath(); b.g.arc(b.X(n[0]), b.Y(n[1]), 22, 0, 6.2832); b.g.fill(); b.g.stroke();
          b.text(label, n[0], n[1], { align: 'center', bold: true, size: 13 });
          b.text(f(val), n[0], n[1], { align: 'center', dy: -34, size: 13 });
          if (delta != null) b.text('\u03b4 = ' + f(delta), n[0], n[1], { align: 'center', dy: 36, color: c.c[1], bold: true });
        }
        node(nodes.x, 'x', p.x, null); node(nodes.h0, 'tanh', p.z[0], p.dh[0]); node(nodes.h1, 'tanh', p.z[1], p.dh[1]); node(nodes.y, '\u0177', p.yhat, p.d);
        ctx.say('Loss \u00bd(\u0177 \u2212 y)\u00b2 = <b>' + p.loss.toFixed(4) + '</b> after ' + steps + ' gradient steps. Each gradient is the \u03b4 at the arrow\u2019s head times the value at its tail.');
      };
    },
  });

  Boards.add('optim', {
    title: 'Step size, conditioning and momentum', unit: 'optim',
    missions: [
      { id: 'cliff', text: "Find a step size where plain gradient descent diverges and momentum does not", when: function (t) { return /gradient descent diverged, momentum (?!diverged)/.test(t); } },
      { id: 'ravine', text: "At a condition number of 30 or more, get the momentum loss below 1e-6", when: function (t, n) { var m = t.match(/momentum ([\d.e+-]+)\.$/); return n[0] <= 0.0671 && !!m && parseFloat(m[1]) < 1e-6; } }
    ],
    blurb: 'Gradient descent and momentum on the quadratic \u00bd(x\u00b2 + \u03ba y\u00b2). Click the board to move the starting point.',
    tries: ['Raise the step size past 2/\u03ba: plain gradient descent blows up along the steep axis.', 'Set \u03ba to 40. Find a step size and momentum that reach the center in 60 steps.', 'Turn on gradient noise and compare how the two paths jitter.'],
    build: function (ctx) {
      var b = ctx.board({ ratio: 0.52, maxH: 380, label: 'Contours of a quadratic loss with two optimizer paths' });
      var start = [-4.2, 1.3], seed = 3;
      var kap = ctx.slider('Condition number \u03ba', { min: 1, max: 50, step: 1, value: 12 }, ctx.redraw);
      var eta = ctx.slider('Step size \u03b7', { min: 0.005, max: 0.3, step: 0.005, value: 0.08 }, ctx.redraw);
      var beta = ctx.slider('Momentum \u03b2', { min: 0, max: 0.98, step: 0.02, value: 0.8 }, ctx.redraw);
      var noise = ctx.toggle('Noisy (stochastic) gradients', false, function () { seed++; ctx.redraw(); });
      b.onDown = function (x, y) { start = [Math.max(-4.8, Math.min(4.8, x)), Math.max(-2.4, Math.min(2.4, y))]; ctx.redraw(); };
      function path(mom) {
        var r = M.rng(seed), w = start.slice(), v = [0, 0], out = [w.slice()], k = kap.value;
        for (var t = 0; t < 60; t++) {
          var g = [w[0] + (noise.value ? 0.6 * M.gauss(r) : 0), k * w[1] + (noise.value ? 0.6 * M.gauss(r) : 0)];
          v = [mom * v[0] - eta.value * g[0], mom * v[1] - eta.value * g[1]];
          w = [w[0] + v[0], w[1] + v[1]];
          if (!isFinite(w[0] + w[1]) || Math.abs(w[0]) > 50 || Math.abs(w[1]) > 50) { out.push(w.slice()); break; }
          out.push(w.slice());
        }
        return out;
      }
      b.draw = function () {
        b.view(-5, 5, -2.6, 2.6); b.axes({ x: 'flat direction', y: 'steep direction' });
        var k = kap.value, g = b.g;
        g.strokeStyle = b.c.rule; g.lineWidth = 1;
        [0.3, 1, 2.5, 5, 9].forEach(function (lev) {
          g.beginPath();
          for (var a = 0; a <= 64; a++) { var th = a / 64 * 6.2832, x = Math.sqrt(2 * lev) * Math.cos(th), y = Math.sqrt(2 * lev / k) * Math.sin(th); if (a) g.lineTo(b.X(x), b.Y(y)); else g.moveTo(b.X(x), b.Y(y)); }
          g.stroke();
        });
        var p0 = path(0), p1 = path(beta.value);
        b.line(p0, b.c.c[0], { w: 2 }); b.line(p1, b.c.c[1], { w: 2 });
        p0.forEach(function (p) { if (Math.abs(p[0]) < 5 && Math.abs(p[1]) < 2.6) b.dot(p[0], p[1], b.c.c[0], { r: 2.5 }); });
        p1.forEach(function (p) { if (Math.abs(p[0]) < 5 && Math.abs(p[1]) < 2.6) b.dot(p[0], p[1], b.c.c[1], { r: 2.5, shape: 's' }); });
        b.dot(start[0], start[1], b.c.ink, { r: 6, hollow: true }); b.dot(0, 0, b.c.ink, { r: 3 });
        var loss = function (p) { var e = p[p.length - 1], v = 0.5 * (e[0] * e[0] + k * e[1] * e[1]); return !isFinite(v) || v > 1e4 ? 'diverged' : v.toExponential(1); };
        var lim = 2 / k, limM = 2 * (1 + beta.value) / k;
        ctx.say('Stable step sizes: below <b>' + lim.toFixed(3) + '</b> without momentum, below <b>' + limM.toFixed(3) + '</b> with it. Loss after 60 steps: gradient descent ' + loss(p0) + ', momentum ' + loss(p1) + '.');
      };
      ctx.legend([['gradient descent', 'var(--b1)'], ['with momentum', 'var(--b2)']]);
    },
  });

  // least squares with a ridge penalty, by Gaussian elimination
  function solve(A, rhs) {
    var n = A.length, i, j, k, a = A.map(function (r, i) { return r.concat([rhs[i]]); });
    for (i = 0; i < n; i++) {
      var piv = i; for (j = i + 1; j < n; j++) if (Math.abs(a[j][i]) > Math.abs(a[piv][i])) piv = j;
      var tmp = a[i]; a[i] = a[piv]; a[piv] = tmp;
      for (j = i + 1; j < n; j++) { var f = a[j][i] / a[i][i]; for (k = i; k <= n; k++) a[j][k] -= f * a[i][k]; }
    }
    var x = new Array(n);
    for (i = n - 1; i >= 0; i--) { var s = a[i][n]; for (j = i + 1; j < n; j++) s -= a[i][j] * x[j]; x[i] = s / a[i][i]; }
    return x;
  }
  Boards.add('polyfit', {
    title: 'Capacity against weight decay', unit: 'regular',
    missions: [
      { id: 'overfit', text: "Make the training error fall below 0.02 while the test error rises above 0.5", when: function (t, n) { return n[0] < 0.02 && (n[1] > 0.5 || /over 99/.test(t)); } },
      { id: 'balance', text: "Bring the test error below 0.15", when: function (t, n) { return n[1] < 0.15; } }
    ],
    blurb: 'Twelve noisy samples of a sine curve, fitted by a polynomial with an L\u00b2 penalty. The dashed line is the truth.',
    tries: ['Degree 11 with almost no penalty passes through every point and is useless between them.', 'Keep degree 11 and raise the penalty: watch the effective number of parameters fall and the test error with it.'],
    build: function (ctx) {
      var b = ctx.board({ ratio: 0.5, maxH: 360, label: 'Noisy data, the true curve and the fitted polynomial' });
      var seed = 11, data;
      var deg = ctx.slider('Polynomial degree', { min: 1, max: 11, step: 1, value: 9 }, ctx.redraw);
      var lam = ctx.slider('Penalty \u03b1 (log scale)', { min: -9, max: 0, step: 0.25, value: -9, fmt: function (v) { return '10^' + v; } }, ctx.redraw);
      ctx.button('New sample', function () { seed++; make(); ctx.redraw(); });
      var truth = function (x) { return Math.sin(2 * Math.PI * x); };
      function make() { var r = M.rng(seed); data = M.range(0, 1, 12).map(function (x) { return [x, truth(x) + 0.25 * M.gauss(r)]; }); }
      function feats(x, d) { var t = 2 * x - 1, row = [1]; for (var k = 1; k <= d; k++) row.push(row[k - 1] * t); return row; }
      b.draw = function () {
        b.view(0, 1, -1.8, 1.8); b.axes({ x: 'x', y: 'y' });
        var d = deg.value, a = Math.pow(10, lam.value), X = data.map(function (p) { return feats(p[0], d); }), n = d + 1, i, j, k;
        var G = []; for (i = 0; i < n; i++) { G.push([]); for (j = 0; j < n; j++) { var s = 0; for (k = 0; k < X.length; k++) s += X[k][i] * X[k][j]; G[i].push(s); } }
        var Gr = G.map(function (r, i) { var c = r.slice(); c[i] += a; return c; });
        var w = solve(Gr.map(function (r) { return r.slice(); }), G.map(function (_, i) { var s = 0; for (k = 0; k < X.length; k++) s += X[k][i] * data[k][1]; return s; }));
        var dof = 0; for (j = 0; j < n; j++) { var col = solve(Gr.map(function (r) { return r.slice(); }), G.map(function (r) { return r[j]; })); dof += col[j]; }
        var fit = function (x) { var f = feats(x, d), s = 0; for (var q = 0; q < n; q++) s += f[q] * w[q]; return s; };
        var grid = M.range(0, 1, 200);
        b.line(grid.map(function (x) { return [x, truth(x)]; }), b.c.ink2, { w: 1.5, dash: [5, 4] });
        b.line(grid.map(function (x) { return [x, Math.max(-5, Math.min(5, fit(x)))]; }), b.c.c[0], { w: 2.5 });
        data.forEach(function (p) { b.dot(p[0], p[1], b.c.c[1], { r: 5 }); });
        var tr = data.reduce(function (s, p) { return s + Math.pow(fit(p[0]) - p[1], 2); }, 0) / data.length;
        var te = grid.reduce(function (s, x) { return s + Math.pow(fit(x) - truth(x), 2); }, 0) / grid.length + 0.0625;
        ctx.say('Training error <b>' + tr.toFixed(3) + '</b>, test error <b>' + (te > 99 ? 'over 99' : te.toFixed(3)) + '</b> (noise floor 0.063). Effective parameters, the trace of the smoother: <b>' + dof.toFixed(1) + '</b> of ' + n + '.');
      };
      make();
    },
  });

  Boards.add('batchnorm', {
    title: 'Signal size through depth, with and without normalization', unit: 'dropout',
    missions: [
      { id: 'vanish', text: "Without normalization, find a weight scale that shrinks the signal below 0.001 after 12 layers", when: function (t, n) { return n[1] < 1e-3; } },
      { id: 'steady', text: "Find the weight scale that keeps the spread between 0.5 and 2 after 12 layers", when: function (t, n) { return n[1] >= 0.5 && n[1] <= 2; } }
    ],
    blurb: 'A batch of 128 random inputs passes through 12 random layers of 48 units. The lines show the spread of the values entering each layer.',
    tries: ['Use the rectifier and move the weight scale off 1.41: without normalization the signal explodes or dies geometrically.', 'Normalized layers ignore the weight scale completely. That is the scale invariance from the notes.'],
    build: function (ctx) {
      var b = ctx.board({ ratio: 0.48, maxH: 340, label: 'Standard deviation of pre-activations by layer, with and without batch normalization' });
      var seed = 5, hover = null;
      var gain = ctx.slider('Weight scale g (weights have variance g\u00b2/width)', { min: 0.4, max: 3, step: 0.05, value: 1.8 }, ctx.redraw);
      var act = ctx.select('Activation', [['relu', 'rectifier, max(0, a)'], ['tanh', 'tanh']], ctx.redraw);
      ctx.button('New random weights', function () { seed++; ctx.redraw(); });
      function sim(norm) {
        var r = M.rng(seed), W = 48, B = 128, L = 12, z = [], out = [], i, j, k, l;
        for (i = 0; i < B; i++) { z.push([]); for (j = 0; j < W; j++) z[i].push(M.gauss(r)); }
        for (l = 0; l < L; l++) {
          var w = []; for (j = 0; j < W; j++) { w.push([]); for (k = 0; k < W; k++) w[j].push(M.gauss(r) * gain.value / Math.sqrt(W)); }
          var a = z.map(function (row) { return w.map(function (wr) { var s = 0; for (var q = 0; q < W; q++) s += wr[q] * row[q]; return s; }); });
          var tot = 0, m, sd;
          for (j = 0; j < W; j++) { m = 0; for (i = 0; i < B; i++) m += a[i][j]; m /= B; sd = 0; for (i = 0; i < B; i++) sd += Math.pow(a[i][j] - m, 2); sd = Math.sqrt(sd / B); tot += sd; if (norm) for (i = 0; i < B; i++) a[i][j] = (a[i][j] - m) / (sd + 1e-9); }
          out.push(norm ? 1 : tot / W);
          z = a.map(function (row) { return row.map(function (v) { return act.value === 'relu' ? Math.max(0, v) : Math.tanh(v); }); });
        }
        return out;
      }
      b.onHover = function (x) { hover = x; b.redraw(); };
      b.draw = function () {
        var raw = sim(false), bn = sim(true), lg = function (v) { return Math.log10(Math.max(v, 1e-9)); };
        var lo = Math.min(-1, Math.floor(Math.min.apply(null, raw.map(lg)))), hi = Math.max(1, Math.ceil(Math.max.apply(null, raw.map(lg))));
        b.view(1, 12, lo, hi); b.axes({ x: 'layer', y: 'spread of pre-activations', nx: 11, yt: function (v) { return '10^' + v; } });
        var p0 = raw.map(function (v, i) { return [i + 1, lg(v)]; }), p1 = bn.map(function (v, i) { return [i + 1, lg(v)]; });
        b.line(p0, b.c.c[0], { w: 2 }); b.line(p1, b.c.c[1], { w: 2 });
        p0.forEach(function (p) { b.dot(p[0], p[1], b.c.c[0], { r: 4 }); }); p1.forEach(function (p) { b.dot(p[0], p[1], b.c.c[1], { r: 4, shape: 's' }); });
        b.text('no normalization', 12, p0[11][1], { align: 'right', dy: -12, dx: -4 }); b.text('batch normalization', 12, p1[11][1], { align: 'right', dy: 13, dx: -4 });
        var li = hover == null ? 0 : Math.max(1, Math.min(12, Math.round(hover)));
        if (li) { b.seg(li, lo, li, hi, b.c.ink2, { w: 1, dash: [3, 3] }); }
        var per = raw[11] / raw[10];
        ctx.say('Without normalization the spread changes by a factor of about <b>' + per.toFixed(2) + '</b> per layer; after 12 layers it is <b>' + raw[11].toExponential(1) + '</b>. With batch normalization it is 1 at every layer, whatever g is.' + (li ? ' Layer ' + li + ': <b>' + raw[li - 1].toExponential(1) + '</b> without, 1 with.' : ''));
      };
    },
  });
})();
