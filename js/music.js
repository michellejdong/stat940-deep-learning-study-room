/* The lo-fi radio. Nothing is downloaded or streamed: the music is made here, note by note, with the Web Audio API.
   A station is a tempo, four jazz chords and a scale. An electric piano plays the chords, a bass the roots, a soft
   drum kit keeps a swung beat, and a few notes of melody drift over the top, all through a low-pass filter with a
   little vinyl crackle. Room sounds (rain, a fireplace, a summer night) are shaped noise. */
(() => {
  'use strict';
  const A = window.App, h = A.h, ic = A.ic, S = () => A.S();
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const STATIONS = [
    { id: 'lamp', name: 'Late lamp', note: 'slow and warm', bpm: 72, cut: 2600, drums: 0.9,
      chords: [[38, [53, 57, 60, 64]], [43, [53, 59, 64, 69]], [36, [52, 55, 59, 62]], [45, [55, 61, 65, 69]]], scale: [69, 72, 74, 76, 79, 81] },
    { id: 'rain', name: 'Rain on glass', note: 'sparse, for reading', bpm: 64, cut: 2100, drums: 0.45,
      chords: [[41, [53, 57, 60, 64]], [40, [52, 55, 59, 62]], [38, [53, 57, 60, 64]], [36, [52, 55, 59, 62]]], scale: [67, 69, 72, 74, 76, 79] },
    { id: 'cup', name: 'Morning cup', note: 'a little brighter', bpm: 82, cut: 3400, drums: 1,
      chords: [[36, [52, 55, 59, 62]], [45, [55, 59, 60, 64]], [38, [53, 57, 60, 64]], [43, [53, 59, 64, 69]]], scale: [72, 74, 76, 79, 81, 84] },
    { id: 'bus', name: 'Night bus', note: 'minor key, steady', bpm: 76, cut: 2400, drums: 0.8,
      chords: [[45, [55, 59, 60, 64]], [41, [57, 60, 64, 67]], [36, [52, 55, 59, 62]], [40, [56, 62, 67, 71]]], scale: [69, 72, 74, 76, 79, 81] }
  ];
  const DEF = { st: 'lamp', vol: 0.6, rain: 0, fire: 0, night: 0, vinyl: 0.5 };
  const prefs = () => { const s = S().set; if (!s.music || typeof s.music !== 'object') s.music = Object.assign({}, DEF); return s.music; };
  const keep = () => { S().set.t = Date.now(); A.save(); };
  let seedN = 12345; const rnd = () => { seedN = (seedN * 1664525 + 1013904223) >>> 0; return seedN / 4294967296; };

  /* ---------- the instrument rack, built on any audio context (live or offline) ---------- */
  function Rack(ctx) {
    const R = { ctx };
    const out = ctx.createGain(); out.gain.value = 0.9;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -20; comp.ratio.value = 3; comp.attack.value = 0.01; comp.release.value = 0.25;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600; lp.Q.value = 0.4;
    const music = ctx.createGain(); music.gain.value = 0.6;          // station volume
    const pump = ctx.createGain(); pump.gain.value = 1;              // ducks the chords a little on every kick
    const amb = ctx.createGain(); amb.gain.value = 1;
    pump.connect(lp); lp.connect(music); music.connect(comp); amb.connect(comp); comp.connect(out);
    const ana = ctx.createAnalyser ? ctx.createAnalyser() : null;
    if (ana) { ana.fftSize = 64; out.connect(ana); }
    out.connect(ctx.destination);
    // slow pitch drift, as from a tape that does not turn quite evenly
    const wow = ctx.createOscillator(), wowG = ctx.createGain(); wow.frequency.value = 0.37; wowG.gain.value = 5; wow.connect(wowG); wow.start();
    const noise = (sec, kind) => { const n = Math.floor(ctx.sampleRate * sec), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); let last = 0; for (let i = 0; i < n; i++) { const w = rnd() * 2 - 1; if (kind === 'brown') { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w; } return b; };
    const white = noise(2, 'white'), brown = noise(3, 'brown');
    const env = (g, t, a, peak, d, sus, len, rel) => { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(Math.max(0.0001, peak * sus), t + a + d); g.gain.setValueAtTime(Math.max(0.0001, peak * sus), Math.max(t + a + d, t + len)); g.gain.exponentialRampToValueAtTime(0.0001, t + len + rel); };
    // electric piano: a fundamental with a detuned twin, soft second and third partials that ring on, and a quick bell above
    R.keys = (midi, t, len, vel) => {
      const f = mtof(midi), g = ctx.createGain(), pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
      env(g, t, 0.012, 0.2 * vel, 0.5, 0.45, len, 0.9);
      // [frequency multiple, detune in cents, level, seconds until this partial has faded (0: it rings with the note)]
      [[1, 0, 1, 0], [1, 7, 0.55, 0], [2, 3, 0.5, 0], [3, -3, 0.3, 1.4], [4, -4, 0.3, 0.5], [6, 0, 0.12, 0.18]].forEach(([mult, det, lvl, fade], k) => {
        const o = ctx.createOscillator(), og = ctx.createGain(); o.type = k >= 4 ? 'triangle' : 'sine'; o.frequency.value = f * mult; o.detune.value = det; wowG.connect(o.detune);
        og.gain.value = lvl; if (fade) { og.gain.setValueAtTime(lvl, t); og.gain.exponentialRampToValueAtTime(0.001, t + fade); }
        o.connect(og); og.connect(g); o.start(t); o.stop(t + len + 1.1);
      });
      if (pan) { pan.pan.value = (midi % 7 - 3) / 9; g.connect(pan); pan.connect(pump); } else g.connect(pump);
    };
    // bass: a triangle under a low-pass, with a little of the octave above so that small speakers still carry the line
    R.bass = (midi, t, len, vel) => { const o = ctx.createOscillator(), o2 = ctx.createOscillator(), g2 = ctx.createGain(), g = ctx.createGain(), f = ctx.createBiquadFilter(); o.type = 'triangle'; o.frequency.value = mtof(midi); o2.type = 'sine'; o2.frequency.value = mtof(midi + 12); g2.gain.value = 0.5; f.type = 'lowpass'; f.frequency.value = 520; env(g, t, 0.02, 0.2 * vel, 0.25, 0.7, len, 0.25); o.connect(f); o2.connect(g2); g2.connect(f); f.connect(g); g.connect(lp); o.start(t); o2.start(t); o.stop(t + len + 0.4); o2.stop(t + len + 0.4); };
    R.lead = (midi, t, len, vel) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = mtof(midi); wowG.connect(o.detune); env(g, t, 0.03, 0.16 * vel, 0.4, 0.3, len, 1.2); o.connect(g); const o2 = ctx.createOscillator(), g2 = ctx.createGain(); o2.type = 'sine'; o2.frequency.value = mtof(midi + 12); g2.gain.value = 0.3; o2.connect(g2); g2.connect(g); o2.start(t); o2.stop(t + len + 1.4); g.connect(pump); const d = ctx.createDelay(1), dg = ctx.createGain(); d.delayTime.value = 0.42; dg.gain.value = 0.3; g.connect(d); d.connect(dg); dg.connect(pump); o.start(t); o.stop(t + len + 1.4); };
    R.kick = (t, vel) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(118, t); o.frequency.exponentialRampToValueAtTime(44, t + 0.13); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.46 * vel, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3); o.connect(g); g.connect(music); o.start(t); o.stop(t + 0.32); pump.gain.cancelScheduledValues(t); pump.gain.setValueAtTime(1, t); pump.gain.linearRampToValueAtTime(0.72, t + 0.02); pump.gain.linearRampToValueAtTime(1, t + 0.3); };
    const burst = (t, dur, type, freq, q, peak, dest) => { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = white; s.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(f); f.connect(g); g.connect(dest); s.start(t, rnd() * 1.5); s.stop(t + dur + 0.05); };
    R.snare = (t, vel) => { burst(t, 0.2, 'bandpass', 1900, 0.6, 0.6 * vel, lp); const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.value = 185; g.gain.setValueAtTime(0.1 * vel, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09); o.connect(g); g.connect(lp); o.start(t); o.stop(t + 0.1); };
    R.hat = (t, vel, open) => burst(t, open ? 0.22 : 0.045, 'highpass', 5200, 0.5, 0.18 * vel, music);
    // room sounds: looped noise through filters, each with its own level
    const layer = (buf, type, freq, q, lvl) => { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = buf; s.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(amb); s.start(); return { g, lvl }; };
    const L = R.layers = { rain: layer(white, 'bandpass', 1500, 0.35, 0.16), rain2: layer(white, 'highpass', 5200, 0.3, 0.035), fire: layer(brown, 'lowpass', 520, 0.4, 0.5), night: layer(brown, 'bandpass', 300, 0.6, 0.22), vinyl: layer(white, 'highpass', 2600, 0.3, 0.022) };
    R.setLayer = (name, v) => { const t = ctx.currentTime; (name === 'rain' ? [L.rain, L.rain2] : [L[name]]).forEach((l) => l.g.gain.setTargetAtTime(v * l.lvl, t, 0.3)); };
    R.pop = (t, kind, v) => { if (kind === 'fire') burst(t, 0.02 + rnd() * 0.03, 'bandpass', 900 + rnd() * 2600, 2, 0.16 * v * (0.3 + rnd()), amb); else if (kind === 'vinyl') burst(t, 0.006, 'highpass', 1800, 0.5, 0.05 * v * (0.3 + rnd()), amb); else if (kind === 'night') { for (let k = 0; k < 4; k++) { const o = ctx.createOscillator(), g = ctx.createGain(), tt = t + k * 0.055; o.frequency.value = 4300 + rnd() * 120; g.gain.setValueAtTime(0.0001, tt); g.gain.linearRampToValueAtTime(0.012 * v, tt + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, tt + 0.04); o.connect(g); g.connect(amb); o.start(tt); o.stop(tt + 0.05); } } };
    R.out = out; R.music = music; R.lp = lp; R.ana = ana;
    return R;
  }

  /* ---------- the player: schedules one swung eighth note at a time, a little ahead of the clock ---------- */
  function Player(rack, st) {
    const P = { step: 0, bar: 0, t: 0, st };
    const beat = () => 60 / P.st.bpm;
    P.schedule = (until) => {
      while (P.t < until) {
        const b = beat(), s = P.step, t = P.t + (s % 2 ? b * 0.08 : 0), chord = P.st.chords[P.bar % 4], dens = P.st.drums, human = () => (rnd() - 0.5) * 0.012;
        if (s === 0) {
          chord[1].forEach((m, k) => rack.keys(m, t + k * 0.018 + human(), b * 3.2, 0.8 + rnd() * 0.25));
          rack.bass(chord[0], t, b * 1.6, 1);
          rack.lp.frequency.setTargetAtTime(P.st.cut * (0.9 + 0.2 * rnd()), t, 0.4);
        }
        if (s === 5 && rnd() < 0.55) chord[1].slice(1).forEach((m, k) => rack.keys(m, t + k * 0.015, b * 1.2, 0.55));
        if (s === 6 && rnd() < 0.5) rack.bass(chord[0] + (rnd() < 0.3 ? 7 : 0), t, b * 0.8, 0.7);
        if (dens > 0.2) {
          if (s === 0 || (s === 5 && rnd() < 0.6 * dens) || (s === 3 && rnd() < 0.25 * dens)) rack.kick(t + human(), s === 0 ? 1 : 0.75);
          if (s === 2 || s === 6) rack.snare(t + 0.012 + human(), 0.8 + rnd() * 0.2);
          if (rnd() < 0.5 + 0.45 * dens) rack.hat(t + human(), s % 2 ? 0.5 : 0.9, s === 7 && rnd() < 0.2);
        }
        // a few notes of melody, every other bar, never crowded
        if (P.bar % 2 === 1 && (s === 0 || s === 3 || s === 4 || s === 6) && rnd() < 0.5) rack.lead(P.st.scale[Math.floor(rnd() * P.st.scale.length)], t + human(), b * (0.6 + rnd()), 0.7 + rnd() * 0.3);
        P.step++; P.t += b / 2;
        if (P.step === 8) { P.step = 0; P.bar++; }
      }
    };
    return P;
  }

  /* ---------- live state ---------- */
  let ctx = null, rack = null, player = null, timer = 0, on = false, popT = 0; const listeners = new Set();
  const tell = () => { listeners.forEach((f) => { try { f(on); } catch (e) { /* a listener must not stop the music */ } }); const b = document.getElementById('musicbtn'); if (b) b.classList.toggle('live', on); };
  const station = () => STATIONS.find((s) => s.id === prefs().st) || STATIONS[0];
  const applyLevels = () => { if (!rack) return; const p = prefs(), t = ctx.currentTime; rack.music.gain.setTargetAtTime(on ? p.vol * 0.9 : 0.0001, t, 0.15); ['rain', 'fire', 'night', 'vinyl'].forEach((k) => rack.setLayer(k, k === 'vinyl' ? (on ? p.vinyl : 0) : p[k])); };
  const loop = () => {
    if (!ctx) return;
    const ahead = document.hidden ? 2.2 : 0.35, p = prefs();
    if (on) player.schedule(ctx.currentTime + ahead);
    // crackle and pops of the room sounds, scattered at random
    while (popT < ctx.currentTime + ahead) { popT += 0.04 + rnd() * 0.22; if (p.fire > 0.02 && rnd() < 0.5) rack.pop(popT, 'fire', p.fire); if (on && p.vinyl > 0.02 && rnd() < 0.35) rack.pop(popT, 'vinyl', p.vinyl); if (p.night > 0.02 && rnd() < 0.06) rack.pop(popT, 'night', p.night); }
  };
  const ensure = () => {
    if (ctx) return true;
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
    try { ctx = new AC(); rack = Rack(ctx); } catch (e) { ctx = null; return false; }
    popT = ctx.currentTime; timer = setInterval(loop, 60);
    document.addEventListener('visibilitychange', loop);
    return true;
  };
  const M = A.music = {
    stations: STATIONS, playing: () => on, available: () => !!(window.AudioContext || window.webkitAudioContext),
    onChange(f) { listeners.add(f); return () => listeners.delete(f); },
    // must be called from a click: browsers only start sound on a gesture
    play() {
      if (!ensure()) { A.toast('This browser cannot play sound here.', '', 'x'); return; }
      ctx.resume().catch(() => {});
      player = Player(rack, station()); player.t = ctx.currentTime + 0.08; on = true; applyLevels(); loop(); tell(); A.flag('x.music');
    },
    pause() { on = false; applyLevels(); tell(); },
    flip() { if (on) M.pause(); else M.play(); },
    tune(id) { prefs().st = id; keep(); if (on) { const t = player ? player.t : 0; player = Player(rack, station()); player.t = Math.max(ctx.currentTime + 0.05, t); } tell(); },
    next() { const i = STATIONS.findIndex((s) => s.id === prefs().st); M.tune(STATIONS[(i + 1) % STATIONS.length].id); },
    set(k, v) { prefs()[k] = v; keep(); if (k !== 'vol' && k !== 'vinyl' && v > 0 && !ctx) { if (ensure()) ctx.resume().catch(() => {}); } applyLevels(); },
    levels() { if (!rack || !rack.ana) return null; const d = new Uint8Array(rack.ana.frequencyBinCount); rack.ana.getByteFrequencyData(d); return d; },
    toggle(anchor) { if (panelEl) closePanel(); else openPanel(anchor); },
    // Renders a few seconds without a sound card and measures them, to check that the music is neither silent nor clipping.
    async measure(id, seconds, raw) {
      const OC = window.OfflineAudioContext || window.webkitOfflineAudioContext, sr = 22050, oc = new OC(2, Math.floor(sr * seconds), sr), r = Rack(oc), st = STATIONS.find((s) => s.id === id) || STATIONS[0];
      r.music.gain.value = 0.54; r.setLayer('vinyl', 0.5); const pl = Player(r, st); pl.t = 0.05; pl.schedule(seconds);
      const buf = await oc.startRendering(), d = buf.getChannelData(0); let peak = 0, sum = 0, zc = 0; const secs = [];
      for (let s = 0; s < seconds; s++) { let q = 0; for (let i = s * sr; i < (s + 1) * sr && i < d.length; i++) q += d[i] * d[i]; secs.push(+Math.sqrt(q / sr).toFixed(4)); }
      for (let i = 0; i < d.length; i++) { const v = Math.abs(d[i]); if (v > peak) peak = v; sum += d[i] * d[i]; if (i && (d[i] >= 0) !== (d[i - 1] >= 0)) zc++; }
      const res = { station: st.id, peak: +peak.toFixed(3), rms: +Math.sqrt(sum / d.length).toFixed(4), crossingsPerSecond: Math.round(zc / seconds), perSecond: secs };
      if (raw) { const i16 = new Int16Array(d.length); for (let i = 0; i < d.length; i++) i16[i] = Math.max(-32767, Math.min(32767, Math.round(d[i] * 32767))); const u8 = new Uint8Array(i16.buffer); let bin = ''; for (let i = 0; i < u8.length; i += 8192) bin += String.fromCharCode.apply(null, u8.subarray(i, i + 8192)); res.pcm = btoa(bin); res.rate = sr; }
      return res;
    }
  };

  /* ---------- the little radio panel ---------- */
  let panelEl = null, vizT = 0;
  const closePanel = () => { if (!panelEl) return; panelEl.remove(); panelEl = null; clearInterval(vizT); document.removeEventListener('pointerdown', outside, true); document.removeEventListener('keydown', esc); };
  const outside = (e) => { if (panelEl && !panelEl.contains(e.target) && !e.target.closest('#musicbtn')) closePanel(); };
  const esc = (e) => { if (e.key === 'Escape') closePanel(); };
  function openPanel(anchor) {
    const p = prefs(), bars = h('div', { class: 'eq-bars', 'aria-hidden': 'true' }, Array.from({ length: 14 }, () => h('i')));
    const playB = h('button', { type: 'button', class: 'radio-play', onclick: () => { M.flip(); paint(); } });
    const list = h('div', { class: 'radio-stations', role: 'group', 'aria-label': 'Station' });
    const sl = (label, key, icon) => { const inp = h('input', { type: 'range', min: 0, max: 1, step: 0.05, value: p[key], 'aria-label': label }); inp.addEventListener('input', () => M.set(key, +inp.value)); return h('label', { class: 'radio-sl' }, ic(icon), h('span', null, label), inp); };
    const paint = () => {
      playB.replaceChildren(ic(on ? 'pause' : 'play'), h('span', null, on ? 'Pause' : 'Play')); playB.setAttribute('aria-pressed', String(on));
      list.replaceChildren(...STATIONS.map((s) => h('button', { type: 'button', class: 'radio-st', 'aria-pressed': String(s.id === prefs().st), onclick: () => { M.tune(s.id); if (!on) M.play(); paint(); } }, h('b', null, s.name), h('small', null, s.note))));
      panelEl.classList.toggle('playing', on);
    };
    panelEl = h('div', { class: 'radio', role: 'dialog', 'aria-label': 'Lo-fi radio' },
      h('div', { class: 'radio-head' }, h('div', null, h('strong', null, 'Lo-fi radio'), h('p', { class: 'small muted' }, 'Made in your browser as it plays. No two bars are the same.')), h('button', { type: 'button', class: 'iconbtn', 'aria-label': 'Close', onclick: closePanel }, ic('x'))),
      h('div', { class: 'radio-now' }, playB, bars),
      list, sl('Music', 'vol', 'volume'), sl('Vinyl crackle', 'vinyl', 'music'),
      h('p', { class: 'radio-h' }, 'Room sounds'), sl('Rain', 'rain', 'rain'), sl('Fireplace', 'fire', 'flame'), sl('Summer night', 'night', 'moon'));
    document.body.append(panelEl);
    const r = anchor && anchor.getBoundingClientRect ? anchor.getBoundingClientRect() : { right: innerWidth - 16, bottom: 56 };
    panelEl.style.top = Math.min(innerHeight - 40, r.bottom + 8) + 'px'; panelEl.style.right = Math.max(8, innerWidth - r.right - 8) + 'px';
    paint();
    vizT = setInterval(() => { const d = on ? M.levels() : null; bars.childNodes.forEach((b, i) => { b.style.height = (d ? 10 + (d[1 + i] / 255) * 90 : 10) + '%'; }); }, 90);
    setTimeout(() => { document.addEventListener('pointerdown', outside, true); document.addEventListener('keydown', esc); }, 0);
    playB.focus();
  }
})();
