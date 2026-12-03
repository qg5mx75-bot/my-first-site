// All sound is synthesized with the Web Audio API. Starts after the first user gesture.
window.SFX = (function () {
  let ctx = null, master = null, muted = false, noiseBuf = null;
  let wind = null, night = null, engine = null;
  try { muted = localStorage.getItem('starlit.muted') === '1'; } catch (e) {}

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = muted ? 0 : 0.8; master.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    let b = 0;
    for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; b = 0.98 * b + 0.02 * w * 6; d[i] = w * 0.5 + b * 0.5; }
    startWind(); startNight();
  }
  const now = () => ctx.currentTime;
  function noise() { const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true; return s; }

  function startWind() {
    const src = noise(); const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 500; bp.Q.value = 0.7;
    const g = ctx.createGain(); g.gain.value = 0;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.09; const lg = ctx.createGain(); lg.gain.value = 260;
    lfo.connect(lg); lg.connect(bp.frequency);
    const lfo2 = ctx.createOscillator(); lfo2.frequency.value = 0.13; const lg2 = ctx.createGain(); lg2.gain.value = 0.04;
    lfo2.connect(lg2); lg2.connect(g.gain);
    src.connect(bp); bp.connect(g); g.connect(master); src.start(); lfo.start(); lfo2.start();
    wind = { g, base: 0.08 }; g.gain.setTargetAtTime(0.08, now(), 2);
  }
  function startNight() {
    // soft drone + crickets
    const g = ctx.createGain(); g.gain.value = 0; g.connect(master);
    const o1 = ctx.createOscillator(); o1.type = 'sine'; o1.frequency.value = 110;
    const o2 = ctx.createOscillator(); o2.type = 'sine'; o2.frequency.value = 164.8;
    const dg = ctx.createGain(); dg.gain.value = 0.05; o1.connect(dg); o2.connect(dg); dg.connect(g); o1.start(); o2.start();
    const cr = ctx.createOscillator(); cr.frequency.value = 4300; const cg = ctx.createGain(); cg.gain.value = 0;
    const am = ctx.createOscillator(); am.type = 'square'; am.frequency.value = 18; const amg = ctx.createGain(); amg.gain.value = 0.012;
    am.connect(amg); amg.connect(cg.gain); const slow = ctx.createOscillator(); slow.frequency.value = 0.35; const sg = ctx.createGain(); sg.gain.value = 0.012;
    slow.connect(sg); sg.connect(cg.gain);
    cr.connect(cg); cg.connect(g); cr.start(); am.start(); slow.start();
    night = { g };
  }
  function setAmbience(daylight, windAmt) {
    if (!ctx) return;
    wind.g.gain.setTargetAtTime(0.03 + windAmt * 0.12, now(), 1.5);
    night.g.gain.setTargetAtTime(Math.max(0, 1 - daylight * 2) * 0.9, now(), 2);
  }
  function env(g, t, a, peak, dcy) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dcy); }

  function step(vol) {
    if (!ctx || muted) return;
    const t = now(); const s = noise(); const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 700 + Math.random() * 400;
    const g = ctx.createGain(); env(g, t, 0.01, 0.12 * (vol || 1), 0.11);
    s.connect(f); f.connect(g); g.connect(master); s.start(t, Math.random()); s.stop(t + 0.2);
  }
  function whistle(long) {
    if (!ctx) return;
    const t = now(); const dur = long ? 0.9 : 0.55;
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = 2650;
    const o2 = ctx.createOscillator(); o2.type = 'triangle'; o2.frequency.value = 2665;
    const tr = ctx.createOscillator(); tr.frequency.value = 32; const tg = ctx.createGain(); tg.gain.value = 70;
    tr.connect(tg); tg.connect(o.frequency); tg.connect(o2.frequency);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16, t + 0.03);
    g.gain.setValueAtTime(0.16, t + dur - 0.08); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2700; bp.Q.value = 3;
    const ns = noise(); const ng = ctx.createGain(); env(ng, t, 0.02, 0.05, dur);
    o.connect(g); o2.connect(g); ns.connect(bp); bp.connect(ng); ng.connect(master); g.connect(master);
    [o, o2, tr].forEach(x => { x.start(t); x.stop(t + dur + 0.05); }); ns.start(t); ns.stop(t + dur + 0.1);
  }
  function engineStart() {
    if (!ctx || engine) return;
    const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 42;
    const o2 = ctx.createOscillator(); o2.type = 'square'; o2.frequency.value = 21;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 260;
    const g = ctx.createGain(); g.gain.value = 0;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 9; const lg = ctx.createGain(); lg.gain.value = 4; lfo.connect(lg); lg.connect(o.frequency);
    o.connect(lp); o2.connect(lp); lp.connect(g); g.connect(master); o.start(); o2.start(); lfo.start();
    g.gain.setTargetAtTime(0.05, now(), 0.4);
    engine = { o, o2, g, lfo, lp };
  }
  function engineLevel(v) { if (engine) engine.g.gain.setTargetAtTime(0.02 + 0.06 * v, now(), 0.3); }
  function engineRev() {
    if (!engine) engineStart(); if (!engine) return;
    const t = now();
    engine.o.frequency.setTargetAtTime(95, t, 0.25); engine.o2.frequency.setTargetAtTime(48, t, 0.25); engine.lp.frequency.setTargetAtTime(700, t, 0.3);
    engine.g.gain.setTargetAtTime(0.14, t, 0.2);
    engine.o.frequency.setTargetAtTime(70, t + 1.2, 0.8);
    engine.g.gain.setTargetAtTime(0.0001, t + 1.6, 1.6);
    const e = engine; engine = null; setTimeout(() => { try { e.o.stop(); e.o2.stop(); e.lfo.stop(); } catch (x) {} }, 9000);
  }
  function engineStop() { if (!engine) return; const e = engine; engine = null; e.g.gain.setTargetAtTime(0.0001, now(), 0.3); setTimeout(() => { try { e.o.stop(); e.o2.stop(); e.lfo.stop(); } catch (x) {} }, 1500); }
  function roar() {
    if (!ctx) return;
    const t = now();
    [300, 520, 800, 1150].forEach((f, i) => {
      const s = noise(); const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = 4;
      const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22 - i * 0.03, t + 0.35 + i * 0.05);
      g.gain.setTargetAtTime(0.0001, t + 1.8, 0.5);
      const lfo = ctx.createOscillator(); lfo.frequency.value = 3 + i * 1.7; const lg = ctx.createGain(); lg.gain.value = f * 0.25; lfo.connect(lg); lg.connect(bp.frequency);
      s.connect(bp); bp.connect(g); g.connect(master); s.start(t, Math.random()); s.stop(t + 3.5); lfo.start(t); lfo.stop(t + 3.5);
    });
  }
  function slap() {
    if (!ctx) return;
    const t = now(); const s = noise(); const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1200;
    const g = ctx.createGain(); env(g, t, 0.002, 0.9, 0.12); s.connect(hp); hp.connect(g); g.connect(master); s.start(t); s.stop(t + 0.2);
    const o = ctx.createOscillator(); o.frequency.setValueAtTime(180, t); o.frequency.exponentialRampToValueAtTime(60, t + 0.15);
    const og = ctx.createGain(); env(og, t, 0.002, 0.4, 0.15); o.connect(og); og.connect(master); o.start(t); o.stop(t + 0.2);
  }
  function tone(freq, dur, type, vol, delay) {
    if (!ctx) return;
    const t = now() + (delay || 0); const o = ctx.createOscillator(); o.type = type || 'sine'; o.frequency.value = freq;
    const g = ctx.createGain(); env(g, t, 0.01, vol || 0.08, dur); o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
  }
  const click = () => tone(880, 0.06, 'triangle', 0.04);
  const good = () => { tone(660, 0.12, 'triangle', 0.06); tone(990, 0.18, 'triangle', 0.05, 0.08); };
  const bad = () => { tone(220, 0.25, 'sawtooth', 0.04); };
  const chime = () => { [523, 659, 784, 1046].forEach((f, i) => tone(f, 1.4, 'sine', 0.06, i * 0.18)); };
  const match = () => { if (!ctx) return; const t = now(); const s = noise(); const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 2500; const g = ctx.createGain(); env(g, t, 0.005, 0.3, 0.35); s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + 0.5); };
  const laugh = () => { for (let i = 0; i < 4; i++) tone(240 - i * 12, 0.09, 'sawtooth', 0.035, i * 0.13); };

  const VOICE = { guide: 95, you: 150, man: 130, neighbour: 165, runner: 190, laugher: 140, youth: 175, crowd: 120, weary: 115 };
  let lastVoice = 0;
  function voice(who) {
    if (!ctx || muted) return; const t = now(); if (t - lastVoice < 0.07) return; lastVoice = t;
    const f = (VOICE[who] || 140) * (0.9 + Math.random() * 0.25);
    const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * (0.85 + Math.random() * 0.3), t + 0.08);
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 500 + Math.random() * 700; bp.Q.value = 2.5;
    const g = ctx.createGain(); env(g, t, 0.01, 0.035, 0.08); o.connect(bp); bp.connect(g); g.connect(master); o.start(t); o.stop(t + 0.12);
  }
  function dice() { if (!ctx) return; for (let i = 0; i < 9; i++) { const t = now() + i * 0.1 + Math.random() * 0.04; const s = noise(); const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2200 + Math.random() * 1800; f.Q.value = 6; const g = ctx.createGain(); env(g, t, 0.002, 0.25, 0.05); s.connect(f); f.connect(g); g.connect(master); s.start(t, Math.random()); s.stop(t + 0.08); } }
  const tick = () => tone(1800 + Math.random() * 400, 0.03, 'square', 0.015);
  function gong() { if (!ctx) return; [98, 147, 196.5, 294].forEach((f, i) => tone(f, 2.6 - i * 0.4, 'sine', 0.07 - i * 0.012)); const t = now(); const s = noise(); const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 400; const g = ctx.createGain(); env(g, t, 0.01, 0.08, 0.6); s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + 0.8); }
  function setMuted(m) {
    muted = m; try { localStorage.setItem('starlit.muted', m ? '1' : '0'); } catch (e) {}
    if (master) master.gain.setTargetAtTime(m ? 0 : 0.8, now(), 0.1);
  }
  return { init, setAmbience, step, whistle, engineStart, engineLevel, engineRev, engineStop, roar, slap, click, good, bad, chime, match, laugh,
    voice, dice, tick, gong, setMuted, isMuted: () => muted };
})();
