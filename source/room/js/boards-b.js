/* Boards for units 6 to 11: convolution, normalization axes, gradients through time, attention, positional encoding, pretraining objectives. */
(function () {
  'use strict';
  var M = window.Mth, h = App.h;

  Boards.add('conv', {
    title: 'A kernel sliding over an image', unit: 'cnn',
    missions: [
      { id: 'same', text: "Choose the stride and padding that keep the output as wide as the input", when: function (t, n) { return /^Output width/.test(t) && n[0] === 9; } },
      { id: 'five', text: "Get an output of width 5", when: function (t, n) { return /^Output width/.test(t) && n[0] === 5; } }
    ],
    blurb: 'Left: a 9 by 9 input (click cells to draw). Right: the feature map. Hover an output cell to see the patch that produced it.',
    tries: ['Use the vertical-edge kernel on the default picture: only the left and right sides of the square respond, with opposite signs.', 'Switch the stride to 2 and the padding to 1 and predict the output size before you look.'],
    build: function (ctx) {
      var b = ctx.board({ ratio: 0.46, maxH: 360, pad: { l: 8, r: 8, t: 8, b: 8 }, label: 'An input grid, a three by three kernel and the resulting feature map' });
      var N = 9, img = [], hov = null, KS = {
        vert: ['vertical edge', [-1, 0, 1, -1, 0, 1, -1, 0, 1]], horiz: ['horizontal edge', [-1, -1, -1, 0, 0, 0, 1, 1, 1]],
        blur: ['blur (average)', [1, 1, 1, 1, 1, 1, 1, 1, 1].map(function (v) { return v / 9; })], sharp: ['sharpen', [0, -1, 0, -1, 5, -1, 0, -1, 0]] };
      for (var i = 0; i < N; i++) { img.push([]); for (var j = 0; j < N; j++) img[i].push(i >= 2 && i <= 6 && j >= 2 && j <= 6 ? 1 : 0); }
      var ker = ctx.select('Kernel', Object.keys(KS).map(function (k) { return [k, KS[k][0]]; }), ctx.redraw);
      var stride = ctx.select('Stride', [['1', '1'], ['2', '2']], ctx.redraw), pad = ctx.select('Padding', [['0', '0'], ['1', '1']], ctx.redraw);
      function at(r, c) { return r < 0 || c < 0 || r >= N || c >= N ? 0 : img[r][c]; }
      function geom() { var s = +stride.value, p = +pad.value, n = Math.floor((N + 2 * p - 3) / s) + 1; return { s: s, p: p, n: n, cell: Math.min(1, 9 / n) }; }
      function cellOf(x, y) { var g = geom(); if (x >= 11 && y >= 0.5) { var c = Math.floor((x - 11) / g.cell), r = Math.floor((9.5 - y) / g.cell); if (r >= 0 && c >= 0 && r < g.n && c < g.n) return ['out', r, c]; } if (x >= 0.5 && x < 9.5 && y >= 0.5 && y < 9.5) return ['in', Math.floor(9.5 - y), Math.floor(x - 0.5)]; return null; }
      b.onDown = function (x, y) { var c = cellOf(x, y); if (c && c[0] === 'in') { img[c[1]][c[2]] = 1 - img[c[1]][c[2]]; ctx.redraw(); } };
      b.onHover = function (x, y) { var c = x == null ? null : cellOf(x, y); hov = c && c[0] === 'out' ? c : null; ctx.redraw(); };
      b.draw = function () {
        b.view(0, 20.5, 0, 10);
        var g = geom(), K = KS[ker.value][1], c = b.c, r, q, u, v;
        if (hov && (hov[1] >= g.n || hov[2] >= g.n)) hov = null; // the output grid shrank under the pointed cell
        for (r = 0; r < N; r++) for (q = 0; q < N; q++) b.box(0.5 + q, 8.5 - r, 1.5 + q, 9.5 - r, img[r][q] ? c.ink : c.board, 1, c.rule);
        var mx = 1e-9, out = [];
        for (r = 0; r < g.n; r++) { out.push([]); for (q = 0; q < g.n; q++) { var s = 0; for (u = 0; u < 3; u++) for (v = 0; v < 3; v++) s += K[u * 3 + v] * at(r * g.s - g.p + u, q * g.s - g.p + v); out[r].push(s); mx = Math.max(mx, Math.abs(s)); } }
        for (r = 0; r < g.n; r++) for (q = 0; q < g.n; q++) { var val = out[r][q], x0 = 11 + q * g.cell, y1 = 9.5 - r * g.cell; b.box(x0, y1 - g.cell, x0 + g.cell, y1, val >= 0 ? c.c[0] : c.c[1], Math.abs(val) / mx * 0.9, c.rule); }
        b.text('input 9 \u00d7 9', 0.5, 0.25, { size: 12 }); b.text('output ' + g.n + ' \u00d7 ' + g.n + ' (blue positive, orange negative)', 11, 0.25, { size: 12 });
        var msg = 'Output width = \u230a(9 + 2\u00b7' + g.p + ' \u2212 3)/' + g.s + '\u230b + 1 = <b>' + g.n + '</b>. This layer has 3\u00b73\u00b71 + 1 = 10 parameters, whatever the image size.';
        if (hov) {
          var rr = hov[1], cc = hov[2], top = rr * g.s - g.p, left = cc * g.s - g.p;
          b.g.strokeStyle = c.c[2]; b.g.lineWidth = 3; b.g.strokeRect(b.X(0.5 + left), b.Y(9.5 - top), b.X(3) - b.X(0), b.Y(0) - b.Y(3));
          b.g.strokeRect(b.X(11 + cc * g.cell), b.Y(9.5 - rr * g.cell), b.X(g.cell) - b.X(0), b.Y(0) - b.Y(g.cell));
          msg = 'Output (' + (rr + 1) + ', ' + (cc + 1) + ') = <b>' + out[rr][cc].toFixed(2) + '</b>: the sum of the nine products of kernel weights and the outlined patch (rows ' + (top + 1) + ' to ' + (top + 3) + ', columns ' + (left + 1) + ' to ' + (left + 3) + ').';
        }
        ctx.say(msg);
      };
    },
  });

  Boards.add('normaxes', {
    title: 'Which entries share a mean and a variance?', unit: 'norms',
    missions: [
      { id: 'layer', text: "Find the normalization that uses every channel of one example", when: function (t) { return /every channel of one example/.test(t); } },
      { id: 'instance', text: "Find the one that shares statistics among the fewest cells", when: function (t) { return /one channel of one example only/.test(t); } }
    ],
    blurb: 'Each cell is one channel of one example (its height and width folded in). Click a cell: the highlighted cells are normalized together with it.',
    tries: ['Batch normalization pools down a column, across examples. Everything else stays inside one row.', 'With a batch of one, which methods still have anything to average over?'],
    build: function (ctx) {
      var b = ctx.board({ ratio: 0.36, maxH: 260, pad: { l: 92, r: 12, t: 26, b: 12 }, label: 'A grid of examples by channels with the normalization set highlighted' });
      var rows = 4, cols = 6, sel = [1, 2];
      var kind = ctx.select('Normalization', [['batch', 'batch'], ['layer', 'layer'], ['instance', 'instance'], ['group', 'group (groups of 2 channels)']], ctx.redraw);
      b.onDown = function (x, y) { var c = Math.floor(x), r = Math.floor(rows - y); if (c >= 0 && c < cols && r >= 0 && r < rows) { sel = [r, c]; ctx.redraw(); } };
      function same(r, c) { var k = kind.value; return k === 'batch' ? c === sel[1] : k === 'layer' ? r === sel[0] : k === 'instance' ? r === sel[0] && c === sel[1] : r === sel[0] && Math.floor(c / 2) === Math.floor(sel[1] / 2); }
      b.draw = function () {
        b.view(0, cols, 0, rows);
        var n = 0, r, c;
        for (r = 0; r < rows; r++) for (c = 0; c < cols; c++) { var on = same(r, c); if (on) n++; b.box(c + 0.06, rows - r - 0.94, c + 0.94, rows - r - 0.06, on ? b.c.c[0] : b.c.tray, on ? 0.85 : 1, b.c.rule); }
        b.g.strokeStyle = b.c.ink; b.g.lineWidth = 3; b.g.strokeRect(b.X(sel[1] + 0.06), b.Y(rows - sel[0] - 0.06), b.X(0.88) - b.X(0), b.Y(0) - b.Y(0.88));
        for (r = 0; r < rows; r++) b.text('example ' + (r + 1), 0, rows - r - 0.5, { align: 'right', dx: -8 });
        for (c = 0; c < cols; c++) b.text('ch ' + (c + 1), c + 0.5, rows, { align: 'center', dy: -12 });
        var why = { batch: 'one channel across the whole batch, so the statistics get noisy when the batch is small', layer: 'every channel of one example, so the batch size is irrelevant', instance: 'one channel of one example only', group: 'one group of channels within one example' }[kind.value];
        ctx.say('<b>' + n + '</b> of ' + rows * cols + ' cells share statistics: ' + why + '.');
      };
    },
  });

  Boards.add('rnngrad', {
    title: 'How far back does the gradient reach?', unit: 'rnn',
    missions: [
      { id: 'explode', text: "Push the per-step factor above 1", when: function (t, n) { return n[0] > 1; } },
      { id: 'gate', text: "Make the plain gradient fall below 1e-6 while the gated path keeps more than 10%", when: function (t) { var m = t.match(/steps back: ([\d.e+-]+) against ([\d.e+-]+)\./); return !!m && parseFloat(m[1]) < 1e-6 && parseFloat(m[2]) > 0.1; } }
    ],
    blurb: 'Size of the sensitivity of the state at step t to the state k steps earlier, on a logarithmic scale. Hover to read values.',
    tries: ['Set the largest singular value to 0.9: after 50 steps the simple network has forgotten almost everything.', 'Push it to 1.2 and the same product explodes. Now compare the gated path with the forget gate at 0.98.'],
    build: function (ctx) {
      var b = ctx.board({ ratio: 0.46, maxH: 340, label: 'Gradient size against distance in time for a simple recurrent network and a gated cell path' });
      var hov = null;
      var sv = ctx.slider('Largest singular value of W', { min: 0.5, max: 1.5, step: 0.01, value: 0.9 }, ctx.redraw);
      var slope = ctx.slider('Typical slope of tanh along the path', { min: 0.3, max: 1, step: 0.01, value: 0.9 }, ctx.redraw);
      var fg = ctx.slider('Forget gate of the gated cell', { min: 0.8, max: 1, step: 0.005, value: 0.98 }, ctx.redraw);
      b.onHover = function (x) { hov = x; b.redraw(); };
      b.draw = function () {
        var a = sv.value * slope.value, f = fg.value, L = function (base, k) { return Math.max(-12, Math.min(12, k * Math.log10(base))); };
        b.view(0, 60, -12, 12); b.axes({ x: 'steps back in time, t \u2212 k', y: 'size of \u2202h(t)/\u2202h(k)', yt: function (v) { return v === 0 ? '1' : '10^' + v; }, ny: 6 });
        var ks = M.range(0, 60, 61);
        b.line(ks.map(function (k) { return [k, L(a, k)]; }), b.c.c[0], { w: 2 });
        b.line(ks.map(function (k) { return [k, L(f, k)]; }), b.c.c[1], { w: 2 });
        b.text('simple recurrent network', 60, L(a, 60), { align: 'right', dy: a < 1 ? -10 : 12, dx: -4 }); b.text('gated cell path', 60, L(f, 60), { align: 'right', dy: -10, dx: -4 });
        var k = hov == null ? 50 : Math.max(0, Math.min(60, Math.round(hov)));
        b.seg(k, -12, k, 12, b.c.ink2, { w: 1, dash: [3, 3] }); b.dot(k, L(a, k), b.c.c[0], { r: 4 }); b.dot(k, L(f, k), b.c.c[1], { r: 4, shape: 's' });
        ctx.say('Per-step factor: <b>' + a.toFixed(3) + '</b> (singular value times slope) against <b>' + f.toFixed(3) + '</b> for the gated path. ' + k + ' steps back: ' + Math.pow(a, k).toExponential(1) + ' against ' + Math.pow(f, k).toExponential(1) + '.' + (a > 1 ? ' Above 1 the product can explode: this is what gradient clipping is for.' : ''));
      };
      ctx.legend([['simple recurrent network', 'var(--b1)'], ['gated cell path', 'var(--b2)']]);
    },
  });

  Boards.add('attention', {
    title: 'Attention as a soft lookup', unit: 'attention',
    missions: [
      { id: 'sharp', text: "Sharpen the scores until one word receives more than 90% of the weight", when: function (t) { return /\((0\.9\d|1\.00)\)/.test(t); } },
      { id: 'mask', text: "Switch on the causal mask and make the first word the query: it can only look at itself", when: function (t) { return /of a possible 0\.00/.test(t); } }
    ],
    blurb: 'Six words, each with a query and a key. The scores are invented for illustration. Click a word in the left column to make it the query.',
    tries: ['Raise the scale: the weights sharpen toward a hard lookup. Lower it: they flatten toward a plain average.', 'Turn on the causal mask and pick "bird". The words after it lose their weight and the rest still sum to one.'],
    build: function (ctx) {
      var b = ctx.board({ ratio: 0.5, maxH: 360, pad: { l: 78, r: 14, t: 34, b: 10 }, label: 'A six by six matrix of attention weights between the words of a sentence' });
      var words = ['the', 'early', 'bird', 'catches', 'the', 'worm'], q = 2;
      var S = [[1.2, 0.2, 1.0, 0.1, 0.3, 0.2], [0.2, 0.9, 2.0, 0.3, 0.1, 0.4], [0.4, 2.1, 1.0, 1.8, 0.2, 0.9], [0.1, 0.5, 2.0, 0.8, 0.3, 2.1], [0.3, 0.1, 0.2, 0.2, 1.1, 1.9], [0.2, 0.6, 1.0, 1.9, 0.5, 1.0]];
      var scale = ctx.slider('Scale applied to the scores', { min: 0.1, max: 4, step: 0.1, value: 1 }, ctx.redraw);
      var mask = ctx.toggle('Causal mask (no looking ahead)', false, ctx.redraw);
      b.onDown = function (x, y) { var r = Math.floor(6 - y); if (r >= 0 && r < 6) { q = r; ctx.redraw(); } };
      function row(i) { return M.softmax(S[i].map(function (s, j) { return mask.value && j > i ? -1e9 : s * scale.value; })); }
      b.draw = function () {
        b.view(0, 6, 0, 6);
        for (var i = 0; i < 6; i++) {
          var w = row(i);
          for (var j = 0; j < 6; j++) { b.box(j + 0.04, 5 - i + 0.04, j + 0.96, 6 - i - 0.04, b.c.c[0], w[j] * 0.95, b.c.rule); if (w[j] >= 0.005) b.text(w[j].toFixed(2), j + 0.5, 5.5 - i, { align: 'center', size: 12, color: w[j] > 0.55 ? b.c.board : b.c.ink }); }
          b.text(words[i], 0, 5.5 - i, { align: 'right', dx: -8, bold: i === q });
          b.text(words[i], i + 0.5, 6, { align: 'center', dy: -12 });
        }
        b.text('keys \u2192', 0, 6, { align: 'right', dx: -8, dy: -12, color: b.c.ink2 });
        b.g.strokeStyle = b.c.c[1]; b.g.lineWidth = 3; b.g.strokeRect(b.X(0) + 1, b.Y(6 - q) + 1, b.X(6) - b.X(0) - 2, b.Y(0) - b.Y(1) - 2);
        var wq = row(q), top = wq.indexOf(Math.max.apply(null, wq)), H = -wq.reduce(function (s, p) { return s + (p > 0 ? p * Math.log2(p) : 0); }, 0);
        ctx.say('Query <b>' + words[q] + '</b> puts most weight on <b>' + words[top] + '</b> (' + wq[top].toFixed(2) + '). Its new vector is that weighted average of the six values. Spread of the weights: ' + H.toFixed(2) + ' bits of a possible ' + Math.log2(mask.value ? q + 1 : 6).toFixed(2) + '.');
      };
    },
  });

  Boards.add('posenc', {
    title: 'Sinusoidal positional encoding', unit: 'transformer',
    missions: [
      { id: 'far', text: "Select a position beyond 20 and watch the similarity curve shift without changing shape", when: function (t) { var m = t.match(/from position (\d+) only/); return !!m && +m[1] > 20; } }
    ],
    blurb: 'Top: one row per position, one column per coordinate (blue positive, orange negative). Bottom: how similar each position\u2019s encoding is to the selected one. Click a row to select it.',
    tries: ['Read the columns left to right: fast oscillation first, slow last, like the bits of a binary counter.', 'The similarity depends only on the distance between positions, not on where you start. Click a few rows to check.'],
    build: function (ctx) {
      var b = ctx.board({ ratio: 0.36, maxH: 280, pad: { l: 44, r: 10, t: 8, b: 30 }, label: 'Heat map of positional encodings by position and coordinate' });
      var b2 = ctx.board({ ratio: 0.26, maxH: 200, label: 'Dot product between the selected position and every other position' });
      var P = 50, sel = 20;
      var dim = ctx.slider('Model dimension d', { min: 8, max: 64, step: 8, value: 32 }, ctx.redraw);
      var base = ctx.slider('Base (10000 in the paper), log scale', { min: 1, max: 4, step: 0.25, value: 4, fmt: function (v) { return '10^' + v; } }, ctx.redraw);
      function pe(p, k) { var i = Math.floor(k / 2), a = p / Math.pow(Math.pow(10, base.value), 2 * i / dim.value); return k % 2 ? Math.cos(a) : Math.sin(a); }
      b.onDown = function (x, y) { var p = Math.floor(P - y); if (p >= 0 && p < P) { sel = p; ctx.redraw(); } };
      b.draw = function () {
        var d = dim.value;
        b.view(0, d, 0, P);
        for (var p = 0; p < P; p++) for (var k = 0; k < d; k++) { var v = pe(p, k); b.box(k, P - p - 1, k + 1, P - p, v >= 0 ? b.c.c[0] : b.c.c[1], Math.abs(v) * 0.9); }
        b.g.strokeStyle = b.c.ink; b.g.lineWidth = 2; b.g.strokeRect(b.X(0), b.Y(P - sel), b.X(d) - b.X(0), b.Y(0) - b.Y(1));
        b.text('position ' + sel, 0, P - sel - 0.5, { align: 'right', dx: -4, size: 11 }); b.text('0', 0, P - 0.5, { align: 'right', dx: -4, size: 11 }); b.text('coordinate 0 \u2026 ' + (d - 1), 0, 0, { dy: 14, size: 12 });
      };
      b2.draw = function () {
        var d = dim.value, sim = [];
        for (var p = 0; p < P; p++) { var s = 0; for (var k = 0; k < d; k++) s += pe(p, k) * pe(sel, k); sim.push([p, s / (d / 2)]); }
        b2.view(0, P - 1, -0.6, 1.05); b2.axes({ x: 'position', y: 'similarity to position ' + sel, ny: 4 });
        b2.line(sim, b2.c.c[0], { w: 2 }); b2.dot(sel, 1, b2.c.c[1], { r: 5 });
        ctx.say('Each pair of coordinates is a point on a circle; pair i turns once every 2\u03c0\u00b7base^(2i/d) positions. The similarity curve is a function of the offset from position ' + sel + ' only.');
      };
    },
  });

  Boards.add('pretrain', {
    title: 'Three pretraining objectives on one sentence', unit: 'pretrain',
    missions: [
      { id: 'three', text: "Look at all three objectives on the same sentence", when: function (t, n, memo) { memo[/^Selected/.test(t) ? 'b' : /^Position/.test(t) ? 'g' : 's'] = 1; return !!(memo.b && memo.g && memo.s); } },
      { id: 'random', text: "Resample the masked objective until a token is swapped for a random word", when: function (t) { var m = t.match(/(\d+) replaced by a random word/); return !!m && +m[1] >= 1; } }
    ],
    blurb: 'What the model is given and what it must produce, for a masked model, a left-to-right model and a span-corruption model.',
    tries: ['Resample the masked model a few times: about 15% of tokens are chosen, and not all of them become the mask token.', 'In the left-to-right model every position is a training example. That is why it uses data so efficiently.'],
    build: function (ctx) {
      var words = 'the perceptron learns a line that separates the two classes of points'.split(' '), junk = ['graph', 'noise', 'seven', 'kernel'], seed = 1;
      var box = h('div', { style: 'padding:6px 8px 10px;display:grid;gap:10px' });
      ctx.stage.appendChild(box);
      var mode = ctx.select('Objective', [['bert', 'masked (BERT)'], ['gpt', 'next token (GPT)'], ['t5', 'span corruption (T5)']], paint);
      ctx.button('Resample', function () { seed++; paint(); });
      function chip(t, kind) { var st = { mask: 'background:var(--hi-soft);border-color:var(--b2);font-weight:700', tgt: 'border-color:var(--b1);box-shadow:inset 0 -3px 0 var(--b1)', dim: 'opacity:.35', rand: 'border-color:var(--b3);font-style:italic' }[kind] || ''; return h('span', { class: 'chip', style: st }, t); }
      function line(label, chips) { return h('div', {}, h('div', { class: 'small muted' }, label), h('div', { class: 'chips' }, chips)); }
      function paint() {
        var r = M.rng(seed * 97), inp = [], tgt = [], note = '', i;
        if (mode.value === 'bert') {
          var pick = words.map(function () { return r() < 0.15; }); if (pick.filter(Boolean).length < 2) { pick[Math.floor(r() * 12)] = true; pick[Math.floor(r() * 12)] = true; }
          var counts = [0, 0, 0];
          words.forEach(function (w, k) { if (!pick[k]) { inp.push(chip(w)); tgt.push(chip('\u00b7', 'dim')); return; } var u = r(); if (u < 0.8) { inp.push(chip('[MASK]', 'mask')); counts[0]++; } else if (u < 0.9) { inp.push(chip(junk[Math.floor(r() * 4)], 'rand')); counts[1]++; } else { inp.push(chip(w, 'tgt')); counts[2]++; } tgt.push(chip(w, 'tgt')); });
          note = 'Selected ' + (counts[0] + counts[1] + counts[2]) + ' of 12 tokens: ' + counts[0] + ' masked, ' + counts[1] + ' replaced by a random word, ' + counts[2] + ' left unchanged. The loss is computed at those positions only, and each prediction may use words on both sides.';
        } else if (mode.value === 'gpt') {
          for (i = 0; i < 11; i++) { inp.push(chip(words[i])); tgt.push(chip(words[i + 1], 'tgt')); }
          note = 'Position t must predict token t + 1 from tokens 1 to t. The causal mask hides everything to its right, so one pass gives 11 training signals.';
        } else {
          var start = 1 + Math.floor(r() * 3), len = 1 + Math.floor(r() * 2), start2 = start + len + 2 + Math.floor(r() * 3), len2 = 1 + Math.floor(r() * 2), names = ['<X>', '<Y>', '<Z>'];
          for (i = 0; i < 12; i++) { if (i === start) inp.push(chip(names[0], 'mask')); else if (i === start2) inp.push(chip(names[1], 'mask')); else if ((i > start && i < start + len) || (i > start2 && i < start2 + len2)) continue; else inp.push(chip(words[i])); }
          tgt.push(chip(names[0], 'mask')); words.slice(start, start + len).forEach(function (w) { tgt.push(chip(w, 'tgt')); });
          tgt.push(chip(names[1], 'mask')); words.slice(start2, start2 + len2).forEach(function (w) { tgt.push(chip(w, 'tgt')); }); tgt.push(chip(names[2], 'mask'));
          note = 'Each dropped span becomes one sentinel token in the input. The decoder writes only the missing spans, each introduced by its sentinel.';
        }
        box.textContent = '';
        box.appendChild(line('What the model is given', inp)); box.appendChild(line('What it must produce', tgt));
        ctx.say(note);
      }
      paint();
    },
  });
})();
