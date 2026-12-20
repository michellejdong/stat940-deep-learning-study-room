/* Gradient golf: nine loss surfaces, an optimizer for a club, and the number of steps for a score. */
(() => {
  'use strict';
  const A = window.App, h = A.h, D = window.Demos, P = window.Plot, V = A.views, S = A.S, K = D.descentKit;
  const SURF = Object.assign({}, D.surfaces, {
    canyon: { name: 'Canyon', f: (x, y) => 0.5 * (0.2 * x * x + 30 * y * y), x: [-3, 3], y: [-1.2, 1.2], mins: [[0, 0]] },
    rosen: { name: 'Rosenbrock valley', f: (x, y) => 0.25 * (1 - x) ** 2 + 5 * (y - x * x) ** 2, x: [-2, 2], y: [-1, 3], mins: [[1, 1]] }
  });
  const CLUB = { gd: 'Gradient descent', mom: 'Momentum', adam: 'Adam' }, MAX = 300, HOLE_R = 0.06;
  // Pars were set from a search over every slider setting (test/calib_golf*.mjs): the best possible score is well under par on each hole.
  const HOLES = [
    { key: 'bowl', name: 'First tee', tee: [-2.4, 1.8], target: 0, clubs: ['gd'], par: 6,
      brief: 'A round bowl and one club: plain gradient descent. Find the learning rate that needs the fewest steps.',
      tip: 'The bowl is $\\tfrac12(x^2 + y^2)$, so the gradient at a point is the point itself. A step with learning rate $\\eta$ multiplies the distance to the hole by $1 - \\eta$. One value of $\\eta$ makes that factor zero.' },
    { key: 'ravine', name: 'The ravine', tee: [-2.6, 1.2], target: 0, clubs: ['gd'], par: 60,
      brief: 'The curvature is 12 across the valley and 0.5 along it. Still gradient descent only.',
      tip: 'Each direction shrinks by $\\lvert 1 - \\eta\\lambda \\rvert$ per step, with $\\lambda = 12$ across and $0.5$ along. Above $\\eta = 2/12$ the ball flies out. The fastest plain descent uses $\\eta = 2/(\\lambda_{\\max} + \\lambda_{\\min}) = 0.16$ and still needs dozens of steps. That is the price of a condition number of 24.' },
    { key: 'ravine', name: 'Momentum', tee: [-2.6, 1.2], target: 0, clubs: ['mom'], par: 18,
      brief: 'The same ravine with a better club. Momentum averages out the zigzag across the valley and keeps the speed along it.',
      tip: 'For a quadratic valley the best settings are known: $\\beta = \\big(\\tfrac{\\sqrt\\kappa - 1}{\\sqrt\\kappa + 1}\\big)^2$ and $\\eta = 4 / \\big(\\sqrt{\\lambda_{\\max}} + \\sqrt{\\lambda_{\\min}}\\big)^2$. With $\\kappa = 24$ that gives $\\beta \\approx 0.44$ and $\\eta \\approx 0.23$.' },
    { key: 'banana', name: 'Dogleg', tee: [-1.5, 2], target: 0, clubs: ['gd', 'mom'], par: 40,
      brief: 'The valley bends. The ball has to drop into it and then follow the curve to the flag.',
      tip: 'The walls are steep, so the learning rate has to stay near 0.04. On the valley floor the slope is small, and that is where momentum earns its keep: try values around 0.8. A little momentum can be worse than none here.' },
    { key: 'wells', name: 'Over the ridge', tee: [1.6, 1.2], target: 0, clubs: ['gd', 'mom'], par: 10,
      brief: 'Two wells. The flag is in the deeper one on the left and the tee is on the right.',
      tip: 'With a small step the ball settles in the near well and stays there. It needs enough speed to cross the ridge at $x = 0$ and enough friction to stay on the far side: a learning rate near 0.2 with moderate momentum.' },
    { key: 'ripples', name: 'Washboard', tee: [-2.6, 1.2], target: 0, clubs: ['gd', 'mom'], par: 12,
      brief: 'Every dip is a local minimum. The flag is in the lowest one, at the center.',
      tip: 'With small steps any optimizer stops in the first dip. A step longer than a ripple does not see the ripple: a learning rate above 0.5 with moderate momentum skims over the washboard and follows the broad bowl underneath.' },
    { key: 'banana', name: 'Adam only', tee: [-1.2, -0.6], target: 0, clubs: ['adam'], par: 60,
      brief: 'Only Adam is in the bag. Its steps have nearly the same length whatever the slope.',
      tip: 'Adam moves about one learning rate per step in each coordinate. The flag is some 2 units away, so the trip takes about $2/\\eta$ steps, and the ball cannot settle much closer than $\\eta$ to the hole. Values near 0.3 balance speed against the final wobble.' },
    { key: 'canyon', name: 'The canyon', tee: [-2.6, 1], target: 0, clubs: ['mom', 'adam'], par: 45,
      brief: 'Walls 150 times steeper than the floor: a condition number of 150.',
      tip: 'The formulas of hole 3 with $\\lambda_{\\max} = 30$ and $\\lambda_{\\min} = 0.2$ give $\\beta \\approx 0.72$ and $\\eta \\approx 0.11$. Plain descent would need hundreds of steps. With momentum the count grows like $\\sqrt\\kappa$ instead of $\\kappa$.' },
    { key: 'rosen', name: 'Rosenbrock valley', tee: [-1.5, 2], target: 0, clubs: ['gd', 'mom', 'adam'], par: 90,
      brief: 'The classic test course: a long, curved, nearly flat valley floor. Any club.',
      tip: 'Getting into the valley is quick. The hole is won on the valley floor, where the slope is tiny. Momentum above 0.9 with a small learning rate builds speed there, and Adam does not care how small the slope is. There is also a bold line with plain descent.' }
  ];
  const targetOf = (hole) => SURF[hole.key].mins[hole.target];
  // One shot: the whole path. The ball is in the hole when it is inside it and would still be there two steps later.
  function shot(hole, kind, eta, beta) {
    const surf = SURF[hole.key], T = targetOf(hole), st = K.fresh(hole.tee), path = [hole.tee.slice()], near = (p) => Math.hypot(p[0] - T[0], p[1] - T[1]) < HOLE_R;
    for (let i = 0; i < MAX; i++) {
      D.stepOpt(surf, st, kind, eta, beta);
      if (!(Math.abs(st.p[0]) < 30 && Math.abs(st.p[1]) < 30)) { path.push([A.clamp(st.p[0] || 0, -40, 40), A.clamp(st.p[1] || 0, -40, 40)]); return { path, result: 'lost', strokes: st.t }; }
      path.push(st.p.slice());
      if (near(st.p)) { const c = { p: st.p.slice(), v: st.v.slice(), m: st.m.slice(), s: st.s.slice(), t: st.t }; D.stepOpt(surf, c, kind, eta, beta); D.stepOpt(surf, c, kind, eta, beta); if (near(c.p)) return { path, result: 'in', strokes: st.t }; }
    }
    return { path, result: 'out', strokes: MAX };
  }
  A.golf = { HOLES, shot, played: () => HOLES.filter((_, i) => S().golf['h' + (i + 1)]).length };

  V.golf = () => {
    let cur = HOLES.findIndex((_, i) => !S().golf['h' + (i + 1)]); if (cur < 0) cur = 0;
    let raf = 0; const memo = {}, card = h('div', { class: 'golfcard', role: 'group', 'aria-label': 'Scorecard' }), stage = h('div');
    A.onLeave(() => cancelAnimationFrame(raf));
    const best = (i) => S().golf['h' + (i + 1)];
    function paintCard() {
      const done = HOLES.map((_, i) => best(i)), all = done.every(Boolean), sum = done.reduce((t, v) => t + (v || 0), 0), par = HOLES.reduce((t, q) => t + q.par, 0);
      card.replaceChildren(...HOLES.map((q, i) => h('button', { type: 'button', class: 'gh' + (i === cur ? ' cur' : '') + (done[i] ? (done[i] < q.par ? ' under' : ' played') : ''), 'aria-pressed': i === cur ? 'true' : 'false', 'aria-label': 'Hole ' + (i + 1) + ', ' + q.name + ', par ' + q.par + (done[i] ? ', best ' + done[i] : ', not played'), onclick: () => { cancelAnimationFrame(raf); cur = i; paintCard(); paintStage(); } },
        h('b', null, String(i + 1)), h('span', null, 'par ' + q.par), h('em', null, done[i] ? String(done[i]) : '–'))),
        h('div', { class: 'gh total' }, h('b', null, 'Total'), h('span', null, 'par ' + par), h('em', null, all ? String(sum) : A.golf.played() + ' of 9')));
    }
    function paintStage() {
      const hole = HOLES[cur], surf = SURF[hole.key], T = targetOf(hole), c = K.picture(surf, 540, 440), m = memo[cur] || (memo[cur] = { club: hole.clubs[hole.clubs.length > 1 ? 1 : 0], eta: -1.3, beta: 0.8, tries: 0 });
      // the flag and the tee
      const fx = c.X(T[0]), fy = c.Y(T[1]);
      c.g.append(P.el('line', { x1: fx, y1: fy, x2: fx, y2: fy - 30, style: 'stroke:var(--ink);stroke-width:2' }), P.el('path', { d: 'M' + fx + ' ' + (fy - 30) + 'l17 6l-17 6z', style: 'fill:var(--c7);stroke:var(--ink);stroke-width:1' }),
        P.el('circle', { cx: c.X(hole.tee[0]), cy: c.Y(hole.tee[1]), r: 7, style: 'fill:var(--surface);stroke:var(--ink);stroke-width:2' }), P.el('text', { x: c.X(hole.tee[0]) + 11, y: c.Y(hole.tee[1]) - 9, class: 'tk halo', style: 'font-weight:700' }, 'tee'));
      const f0 = surf.f(hole.tee[0], hole.tee[1]) - surf.f(T[0], T[1]), curveSlot = h('div'), msg = h('div', { class: 'golfmsg', 'aria-live': 'polite' }, h('p', { class: 'muted' }, 'Choose your settings and tee off. A step of the optimizer is a stroke.'));
      const club = D.select('Club', hole.clubs.map((k) => [k, CLUB[k]]), m.club, (v) => { m.club = v; mom.el.hidden = v !== 'mom'; });
      const eta = D.slider('Learning rate', -3, 0.3, 0.05, m.eta, (v) => Math.pow(10, v).toPrecision(2), (v) => { m.eta = v; }), mom = D.slider('Momentum', 0, 0.98, 0.02, m.beta, (v) => v.toFixed(2), (v) => { m.beta = v; });
      mom.el.hidden = m.club !== 'mom';
      const go = A.btn('Tee off', tee, 'pri big', 'golf'), bestEl = h('b', null, best(cur) ? String(best(cur)) : 'none yet');
      function curve(path) {
        const pts = path.map((p, k) => [k, Math.max(1e-7, surf.f(p[0], p[1]) - surf.f(T[0], T[1]))]).filter((p) => isFinite(p[1])), c2 = P.chart({ w: 540, h: 170, x: [0, Math.max(5, path.length - 1)], y: [1e-6, Math.max(10, f0 * 3)], logy: true, ml: 66, yf: (v) => (v >= 0.01 && v < 1000 ? String(+v.toPrecision(2)) : '1e' + Math.round(Math.log10(v))), xl: 'stroke', yl: 'height above the hole', label: 'Height of the ball above the hole after each stroke' });
        c2.line(pts.map((p) => [p[0], Math.min(p[1], Math.max(10, f0 * 3))]), 'C7', 2.2); curveSlot.replaceChildren(c2.svg);
      }
      function finish(res) {
        const n = res.strokes, was = best(cur), last = res.path[res.path.length - 1], d = Math.hypot(last[0] - T[0], last[1] - T[1]); let text, cls = '';
        if (res.result === 'in') {
          const diff = n - hole.par; cls = diff < 0 ? 'good' : '';
          text = (n === 1 ? 'A hole in one. ' : 'In the hole in ' + n + ' strokes. ') + (diff < 0 ? -diff + ' under par.' : diff === 0 ? 'Level par.' : diff + ' over par.');
          if (!was || n < was) { S().golf['h' + (cur + 1)] = n; A.save(); text += was ? ' A new best: it was ' + was + '.' : ''; }
          A.mark('g.h' + (cur + 1), 10, null, go);
          if (diff < 0) { if (A.mark('g.u' + (cur + 1), 10, null, go)) { A.toast('Under par on hole ' + (cur + 1), 'gold', 'golf'); A.cheer(); } A.flag('x.underpar'); }
        } else if (res.result === 'lost') { cls = 'bad'; text = 'Lost ball after ' + n + (n === 1 ? ' stroke' : ' strokes') + ': the optimizer diverged. The learning rate is too large for the steepest direction of this surface.'; }
        else {
          const prev = res.path[res.path.length - 2], speed = Math.hypot(last[0] - prev[0], last[1] - prev[1]);
          text = 'Not in the hole after ' + MAX + ' strokes. ' + (d < 0.4 && speed > 0.01 ? 'The ball keeps circling the flag: lower the learning rate or the momentum.' : speed < 1e-3 ? 'The ball came to rest ' + d.toFixed(2) + ' from the flag, in a place where the slope vanishes.' : 'The ball is still ' + d.toFixed(2) + ' from the flag: too slow, or bouncing between the walls.');
        }
        msg.replaceChildren(h('p', { class: 'golfres ' + cls }, text), res.result === 'in' && cur < 8 ? h('div', { class: 'ctl' }, A.btn('Next hole', () => { cur++; paintCard(); paintStage(); }, '', 'play')) : null);
        go.disabled = false; if (best(cur)) bestEl.textContent = String(best(cur)); paintCard();
      }
      function tee() {
        cancelAnimationFrame(raf); m.tries++;
        const res = shot(hole, club.get(), Math.pow(10, eta.get()), mom.get()), n = res.path.length - 1, dur = A.still() ? 0 : A.clamp(n * 70, 500, 3200), t0 = performance.now();
        go.disabled = true; msg.replaceChildren(h('p', { class: 'muted' }, 'The ball is rolling.'));
        const frame = (now) => { const k = dur ? Math.min(n, Math.ceil((now - t0) / dur * n)) : n; K.drawPath(c, res.path.slice(0, k + 1)); if (k < n) raf = requestAnimationFrame(frame); else { curve(res.path); finish(res); } };
        raf = requestAnimationFrame(frame);
      }
      K.drawPath(c, [hole.tee]); curve([hole.tee]);
      stage.replaceChildren(h('div', { class: 'golf' },
        h('div', null, c.svg, curveSlot),
        h('div', { class: 'golfside' }, h('h2', null, 'Hole ' + (cur + 1) + ': ' + hole.name), A.p(hole.brief),
          h('p', { class: 'golffacts' }, h('span', null, 'Par ', h('b', null, String(hole.par))), h('span', null, 'Your best ', bestEl), h('span', null, 'Surface ', h('b', null, surf.name))),
          D.row(club), D.row(eta), D.row(mom), h('div', { class: 'ctl' }, go), msg,
          h('details', { class: 'golftip' }, h('summary', null, 'Ask the caddie'), A.p(hole.tip)))));
    }
    paintCard(); paintStage();
    return h('div', { class: 'page' }, h('p', { class: 'crumbs' }, h('a', { href: '#play' }, 'Playground'), ' / Gradient golf'), h('h1', null, 'Gradient golf'),
      h('p', { class: 'lead' }, 'Nine loss surfaces. The flag marks the minimum, the optimizer is your club, and every step counts as a stroke. Lower is better, as in training a model.'), card, stage);
  };
})();
