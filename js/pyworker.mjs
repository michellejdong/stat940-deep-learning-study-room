/* Python runner, worker side. Everything it needs is a file of this site:
   py/pyodide.* (the interpreter), py/stdlib.json and py/numpy.json (Python source as text), py/np-*.wasm (numpy's compiled
   modules) and py/desk.json (the runner and a small matplotlib.pyplot). The standard library is packed into a zip in memory,
   because that is the form the interpreter reads it in. */
let py = null, run = null;
const say = (text) => self.postMessage({ type: 'stage', text });
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = (u8) => { let c = 0xffffffff; for (let i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function zipOf(files) {
  const enc = new TextEncoder(), parts = [], central = [], names = Object.keys(files); let off = 0;
  for (const name of names) {
    const nm = enc.encode(name), data = enc.encode(files[name]), crc = crc32(data);
    const lh = new DataView(new ArrayBuffer(30));
    lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(12, 33, true);
    lh.setUint32(14, crc, true); lh.setUint32(18, data.length, true); lh.setUint32(22, data.length, true); lh.setUint16(26, nm.length, true);
    parts.push(new Uint8Array(lh.buffer), nm, data);
    const ch = new DataView(new ArrayBuffer(46));
    ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint16(14, 33, true);
    ch.setUint32(16, crc, true); ch.setUint32(20, data.length, true); ch.setUint32(24, data.length, true); ch.setUint16(28, nm.length, true); ch.setUint32(42, off, true);
    central.push(new Uint8Array(ch.buffer), nm);
    off += 30 + nm.length + data.length;
  }
  const csize = central.reduce((s, p) => s + p.length, 0), end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, names.length, true); end.setUint16(10, names.length, true); end.setUint32(12, csize, true); end.setUint32(16, off, true);
  return new Blob([...parts, ...central, new Uint8Array(end.buffer)], { type: 'application/zip' });
}
const getJson = async (url) => { const r = await fetch(url); if (!r.ok) throw new Error('could not load ' + url.split('/').pop() + ' (' + r.status + ')'); return r.json(); };

async function boot(base) {
  say('Loading the Python standard library');
  const std = await getJson(base + 'stdlib.json');
  const stdUrl = URL.createObjectURL(zipOf(std.files));
  say('Starting Python');
  const { loadPyodide } = await import(base + 'pyodide.mjs');
  py = await loadPyodide({ indexURL: base, stdLibURL: stdUrl, lockFileURL: base + 'pyodide-lock.json' });
  URL.revokeObjectURL(stdUrl);
  say('Loading numpy');
  const [np, desk] = await Promise.all([getJson(base + 'numpy.json'), getJson(base + 'desk.json')]);
  const sp = py.runPython('import site; site.getsitepackages()[0]');
  const made = new Set();
  const mk = (p) => { const parts = p.split('/'); let cur = sp; for (let i = 0; i < parts.length - 1; i++) { cur += '/' + parts[i]; if (!made.has(cur)) { try { py.FS.mkdir(cur); } catch (e) { /* already there */ } made.add(cur); } } };
  const put = (p, data) => { mk(p); py.FS.writeFile(sp + '/' + p, data); };
  Object.keys(np.files).forEach((f) => put(f, np.files[f]));
  await Promise.all(np.modules.map(async ([p, file]) => { const r = await fetch(base + file); if (!r.ok) throw new Error('could not load ' + file); put(p, new Uint8Array(await r.arrayBuffer())); }));
  Object.keys(desk.files).forEach((f) => put(f, desk.files[f]));
  py.runPython('import importlib; importlib.invalidate_caches()');
  const info = py.runPython('import sys, numpy, deskrun, json; json.dumps([sys.version.split()[0], numpy.__version__])');
  run = py.globals.get('deskrun').run;
  const [python, numpy] = JSON.parse(info);
  self.postMessage({ type: 'ready', python, numpy });
}

self.onmessage = async (ev) => {
  const m = ev.data;
  if (m.type === 'boot') { try { await boot(m.base); } catch (e) { self.postMessage({ type: 'fail', error: String((e && e.message) || e) }); } return; }
  if (m.type === 'run') {
    let result;
    try {
      const tests = m.tests ? py.toPy(m.tests) : undefined;
      const json = run(m.code, tests, (text) => self.postMessage({ type: 'out', id: m.id, text })); // undefined arrives in Python as None
      result = JSON.parse(json);
      if (tests) tests.destroy();
    } catch (e) { result = { ok: false, error: String((e && e.message) || e).slice(-1500), out: '', figs: [], tests: null, ms: 0, crashed: true }; }
    self.postMessage({ type: 'done', id: m.id, result });
  }
};
