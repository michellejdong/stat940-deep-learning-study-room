// Builds the STAT 940 study room.
//   node tools/room-build.mjs            build site/ (the page) and dist/ (the offline copy)
//   node tools/room-build.mjs --no-run   skip running the lab solutions (keeps the last stored outputs)
// Sources: src/course.mjs (links, wiki index, assignments), src/extra.mjs (goals, glossary, shared practice),
// src/notes/NN.md (lecture notes), src/labs/*.py (labs), src/fieldguide/*.js (practice items shared with the
// Machine Learning for Science field guide), room/ (page code and styles).
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import katex from 'katex';
import { COURSE } from '../src/course.mjs';
import { EXTRA, WORLDS } from '../src/extra.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'src'), ROOM = path.join(ROOT, 'room'), OUT = path.join(ROOT, 'site'), NM = path.join(ROOT, 'node_modules');
const NO_RUN = process.argv.includes('--no-run');
const problems = [];
const read = (p) => fs.readFileSync(p, 'utf8');
const write = (p, s) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, s); };
const copy = (a, b) => { fs.mkdirSync(path.dirname(b), { recursive: true }); fs.copyFileSync(a, b); };
const copyDir = (a, b, skip) => { for (const e of fs.readdirSync(a, { withFileTypes: true })) { if (skip && skip(e.name)) continue; const p = path.join(a, e.name), q = path.join(b, e.name); if (e.isDirectory()) copyDir(p, q, skip); else copy(p, q); } };
const checkTex = (src, where) => { try { katex.renderToString(src, { throwOnError: true, strict: 'ignore', displayMode: true }); } catch (e) { problems.push('TeX in ' + where + ': ' + e.message.slice(0, 140)); } };
const checkInline = (text, where) => { for (const m of String(text || '').matchAll(/\$((?:[^$\\]|\\.)+?)\$/g)) checkTex(m[1], where); };

/* ---------- practice items shared with the field guide ---------- */
function loadFieldGuide() {
  const ctx = { window: {} }; vm.createContext(ctx);
  for (const f of ['units.js', 'outputs.js']) vm.runInContext(read(path.join(SRC, 'fieldguide', f)).replace(/\nSM\./g, '\nwindow.SM.'), ctx);
  const SM = ctx.window.SM, by = {}; SM.units.forEach((u) => { by[u.id] = u; });
  const find = (kind, id) => { for (const u of SM.units) { const x = (u[kind] || []).find((e) => e.id === id); if (x) return JSON.parse(JSON.stringify(x)); } problems.push('field guide has no ' + kind + ' ' + id); return null; };
  return { by, find, out: SM.out };
}
const FG = loadFieldGuide();

/* ---------- lecture notes: Markdown with TeX and ::: blocks, turned into the page's block list ---------- */
// Plain Markdown inside a section or a block: paragraphs, display math, lists, tables, code.
function mdBlocks(text, where) {
  const out = [], lines = text.split('\n'); let i = 0, para = [];
  const flush = () => { const s = para.join(' ').trim(); if (s) { checkInline(s, where); out.push({ t: 'p', s }); } para = []; };
  while (i < lines.length) {
    const l = lines[i], t = l.trim();
    if (!t) { flush(); i++; continue; }
    if (t.startsWith('$$')) {
      flush(); let body = t.slice(2);
      while (!body.trimEnd().endsWith('$$') && i + 1 < lines.length) body += '\n' + lines[++i];
      body = body.trim().replace(/\$\$$/, '').trim(); checkTex(body, where); out.push({ t: 'math', s: body }); i++; continue;
    }
    if (t.startsWith('```')) { flush(); const lang = t.slice(3).trim(), code = []; i++; while (i < lines.length && !lines[i].trim().startsWith('```')) code.push(lines[i++]); i++; out.push({ t: 'code', lang, s: code.join('\n') }); continue; }
    if (/^[-*] /.test(t) || /^\d+\. /.test(t)) {
      flush(); const ord = /^\d+\. /.test(t), items = [];
      while (i < lines.length && lines[i].trim() && (/^([-*]|\d+\.) /.test(lines[i].trim()) || /^\s+/.test(lines[i]))) { const s = lines[i].trim(); if (/^([-*]|\d+\.) /.test(s)) items.push(s.replace(/^([-*]|\d+\.) /, '')); else items[items.length - 1] += ' ' + s; i++; }
      items.forEach((s) => checkInline(s, where)); out.push({ t: ord ? 'ol' : 'ul', items }); continue;
    }
    if (t.startsWith('|')) {
      flush(); const rows = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) { const cells = lines[i].trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim()); if (!cells.every((c) => /^:?-+:?$/.test(c))) rows.push(cells); i++; }
      rows.flat().forEach((s) => checkInline(s, where)); out.push({ t: 'table', rows }); continue;
    }
    para.push(t); i++;
  }
  flush();
  return out;
}

