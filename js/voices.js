// Spoken character voices using the browser's built-in speech engine (Web Speech API).
// Each character gets its own voice, pitch and pace. Narration stays silent so the pace stays quick.
window.VOICES = (function () {
  const synth = window.speechSynthesis;
  const ok = !!(synth && window.SpeechSynthesisUtterance);
  let enabled = true;
  try { enabled = localStorage.getItem('starlit.voices') !== '0'; } catch (e) {}

  // pitch 0–2, rate 0.1–10. slot picks a different English voice per character where the device has several.
  // Pitch stays near 1: big pitch shifts are what make synthetic voices sound robotic.
  // Characters differ mainly by voice (male/female, accent) and pace.
  const PROFILE = {
    guide:     { pitch: 0.9,  rate: 0.9,  slot: 0, male: true, accent: /en-gb/i },
    you:       { pitch: 1.0,  rate: 1.0,  slot: 1 },
    man:       { pitch: 0.95, rate: 1.05, slot: 2, male: true, accent: /en-us/i },
    neighbour: { pitch: 1.03, rate: 1.0,  slot: 3, male: true },
    laugher:   { pitch: 1.0,  rate: 1.1,  slot: 8, male: true },
    runner:    { pitch: 1.08, rate: 1.12, slot: 4, male: true },
    youth:     { pitch: 1.05, rate: 1.12, slot: 5, male: true, accent: /en-us/i },
    crowd:     { pitch: 0.97, rate: 1.15, slot: 6, male: true },
    weary:     { pitch: 0.92, rate: 0.85, slot: 7, male: true }
  };
  const MALE = /daniel|george|arthur|oliver|ryan|guy|davis|tony|jason|andrew|brian|christopher|eric|roger|steffan|thomas|aaron|alex|fred|tom|rishi|male|lee|gordon|reed|ralph|eddy|grandpa|david|mark|james|william|liam/i;
  const FEMALE = /female|samantha|karen|moira|tessa|serena|kate|susan|zira|hazel|libby|sonia|jenny|aria|emma|michelle|ava|allison|victoria|fiona|veena|nicky|joanna|salli|kimberly|ivy|kendra|amy|olivia|sara|martha|catherine/i;
  // higher = more natural sounding
  const quality = v => (/natural|neural|online/i.test(v.name) ? 40 : 0) + (/premium|enhanced|siri/i.test(v.name) ? 30 : 0) +
    (/google/i.test(v.name) ? 18 : 0) + (/microsoft/i.test(v.name) && !/online/i.test(v.name) ? -10 : 0) + (/espeak|robot|zarvox|trinoids|whisper|bad news|bells|boing|bubbles|cellos|jester|organ|superstar|wobble|albert|bahh|junior|good news|pipe/i.test(v.name) ? -100 : 0);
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
    const usable = voices.filter(v => quality(v) > -50);
    const pool = usable.length ? usable : voices;
    const score = v => quality(v) + (p.male && MALE.test(v.name) ? 25 : 0) + (p.male && FEMALE.test(v.name) ? -40 : 0) + (p.accent && p.accent.test(v.lang) ? 8 : 0);
    const ranked = pool.slice().sort((a, b) => score(b) - score(a));
    // spread characters across the best few voices so they don't all sound alike
    const top = ranked.filter(v => score(v) >= score(ranked[0]) - 30);
    return (top.length ? top : ranked)[p.slot % (top.length || ranked.length)];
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
