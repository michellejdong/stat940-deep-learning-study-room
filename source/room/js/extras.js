/* What a deep learning course needs beyond notes: the lecture and its slides (Watch), the class exercises (Exercises),
   and the shelf with the textbook, your files, the assignments and every course link. */
(() => {
  'use strict';
  const A = window.App, h = A.h, ic = A.ic, btn = A.btn, V = A.views, S = () => A.S(), C = A.course, T = A.files, W = A.wiki, D = window.Demos;
  const pct = (v) => Math.round(v * 100) + '%';
  const ext = (href, ...kids) => h('a', { href, target: '_blank', rel: 'noopener noreferrer' }, kids);
  const LV = ['', 'Easy', 'Moderate', 'Hard'], TY = { N: 'written for the class', M: 'adapted from a source', C: 'taken from a source' };

  /* ---------- the textbook's page map ---------- */
  const chapter = (c) => C.book.chapters[c - 1];
  const chapterEnd = (c) => (c < C.book.chapters.length ? C.book.chapters[c].page - 1 : 9999);
  const sectionPage = (c, secs) => { const ch = chapter(c), first = String(secs || '').match(/\d+/), s = first && ch.sections.find((x) => String(x.n) === first[0]); return s ? s.page : ch.page; };
  // A slot that shows one of your PDFs, or what to do when it is not there yet.
  function pdfSlot(src, u) {
    const slot = h('div', { class: 'pdfslot' });
    const paint = () => {
      if (!document.body.contains(slot) && slot.dataset.live) return;
      slot.dataset.live = '1';
      const key = src.book ? 'pdf' : src.key;
      if (T.has(key)) {
        slot.replaceChildren(h('p', { class: 'muted small' }, 'Opening your copy…'));
        T.open(key).then((doc) => { if (!doc) throw new Error('missing'); slot.replaceChildren(T.viewer(doc, src.book ? { book: true, from: sectionPage(src.book, src.secs), to: chapterEnd(src.book), title: 'Chapter ' + src.book + ': ' + chapter(src.book).title } : { title: src.label })); })
          .catch(() => slot.replaceChildren(h('p', { class: 'err' }, 'That file could not be opened as a PDF. Remove it on the shelf and add it again.')));
        return;
      }
      if (src.book) { slot.replaceChildren(h('div', { class: 'panel addfile' }, h('p', null, h('b', null, 'Add your copy of the textbook to read chapter ' + src.book + ' right here. '), 'Choose your PDF of Elements of Deep Learning once. It opens at the sections of this lecture from then on. The site itself contains none of the book.'), h('div', { class: 'ctl' }, T.picker('pdf', 'Choose the PDF', 'pri', paint), ext(C.bookUrl, h('span', { class: 'btn' }, ic('exit'), 'The book at Springer'))), h('p', { class: 'small muted' }, A.ENV.hosted ? 'Kept in this browser and, where your account allows it, with your private copy of this page, so it is there on your other devices. Nobody else sees it unless you share the page.' : 'Your file stays in this browser.'))); return; }
      const open = ext(src.url, h('span', { class: 'btn' }, ic('exit'), 'Open in a new tab'));
      if (A.ENV.frames) slot.replaceChildren(h('div', { class: 'frame' }, h('iframe', { src: src.url + '#view=FitH', title: src.label, loading: 'lazy' })), h('div', { class: 'ctl' }, h('span', { class: 'small muted' }, 'Shown live from the course site, so it needs the internet.'), open, T.picker(src.key, 'Use my own copy', 'ghost sm', paint)));
      else slot.replaceChildren(h('div', { class: 'panel addfile' }, h('p', null, h('b', null, src.label + '. '), 'The page on claude.ai may not show another site inside itself, so the file opens in a new tab. To read it right here, add your own copy: download it from that tab, then choose it below.'), h('div', { class: 'ctl' }, open, T.picker(src.key, 'Add my copy', 'pri', paint), h('a', { class: 'btn ghost', href: '#shelf' }, 'Add many files at once'))));
    };
    paint(); A.onLeave(T.watch(paint));
    return slot;
  }

  /* ---------- Watch: the lecture, its slides and the textbook sections ---------- */
  const poster = (u) => { const el = A.svgEl, s = el('svg', { viewBox: '0 0 640 360', class: 'poster-svg', 'aria-hidden': 'true' }); s.append(el('rect', { width: 640, height: 360, rx: 18, class: 'p-bg' }), el('circle', { cx: 540, cy: 70, r: 120, class: 'p-glow' }), el('circle', { cx: 320, cy: 170, r: 46, class: 'p-play' }), el('path', { d: 'M306 146 L346 170 L306 194 Z', class: 'p-tri' }), el('text', { x: 40, y: 290, class: 'p-k' }, 'Lecture ' + u.n + ', Fall 2023, ' + u.lec.dur), el('text', { x: 40, y: 322, class: 'p-t' }, u.title.length > 46 ? u.title.slice(0, 45) + '…' : u.title)); return s; };
  A.watchStage = (u, head) => {
    const lec = u.lec, url = 'https://www.youtube.com/watch?v=' + lec.vid + '&list=' + C.playlist, key = u.id + ':lecture';
    const player = A.ENV.video
      ? h('div', { class: 'player' }, h('iframe', { src: 'https://www.youtube-nocookie.com/embed/' + lec.vid + '?rel=0', title: 'Lecture ' + u.n + ': ' + u.title, allow: 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share', allowfullscreen: '', referrerpolicy: 'strict-origin-when-cross-origin' }))
      : h('a', { class: 'player poster', href: url, target: '_blank', rel: 'noopener noreferrer', 'aria-label': 'Watch lecture ' + u.n + ' on YouTube, in a new tab' }, poster(u));
    const why = A.ENV.video ? null : h('p', { class: 'small muted' }, A.ENV.hosted ? 'The page on claude.ai is not allowed to hold another site\'s video player, so the lecture opens on YouTube in a new tab. The copy of this room on your computer plays it right here.' : 'A page opened as a file cannot hold the player. Start the room with its launcher and the lecture plays right here.');
    const seenB = h('button', { type: 'button', class: 'btn' });
    const paintSeen = () => { const v = A.isSeen(key); seenB.className = 'btn' + (v ? ' done' : ' pri'); seenB.replaceChildren(ic(v ? 'check' : 'eye'), v ? 'Watched' : 'I watched this lecture'); seenB.setAttribute('aria-pressed', String(v)); };
    seenB.addEventListener('click', () => { const v = !A.isSeen(key); A.setSeen(key, v); if (v) A.mark('w.' + u.id, 10, null, seenB); paintSeen(); head(); });
    paintSeen();
    const srcs = [{ key: 's23-' + u.n, label: 'Slides of this lecture, Fall 2023', short: 'Slides 2023', url: lec.s23 }]
      .concat((lec.s26 || []).map((n) => ({ key: 's26-' + n, label: 'Lecture ' + n + ' deck, Fall 2026', short: 'Deck ' + n + ', 2026', url: C.s26 + n + '.pdf' })))
      .concat((lec.ch || []).map(([c, secs]) => ({ book: c, secs, label: 'Textbook, chapter ' + c, short: 'Textbook ch. ' + c })));
    const tabs = h('div', { class: 'tabs', role: 'tablist' }), pane = h('div', { class: 'slidepane' }); let cur = -1;
    const show = (i) => { cur = i; tabs.replaceChildren(...srcs.map((s, k) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(k === i), class: k === i ? 'cur' : '', onclick: () => show(k) }, s.short, T.has(s.book ? 'pdf' : s.key) ? h('small', null, 'yours') : null))); pane.replaceChildren(i < 0 ? h('p', { class: 'muted' }, 'Choose what to open.') : pdfSlot(srcs[i], u)); };
    show(A.ENV.frames || T.has(srcs[0].key) ? 0 : -1);
    if (cur < 0) pane.replaceChildren(h('div', { class: 'tiles' }, srcs.map((s, k) => h('button', { type: 'button', class: 'tile', onclick: () => show(k) }, ic(s.book ? 'book' : 'lib', 'tile-ic'), h('span', null, h('strong', null, s.label), h('span', null, s.book ? 'sections ' + s.secs + ' of ' + chapter(s.book).title : 'the PDF from the course site'))))));
    const asg = (lec.asg || []).length ? h('div', { class: 'railbox' }, h('strong', null, 'This lecture prepares'), h('ul', { class: 'raillist' }, lec.asg.map((a) => h('li', null, h('a', { class: 'raillink', href: '#shelf-assignments' }, ic('pencil'), h('span', null, a.replace(/^A(\d)/, 'Assignment $1,').replace(/Q(\d)/, 'question $1')))))) ) : null;
    const more = u.watch.slice(1);
    return h('div', { class: 'learn watchpage' },
      h('div', { class: 'notes' }, player, why, h('div', { class: 'ctl' }, seenB, ext(url, h('span', { class: 'btn ghost' }, ic('exit'), 'Open on YouTube')), h('span', { class: 'muted small' }, 'Recorded in Fall 2023, ' + lec.dur + '.')),
        u.board ? h('div', { class: 'callout board-note' }, h('div', { class: 'callout-h' }, ic('pencil'), 'On the board, not in the slides'), A.p(u.board)) : null,
        h('section', { class: 'sec' }, h('h2', null, 'Slides and textbook'), tabs, pane)),
      h('aside', { class: 'rail' },
        h('div', { class: 'railbox' }, h('strong', null, 'After watching'), h('a', { class: 'raillink', href: '#u-' + u.id }, ic('book'), h('span', null, 'Read the notes')), u.demos.length ? h('a', { class: 'raillink', href: '#u-' + u.id + '-play' }, ic('play'), h('span', null, 'Play with the boards')) : null, h('a', { class: 'raillink', href: '#u-' + u.id + '-quiz' }, ic('target'), h('span', null, 'Take the quiz'))),
        asg,
        more.length ? h('div', { class: 'railbox' }, h('strong', null, 'A second explanation'), h('ul', { class: 'wlist' }, more.map((r) => A.watchRow(r, { brief: true })))) : null));
  };

  /* ---------- the class exercises ---------- */
  const allEx = A.allEx = () => C.wikiSets.flatMap((s) => s.ex.map((e) => Object.assign({ set: s.k, topic: s.topic }, e)));
  const exState = (e) => (S().ex[e.key] || {}).v || 0;
  const setEx = (e, v, at) => { S().ex[e.key] = { v, t: Date.now() }; A.save(); if (v === 1) A.mark('e.' + e.key, [0, 4, 7, 10][e.lv] || 4, 'ex', at); if (A.shell) A.shell.paintSide(); };
  const wikiLink = (e) => C.wikiUrl + '#' + e.a;
  function openEx(e, list, onChange) {
    let close, shownFor = null; const body = h('div', { class: 'exbox' });
    const paint = () => {
      const d = W.data && W.data.ex[e.key], v = exState(e), i = list.indexOf(e);
      const sol = h('div', { class: 'ex-sol', hidden: shownFor !== e.key });
      const rate = h('div', { class: 'ctl' }, btn(v === 1 ? 'Solved' : 'I solved it', (ev) => { setEx(e, 1, ev.currentTarget); onChange(); paint(); }, v === 1 ? 'done' : 'pri', 'check'), btn(v === 2 ? 'Marked to revisit' : 'Come back to it', () => { setEx(e, 2); onChange(); paint(); }, v === 2 ? 'done' : '', 'flag'), v ? btn('Clear', () => { setEx(e, 0); onChange(); paint(); }, 'ghost sm') : null,
        h('span', { class: 'grow' }), i > 0 ? btn('Previous', () => { e = list[i - 1]; paint(); }, 'ghost sm', 'left') : null, i < list.length - 1 ? btn('Next', () => { e = list[i + 1]; paint(); }, 'ghost sm', 'right') : null);
      const meta = h('p', { class: 'ex-meta' }, h('span', { class: 'level' }, [1, 2, 3].map((k) => h('i', { class: k <= e.lv ? 'on' : '' }))), LV[e.lv] || '', TY[e.ty] ? ', ' + TY[e.ty] : '', ', from the set on ' + e.topic.toLowerCase() + '.');
      let main;
      if (d) {
        const showB = btn('Show the solution', () => { shownFor = e.key; sol.hidden = false; showB.hidden = true; sol.scrollIntoView({ block: 'nearest', behavior: A.still() ? 'auto' : 'smooth' }); }, '', 'eye');
        showB.hidden = shownFor === e.key;
        sol.append(h('h3', null, 'Solution from the wiki'), d.s ? W.render(d.s) : h('p', { class: 'muted' }, 'The wiki does not give this exercise a separate solution. It may be written into the question above.'));
        main = [d.tags.length ? h('p', { class: 'ex-tags' }, d.tags.map((t) => h('span', { class: 'tag' }, t))) : null, h('div', { class: 'ex-q' }, d.q ? W.render(d.q) : h('p', { class: 'muted' }, 'The question could not be found in your copy of the wiki text.')), h('p', { class: 'small muted' }, 'Work it on paper first. The solution stays hidden until you ask for it.'), h('div', { class: 'ctl' }, showB, ext(wikiLink(e), h('span', { class: 'btn ghost sm' }, ic('exit'), 'See it on the wiki'))), sol];
      } else {
        main = [h('p', null, 'This exercise and its worked solution are on the class wiki. '), h('div', { class: 'ctl' }, ext(wikiLink(e), h('span', { class: 'btn pri' }, ic('exit'), 'Open exercise ' + e.id + ' on the wiki')), h('a', { class: 'btn ghost', href: '#exercises', onclick: () => close() }, 'Read the questions here instead')),
          A.ENV.frames ? h('div', { class: 'frame tall' }, h('iframe', { src: wikiLink(e), title: 'Exercise ' + e.id + ' on the class wiki', loading: 'lazy' })) : null];
      }
      body.replaceChildren(h('h2', null, 'Exercise ' + e.id), meta, ...main, rate);
    };
    paint();
    close = A.overlay(body, { title: 'Course exercise', cls: 'exdialog' });
  }
  const chip = (e, list, onChange) => { const v = exState(e), d = W.data && W.data.ex[e.key]; return h('button', { type: 'button', class: 'exchip' + (v === 1 ? ' done' : v === 2 ? ' again' : ''), title: 'Exercise ' + e.id + ', ' + (LV[e.lv] || '').toLowerCase() + (d && d.tags.length ? ': ' + d.tags.join(', ') : ''), onclick: () => openEx(e, list, onChange) }, v === 1 ? ic('check') : v === 2 ? ic('flag') : null, h('b', null, e.id), h('span', { class: 'level' }, [1, 2, 3].map((k) => h('i', { class: k <= e.lv ? 'on' : '' })))); };
  // three cards a day: an easy one, a moderate one and a surprise, from the chapters you have opened
  function draw(pool, onChange) {
    const open = pool.filter((e) => exState(e) !== 1); if (!open.length) return h('p', { class: 'pass' }, ic('check'), 'Every exercise here is solved.');
    const seed = A.dayKey().split('-').reduce((s, p) => s * 31 + Number(p), 5) + pool.length, pick = (arr, k) => arr[(seed * (k + 3) + k * 7919) % arr.length];
    const easy = open.filter((e) => e.lv === 1), mod = open.filter((e) => e.lv >= 2), picks = [pick(easy.length ? easy : open, 0), pick(mod.length ? mod : open, 1), pick(open, 2)].filter((e, i, a) => a.indexOf(e) === i);
    return h('div', { class: 'drawrow' }, picks.map((e, i) => { const d = W.data && W.data.ex[e.key]; const card = h('button', { type: 'button', class: 'drawcard', 'aria-label': 'Draw card ' + (i + 1) }, h('span', { class: 'face back' }, ic('pencil'), h('b', null, ['A gentle start', 'A proper one', 'A surprise'][i]), h('small', null, 'tap to turn')), h('span', { class: 'face front' }, h('b', null, 'Exercise ' + e.id), h('span', { class: 'level' }, [1, 2, 3].map((k) => h('i', { class: k <= e.lv ? 'on' : '' }))), h('small', null, d && d.tags.length ? d.tags.slice(0, 2).join(', ') : e.topic), h('em', null, 'open'))); card.addEventListener('click', () => { if (!card.classList.contains('turned')) { card.classList.add('turned'); return; } openEx(e, pool, onChange); }); return card; }));
  }
  function setBlock(s, filt, onChange) {
    const list = s.ex.map((e) => Object.assign({ set: s.k, topic: s.topic }, e)).filter(filt), done = s.ex.filter((e) => (S().ex[e.key] || {}).v === 1).length;
    if (!list.length) return null;
    const us = A.units.filter((u) => (u.lec.wiki || []).includes(s.k));
    return h('section', { class: 'exset', id: 'exset-' + s.k }, h('div', { class: 'exset-h' }, h('h3', null, 'Set ' + s.k + ': ' + s.topic), h('span', { class: 'muted small' }, done + ' of ' + s.ex.length + ' solved', us.length ? [', for ', us.map((u, k) => [k ? ', ' : '', h('a', { href: '#u-' + u.id + '-ex' }, 'chapter ' + u.n)])] : null)), h('div', { class: 'goalline thin' }, h('div', { class: 'bar' }, h('i', { style: { width: pct(done / s.ex.length) } }))), h('div', { class: 'exgrid' }, list.map((e) => chip(e, list, onChange))));
  }
  // the invitation to bring the wiki's text in, or the note that it is here
  function bringBox(repaint) {
    const box = h('section', { class: 'panel bring' });
    const paint = () => {
      if (W.data) { box.replaceChildren(h('h2', null, ic('check'), 'The questions are in the room'), h('p', null, W.data.n + ' exercises and ' + W.data.notes.length + ' topic notes were found in your copy of the wiki text. Tap any exercise to read it here, with the solution hidden until you ask.'), h('div', { class: 'ctl' }, h('a', { class: 'btn', href: '#shelf-wiki' }, ic('book'), 'Read the wiki\'s topic notes'), btn('Remove the wiki text', () => A.confirm('Remove the wiki text?', 'The exercises stay listed and your ticks stay. Only the text you brought in is removed from this browser.', 'Remove', () => W.forget().then(repaint)), 'ghost sm'))); return; }
      const ta = h('textarea', { rows: 3, placeholder: 'Paste the wiki\'s source text here', 'aria-label': 'The wiki\'s source text' }), msg = h('p', { class: 'small', role: 'status' });
      const take = async (file) => { msg.textContent = 'Reading…'; const r = await W.bring(file); if (r.ok) { A.toast(r.n + ' exercises are now in the room', 'gold', 'check'); A.cheer(); repaint(); } else msg.textContent = 'That text holds ' + r.n + ' exercises, which is too few to be the wiki page. Copy the whole source page, from its first line to its last.'; };
      ta.addEventListener('paste', () => setTimeout(() => { if (ta.value.length > 20000) take(new File([ta.value], 'wiki.txt')); }, 0));
      const raw = C.wikiUrl + '&action=raw';
      box.replaceChildren(h('h2', null, ic('pencil'), 'Read the questions right here'),
        h('p', null, 'The exercises were written by the students of the Winter 2025 class, so this site does not carry their text. Bring your own copy in once and every exercise opens here, with its formulas drawn, its solution folded away, and topics you can filter by.'),
        h('ol', { class: 'steps' }, h('li', null, 'Open ', ext(raw, 'the wiki\'s source text'), ' in a new tab. It is one long page of plain text.'), h('li', null, 'Select all of it and copy it (Ctrl or Cmd with A, then C).'), h('li', null, 'Paste it into the box below. ' + (A.ENV.hosted ? 'Kept in this browser and, where your account allows it, with your private copy of this page, so it is there on your other devices. Nobody else sees it unless you share the page.' : 'Nothing is sent anywhere: the text is kept in this browser.'))),
        ta, h('div', { class: 'ctl' }, btn('Use the pasted text', () => { if (ta.value.trim()) take(new File([ta.value], 'wiki.txt')); }, 'pri', 'check'), T.picker('wiki', 'Or choose a saved file', '', () => { W.loading = null; W.load().then((d) => { if (d) repaint(); else msg.textContent = 'That file does not look like the wiki page.'; }); })), msg,
        !A.ENV.hosted && !A.ENV.file ? h('p', { class: 'small muted' }, 'In the copy on your computer, the get-materials script saves this text as materials/wiki.txt, and it is then read by itself.') : null);
    };
    paint(); return box;
  }
  V.exercises = (setK) => {
    const host = h('div');
    const paint = () => {
      const all = allEx(), done = all.filter((e) => exState(e) === 1).length, again = all.filter((e) => exState(e) === 2).length;
      const filt = { lv: 0, st: 'all', set: setK ? +setK : 0, tag: '', kind: '', q: '' }, sets = h('div');
      const tags = W.data ? [...new Set(Object.values(W.data.ex).flatMap((x) => x.tags))].sort() : [];
      const ok = (e) => { const d = W.data && W.data.ex[e.key], v = exState(e); return (!filt.lv || e.lv === filt.lv) && (filt.st === 'all' || (filt.st === 'open' ? v !== 1 : filt.st === 'done' ? v === 1 : v === 2)) && (!filt.tag || (d && d.tags.includes(filt.tag))) && (!filt.kind || (d && d.kinds.includes(filt.kind))) && (!filt.q || e.id.startsWith(filt.q) || (d && (d.q + ' ' + d.tags.join(' ')).toLowerCase().includes(filt.q))); };
      const paintSets = () => { const blocks = C.wikiSets.filter((s) => !filt.set || s.k === filt.set).map((s) => setBlock(s, ok, paint)).filter(Boolean); sets.replaceChildren(...(blocks.length ? blocks : [h('p', { class: 'muted' }, 'No exercise matches these filters.')])); };
      const search = h('input', { type: 'search', placeholder: W.data ? 'Search by number or by a word in the question' : 'Search by number, such as 3.14', 'aria-label': 'Search exercises' }); search.addEventListener('input', () => { filt.q = search.value.trim().toLowerCase(); paintSets(); });
      host.replaceChildren(
        h('h1', null, 'Course exercises'), h('p', { class: 'lead' }, 'Four hundred and sixteen exercises with worked solutions, written by the Winter 2025 class and grouped by lecture. Draw three for today, or browse a set.'),
        h('div', { class: 'goalline' }, h('div', { class: 'bar' }, h('i', { style: { width: pct(done / all.length) } })), h('span', null, done + ' of ' + all.length + ' solved' + (again ? ', ' + again + ' to revisit' : ''))),
        h('section', { class: 'panel' }, h('h2', null, ic('star'), 'Three for today'), draw((() => { const started = A.units.filter((u) => A.unitStats(u).started).flatMap((u) => u.lec.wiki || []); const pool = all.filter((e) => !started.length || started.includes(e.set)); return pool.length ? pool : all; })(), paint), h('p', { class: 'small muted' }, 'Drawn from the chapters you have opened. A new hand is dealt every day.')),
        bringBox(paint),
        h('h2', null, 'All sets'),
        h('div', { class: 'ctl' }, search,
          D.select('Set', [['0', 'All 18 sets']].concat(C.wikiSets.map((s) => [String(s.k), s.k + '. ' + s.topic.slice(0, 34)])), String(filt.set), (v) => { filt.set = +v; paintSets(); }).el,
          D.select('Level', [['0', 'Any'], ['1', 'Easy'], ['2', 'Moderate'], ['3', 'Hard']], '0', (v) => { filt.lv = +v; paintSets(); }).el,
          D.select('Show', [['all', 'Everything'], ['open', 'Not solved yet'], ['again', 'To revisit'], ['done', 'Solved']], 'all', (v) => { filt.st = v; paintSets(); }).el,
          tags.length ? D.select('Topic', [['', 'Any topic']].concat(tags.map((t) => [t, t])), '', (v) => { filt.tag = v; paintSets(); }).el : null,
          W.data ? D.select('Kind', [['', 'Any kind']].concat(W.KINDS.map((k) => [k, k[0].toUpperCase() + k.slice(1)])), '', (v) => { filt.kind = v; paintSets(); }).el : null),
        sets,
        h('p', { class: 'small muted' }, 'Source: the STAT 940 class wiki, Winter 2025, ', ext(C.wikiUrl, 'wiki.math.uwaterloo.ca'), '. Levels and kinds are the ones the students gave. The wiki states no license, which is why the text itself is not part of this site.'));
      paintSets();
    };
    paint(); W.load().then((d) => { if (d && document.body.contains(host)) paint(); });
    return A.page('', host);
  };
  A.exStage = (u, head) => {
    const host = h('div', { class: 'stagebody' });
    const paint = () => {
      const sets = C.wikiSets.filter((s) => (u.lec.wiki || []).includes(s.k)), pool = A.exercisesOf(u).map((e) => Object.assign({ topic: (sets.find((s) => s.ex.some((x) => x.key === e.key)) || {}).topic || '' }, e));
      const again = () => { paint(); head(); };
      host.replaceChildren(
        h('p', { class: 'lead' }, 'Exercises from the class wiki that belong to this lecture. Three solved ones complete this page; the rest are there for the days you want more.'),
        pool.length ? h('section', { class: 'panel' }, h('h2', null, ic('star'), 'Three for today'), draw(pool, again)) : null,
        sets.map((s) => setBlock(s, () => true, again)),
        W.data ? null : h('p', { class: 'small' }, h('a', { href: '#exercises' }, 'Bring the wiki\'s text in once'), ' and every exercise opens here with its formulas drawn.'),
        !sets.length ? h('p', { class: 'muted' }, 'The wiki has no set for this lecture.') : null);
    };
    paint(); W.load().then((d) => { if (d && document.body.contains(host)) paint(); });
    return host;
  };

  /* ---------- the shelf ---------- */
  const fileRow = (e, repaint) => {
    const where = T.has(e.key), label = T.where(e.key) || 'not added';
    return h('tr', { class: where ? 'has' : '' }, h('td', null, e.unit ? h('a', { href: '#u-' + e.unit.id + '-watch' }, e.title) : e.title), h('td', null, h('span', { class: 'filestate' + (where ? ' on' : '') }, where ? ic('check') : null, label)),
      h('td', { class: 'num' }, ext(e.url, 'source'), ' ', where === 'here' || where === 'account' ? btn('Remove', () => T.remove(e.key).then(repaint), 'ghost sm') : T.picker(e.key, 'Add', 'ghost sm', repaint)));
  };
  V.shelf = (tab) => {
    tab = tab || 'files';
    const tabs = h('div', { class: 'tabs', role: 'tablist' }, [['files', 'Your files'], ['book', 'Textbook'], ['assignments', 'Assignments'], ['links', 'Course links'], ['wiki', 'Wiki notes']].map((t) => h('a', { href: '#shelf' + (t[0] === 'files' ? '' : '-' + t[0]), role: 'tab', 'aria-selected': String(tab === t[0]), class: tab === t[0] ? 'cur' : '' }, t[1])));
    const body = h('div');
    const paint = () => {
      if (tab === 'book') {
        const slot = h('div'), has = T.has('pdf');
        const units = (c) => A.units.filter((u) => (u.lec.ch || []).some((x) => x[0] === c));
        const read = (ch) => { slot.replaceChildren(h('p', { class: 'muted small' }, 'Opening…')); T.open('pdf').then((doc) => { slot.replaceChildren(T.viewer(doc, { book: true, from: ch.page, to: chapterEnd(ch.n), title: 'Chapter ' + ch.n + ': ' + ch.title })); slot.scrollIntoView({ block: 'start', behavior: A.still() ? 'auto' : 'smooth' }); }); };
        body.replaceChildren(h('p', { class: 'lead' }, 'B. Ghojogh and A. Ghodsi, Elements of Deep Learning, Springer 2026: the required text of the course. The site holds its table of contents and none of its pages.'),
          has ? h('p', { class: 'pass' }, ic('check'), 'Your copy is here (kept ' + T.where('pdf') + ').') : h('div', { class: 'panel addfile' }, h('p', null, 'Add your PDF once and each chapter opens here, and each lecture opens it at its own sections.'), h('div', { class: 'ctl' }, T.picker('pdf', 'Choose the PDF', 'pri', paint), ext(C.bookUrl, h('span', { class: 'btn' }, ic('exit'), 'The book at Springer')))),
          slot,
          h('div', { class: 'tablewrap' }, h('table', null, h('thead', null, h('tr', null, h('th', null, 'Chapter'), h('th', null, 'Printed page'), h('th', null, 'Lectures that follow it'), h('th', null, ''))), h('tbody', null, C.book.chapters.map((ch) => h('tr', null, h('td', null, h('b', null, ch.n + '. '), ch.title), h('td', { class: 'num' }, String(ch.page)), h('td', null, units(ch.n).map((u, i) => [i ? ', ' : '', h('a', { href: '#u-' + u.id + '-watch' }, String(u.n))])), h('td', { class: 'num' }, has ? btn('Read', () => read(ch), 'sm', 'book') : null)))))));
      } else if (tab === 'assignments') {
        const prep = (q) => {
          const out = [];
          (q[3] || []).forEach((n) => { const u = A.unit(C.idOf[n]); if (u) out.push(h('a', { href: '#u-' + u.id }, 'chapter ' + n)); });
          (q[4] || []).forEach((l) => { const u = A.units.find((x) => x.tasks.some((t) => t.lab === l)); out.push(h('a', { href: u ? '#u-' + u.id + '-code' : '#code' }, 'lab: ' + l)); });
          return out.map((x, i) => [i ? ', ' : '', x]);
        };
        const rows = (a) => a.q.map((q) => h('tr', null, h('td', null, h('b', null, q[0])), h('td', { class: 'num' }, String(q[1])), h('td', null, q[2]), h('td', null, prep(q))));
        const table = (a) => h('div', { class: 'tablewrap' }, h('table', null,
          h('thead', null, h('tr', null, h('th', null, 'Question'), h('th', null, 'Marks'), h('th', null, 'What it asks'), h('th', null, 'Prepare with'))),
          h('tbody', null, rows(a))));
        body.replaceChildren(
          h('p', { class: 'lead' }, 'The course has no exams and no quizzes. In Fall 2026 the mark was three assignments (45%), a paper presentation (10%) and a group project (45%). The assignments are public, and each question below points to the chapter and the lab that prepare it.'),
          ...C.assignments.map((a) => h('section', { class: 'panel' },
            h('h2', null, ic('pencil'), a.name),
            h('p', null, a.about + '. ', ext(a.pdf, 'The assignment (PDF)'), (a.files || []).map((f) => [', ', ext(f[1], f[0])])),
            table(a))));
      } else if (tab === 'links') {
        body.replaceChildren(h('p', { class: 'lead' }, 'Every source this room was built from, checked on ' + C.checked + '.'), C.resources.map((g) => h('section', null, h('h2', null, g.name), h('div', { class: 'tablewrap' }, h('table', null, h('tbody', null, g.rows.map((r) => h('tr', null, h('td', null, ext(r.u, r.t)), h('td', null, r.d || ''))))))))) ;
      } else if (tab === 'wiki') {
        const slot = h('div');
        const draw2 = () => { const d = W.data; if (!d) { body.replaceChildren(h('p', { class: 'lead' }, 'The class wiki also holds notes by topic, written by the students. They appear here once you have brought the wiki\'s text in.'), h('div', { class: 'ctl' }, h('a', { class: 'btn pri', href: '#exercises' }, 'Bring the wiki text in'), ext(C.wikiUrl, h('span', { class: 'btn' }, ic('exit'), 'Open the wiki')))); return; }
          body.replaceChildren(h('p', { class: 'lead' }, d.notes.length + ' topic notes from your copy of the wiki text. They are the students\' own summaries of the lectures.'), h('div', { class: 'tiles' }, d.notes.map((n) => h('button', { type: 'button', class: 'tile', onclick: () => { slot.replaceChildren(h('article', { class: 'panel wikinote' }, h('h2', null, n.title), W.render(n.body))); slot.scrollIntoView({ block: 'start', behavior: A.still() ? 'auto' : 'smooth' }); } }, ic('book', 'tile-ic'), h('span', null, h('strong', null, n.title), h('span', null, Math.max(1, Math.round(n.body.split(/\s+/).length / 200)) + ' min read'))))), slot); };
        draw2(); W.load().then((d) => { if (d && document.body.contains(body)) draw2(); });
      } else {
        const drop = h('label', { class: 'dropzone' }, ic('plus'), h('b', null, 'Drop PDF files here, or choose them'), h('span', null, 'The textbook and the slide decks are recognized by their file names, so many can be added at once.'), h('input', { type: 'file', accept: 'application/pdf,.pdf,.txt', multiple: true, hidden: true }));
        const take = async (files) => { let n = 0, skipped = []; for (const f of files) { const key = T.identify(f.name); if (!key) { skipped.push(f.name); continue; } if (key === 'wiki') { const r = await W.bring(f); if (r.ok) n++; else skipped.push(f.name); continue; } await T.add(key, f); n++; } A.toast(n + (n === 1 ? ' file added' : ' files added') + (skipped.length ? ', ' + skipped.length + ' not recognized' : ''), n ? 'good' : '', n ? 'check' : 'x'); if (skipped.length) note.textContent = 'Not recognized by name: ' + skipped.slice(0, 4).join(', ') + '. Add such a file with the Add button in its own row.'; paint(); };
        const note = h('p', { class: 'small muted' });
        drop.querySelector('input').addEventListener('change', (e) => take([...e.target.files]));
        ['dragover', 'dragenter'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add('over'); })); ['dragleave', 'drop'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove('over'); })); drop.addEventListener('drop', (e) => take([...e.dataTransfer.files]));
        const cat = T.catalog(), n = cat.filter((e) => T.has(e.key)).length;
        body.replaceChildren(h('p', { class: 'lead' }, 'The lecture slides and the textbook belong to their authors, so the room does not carry copies of them. It reads yours. Add a file once and it opens inside the chapter it belongs to.'),
          drop, note,
          h('p', { class: 'small muted' }, A.ENV.hosted ? 'Files you add are kept in this browser and, where your account allows it, with your private copy of this page, so they are there on your other devices (up to 32 MB a file). Nobody else sees them unless you share the page.' : A.ENV.file ? 'Files you add are kept in this browser. When the room is started with its launcher, the files in the materials folder next to this page are found by themselves.' : 'Files you add are kept in this browser. Files in the materials folder next to this page are found by themselves: the get-materials script in the folder downloads all the public slide decks and the wiki text there.'),
          h('h2', null, n + ' of ' + cat.length + ' files are here'),
          h('div', { class: 'tablewrap' }, h('table', { class: 'filetable' }, h('tbody', null, cat.map((e) => fileRow(e, paint))))));
      }
    };
    paint(); if (tab === 'files' || tab === 'book') A.onLeave(T.watch(() => { if (document.body.contains(body)) paint(); }));
    return A.page('', h('h1', null, 'Shelf'), tabs, body);
  };
})();
