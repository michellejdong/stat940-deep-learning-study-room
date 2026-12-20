/* Matcha: a cup of matcha in the corner that keeps you company, cheers you on, keeps count, reminds you of to-dos and
   quizzes you on key ideas. An original character drawn here from simple shapes: a round handleless cup with a face,
   tea you can see from above, a little foam, steam, and two small feet. */
(() => {
  'use strict';
  const A = window.App, h = A.h, ic = A.ic, btn = A.btn, S = () => A.S();
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, at, ...kids) => { const e = document.createElementNS(NS, tag); for (const k in at || {}) if (at[k] != null) e.setAttribute(k, at[k]); kids.flat(Infinity).forEach((c) => { if (c != null) e.append(c); }); return e; };
  const now = () => Date.now();
  const dayKey = (t) => { const d = t ? new Date(t) : new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const plural = (n, one, many) => n + ' ' + (n === 1 ? one : many);
  // The companion used to be a cat. A saved companion from then becomes the cup once, under the name Matcha; its time
  // stamp stays as it was, so a name you choose later on another device still wins when progress is merged.
  let fresh = false;
  const P = () => {
    const s = S(); if (!s.pet || typeof s.pet !== 'object') s.pet = { name: 'Matcha', cup: 1, t: 0, used: 0, pets: 0, quiet: false, small: false, reviews: {}, greeted: '' };
    const p = s.pet; if (p.cup !== 1) { p.cup = 1; p.name = 'Matcha'; fresh = true; } p.reviews = p.reviews || {}; return p;
  };
  const keep = () => { P().t = now(); A.save(); };
  const nameOf = () => (P().name || 'Matcha').slice(0, 24);
  // On a phone the page is as wide as the screen, so the cup stays a small round button there and never sits on the text.
  const tiny = () => window.innerWidth < 700;

  /* ---------- the cup ---------- */
  // One drawing does everything. At rest the cup breathes and blinks; to move it rocks from foot to foot; picked up, it
  // swings from your pointer while the tea stays level. Colors come from CSS variables on .pet, so the cup follows the
  // page: speckled cream stoneware by day, a midnight glaze with gold flecks by night.
  let gid = 0;
  const BODY = 'M27 50 C27 74 33 97 47 101 Q60 103.5 73 101 C87 97 93 74 93 50';
  const cupSvg = (mini) => {
    const n = ++gid, glaze = 'mglaze' + n, tea = 'mtea' + n, inBody = 'mbody' + n, inRim = 'mrim' + n, url = (id) => 'url(#' + id + ')';
    const defs = el('defs', null,
      el('linearGradient', { id: glaze, x1: 0, y1: 0, x2: 0, y2: 1 }, el('stop', { offset: '0', style: 'stop-color:var(--m1)' }), el('stop', { offset: '1', style: 'stop-color:var(--m2)' })),
      el('linearGradient', { id: tea, x1: 0, y1: 0, x2: 1, y2: 0 }, el('stop', { offset: '0', style: 'stop-color:var(--mt1)' }), el('stop', { offset: '1', style: 'stop-color:var(--mt2)' })),
      el('clipPath', { id: inBody }, el('path', { d: BODY + ' Z' })),
      el('clipPath', { id: inRim }, el('ellipse', { cx: 60, cy: 50, rx: 31.8, ry: 7.5 })));
    const specks = [[37, 63, 1], [83, 61, 0.9], [57, 95, 0.8], [79, 90, 0.7], [44, 93, 0.7], [62, 62, 0.6], [88, 74, 0.6], [33, 76, 0.55]];
    const face = el('g', { class: 'm-face' },
      el('circle', { cx: 39.5, cy: 80, r: 4.4, class: 'm-cheek' }), el('circle', { cx: 80.5, cy: 80, r: 4.4, class: 'm-cheek' }),
      el('g', { class: 'm-look' }, el('g', { class: 'm-eyes open' },
        el('ellipse', { cx: 48, cy: 71, rx: 5, ry: 6.3, class: 'm-eye' }), el('ellipse', { cx: 72, cy: 71, rx: 5, ry: 6.3, class: 'm-eye' }),
        el('circle', { cx: 46.5, cy: 68.6, r: 1.9, class: 'm-glint' }), el('circle', { cx: 70.5, cy: 68.6, r: 1.9, class: 'm-glint' }),
        el('circle', { cx: 49.9, cy: 73.6, r: 0.9, class: 'm-glint' }), el('circle', { cx: 73.9, cy: 73.6, r: 0.9, class: 'm-glint' }))),
      el('path', { d: 'M43 73 Q48 66.5 53 73 M67 73 Q72 66.5 77 73', class: 'm-eyes glad m-stroke' }),
      el('path', { d: 'M43 71.5 Q48 75.5 53 71.5 M67 71.5 Q72 75.5 77 71.5', class: 'm-eyes shut m-stroke' }),
      el('path', { d: 'M55.6 78.4 Q60 82.6 64.4 78.4', class: 'm-mouth smile m-stroke' }),
      el('path', { d: 'M54.6 77.8 Q60 86.5 65.4 77.8 Z', class: 'm-mouth grin m-oh' }),
      el('ellipse', { cx: 60, cy: 80.6, rx: 2.6, ry: 3.1, class: 'm-mouth oh m-oh' }));
    const cup = el('g', { class: 'm-cup' },
      mini ? null : el('g', { class: 'm-steam' }, el('path', { d: 'M50 37 q-5 -6 0 -12 t0 -12', class: 'm-wisp a' }), el('path', { d: 'M69 36 q5 -5.5 0 -11 t0 -11', class: 'm-wisp b' })),
      el('path', { d: BODY, fill: url(glaze) }),
      el('path', { d: 'M20 90.5 Q30 87 40 90.5 T60 90.5 T80 90.5 T100 90.5 V112 H20 Z', class: 'm-dip', 'clip-path': url(inBody) }),
      el('g', { 'clip-path': url(inBody) }, specks.map(([x, y, r], i) => el('circle', { cx: x, cy: y, r, class: 'm-speck', style: 'animation-delay:' + (-(i * 0.7) % 3).toFixed(2) + 's' }))),
      el('path', { d: 'M34.6 60 Q32 71 36.6 83', class: 'm-gloss' }),
      el('path', { d: BODY, class: 'm-line' }),
      el('ellipse', { cx: 60, cy: 50, rx: 33, ry: 8.6, class: 'm-rim' }),
      el('g', { 'clip-path': url(inRim) }, el('g', { class: 'm-tea' },
        el('ellipse', { cx: 60, cy: 52.2, rx: 31, ry: 6.8, fill: url(tea) }),
        el('ellipse', { cx: 53, cy: 51.2, rx: 12.5, ry: 2.5, class: 'm-foam' }), el('circle', { cx: 71.5, cy: 53.4, r: 1.6, class: 'm-foam' }), el('circle', { cx: 66.8, cy: 50.2, r: 1, class: 'm-foam' }))),
      face,
      mini ? null : el('g', { class: 'm-drops' }, el('circle', { cx: 44, cy: 38, r: 2.1, class: 'm-drop a' }), el('circle', { cx: 60, cy: 33, r: 2.5, class: 'm-drop b' }), el('circle', { cx: 77, cy: 38, r: 1.9, class: 'm-drop c' })));
    if (mini) return el('svg', { viewBox: '22 34 76 76', class: 'pet-svg', 'aria-hidden': 'true', focusable: 'false' }, defs, cup);
    return el('svg', { viewBox: '0 0 120 120', class: 'pet-svg', 'aria-hidden': 'true', focusable: 'false' }, defs,
      el('ellipse', { cx: 60, cy: 110, rx: 30, ry: 5, class: 'm-shadow' }),
      el('g', { class: 'm-feet' }, el('ellipse', { cx: 47, cy: 104.4, rx: 7.6, ry: 4.3, class: 'm-foot a' }), el('ellipse', { cx: 73, cy: 104.4, rx: 7.6, ry: 4.3, class: 'm-foot b' })),
      cup, el('text', { x: 94, y: 30, class: 'm-z' }, 'z'));
  };

  const root = h('div', { class: 'pet', role: 'region', 'aria-label': 'Your study companion' });
  const bubble = h('div', { class: 'pet-bubble', role: 'status', 'aria-live': 'polite', hidden: true });
  const cupBtn = h('button', { type: 'button', class: 'pet-cup', 'aria-expanded': 'false', 'aria-haspopup': 'dialog' });
  const mini = h('button', { type: 'button', class: 'pet-mini', hidden: true });
  const panel = h('div', { class: 'pet-panel', role: 'dialog', 'aria-label': 'Your study companion', hidden: true });
  cupBtn.append(cupSvg(false)); mini.append(cupSvg(true));
  root.append(panel, bubble, cupBtn, mini);
  const mood = (m, ms) => { if (m === 'sleep' && M.mode !== 'sit') halt(); root.classList.remove('is-happy', 'is-sleep'); if (m) root.classList.add('is-' + m); if (ms) setTimeout(() => root.classList.remove('is-' + m), ms); };
  const hop = () => { if (A.still()) return; root.classList.remove('is-hop'); void root.offsetWidth; root.classList.add('is-hop'); setTimeout(() => root.classList.remove('is-hop'), 700); };
  const hearts = (n) => { if (A.still()) return; for (let i = 0; i < (n || 3); i++) { const s = h('span', { class: 'pet-heart', style: { left: (30 + Math.random() * 40) + '%', animationDelay: (i * 0.15) + 's' } }, '♥'); cupBtn.append(s); setTimeout(() => s.remove(), 1600); } };
  const label = () => { const t = 'Open ' + nameOf() + ', your cup of matcha'; cupBtn.setAttribute('aria-label', t); mini.setAttribute('aria-label', t); mini.title = nameOf(); };

  /* ---------- speech bubble ---------- */
  let lastSay = 0, sayT = 0;
  const say = (text, opt) => {
    opt = opt || {};
    if (P().quiet && !opt.force) return;
    if (!opt.force && now() - lastSay < (opt.gap == null ? 40000 : opt.gap)) return;
    if (!panel.hidden || P().small) return;
    lastSay = now(); clearTimeout(sayT);
    bubble.replaceChildren(...[h('p', null, A.inline(text)), opt.actions ? h('div', { class: 'pet-acts' }, opt.actions.map(([l, f]) => btn(l, () => { hideBubble(); f(); }, 'sm'))) : null, h('button', { type: 'button', class: 'pet-x', 'aria-label': 'Close the message', onclick: () => hideBubble() }, ic('x'))].filter(Boolean));
    if (M.mode === 'walk') halt();
    bubble.hidden = false; placeFloat(); sayT = setTimeout(hideBubble, opt.actions ? 14000 : 7000);
  };
  const hideBubble = () => { bubble.hidden = true; clearTimeout(sayT); schedule(); };
  A.petSay = (text, opt) => say(text, opt); A.petMood = (m, ms) => mood(m, ms); A.petCheer = () => { mood('happy', 1600); hop(); hearts(3); };

  /* ---------- what the cup knows about your progress ---------- */
  const counts = () => {
    const s = S(), read = Object.keys(s.done).filter((k) => k.startsWith('r.')).length, secs = A.units.reduce((n, u) => n + u.notes.length, 0);
    const solved = Object.keys(s.done).filter((k) => k.startsWith('t.')).length, tasks = A.taskTotal();
    const quizzes = A.units.filter((u) => ((s.quiz[u.id] || {}).best || 0) >= 80).length;
    const days7 = Array.from({ length: 7 }, (_, i) => dayKey(now() - i * 864e5)).filter((k) => s.days[k] && s.days[k].xp > 0).length;
    const m = A.markCounts ? A.markCounts() : { c: 0, f: 0, n: 0 }, watched = A.watchAll ? A.watchAll.filter((r) => A.isSeen(r.id)).length : 0;
    return { read, secs, solved, tasks, quizzes, days7, m, watched, videos: A.watchAll ? A.watchAll.length : 0, xpToday: (s.days[dayKey()] || {}).xp || 0, goal: (s.set && s.set.goal) || 50, streak: A.streak(), level: A.level() };
  };
  const todos = () => Object.entries(S().todo || {}).map(([id, x]) => Object.assign({ id }, x)).filter((x) => x && !x.del && x.text);
  const dueText = (d) => { if (!d) return ''; const t = dayKey(), tm = dayKey(now() + 864e5); if (d < t) return 'overdue'; if (d === t) return 'today'; if (d === tm) return 'tomorrow'; const dt = new Date(d + 'T12:00:00'); return dt.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }); };
  const dueTodos = () => todos().filter((x) => !x.done && x.due && x.due <= dayKey());
  const goNext = () => { const n = A.nextUp(); if (n) location.hash = 'u-' + n.unit.id + (n.stage === 'learn' ? '' : '-' + n.stage); close(); };

  /* ---------- the panel ---------- */
  let tab = 'today';
  const TABS = [['today', 'Today', 'sun'], ['review', 'Review', 'cards'], ['todo', 'To-dos', 'check'], ['play', 'Play', 'heart']];
  const open = (t) => { if (t) tab = t; halt(); panel.hidden = false; hideBubble(); cupBtn.setAttribute('aria-expanded', 'true'); paint(); placeFloat(); mood(''); const f = panel.querySelector('.pet-tabs button[aria-selected="true"]'); if (f) f.focus(); };
  const close = () => { panel.hidden = true; cupBtn.setAttribute('aria-expanded', 'false'); schedule(); };
  A.petOpen = open;
  const paint = () => {
    const head = h('div', { class: 'pet-head' }, h('strong', null, nameOf()), h('span', { class: 'small muted' }, 'your cup of matcha'), h('button', { type: 'button', class: 'iconbtn', 'aria-label': 'Close', onclick: () => { close(); cupBtn.focus(); } }, ic('x')));
    const tabs = h('div', { class: 'pet-tabs', role: 'tablist' }, TABS.map(([id, l, i]) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(id === tab), onclick: () => { tab = id; paint(); const f = panel.querySelector('.pet-tabs button[aria-selected="true"]'); if (f) f.focus(); } }, ic(i), l)));
    const body = h('div', { class: 'pet-body', role: 'tabpanel' }, tab === 'review' ? reviewTab() : tab === 'todo' ? todoTab() : tab === 'play' ? playTab() : todayTab());
    panel.replaceChildren(head, tabs, body);
    placeFloat();
  };
  const stat = (label, value, frac) => h('li', null, h('span', { class: 'pst-l' }, label), h('span', { class: 'pst-v' }, value), frac != null ? h('span', { class: 'pst-bar' }, h('i', { style: { width: Math.round(100 * Math.min(1, frac)) + '%' } })) : null);
  const todayTab = () => {
    const c = counts(), n = A.nextUp(), hr = new Date().getHours();
    const hello = (hr < 5 ? 'Up late? ' : hr < 12 ? 'Good morning. ' : hr < 18 ? 'Good afternoon. ' : 'Good evening. ');
    const line = c.xpToday >= c.goal ? 'Today\'s goal is done. Anything more is a bonus.' : c.xpToday > 0 ? 'You are ' + (c.goal - c.xpToday) + ' points from today\'s goal.' : c.days7 ? 'You studied on ' + plural(c.days7, 'day', 'days') + ' of the last seven.' : 'Pick anything below to start. Small steps add up.';
    return [
      h('p', { class: 'pet-say' }, hello + line),
      h('ul', { class: 'pet-stats' },
        stat('Today', c.xpToday + ' of ' + c.goal + ' points', c.xpToday / c.goal),
        stat('This week', (A.week ? A.week().filter(Boolean).length : c.days7) + ' of 7 days'),
        stat('Sections read', c.read + ' of ' + c.secs, c.read / c.secs),
        stat('Coding tasks solved', c.solved + ' of ' + c.tasks, c.solved / c.tasks),
        stat('Quizzes passed', c.quizzes + ' of ' + A.units.length, c.quizzes / A.units.length),
        stat('Key ideas', c.m.c + ' confident, ' + c.m.f + ' to study'),
        stat('Videos watched', c.watched + ' of ' + c.videos)),
      n ? h('div', { class: 'pet-next' }, h('span', { class: 'small muted' }, 'Next up'), h('strong', null, 'Chapter ' + n.unit.n + ': ' + n.unit.title), h('span', null, n.text + '.'), btn('Go there', goNext, 'pri sm', 'rocket')) : h('p', { class: 'pet-next' }, 'Every page of every chapter is done. Time for a review round, a cup of something warm, or the golf course.'),
      c.m.f ? btn('Review ' + plural(c.m.f, 'flagged idea', 'flagged ideas'), () => { tab = 'review'; paint(); }, 'ghost sm', 'flag') : null];
  };

  /* review: a key idea at a time, flagged ones first */
  let rv = { pool: '', cur: null, shown: false };
  const pool = (kind) => {
    const all = A.keyItems || [], started = new Set(A.units.filter((u) => A.unitStats(u).started).map((u) => u.id));
    if (kind === 'f') return all.filter((x) => A.markOf(x.id) === 'f');
    if (kind === 'none') { const mine = all.filter((x) => !A.markOf(x.id) && started.has(x.u.id)); return mine.length ? mine : all.filter((x) => !A.markOf(x.id)); }
    return all;
  };
  const nextCard = () => { const p = pool(rv.pool); let c = p[Math.floor(Math.random() * p.length)] || null; if (c && rv.cur && p.length > 1 && c.id === rv.cur.id) c = p[(p.indexOf(c) + 1) % p.length]; rv.cur = c; rv.shown = false; };
  const reviewTab = () => {
    if (!rv.pool) rv.pool = pool('f').length ? 'f' : 'none';
    if (!rv.cur || (rv.pool === 'f' && A.markOf(rv.cur.id) !== 'f' && !rv.shown)) nextCard();
    const k = dayKey(), done = P().reviews[k] || 0;
    const pools = h('div', { class: 'seg' }, [['f', 'Flagged'], ['none', 'Not marked'], ['all', 'Anything']].map(([v, l]) => h('button', { type: 'button', class: 'segb', 'aria-pressed': String(rv.pool === v), onclick: () => { rv.pool = v; nextCard(); paint(); } }, l)));
    const it = rv.cur;
    if (!it) return [pools, h('p', { class: 'pet-say' }, rv.pool === 'f' ? 'Nothing is flagged. Flag an idea in any chapter or in the cheat sheet, and I will bring it back here.' : 'No ideas left in this pile.')];
    const answer = h('div', { class: 'pet-ans' });
    const grade = (v) => { A.setMark(it.id, v); P().reviews[k] = (P().reviews[k] || 0) + 1; keep(); if (v === 'c') { mood('happy', 1400); hop(); } nextCard(); paint(); };
    const reveal = () => { rv.shown = true; answer.replaceChildren(...A.keyDetail(it, { brief: true, noWhere: true }), h('div', { class: 'pet-acts' }, btn('I knew it', () => grade('c'), 'sm', 'check'), btn('Needs more study', () => grade('f'), 'sm', 'flag'), btn('Skip', () => { nextCard(); paint(); }, 'ghost sm'))); };
    const card = h('div', { class: 'pet-card' }, h('p', { class: 'kkind' }, (it.k === 'def' ? 'Definition' : it.k === 'eq' ? 'Equation' : it.k === 'thm' ? 'Theorem or result' : 'Algorithm') + ', chapter ' + it.u.n), h('h3', null, A.inline(it.name)), h('p', { class: 'small muted' }, it.k === 'def' ? 'Say what it means, then check.' : it.k === 'algo' ? 'List the steps, then check.' : 'Write it down or say what it says, then check.'), answer);
    if (rv.shown) reveal(); else answer.append(btn('Show the answer', reveal, 'pri sm', 'eye'));
    return [pools, h('p', { class: 'small muted' }, 'Reviewed today: ' + done + '. ' + plural(pool(rv.pool).length, 'idea', 'ideas') + ' in this pile.'), card];
  };

  /* to-dos */
  const todoTab = () => {
    const text = h('input', { type: 'text', placeholder: 'Add a to-do', 'aria-label': 'New to-do', maxlength: 140 });
    const date = h('input', { type: 'date', 'aria-label': 'Due date (optional)' });
    const add = () => { const v = text.value.trim(); if (!v) { text.focus(); return; } const id = 'td' + now().toString(36) + Math.floor(Math.random() * 1e4).toString(36); S().todo[id] = { text: v, due: date.value || '', done: 0, t: now() }; A.save(); tab = 'todo'; paint(); const f = panel.querySelector('.pet-todo-add input[type="text"]'); if (f) f.focus(); };
    text.addEventListener('keydown', (e) => { if (e.key === 'Enter') add(); });
    const set = (x, patch) => { S().todo[x.id] = Object.assign({}, S().todo[x.id], patch, { t: now() }); A.save(); paint(); };
    const list = todos().sort((a, b) => (a.done - b.done) || ((a.due || '9999') < (b.due || '9999') ? -1 : (a.due || '9999') > (b.due || '9999') ? 1 : a.t - b.t));
    const open = list.filter((x) => !x.done), done = list.filter((x) => x.done).slice(0, 5);
    const row = (x) => h('li', { class: 'pet-td' + (x.done ? ' done' : '') },
      h('button', { type: 'button', class: 'wseen', 'aria-pressed': String(!!x.done), 'aria-label': (x.done ? 'Mark as not done: ' : 'Mark as done: ') + x.text, onclick: () => { set(x, { done: x.done ? 0 : 1 }); if (!x.done) { mood('happy', 1200); hop(); } } }, ic('check')),
      h('span', { class: 'pet-tdt' }, x.text, x.due && !x.done ? h('small', { class: 'due ' + (dueText(x.due) === 'overdue' ? 'late' : '') }, dueText(x.due)) : null),
      h('button', { type: 'button', class: 'iconbtn', 'aria-label': 'Delete: ' + x.text, onclick: () => set(x, { del: 1 }) }, ic('x')));
    const c = counts(), auto = [];
    if (c.m.f) auto.push(h('li', null, ic('flag'), h('span', null, plural(c.m.f, 'flagged idea', 'flagged ideas') + ' to review'), btn('Review', () => { tab = 'review'; rv.pool = 'f'; nextCard(); paint(); }, 'ghost sm')));
    if (c.xpToday < c.goal) auto.push(h('li', null, ic('target'), h('span', null, (c.goal - c.xpToday) + ' points to today\'s goal'), null));
    const n = A.nextUp(); if (n) auto.push(h('li', null, ic('rocket'), h('span', null, 'Chapter ' + n.unit.n + ': ' + n.text.toLowerCase()), btn('Go', goNext, 'ghost sm')));
    return [
      h('div', { class: 'pet-todo-add' }, text, date, btn('Add', add, 'pri sm', 'plus')),
      open.length ? h('ul', { class: 'pet-tds' }, open.map(row)) : h('p', { class: 'small muted' }, 'No to-dos yet. Add homework, a paper to read or a lecture to watch, with a date if it has one, and I will remind you when you open the room.'),
      done.length ? h('details', { class: 'pet-done' }, h('summary', null, 'Done (' + done.length + ')'), h('ul', { class: 'pet-tds' }, done.map(row))) : null,
      auto.length ? h('div', { class: 'pet-auto' }, h('strong', null, 'From your progress'), h('ul', null, auto)) : null];
  };

  /* play */
  let game = null;
  const playTab = () => {
    const p = P(), earned = Math.floor(A.xp() / 40), left = Math.max(0, earned - (p.used || 0));
    const nameIn = h('input', { type: 'text', value: nameOf(), maxlength: 24, 'aria-label': 'Name of your cup of matcha' });
    const saveName = () => { const v = nameIn.value.trim(); if (v) { p.name = v; keep(); label(); paint(); say('I like it. Call me ' + v + '.', { force: true }); } };
    nameIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') saveName(); });
    const arena = h('div', { class: 'pet-arena', 'aria-label': 'Catch the star game' });
    return [
      h('div', { class: 'pet-acts' },
        btn('Pat', () => { p.pets = (p.pets || 0) + 1; keep(); mood('happy', 1600); hearts(3); hop(); paint(); }, 'sm', 'heart'),
        btn(left ? 'Give a mochi (' + left + ')' : 'No mochi yet', () => { if (!left) return; p.used = (p.used || 0) + 1; keep(); mood('happy', 2000); hearts(5); hop(); paint(); }, 'sm', 'star'),
        btn(root.classList.contains('is-sleep') ? 'Wake up' : 'Nap', () => { if (root.classList.contains('is-sleep')) { delete root.dataset.nap; mood(''); } else { root.dataset.nap = '1'; mood('sleep'); } paint(); }, 'ghost sm', 'moon')),
      h('p', { class: 'small muted' }, 'Every 40 points you earn make one mochi, the sweet that goes with matcha. ' + plural(p.pets || 0, 'pat', 'pats') + ' so far.'),
      h('div', { class: 'pet-acts' }, btn('Follow my pointer', () => { close(); chase(12000); }, 'sm', 'rocket')),
      h('p', { class: 'small muted' }, 'You can also pick ' + nameOf() + ' up: drag, and let go anywhere. Not a drop spills.'),
      h('div', { class: 'pet-game' }, h('strong', null, 'Catch the star'), h('span', { class: 'small muted' }, ' Ten seconds. Click the star as often as you can.'), arena, btn('Start', () => startGame(arena), 'sm', 'play')),
      h('div', { class: 'pet-set' },
        h('label', null, 'Name ', nameIn), btn('Save', saveName, 'ghost sm'),
        h('label', { class: 'pet-chk' }, h('input', { type: 'checkbox', checked: p.roam !== false, disabled: A.still(), onchange: (e) => { p.roam = e.currentTarget.checked; keep(); if (!p.roam) halt(); else schedule(2000); } }), ' Let ' + nameOf() + ' wander around' + (A.still() ? ' (off while your device asks for less motion)' : '')),
        h('label', { class: 'pet-chk' }, h('input', { type: 'checkbox', checked: p.place === 'room', onchange: (e) => { p.place = e.currentTarget.checked ? 'room' : 'bar'; keep(); close(); ground(); M.x = clampX(M.x); setPos(); schedule(1500); } }), ' Give ' + nameOf() + ' the whole room: a walk along the bottom of the page, and now and then a seat on what you are reading'),
        h('label', { class: 'pet-chk' }, h('input', { type: 'checkbox', checked: !!p.quiet, onchange: (e) => { p.quiet = e.currentTarget.checked; keep(); } }), ' Quiet: no speech bubbles'),
        btn('Hide ' + nameOf(), () => { p.small = true; keep(); halt(); close(); place(); }, 'ghost sm', 'minus'))];
  };
  const startGame = (arena) => {
    if (game) return; let score = 0, left = 10; const star = h('button', { type: 'button', class: 'pet-star', 'aria-label': 'Star' }, '★'), info = h('span', { class: 'pet-gi' });
    arena.replaceChildren(star, info);
    const move = () => { star.style.left = (6 + Math.random() * 82) + '%'; star.style.top = (8 + Math.random() * 70) + '%'; };
    star.addEventListener('click', () => { score++; move(); info.textContent = score + ' caught, ' + left + ' s left'; });
    move(); info.textContent = '0 caught, 10 s left';
    game = setInterval(() => { left--; info.textContent = score + ' caught, ' + left + ' s left'; if (left % 2 === 0) move(); if (left <= 0) { clearInterval(game); game = null; star.remove(); const best = Math.max(score, P().best || 0); if (best > (P().best || 0)) { P().best = best; keep(); } info.textContent = score + ' caught. Best so far: ' + best + '.'; mood('happy', 1800); hearts(Math.min(6, 2 + Math.floor(score / 3))); } }, 1000);
  };

  /* ---------- reactions to what you do ---------- */
  const unitOf = (id) => A.units.find((u) => u.id === id);
  const react = (key) => {
    let m;
    if ((m = key.match(/^r\.([a-z]+)\.\d+$/))) {
      const u = unitOf(m[1]); if (!u) return;
      const st = A.unitStats(u);
      if (st.counts.read === st.counts.sections) { mood('happy', 1800); hop(); say('Every section of chapter ' + u.n + ' is read. The answer to the opening question is at the bottom of the page.', { gap: 0 }); }
      else say(pick(['One more section read. Small steps add up.', 'Section done. ' + (st.counts.sections - st.counts.read) + ' to go in this chapter.', 'Nice. If something felt shaky, flag it in the key ideas and we will review it together.']));
    } else if ((m = key.match(/^q\.([a-z]+)$/))) { const u = unitOf(m[1]); mood('happy', 1800); hearts(4); hop(); say('Quiz passed' + (u ? ' for chapter ' + u.n : '') + '. That stage is locked in.', { gap: 0 }); }
    else if (/^t\./.test(key)) { mood('happy', 1400); hop(); say(pick(['Exercise solved. Code that runs is understanding you can check.', 'Solved! The tests agree with you.']), { gap: 10000 }); }
    else if (/^m\./.test(key)) say(pick(['Mission complete.', 'Another mission done. Playing with a model is a great way to learn it.']));
    else if (/^d\./.test(key)) say('You stepped through a whole derivation. That is the hard part done.', { gap: 15000 });
  };
  const wrapMark = () => { const orig = A.mark; A.mark = function (key) { const r = orig.apply(this, arguments); if (r) setTimeout(() => react(String(key)), 350); return r; }; };
  let ticks = 0;
  const onMark = (id, v) => {
    if (String(id).startsWith('w:')) { if (v) say(pick(['Marked as watched.', 'Watched. Try the matching section again while it is fresh.']), { gap: 30000 }); return; }
    if (v === 'f') say(pick(['Flagged. I will bring it back when you open Review.', 'Got it, that one goes on the review pile.']), { gap: 25000 });
    else if (v === 'c') { ticks++; if (ticks % 5 === 0) { mood('happy', 1400); hop(); say(plural(ticks, 'idea', 'ideas') + ' ticked this visit. Confidence you can measure.', { gap: 0 }); } }
  };

  /* ---------- sleep when idle, wake on activity ---------- */
  let idle = 0;
  const wake = () => { idle = 0; if (root.classList.contains('is-sleep') && !root.dataset.nap) mood(''); };
  const tickIdle = () => { idle++; if (idle >= 4 && panel.hidden && !M.drag && !M.chaseUntil) mood('sleep'); };


  /* ---------- moving around: wander along the bottom, walk to you, chase the pointer, get picked up and dropped ---------- */
  const M = { x: 14, y: 0, vx: 0, vy: 0, dir: 1, mode: 'sit', target: 0, raf: 0, t0: 0, timer: 0, chaseUntil: 0, px: null, py: null, lastPtr: 0, dropped: 0, pounced: 0, drag: null };
  const cupW = () => cupBtn.offsetWidth || 84;
  // Where the cup lives. By default in the lower corner of the chapter bar, where it never covers what you read.
  // With "the whole room" chosen, or when the bar is hidden, it walks along the bottom of the page.
  const barW = () => (A.shell && A.shell.inset ? A.shell.inset() : 0);
  const inBar = () => P().place !== 'room' && barW() > 0;
  // The cup is a small round button when you hid it, on a phone, and when the chapter bar is folded and has no room for it.
  const isSmall = () => !!P().small || tiny() || (inBar() && barW() < 200);
  const maxX = () => (inBar() ? Math.max(6, barW() - cupW() - 6) : Math.max(8, innerWidth - cupW() - 8));
  const minX = () => (inBar() ? 6 : barW() + 8);
  const ground = () => { const f = inBar() ? document.querySelector('.side-foot') : null; root.style.bottom = f ? Math.max(0, f.offsetHeight - 4) + 'px' : ''; root.classList.toggle('in-bar', !!f); const had = document.body.classList.contains('pet-bar'); document.body.classList.toggle('pet-bar', !!f); if (had !== !!f && A.shell && A.shell.mark) A.shell.mark(); };
  const clampX = (x) => Math.max(minX(), Math.min(maxX(), x));
  const placeFloat = () => {
    const cx = M.x + cupW() / 2, top = M.y;
    [panel, bubble].forEach((e) => {
      if (e.hidden) return;
      const w = e.offsetWidth || 300, left = Math.max(inBar() ? 8 : minX(), Math.min(innerWidth - w - 8, cx - 46));
      e.style.left = left + 'px'; e.style.transform = top ? 'translateY(' + top.toFixed(1) + 'px)' : '';
      e.classList.toggle('tail-right', cx > left + w * 0.6);
    });
  };
  const setPos = () => { cupBtn.style.transform = 'translate3d(' + M.x.toFixed(1) + 'px,' + M.y.toFixed(1) + 'px,0)'; placeFloat(); };
  const pose = (m) => { M.mode = m; cupBtn.classList.toggle('walk', m === 'walk' || m === 'run'); cupBtn.classList.toggle('run', m === 'run'); cupBtn.classList.toggle('held', m === 'drag' || m === 'fall'); };
  const face = (d) => { M.dir = d; cupBtn.classList.toggle('left', d < 0); };
  const saveX = () => { try { localStorage.setItem('stat940-pet-x', String((M.x / maxX()).toFixed(4))); } catch (e) { /* private mode */ } };
  const roams = () => P().roam !== false && !A.still();
  const schedule = (ms) => { clearTimeout(M.timer); if (!roams() || isSmall()) return; M.timer = setTimeout(wander, ms == null ? 6000 + Math.random() * 15000 : ms); };
  const halt = () => { cancelAnimationFrame(M.raf); M.chaseUntil = 0; if (M.mode !== 'sit') { pose('sit'); saveX(); } schedule(); };
  const go = () => { cancelAnimationFrame(M.raf); M.t0 = 0; M.raf = requestAnimationFrame(step); };
  const wander = () => {
    const busy = !panel.hidden || !bubble.hidden || root.classList.contains('is-sleep') || document.hidden || M.mode !== 'sit' || !roams() || isSmall();
    if (busy) { schedule(); return; }
    let tx = M.x;
    if (M.px != null && now() - M.lastPtr < 8000 && Math.random() < 0.35) tx = M.px - cupW() / 2 + (M.px > M.x ? -60 : 60);   // come over to where you are
    else for (let k = 0; k < 8; k++) { tx = minX() + Math.random() * (maxX() - minX()); if (Math.abs(tx - M.x) > 140) break; }
    M.target = clampX(tx);
    if (Math.abs(M.target - M.x) < 20) { schedule(); return; }
    pose('walk'); go();
  };
  A.petWalkTo = (x) => { if (A.still() || isSmall()) return; M.target = clampX(x); pose('walk'); go(); };
  const chase = A.petChase = (ms) => { if (A.still() || isSmall()) return; mood(''); hideBubble(); M.chaseUntil = now() + (ms || 12000); pose('run'); go(); };
  const step = (ts) => {
    const dt = Math.min(0.05, M.t0 ? (ts - M.t0) / 1000 : 0.016); M.t0 = ts;
    if (M.mode === 'walk' || M.mode === 'run') {
      let tx = M.target;
      if (M.chaseUntil) {
        if (now() > M.chaseUntil) { M.chaseUntil = 0; pose('sit'); saveX(); say(pick(['That was fun.', 'Caught you. Twice, probably.', 'Phew, I am all froth now. Back to studying?']), { gap: 0 }); schedule(); return; }
        tx = M.px == null ? M.x : clampX(M.px - cupW() / 2);
      }
      const dx = tx - M.x, sp = M.mode === 'run' ? 190 : (innerWidth < 600 ? 40 : 56);
      if (Math.abs(dx) < 3) {
        if (!M.chaseUntil) { pose('sit'); saveX(); schedule(); return; }
        if (now() - M.pounced > 900) { M.pounced = now(); cupBtn.classList.remove('walk', 'run'); hop(); hearts(1); setTimeout(() => { if (M.chaseUntil) pose('run'); }, 420); }
      } else { if (Math.abs(dx) > 6) face(dx > 0 ? 1 : -1); M.x += Math.sign(dx) * Math.min(Math.abs(dx), sp * dt); setPos(); }
    } else if (M.mode === 'fall') {
      M.vy += 2400 * dt; M.y = Math.min(0, M.y + M.vy * dt); M.x = clampX(M.x + M.vx * dt); M.vx *= Math.pow(0.2, dt); setPos();
      if (M.y >= 0) { M.y = 0; setPos(); pose('sit'); cupBtn.classList.add('land'); setTimeout(() => cupBtn.classList.remove('land'), 560); saveX(); say(pick(['Not a drop spilled.', 'Whee!', 'A soft landing. Thank you.']), { gap: 20000 }); schedule(); return; }
    } else return;
    M.raf = requestAnimationFrame(step);
  };
  // pick the cup up and drop it anywhere along the bottom
  cupBtn.addEventListener('pointerdown', (e) => { if (e.button !== 0 || A.still()) return; M.drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, ox: M.x, oy: M.y, moved: false, lx: e.clientX, lt: performance.now(), vx: 0 }; });
  window.addEventListener('pointermove', (e) => {
    M.px = e.clientX; M.py = e.clientY; M.lastPtr = now();
    const d = M.drag; if (!d || e.pointerId !== d.id) { look(); return; }
    if (!d.moved && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > 6) { d.moved = true; cancelAnimationFrame(M.raf); M.chaseUntil = 0; close(); hideBubble(); clearTimeout(M.timer); mood(''); pose('drag'); try { cupBtn.setPointerCapture(e.pointerId); } catch (er) { /* gone */ } }
    if (!d.moved) return;
    const t = performance.now(); d.vx = 0.7 * d.vx + 0.3 * ((e.clientX - d.lx) / Math.max(1, t - d.lt) * 1000); d.lx = e.clientX; d.lt = t;
    M.x = clampX(d.ox + e.clientX - d.sx); M.y = Math.min(0, Math.max(-(innerHeight - cupW() - 20), d.oy + e.clientY - d.sy));
    cupBtn.style.setProperty('--tilt', Math.max(-20, Math.min(20, -d.vx / 40)).toFixed(1) + 'deg'); setPos();
  }, { passive: true });
  const drop = (e) => { const d = M.drag; if (!d || e.pointerId !== d.id) return; M.drag = null; if (!d.moved) return; M.dropped = now(); cupBtn.style.setProperty('--tilt', '0deg'); M.vx = Math.max(-900, Math.min(900, d.vx * 0.6)); M.vy = 0; pose('fall'); go(); };
  window.addEventListener('pointerup', drop); window.addEventListener('pointercancel', drop);
  // the eyes follow your pointer while the cup sits
  let lookQ = 0;
  const look = () => { if (lookQ) return; lookQ = requestAnimationFrame(() => { lookQ = 0; if (M.mode !== 'sit' || M.px == null) return; const r = cupBtn.getBoundingClientRect(); if (!r.width) return; const dx = M.px - (r.left + r.width / 2), dy = M.py - (r.top + r.height * 0.59), n = Math.hypot(dx, dy) || 1, k = Math.min(1, n / 160); const g = cupBtn.querySelector('.m-look'); if (g) g.setAttribute('transform', 'translate(' + (2.4 * k * dx / n).toFixed(2) + ' ' + (1.6 * k * dy / n).toFixed(2) + ')'); }); };
  window.addEventListener('resize', () => { ground(); place(); M.x = clampX(M.x); setPos(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(M.raf); if (M.mode === 'walk') pose('sit'); } else schedule(); });

  /* ---------- placement and start ---------- */
  const place = () => { const p = P(), sm = isSmall(); cupBtn.hidden = sm; mini.hidden = !sm; if (p.small) { hideBubble(); close(); } };
  cupBtn.addEventListener('click', () => { if (now() - M.dropped < 350) return; if (panel.hidden) open(); else close(); });
  cupBtn.addEventListener('dblclick', (e) => { e.preventDefault(); mood('happy', 1400); hearts(3); });
  mini.addEventListener('click', () => { if (P().small && !tiny()) { P().small = false; keep(); place(); } if (panel.hidden) open(); else close(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden) { close(); cupBtn.focus(); } });
  document.addEventListener('pointerdown', (e) => { wake(); if (!panel.hidden && !root.contains(e.target)) close(); }, true);
  ['keydown', 'scroll', 'pointermove'].forEach((ev) => window.addEventListener(ev, wake, { passive: true }));

  const greet = () => {
    const p = P(), k = dayKey(), due = dueTodos(), c = counts();
    if (fresh) { fresh = false; p.greeted = k; A.save(); say('Hi, I am ' + nameOf() + '. I am a cup of matcha, and I keep you company from now on. Click me any time for your progress, to-dos and a quick review.', { force: !p.quiet }); return; }
    if (due.length) { say(due.length === 1 ? 'Reminder: "' + due[0].text + '" is ' + (dueText(due[0].due) === 'overdue' ? 'overdue.' : 'due today.') : 'Reminder: ' + plural(due.length, 'to-do is', 'to-dos are') + ' due.', { force: !p.quiet, actions: [['Open to-dos', () => open('todo')]] }); return; }
    if (p.greeted === k) return;
    p.greeted = k; keep();
    if (c.m.f >= 3 && !(p.reviews[k] > 0)) say('Hi, I am ' + nameOf() + '. You have ' + c.m.f + ' flagged ideas. A five-minute review?', { force: !p.quiet, actions: [['Review now', () => open('review')]] });
    else if (A.xp() === 0) say('Hi, I am ' + nameOf() + ', the cup of matcha that keeps you company. Click me any time for your progress, to-dos and a quick review.', { force: !p.quiet });
    else { const n = A.nextUp(); say('Welcome back. ' + (n ? 'Next up is chapter ' + n.unit.n + '.' : ''), { force: !p.quiet, actions: n ? [['Go there', goNext]] : null }); }
  };

  const start = () => {
    document.body.append(root); label(); place(); wrapMark();
    try { const f = parseFloat(localStorage.getItem('stat940-pet-x') || localStorage.getItem('stat940-cat-x')); if (f >= 0 && f <= 1) M.x = f * maxX(); } catch (e) { /* private mode */ }
    ground(); M.x = clampX(M.x); setPos(); schedule(9000);
    A.onMarks && A.onMarks(onMark);
    setInterval(tickIdle, 60000);
    setTimeout(greet, 1800);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