function parseNote(src, x) {
  const where = 'lecture ' + x.n, lines = src.split('\n');
  const meta = {}, pre = [], sections = [], keys = [], derive = [], quiz = [], demos = [], labs = [];
  let cur = null, buf = [], i = 0;
  const target = () => (cur ? cur.blocks : pre);
  const flush = () => { if (buf.join('').trim()) target().push(...mdBlocks(buf.join('\n'), where)); buf = []; };
  while (i < lines.length) {
    const l = lines[i]; let m;
    if ((m = l.match(/^@(\w+)\s+(.*)$/))) { meta[m[1]] = m[2].trim(); i++; continue; }
    if ((m = l.match(/^## (.+)$/))) { flush(); cur = { h: m[1].trim(), blocks: [] }; sections.push(cur); i++; continue; }
    if ((m = l.match(/^:::\s*(demo|lab)\s+([\w-]+)\s*$/))) {
      flush();
      if (m[1] === 'demo') { demos.push(m[2]); target().push({ t: 'demo', id: m[2] }); } else { labs.push(m[2]); target().push({ t: 'task', id: 'lab-' + m[2] }); }
      i++; continue;
    }
    if ((m = l.match(/^:::\s*(\w+)\s*(.*)$/))) {
      flush(); const kind = m[1], arg = m[2].trim(), body = []; i++;
      while (i < lines.length && lines[i].trim() !== ':::') body.push(lines[i++]);
      i++;
      const text = body.join('\n');
      if (kind === 'key') target().push({ t: 'keys', items: mdBlocks(text, where).flatMap((b) => b.items || [b.s]) });
      else if (kind === 'note') target().push({ t: 'note', title: arg || 'Note', blocks: mdBlocks(text, where) });
      else if (kind === 'formula') {
        const [fid, name] = arg.split('|').map((s) => s.trim()), mm = text.match(/\$\$([\s\S]+?)\$\$/);
        if (!mm) { problems.push('formula ' + fid + ' in ' + where + ' has no display math'); continue; }
        const texSrc = mm[1].trim(), s = text.replace(mm[0], '').trim().replace(/\s*\n\s*/g, ' ');
        checkTex(texSrc, where); checkInline(s, where);
        const id = x.id + ':eq:' + fid;
        keys.push({ k: 'eq', sec: sections.length, name, tex: texSrc, s, uses: [], id });
        target().push({ t: 'formula', id, name, tex: texSrc, s });
      } else if (kind === 'derive') {
        const id = x.id + 'd' + (derive.length + 1);
        const steps = text.split(/^---\s*$/m).map((s) => s.trim()).filter(Boolean).map((s) => ({ b: mdBlocks(s, where) }));
        checkInline(arg, where);
        derive.push({ id, title: arg, goal: '', assume: [], sym: [], steps, end: '' });
        target().push({ t: 'derive', id });
      } else if (kind === 'quiz') {
        let q = null;
        for (const raw of body) {
          const s = raw.trim(); if (!s) continue;
          if (s[0] === '?') { q = { q: s.slice(1).trim(), o: [], a: -1, w: '' }; quiz.push(q); }
          else if (!q) problems.push('quiz line before a question in ' + where);
          else if (s[0] === '-' || s[0] === '*') { if (s[0] === '*') q.a = q.o.length; q.o.push(s.slice(1).trim()); }
          else if (s[0] === '!') q.w = s.slice(1).trim();
        }
        quiz.forEach((qq, k) => { if (qq.a < 0 || qq.o.length < 3) problems.push('quiz ' + (k + 1) + ' in ' + where + ' needs one * answer'); [qq.q, qq.w, ...qq.o].forEach((s) => checkInline(s, where)); });
      } else problems.push('unknown block ' + kind + ' in ' + where);
      continue;
    }
    buf.push(l); i++;
  }
  flush();
  return { meta, pre, sections, keys, derive, quiz, demos, labs };
}

/* ---------- labs: a Python file with a header, a brief, and marked regions to fill in ---------- */
function parseLab(file) {
  const src = read(file), m = src.match(/^"""\n([\s\S]*?)\n---\n([\s\S]*?)\n"""\n/);
  if (!m) { problems.push('lab ' + file + ' has no header'); return null; }
  const meta = {}; m[1].split('\n').forEach((l) => { const k = l.indexOf(':'); if (k > 0) meta[l.slice(0, k).trim()] = l.slice(k + 1).trim(); });
  const code = src.slice(m[0].length).replace(/^\n+/, ''), hints = [], starter = [];
  const solution = code.split('\n').filter((l) => !/^\s*# (>>>|<<<)/.test(l)).join('\n');
  let skipping = false;
  for (const l of code.split('\n')) {
    const a = l.match(/^(\s*)# >>>\s*(.*)$/);
    if (a) { skipping = true; hints.push(a[2] || 'Fill in this part.'); starter.push(a[1] + '# TODO: ' + (a[2] || 'your code here'), a[1] + 'raise NotImplementedError("TODO")'); continue; }
    if (/^\s*# <<</.test(l)) { skipping = false; continue; }
    if (!skipping) starter.push(l);
  }
  const minutes = +meta.minutes || 25;
  checkInline(m[2], 'lab ' + meta.id);
  return { id: 'lab-' + meta.id, lab: meta.id, title: meta.title, level: minutes <= 20 ? 1 : minutes <= 30 ? 2 : 3, minutes, maps: meta.maps || '', lec: String(meta.lec || '').split(',').map((s) => +s.trim()).filter(Boolean), prompt: m[2].trim(), starter: starter.join('\n'), tests: [], hints, solution, file: path.basename(file) };
}
const cacheFile = path.join(ROOT, 'tools', '.lab-outputs.json');
const labCache = fs.existsSync(cacheFile) ? JSON.parse(read(cacheFile)) : {};
const labs = fs.readdirSync(path.join(SRC, 'labs')).filter((f) => f.endsWith('.py')).sort().map((f) => parseLab(path.join(SRC, 'labs', f))).filter(Boolean);
labs.forEach((lab) => {
  if (!NO_RUN) {
    try { labCache[lab.id] = execFileSync('python3', ['-c', lab.solution], { encoding: 'utf8', timeout: 120000 }); }
    catch (e) { problems.push('lab ' + lab.id + ' solution failed: ' + String(e.stderr || e.message).slice(-200)); }
  }
  lab.expected = labCache[lab.id] || '';
  if (lab.expected && !/ALL CHECKS PASSED/.test(lab.expected)) problems.push('lab ' + lab.id + ': the reference solution does not pass its own checks');
});
write(cacheFile, JSON.stringify(labCache));

/* ---------- units ---------- */
const partOf = {}; COURSE.parts.forEach((p) => p.lectures.forEach((n) => { partOf[n] = p.id; }));
const idOf = {}; EXTRA.forEach((x) => { idOf[x.n] = x.id; });
const out = {};
const units = EXTRA.map((x) => {
  const lec = COURSE.lectures.find((l) => l.n === x.n);
  const note = parseNote(read(path.join(SRC, 'notes', String(x.n).padStart(2, '0') + '.md')), x);
  const b = x.borrow || {};
  const quiz = note.quiz.slice();
  Object.entries(b.quiz || {}).forEach(([uid, idx]) => idx.forEach((k) => { const q = FG.by[uid] && FG.by[uid].quiz[k]; if (q) quiz.push(JSON.parse(JSON.stringify(q))); else problems.push('no quiz ' + uid + '.' + k); }));
  const tasks = labs.filter((l) => note.labs.includes(l.lab)).concat((b.tasks || []).map((id) => FG.find('tasks', id)).filter(Boolean));
  const py = (b.py || []).map((id) => { const p = FG.find('py', id); if (p && FG.out[id]) out[id] = FG.out[id]; return p; }).filter(Boolean);
  const derive = note.derive.concat((b.derive || []).map((id) => FG.find('derive', id)).filter(Boolean));
  x.terms.forEach((t) => { if (t.eq) checkTex(t.eq, 'term ' + t.k); if (t.sym) checkTex(t.sym, 'term ' + t.k); checkInline(t.d, 'term ' + t.k); checkInline(t.ex, 'term ' + t.k); });
  [x.signal, x.reveal, ...x.goals].forEach((s) => checkInline(s, 'unit ' + x.id));
  const ch = (lec.ch || []).map(([c, s]) => 'chapter ' + c + (s ? ', sections ' + s : ''));
  const read2 = [];
  if (ch.length) read2.push('B. Ghojogh and A. Ghodsi (2026), *Elements of Deep Learning*, Springer: ' + ch.join('; '));
  (COURSE.more[x.n] || []).forEach(([t]) => read2.push(t));
  const lecUrl = 'https://www.youtube.com/watch?v=' + lec.vid + '&list=' + COURSE.playlist;
  const watch = [{ id: x.id + ':lecture', k: 'course', title: 'Lecture ' + x.n + ': ' + lec.t + ' (' + lec.dur + ')', who: 'Ali Ghodsi, University of Waterloo, Fall 2023', url: lecUrl, about: x.terms.map((t) => t.k.toLowerCase()), note: '' }]
    .concat((COURSE.more[x.n] || []).map(([t, u2], k) => ({ id: x.id + ':more' + k, k: /youtu|zero-to-hero|3blue1brown|video/i.test(u2 + t) ? 'video' : 'notes', title: t, who: 'a second explanation', url: u2, about: [], note: '' })));
  return {
    id: x.id, n: x.n, title: lec.t, short: x.short, world: partOf[x.n], from: 'Lecture ' + x.n + ', Fall 2023', blurb: note.meta.gist || '', board: note.meta.board || '', time: x.time, needs: x.needs,
    demos: [...new Set(note.demos.concat(b.demos || []))], goals: x.goals, signal: x.signal, reveal: x.reveal, read: read2,
    pre: note.pre, notes: note.sections, terms: x.terms, quiz, py, tasks, derive, keys: note.keys, watch,
    lec: { vid: lec.vid, dur: lec.dur, s23: lec.s23, s26: lec.s26 || [], ch: lec.ch || [], wiki: lec.wiki || [], asg: lec.asg || [] }
  };
});

/* ---------- link the first mention of each defined term, so a tap shows its definition ---------- */
const allTerms = units.flatMap((u) => u.terms.map((t) => ({ k: t.k, u: u.id }))).sort((a, b) => b.k.length - a.k.length);
const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function linkTerms(u) {
  const seen = new Set();
  const texts = []; // every paragraph-like string of the unit, with a setter
  const visit = (blocks) => blocks.forEach((b) => {
    if (b.t === 'p') texts.push([() => b.s, (v) => { b.s = v; }]);
    else if (b.t === 'ul' || b.t === 'ol') b.items.forEach((_, k) => texts.push([() => b.items[k], (v) => { b.items[k] = v; }]));
    else if (b.t === 'note') visit(b.blocks);
  });
  u.notes.forEach((s) => visit(s.blocks));
  const own = allTerms.filter((t) => t.u === u.id), others = allTerms.filter((t) => t.u !== u.id && t.k.length >= 6);
  for (const t of own.concat(others)) {
    const key = t.k.toLowerCase(); if (seen.has(key)) continue;
    const re = new RegExp('(^|[^\\w\\[|])(' + escRe(t.k) + '(?:s|es)?)(?![\\w\\]|])', 'i');
    for (const [get, set] of texts) {
      const s = get(); let done = false;
      // only outside math, code and existing links
      const parts = s.split(/(\$(?:[^$\\]|\\.)+?\$|`[^`]+`|\[\[[^\]]+\]\])/);
      for (let k = 0; k < parts.length; k += 2) { const m = parts[k].match(re); if (m) { parts[k] = parts[k].replace(re, (all, pre, word) => pre + '[[' + t.k + '|' + word + ']]'); done = true; break; } }
      if (done) { set(parts.join('')); seen.add(key); break; }
    }
  }
}
units.forEach(linkTerms);

/* ---------- which terms each formula uses (for the cheat sheet and the concept web) ---------- */
units.forEach((u) => u.keys.forEach((k) => {
  const text = (k.name + ' ' + k.s).toLowerCase();
  k.uses = allTerms.filter((t) => text.includes(t.k.toLowerCase())).map((t) => t.k.toLowerCase()).slice(0, 6);
}));

/* ---------- concept web: one cluster per unit, ideas placed on a sunflower spiral inside it ---------- */
function buildWeb() {
  const nodes = [], clusters = [], index = {};
  const COLS = 5, CW = 276, CH = 300;
  units.forEach((u, ui) => {
    const items = u.terms.map((t) => ({ id: t.k.toLowerCase(), k: 'def' })).concat(u.keys.map((k) => ({ id: k.id, k: k.k })));
    const cx = 150 + (ui % COLS) * CW + ((Math.floor(ui / COLS) % 2) ? 40 : 0), cy = 170 + Math.floor(ui / COLS) * CH, R = 26 + 21 * Math.sqrt(items.length);
    clusters.push({ u: u.id, x: Math.round(cx), y: Math.round(cy), r: Math.round(R + 14) });
    items.forEach((it, k) => { const a = k * 2.39996 + ui, rad = R * Math.sqrt((k + 0.5) / items.length); index[it.id] = nodes.length; nodes.push({ id: it.id, k: it.k, u: u.id, x: Math.round(cx + rad * Math.cos(a)), y: Math.round(cy + rad * Math.sin(a)) }); });
  });
  const edges = [], seen = new Set();
  const add = (a, b, t) => { if (a == null || b == null || a === b) return; const key = a < b ? a + '-' + b : b + '-' + a; if (seen.has(key)) return; seen.add(key); edges.push([a, b, t]); };
  units.forEach((u) => {
    u.keys.forEach((k) => k.uses.forEach((name) => add(index[name], index[k.id], 0)));
    u.terms.forEach((t) => { const text = (t.d + ' ' + (t.ex || '')).toLowerCase(); allTerms.forEach((o) => { const ok = o.k.toLowerCase(); if (ok !== t.k.toLowerCase() && ok.length >= 5 && text.includes(ok)) add(index[ok], index[t.k.toLowerCase()], 1); }); });
    // a unit that builds on another: link their first terms, so the web shows the course order
    u.needs.forEach((nid) => { const p = units.find((q) => q.id === nid); if (p && p.terms[0] && u.terms[0]) add(index[p.terms[0].k.toLowerCase()], index[u.terms[0].k.toLowerCase()], 1); });
  });
  return { W: 150 + COLS * CW + 20, H: 170 + 4 * CH - 60, nodes, edges, clusters };
}
const web = buildWeb();

/* ---------- checks across the data ---------- */
const demoIds = new Set();
for (const f of fs.readdirSync(path.join(ROOM, 'js')).filter((n) => /^(demos|boards)-/.test(n))) for (const m of read(path.join(ROOM, 'js', f)).matchAll(/(?:D\.reg|Boards\.add)\('([\w-]+)'/g)) demoIds.add(m[1]);
units.forEach((u) => {
  u.demos.forEach((d) => { if (!demoIds.has(d)) problems.push('unit ' + u.id + ' wants demo ' + d + ', which no file defines'); });
  if (!/^[a-z]+$/.test(u.id)) problems.push('unit id must be letters only: ' + u.id);
  const ids = new Set(); u.tasks.concat(u.py, u.derive).forEach((t) => { if (ids.has(t.id)) problems.push('duplicate id ' + t.id); ids.add(t.id); });
});
const termNames = new Set(); allTerms.forEach((t) => { const k = t.k.toLowerCase(); if (termNames.has(k)) problems.push('term defined twice: ' + t.k); termNames.add(k); });

/* ---------- write the data ---------- */
const book = JSON.parse(read(path.join(SRC, 'book.json')));
const course = { title: COURSE.title, playlist: COURSE.playlist, s26: COURSE.s26, wikiUrl: COURSE.wikiUrl, bookUrl: COURSE.bookUrl, checked: COURSE.checked, parts: WORLDS, wikiSets: COURSE.wikiSets.map((w) => Object.assign({}, w, { ex: w.ex.map((e) => Object.assign({ key: e.a.replace(/\*/g, '').replace(/^Exercise_/, '') }, e)) })), assignments: COURSE.assignments, resources: COURSE.resources, abbreviations: COURSE.glossary, book, idOf };
const js = (o) => JSON.stringify(o).replace(/</g, '\\u003c').replace(/\u2028|\u2029/g, '');
fs.rmSync(OUT, { recursive: true, force: true });
copyDir(ROOM, OUT, (n) => n.startsWith('.') || n === 'pysrc');
write(path.join(OUT, 'data', 'units.js'), '/* Built by tools/room-build.mjs. Do not edit by hand. */\nwindow.SM = window.SM || {};\nSM.units = ' + js(units) + ';\nSM.web = ' + js(web) + ';\nSM.course = ' + js(course) + ';\n');
write(path.join(OUT, 'data', 'outputs.js'), '/* Output of the Python cells, saved from a real run. Built by tools/room-build.mjs. */\nwindow.SM = window.SM || {};\nSM.out = ' + js(out) + ';\n');

/* ---------- fonts and KaTeX, with the font files inside the style sheets ---------- */
const b64 = (p) => fs.readFileSync(p).toString('base64');
const F = (pkg, file) => path.join(NM, '@fontsource-variable', pkg, 'files', file);
const face = (family, weight, style, file) => `@font-face{font-family:'${family}';font-style:${style};font-weight:${weight};font-display:swap;src:url(data:font/woff2;base64,${b64(file)}) format('woff2')}`;
write(path.join(OUT, 'css', 'fonts.css'), '/* Fraunces, Atkinson Hyperlegible Next and Atkinson Hyperlegible Mono (SIL Open Font License), from the Fontsource packages. */\n' + [
  face('Fraunces', '100 900', 'normal', F('fraunces', 'fraunces-latin-full-normal.woff2')),
  face('Fraunces', '100 900', 'italic', F('fraunces', 'fraunces-latin-full-italic.woff2')),
  face('Atkinson Hyperlegible Next', '200 800', 'normal', F('atkinson-hyperlegible-next', 'atkinson-hyperlegible-next-latin-wght-normal.woff2')),
  face('Atkinson Hyperlegible Next', '200 800', 'italic', F('atkinson-hyperlegible-next', 'atkinson-hyperlegible-next-latin-wght-italic.woff2')),
  face('Atkinson Hyperlegible Mono', '200 800', 'normal', F('atkinson-hyperlegible-mono', 'atkinson-hyperlegible-mono-latin-wght-normal.woff2'))
].join('\n') + '\n');
let kcss = read(path.join(NM, 'katex', 'dist', 'katex.min.css'));
kcss = kcss.replace(/url\(fonts\/([\w-]+)\.woff2\) format\("woff2"\),url\(fonts\/[\w-]+\.woff\) format\("woff"\),url\(fonts\/[\w-]+\.ttf\) format\("truetype"\)/g, (_, name) => `url(data:font/woff2;base64,${b64(path.join(NM, 'katex', 'dist', 'fonts', name + '.woff2'))}) format("woff2")`);
if (/url\(fonts\//.test(kcss)) problems.push('KaTeX style sheet still points at font files');
write(path.join(OUT, 'vendor', 'katex.css'), kcss);
copy(path.join(NM, 'katex', 'dist', 'katex.min.js'), path.join(OUT, 'vendor', 'katex.min.js'));
copy(path.join(NM, 'pdfjs-dist', 'build', 'pdf.min.js'), path.join(OUT, 'vendor', 'pdf.min.js'));
copy(path.join(NM, 'pdfjs-dist', 'build', 'pdf.worker.min.js'), path.join(OUT, 'vendor', 'pdf.worker.min.js'));

/* ---------- the Python runtime, as files the page itself serves ---------- */
// Built once by tools/py-payload.py. A copy of the source that travels with the finished site finds it one folder up.
const PYSRC = [path.join(ROOT, 'pyruntime'), path.join(ROOT, '..', 'py')].find((d) => fs.existsSync(path.join(d, 'pyodide.asm.wasm')));
if (PYSRC) copyDir(PYSRC, path.join(OUT, 'py')); else problems.push('the Python runtime is missing: Python will not run in the page (see tools/py-payload.py)');
const desk = {}; (function walk(d, rel) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { if (e.name === '__pycache__') continue; if (e.isDirectory()) walk(path.join(d, e.name), rel + e.name + '/'); else if (e.name.endsWith('.py')) desk[rel + e.name] = read(path.join(d, e.name)); } })(path.join(ROOM, 'pysrc'), '');
write(path.join(OUT, 'py', 'desk.json'), JSON.stringify({ files: desk }));

/* ---------- report ---------- */
const words = (o) => JSON.stringify(o).split(/\s+/).length;
const count = (f) => units.reduce((s, u) => s + f(u), 0);
console.log(`built: ${units.length} units, ~${words(units.map((u) => u.notes))} words of notes, ${count((u) => u.terms.length)} terms, ${count((u) => u.keys.length)} formulas, ${count((u) => u.quiz.length)} quiz questions, ${count((u) => u.tasks.length)} coding tasks (${labs.length} labs), ${count((u) => u.py.length)} Python cells, ${count((u) => u.derive.length)} derivations, web ${web.nodes.length} nodes / ${web.edges.length} links`);
// An empty listing of the materials folder, so a fresh copy never asks for a file that is not there. The launcher answers this address with the real listing.
fs.mkdirSync(path.join(OUT, 'materials'), { recursive: true });
fs.writeFileSync(path.join(OUT, 'materials', 'index.json'), JSON.stringify({ files: [] }) + '\n');
const size = (d) => fs.readdirSync(d, { withFileTypes: true }).reduce((s, e) => s + (e.isDirectory() ? size(path.join(d, e.name)) : fs.statSync(path.join(d, e.name)).size), 0);
console.log('site/', (size(OUT) / 1e6).toFixed(1), 'MB,', fs.readdirSync(OUT, { recursive: true }).filter((f) => fs.statSync(path.join(OUT, f)).isFile()).length, 'files');
if (problems.length) { console.log('PROBLEMS:'); problems.forEach((p) => console.log(' - ' + p)); process.exitCode = 1; }
