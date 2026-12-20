/* Pages: progress, flashcards and the term match game. */
(() => {
  'use strict';
  const A = window.App, h = A.h, ic = A.ic, btn = A.btn, P = window.Plot, D = window.Demos, V = A.views, S = () => A.S();
  const pct = (v) => Math.round(v * 100) + '%';
  const lastDays = (n) => { const out = []; let k = A.dayKey(); for (let i = 0; i < n; i++) { out.unshift(k); k = A.addDays(k, -1); } return out; };

  // Points earned on each of the last n days.
  A.xpChart = (n, height) => {
    const days = lastDays(n), vals = days.map((d) => (S().days[d] || {}).xp || 0), goal = S().set.goal || 50, top = Math.max(goal * 1.2, ...vals) || 10;
    const every = Math.ceil(n / 7), xt = days.map((_, i) => i).filter((i) => (n - 1 - i) % every === 0);
    const c = P.chart({ w: 560, h: height || 220, x: [-0.6, n - 0.4], y: [0, top], xt, xtl: xt.map((i) => A.fmtDay(days[i])), yl: 'points', label: 'Points earned on each of the last ' + n + ' days' });
    c.bars(vals.map((v, i) => [i, v]), 0.72, 'accent', 1).hline(goal, 'mute', '5 4', 'daily goal ' + goal);
    return h('div', { class: 'plot-wrap' }, c.svg);
  };
  function accChart() {
    const days = lastDays(30), pts = []; days.forEach((d, i) => { const r = S().days[d]; if (r && (r.ok || 0) + (r.no || 0) >= 3) pts.push([i, 100 * r.ok / (r.ok + r.no)]); });
    if (pts.length < 2) return h('p', { class: 'muted' }, 'Answer at least three quiz questions on two different days to see your accuracy over time.');
    const xt = [0, 7, 14, 21, 29], c = P.chart({ w: 560, h: 220, x: [-0.6, 29.6], y: [0, 100], xt, xtl: xt.map((i) => A.fmtDay(days[i])), yl: 'percent right', label: 'Share of quiz answers that were right, by day' });
    c.line(pts, 'C2', 2).dots(pts, 'C2', 4).hline(80, 'mute', '5 4', 'pass mark');
    return h('div', { class: 'plot-wrap' }, c.svg);
  }
  function calendar() {
    const weeks = 14, end = new Date(), dow = end.getDay(), days = lastDays(weeks * 7 - (6 - dow)), goal = S().set.goal || 50;
    const grid = h('div', { class: 'cal', role: 'img', 'aria-label': 'Points per day for the last ' + weeks + ' weeks' });
    for (let i = 0; i < new Date(...days[0].split('-').map((v, k) => (k === 1 ? v - 1 : +v))).getDay(); i++) grid.append(h('i', { class: 'pad' }));
    days.forEach((d) => { const x = (S().days[d] || {}).xp || 0; grid.append(h('i', { style: x ? { background: A.viridis(0.12 + 0.88 * Math.min(1, x / (goal * 1.5))) } : null, title: A.fmtDay(d) + ': ' + x + ' points' })); });
    return h('div', { class: 'calwrap' }, grid, h('div', { class: 'rampkey' }, '0', h('i', null), goal * 1.5 + '+ points'));
  }
  V.progress = () => {
    const L = A.level(), st = A.streak(), mins = Object.values(S().days).reduce((s, d) => s + (d.min || 0), 0), totalTasks = A.taskTotal();
    const stat = (label, value, sub) => h('div', { class: 'stat' }, h('span', null, label), h('b', null, value), sub ? h('small', null, sub) : null);
    const frac = L.hi ? (L.xp - L.lo) / (L.hi - L.lo) : 1;
    return A.h('div', { class: 'page' },
      h('h1', null, 'Progress'), h('p', { class: 'lead' }, A.syncText()),
      h('div', { class: 'levelcard' }, h('span', { class: 'lvl-n big' }, String(L.n)), h('div', null, h('h2', null, 'Level ' + L.n + ': ' + L.name), h('div', { class: 'xpbar wide' }, h('i', { style: { width: pct(frac) } })), h('p', { class: 'muted' }, L.xp + ' points' + (L.hi ? '. ' + (L.hi - L.xp) + ' more to reach level ' + (L.n + 1) + ', ' + A.LEVELS[L.n][1] + '.' : '. This is the top level.')))),
      h('div', { class: 'stats' }, stat('Overall mastery', pct(A.overall())), stat('This week', A.week().filter(Boolean).length + ' of 7 days', st > 1 ? st + ' days in a row' : null), stat('Coding tasks solved', A.countDone('t.') + ' / ' + totalTasks), stat('Missions done', String(A.countDone('m.'))), stat('Sections read', String(A.countDone('r.'))), stat('Wiki exercises solved', A.exSolved() + ' / ' + A.course.wikiSets.reduce((n, x) => n + x.ex.length, 0)), stat('Study time', A.fmtMin(mins), 'from the focus timer')),
      h('div', { class: 'grid2' }, h('section', { class: 'panel' }, h('h2', null, 'Points by day'), A.xpChart(30)), h('section', { class: 'panel' }, h('h2', null, 'Quiz accuracy by day'), accChart())),
      h('section', { class: 'panel' }, h('h2', null, 'Last 14 weeks'), calendar()),
      h('section', null, h('h2', null, 'How full each cup is'), h('div', { class: 'mastery' }, A.units.map((u) => { const s = A.unitStats(u); return h('a', { class: 'mrow', href: '#u-' + u.id }, A.station(u, s), h('span', { class: 'mname' }, u.title), h('span', { class: 'mbar' }, h('i', { style: { width: pct(s.mastery), background: A.viridis(0.1 + 0.9 * s.mastery) } })), h('b', null, pct(s.mastery))); }))),
      h('section', null, h('h2', null, 'Badges'), h('div', { class: 'badges' }, A.BADGES.map((b) => { const got = S().badges[b.id]; return h('div', { class: 'badge' + (got ? ' got' : '') }, ic(b.icon), h('strong', null, b.name), h('span', null, b.text), got ? h('small', null, 'Earned ' + A.fmtDay(A.dayKey(got))) : null); }))),
      h('section', { class: 'panel' }, h('h2', null, 'Study log'), S().sessions.length ? h('ul', { class: 'log' }, S().sessions.slice(-8).reverse().map((x) => h('li', null, h('span', null, new Date(x.s).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })), h('b', null, A.fmtMin(x.m))))) : h('p', { class: 'muted' }, 'Start the focus timer in the top bar when you sit down to study. Sessions of a minute or more are logged here.')),
      h('section', { class: 'panel' }, h('h2', null, 'Settings'), h('p', null, 'Theme, text size, calm mode, break reminders and the backup of your progress are on the ', h('a', { href: '#comfort' }, 'Comfort page'), '.'))
    );
  };

  /* ---------- flashcards on a spaced schedule ---------- */
  const GAP = [0, 1, 3, 7, 16, 35];
  const cardPool = () => { const ids = A.units.filter((u) => A.unitStats(u).started).map((u) => u.id); return A.terms.filter((t) => !ids.length || ids.includes(t.unit)); };
  A.dueCards = () => { const now = A.dayKey(); return cardPool().filter((t) => { const c = S().cards[t.key]; return c && c.d <= now; }); };
  V.cards = () => {
    const now = A.dayKey(), pool = cardPool(), due = A.dueCards(), fresh = pool.filter((t) => !S().cards[t.key]).slice(0, Math.max(0, 12 - due.length)), deck = due.concat(fresh), host = h('div', { class: 'cardhost' });
    let i = 0, seen = 0;
    const show = () => {
      if (i >= deck.length) { host.replaceChildren(h('div', { class: 'panel' }, h('h2', null, seen ? 'Done for now' : 'Nothing is due'), h('p', null, seen ? 'You reviewed ' + seen + (seen === 1 ? ' card.' : ' cards.') + ' Cards you knew come back after longer gaps.' : 'New cards appear as you open more chapters, and reviewed cards come back on their due day.'), h('div', { class: 'ctl' }, h('a', { class: 'btn pri', href: '#practice' }, 'Back to practice')))); return; }
      const t = deck[i], c = S().cards[t.key] || { b: 0 }, back = h('div', { class: 'cardback', hidden: true }, A.termCard(t, { plot: 'tap' }));
      const grade = (g) => { const b = g === 0 ? 0 : Math.min(GAP.length - 1, c.b + g); S().cards[t.key] = { b, d: A.addDays(now, g === 0 ? 0 : GAP[b]), t: Date.now() }; seen++; A.gain(1, 'card', 'cards'); if (g === 0) deck.push(t); i++; show(); };
      const actions = h('div', { class: 'ctl' }, btn('Show the definition', () => { back.hidden = false; actions.replaceChildren(btn('Again', () => grade(0), 'danger'), btn('Got it', () => grade(1), 'pri'), btn('Easy', () => grade(2), '')); actions.querySelector('.pri').focus(); }, 'pri'));
      host.replaceChildren(h('p', { class: 'muted' }, 'Card ' + (i + 1) + ' of ' + deck.length), h('div', { class: 'flash' }, h('div', { class: 'flash-front' }, h('h2', null, t.k), t.sym ? h('p', { class: 'sym' }, A.tex(t.sym)) : null, h('p', { class: 'muted small' }, 'Say the definition to yourself, then check.')), back), actions);
      actions.querySelector('button').focus({ preventScroll: true });
    };
    show();
    return h('div', { class: 'page narrow' }, h('p', { class: 'crumbs' }, h('a', { href: '#practice' }, 'Practice'), ' / Flashcards'), h('h1', null, 'Flashcards'), host);
  };

  /* ---------- term match ---------- */
  V.match = () => {
    const host = h('div');
    const begin = () => {
      const pool = cardPool().filter((t) => t.d.length > 30), pick = pool.slice().sort(() => Math.random() - 0.5).slice(0, 6), defs = pick.slice().sort(() => Math.random() - 0.5);
      let sel = null, left = pick.length, miss = 0; const t0 = Date.now(), clock = h('b', null, '0 s');
      const timer = setInterval(() => { clock.textContent = Math.round((Date.now() - t0) / 1000) + ' s'; }, 500); A.onLeave(() => clearInterval(timer));
      const tb = {}, db = {};
      const tryPair = (key) => {
        if (!sel) return;
        if (sel === key) { tb[key].className = db[key].className = 'mcard matched'; tb[key].disabled = db[key].disabled = true; left--; sel = null; if (!left) finish(); }
        else { const a = tb[sel], b = db[key]; miss++; a.classList.add('bad'); b.classList.add('bad'); setTimeout(() => { a.classList.remove('bad', 'sel'); b.classList.remove('bad'); }, 500); sel = null; }
      };
      const finish = () => { clearInterval(timer); const sec = Math.round((Date.now() - t0) / 1000) + 5 * miss, best = S().golf.match; if (!best || sec < best) S().golf.match = sec; A.gain(6, 'match'); host.replaceChildren(h('div', { class: 'panel' }, h('h2', null, 'Matched in ' + sec + ' seconds'), h('p', null, miss ? 'That includes 5 penalty seconds for each of ' + miss + ' wrong pairs. ' : 'No wrong pairs. ', 'Best: ' + S().golf.match + ' seconds.'), h('div', { class: 'ctl' }, btn('Play again', begin, 'pri', 'redo'), h('a', { class: 'btn', href: '#practice' }, 'Back to practice')))); };
      pick.forEach((t) => { tb[t.key] = h('button', { type: 'button', class: 'mcard', onclick: () => { Object.values(tb).forEach((x) => x.classList.remove('sel')); sel = t.key; tb[t.key].classList.add('sel'); } }, t.k); });
      defs.forEach((t) => { db[t.key] = h('button', { type: 'button', class: 'mcard def', onclick: () => tryPair(t.key) }, A.inline(A.clip(t.d, 150))); });
      host.replaceChildren(h('p', { class: 'muted' }, 'Choose a term, then its definition. Time: ', clock), h('div', { class: 'matchgrid' }, h('div', null, pick.map((t) => tb[t.key])), h('div', null, defs.map((t) => db[t.key]))));
    };
    host.append(h('div', { class: 'panel' }, h('p', null, 'Six terms, six definitions. Each wrong pair costs five seconds.'), h('div', { class: 'ctl' }, btn('Start', begin, 'pri big', 'play'))));
    return h('div', { class: 'page' }, h('p', { class: 'crumbs' }, h('a', { href: '#practice' }, 'Practice'), ' / Term match'), h('h1', null, 'Term match'), host);
  };
})();
