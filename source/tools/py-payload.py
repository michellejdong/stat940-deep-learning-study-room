"""Repackage Pyodide's standard library and the NumPy wheel into file types a hosted page can serve:
JSON for Python source text, .wasm for compiled modules. The page rebuilds what Python needs in memory.
    python3 tools/py-payload.py        (writes pyruntime/)
Needs node_modules/pyodide (npm install) and the NumPy wheel for Pyodide in tools/wheels/."""
import json, zipfile, re, os, shutil, glob
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PYO = os.path.join(ROOT, 'node_modules', 'pyodide')
OUT = os.path.join(ROOT, 'pyruntime')
shutil.rmtree(OUT, ignore_errors=True); os.makedirs(OUT)
for f in ('pyodide.mjs', 'pyodide.asm.mjs', 'pyodide.asm.wasm'):
    shutil.copy(os.path.join(PYO, f), os.path.join(OUT, f))
lock = json.load(open(os.path.join(PYO, 'pyodide-lock.json')))
json.dump({'info': lock['info'], 'packages': {}}, open(os.path.join(OUT, 'pyodide-lock.json'), 'w'))
std = zipfile.ZipFile(os.path.join(PYO, 'python_stdlib.zip'))
files = {i.filename: std.read(i).decode('utf-8') for i in std.infolist() if not i.is_dir()}
json.dump({'files': files}, open(os.path.join(OUT, 'stdlib.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
whl = zipfile.ZipFile(glob.glob(os.path.join(ROOT, 'tools', 'wheels', 'numpy-*.whl'))[0])
SKIP = re.compile(r'(/tests/|\.pyi$|^numpy/f2py/|^numpy/_pyinstaller/|^numpy/doc/|^numpy/distutils/|^numpy/_core/include/|^numpy/_core/lib/|^numpy/random/lib/|\.(c|h|cpp|pxd|pyx|a|f|f90|f95|pyf|csv|fits|npy|npz|gz|pkl|build|pc|template|inc|rst|md|ini|cfg)$)')
text, mods = {}, []
for i in whl.infolist():
    n = i.filename
    if i.is_dir(): continue
    if n.endswith('.so'):
        short = 'np-' + re.sub(r'\.cpython-\d+-wasm32-emscripten\.so$', '', n.replace('numpy/', '').replace('/', '-')) + '.wasm'
        open(os.path.join(OUT, short), 'wb').write(whl.read(i)); mods.append([n, short]); continue
    if SKIP.search(n): continue
    try: text[n] = whl.read(i).decode('utf-8')
    except UnicodeDecodeError: pass
json.dump({'files': text, 'modules': mods}, open(os.path.join(OUT, 'numpy.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
total = sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT))
print('pyruntime: %d files, %.1f MB (standard library %d files, numpy %d text files and %d compiled modules)' % (len(os.listdir(OUT)), total / 1e6, len(files), len(text), len(mods)))
