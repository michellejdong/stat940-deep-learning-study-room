/* Widgets: the Python cell, quiz rounds, glossary cards, the derivation stepper, notes, search and the tutor. */
(() => {
  'use strict';
  const A = window.App, h = A.h, ic = A.ic, btn = A.btn, P = window.Plot, Py = window.Py, S = () => A.S();
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  /* ---------- Python syntax colors ---------- */
  const PYRE = /(#[^\n]*)|("""[\s\S]*?"""|'''[\s\S]*?'''|[rRfFbB]{0,2}"(?:\\.|[^"\\\n])*"|[rRfFbB]{0,2}'(?:\\.|[^'\\\n])*')|\b(False|None|True|and|as|assert|break|class|continue|def|del|elif|else|except|finally|for|from|global|if|import|in|is|lambda|nonlocal|not|or|pass|raise|return|try|while|with|yield)\b|\b(\d[\d_]*(?:\.\d*)?(?:[eE][+-]?\d+)?)\b|\b(print|len|range|zip|enumerate|sum|min|max|abs|round|sorted|list|dict|tuple|set|float|int|str|bool|isinstance|map|any|all)\b|(\b[A-Za-z_]\w*(?=\())/g;
  const CLS = [null, 'cm', 'st', 'kw', 'nu', 'bi', 'fn'];
  const hl = A.hl = (src) => {
    let out = '', last = 0, m; PYRE.lastIndex = 0;
    while ((m = PYRE.exec(src))) { out += esc(src.slice(last, m.index)); let k = 1; while (k < 7 && m[k] == null) k++; out += '<span class="' + CLS[k] + '">' + esc(m[0]) + '</span>'; last = m.index + m[0].length; }
    return out + esc(src.slice(last)) + '\n';
  };

  /* ---------- the Python cell ---------- */
  // o: { id, title, intro, src, kind: 'py' | 'task' | 'scratch', task, unit }
  A.codeCell = (o) => {
    const task = o.task, kind = o.kind || 'py', saved = kind === 'py' ? A.out(o.id) : null, key = (kind === 'task' ? 't.' : 's.') + o.id;
    const live = window.Py.available, isLab = !!(task && task.lab);
    // A lab checks itself: every line it prints that starts with PASS or FAIL is one check.
    const labTests = (text) => { const rows = []; String(text || '').split('\n').forEach((l) => { const m = l.match(/^(PASS|FAIL)\s+(.*)$/); if (m) rows.push([m[2].trim(), m[1] === 'PASS', m[1] === 'PASS' ? '' : 'this check does not hold yet']); }); return rows; };
    const draft = S().code[o.id], start = draft && typeof draft.s === 'string' ? draft.s : o.src;
    const ta = h('textarea', { spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', 'aria-label': 'Python code: ' + o.title, wrap: 'off' });
    const pre = h('pre', { class: 'hl', 'aria-hidden': 'true' }), editor = h('div', { class: 'editor' }, pre, ta);
    const out = h('div', { class: 'out' }), status = h('span', { class: 'cell-status', 'aria-live': 'polite' });
    let busy = false, hints = 0, saveT = 0, unwatch = null;
    ta.value = start;
    const paint = () => { pre.innerHTML = hl(ta.value); };
    const remember = () => { clearTimeout(saveT); saveT = setTimeout(() => { if (ta.value === o.src) { if (S().code[o.id]) S().code[o.id] = { s: null, t: Date.now() }; } else S().code[o.id] = { s: ta.value, t: Date.now() }; A.save('code'); }, 700); };
    ta.addEventListener('input', () => { paint(); remember(); });
    ta.addEventListener('scroll', () => { pre.scrollLeft = ta.scrollLeft; pre.scrollTop = ta.scrollTop; });
    ta.addEventListener('keydown', (e) => {
      const s = ta.selectionStart, en = ta.selectionEnd, v = ta.value;
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); if (live) run(kind === 'task'); else status.textContent = 'Python does not run on this hosted page. Copy the code to run it in your own Python.'; return; }
      if (e.key === 'Tab' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        const ls = v.lastIndexOf('\n', s - 1) + 1;
        if (e.shiftKey) { const cut = Math.min(4, (v.slice(ls).match(/^ */) || [''])[0].length); ta.setRangeText('', ls, ls + cut, 'preserve'); }
        else if (s === en) ta.setRangeText('    ', s, en, 'end');
        else { const block = v.slice(ls, en).replace(/^/gm, '    '); ta.setRangeText(block, ls, en, 'select'); }
        paint(); remember();
      } else if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        const ls = v.lastIndexOf('\n', s - 1) + 1, line = v.slice(ls, s), ind = (line.match(/^ */) || [''])[0] + (/:\s*(#.*)?$/.test(line) ? '    ' : '');
        ta.setRangeText('\n' + ind, s, en, 'end'); paint(); remember();
      } else if (e.key === 'Escape') ta.blur();
    });
    const runB = btn(isLab ? 'Run the lab' : 'Run', () => run(isLab), kind === 'task' && !isLab ? '' : 'pri', 'play');
    const checkB = kind === 'task' && !isLab ? btn('Check my answer', () => run(true), 'pri', 'check') : null;
    const stopB = btn('Stop', () => Py.stop(), 'danger', 'stop'); stopB.hidden = true;
    const resetB = btn('Reset', () => { ta.value = o.src; paint(); remember(); showSaved(); }, 'ghost', 'redo');
    const copyB = btn('Copy', () => { (navigator.clipboard ? navigator.clipboard.writeText(ta.value) : Promise.reject(new Error('no clipboard'))).then(() => { status.textContent = 'Copied'; }, () => { status.textContent = 'Select the code and copy it by hand'; }); }, 'ghost', 'copy');
    const solved = h('span', { class: 'solved', hidden: !A.isDone(key) }, ic('check'), kind === 'task' ? 'Solved' : 'Run');
    // Where Python cannot run, an exercise travels with its checks to the reader's own Python, and the reader marks it solved.
    const checksSrc = task ? task.tests.map(([label, code]) => '# check: ' + label + '\ntry:\n' + code.trim().split('\n').map((l) => '    ' + l).join('\n') + '\n    print("pass:", ' + JSON.stringify(label) + ')\nexcept AssertionError as e:\n    print("FAIL:", ' + JSON.stringify(label) + ', "-", e)').join('\n\n') : '';
    const copyText = (text, done) => (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject(new Error('no clipboard'))).then(() => { status.textContent = done; }, () => { status.textContent = 'Copying is blocked here. Select the code and copy it by hand.'; });
    const copyAllB = task && !live ? (isLab ? btn('Copy the lab', () => copyText(ta.value, 'Copied. Run it with Python and numpy: it prints its own checks.'), 'pri', 'copy') : btn('Copy with the checks', () => copyText(ta.value.trimEnd() + '\n\n\n# The checks from the site. Run this file: every check should print pass.\n' + checksSrc + '\n', 'Copied the code and its ' + task.tests.length + ' checks'), 'pri', 'copy')) : null;
    const markB = task && !live ? btn(A.isDone(key) ? 'Solved' : 'Mark as solved', () => {
      const peeked = A.isDone('x.peek.' + o.id), xp = Math.round((20 + 10 * (task.level || 1)) * (peeked ? 0.5 : 1));
      if (A.mark(key, xp, 'task', markB)) { A.toast('Exercise solved: ' + o.title, 'good', 'check'); solved.hidden = false; if (o.onSolved) o.onSolved(); }
      markB.disabled = true; markB.lastChild.textContent = 'Solved';
    }, '', 'check') : null;
    if (markB && A.isDone(key)) markB.disabled = true;
    if (!live) { runB.hidden = true; if (checkB) checkB.hidden = true; }
    const bar = h('div', { class: 'cell-bar' }, runB, checkB, copyAllB, stopB, resetB, copyB, markB, status);

    function showSaved() {
      out.replaceChildren();
      if (saved && (saved.out || saved.figs.length)) {
        out.append(h('div', { class: 'out-label' }, live ? 'Saved output. Press Run to compute it here and to try your own changes.' : 'Output saved from a real Python run when this site was built.'));
        if (saved.out) out.append(h('pre', { class: 'stdout' }, saved.out));
        saved.figs.forEach((f) => out.append(P.pyfig(f)));
      }
    }
    function setBusy(b) { busy = b; runB.disabled = b; if (checkB) checkB.disabled = b; stopB.hidden = !b; if (!b && unwatch) { unwatch(); unwatch = null; } }
    function run(withTests) {
      if (busy) return;
      setBusy(true); out.replaceChildren(); status.textContent = Py.state() === 'ready' ? 'Running' : 'Starting Python. The first start downloads about 20 MB.';
      unwatch = Py.watch((st, stage) => { if (busy && st === 'loading') status.textContent = stage + ' (about 20 MB the first time)'; else if (busy && st === 'ready') status.textContent = 'Running'; });
      const live = h('pre', { class: 'stdout' }); let any = false;
      const t0 = Date.now(), slow = setTimeout(() => { if (busy) status.textContent = 'Still running. Press Stop if this is an endless loop.'; }, 12000);
      Py.run(ta.value, { tests: withTests && task && !isLab ? task.tests : null, onOut: (s) => { if (!any) { out.append(live); any = true; } if (live.textContent.length < 60000) live.textContent += s; } }).then((r) => {
        clearTimeout(slow); setBusy(false); out.replaceChildren();
        const todo = isLab && !r.ok && /NotImplementedError: TODO/.test(r.error || '');
        if (isLab && !r.stopped) { r.tests = labTests(r.out); if (r.ok && !/ALL CHECKS PASSED/.test(r.out)) r.tests.push(['every check of the lab passes', false, 'some checks above still fail']); if (todo) r.tests.push(['the next part of the lab', false, 'still to be written: see the line marked TODO below']); }
        status.textContent = r.stopped ? 'Stopped' : 'Ran in ' + (r.ms < 1000 ? r.ms + ' ms' : ((Date.now() - t0) / 1000).toFixed(1) + ' s');
        if (r.out) out.append(h('pre', { class: 'stdout' }, r.out + (r.cut ? '\n[output cut here]' : '')));
        (r.figs || []).forEach((f) => out.append(P.pyfig(f)));
        if (!r.ok && !r.stopped) {
          out.append(h('div', { class: todo ? 'err todo' : 'err' }, h('strong', null, todo ? 'The lab ran up to the next part that is waiting for you' : 'Python stopped with an error'), h('pre', null, todo ? (r.error || '').replace(/\n?NotImplementedError: TODO$/, '') : (r.error || 'Unknown error'))));
          if (A.askTutor && !todo) out.append(tutorHelp(r.error));
        }
        if (r.tests) {
          const pass = r.tests.filter((t) => t[1]).length, all = r.tests.length; if (!all) r.tests = null;
          if (all) {
          out.append(h('ul', { class: 'tests' }, r.tests.map((t) => h('li', { class: t[1] ? 'ok' : 'no' }, ic(t[1] ? 'check' : 'x'), h('span', null, h('b', null, t[0]), t[2] ? h('em', null, t[2]) : null)))));
          if (pass === all) {
            const peeked = A.isDone('x.peek.' + o.id), xp = Math.round((20 + 10 * (task.level || 1)) * (peeked ? 0.5 : 1));
            if (A.mark(key, xp, 'task', checkB)) { A.toast('Exercise solved: ' + o.title, 'good', 'check'); solved.hidden = false; if (o.onSolved) o.onSolved(); }
            out.append(h('p', { class: 'pass' }, ic('check'), 'All ' + all + ' checks pass.' + (isLab ? ' Lab complete.' : '')));
          } else { out.append(h('p', { class: 'muted' }, pass + ' of ' + all + ' checks pass. ' + (isLab ? 'Fill in the next part and run the lab again.' : 'Read the message next to the first failing check, change the code, and check again.'))); if (A.askTutor && !todo) out.append(tutorHelp(r.tests.filter((t) => !t[1]).map((t) => t[0] + ': ' + t[2]).join('\n'))); }
          }
        } else if (r.ok && kind === 'py') { if (A.mark(key, 3, 'run', runB)) solved.hidden = false; }
        else if (r.ok && kind !== 'py') A.bump('ran', 1);
        if (r.ok && !r.out && !(r.figs || []).length && !r.tests) out.append(h('p', { class: 'muted' }, 'The code ran and printed nothing. Use print(...) to see a value.'));
      }).catch((e) => {
        clearTimeout(slow); setBusy(false); status.textContent = '';
        out.replaceChildren(h('div', { class: 'err' }, h('strong', null, 'Python could not start in this browser'), h('p', null, String(e && e.message)), h('p', null, saved ? 'The saved output is shown below. You can still copy the code and run it in your own notebook.' : 'You can still copy the code and run it in your own notebook.')));
        if (saved) { if (saved.out) out.append(h('pre', { class: 'stdout' }, saved.out)); saved.figs.forEach((f) => out.append(P.pyfig(f))); }
      });
    }
    function tutorHelp(problem) {
      const slot = h('div', { class: 'tutor-slot' });
      slot.append(btn('Ask the tutor about this', () => {
        slot.replaceChildren(h('p', { class: 'muted' }, 'Asking Claude. This uses your own Claude account.'));
        const q = 'I am working on this Python ' + (task ? 'exercise' : 'cell') + ' in a browser sandbox that has numpy and a small matplotlib.pyplot.' + (task ? '\n\nExercise: ' + task.prompt : '') + '\n\nMy code:\n```python\n' + ta.value.slice(0, 5000) + '\n```\n\nWhat went wrong:\n' + String(problem).slice(0, 1500) + '\n\nExplain what is wrong and give one concrete hint for the next step. ' + (task ? 'Do not write the full solution.' : '');
        A.askTutor(q, slot);
      }, 'ghost', 'bulb'));
      return slot;
    }
    paint(); showSaved();
    const head = h('div', { class: 'cell-head' }, ic(kind === 'task' ? 'pencil' : 'code'), h('strong', null, o.title), task ? h('span', { class: 'level', title: 'Difficulty ' + task.level + ' of 3' }, [1, 2, 3].map((i) => h('i', { class: i <= task.level ? 'on' : '' }))) : null, solved);
    const cell = h('div', { class: 'cell ' + kind, id: 'cell-' + o.id }, head, o.intro ? A.p(o.intro, 'cell-intro') : null);
    if (task) {
      cell.append(h('div', { class: 'prompt' }, task.prompt.split(/\n\s*\n/).map((p) => A.p(p)), task.maps ? h('p', { class: 'small muted' }, (/^Assignment/.test(task.maps) ? 'Prepares you for ' + task.maps : 'Practice for ' + task.maps) + '. About ' + task.minutes + ' minutes.') : null));
      const hintBox = h('ol', { class: 'hints' });
      const hintB = btn(isLab ? 'What goes where' : 'Hint', () => { if (hints < task.hints.length) { hintBox.append(h('li', null, A.inline(task.hints[hints++]))); hintB.lastChild.textContent = hints < task.hints.length ? 'Another hint (' + (task.hints.length - hints) + ' left)' : 'No more hints'; hintB.disabled = hints >= task.hints.length; } }, 'ghost', 'bulb');
      const solB = btn('Solution', () => {
        const show = () => { A.flag('x.peek.' + o.id); let close; const body = h('div', null, h('pre', { class: 'hl solution', html: hl(task.solution) }), h('div', { class: 'ctl end' }, btn('Load into the editor', () => { ta.value = task.solution; paint(); remember(); close(); }, 'pri'))); close = A.overlay(body, { title: 'Solution: ' + o.title }); };
        if (A.isDone(key) || A.isDone('x.peek.' + o.id)) show(); else A.confirm('Look at the solution?', 'Solving it after looking earns half the points. A hint may be enough.', 'Show the solution', show);
      }, 'ghost', 'eye');
      bar.insertBefore(hintB, status); bar.insertBefore(solB, status);
      cell.append(editor, bar, hintBox, isLab ? (task.expected ? h('details', { class: 'checks' }, h('summary', null, 'What the finished lab prints'), h('pre', { class: 'stdout' }, task.expected)) : null) : (live ? null : h('details', { class: 'checks' }, h('summary', null, 'The ' + task.tests.length + ' checks your code has to pass'), h('pre', { class: 'hl', html: hl(checksSrc) }))), out);
    } else cell.append(editor, bar, out);
    return cell;
  };

  /* ---------- glossary cards ---------- */
  A.termCard = (t, opt) => {
    const u = A.unit(t.unit);
    return h('div', { class: 'termcard' },
      h('div', { class: 'termcard-head' }, h('strong', null, t.k), t.sym ? h('span', { class: 'sym' }, A.tex(t.sym)) : null),
      A.p(t.d), t.eq ? A.eq(t.eq) : null,
      t.ex ? h('p', { class: 'example' }, h('b', null, 'Example. '), A.inline(t.ex)) : null,
      window.EqLab && window.EqLab.has('d:' + t.k.toLowerCase()) && !(opt && opt.plot === false) ? window.EqLab.el('d:' + t.k.toLowerCase(), { tap: opt && opt.plot === 'tap' ? true : undefined }) : null,
      opt && opt.noLink ? null : h('p', { class: 'small' }, 'Defined in ', h('a', { href: '#u-' + u.id }, 'Chapter ' + u.n + ': ' + u.title)));
  };
  A.termPop = (name) => { const t = A.term(name); if (t) A.overlay(A.termCard(t), { title: 'Definition', cls: 'narrow' }); };

  /* ---------- quiz rounds: combo multiplier, optional lives ---------- */
  // pool: [{ q, o, a, w, id }]. opt: { size, lives, title, unit, onEnd(result) }
  A.quizRound = (pool, opt) => {
    opt = opt || {};
    const qs = shuffle(pool.slice()).slice(0, opt.size || pool.length), host = h('div', { class: 'quiz' });
    let i = 0, right = 0, combo = 0, best = 0, lives = opt.lives || 0, earned = 0; const missed = [];
    function shuffle(a) { for (let k = a.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)), t = a[k]; a[k] = a[j]; a[j] = t; } return a; }
    function ask() {
      const q = qs[i], order = shuffle(q.o.map((_, k) => k)), mult = combo >= 4 ? 3 : combo >= 2 ? 2 : 1;
      const opts = h('div', { class: 'opts', role: 'group', 'aria-label': 'Answers' }), after = h('div', { class: 'after', 'aria-live': 'polite' });
      let done = false;
      const pick = (k, b) => {
        if (done) return; done = true;
        const ok = k === q.a, st = S().qq[q.id] || [0, 0, 0], d = A.today();
        st[ok ? 0 : 1]++; st[2] = Date.now(); S().qq[q.id] = st;
        opts.querySelectorAll('button').forEach((x) => { x.disabled = true; if (+x.dataset.k === q.a) x.classList.add('right'); });
        if (ok) { right++; combo++; best = Math.max(best, combo); d.ok = (d.ok || 0) + 1; const xp = (st[0] === 1 ? 2 : 1) * mult; earned += xp; A.bump('combo', combo); A.gain(xp, 'quiz', 'quizok', b); if (combo >= 6) A.flag('x.combo6'); }
        else { b.classList.add('wrong'); combo = 0; d.no = (d.no || 0) + 1; missed.push(q); if (opt.lives) lives--; A.save(); }
        after.append(h('p', { class: ok ? 'verdict ok' : 'verdict no' }, ic(ok ? 'check' : 'x'), ok ? 'Right.' : 'Not this one.'), A.p(q.w, 'why'));
        const last = i === qs.length - 1 || (opt.lives && lives <= 0);
        const nb = btn(last ? 'See the result' : 'Next question', () => { i++; if (last) end(); else ask(); }, 'pri'); after.append(nb); nb.focus();
        paintTop();
      };
      order.forEach((k, n) => opts.append(h('button', { type: 'button', class: 'opt', 'data-k': k, onclick: (e) => pick(k, e.currentTarget) }, h('span', { class: 'optkey' }, String(n + 1)), h('span', null, A.inline(q.o[k])))));
      const top = h('div', { class: 'quiz-top' });
      const paintTop = () => { const m2 = combo >= 4 ? 3 : combo >= 2 ? 2 : 1; top.replaceChildren(h('span', null, 'Question ' + (i + 1) + ' of ' + qs.length), h('span', { class: 'combo' + (m2 > 1 ? ' hot' : '') }, ic('bolt'), combo + ' in a row', m2 > 1 ? h('b', null, 'points x' + m2) : null), opt.lives ? h('span', { class: 'lives', 'aria-label': lives + ' lives left' }, Array.from({ length: opt.lives }, (_, k) => ic('heart', k < lives ? 'on' : ''))) : null, h('span', { class: 'score' }, right + ' right')); };
      paintTop();
      host.replaceChildren(top, h('div', { class: 'progressline' }, h('i', { style: { width: (i / qs.length * 100) + '%' } })), h('div', { class: 'q' }, A.inline(q.q)), opts, after);
      host.onkeydown = (e) => { const n = Number(e.key); if (!done && n >= 1 && n <= order.length) { const b = opts.children[n - 1]; pick(order[n - 1], b); } };
      const f = opts.querySelector('button'); if (f && opt.focus !== false) f.focus({ preventScroll: true });
    }
    function end() {
      const asked = Math.min(qs.length, i), pct = Math.round(right / qs.length * 100), dead = opt.lives && lives <= 0;
      if (right === qs.length && qs.length >= 5) A.flag('x.perfect');
      const res = { right, total: qs.length, pct, best, earned, dead, missed };
      if (opt.onEnd) opt.onEnd(res);
      host.replaceChildren(
        h('div', { class: 'result' }, h('div', { class: 'bigscore', style: { '--t': pct / 100 } }, h('b', null, pct + '%'), h('span', null, right + ' of ' + qs.length + ' right')),
          h('div', null, h('h3', null, dead ? 'Out of lives' : pct >= 80 ? 'Passed' : 'Not yet'), h('p', null, 'Longest run: ' + best + ' in a row. Points earned: ' + earned + '.'), opt.note ? h('p', { class: 'muted' }, opt.note(res)) : null,
            h('div', { class: 'ctl' }, btn('Play again', () => { host.replaceWith(A.quizRound(pool, opt)); }, 'pri', 'redo'), opt.back ? h('a', { class: 'btn', href: opt.back[0] }, opt.back[1]) : null))),
        missed.length ? h('div', { class: 'missed' }, h('h3', null, 'Worth another look'), missed.map((q) => h('div', { class: 'missed-q' }, h('p', { class: 'q' }, A.inline(q.q)), h('p', null, h('b', null, 'Answer: '), A.inline(q.o[q.a])), A.p(q.w, 'why')))) : null);
      void asked;
    }
    if (!qs.length) host.append(h('p', { class: 'muted' }, 'No questions here yet.')); else ask();
    return host;
  };
  A.questionsOf = (u) => u.quiz.map((q, i) => Object.assign({ id: u.id + '.' + i, unit: u.id }, q));

  /* ---------- derivations, one step at a time ---------- */
  A.derivation = (d, u) => {
    let shown = 1;
    const steps = h('ol', { class: 'dsteps' }), ctl = h('div', { class: 'ctl' }), endBox = h('div', { class: 'dend', hidden: true }, d.end ? [h('b', null, 'Result. '), A.inline(d.end)] : [A.ic('check'), ' That is the whole argument. Try closing the page and writing it out on paper.']);
    const paint = () => {
      steps.replaceChildren(...d.steps.slice(0, shown).map((s, i) => h('li', { class: i === shown - 1 ? 'new' : '' }, s.b ? h('div', { class: 'dstep' }, A.blocks(s.b)) : [h('div', { class: 'eq' }, A.tex(s.eq, true)), h('div', { class: 'dwhy' }, A.inline(s.why), s.by ? h('span', { class: 'by' }, A.inline(s.by)) : null)])));
      const fin = shown >= d.steps.length; endBox.hidden = !fin;
      ctl.replaceChildren(fin ? h('span', { class: 'pass' }, ic('check'), 'All ' + d.steps.length + ' steps shown') : btn('Next step (' + shown + ' of ' + d.steps.length + ')', () => { shown++; paint(); }, 'pri', 'right'), shown > 1 ? btn('Start over', () => { shown = 1; paint(); }, 'ghost', 'redo') : null, fin ? null : btn('Show all', () => { shown = d.steps.length; paint(); }, 'ghost'));
      if (fin) A.mark('d.' + d.id, 10, null, ctl);
    };
    paint();
    return h('div', { class: 'derivation' }, h('h3', null, A.inline(d.title)), d.goal ? h('p', null, h('b', null, 'Goal. '), A.inline(d.goal)) : h('p', { class: 'muted small' }, 'Before each step, say to yourself what you expect it to be. Then reveal it.'),
      d.assume.length ? h('div', { class: 'dbox' }, h('b', null, 'Assumptions'), h('ul', null, d.assume.map((a) => h('li', null, A.inline(a))))) : null,
      d.sym.length ? h('div', { class: 'dbox' }, h('b', null, 'Symbols'), h('ul', { class: 'syms' }, d.sym.map((s) => h('li', null, A.tex(s[0]), ' ', A.inline(s[1])))) ) : null,
      steps, endBox, ctl, u ? h('p', { class: 'small' }, 'From ', h('a', { href: '#u-' + u.id }, 'Chapter ' + u.n + ': ' + u.title)) : null);
  };

  /* ---------- your own notes for a unit, with LaTeX ---------- */
  A.richText = (text) => {
    const box = h('div', { class: 'rich' });
    String(text || '').split(/\n\s*\n/).forEach((b) => { b = b.trim(); if (!b) return; const m = b.match(/^\$\$([\s\S]+)\$\$$/); if (m) box.append(h('div', { class: 'eq' }, A.tex(m[1].trim(), true))); else if (/^- /.test(b)) box.append(h('ul', null, b.split(/\n(?=- )/).map((l) => h('li', null, A.inline(l.replace(/^- /, '').replace(/\\\((.+?)\\\)/g, '$$$1$$')))))); else box.append(A.p(b.replace(/\\\[([\s\S]+?)\\\]/g, '$$$1$$').replace(/\\\((.+?)\\\)/g, '$$$1$$').replace(/\n/g, ' '))); });
    return box;
  };
  A.myNotes = (u) => {
    const ta = h('textarea', { rows: 8, placeholder: 'Write your own notes for this chapter. Use $...$ for math and a blank line between paragraphs.', 'aria-label': 'Your notes for ' + u.title }), view = h('div', { class: 'notes-preview' }), stat = h('span', { class: 'muted small' });
    let t = 0;
    const doc = A.textDoc('note-' + u.id, (cur, fromAccount) => { if (cur && typeof cur.s === 'string' && (fromAccount || !ta.value)) { ta.value = cur.s; view.replaceChildren(A.richText(ta.value)); } });
    ta.addEventListener('input', () => { view.replaceChildren(A.richText(ta.value)); stat.textContent = 'Saving'; clearTimeout(t); t = setTimeout(() => { doc.set(ta.value.trim() ? { s: ta.value } : null); stat.textContent = 'Saved'; }, 800); });
    return h('div', { class: 'mynotes' }, h('div', { class: 'mynotes-grid' }, ta, view), stat);
  };

  /* ---------- tutor: asks Claude on the reader's own account, where Claude hosts the page ---------- */
  let Sample = null;
  if (A.ENV.hosted) window.claude.use('sample').then((fn) => { if (typeof fn === 'function') { Sample = fn; A.askTutor = ask; if (A.onTutor) A.onTutor(); } }, () => { /* no tutor here */ });
  const TERR = { rate_limited: 'Too many questions for now, or you have reached a usage limit. Try again later.', session_expired: 'You need to sign in to Claude again.', refused: 'Claude declined that question. Try asking it another way.', empty_completion: 'No answer came back. Try a shorter question.', prompt_too_large: 'That question is too long.', upstream_error: 'The answer was interrupted. You can ask again.' };
  function ask(question, slot, context) {
    const rules = 'You are a patient tutor for a graduate student working through STAT 940, a deep learning course at the University of Waterloo taught by Ali Ghodsi. Use full names instead of acronyms the first time they appear. Be accurate and concrete, prefer a small worked example to a general statement, and keep answers under about 220 words unless asked for more. Format: plain paragraphs separated by blank lines, optional short lists with "- ", **bold** for a key term, LaTeX math inside $...$ only. No headings and no tables.' + (context ? '\n\nContext from the study notes:\n' + context : '');
    const outEl = h('div', { class: 'tutor-answer' }, h('p', { class: 'muted' }, 'Thinking'));
    slot.replaceChildren(outEl);
    let lastText = '';
    return Sample([{ role: 'user', content: rules + '\n\n' + question }], { cache: false, onText: (u) => { lastText = u.text; outEl.replaceChildren(A.richText(lastText)); } })
      .then((r) => { const text = (r && r.text) || lastText; outEl.replaceChildren(A.richText(text), h('p', { class: 'small muted' }, 'Answer from Claude, on your own account. Check anything important against the notes.')); return text; })
      .catch((e) => { outEl.replaceChildren(h('p', { class: 'err' }, TERR[e && e.code] || 'The tutor is not available right now.')); });
  }
  A.tutorBox = (u) => {
    const slot = h('div'), ta = h('textarea', { rows: 2, placeholder: 'Ask a question about ' + u.title.toLowerCase(), 'aria-label': 'Question for the tutor' });
    const go = () => { const q = ta.value.trim(); if (!q || !A.askTutor) return; const ctx = 'Chapter ' + u.n + ': ' + u.title + '. ' + u.blurb + '\nSections: ' + u.notes.map((s) => s.h).join('; ') + '\nKey terms: ' + u.terms.map((t) => t.k + ' (' + t.d + ')').join('; ').slice(0, 5000); A.askTutor(q, slot, ctx); };
    ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) go(); });
    return h('div', { class: 'tutor' }, ta, h('div', { class: 'ctl' }, btn('Ask', go, 'pri', 'bulb'), h('span', { class: 'muted small' }, 'Answers come from Claude and count against your own usage.')), slot);
  };

  /* ---------- search everything ---------- */
  let index = null;
  function build() {
    index = [];
    A.units.forEach((u) => {
      index.push({ t: 'Chapter', s: u.n + '. ' + u.title, d: u.blurb, go: '#u-' + u.id, w: 5 });
      u.notes.forEach((s) => index.push({ t: 'Section', s: s.h, d: 'Chapter ' + u.n + ': ' + u.title, go: '#u-' + u.id, w: 2, sec: s.h }));
      u.terms.forEach((t) => index.push({ t: 'Definition', s: t.k, d: t.d, term: t.k, w: 4 }));
      u.py.forEach((p) => index.push({ t: 'Python', s: p.title, d: 'Chapter ' + u.n, go: '#u-' + u.id + '-code', w: 2 }));
      u.tasks.forEach((p) => index.push({ t: 'Exercise', s: p.title, d: 'Chapter ' + u.n, go: '#u-' + u.id + '-code', w: 2 }));
      u.derive.forEach((p) => index.push({ t: 'Derivation', s: p.title, d: 'Chapter ' + u.n, go: '#d-' + p.id, w: 3 }));
    });
    (window.Demos ? window.Demos.list() : []).forEach((d) => index.push({ t: 'Demo', s: d.title, d: d.blurb, go: '#demo-' + d.id, w: 3 }));
  }
  A.search = () => {
    if (!index) build();
    if (document.querySelector('.palette')) return;
    const input = h('input', { type: 'search', placeholder: 'Search chapters, definitions, boards, exercises', 'aria-label': 'Search' }), list = h('ul', { class: 'hits', role: 'listbox' });
    let hits = [], cur = 0, close;
    const pick = (x) => { close(); if (x.term) A.termPop(x.term); else A.go(x.go.slice(1)); };
    const paint = () => { list.replaceChildren(...hits.map((x, i) => h('li', { class: i === cur ? 'cur' : '', role: 'option', onclick: () => pick(x) }, h('span', { class: 'kind' }, x.t), h('span', null, h('b', null, x.s), h('em', { class: 'clamp1' }, x.d ? A.inline(A.clip(x.d, 140)) : '')))), hits.length ? '' : h('li', { class: 'muted' }, input.value ? 'Nothing matches.' : 'Type to search.')); };
    const find = () => { const q = input.value.trim().toLowerCase().split(/\s+/).filter(Boolean); hits = !q.length ? [] : index.map((x) => { const a = x.s.toLowerCase(), b = (x.d || '').toLowerCase(); let sc = 0; for (const w of q) { if (a.startsWith(w)) sc += 6; else if (a.includes(w)) sc += 4; else if (b.includes(w)) sc += 1; else return null; } return [sc * x.w, x]; }).filter(Boolean).sort((p, r) => r[0] - p[0]).slice(0, 12).map((p) => p[1]); cur = 0; paint(); };
    input.addEventListener('input', find);
    input.addEventListener('keydown', (e) => { if (e.key === 'ArrowDown') { cur = Math.min(hits.length - 1, cur + 1); paint(); e.preventDefault(); } else if (e.key === 'ArrowUp') { cur = Math.max(0, cur - 1); paint(); e.preventDefault(); } else if (e.key === 'Enter' && hits[cur]) pick(hits[cur]); });
    close = A.overlay(h('div', { class: 'palette' }, input, list), { title: 'Search', cls: 'narrow attop' }); paint(); input.focus();
  };
})();
