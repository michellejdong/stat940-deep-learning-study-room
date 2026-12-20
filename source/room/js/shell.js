/* The frame of the room: the chapter bar on the left, the bar at the top, comfort settings and the breathing break. */
(() => {
  'use strict';
  const A = window.App, h = A.h, ic = A.ic, btn = A.btn, V = A.views, S = () => A.S();
  const pct = (v) => Math.round(v * 100) + '%';
  Object.assign(A.ICON, {
    home: 'M4 11l8-7 8 7 M6 10v9h12v-9 M10 19v-5h4v5', cup: 'M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z M16 11h2a2 2 0 0 1 0 4h-2 M8 3v3 M11.5 2v4',
    music: 'M9 18V6l10-2v12 M9 18a3 3 0 1 1-6 0a3 3 0 0 1 6 0z M19 16a3 3 0 1 1-6 0a3 3 0 0 1 6 0z', menu: 'M4 6h16 M4 12h16 M4 18h16',
    sliders: 'M4 7h9 M17 7h3 M4 17h3 M11 17h9 M15 5v4 M9 15v4', side: 'M4 5h16v14H4z M9 5v14', lamp: 'M8 4h8l3 8H5z M12 12v7 M8 21h8',
    leaf: 'M5 19c0-8 5-13 14-14c0 9-5 14-14 14z M5 19l8-8', volume: 'M4 9v6h4l5 4V5L8 9z M16 9a4 4 0 0 1 0 6', skip: 'M5 5l9 7-9 7z M18 5v14',
    rain: 'M7 14a4 4 0 0 1 0-8a5 5 0 0 1 9.6-1.2A4 4 0 0 1 17 14z M8 17v3 M12 17v4 M16 17v3', window: 'M5 4h14v16H5z M12 4v16 M5 12h14', exit: 'M10 5H5v14h5 M14 8l4 4-4 4 M9 12h9'
  });
  const lsGet = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } };
  const wide = () => innerWidth > 980, rail = () => innerWidth > 640 && innerWidth <= 980; // between the two, the chapter bar stays in view as a folded rail
  const barOn = () => wide() || (rail() && !document.body.classList.contains('drawer'));
  // the seven days of this week, Monday first: did any studying happen?
  A.week = () => { const now = new Date(), dow = (now.getDay() + 6) % 7, out = []; for (let i = 0; i < 7; i++) { const k = A.addDays(A.dayKey(), i - dow), d = S().days[k]; out.push(i > dow ? null : !!(d && d.xp > 0)); } return out; };

  const NAV = [['room', 'Room', 'home'], ['practice', 'Practice', 'target'], ['code', 'Code lab', 'code'], ['play', 'Playground', 'play'], ['library', 'Library', 'lib'], ['exercises', 'Exercises', 'pencil'], ['shelf', 'Shelf', 'book'], ['progress', 'Progress', 'chart']];
  let side, hud, hereEl, chapEls = {}, groupEls = {}, levelBox, here = null, tick = 0;

  const brand = () => h('a', { class: 'brand', href: '#room', 'aria-label': 'STAT 940 study room, to the room' },
    h('span', { class: 'brand-mark', html: '<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="5" y="4" width="30" height="32" rx="7" class="bm-frame"/><rect x="9" y="8" width="22" height="24" rx="4" class="bm-sky"/><circle cx="24" cy="15" r="4" class="bm-moon"/><path d="M9 26c4-4 8-4 11 0s7 3 11-1v7H9z" class="bm-hill"/><path d="M20 8v24M9 20h22" class="bm-bars"/></svg>' }),
    h('span', { class: 'brand-t' }, h('b', null, 'STAT 940'), h('small', null, 'study room')));

  function buildSide() {
    const open = JSON.parse(lsGet('stat940-groups') || '{}');
    const nav = h('nav', { class: 'side-nav', 'aria-label': 'Pages' }, NAV.map((n) => h('a', { href: '#' + n[0], 'data-nav': n[0], class: 'side-link' }, ic(n[2]), h('span', null, n[1]))));
    levelBox = h('a', { class: 'side-level game', href: '#progress' });
    const groups = A.worlds.map((w) => {
      const us = A.unitsOf(w.id), list = h('ul', { class: 'chaps' });
      us.forEach((u) => { const a = h('a', { href: '#u-' + u.id, class: 'chap', 'data-u': u.id, title: 'Chapter ' + u.n + ': ' + u.title }); chapEls[u.id] = a; list.append(h('li', null, a)); });
      const meta = h('small', { class: 'grp-n' });
      const det = h('details', { class: 'grp c-' + w.color, open: open[w.id] !== 0 }, h('summary', null, h('i', { class: 'grp-dot' }), h('span', { class: 'grp-name' }, w.name), meta), list);
      det.addEventListener('toggle', () => { const o = JSON.parse(lsGet('stat940-groups') || '{}'); o[w.id] = det.open ? 1 : 0; lsSet('stat940-groups', JSON.stringify(o)); });
      groupEls[w.id] = { det, meta, us };
      return det;
    });
    const theme = h('div', { class: 'seg theme-seg', role: 'group', 'aria-label': 'Theme' }, [['auto', 'Follow my device', 'window'], ['light', 'Day', 'sun'], ['dark', 'Night', 'moon']].map(([v, l, i]) => h('button', { type: 'button', 'data-theme-opt': v, title: l, 'aria-label': 'Theme: ' + l, onclick: () => A.setTheme(v) }, ic(i))));
    const fold = () => { document.body.classList.toggle('side-min'); lsSet('stat940-side', document.body.classList.contains('side-min') ? 'min' : ''); window.dispatchEvent(new Event('resize')); mark(here); };
    side.replaceChildren(
      h('div', { class: 'side-head' }, brand(), levelBox,
        h('button', { type: 'button', class: 'iconbtn side-min-btn', 'aria-label': 'Fold or unfold the chapter bar', title: 'Fold the bar', onclick: fold }, ic('side')),
        h('button', { type: 'button', class: 'iconbtn side-close', 'aria-label': 'Close the chapter list', onclick: closeDrawer }, ic('x'))),
      nav,
      h('div', { class: 'side-scroll' }, h('p', { class: 'side-h' }, 'Chapters'), groups),
      h('div', { class: 'side-foot' }, theme, h('a', { href: '#comfort', class: 'side-link sm', 'data-nav': 'comfort', title: 'Comfort: light, text size, pace, backup' }, ic('sliders'), h('span', null, 'Comfort')), h('span', { class: 'sync', id: 'sync', role: 'img' })));
    side.addEventListener('click', (e) => { if (e.target.closest('a') && !wide()) closeDrawer(); });
  }
  const openDrawer = () => { document.body.classList.add('drawer'); const f = side.querySelector('a'); if (f) f.focus(); };
  const closeDrawer = () => document.body.classList.remove('drawer');

  function paintSide() {
    if (!side) return;
    const L = A.level(), frac = L.hi ? (L.xp - L.lo) / (L.hi - L.lo) : 1;
    levelBox.replaceChildren(h('span', { class: 'lvl-n', id: 'xpbar', style: '--p:' + Math.round(frac * 100) }, String(L.n)));
    levelBox.title = 'Level ' + L.n + ', ' + L.name + ': ' + L.xp + (L.hi ? ' of ' + L.hi : '') + ' points. Open your progress.';
    levelBox.setAttribute('aria-label', levelBox.title);
    A.units.forEach((u) => {
      const st = A.unitStats(u), a = chapEls[u.id];
      a.replaceChildren(A.cup(u, 30, st), h('span', { class: 'chap-t' }, h('b', null, u.n + '. ' + u.short), h('i', { class: 'chap-bar' }, h('i', { style: { width: pct(st.mastery) } }))), st.mastery >= 0.995 ? ic('check', 'chap-done') : null);
      a.classList.toggle('on', st.started);
    });
    A.worlds.forEach((w) => { const g = groupEls[w.id], done = g.us.filter((u) => A.unitStats(u).mastery >= 0.995).length; g.meta.textContent = done + '/' + g.us.length; });
    side.querySelectorAll('[data-theme-opt]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.themeOpt === (S().set.theme || 'auto'))));
    mark(here);
  }
  function mark(hr) {
    here = hr || here; if (!side || !here) return;
    side.querySelectorAll('[data-nav]').forEach((a) => { if (a.dataset.nav === here.top) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    document.querySelectorAll('#tabbar [data-nav]').forEach((a) => { if (a.dataset.nav === here.top || (a.dataset.nav === 'room' && here.view === 'unit')) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    let cur = null;
    Object.keys(chapEls).forEach((id) => { const on = here.view === 'unit' && here.a === id; if (on) { chapEls[id].setAttribute('aria-current', 'page'); cur = chapEls[id]; } else chapEls[id].removeAttribute('aria-current'); });
    if (cur) { const u = A.unit(here.a), g = groupEls[u.world]; if (g && !g.det.open) g.det.open = true; if ((wide() || rail()) && cur.scrollIntoView) cur.scrollIntoView({ block: 'nearest' }); }
    if (hereEl) { const u = here.view === 'unit' ? A.unit(here.a) : null, n = NAV.find((x) => x[0] === here.top); hereEl.replaceChildren(u ? [h('span', { class: 'here-k' }, 'Chapter ' + u.n), h('b', null, u.short)] : h('b', null, n ? n[1] : here.view === 'comfort' ? 'Comfort' : here.view === 'break' ? 'A short break' : '')); }
  }

  function paintHud() {
    if (!hud) return;
    const L = A.level(), frac = L.hi ? (L.xp - L.lo) / (L.hi - L.lo) : 1, wk = A.week(), days = wk.filter(Boolean).length, run = !!S().timer, d = S().days[A.dayKey()] || {};
    const mins = run ? Math.floor((Date.now() - S().timer) / 60000) : d.min || 0, goal = S().set.goal || 40, xp = d.xp || 0;
    hud.replaceChildren(
      h('a', { class: 'chip today game', href: '#progress', title: 'Today: ' + xp + ' of ' + goal + ' points' + (xp >= goal ? '. Today\'s goal is done.' : '') }, h('span', { class: 'ringlet', style: '--p:' + Math.min(100, Math.round(100 * xp / goal)) }), h('span', null, xp >= goal ? 'Goal done' : xp + ' / ' + goal)),
      h('a', { class: 'chip rhythm game' + (days ? ' on' : ''), href: '#progress', title: days ? 'You studied on ' + days + ' of the days of this week so far' : 'No study day yet this week. Any small step lights one.' }, h('span', { class: 'weekdots', 'aria-hidden': 'true' }, wk.map((v) => h('i', { class: v ? 'on' : v === null ? 'later' : '' }))), h('span', { class: 'sr' }, days + ' study days this week')),
      h('button', { type: 'button', class: 'chip timer' + (run ? ' on' : ''), onclick: A.timerToggle, title: run ? 'Stop the focus timer and log the time' : 'Start a focus session' }, ic(run ? 'pause' : 'timer'), h('span', null, run ? mins + ' min' : 'Focus')),
      h('a', { class: 'iconbtn', href: '#break', 'aria-label': 'Take a short break', title: 'Take a short break' }, ic('cup')),
      h('button', { type: 'button', class: 'iconbtn' + (A.music && A.music.playing() ? ' live' : ''), id: 'musicbtn', 'aria-label': 'Lo-fi radio', title: 'Lo-fi radio and room sounds', onclick: (e) => A.music && A.music.toggle(e.currentTarget) }, ic('music')),
      h('button', { type: 'button', class: 'iconbtn aa', 'aria-label': 'Reading: text size, line spacing and column width', title: 'Reading: text size, spacing, width', onclick: reading }, h('span', { 'aria-hidden': 'true' }, 'Aa')),
      h('button', { type: 'button', class: 'iconbtn', 'aria-label': 'Search', title: 'Search (press /)', onclick: () => A.search && A.search() }, ic('search')),
      h('button', { type: 'button', class: 'iconbtn', id: 'themebtn', 'aria-label': A.isDark() ? 'Switch to the day theme' : 'Switch to the night theme', title: A.isDark() ? 'Day theme' : 'Night theme', onclick: () => A.setTheme(A.isDark() ? 'light' : 'dark') }, ic(A.isDark() ? 'sun' : 'moon')));
    clearInterval(tick); if (run) tick = setInterval(() => { paintHud(); nudge(); }, 30000);
    void frac;
  }
  const petName = () => String((S().pet || {}).name || 'Matcha').slice(0, 24);
  // A gentle reminder to rest, from Matcha the cup, after a long stretch of focus. One per stretch.
  let nudged = 0;
  function nudge() {
    const every = +A.opt('breaks', 45); if (!every || !S().timer || !A.petSay) return;
    const m = Math.floor((Date.now() - S().timer) / 60000);
    if (m >= every && Date.now() - nudged > every * 60000) { nudged = Date.now(); A.petSay(m + ' minutes of focus. A minute of slow breathing, or a stretch and some water, will make the next stretch easier.', { force: true, actions: [['Take a break', () => A.go('break')], ['Not now', () => {}]] }); }
  }

  A.shell = {
    init() {
      side = document.getElementById('side'); hud = document.getElementById('hud'); hereEl = document.getElementById('here');
      if (lsGet('stat940-side') === 'min') document.body.classList.add('side-min');
      const fitRail = () => document.body.classList.toggle('rail', rail()); fitRail(); window.addEventListener('resize', fitRail);
      if ((S().pet || {}).place !== 'room') document.body.classList.add('pet-bar'); // room for the cup is kept from the first paint, so the chapter list does not jump
      buildSide();
      document.getElementById('menu').addEventListener('click', openDrawer);
      document.getElementById('scrim').addEventListener('click', closeDrawer);
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeDrawer(); });
      document.getElementById('tabbar').replaceChildren(...[NAV[0], NAV[1], NAV[2], NAV[4]].map((n) => h('a', { href: '#' + n[0], 'data-nav': n[0], class: 'tablink' }, ic(n[2]), h('span', null, n[1]))), h('button', { type: 'button', class: 'tablink', onclick: openDrawer }, ic('menu'), h('span', null, 'Chapters')));
    },
    paint() { paintSide(); paintHud(); },
    paintSide, mark,
    inset: () => (barOn() && side ? side.getBoundingClientRect().width : 0)
  };

  /* ---------- comfort: how the room looks, sounds and paces you ---------- */
  const seg = (label, opts, cur, on) => { const box = h('div', { class: 'seg', role: 'group', 'aria-label': label }); const paint = (v) => box.replaceChildren(...opts.map(([val, text]) => h('button', { type: 'button', 'aria-pressed': String(String(val) === String(v)), onclick: () => { on(val); paint(val); } }, text))); paint(cur); return h('div', { class: 'optrow' }, h('span', { class: 'optlabel' }, label), box); };
  const readRows = () => [
    seg('Text size', [['s', 'Small'], ['m', 'Medium'], ['l', 'Large'], ['xl', 'Larger']], S().set.size || 'm', (v) => A.setOpt('size', v)),
    seg('Line spacing', [['n', 'Normal'], ['r', 'Roomy']], A.opt('lh', 'n'), (v) => A.setOpt('lh', v)),
    seg('Width of the reading column', [['s', 'Narrow'], ['n', 'Standard'], ['w', 'Wide']], A.opt('col', 'n'), (v) => A.setOpt('col', v)),
    seg('Plots under the equations', [['open', 'Open as I read'], ['tap', 'Folded until I tap']], A.opt('plots', 'open'), (v) => A.setOpt('plots', v))];
  // the quick version of the same settings, from the "Aa" button in the top bar
  function reading() { A.overlay(h('div', { class: 'readset' }, readRows(), h('p', { class: 'small muted' }, 'These apply everywhere and are kept. Theme, pace and the rest are under ', h('a', { href: '#comfort' }, 'Comfort'), '.')), { title: 'Reading', cls: 'narrow' }); }
  V.comfort = () => {
    const set = S().set, file = h('input', { type: 'file', accept: '.json,application/json', hidden: true });
    file.addEventListener('change', () => { const f = file.files[0]; if (!f) return; f.text().then((t) => { A.importState(t); A.toast('Progress brought in', 'good', 'check'); }).catch((e) => A.toast(String(e.message || e), '', 'x')); });
    const backup = h('textarea', { rows: 3, readonly: true, 'aria-label': 'Your progress as text', hidden: true });
    return A.page('narrow comfort',
      h('h1', null, 'Comfort'), h('p', { class: 'lead' }, 'Set the room up the way that is kind to your eyes and your pace. Everything here can be changed back at any time.'),
      h('section', { class: 'panel' }, h('h2', null, ic('lamp'), 'Light and text'),
        seg('Theme', [['auto', 'Match my device'], ['light', 'Day'], ['dark', 'Night']], set.theme || 'auto', (v) => A.setTheme(v)),
        readRows(),
        seg('Window weather', [['auto', 'By the season'], ['clear', 'Clear'], ['rain', 'Rain'], ['snow', 'Snow']], set.weather || 'auto', (v) => A.setOpt('weather', v))),
      h('section', { class: 'panel' }, h('h2', null, ic('leaf'), 'Pace'),
        seg('Daily goal', [[20, 'Gentle, 20 points'], [40, 'Steady, 40'], [80, 'Deep, 80']], set.goal || 40, (v) => A.setOpt('goal', +v)),
        seg('Break reminder during a focus session', [[0, 'Off'], [25, 'Every 25 min'], [45, 'Every 45 min'], [60, 'Every 60 min']], A.opt('breaks', 45), (v) => A.setOpt('breaks', +v)),
        seg('Calm mode', [[0, 'Off'], [1, 'On']], set.calm ? 1 : 0, (v) => A.setOpt('calm', +v ? 1 : 0)),
        h('p', { class: 'small muted' }, 'Calm mode hides points, levels and the week dots, and switches off confetti. Your progress is still saved, and the cups still fill. Use it on days when numbers feel like pressure.')),
      h('section', { class: 'panel' }, h('h2', null, ic('heart'), petName() + ' and the radio'), h('p', null, 'Click ' + petName() + ', the cup of matcha in the corner, for a new name, to hide the cup or to stop it wandering. The radio and the room sounds have their own volume sliders: press the note in the top bar.')),
      h('section', { class: 'panel' }, h('h2', null, ic('cloud'), 'Your progress'), h('p', null, A.syncText()),
        h('div', { class: 'ctl' }, btn('Show a backup as text', () => { backup.hidden = false; backup.value = A.exportState(); backup.focus(); backup.select(); }, '', 'copy'), btn('Bring a backup in', () => file.click(), '', 'redo'), file,
          btn('Erase all progress', () => A.confirm('Erase all progress?', 'This removes every point, badge, solved exercise and saved code draft, here and in your account. It cannot be undone.', 'Erase everything', () => { A.reset(); A.toast('Progress erased', '', 'redo'); }), 'danger')), backup,
        h('p', { class: 'small muted' }, 'A backup is plain text you can keep in a file. Bringing one in merges it with what is here: nothing you have done is lost.')));
  };

  /* ---------- a short break: slow breathing with a cup of tea ---------- */
  V.break = () => {
    const IN = 4, OUT = 6, stage = h('div', { class: 'breath', 'aria-hidden': 'true' }, h('div', { class: 'breath-ring' }), h('div', { class: 'breath-core' })), word = h('p', { class: 'breath-word', role: 'status', 'aria-live': 'polite' }, 'Ready when you are'), count = h('p', { class: 'muted' }, ''), ctl = h('div', { class: 'ctl center' });
    let timer = 0, t0 = 0, total = 0, phase = '';
    const stop = (done) => { clearInterval(timer); timer = 0; stage.classList.remove('in', 'out'); word.textContent = done ? 'Welcome back' : 'Ready when you are'; count.textContent = done ? 'That was ' + Math.round(total / 60) + (total >= 120 ? ' minutes' : ' minute') + ' of slow breathing.' : ''; if (done) { A.flag('x.break'); if (A.petCheer) A.petCheer(); } paintCtl(); };
    const begin = (sec) => {
      total = sec; t0 = Date.now(); phase = '';
      const step = () => { const t = (Date.now() - t0) / 1000; if (t >= total) { stop(true); return; } const c = t % (IN + OUT), p = c < IN ? 'in' : 'out'; if (p !== phase) { phase = p; stage.classList.toggle('in', p === 'in'); stage.classList.toggle('out', p === 'out'); word.textContent = p === 'in' ? 'Breathe in' : 'Breathe out, slowly'; } count.textContent = Math.max(0, Math.ceil(total - t)) + ' seconds left'; };
      clearInterval(timer); timer = setInterval(step, 200); step(); paintCtl();
    };
    const paintCtl = () => ctl.replaceChildren(...(timer ? [btn('Stop', () => stop(false), 'ghost', 'stop')] : [btn('One minute', () => begin(60), 'pri', 'play'), btn('Three minutes', () => begin(180), '', 'play'), btn('Five minutes', () => begin(300), '', 'play')]));
    paintCtl(); A.onLeave(() => clearInterval(timer));
    stage.style.setProperty('--in', IN + 's'); stage.style.setProperty('--out', OUT + 's');
    return A.page('narrow breakpage',
      h('h1', null, 'A short break'), h('p', { class: 'lead' }, 'Rest is part of learning: what you just read settles while you are away from it. Breathe in for four seconds and out for six.'),
      h('div', { class: 'panel breathbox' }, stage, word, count, ctl),
      h('div', { class: 'grid3 breaktips' },
        h('div', { class: 'panel' }, h('h2', null, ic('eye'), 'Rest your eyes'), h('p', null, 'Look at something at least twenty feet (six meters) away for twenty seconds. The far wall or the window will do.')),
        h('div', { class: 'panel' }, h('h2', null, ic('leaf'), 'Move a little'), h('p', null, 'Roll your shoulders back, stretch your neck to each side, stand up and shake out your hands.')),
        h('div', { class: 'panel' }, h('h2', null, ic('cup'), 'Drink something'), h('p', null, 'Water, tea, whatever is in the cup. Refill it on the way back.'))),
      h('p', { class: 'center' }, h('a', { class: 'btn', href: (S().last && S().last.h && !/break/.test(S().last.h)) ? S().last.h : '#room' }, ic('left'), 'Back to where I was')));
  };
})();
