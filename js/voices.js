// Spoken character voices using the browser's built-in speech engine (Web Speech API).
// Each character gets its own voice, pitch and pace. Narration stays silent so the pace stays quick.
window.VOICES = (function () {
  const synth = window.speechSynthesis;
  const ok = !!(synth && window.SpeechSynthesisUtterance);
  let enabled = true;
  try { enabled = localStorage.getItem('starlit.voices') !== '0'; } catch (e) {}

  // pitch 0–2, rate 0.1–10. slot picks a different English voice per character where the device has several.
  const PROFILE = {
    guide:     { pitch: 0.55, rate: 0.88, slot: 0, prefer: /daniel|google uk english male|alex|fred|aaron|arthur|male|david|george|ryan/i },
    you:       { pitch: 1.0,  rate: 1.0,  slot: 1 },
    man:       { pitch: 0.8,  rate: 1.08, slot: 2 },
    neighbour: { pitch: 1.15, rate: 1.05, slot: 3 },
    runner:    { pitch: 1.3,  rate: 1.15, slot: 4 },
    youth:     { pitch: 1.1,  rate: 1.2,  slot: 5 },
    crowd:     { pitch: 0.9,  rate: 1.22, slot: 6 },
    weary:     { pitch: 0.75, rate: 0.78, slot: 7 }
  };
  let voices = [];
  const load = () => {
    if (!ok) return;
    const all = synth.getVoices();
    const en = all.filter(v => /^en(-|_|$)/i.test(v.lang));
    voices = (en.length ? en : all).sort((a, b) => (b.localService - a.localService) || a.name.localeCompare(b.name));
  };
  if (ok) { load(); if ('onvoiceschanged' in synth) synth.addEventListener('voiceschanged', load); }

  const pick = who => {
    const p = PROFILE[who] || PROFILE.you; if (!voices.length) return null;
    if (p.prefer) { const v = voices.find(x => p.prefer.test(x.name)); if (v) return v; }
    return voices[p.slot % voices.length];
  };
  const blocked = () => !ok || !enabled || (window.SFX && SFX.isMuted()) || (window.UI && UI.auto);
  const clean = t => String(t).replace(/[“”"]/g, '').replace(/…/g, '...').trim();

  // speak a line; interrupt = cut off whatever is playing (dialogue), otherwise only if quiet (bubbles)
  function speak(text, who, opts) {
    opts = opts || {};
    if (blocked()) return false;
    if (!opts.interrupt && synth.speaking) return false;
    if (opts.interrupt) synth.cancel();
    const p = PROFILE[who] || PROFILE.you;
    const u = new SpeechSynthesisUtterance(clean(text));
    const v = pick(who); if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'en-GB';
    u.pitch = p.pitch * (opts.think ? 0.95 : 1);
    u.rate = p.rate * (opts.think ? 0.92 : 1);
    u.volume = opts.think ? 0.65 : (opts.soft ? 0.7 : 1);
    if (opts.onEnd) { u.onend = opts.onEnd; u.onerror = opts.onEnd; }
    synth.speak(u);
    return true;
  }
  const stop = () => { if (ok) synth.cancel(); };
  // iOS needs the first utterance inside a user gesture
  let primed = false;
  const prime = () => { if (!ok || primed) return; primed = true; try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; synth.speak(u); } catch (e) {} };
  const setEnabled = v => { enabled = v; if (!v) stop(); try { localStorage.setItem('starlit.voices', v ? '1' : '0'); } catch (e) {} };

  return { ok, speak, stop, prime, setEnabled, isEnabled: () => enabled && ok };
})();
