/* The room: the home page. An illustrated desk by a window, where every object does something.
   Cups on the shelf are the chapters, the string lights are the days of this week, the stars are the ideas met so far,
   the plant grows with the level, the lamp switches day and night, the mug starts a break and the radio plays. */
(() => {
  'use strict';
  const A = window.App, h = A.h, ic = A.ic, V = A.views, S = () => A.S(), el = A.svgEl;
  const pct = (v) => Math.round(v * 100) + '%';
  const rng = (seed) => { let s = seed >>> 0 || 7; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const wrap = (text, n) => { const out = []; let line = ''; text.split(' ').forEach((w) => { if ((line + ' ' + w).trim().length > n && line) { out.push(line); line = w; } else line = (line + ' ' + w).trim(); }); if (line) out.push(line); return out; };
  const act = (g, label, fn) => { g.setAttribute('tabindex', '0'); g.setAttribute('role', 'button'); g.setAttribute('aria-label', label); g.classList.add('hot'); g.append(el('title', null, label)); g.addEventListener('click', fn); g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(e); } }); return g; };
  const link = (href, label, ...kids) => { const a = el('a', { href, class: 'hot', 'aria-label': label }, el('title', null, label), kids); return a; };
  const season = () => { const w = A.opt('weather', 'auto'); if (w !== 'auto') return w; const m = new Date().getMonth(); return m === 11 || m <= 1 ? 'snow' : m === 2 || m === 3 || m === 9 || m === 10 ? 'rain' : 'clear'; };
  A.starsLit = A.starsLit || (() => 0);

  function scene(next) {
    const W = 1200, H = 600, svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'roomsvg', role: 'group', 'aria-label': 'Your study room. The objects in it are buttons and links.' });
    const defs = el('defs', null,
      el('linearGradient', { id: 'rm-sky', x1: 0, y1: 0, x2: 0, y2: 1 }, el('stop', { offset: 0, class: 'st-sky1' }), el('stop', { offset: 0.62, class: 'st-sky2' }), el('stop', { offset: 1, class: 'st-sky3' })),
      el('linearGradient', { id: 'rm-wall', x1: 0, y1: 0, x2: 0, y2: 1 }, el('stop', { offset: 0, class: 'st-wall1' }), el('stop', { offset: 1, class: 'st-wall2' })),
      el('linearGradient', { id: 'rm-desk', x1: 0, y1: 0, x2: 0, y2: 1 }, el('stop', { offset: 0, class: 'st-wood1' }), el('stop', { offset: 1, class: 'st-wood2' })),
      el('radialGradient', { id: 'rm-glow', cx: 0.5, cy: 0.5, r: 0.5 }, el('stop', { offset: 0, class: 'st-glow1' }), el('stop', { offset: 1, class: 'st-glow0' })),
      el('linearGradient', { id: 'rm-cone', x1: 0, y1: 0, x2: 0, y2: 1 }, el('stop', { offset: 0, class: 'st-cone1' }), el('stop', { offset: 1, class: 'st-glow0' })),
      el('clipPath', { id: 'rm-glass' }, el('rect', { x: 352, y: 76, width: 396, height: 318, rx: 10 })));
    svg.append(defs, el('rect', { x: 0, y: 0, width: W, height: H, fill: 'url(#rm-wall)' }));
    // faint wallpaper dots
    const dots = el('g', { class: 'rm-paper' }); for (let y = 30; y < 470; y += 44) for (let x = 22 + (y % 88 ? 22 : 0); x < W; x += 44) dots.append(el('circle', { cx: x, cy: y, r: 1.6 })); svg.append(dots);

    /* ----- the window ----- */
    const r = rng(940), glass = el('g', { 'clip-path': 'url(#rm-glass)' });
    glass.append(el('rect', { x: 352, y: 76, width: 396, height: 318, fill: 'url(#rm-sky)' }));
    const lit = A.starsLit(), nStars = Math.round(70 * Math.min(1, 0.15 + 0.85 * lit / Math.max(1, A.terms.length)));
    const stars = el('g', { class: 'rm-stars' }); for (let i = 0; i < 70; i++) { const x = 360 + r() * 380, y = 84 + r() * 190, s = 0.7 + r() * 1.5; stars.append(el('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: s.toFixed(2), class: i < nStars ? 'on' : '', style: 'animation-delay:' + (-r() * 5).toFixed(2) + 's' })); }
    glass.append(stars, el('circle', { cx: 668, cy: 142, r: 30, class: 'rm-sunmoon' }), el('circle', { cx: 680, cy: 134, r: 26, class: 'rm-moonshade' }),
      el('g', { class: 'rm-clouds' }, el('path', { d: 'M395 150 q14 -20 34 -8 q16 -16 34 0 q20 -2 20 14 q-2 12 -18 12 h-62 q-18 -2 -8 -18z' }), el('path', { d: 'M560 108 q10 -14 24 -6 q12 -12 26 0 q14 -1 14 10 q-1 9 -13 9 h-45 q-13 -1 -6 -13z' })),
      el('path', { d: 'M352 330 Q430 268 520 304 T748 286 V394 H352 Z', class: 'rm-hill far' }),
      el('path', { d: 'M352 358 Q440 318 540 346 T748 330 V394 H352 Z', class: 'rm-hill near' }));
    // pines and a cabin with a lit window on the near hill
    const pine = (x, y, s) => el('g', { class: 'rm-pine', transform: 'translate(' + x + ' ' + y + ') scale(' + s + ')' }, el('path', { d: 'M0 -34 L11 -12 H5 L15 6 H-15 L-5 -12 H-11 Z' }), el('rect', { x: -2, y: 6, width: 4, height: 7 }));
    [[388, 352, 0.9], [416, 346, 1.2], [446, 350, 0.8], [612, 342, 1.1], [640, 347, 0.8], [716, 336, 1.25]].forEach((p) => glass.append(pine(p[0], p[1], p[2])));
    glass.append(el('g', { class: 'rm-cabin' }, el('path', { d: 'M520 340 L548 318 L576 340 Z', class: 'roof' }), el('rect', { x: 525, y: 340, width: 46, height: 26, class: 'wall' }), el('rect', { x: 540, y: 347, width: 12, height: 11, class: 'pane' }), el('rect', { x: 562, y: 322, width: 6, height: 12, class: 'roof' })));
    // weather
    const wx = season(), sky = el('g', { class: 'rm-wx ' + wx });
    if (wx === 'snow') for (let i = 0; i < 46; i++) sky.append(el('circle', { cx: (356 + r() * 388).toFixed(0), cy: (60 + r() * 20).toFixed(0), r: (1.2 + r() * 2).toFixed(1), style: 'animation-duration:' + (6 + r() * 8).toFixed(1) + 's;animation-delay:' + (-r() * 14).toFixed(1) + 's;--dx:' + ((r() - 0.5) * 60).toFixed(0) + 'px' }));
    if (wx === 'rain') for (let i = 0; i < 54; i++) { const x = 340 + r() * 430; sky.append(el('line', { x1: x.toFixed(0), y1: 50, x2: (x - 7).toFixed(0), y2: 72, style: 'animation-duration:' + (0.7 + r() * 0.6).toFixed(2) + 's;animation-delay:' + (-r() * 2).toFixed(2) + 's' })); }
    glass.append(sky, el('rect', { x: 352, y: 76, width: 396, height: 318, class: 'rm-glassshine' }));
    svg.append(el('rect', { x: 336, y: 60, width: 428, height: 350, rx: 18, class: 'rm-frame' }), glass,
      el('path', { d: 'M550 76 V394 M352 235 H748', class: 'rm-bars' }),
      el('rect', { x: 322, y: 404, width: 456, height: 20, rx: 6, class: 'rm-sill' }),
      // curtains
      el('path', { d: 'M318 46 H410 C400 120 372 170 360 250 C352 320 350 380 342 420 H318 Z', class: 'rm-curtain' }), el('path', { d: 'M782 46 H690 C700 120 728 170 740 250 C748 320 750 380 758 420 H782 Z', class: 'rm-curtain' }),
      el('path', { d: 'M340 60 C352 150 344 300 334 414 M364 60 C368 130 358 210 352 260', class: 'rm-fold' }), el('path', { d: 'M760 60 C748 150 756 300 766 414 M736 60 C732 130 742 210 748 260', class: 'rm-fold' }),
      el('rect', { x: 300, y: 38, width: 500, height: 12, rx: 6, class: 'rm-rod' }));

    /* ----- string lights: one bulb for each day of this week ----- */
    const wk = A.week(), today = (new Date().getDay() + 6) % 7, lights = el('g', { class: 'rm-lights' });
    // The wire is one curve between the two ends of the curtain rod, and the bulbs hang from it.
    const X0 = 318, X1 = 782, Y0 = 52, SAG = 70, lx = (i) => 356 + i * 65.5, ly = (i) => { const t = (lx(i) - X0) / (X1 - X0); return Y0 + 2 * t * (1 - t) * SAG; };
    lights.append(el('path', { d: 'M' + X0 + ' ' + Y0 + ' Q' + (X0 + X1) / 2 + ' ' + (Y0 + SAG) + ' ' + X1 + ' ' + Y0, class: 'wire' }));
    const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    DAYS.forEach((d, i) => {
      const x = lx(i), y = ly(i), g = el('g', { class: 'bulb' + (wk[i] ? ' on' : '') + (i === today ? ' today' : '') + ' b' + (i % 4) });
      g.append(el('circle', { cx: x, cy: y + 13, r: 19, class: 'glowring' }), el('rect', { x: x - 3.5, y: y - 1, width: 7, height: 7, rx: 1.5, class: 'cap' }),
        el('path', { d: 'M' + (x - 7) + ' ' + (y + 13) + ' a7 8 0 1 0 14 0 a7 8 0 1 0 -14 0', class: 'glass' }), el('text', { x, y: y + 38, class: 'day' }, d[0]),
        el('title', null, d + (wk[i] ? ': you studied' : i > today ? '' : i === today ? ': today' : ': a rest day')));
      lights.append(g);
    });
    svg.append(link('#progress', 'String lights: ' + wk.filter(Boolean).length + ' study days this week. Open your progress.', lights));

    /* ----- the cork board: today's three small goals, and the badges ----- */
    const board = el('g', { class: 'rm-cork' }, el('rect', { x: 34, y: 40, width: 262, height: 250, rx: 10, class: 'frame' }), el('rect', { x: 44, y: 50, width: 242, height: 230, rx: 5, class: 'cork' }));
    const qs = A.quests(), cols = ['n1', 'n2', 'n3'], pos = [[54, 62, -3], [170, 70, 2.5], [60, 166, 2]];
    qs.forEach((q, i) => {
      const [x, y, rot] = pos[i], g = el('g', { class: 'sticky ' + cols[i] + (q.done ? ' done' : ''), transform: 'rotate(' + rot + ' ' + (x + 50) + ' ' + (y + 45) + ')' });
      g.append(el('rect', { x, y, width: 104, height: 92, rx: 3 }), el('circle', { cx: x + 52, cy: y + 7, r: 4.5, class: 'pin' }));
      wrap(q.text, 15).slice(0, 4).forEach((ln, k) => g.append(el('text', { x: x + 9, y: y + 30 + k * 15 }, ln)));
      g.append(el('text', { x: x + 95, y: y + 84, class: 'qn' }, q.done ? 'done' : q.have + '/' + q.n));
      if (q.done) g.append(el('path', { d: 'M' + (x + 12) + ' ' + (y + 76) + ' l7 7 l14 -16', class: 'tick' }));
      board.append(g);
    });
    const nb = Object.keys(S().badges).length;
    const pol = el('g', { class: 'polaroid', transform: 'rotate(-4 228 220)' }, el('rect', { x: 184, y: 176, width: 90, height: 96, rx: 3 }), el('rect', { x: 191, y: 183, width: 76, height: 60, class: 'photo' }),
      el('path', { d: 'M229 196 l5.5 11 l12 1.6 l-8.8 8.4 l2.2 12 l-10.9 -5.8 l-10.9 5.8 l2.2 -12 l-8.8 -8.4 l12 -1.6z', class: 'star' }), el('text', { x: 229, y: 262, class: 'cap' }, nb + (nb === 1 ? ' badge' : ' badges')), el('circle', { cx: 229, cy: 182, r: 4.5, class: 'pin' }));
    board.append(pol);
    svg.append(link('#progress', 'Cork board: today\'s three small goals and your badges', board));

    /* ----- the shelves: twenty cups, one for each chapter ----- */
    const shelf = el('g', { class: 'rm-shelves' });
    // three planks, two parts of the course on each: 7, 7 and 6 cups
    [[128, 0, 7], [218, 7, 7], [308, 14, 6]].forEach(([y, from, n]) => {
      shelf.append(el('rect', { x: 800, y, width: 376, height: 12, rx: 4, class: 'plank' }), el('path', { d: 'M822 ' + (y + 12) + ' v14 h-10 M1154 ' + (y + 12) + ' v14 h10', class: 'bracket' }));
      A.units.slice(from, from + n).forEach((u, k) => {
        const c = A.cup(u, 48), st = A.unitStats(u); c.setAttribute('x', 808 + k * 51.5); c.setAttribute('y', y - 45);
        const a = link('#u-' + u.id, 'Chapter ' + u.n + ': ' + u.title + ', ' + pct(st.mastery) + ' learned', c); a.classList.add('cuplink'); if (next && next.unit === u) a.classList.add('next');
        shelf.append(a);
      });
    });
    // the free end of the last plank: a few books
    shelf.append(el('g', { class: 'rm-books' }, el('rect', { x: 1122, y: 262, width: 12, height: 46, rx: 2, class: 'bk1' }), el('rect', { x: 1135, y: 270, width: 10, height: 38, rx: 2, class: 'bk2' }), el('rect', { x: 1146, y: 258, width: 13, height: 50, rx: 2, class: 'bk3' })));
    shelf.append(el('text', { x: 988, y: 64, class: 'rm-label' }, 'one cup for each chapter'));
    svg.append(shelf);

    /* ----- the desk and what stands on it ----- */
    svg.append(el('rect', { x: 0, y: 468, width: W, height: 132, fill: 'url(#rm-desk)' }), el('rect', { x: 0, y: 468, width: W, height: 7, class: 'rm-deskedge' }));
    // plant: one more leaf for every level
    const L = A.level(), plant = el('g', { class: 'rm-plant' }), leaves = Math.min(11, 2 + L.n);
    for (let i = 0; i < leaves; i++) { const a = -90 + (i - (leaves - 1) / 2) * (150 / Math.max(4, leaves)), len = 38 + (i % 3) * 14 + L.n * 1.5, rad = a * Math.PI / 180, x2 = 110 + Math.cos(rad) * len, y2 = 430 + Math.sin(rad) * len; plant.append(el('path', { d: 'M110 432 Q' + (110 + Math.cos(rad) * len * 0.5 - 8).toFixed(1) + ' ' + (430 + Math.sin(rad) * len * 0.5).toFixed(1) + ' ' + x2.toFixed(1) + ' ' + y2.toFixed(1) + ' Q' + (110 + Math.cos(rad) * len * 0.5 + 9).toFixed(1) + ' ' + (432 + Math.sin(rad) * len * 0.55).toFixed(1) + ' 110 432Z', class: 'leaf l' + (i % 3) })); }
    plant.append(el('path', { d: 'M84 428 H136 L130 474 Q129 480 122 480 H98 Q91 480 90 474 Z', class: 'pot' }), el('rect', { x: 80, y: 422, width: 60, height: 10, rx: 4, class: 'potrim' }));
    svg.append(link('#progress', 'The plant: level ' + L.n + ', ' + L.name + '. It grows a leaf with every level.', plant));
    // lamp: switches between day and night
    const lamp = el('g', { class: 'rm-lamp' }, el('path', { d: 'M216 350 L296 350 L372 470 L140 470 Z', class: 'cone', fill: 'url(#rm-cone)' }), el('ellipse', { cx: 256, cy: 474, rx: 150, ry: 22, class: 'pool', fill: 'url(#rm-glow)' }),
      el('rect', { x: 228, y: 466, width: 56, height: 10, rx: 5, class: 'base' }), el('path', { d: 'M256 466 V348', class: 'arm' }), el('path', { d: 'M226 302 L286 302 L304 350 H208 Z', class: 'shade' }), el('ellipse', { cx: 256, cy: 351, rx: 22, ry: 5, class: 'bulbglow' }));
    svg.append(act(lamp, A.isDark() ? 'Lamp: switch to the day theme' : 'Lamp: switch to the night theme', () => A.setTheme(A.isDark() ? 'light' : 'dark')));
    // notebook: continue where you left off
    const note = el('g', { class: 'rm-book' }, el('path', { d: 'M452 444 L748 444 L776 500 L424 500 Z', class: 'cover' }), el('path', { d: 'M462 440 L596 440 L598 494 L436 494 Z', class: 'sheet' }), el('path', { d: 'M604 440 L738 440 L764 494 L602 494 Z', class: 'sheet' }), el('path', { d: 'M600 438 V496', class: 'spine' }),
      el('path', { d: 'M470 452 H584 M466 462 H586 M462 472 H588 M458 482 H560', class: 'lines' }));
    const cont = next ? ['Chapter ' + next.unit.n, next.unit.short, next.text] : ['Every cup is full', 'Time for a', 'review round'];
    note.append(el('text', { x: 682, y: 458, class: 'bk k' }, cont[0]), el('text', { x: 682, y: 474, class: 'bk t' }, cont[1].length > 22 ? cont[1].slice(0, 21) + '…' : cont[1]), el('text', { x: 682, y: 488, class: 'bk s' }, cont[2]), el('g', { class: 'pencil', transform: 'rotate(-9 392 498)' }, el('rect', { x: 356, y: 494, width: 50, height: 8, rx: 2 }), el('path', { d: 'M406 494 l12 4 l-12 4z' })));
    svg.append(link(next ? '#u-' + next.unit.id + (next.stage === 'learn' ? '' : '-' + next.stage) : '#practice', next ? 'Notebook: continue with chapter ' + next.unit.n + ', ' + next.unit.title : 'Notebook: go to practice', note));
    // mug with steam: a short break
    const mug = el('g', { class: 'rm-mug' }, el('ellipse', { cx: 860, cy: 482, rx: 38, ry: 7, class: 'saucer' }), el('path', { d: 'M884 440 h8 a11 11 0 0 1 0 22 h-9', class: 'handle' }), el('path', { d: 'M832 426 H888 L884 470 Q883 478 874 478 H846 Q837 478 836 470 Z', class: 'body' }), el('ellipse', { cx: 860, cy: 427, rx: 28, ry: 5.5, class: 'coffee' }), el('path', { d: 'M852 452 q8 -10 16 0 q-8 12 -16 0', class: 'heart' }),
      el('g', { class: 'steam' }, el('path', { d: 'M848 416 q-7 -10 0 -19 q7 -9 0 -19' }), el('path', { d: 'M860 414 q-7 -10 0 -19 q7 -9 0 -19' }), el('path', { d: 'M872 416 q-7 -10 0 -19 q7 -9 0 -19' })));
    svg.append(link('#break', 'Coffee cup: take a short break', mug));
    // radio
    const radio = el('g', { class: 'rm-radio' + (A.music && A.music.playing() ? ' playing' : '') }, el('path', { d: 'M1010 400 L1044 364', class: 'antenna' }), el('rect', { x: 950, y: 398, width: 170, height: 84, rx: 14, class: 'case' }), el('rect', { x: 960, y: 408, width: 86, height: 64, rx: 9, class: 'grille' }),
      el('g', { class: 'slats' }, [0, 1, 2, 3, 4, 5].map((i) => el('rect', { x: 968 + i * 12.4, y: 416, width: 6, height: 48, rx: 3 }))),
      el('rect', { x: 1056, y: 410, width: 54, height: 22, rx: 5, class: 'dial' }), el('path', { d: 'M1062 421 H1104', class: 'scale' }), el('rect', { x: 1080, y: 413, width: 3, height: 16, class: 'needle' }),
      el('circle', { cx: 1070, cy: 454, r: 10, class: 'knob' }), el('circle', { cx: 1098, cy: 454, r: 10, class: 'knob' }),
      el('g', { class: 'tunes' }, el('text', { x: 1076, y: 392 }, '♪'), el('text', { x: 1104, y: 380 }, '♫'), el('text', { x: 1058, y: 374 }, '♪')));
    const flipRadio = () => { if (!A.music) return; A.music.flip(); };
    svg.append(act(radio, 'Radio: play or pause the lo-fi music', flipRadio));
    if (A.music) A.onLeave(A.music.onChange((on) => { radio.classList.toggle('playing', on); }));
    return svg;
  }

  const questList = () => h('ul', { class: 'quests' }, A.quests().map((q) => h('li', { class: q.done ? 'done' : '' }, ic(q.done ? 'check' : 'target'), h('span', null, q.text), h('span', { class: 'qn' }, q.have + ' / ' + q.n))));
  const hello = () => { const hr = new Date().getHours(), d = S().days[A.dayKey()] || {}, goal = S().set.goal || 40; const part = hr < 5 ? 'Still up' : hr < 12 ? 'Good morning' : hr < 18 ? 'Good afternoon' : 'Good evening'; const lines = (d.xp || 0) >= goal ? ['Today\'s goal is done. Anything more is a bonus, and stopping here is fine too.'] : (d.xp || 0) > 0 ? ['You have already started today. One more small thing, or a break: both count.'] : ['The lamp is on and the cups are waiting. Start with one section, and see how it feels.', 'Twenty chapters of deep learning, one cup at a time. Pick any object in the room.', 'No rush. Read a little, play with a board, and let the rest wait for tomorrow.']; return [part + '.', lines[new Date().getDate() % lines.length]]; };
  // one idea a day, to recall before looking
  function ideaOfTheDay() {
    const k = A.dayKey().split('-').reduce((s, p) => s * 31 + Number(p), 11), t = A.terms[k % A.terms.length], u = A.unit(t.unit), back = h('div', { class: 'idea-back', hidden: true }, A.p(t.d), t.eq ? h('div', { class: 'eq' }, A.tex(t.eq, true)) : null, h('p', { class: 'small' }, h('a', { href: '#u-' + u.id }, 'From chapter ' + u.n + ', ' + u.title)));
    const b = A.btn('Show the definition', () => { back.hidden = false; b.hidden = true; }, 'sm', 'eye');
    return h('section', { class: 'panel idea' }, h('h2', null, ic('bulb'), 'Idea of the day'), h('p', { class: 'idea-term' }, t.k, t.sym ? h('span', { class: 'sym' }, A.tex(t.sym)) : null), h('p', { class: 'small muted' }, 'Say what it means in your own words, then check.'), b, back);
  }

  // On a narrow screen the room is wider than the page: it starts centered on the window and you swipe to look around.
  const roomBox = (next) => {
    const narrow = window.innerWidth <= 700, box = h('div', { class: 'roomwrap' }, scene(next), h('p', { class: 'roomhint small muted' }, narrow ? 'Swipe to look around the room. The cups open chapters, the lamp turns day into night, the coffee cup on the desk starts a break, and the radio plays.' : 'Everything in the room does something: the cups open chapters, the lamp turns day into night, the coffee cup on the desk starts a break, and the radio plays.'));
    if (narrow) requestAnimationFrame(() => { box.scrollLeft = Math.max(0, (box.scrollWidth - box.clientWidth) / 2); });
    return box;
  };
  V.room = () => {
    const next = A.nextUp(), L = A.level(), hi = hello(), started = A.xp() > 0, st = next ? A.unitStats(next.unit) : null;
    const cta = next ? h('a', { class: 'btn pri big', href: '#u-' + next.unit.id + (next.stage === 'learn' ? '' : '-' + next.stage) }, ic('book'), (started ? 'Continue: ' : 'Start: ') + 'chapter ' + next.unit.n + ', ' + next.unit.short) : h('span', { class: 'pass' }, ic('check'), 'Every cup is full');
    void st;
    // a note about what changed, shown until it is put away
    const news = A.isDone('x.new3') ? null : h('section', { class: 'panel newsnote' }, h('h2', null, ic('star'), 'New in the room'),
      h('ul', null,
        h('li', null, h('b', null, 'A plot to move under every equation. '), 'Drag the sliders and the dots; the three-dimensional ones turn when you drag them. All ' + (window.EqLab ? window.EqLab.ids().filter((id) => !window.EqLab.isAlias(id)).length : '') + ' are in ', h('a', { href: '#plots' }, 'Library, Plots'), '.'),
        h('li', null, h('b', null, 'Easier reading. '), 'The ', h('b', null, 'Aa'), ' button in the top bar sets text size, line spacing and column width. Long equations now break into lines to fit.'),
        h('li', null, h('b', null, 'Matcha. '), 'Your companion is now a cup of matcha. Click it for your progress, to-dos and a quick review.')),
      h('div', { class: 'ctl' }, A.btn('Got it', (e) => { A.flag('x.new3'); const el = e.currentTarget.closest('.newsnote'); if (el) el.remove(); }, 'sm', 'check')));
    return A.page('wide roompage',
      h('div', { class: 'hero' }, h('div', { class: 'hero-text' }, h('h1', null, hi[0]), h('p', { class: 'lead' }, hi[1]), h('div', { class: 'hero-actions' }, cta, h('a', { class: 'btn', href: '#break' }, ic('cup'), 'Take a break'))),
        h('div', { class: 'hero-stat game' }, h('div', { class: 'ringwrap' }, A.ring(A.overall(), 92), h('div', null, h('b', null, pct(A.overall())), h('span', null, 'learned'))), h('p', null, 'Level ' + L.n, h('br'), h('span', { class: 'muted' }, L.name)))),
      roomBox(next), news,
      h('div', { class: 'grid3' },
        h('section', { class: 'panel' }, h('h2', null, ic('target'), 'Three small things for today'), questList(), h('p', { class: 'small muted' }, 'They change every day. None of them is required.')),
        h('section', { class: 'panel' }, h('h2', null, ic('book'), next ? 'Where you left off' : 'All done'), next ? [h('a', { class: 'nextcard', href: '#u-' + next.unit.id + (next.stage === 'learn' ? '' : '-' + next.stage) }, A.cup(next.unit, 64), h('span', null, h('strong', null, next.unit.n + '. ' + next.unit.title), h('span', null, next.text))), A.stageLine(next.unit)] : h('p', null, 'Nothing left to open. Try a checkpoint in Practice.')),
        ideaOfTheDay()),
      A.worlds.map((w) => { const us = A.unitsOf(w.id), best = S().boss[w.id] || 0; return h('section', { class: 'world c-' + w.color }, h('div', { class: 'world-head' }, h('div', null, h('h2', null, h('i', { class: 'grp-dot' }), w.name), h('p', { class: 'muted' }, A.inline(w.blurb))), h('a', { class: 'btn' + (best >= 80 ? ' done' : ''), href: '#boss-' + w.id }, ic('trophy'), best ? 'Checkpoint: best ' + best + '%' : 'Checkpoint')), h('div', { class: 'unitlist' }, us.map(A.unitRow))); }),
      h('p', { class: 'small muted roomfoot' }, 'STAT 940, Deep Learning, University of Waterloo. Lectures by Ali Ghodsi, recorded in Fall 2023. ', h('a', { href: '#shelf' }, 'Course links, slides and the textbook are on the shelf.')));
  };
  V.map = V.room;
})();
