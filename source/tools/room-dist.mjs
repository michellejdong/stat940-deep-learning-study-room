// Puts the finished study room into one folder that runs on its own computer:  node tools/room-dist.mjs
// Run tools/room-build.mjs first. The folder is dist/stat940-study-room: the site, a small local server with
// launchers, the script that fetches the public course files, the labs and notes as plain files, and the sources.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = path.join(ROOT, 'site'), SRC = path.join(ROOT, 'src'), PACK = path.join(SRC, 'pack');
const DIST = path.join(ROOT, 'dist', 'stat940-study-room');
const problems = [];
const copyDir = (a, b, skip) => { fs.mkdirSync(b, { recursive: true }); for (const e of fs.readdirSync(a, { withFileTypes: true })) { if (e.name.startsWith('.') || e.name === '__pycache__' || (skip && skip(e.name, a))) continue; const x = path.join(a, e.name), y = path.join(b, e.name); if (e.isDirectory()) copyDir(x, y, skip); else fs.copyFileSync(x, y); } };
const write = (p, s, mode) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, s); if (mode) fs.chmodSync(p, mode); };

if (!fs.existsSync(path.join(SITE, 'data', 'units.js'))) { console.error('site/ is not built yet: run node tools/room-build.mjs first'); process.exit(1); }
fs.rmSync(DIST, { recursive: true, force: true });
copyDir(SITE, DIST);

// the built data, to list the labs and the public files
const ctx = {}; ctx.window = ctx; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(SITE, 'data', 'units.js'), 'utf8'), ctx);
const SM = ctx.SM, C = SM.course;

/* ---------- the launchers and the local server ---------- */
for (const [f, mode] of [['serve.py', 0o755], ['start.command', 0o755], ['start.sh', 0o755], ['start.bat', 0o644]]) write(path.join(DIST, f), fs.readFileSync(path.join(PACK, f)), mode);

/* ---------- the script that fetches the public files: the same list the Shelf shows ---------- */
const base = (url) => decodeURIComponent(String(url).split('/').pop());
const slides = [];
SM.units.forEach((u) => { if (u.lec.s23) slides.push([base(u.lec.s23), u.lec.s23, 'Lecture ' + u.n + ' slides, Fall 2023']); });
const decks = new Set(); SM.units.forEach((u) => (u.lec.s26 || []).forEach((n) => decks.add(n)));
[...decks].sort((a, b) => a - b).forEach((n) => slides.push(['stat940_lecture_' + n + '.pdf', C.s26 + n + '.pdf', 'Lecture ' + n + ' deck, Fall 2026']));
const names = new Set(slides.map((s) => s[0])); if (names.size !== slides.length) problems.push('two slide files share a name');
const wiki = ['wiki.txt', C.wikiUrl + '&action=raw', 'The class wiki, Winter 2025: source text of the exercises page'];
const pyList = (rows) => '[\n' + rows.map((r) => '    ' + JSON.stringify(r) + ',').join('\n') + '\n]';
write(path.join(DIST, 'get-materials.py'), fs.readFileSync(path.join(PACK, 'get-materials.template.py'), 'utf8').replace('__SLIDES__', pyList(slides)).replace('__WIKI__', JSON.stringify(wiki)), 0o755);
write(path.join(DIST, 'materials', 'README.txt'), [
  'Your own copies of the course files go here. The study room reads this folder when it is opened with its launcher.',
  '',
  'book.pdf                 your PDF of the textbook, Elements of Deep Learning (not downloaded by any script)',
  'lec1_...pdf, ...         the Fall 2023 lecture slides           \\',
  'stat940_lecture_1.pdf    the Fall 2026 decks                     > fetched by:  python3 get-materials.py',
  'wiki.txt                 the source text of the class wiki page /',
  '',
  'Keep the file names as they are: the room recognizes each file by its name.',
  ''
].join('\n'));

/* ---------- the labs and the notes as plain files ---------- */
const labs = new Map(); SM.units.forEach((u) => u.tasks.filter((t) => t.lab).forEach((t) => labs.set(t.lab, t)));
[...labs.values()].forEach((t) => { write(path.join(DIST, 'labs', 'starter', t.file), t.starter); write(path.join(DIST, 'labs', 'solutions', t.file), t.solution); });
copyDir(path.join(SRC, 'notes'), path.join(DIST, 'notes'));

/* ---------- pictures, the README and the sources ---------- */
const SHOTS = { 'room-dark.png': 'room-night.png', 'room-light.png': 'room-day.png', 'u-learn.png': 'chapter.png', 'u-ex.png': 'exercises.png' , 'plot-3d.png': 'plot-3d.png' };
// Fresh pictures come from the tests; a copy of the source that travels with the finished site reuses the pictures next to it.
for (const k of Object.keys(SHOTS)) {
  const f = [path.join(ROOT, 'test', 'shots2', k), path.join(ROOT, '..', 'screenshots', SHOTS[k])].find((x) => fs.existsSync(x));
  if (f) { fs.mkdirSync(path.join(DIST, 'screenshots'), { recursive: true }); fs.copyFileSync(f, path.join(DIST, 'screenshots', SHOTS[k])); } else problems.push('missing picture ' + k);
}
if (fs.existsSync(path.join(PACK, 'README.md'))) fs.copyFileSync(path.join(PACK, 'README.md'), path.join(DIST, 'README.md')); else problems.push('src/pack/README.md is not written');
copyDir(SRC, path.join(DIST, 'source', 'src'), (name, dir) => dir === SRC && name === 'site');   // the first version's shell is not part of the room
copyDir(path.join(ROOT, 'room'), path.join(DIST, 'source', 'room'));
fs.mkdirSync(path.join(DIST, 'source', 'tools'), { recursive: true });
for (const f of ['room-build.mjs', 'room-dist.mjs', 'py-payload.py']) fs.copyFileSync(path.join(ROOT, 'tools', f), path.join(DIST, 'source', 'tools', f));
const cache = path.join(ROOT, 'tools', '.lab-outputs.json'); if (fs.existsSync(cache)) fs.copyFileSync(cache, path.join(DIST, 'source', 'tools', '.lab-outputs.json'));
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
write(path.join(DIST, 'source', 'package.json'), JSON.stringify({ name: 'stat940-study-room', version: '2.0.0', private: true, type: 'module', description: 'Sources of the STAT 940 study room', scripts: { build: 'node tools/room-build.mjs && node tools/room-dist.mjs' }, dependencies: Object.fromEntries(Object.entries(pkg.dependencies).filter(([k]) => /fraunces|atkinson|katex|pdfjs-dist/.test(k))) }, null, 2) + '\n');

const size = (d) => fs.readdirSync(d, { withFileTypes: true }).reduce((s, e) => s + (e.isDirectory() ? size(path.join(d, e.name)) : fs.statSync(path.join(d, e.name)).size), 0);
const files = fs.readdirSync(DIST, { recursive: true }).filter((f) => fs.statSync(path.join(DIST, f)).isFile());
console.log('dist/stat940-study-room:', (size(DIST) / 1e6).toFixed(1), 'MB,', files.length, 'files;', slides.length, 'slide files and the wiki text are listed in get-materials.py;', labs.size, 'labs');
if (problems.length) { console.log('PROBLEMS:'); problems.forEach((p) => console.log(' - ' + p)); process.exitCode = 1; }
