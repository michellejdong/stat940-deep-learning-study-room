/* Board: a canvas that draws like a whiteboard, and the adapter that puts each board into the demo frame with its missions.
   Boards.add(id, { title, unit, blurb, tries, missions: [{ id, text, when(text, nums, memo) }], build(ctx) }).
   A mission is checked against the board's own readout: text is the readout as plain text, nums the numbers shown in bold. */
(function () {
  'use strict';
  var h = App.h;

  function colors() {
    var s = getComputedStyle(document.documentElement), g = function (n) { return s.getPropertyValue(n).trim(); };
    return { ink: g('--ink'), ink2: g('--ink2'), rule: g('--line2'), board: g('--surface'), tray: g('--surface2'), hi: g('--gold'), good: g('--good'), bad: g('--bad'),
      c: [g('--b1'), g('--b2'), g('--b3'), g('--b4')], body: g('--font') || 'sans-serif' };
  }

  function Board(parent, opt) {
    opt = opt || {};
    var b = this;
    b.wrap = h('div', { class: 'board-canvas' });
    b.cv = document.createElement('canvas');
    b.cv.setAttribute('role', 'img');
    if (opt.label) b.cv.setAttribute('aria-label', opt.label);
    b.wrap.appendChild(b.cv); parent.appendChild(b.wrap);
    b.g = b.cv.getContext('2d');
    b.ratio = opt.ratio || 0.56; b.maxH = opt.maxH || 400; b.minH = opt.minH || 200;
    b.pad = opt.pad || { l: 48, r: 18, t: 14, b: 36 };
    b.w = 0; b.h = 0; b.draw = null; b.x0 = 0; b.x1 = 1; b.y0 = 0; b.y1 = 1; b.c = colors();
    function size() {
      var w = Math.max(220, b.wrap.clientWidth || 600), hh = Math.max(b.minH, Math.min(b.maxH, Math.round(w * b.ratio)));
      var d = Math.min(2, window.devicePixelRatio || 1);
      if (w === b.w && hh === b.h) return;
      b.cv.width = Math.round(w * d); b.cv.height = Math.round(hh * d); b.cv.style.height = hh + 'px';
      b.w = w; b.h = hh; b.g.setTransform(d, 0, 0, d, 0, 0);
      b.redraw();
    }
    b.redraw = function () { if (!b.w || !b.draw) return; b.c = colors(); b.g.clearRect(0, 0, b.w, b.h); b.draw(b); };
    if (window.ResizeObserver) { b.ro = new ResizeObserver(size); b.ro.observe(b.wrap); } else window.addEventListener('resize', size);
    setTimeout(size, 0);
    function at(e) { var r = b.cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
    // A tap counts as pointing too, so boards that read the pointer's position work on a touch screen.
    b.cv.addEventListener('pointerdown', function (e) { var p = at(e); if (b.onHover) b.onHover(b.ix(p[0]), b.iy(p[1]), p); if (!b.onDown) return; try { b.cv.setPointerCapture(e.pointerId); } catch (x) { /* fine */ } b.onDown(b.ix(p[0]), b.iy(p[1]), e, p); });
    b.cv.addEventListener('pointermove', function (e) { var p = at(e); if (b.onDrag && e.buttons) b.onDrag(b.ix(p[0]), b.iy(p[1]), e, p); if (b.onHover) b.onHover(b.ix(p[0]), b.iy(p[1]), p); });
    b.cv.addEventListener('pointerleave', function (e) { if (b.onHover && e.pointerType === 'mouse') b.onHover(null); });
  }
  var P = Board.prototype;
  P.view = function (x0, x1, y0, y1) { this.x0 = x0; this.x1 = x1; this.y0 = y0; this.y1 = y1; return this; };
  P.X = function (x) { return this.pad.l + (x - this.x0) / (this.x1 - this.x0) * (this.w - this.pad.l - this.pad.r); };
  P.Y = function (y) { return this.h - this.pad.b - (y - this.y0) / (this.y1 - this.y0) * (this.h - this.pad.t - this.pad.b); };
  P.ix = function (px) { return this.x0 + (px - this.pad.l) / (this.w - this.pad.l - this.pad.r) * (this.x1 - this.x0); };
  P.iy = function (py) { return this.y0 + (this.h - this.pad.b - py) / (this.h - this.pad.t - this.pad.b) * (this.y1 - this.y0); };
  function ticks(a, b, n) {
    var span = b - a, step = Math.pow(10, Math.floor(Math.log10(span / n))), err = span / n / step;
    step *= err >= 7.5 ? 10 : err >= 3.5 ? 5 : err >= 1.5 ? 2 : 1;
    var out = [], v = Math.ceil(a / step - 1e-9) * step;
    for (; v <= b + step * 1e-6; v += step) out.push(Math.abs(v) < step * 1e-6 ? 0 : v);
    return out;
  }
  function fmt(v) { var a = Math.abs(v); return a >= 1000 || (a > 0 && a < 0.01) ? v.toExponential(0).replace('e+', 'e') : String(+v.toFixed(a < 1 ? 2 : a < 10 ? 1 : 0)); }
  Board.fmt = fmt;
  // Axes with a faint grid. opt: {x, y: axis titles, nx, ny: tick counts, grid: false, xt, yt: tick formatters}
  P.axes = function (opt) {
    opt = opt || {};
    var b = this, g = b.g, c = b.c;
    g.lineWidth = 1; g.font = '12px ' + c.body; g.fillStyle = c.ink2;
    var xs = ticks(b.x0, b.x1, opt.nx || 6), ys = ticks(b.y0, b.y1, opt.ny || 5);
    g.strokeStyle = c.rule; g.globalAlpha = 0.6;
    if (opt.grid !== false) {
      g.beginPath();
      xs.forEach(function (v) { g.moveTo(b.X(v), b.Y(b.y0)); g.lineTo(b.X(v), b.Y(b.y1)); });
      ys.forEach(function (v) { g.moveTo(b.X(b.x0), b.Y(v)); g.lineTo(b.X(b.x1), b.Y(v)); });
      g.stroke();
    }
    g.globalAlpha = 1; g.strokeStyle = c.ink2;
    g.beginPath(); g.moveTo(b.X(b.x0), b.Y(b.y1)); g.lineTo(b.X(b.x0), b.Y(b.y0)); g.lineTo(b.X(b.x1), b.Y(b.y0)); g.stroke();
    g.textAlign = 'center'; g.textBaseline = 'top';
    xs.forEach(function (v) { g.fillText(opt.xt ? opt.xt(v) : fmt(v), b.X(v), b.Y(b.y0) + 5); });
    g.textAlign = 'right'; g.textBaseline = 'middle';
    ys.forEach(function (v) { g.fillText(opt.yt ? opt.yt(v) : fmt(v), b.X(b.x0) - 6, b.Y(v)); });
    g.fillStyle = c.ink;
    if (opt.x) { g.textAlign = 'right'; g.textBaseline = 'bottom'; g.fillText(opt.x, b.X(b.x1), b.h - 2); }
    if (opt.y) { g.textAlign = 'left'; g.textBaseline = 'top'; g.fillText(opt.y, 4, 1); }
  };
  P.line = function (pts, color, opt) {
    opt = opt || {};
    var b = this, g = b.g, started = false;
    g.save(); g.beginPath(); g.rect(b.pad.l, b.pad.t - 4, b.w - b.pad.l - b.pad.r, b.h - b.pad.t - b.pad.b + 8); g.clip();
    g.strokeStyle = color; g.lineWidth = opt.w || 2; g.lineJoin = 'round'; g.lineCap = 'round'; g.setLineDash(opt.dash || []);
    g.beginPath();
    pts.forEach(function (p) { if (p == null || !isFinite(p[1])) { started = false; return; } var x = b.X(p[0]), y = b.Y(p[1]); if (started) g.lineTo(x, y); else { g.moveTo(x, y); started = true; } });
    g.stroke(); g.restore();
  };
  // shape: 'o' circle, 's' square, 'x' cross
  P.dot = function (x, y, color, opt) {
    opt = opt || {};
    var g = this.g, px = this.X(x), py = this.Y(y), r = opt.r || 5;
    g.fillStyle = color; g.strokeStyle = this.c.board; g.lineWidth = 2;
    g.beginPath();
    if (opt.shape === 's') g.rect(px - r, py - r, 2 * r, 2 * r); else g.arc(px, py, r, 0, 6.2832);
    if (opt.hollow) { g.strokeStyle = color; g.fillStyle = this.c.board; g.fill(); g.stroke(); } else { g.stroke(); g.fill(); }
    if (opt.shape === 'x') { g.strokeStyle = color; g.beginPath(); g.moveTo(px - r, py - r); g.lineTo(px + r, py + r); g.moveTo(px + r, py - r); g.lineTo(px - r, py + r); g.stroke(); }
  };
  P.text = function (s, x, y, opt) {
    opt = opt || {};
    var g = this.g;
    g.font = (opt.bold ? '700 ' : '') + (opt.size || 12.5) + 'px ' + this.c.body;
    g.fillStyle = opt.color || this.c.ink; g.textAlign = opt.align || 'left'; g.textBaseline = opt.base || 'middle';
    g.fillText(s, (opt.px ? x : this.X(x)) + (opt.dx || 0), (opt.px ? y : this.Y(y)) + (opt.dy || 0));
  };
  P.seg = function (x0, y0, x1, y1, color, opt) {
    opt = opt || {};
    var g = this.g;
    g.strokeStyle = color; g.lineWidth = opt.w || 1.5; g.setLineDash(opt.dash || []); g.lineCap = 'round';
    g.beginPath(); g.moveTo(this.X(x0), this.Y(y0)); g.lineTo(this.X(x1), this.Y(y1)); g.stroke(); g.setLineDash([]);
    if (opt.arrow) {
      var a = Math.atan2(this.Y(y1) - this.Y(y0), this.X(x1) - this.X(x0)), px = this.X(x1), py = this.Y(y1), s = 7;
      g.fillStyle = color; g.beginPath(); g.moveTo(px, py); g.lineTo(px - s * Math.cos(a - 0.4), py - s * Math.sin(a - 0.4)); g.lineTo(px - s * Math.cos(a + 0.4), py - s * Math.sin(a + 0.4)); g.fill();
    }
  };
  P.box = function (x0, y0, x1, y1, fill, alpha, stroke) {
    var g = this.g, px = this.X(x0), py = this.Y(y1), w = this.X(x1) - px, hh = this.Y(y0) - py;
    if (fill) { g.globalAlpha = alpha == null ? 1 : alpha; g.fillStyle = fill; g.fillRect(px, py, w, hh); g.globalAlpha = 1; }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = 1; g.strokeRect(px + 0.5, py + 0.5, w - 1, hh - 1); }
  };
  // A crosshair with a small value box for line charts. series: [{name, color, f(x) -> y}]
  P.crosshair = function (x, series, xname) {
    if (x == null || x < this.x0 || x > this.x1) return;
    var b = this, g = b.g, px = b.X(x);
    g.strokeStyle = b.c.ink2; g.lineWidth = 1; g.setLineDash([3, 3]); g.beginPath(); g.moveTo(px, b.Y(b.y0)); g.lineTo(px, b.Y(b.y1)); g.stroke(); g.setLineDash([]);
    var rows = [(xname || 'x') + ' = ' + fmt(x)];
    series.forEach(function (s) { var y = s.f(x); if (isFinite(y)) { rows.push(s.name + ': ' + (Math.abs(y) < 0.01 && y !== 0 ? y.toExponential(1) : +y.toFixed(3))); b.dot(x, Math.max(b.y0, Math.min(b.y1, y)), s.color, { r: 4 }); } });
    g.font = '12px ' + b.c.body;
    var w = Math.max.apply(null, rows.map(function (r) { return g.measureText(r).width; })) + 14, hh = rows.length * 16 + 8;
    var bx = px + 10 + w > b.w ? px - 10 - w : px + 10, by = b.pad.t + 4;
    g.fillStyle = b.c.board; g.strokeStyle = b.c.rule; g.fillRect(bx, by, w, hh); g.strokeRect(bx + 0.5, by + 0.5, w, hh);
    g.fillStyle = b.c.ink; g.textAlign = 'left'; g.textBaseline = 'top';
    rows.forEach(function (r, i) { g.fillText(r, bx + 7, by + 5 + i * 16); });
  };
  window.Board = Board;

  // ---------- the adapter: a board inside the demo frame ----------
  var Boards = window.Boards = { all: {} };
  var num = function (t) { var v = parseFloat(String(t).replace(/,/g, '').replace('\u2212', '-')); return isFinite(v) ? v : NaN; };
  Boards.add = function (id, def) {
    Boards.all[id] = def;
    window.Demos.reg(id, {
      title: def.title, blurb: def.blurb, unit: def.unit, missions: (def.missions || []).map(function (m) { return { id: m.id, text: m.text }; }),
      mount: function (host, api) {
        var stage = h('div', { class: 'board-stage' }), tray = h('div', { class: 'board-tray ctl' }), out = h('p', { class: 'board-readout', 'aria-live': 'polite' }), legend = h('div', { class: 'legend' });
        host.append(def.tries ? h('ul', { class: 'tries' }, def.tries.map(function (t) { return h('li', null, t); })) : null, stage, legend, out, tray);
        var boards = [], timers = [], seq = 0, alive = true, memo = {};
        var check = function () {
          if (!def.missions) return;
          var text = out.textContent, nums = Array.prototype.map.call(out.querySelectorAll('b'), function (b) { return num(b.textContent); });
          def.missions.forEach(function (m) { try { if (!api.isDone(m.id) && m.when(text, nums, memo)) api.done(m.id); } catch (e) { /* a readout the mission did not expect */ } });
        };
        var ctx = {
          stage: stage, tray: tray, id: id,
          board: function (opt) { var b = new Board(stage, opt); boards.push(b); return b; },
          say: function (html) { out.innerHTML = html; check(); },
          legend: function (items) { legend.textContent = ''; items.forEach(function (it) { var sw = h('i', { class: 'sw ' + (it[2] ? 'dot' : 'line') }); sw.style.background = it[1]; legend.appendChild(h('span', null, sw, it[0])); }); },
          slider: function (label, o, fn) {
            var cid = 'c-' + id + '-' + (++seq), f = o.fmt || function (v) { return String(+(+v).toFixed(3)); };
            var val = h('output', { for: cid }, f(o.value)), inp = h('input', { type: 'range', id: cid, min: o.min, max: o.max, step: o.step || 'any', value: o.value });
            var s = { value: +o.value, set: function (v) { inp.value = v; s.value = +inp.value; val.textContent = f(s.value); } };
            inp.addEventListener('input', function () { s.value = +inp.value; val.textContent = f(s.value); if (fn) fn(s.value); });
            tray.appendChild(h('label', { class: 'slider', for: cid }, h('span', null, label, val), inp));
            return s;
          },
          button: function (label, fn, cls) { var b = h('button', { type: 'button', class: 'btn' + (cls === 'primary' ? ' pri' : cls ? ' ' + cls : ''), onclick: fn }, label); tray.appendChild(b); return b; },
          toggle: function (label, on, fn) {
            var cid = 'c-' + id + '-' + (++seq), inp = h('input', { type: 'checkbox', id: cid }), s = { value: !!on };
            inp.checked = !!on;
            inp.addEventListener('change', function () { s.value = inp.checked; if (fn) fn(s.value); });
            tray.appendChild(h('label', { class: 'check', for: cid }, inp, h('span', null, label)));
            return s;
          },
          select: function (label, options, fn) {
            var cid = 'c-' + id + '-' + (++seq), sel = h('select', { id: cid }, options.map(function (o) { return h('option', { value: o[0] }, o[1]); })), s = { value: options[0][0] };
            sel.addEventListener('change', function () { s.value = sel.value; if (fn) fn(s.value); });
            s.set = function (v) { sel.value = v; s.value = v; };
            tray.appendChild(h('label', { class: 'pick', for: cid }, h('span', null, label), sel));
            return s;
          },
          // run(fn) calls fn about `fps` times a second while playing and on the page; returns {play, stop, playing}
          run: function (fn, fps) {
            var t = { playing: false, id: 0 };
            t.stop = function () { t.playing = false; clearInterval(t.id); };
            t.play = function () { if (t.playing || !alive) return; t.playing = true; t.id = setInterval(function () { if (!document.body.contains(host)) { t.stop(); return; } fn(); }, 1000 / (fps || 20)); };
            timers.push(t);
            return t;
          },
          redraw: function () { boards.forEach(function (b) { b.redraw(); }); }
        };
        def.build(ctx);
        var onTheme = function () { ctx.redraw(); };
        window.addEventListener('themechange', onTheme);
        App.onLeave(function () { alive = false; window.removeEventListener('themechange', onTheme); timers.forEach(function (t) { t.stop(); }); boards.forEach(function (b) { if (b.ro) b.ro.disconnect(); }); });
      }
    });
  };

  // small numeric helpers shared by the illustrations
  var M = window.Mth = {};
  M.rng = function (seed) { var s = seed >>> 0 || 1; return function () { s = (s + 0x6D2B79F5) | 0; var t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  M.gauss = function (r) { var u = 0, v = 0; while (!u) u = r(); v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(6.2832 * v); };
  M.range = function (a, b, n) { var out = []; for (var i = 0; i < n; i++) out.push(a + (b - a) * i / (n - 1)); return out; };
  M.sigmoid = function (x) { return 1 / (1 + Math.exp(-x)); };
  M.softmax = function (v) { var m = Math.max.apply(null, v), e = v.map(function (x) { return Math.exp(x - m); }), s = e.reduce(function (a, b) { return a + b; }, 0); return e.map(function (x) { return x / s; }); };
  M.normal = function (x, mu, sd) { return Math.exp(-0.5 * Math.pow((x - mu) / sd, 2)) / (sd * 2.5066283); };
})();
