/* Pages: a chapter and its six stages, practice, the code lab, the playground and the library.
   The room itself (the home page) is in room.js; the lecture player, slides and course exercises are in extras.js. */
(() => {
  'use strict';
  const A = window.App, h = A.h, ic = A.ic, btn = A.btn, P = window.Plot, D = window.Demos, V = A.views, S = () => A.S();
  const pct = (v) => Math.round(v * 100) + '%';
  const page = A.page = (cls, ...kids) => h('div', { class: 'page ' + (cls || '') }, kids);
  const STAGES = A.STAGE_INFO = [['watch', 'Watch', 'eye'], ['learn', 'Read', 'book'], ['play', 'Play', 'play'], ['code', 'Code', 'code'], ['quiz', 'Quiz', 'target'], ['ex', 'Exercises', 'pencil']];
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, at, ...kids) => { const e = document.createElementNS(NS, tag); for (const k in at || {}) if (at[k] != null) e.setAttribute(k, at[k]); kids.flat(Infinity).forEach((c) => { if (c != null) e.append(c); }); return e; };
  A.svgEl = el;
  A.worldOf = (u) => A.worlds.find((w) => w.id === u.world);

  /* ---------- the cup: every chapter is a cup on the shelf, and it fills as the chapter is learned ---------- */
  let cupN = 0;
  const cup = A.cup = (u, size, st) => {
    st = st || A.unitStats(u);
    const m = A.clamp(st.mastery, 0, 1), id = 'cup' + (++cupN), w = A.worldOf(u), full = m >= 0.995;
    const top = 60 - 34 * m; // liquid surface, in the cup's own units (rim at 26, base at 60)
    const s = el('svg', { viewBox: '0 0 72 72', class: 'cup c-' + (w ? w.color : 'coral') + (st.started ? ' on' : '') + (full ? ' full' : ''), width: size, height: size, role: 'img', 'aria-label': 'Chapter ' + u.n + ', ' + pct(m) + ' learned' });
    s.append(
      el('defs', null, el('clipPath', { id }, el('path', { d: 'M17 26 H51 L48 56 Q47.5 61 42 61 H26 Q20.5 61 20 56 Z' }))),
      el('ellipse', { cx: 34, cy: 64.5, rx: 22, ry: 3.2, class: 'cup-shadow' }),
      el('path', { d: 'M50 33 h5 a7.5 7.5 0 0 1 0 15 h-6.6', class: 'cup-handle' }),
      el('path', { d: 'M15 24 H53 L49.6 57 Q49 63 42.5 63 H25.5 Q19 63 18.4 57 Z', class: 'cup-body' }),
      el('g', { 'clip-path': 'url(#' + id + ')' }, el('rect', { x: 14, y: top, width: 42, height: 62 - top, class: 'cup-drink' }), m > 0.02 ? el('ellipse', { cx: 34, cy: top, rx: 18, ry: 2.2, class: 'cup-foam' }) : null),
      el('path', { d: 'M15 24 H53', class: 'cup-rim' }),
      el('text', { x: 34, y: 48.5, class: 'cup-n' }, String(u.n)));
    if (full) s.append(el('path', { d: 'M27 18 q-3 -4 0 -7 q3 -3 0 -7 M35 18 q-3 -4 0 -7 q3 -3 0 -7 M43 18 q-3 -4 0 -7 q3 -3 0 -7', class: 'cup-steam' }));
    return s;
  };
  A.station = (u, st, big) => { const s = cup(u, big ? 64 : 34, st); s.classList.add('station'); return s; };
  A.planet = (u, size) => cup(u, size || 46);
  const pips = A.pips = (st) => h('span', { class: 'pips', role: 'img', 'aria-label': ['learn', 'play', 'code', 'quiz'].map((k) => k + ' ' + (st.parts[k] == null ? 'none' : pct(st.parts[k]))).join(', ') }, ['learn', 'play', 'code', 'quiz'].map((k) => { const v = st.parts[k]; return h('i', { class: v == null ? 'na' : '', title: k + (v == null ? '' : ': ' + pct(v)) }, h('b', { style: { width: pct(v || 0) } })); }));
  A.unitRow = (u) => { const st = A.unitStats(u); return h('a', { class: 'unitrow', href: '#u-' + u.id }, cup(u, 46, st), h('span', { class: 'unitrow-t' }, h('strong', null, u.n + '. ' + u.title), h('span', null, A.inline(u.blurb))), h('span', { class: 'unitrow-m' }, pips(st), h('b', null, pct(st.mastery)))); };
  const ring = A.ring = (v, size) => { const r = size / 2 - 7, c = 2 * Math.PI * r, s = P.svg(size, size, pct(v) + ' complete'); s.classList.add('ring'); s.append(P.el('circle', { cx: size / 2, cy: size / 2, r, class: 'ring-bg' }), P.el('circle', { cx: size / 2, cy: size / 2, r, class: 'ring-fg', stroke: A.viridis(0.25 + 0.75 * v), 'stroke-dasharray': (c * v).toFixed(1) + ' ' + c.toFixed(1), transform: 'rotate(-90 ' + size / 2 + ' ' + size / 2 + ')' })); return s; };

  const stageDone = (u, st, k) => (k === 'watch' ? st.counts.watched : k === 'ex' ? st.counts.exAll > 0 && st.counts.ex >= Math.min(3, st.counts.exAll) : k === 'quiz' ? (st.parts.quiz || 0) >= 0.8 : (st.parts[k] || 0) >= 1);
  const stageNote = (u, st, k) => (k === 'watch' ? (st.counts.watched ? 'watched' : u.lec.dur) : k === 'learn' ? st.counts.read + '/' + st.counts.sections : k === 'play' ? st.counts.missions + '/' + st.counts.missionsAll : k === 'code' ? st.counts.tasks + '/' + st.counts.tasksAll : k === 'quiz' ? (st.counts.best ? st.counts.best + '%' : 'not taken') : st.counts.ex + '/' + st.counts.exAll);
  const stageHas = (u, st, k) => (k === 'play' ? u.demos.length > 0 : k === 'code' ? u.tasks.length + u.py.length > 0 : k === 'ex' ? st.counts.exAll > 0 : true);
  const stageLine = A.stageLine = (u, cur) => { const st = A.unitStats(u); return h('nav', { class: 'stages', 'aria-label': 'Pages of this chapter' }, STAGES.map((s) => (stageHas(u, st, s[0]) ? h('a', { href: '#u-' + u.id + (s[0] === 'learn' ? '' : '-' + s[0]), class: 'stage' + (cur === s[0] ? ' cur' : '') + (stageDone(u, st, s[0]) ? ' done' : ''), 'aria-current': cur === s[0] ? 'page' : null }, ic(stageDone(u, st, s[0]) ? 'check' : s[2]), h('span', null, s[1]), h('small', null, stageNote(u, st, s[0]))) : null))); };

  /* ---------- the blocks a section of notes is made of ---------- */
  const CALL = { key: ['Key point', 'star'], why: ['Intuition', 'bulb'], trap: ['Common mistake', 'x'], phys: ['Connection', 'sigma'], ex: ['Example', 'eye'] };
  const blocks = A.blocks = (list, u) => (list || []).map((b) => block(b, u));
  function block(b, u) {
    if (b.t === 'p') return A.p(b.s);
    if (CALL[b.t]) return h('div', { class: 'callout ' + b.t }, h('div', { class: 'callout-h' }, ic(CALL[b.t][1]), b.t === 'ex' ? ['Example: ', A.inline(b.title)] : CALL[b.t][0]), A.p(b.s));
    if (b.t === 'keys') return h('div', { class: 'callout key keylist' }, h('div', { class: 'callout-h' }, ic('star'), 'The chapter in five lines'), h('ul', null, b.items.map((s) => h('li', null, A.inline(s)))));
    if (b.t === 'note') return h('div', { class: 'callout why' }, h('div', { class: 'callout-h' }, ic('bulb'), A.inline(b.title)), blocks(b.blocks, u));
    if (b.t === 'formula') {
      const it = A.keyById ? A.keyById(b.id) : null;
      return h('figure', { class: 'formula-card', id: 'f-' + b.id.replace(/:/g, '-') }, h('figcaption', null, ic('sigma'), h('span', null, A.inline(b.name)), it && A.markButtons ? A.markButtons(it) : null), A.eq(b.tex), b.s ? h('p', { class: 'where' }, h('b', null, 'Where: '), A.inline(b.s)) : null, window.EqLab && window.EqLab.has(b.id) ? window.EqLab.el(b.id, { now: true }) : null);
    }
    if (b.t === 'algo') return h('div', { class: 'callout algo' }, h('div', { class: 'callout-h' }, ic('steps'), A.inline(b.title)), h('ol', null, b.steps.map((s) => h('li', null, A.inline(s)))));
    if (b.t === 'math') return A.eq(b.s);
    if (b.t === 'code') return h('pre', { class: 'hl codeblock', html: b.lang === 'python' || !b.lang ? A.hl(b.s) : null }, b.lang && b.lang !== 'python' ? b.s : null);
    if (b.t === 'ul' || b.t === 'ol') return h(b.t, null, b.items.map((s) => h('li', null, A.inline(s))));
    if (b.t === 'table') return h('div', { class: 'tablewrap' }, h('table', null, h('thead', null, h('tr', null, b.rows[0].map((c) => h('th', null, A.inline(c))))), h('tbody', null, b.rows.slice(1).map((r) => h('tr', null, r.map((c) => h('td', null, A.inline(c))))))));
    if (b.t === 'fig') { const f = P.figure(b.id); return f ? h('figure', { class: 'fig' }, f, h('figcaption', null, A.inline(b.cap))) : null; }
    if (b.t === 'py') { const p = u.py.find((x) => x.id === b.id); return p ? A.codeCell({ id: p.id, title: p.title, intro: p.intro, src: p.src, kind: 'py' }) : null; }
    if (b.t === 'task') { const t = u.tasks.find((x) => x.id === b.id); return t ? h('a', { class: 'tasklink' + (A.isDone('t.' + t.id) ? ' done' : ''), href: '#u-' + u.id + '-code' }, ic(A.isDone('t.' + t.id) ? 'check' : 'pencil'), h('span', null, h('b', null, (t.lab ? 'Coding lab: ' : 'Coding exercise: ') + t.title), h('span', null, A.isDone('t.' + t.id) ? 'Solved. Open the Code page to revisit it.' : (t.minutes ? 'About ' + t.minutes + ' minutes with numpy. ' : '') + 'Open the Code page to work on it.'))) : null; }
    if (b.t === 'demo') { const d = D.get(b.id); if (!d) return null; const slot = h('div', { class: 'demoslot' }); slot.append(h('button', { type: 'button', class: 'demolaunch', onclick: () => slot.replaceChildren(D.mount(b.id)) }, ic('play'), h('span', null, h('b', null, 'Interactive: ' + d.title), h('span', { class: 'clamp2' }, A.inline(d.blurb))), h('span', { class: 'btn pri' }, 'Open here'))); return slot; }
    if (b.t === 'derive') { const d = u.derive.find((x) => x.id === b.id); if (!d) return null; const slot = h('div', { class: 'deriveslot' }); slot.append(h('button', { type: 'button', class: 'demolaunch', onclick: () => slot.replaceChildren(A.derivation(d)) }, ic('steps'), h('span', null, h('b', null, 'Derivation: ', A.inline(d.title)), h('span', null, d.steps.length + ' steps, one at a time')), h('span', { class: 'btn' }, A.isDone('d.' + d.id) ? 'Step through again' : 'Step through'))); return slot; }
    return null;
  }

  /* ---------- Read: the notes of a chapter ---------- */
  function learn(u) {
    const toc = h('ol', { class: 'toc' });
    const paintToc = () => toc.replaceChildren(...u.notes.map((s, i) => h('li', { class: A.isDone('r.' + u.id + '.' + i) ? 'done' : '' }, h('a', { href: '#u-' + u.id, onclick: (e) => { e.preventDefault(); const t = document.getElementById('sec-' + i); if (t) t.scrollIntoView({ behavior: A.still() ? 'auto' : 'smooth', block: 'start' }); } }, ic(A.isDone('r.' + u.id + '.' + i) ? 'check' : 'right'), A.inline(s.h)))));
    const secs = u.notes.map((s, i) => {
      const key = 'r.' + u.id + '.' + i, foot = h('div', { class: 'secfoot' });
      const paintFoot = () => foot.replaceChildren(A.isDone(key) ? h('span', { class: 'pass' }, ic('check'), 'Section read') : btn('Mark this section as read', (e) => { A.mark(key, 5, 'read', e.currentTarget); paintFoot(); paintToc(); head(); const dc = document.querySelector('.sec.decode'); if (dc) dc.dispatchEvent(new Event('decode')); }, '', 'check'));
      paintFoot();
      return h('section', { class: 'sec', id: 'sec-' + i }, h('h2', null, A.inline(s.h)), blocks(s.blocks, u), foot);
    });
    paintToc();
    const rail = h('aside', { class: 'rail' },
      h('div', { class: 'railbox' }, h('strong', null, 'On this page'), toc),
      h('div', { class: 'railbox' }, h('strong', null, 'Definitions'), h('div', { class: 'termlist' }, u.terms.map((t) => h('button', { type: 'button', class: 'termlink', onclick: () => A.termPop(t.k) }, t.k)))),
      u.derive.length ? h('div', { class: 'railbox' }, h('strong', null, 'Derivations'), u.derive.map((d) => h('a', { class: 'raillink', href: '#d-' + d.id }, ic(A.isDone('d.' + d.id) ? 'check' : 'steps'), h('span', null, A.inline(d.title))))) : null,
      A.watchRail ? A.watchRail(u) : null);
    const extras = h('section', { class: 'sec extras' }, h('h2', null, 'Your notes'), A.myNotes(u));
    const tut = h('section', { class: 'sec extras', hidden: !A.askTutor }, h('h2', null, 'Ask the tutor'), A.tutorBox(u));
    A.onTutor = () => { tut.hidden = false; };
    // the question that opens the chapter, and its answer once every section has been read
    const signal = u.signal ? h('div', { class: 'signal' }, h('div', { class: 'signal-ic', 'aria-hidden': 'true' }, ic('bulb')), h('div', null, h('p', { class: 'signal-k' }, 'A question to keep in mind'), h('p', { class: 'signal-q' }, A.inline(u.signal)), h('p', { class: 'small muted' }, 'The answer is waiting at the end of the notes.'))) : null;
    const decode = h('section', { class: 'sec decode' });
    const paintDecode = () => { if (!u.reveal) return; const all = u.notes.every((s2, i) => A.isDone('r.' + u.id + '.' + i)); decode.replaceChildren(h('h2', null, ic('compass'), 'The answer to the opening question'), ...(all || decode.dataset.peek ? [h('p', { class: 'signal-q' }, A.inline(u.signal)), A.p(u.reveal, 'reveal')] : [h('p', { class: 'muted' }, 'Mark every section as read and the answer appears here.'), btn('Show it now', () => { decode.dataset.peek = '1'; paintDecode(); }, 'ghost sm', 'eye')])); };
    paintDecode(); decode.addEventListener('decode', paintDecode);
    const board = u.board ? h('div', { class: 'callout board-note' }, h('div', { class: 'callout-h' }, ic('pencil'), 'Written on the board in the lecture'), A.p(u.board), h('p', { class: 'small muted' }, 'These parts are not in the slides. The notes below write them out in full.')) : null;
    const further = u.read && u.read.length ? h('section', { class: 'sec further' }, h('h2', null, ic('lib'), 'Go further'), h('ul', null, u.read.map((r) => h('li', null, A.inline(r)))), h('p', { class: 'small' }, h('a', { href: '#u-' + u.id + '-watch' }, 'The lecture, its slides and the textbook sections are on the Watch page.'))) : null;
    const next = h('div', { class: 'nextsteps' }, h('strong', null, 'When the notes feel clear'), h('div', { class: 'ctl' }, u.demos.length ? h('a', { class: 'btn', href: '#u-' + u.id + '-play' }, ic('play'), 'Play with it') : null, u.tasks.length ? h('a', { class: 'btn', href: '#u-' + u.id + '-code' }, ic('code'), 'Code it') : null, h('a', { class: 'btn pri', href: '#u-' + u.id + '-quiz' }, ic('target'), 'Take the quiz')));
    return h('div', { class: 'learn' }, h('article', { class: 'notes' }, signal, u.goals.length ? h('div', { class: 'goals' }, h('strong', null, 'After this chapter you can'), h('ul', null, u.goals.map((g) => h('li', null, A.inline(g))))) : null, blocks(u.pre, u), board, A.keyPanel ? A.keyPanel(u) : null, secs, u.reveal ? decode : null, next, further, extras, tut), rail);
  }
  let head = () => {};
  A.repaintHead = () => head();

  V.unit = (id, stage) => {
    const u = A.unit(id); if (!u) return V.room();
    const i = A.units.indexOf(u), prev = A.units[i - 1], nextU = A.units[i + 1], w = A.worldOf(u), top = h('div', { class: 'uhead-stages' });
    head = () => { top.replaceChildren(stageLine(u, stage)); if (A.shell) A.shell.paintSide(); };
    top.replaceChildren(stageLine(u, stage));
    let body;
    if (stage === 'watch') body = A.watchStage(u, head);
    else if (stage === 'play') body = h('div', { class: 'stagebody' }, u.demos.length ? u.demos.map((d) => D.mount(d)) : h('p', { class: 'muted' }, 'This chapter has no interactive board.'));
    else if (stage === 'code') body = codeStage(u);
    else if (stage === 'quiz') body = quizStage(u);
    else if (stage === 'ex') body = A.exStage(u, head);
    else body = learn(u);
    return page('wide unit w-' + (w ? w.color : ''),
      h('header', { class: 'uhead' }, h('div', { class: 'uhead-top' }, cup(u, 112), h('div', null, h('p', { class: 'crumbs' }, h('a', { href: '#room' }, 'Room'), ' / ', w.name), h('h1', null, h('span', { class: 'uhead-n' }, 'Chapter ' + u.n), u.title), h('p', { class: 'lead' }, A.inline(u.blurb)), h('p', { class: 'small muted' }, 'About ' + u.time + ' minutes of reading, and a lecture of ' + u.lec.dur + '.', u.needs.length ? [' Builds on ', u.needs.map((nid, k) => { const q = A.unit(nid); return q ? [k ? ', ' : '', h('a', { href: '#u-' + q.id }, 'chapter ' + q.n + ', ' + q.short)] : null; }), '.'] : null))), top),
      body,
      h('nav', { class: 'prevnext' }, prev ? h('a', { href: '#u-' + prev.id }, ic('left'), h('span', null, h('small', null, 'Chapter ' + prev.n), prev.title)) : h('span'), nextU ? h('a', { class: 'next', href: '#u-' + nextU.id }, h('span', null, h('small', null, 'Chapter ' + nextU.n), nextU.title), ic('right')) : h('span')));
  };
  function codeStage(u) {
    const labs = u.tasks.filter((t) => t.lab), rest = u.tasks.filter((t) => !t.lab);
    const cell = (t) => A.codeCell({ id: t.id, title: t.title, src: t.starter, kind: 'task', task: t, onSolved: head });
    return h('div', { class: 'stagebody' }, pyStatus(),
      labs.length ? [h('h2', null, labs.length > 1 ? 'Coding labs' : 'Coding lab'), h('p', { class: 'muted' }, 'A lab is a short program with a few parts left for you. It checks itself: every line that prints PASS is one idea confirmed.'), labs.map(cell)] : null,
      rest.length ? [h('h2', null, 'Exercises'), h('p', { class: 'muted' }, 'Write one function. The checks run against your code and say what is off.'), rest.map(cell)] : null,
      u.py.length ? [h('h2', null, window.Py.available ? 'Run and change' : 'Code and output'), h('p', { class: 'muted' }, 'Finished programs for the ideas of this chapter. Change a number and run them again.'), u.py.map((p) => A.codeCell({ id: p.id, title: p.title, intro: p.intro, src: p.src, kind: 'py' }))] : null,
      !u.tasks.length && !u.py.length ? h('p', { class: 'muted' }, 'This chapter has no coding part. The scratchpad in the code lab is always open.') : null);
  }
  function quizStage(u) {
    const q = S().quiz[u.id] || { best: 0, tries: 0 }, slot = h('div');
    const begin = () => slot.replaceChildren(A.quizRound(A.questionsOf(u), { onEnd: (r) => { const cur = S().quiz[u.id] || { best: 0, tries: 0 }; S().quiz[u.id] = { best: Math.max(cur.best, r.pct), tries: cur.tries + 1, last: Date.now() }; A.save(); if (r.pct >= 80) A.mark('q.' + u.id, 40, null); head(); }, back: ['#u-' + u.id, 'Back to the notes'], note: (r) => (r.pct >= 80 ? 'The quiz of this chapter is complete.' : 'Reach 80% to complete the quiz. A missed question is a pointer, nothing more: the explanations below say where to look.') }));
    slot.append(h('div', { class: 'panel quizintro' }, h('h2', null, 'Quiz: ' + u.title), h('p', null, u.quiz.length + ' questions in random order. Answers in a row multiply the points: two in a row doubles them, four triples them. Score 80% to complete the page.'), h('p', { class: 'muted' }, q.tries ? 'Best so far: ' + q.best + '% in ' + q.tries + (q.tries === 1 ? ' round.' : ' rounds.') : 'Not taken yet.'), h('div', { class: 'ctl' }, btn('Start the round', begin, 'pri big', 'play'), h('span', { class: 'muted small' }, 'Keys 1 to 4 choose an answer.'))));
    return h('div', { class: 'stagebody narrow' }, slot);
  }
  const pyStatus = A.pyStatus = () => {
    const box = h('div', { class: 'pystatus' }), Py = window.Py;
    if (!Py.available) { box.className = 'pystatus off'; box.append(ic('code'), h('span', null, 'This copy was opened as a file, and a browser does not let a file start Python. Open the folder with its launcher (see the README) or use the page on claude.ai: both run Python right here. Until then every exercise can be copied with its checks.')); return box; }
    const paint = () => { const st = Py.state(), i = Py.info(); box.className = 'pystatus ' + st; box.replaceChildren(ic(st === 'ready' ? 'check' : st === 'failed' ? 'x' : 'code'), h('span', null, st === 'ready' ? 'Python ' + i.python + ' with numpy ' + i.numpy + ' is running inside this page. Your code runs in your own browser, not on a server.' + (A.Remote && A.Remote.mode === 'ok' ? ' Drafts are saved with your progress.' : '') : st === 'loading' ? (Py.stage || 'Starting') + '. The first start loads about 30 MB, once.' : st === 'failed' ? 'Python could not start: ' + Py.failure() : 'Python runs inside this page: numpy, and a small matplotlib for plots. It starts the first time you press Run.'), st === 'idle' || st === 'failed' ? btn('Start Python now', () => Py.warm().catch(() => {}), 'sm') : null); };
    const off = Py.watch(paint); A.onLeave(off); paint(); return box;
  };

  /* ---------- practice ---------- */
  const tile = A.tile = (href, icon, title, text, meta) => h('a', { class: 'tile', href }, ic(icon, 'tile-ic'), h('span', null, h('strong', null, title), h('span', null, text)), meta ? h('span', { class: 'tile-meta' }, meta) : null);
  V.practice = () => {
    const all = A.units.flatMap(A.questionsOf), seenUnits = A.units.filter((u) => A.unitStats(u).started).map((u) => u.id), base = seenUnits.length ? all.filter((q) => seenUnits.includes(q.unit)) : all;
    const weak = all.filter((q) => { const s = S().qq[q.id]; return s && s[1] > 0 && s[1] >= s[0]; }), slot = h('div', { id: 'round' });
    const weight = (q) => { const s = S().qq[q.id]; return !s ? 2 : 1 + 3 * s[1] / (s[0] + s[1]); };
    const draw = (pool, n) => { const p = pool.slice(), out = []; while (out.length < n && p.length) { const tot = p.reduce((a, q) => a + weight(q), 0); let r = Math.random() * tot, k = 0; while (k < p.length - 1 && (r -= weight(p[k])) > 0) k++; out.push(p.splice(k, 1)[0]); } return out; };
    const go = (pool, n) => { slot.replaceChildren(A.quizRound(draw(pool, n), { back: ['#practice', 'Back to practice'] })); slot.scrollIntoView({ block: 'start', behavior: A.still() ? 'auto' : 'smooth' }); };
    const due = A.dueCards ? A.dueCards().length : 0;
    return page('',
      h('h1', null, 'Practice'), h('p', { class: 'lead' }, 'Short rounds for the end of a study session. Nothing here is graded: a wrong answer only tells the room what to show you again.'),
      h('div', { class: 'tiles' },
        h('button', { type: 'button', class: 'tile', onclick: () => go(base, 10) }, ic('target', 'tile-ic'), h('span', null, h('strong', null, 'Mixed round'), h('span', null, '10 questions, weighted toward what you have missed or not seen')), h('span', { class: 'tile-meta' }, base.length + ' in the pool')),
        h('button', { type: 'button', class: 'tile', disabled: !weak.length, onclick: () => go(weak, Math.min(10, weak.length)) }, ic('redo', 'tile-ic'), h('span', null, h('strong', null, 'Second look'), h('span', null, 'Only questions you have answered wrong at least as often as right')), h('span', { class: 'tile-meta' }, weak.length ? weak.length + ' questions' : 'none yet')),
        tile('#drills', 'bolt', 'Quick drills', 'Small calculations with fresh numbers every time: output sizes, softmax, discounted returns', (S().golf.drill ? 'best run ' + S().golf.drill : '')),
        tile('#cards', 'cards', 'Flashcards', 'Definitions on a spaced schedule: cards you know come back later', due ? due + ' due' : 'none due'),
        tile('#match', 'grid', 'Term match', 'Pair each term with its definition against the clock', S().golf.match ? 'best ' + S().golf.match + ' s' : ''),
        tile('#golf', 'golf', 'Gradient golf', 'Reach the minimum in as few steps as you can by choosing the learning rate and momentum', ''),
        tile('#exercises', 'pencil', 'Course exercises', 'The 416 exercises written by the Winter 2025 class, with a draw of three for today', A.exSolved() + ' solved')),
      slot,
      h('h2', null, 'Checkpoints'), h('p', { class: 'muted' }, 'One per part of the course. They gate nothing: they are a way to find out that a part is solid.'), h('div', { class: 'tiles' }, A.worlds.map((w) => { const b = S().boss[w.id] || 0; return tile('#boss-' + w.id, 'trophy', w.name, '15 questions from all its chapters, three lives', b ? 'best ' + b + '%' : 'not taken'); })));
  };
  V.boss = (wid) => {
    const w = A.worlds.find((x) => x.id === wid); if (!w) return V.practice();
    const pool = A.unitsOf(w.id).flatMap(A.questionsOf), slot = h('div'), best = S().boss[w.id] || 0;
    const begin = () => slot.replaceChildren(A.quizRound(pool, { size: Math.min(15, pool.length), lives: 3, back: ['#practice', 'Back to practice'], onEnd: (r) => { const first = (S().boss[w.id] || 0) < 80; S().boss[w.id] = Math.max(S().boss[w.id] || 0, r.dead ? Math.min(r.pct, 79) : r.pct); A.save(); if (!r.dead && r.pct >= 80 && first) { A.gain(150, 'boss'); A.cheer(); } }, note: (r) => (r.dead ? 'Three misses end the round. The chapters below show where to look, and the round is here whenever you want another go.' : r.pct >= 80 ? 'Checkpoint passed.' : 'Reach 80% with a life to spare to pass.') }));
    slot.append(h('div', { class: 'panel quizintro' }, h('h2', null, ic('trophy'), 'Checkpoint: ' + w.name), h('p', null, 'Fifteen questions drawn from ' + A.unitsOf(w.id).length + ' chapters. You have three lives: the third miss ends the round. Passing at 80% earns 150 points the first time.'), h('p', { class: 'muted' }, best ? 'Best so far: ' + best + '%.' : 'Not taken yet.'), h('div', { class: 'ctl' }, btn('Start the checkpoint', begin, 'pri big', 'play'))));
    return page('narrow', h('p', { class: 'crumbs' }, h('a', { href: '#practice' }, 'Practice'), ' / Checkpoint'), h('h1', { class: 'sr' }, 'Checkpoint: ' + w.name), slot, h('h2', null, 'Chapters in this part'), h('div', { class: 'unitlist' }, A.unitsOf(w.id).map(A.unitRow)));
  };

  /* ---------- code lab ---------- */
  const SCRATCH = 'import numpy as np\nimport matplotlib.pyplot as plt\n\n# A free cell: try anything. numpy and a small matplotlib.pyplot are available.\nx = np.linspace(-4, 4, 200)\nplt.plot(x, 1 / (1 + np.exp(-x)), label="sigmoid")\nplt.plot(x, np.tanh(x), label="tanh")\nplt.plot(x, np.maximum(0, x), label="rectifier")\nplt.legend()\nplt.show()\nprint(np.round(np.linalg.eigvalsh([[2.0, 1.0], [1.0, 2.0]]), 3))\n';
  V.code = () => {
    const total = A.taskTotal(), solved = A.countDone('t.');
    const filt = { level: 0, open: false, labs: false }, list = h('div', { class: 'tasklist' });
    const paint = () => list.replaceChildren(...A.units.filter((u) => u.tasks.length).map((u) => { const ts = u.tasks.filter((t) => (!filt.level || t.level === filt.level) && (!filt.open || !A.isDone('t.' + t.id)) && (!filt.labs || t.lab)); if (!ts.length) return null; return h('div', { class: 'taskgroup' }, h('h3', null, A.station(u), h('a', { href: '#u-' + u.id + '-code' }, u.n + '. ' + u.title)), ts.map((t) => { const slot = h('div', { class: 'taskslot' }), row = h('button', { type: 'button', class: 'taskrow' + (A.isDone('t.' + t.id) ? ' done' : ''), 'aria-expanded': 'false', onclick: () => { const open = row.getAttribute('aria-expanded') === 'true'; row.setAttribute('aria-expanded', String(!open)); slot.replaceChildren(open ? '' : A.codeCell({ id: t.id, title: t.title, src: t.starter, kind: 'task', task: t, onSolved: () => row.classList.add('done') })); } }, ic(A.isDone('t.' + t.id) ? 'check' : t.lab ? 'code' : 'pencil'), h('span', null, t.title, t.lab ? h('em', { class: 'labtag' }, 'lab, ' + t.minutes + ' min') : null), h('span', { class: 'level' }, [1, 2, 3].map((i) => h('i', { class: i <= t.level ? 'on' : '' }))), ic('down', 'chev')); return [row, slot]; })); }));
    paint();
    return page('',
      h('h1', null, 'Code lab'), h('p', { class: 'lead' }, 'Every method of the course is small enough to build from numpy. Thirteen labs follow the assignment questions, and the shorter exercises each ask for one function with checks.'),
      pyStatus(),
      h('div', { class: 'goalline' }, h('div', { class: 'bar' }, h('i', { style: { width: pct(total ? solved / total : 0) } })), h('span', null, solved + ' of ' + total + ' solved')),
      window.Py.available ? [h('h2', null, 'Scratchpad'), A.codeCell({ id: 'scratch', title: 'Scratchpad', intro: 'Your edits here are kept. Ctrl or Cmd with Enter runs the cell.', src: SCRATCH, kind: 'scratch' })] : null,
      h('h2', null, 'Labs and exercises'),
      D.row(D.select('Difficulty', [['0', 'All'], ['1', 'Warm-up'], ['2', 'Core'], ['3', 'Stretch']], '0', (v) => { filt.level = +v; paint(); }), D.toggle('Unsolved only', false, (v) => { filt.open = v; paint(); }), D.toggle('Labs only', false, (v) => { filt.labs = v; paint(); })),
      list);
  };

  /* ---------- playground ---------- */
  V.play = () => page('',
    h('h1', null, 'Playground'), h('p', { class: 'lead' }, 'Every interactive board in one place. Each has missions: small goals the board checks by itself while you play.'),
    h('div', { class: 'tiles' }, tile('#golf', 'golf', 'Gradient golf', 'Nine loss surfaces. Choose a learning rate and momentum, tee off, and count the steps to the minimum.', Object.keys(S().golf).filter((k) => k[0] === 'h').length ? Object.keys(S().golf).filter((k) => k[0] === 'h').length + ' of 9 holes played' : ''), tile('#drills', 'bolt', 'Quick drills', 'Small calculations with fresh numbers every time', ''), tile('#match', 'grid', 'Term match', 'Pair terms with definitions against the clock', '')),
    A.worlds.map((w) => { const ds = A.unitsOf(w.id).flatMap((u) => u.demos.map((d) => [D.get(d), u])).filter((x) => x[0]); return ds.length ? [h('h2', null, w.name), h('div', { class: 'tiles' }, ds.map(([d, u]) => { const done = d.missions.filter((m) => A.isDone('m.' + d.id + '.' + m.id)).length; return tile('#demo-' + d.id, 'play', d.title, h('span', { class: 'clamp2' }, A.inline(d.blurb)), d.missions.length ? done + ' / ' + d.missions.length + ' missions' : 'Chapter ' + u.n); }))] : null; }));
  V.demo = (id) => (D.get(id) ? page('', h('p', { class: 'crumbs' }, h('a', { href: '#play' }, 'Playground'), ' / Board'), h('h1', { class: 'sr' }, D.get(id).title), D.mount(id, { link: true })) : V.play());

  /* ---------- library: glossary, formula sheet, derivations ---------- */
  V.library = (tab, arg) => {
    tab = tab || 'glossary';
    const tabs = h('div', { class: 'tabs', role: 'tablist' }, [['cheatsheet', 'Cheat sheet', A.keyItems ? A.keyItems.length : 0], ['web', 'Concept web', window.SM.web ? window.SM.web.nodes.length : 0], ['videos', 'Videos', A.watchAll ? A.watchAll.length : 0], ['glossary', 'Glossary', A.terms.length], ['formulas', 'Formula sheet', A.units.reduce((s, u) => s + u.keys.length, 0)], ['plots', 'Plots', window.EqLab ? window.EqLab.ids().filter((id) => !window.EqLab.isAlias(id)).length : 0], ['derivations', 'Derivations', A.units.reduce((s, u) => s + u.derive.length, 0)], ['sky', 'Night sky', (A.starsLit ? A.starsLit() : 0) + '/' + A.terms.length]].map((t) => h('a', { href: '#' + t[0], role: 'tab', 'aria-selected': String(tab === t[0]), class: tab === t[0] ? 'cur' : '' }, t[1], h('small', null, String(t[2])))));
    let body;
    if (tab === 'formulas') body = A.units.filter((u) => u.keys.length).map((u) => h('section', { class: 'fgroup' }, h('h2', null, A.station(u), u.n + '. ' + u.title), h('div', { class: 'formulas' }, u.keys.map((k) => h('button', { type: 'button', class: 'formula', onclick: () => (A.keyPop ? A.keyPop(k.id) : null) }, h('span', { class: 'fname' }, A.inline(k.name)), h('span', { class: 'eq' }, A.tex(k.tex, true)))))));
    else if (tab === 'plots') body = A.plotGallery ? A.plotGallery(arg) : null;
    else if (tab === 'derivations') body = h('div', { class: 'unitlist' }, A.units.flatMap((u) => u.derive.map((d) => h('a', { class: 'unitrow', href: '#d-' + d.id }, A.station(u), h('span', { class: 'unitrow-t' }, h('strong', null, A.inline(d.title)), h('span', { class: 'clamp2' }, d.goal ? A.inline(d.goal) : 'Chapter ' + u.n + ', ' + u.title)), h('span', { class: 'unitrow-m' }, A.isDone('d.' + d.id) ? h('span', { class: 'pass' }, ic('check'), 'done') : h('b', null, d.steps.length + ' steps'))))));
    else {
      const input = h('input', { type: 'search', placeholder: 'Filter ' + A.terms.length + ' definitions', 'aria-label': 'Filter definitions' }), list = h('div');
      const mode = D.select('Order', [['unit', 'By chapter'], ['az', 'A to Z']], 'unit', () => paint());
      const paint = () => {
        const q = input.value.trim().toLowerCase(), hit = A.terms.filter((t) => !q || t.k.toLowerCase().includes(q) || t.d.toLowerCase().includes(q));
        const card = (t) => h('details', { class: 'gterm' }, h('summary', null, h('strong', null, t.k), t.sym ? h('span', { class: 'sym' }, A.tex(t.sym)) : null, h('span', { class: 'gdef' }, A.inline(t.d))), A.termCard(t));
        if (mode.get() === 'az') list.replaceChildren(...hit.slice().sort((a, b) => a.k.localeCompare(b.k)).map(card));
        else list.replaceChildren(...A.units.map((u) => { const ts = hit.filter((t) => t.unit === u.id); return ts.length ? h('section', { class: 'fgroup' }, h('h2', null, A.station(u), u.n + '. ' + u.title), ts.map(card)) : null; }));
        if (!hit.length) list.append(h('p', { class: 'muted' }, 'No definition matches.'));
      };
      input.addEventListener('input', paint); paint();
      const abbr = A.course.abbreviations || [];
      body = [h('div', { class: 'ctl' }, input, mode.el), list, abbr.length ? h('details', { class: 'abbr' }, h('summary', null, 'Abbreviations you will meet in the slides (' + abbr.length + ')'), h('dl', null, abbr.map(([a, full]) => [h('dt', null, a), h('dd', null, full)]))) : null];
    }
    return page('', h('h1', null, 'Library'), h('p', { class: 'lead' }, 'Every key idea on one cheat sheet, the web of how they connect, every definition with its symbol and an example, the equations alone as a formula sheet, a plot to move for each of them, and the derivations one step at a time.'), tabs, body);
  };
  V.derivation = (id) => { const f = A.find('derive', id); return f ? page('narrow', h('p', { class: 'crumbs' }, h('a', { href: '#derivations' }, 'Derivations'), ' / Chapter ' + f.unit.n), h('h1', { class: 'sr' }, A.plain(f.item.title)), A.derivation(f.item, f.unit)) : V.library('derivations'); };
})();
