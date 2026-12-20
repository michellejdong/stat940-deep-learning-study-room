/* Boards for units 12 to 16: gridworld values, preference losses, the evidence lower bound, the optimal discriminator. */
(function () {
  'use strict';
  var M = window.Mth;

  Boards.add('gridworld', {
    title: 'Values and greedy actions in a small world', unit: 'rl',
    missions: [
      { id: 'settle', text: "Run value iteration until the largest change in a sweep is below 0.001", when: function (t, n) { return /sweeps/.test(t) && n[1] < 1e-3; } },
      { id: 'learn', text: "Switch to Q-learning and collect 200 episodes of experience", when: function (t, n) { return /episodes of/.test(t) && n[0] >= 200; } }
    ],
    blurb: 'The green cell pays +1 and ends the episode, the red cell pays \u22121. Numbers are state values, arrows the greedy action.',
    tries: ['Press "One sweep" repeatedly: values spread outward from the goal, and the largest change shrinks by at least the discount factor each time.', 'Add slipping. The safe route away from the red cell becomes worth more than the short one.', 'Switch to Q-learning: the same values appear from experience alone, more slowly and only where the agent has been.'],
    build: function (ctx) {
      var b = ctx.board({ ratio: 0.5, maxH: 360, pad: { l: 8, r: 8, t: 8, b: 8 }, label: 'A five by four grid of states with their values and best actions' });
      var W = 5, H = 4, goal = [4, 3], pit = [4, 2], wall = [1, 2], A = [[0, 1], [1, 0], [0, -1], [-1, 0]], V, Q, sweeps, lastDelta, episodes, rand = M.rng(9);
      var mode = ctx.select('Method', [['vi', 'value iteration (model known)'], ['ql', 'Q-learning (model unknown)']], function () { reset(); ctx.redraw(); });
      var gamma = ctx.slider('Discount factor \u03b3', { min: 0.5, max: 0.99, step: 0.01, value: 0.9 }, function () { reset(); ctx.redraw(); });
      var slip = ctx.slider('Chance of slipping sideways', { min: 0, max: 0.4, step: 0.05, value: 0.1 }, function () { reset(); ctx.redraw(); });
      var cost = ctx.slider('Reward per step', { min: -0.2, max: 0, step: 0.01, value: -0.04 }, function () { reset(); ctx.redraw(); });
      function is(p, q) { return p[0] === q[0] && p[1] === q[1]; }
      function term(s) { return is(s, goal) || is(s, pit); }
      function move(s, a) { var n = [s[0] + A[a][0], s[1] + A[a][1]]; return n[0] < 0 || n[1] < 0 || n[0] >= W || n[1] >= H || is(n, wall) ? s : n; }
      function rew(n) { return is(n, goal) ? 1 : is(n, pit) ? -1 : cost.value; }
      function outcomes(s, a) { var p = slip.value; return [[1 - p, move(s, a)], [p / 2, move(s, (a + 1) % 4)], [p / 2, move(s, (a + 3) % 4)]]; }
      function qval(s, a) { return outcomes(s, a).reduce(function (t, o) { return t + o[0] * (rew(o[1]) + (term(o[1]) ? 0 : gamma.value * V[o[1][0]][o[1][1]])); }, 0); }
      function reset() { V = []; Q = []; for (var x = 0; x < W; x++) { V.push([]); Q.push([]); for (var y = 0; y < H; y++) { V[x].push(0); Q[x].push([0, 0, 0, 0]); } } sweeps = 0; lastDelta = null; episodes = 0; }
      function sweep() { var nv = V.map(function (c) { return c.slice(); }), d = 0; for (var x = 0; x < W; x++) for (var y = 0; y < H; y++) { var s = [x, y]; if (term(s) || is(s, wall)) continue; var best = Math.max.apply(null, [0, 1, 2, 3].map(function (a) { return qval(s, a); })); d = Math.max(d, Math.abs(best - V[x][y])); nv[x][y] = best; } V = nv; sweeps++; lastDelta = d; return d; }
      function episode() {
        var s = [0, 0], steps = 0;
        while (!term(s) && steps++ < 200) {
          var q = Q[s[0]][s[1]], a = rand() < 0.2 ? Math.floor(rand() * 4) : q.indexOf(Math.max.apply(null, q)), u = rand(), o = outcomes(s, a), n = u < o[0][0] ? o[0][1] : u < o[0][0] + o[1][0] ? o[1][1] : o[2][1];
          var target = rew(n) + (term(n) ? 0 : gamma.value * Math.max.apply(null, Q[n[0]][n[1]]));
          q[a] += 0.5 * (target - q[a]); s = n;
        }
        episodes++;
      }
      ctx.button('One sweep / 20 episodes', function () { if (mode.value === 'vi') sweep(); else for (var i = 0; i < 20; i++) episode(); ctx.redraw(); }, 'primary');
      ctx.button('Run to the end', function () { if (mode.value === 'vi') { var k = 0; while (sweep() > 1e-6 && k++ < 500); } else for (var i = 0; i < 2000; i++) episode(); ctx.redraw(); });
      ctx.button('Start over', function () { reset(); ctx.redraw(); });
      b.draw = function () {
        b.view(0, W, 0, H);
        var c = b.c, ql = mode.value === 'ql';
        for (var x = 0; x < W; x++) for (var y = 0; y < H; y++) {
          var s = [x, y];
          if (is(s, wall)) { b.box(x, y, x + 1, y + 1, c.ink2, 0.5, c.rule); continue; }
          if (term(s)) { b.box(x, y, x + 1, y + 1, is(s, goal) ? c.good : c.bad, 0.55, c.rule); b.text(is(s, goal) ? '+1' : '\u22121', x + 0.5, y + 0.5, { align: 'center', bold: true, size: 15 }); continue; }
          var qs = ql ? Q[x][y] : [0, 1, 2, 3].map(function (a) { return qval(s, a); }), v = ql ? Math.max.apply(null, qs) : V[x][y], a = qs.indexOf(Math.max.apply(null, qs));
          b.box(x, y, x + 1, y + 1, v >= 0 ? c.c[0] : c.c[1], Math.min(0.75, Math.abs(v) * 0.75), c.rule);
          b.text(v.toFixed(2), x + 0.5, y + 0.22, { align: 'center', size: 12 });
          if (Math.max.apply(null, qs) !== Math.min.apply(null, qs)) b.seg(x + 0.5 - 0.2 * A[a][0], y + 0.62 - 0.2 * A[a][1], x + 0.5 + 0.2 * A[a][0], y + 0.62 + 0.2 * A[a][1], c.ink, { w: 2, arrow: true });
          if (x === 0 && y === 0) b.text('start', 0.06, 0.9, { size: 11, color: c.ink2 });
        }
        ctx.say(ql ? '<b>' + episodes + '</b> episodes of \u03b5-greedy experience (\u03b5 = 0.2, step size 0.5). Cells the agent rarely visits keep rough values.'
          : '<b>' + sweeps + '</b> sweeps. Largest change in the last sweep: <b>' + (lastDelta == null ? 'none yet' : lastDelta.toExponential(1)) + '</b>. The Bellman operator is a contraction, so this shrinks by at least \u03b3 = ' + gamma.value + ' per sweep.');
      };
      reset();
    },
  });

  Boards.add('preference', {
    title: 'One comparison, one loss', unit: 'rlhf',
    missions: [
      { id: 'sure', text: "Find gains for which the preferred answer wins with probability above 0.95", when: function (t, n) { return n[1] > 0.95; } },
      { id: 'wrong', text: "Make the model prefer the rejected answer until the loss exceeds 2", when: function (t, n) { return n[2] > 2; } }
    ],
    blurb: 'The Bradley\u2013Terry loss for a single pair of answers. The sliders say how much training has raised the log-probability of each answer relative to the reference model.',
    tries: ['Start with both sliders at zero: the model has no preference, the loss is log 2.', 'Raise the rejected answer instead of the preferred one. The loss grows roughly linearly and the gradient weight goes to one.', 'A larger \u03b2 means the same change in log-probabilities counts as a larger reward difference.'],
    build: function (ctx) {
      var b = ctx.board({ ratio: 0.44, maxH: 320, label: 'Preference loss as a function of the reward margin' });
      var gw = ctx.slider('Gain for the preferred answer: log \u03c0(y_w)/\u03c0_ref(y_w)', { min: -3, max: 3, step: 0.1, value: 0.5 }, ctx.redraw);
      var gl = ctx.slider('Gain for the rejected answer: log \u03c0(y_l)/\u03c0_ref(y_l)', { min: -3, max: 3, step: 0.1, value: 0 }, ctx.redraw);
      var beta = ctx.slider('\u03b2', { min: 0.1, max: 2, step: 0.1, value: 1 }, ctx.redraw);
      b.draw = function () {
        var u = beta.value * (gw.value - gl.value), loss = function (x) { return Math.log(1 + Math.exp(-x)); };
        b.view(-7, 7, 0, 7); b.axes({ x: 'margin u = \u03b2 \u00b7 (gain of preferred \u2212 gain of rejected)', y: 'loss \u2212log \u03c3(u)' });
        b.line(M.range(-7, 7, 141).map(function (x) { return [x, loss(x)]; }), b.c.c[0], { w: 2.5 });
        b.seg(0, 0, 0, 7, b.c.ink2, { w: 1, dash: [3, 3] });
        var uu = Math.max(-7, Math.min(7, u));
        b.dot(uu, loss(uu), b.c.c[1], { r: 7 });
        b.text('model agrees with the labeler \u2192', 0.3, 6.5, { size: 12, color: b.c.ink2 }); b.text('\u2190 model disagrees', -0.3, 6.5, { size: 12, color: b.c.ink2, align: 'right' });
        ctx.say('Margin <b>' + u.toFixed(2) + '</b>. Modeled probability that the preferred answer wins: <b>' + M.sigmoid(u).toFixed(3) + '</b>. Loss <b>' + loss(u).toFixed(3) + '</b>. Gradient weight \u03c3(\u2212u) = <b>' + M.sigmoid(-u).toFixed(3) + '</b>: pairs already ordered correctly barely move the model.');
      };
    },
  });

  Boards.add('elbo', {
    title: 'The evidence lower bound and its gap', unit: 'vae',
    missions: [
      { id: 'tight', text: "Close the gap between the bound and log p(x) to below 0.01", when: function (t, n) { return n[4] < 0.01; } },
      { id: 'loose', text: "Choose a q so poor that the bound sits more than 2 below log p(x)", when: function (t, n) { return n[4] > 2; } }
    ],
    blurb: 'A one-dimensional model: z has a standard normal prior and x is z plus noise of variance 0.5. Move the approximate posterior q and watch the bound.',
    tries: ['Slide q until it lies on the true posterior. The gap closes and the bound equals log p(x).', 'Make q very narrow. Reconstruction improves slightly, and the Kullback\u2013Leibler term punishes it.'],
    build: function (ctx) {
      var b = ctx.board({ ratio: 0.44, maxH: 320, label: 'Prior, true posterior and approximate posterior densities over the latent variable' });
      var s2 = 0.5;
      var x = ctx.slider('Observed x', { min: -3, max: 3, step: 0.1, value: 1.5 }, ctx.redraw);
      var m = ctx.slider('Mean of q', { min: -3, max: 3, step: 0.05, value: 0 }, ctx.redraw);
      var v = ctx.slider('Standard deviation of q', { min: 0.1, max: 2, step: 0.05, value: 1 }, ctx.redraw);
      ctx.button('Put q on the true posterior', function () { m.set(Math.round(x.value / (1 + s2) * 20) / 20); v.set(Math.round(Math.sqrt(s2 / (1 + s2)) * 20) / 20); ctx.redraw(); });
      b.draw = function () {
        var pm = x.value / (1 + s2), psd = Math.sqrt(s2 / (1 + s2)), zs = M.range(-4, 4, 201);
        b.view(-4, 4, 0, 1.6); b.axes({ x: 'latent z', y: 'density' });
        b.line(zs.map(function (z) { return [z, M.normal(z, 0, 1)]; }), b.c.ink2, { w: 1.5, dash: [5, 4] });
        b.line(zs.map(function (z) { return [z, M.normal(z, pm, psd)]; }), b.c.c[1], { w: 2 });
        b.line(zs.map(function (z) { return [z, Math.min(1.6, M.normal(z, m.value, v.value))]; }), b.c.c[0], { w: 2.5 });
        b.text('prior', -2.2, M.normal(-2.2, 0, 1), { dy: -10, color: b.c.ink2 });
        b.text('true posterior', pm, Math.min(1.5, M.normal(pm, pm, psd)), { dy: -10, align: 'center' });
        b.text('q', m.value, Math.min(1.5, M.normal(m.value, m.value, v.value)), { dy: 12, align: 'center', bold: true });
        var rec = -0.5 * Math.log(2 * Math.PI * s2) - (Math.pow(x.value - m.value, 2) + v.value * v.value) / (2 * s2);
        var kl = 0.5 * (m.value * m.value + v.value * v.value - Math.log(v.value * v.value) - 1), elbo = rec - kl, logp = -0.5 * Math.log(2 * Math.PI * (1 + s2)) - x.value * x.value / (2 * (1 + s2));
        ctx.say('Reconstruction <b>' + rec.toFixed(3) + '</b> minus divergence from the prior <b>' + kl.toFixed(3) + '</b> gives the bound <b>' + elbo.toFixed(3) + '</b>. log p(x) = <b>' + logp.toFixed(3) + '</b>, so the gap, the divergence from q to the true posterior, is <b>' + Math.max(0, logp - elbo).toFixed(3) + '</b>.');
      };
      ctx.legend([['approximate posterior q', 'var(--b1)'], ['true posterior', 'var(--b2)'], ['prior', 'var(--ink2)']]);
    },
  });

  Boards.add('gan', {
    title: 'The discriminator\u2019s best answer', unit: 'gan',
    missions: [
      { id: 'match', text: "Move the generator onto the data until the divergence falls below 0.01", when: function (t, n) { return n[0] < 0.01; } },
      { id: 'far', text: "Move the generator away until the divergence passes 0.68, and read the slope it would learn from", when: function (t, n) { return n[0] > 0.68; } }
    ],
    blurb: 'Data are standard normal. Move the generator\u2019s distribution; the lower panel shows the optimal discriminator for it.',
    tries: ['Where the two densities cross, the optimal discriminator says exactly one half.', 'Match the generator to the data: the discriminator is one half everywhere and the divergence is zero.', 'Move the generator far away. The discriminator saturates at 0 and 1, and is flat exactly where the generated samples are.'],
    build: function (ctx) {
      var b = ctx.board({ ratio: 0.3, maxH: 230, label: 'Density of the data and of the generator' });
      var b2 = ctx.board({ ratio: 0.24, maxH: 190, label: 'Optimal discriminator output as a function of x' });
      var mu = ctx.slider('Generator mean', { min: -4, max: 4, step: 0.1, value: 2 }, ctx.redraw);
      var sd = ctx.slider('Generator standard deviation', { min: 0.3, max: 3, step: 0.05, value: 0.7 }, ctx.redraw);
      var xs = M.range(-7, 7, 281);
      function D(x) { var a = M.normal(x, 0, 1), g = M.normal(x, mu.value, sd.value); return a + g < 1e-300 ? 0.5 : a / (a + g); }
      b.draw = function () {
        b.view(-7, 7, 0, 1.4); b.axes({ x: 'x', y: 'density', ny: 4 });
        b.line(xs.map(function (x) { return [x, M.normal(x, 0, 1)]; }), b.c.ink, { w: 2 });
        b.line(xs.map(function (x) { return [x, Math.min(1.4, M.normal(x, mu.value, sd.value))]; }), b.c.c[0], { w: 2.5 });
        b.text('data', 0, 0.4, { dy: -10, align: 'center' }); b.text('generator', mu.value, Math.min(1.3, M.normal(mu.value, mu.value, sd.value)), { dy: -10, align: 'center' });
      };
      b2.draw = function () {
        b2.view(-7, 7, 0, 1); b2.axes({ x: 'x', y: 'optimal discriminator D*(x)', ny: 4 });
        b2.seg(-7, 0.5, 7, 0.5, b2.c.ink2, { w: 1, dash: [3, 3] });
        b2.line(xs.map(function (x) { return [x, D(x)]; }), b2.c.c[1], { w: 2.5 });
        var js = 0, dx = xs[1] - xs[0], slope = (D(mu.value + 0.01) - D(mu.value - 0.01)) / 0.02;
        xs.forEach(function (x) { var a = M.normal(x, 0, 1), g = M.normal(x, mu.value, sd.value), mm = (a + g) / 2; if (a > 1e-300) js += 0.5 * a * Math.log(a / mm) * dx; if (g > 1e-300) js += 0.5 * g * Math.log(g / mm) * dx; });
        ctx.say('Jensen\u2013Shannon divergence <b>' + js.toFixed(3) + '</b> of at most ' + Math.log(2).toFixed(3) + ', so the game\u2019s value is \u2212log 4 + 2\u00b7' + js.toFixed(3) + ' = <b>' + (-Math.log(4) + 2 * js).toFixed(3) + '</b>. Slope of D* at the generator\u2019s mean: <b>' + slope.toFixed(3) + '</b>, the signal the generator learns from.');
      };
    },
  });
})();
