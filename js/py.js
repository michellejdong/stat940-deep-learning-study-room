/* Python runner, page side: starts the worker on first use, queues one run at a time, and can stop a run by ending the worker.
   Python and numpy are files of this site (py/), so the page needs no other server: it runs wherever the page is served over http(s). */
(function () {
  'use strict';
  var worker = null, state = 'idle', info = null, bootWait = [], queue = [], cur = null, seq = 0, watchers = [], failMsg = '';
  var P = window.Py = {};
  var ENV = (window.App && window.App.ENV) || {};
  var SOURCES = window.PY_SOURCES || { base: new URL('py/', document.baseURI).href };
  var OFF = 'Python needs this page to be served over http. Start the site with the launcher in its folder, or use the hosted page.';
  P.available = ENV.python !== false;
  if (!P.available) state = 'off';

  function tell() { watchers.slice().forEach(function (f) { try { f(state, P.stage, info); } catch (e) { /* a watcher must not break the runner */ } }); }
  P.watch = function (f) { watchers.push(f); return function () { watchers = watchers.filter(function (g) { return g !== f; }); }; };
  P.state = function () { return state; };
  P.info = function () { return info; };
  P.failure = function () { return failMsg; };
  P.stage = '';

  function start() {
    if (worker) return;
    state = 'loading'; P.stage = 'Starting'; tell();
    try {
      worker = new Worker(new URL('js/pyworker.mjs', document.baseURI), { type: 'module' });
    } catch (e) { fail('This browser could not start the Python worker.'); return; }
    worker.onmessage = function (ev) {
      var m = ev.data;
      if (m.type === 'stage') { P.stage = m.text; tell(); }
      else if (m.type === 'ready') { state = 'ready'; info = { python: m.python, numpy: m.numpy }; P.stage = ''; tell(); bootWait.splice(0).forEach(function (w) { w.ok(); }); pump(); }
      else if (m.type === 'fail') { fail(m.error); }
      else if (m.type === 'out') { if (cur && cur.id === m.id && cur.onOut) cur.onOut(m.text); }
      else if (m.type === 'done') { if (cur && cur.id === m.id) { var c = cur; cur = null; if (m.result && m.result.crashed) reset(); c.ok(m.result); pump(); } }
    };
    worker.onerror = function (ev) { fail((ev && ev.message) || 'The Python worker failed to load.'); };
    worker.postMessage({ type: 'boot', base: SOURCES.base });
  }
  function reset() { if (worker) { try { worker.terminate(); } catch (e) { /* already gone */ } } worker = null; state = 'idle'; P.stage = ''; tell(); }
  function fail(msg) {
    failMsg = msg || 'Python could not start.';
    if (worker) { try { worker.terminate(); } catch (e) { /* already gone */ } }
    worker = null; state = 'failed'; P.stage = ''; tell();
    bootWait.splice(0).forEach(function (w) { w.no(new Error(failMsg)); });
    var all = queue.splice(0); if (cur) { all.unshift(cur); cur = null; }
    all.forEach(function (j) { j.no(new Error(failMsg)); });
  }
  function pump() {
    if (cur || !queue.length) return;
    if (state !== 'ready') { start(); return; }
    cur = queue.shift();
    if (cur.onStart) cur.onStart();
    worker.postMessage({ type: 'run', id: cur.id, code: cur.code, tests: cur.tests || null });
  }

  // Start the runtime ahead of the first run (returns a promise that settles when Python is ready).
  P.warm = function () {
    if (!P.available) return Promise.reject(new Error(OFF));
    if (state === 'ready') return Promise.resolve();
    return new Promise(function (ok, no) { bootWait.push({ ok: ok, no: no }); if (state === 'failed') state = 'idle'; start(); });
  };
  // Run code. opt: { tests: [[label, code]], onOut(text), onStart() }. Resolves with the result object from deskrun.run.
  P.run = function (code, opt) {
    opt = opt || {};
    if (!P.available) return Promise.reject(new Error(OFF));
    return new Promise(function (ok, no) {
      queue.push({ id: ++seq, code: code, tests: opt.tests, onOut: opt.onOut, onStart: opt.onStart, ok: ok, no: no });
      if (state === 'failed') state = 'idle';
      pump();
    });
  };
  // Stop whatever is running. The worker is ended and a fresh one starts on the next run.
  P.stop = function () {
    var c = cur, rest = queue.splice(0); cur = null;
    reset();
    var stopped = { ok: false, error: 'Stopped.', out: '', figs: [], tests: null, stopped: true };
    if (c) c.ok(stopped);
    rest.forEach(function (j) { j.ok(stopped); });
  };
  P.busy = function () { return !!cur; };
})();
