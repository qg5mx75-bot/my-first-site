// Spoken voices. Recorded clips (audio/voice/*.mp3, natural AI voices made with Kokoro) play when a line has one;
// otherwise characters fall back to the browser's speech engine. The narrator speaks only from recordings.
window.VOICES = (function () {
  const synth = window.speechSynthesis;
  const ok = !!(synth && window.SpeechSynthesisUtterance); // browser speech, used only as a fallback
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
  const blocked = () => !enabled || (window.SFX && SFX.isMuted()) || (window.UI && UI.auto);
  const clean = t => String(t).replace(/[“”"]/g, '').replace(/…/g, '...').replace(/\s+/g, ' ').trim();
  // stable key for a recorded line: FNV-1a over speaker + text
  const keyOf = (who, text) => { const s = who + '|' + clean(text); let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(36); };
  const CLIPS = window.VOICE_CLIPS || {};          // key -> true, from js/voice-clips.js
  const BASE = 'audio/voice/';

  // two channels: main (narration + dialogue, interrupts) and side (bubbles + thoughts, never talks over main)
  const mk = () => { const a = new Audio(); a.preload = 'auto'; return a; };
  const main = mk(), side = mk();
  let pendingSide = null;
  const busy = a => !a.paused && !a.ended;
  main.addEventListener('ended', () => { if (pendingSide && Date.now() - pendingSide.at < 4000) { const p = pendingSide; pendingSide = null; playOn(side, p.key, p.vol); } else pendingSide = null; });
  function playOn(a, key, vol) {
    a.pause(); a.src = BASE + key + '.mp3'; a.volume = vol; a.currentTime = 0;
    const pr = a.play(); if (pr && pr.catch) pr.catch(() => {});
  }
  function synthSpeak(text, who, opts) {
    if (!ok || who === 'narrator') return false;
    if (!opts.interrupt && synth.speaking) return false;
    if (opts.interrupt) synth.cancel();
    const p = PROFILE[who] || PROFILE.you;
    const u = new SpeechSynthesisUtterance(clean(text));
    const v = pick(who); if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'en-GB';
    u.pitch = p.pitch; u.rate = p.rate * (opts.think ? 0.92 : 1); u.volume = opts.think ? 0.65 : (opts.soft ? 0.7 : 1);
    synth.speak(u); return true;
  }

  // speak a line; interrupt = main channel (cuts whatever was playing), otherwise side channel
  function speak(text, who, opts) {
    opts = opts || {}; who = who || 'narrator';
    const key = keyOf(who, text);
    if (window.__voiceCapture) window.__voiceCapture.push({ key, who, text: clean(text) });
    if (blocked()) return false;
    if (!CLIPS[key]) return synthSpeak(text, who, opts);
    const vol = opts.think ? 0.7 : opts.soft ? 0.8 : 1;
    if (opts.interrupt) { if (ok) synth.cancel(); pendingSide = null; side.pause(); playOn(main, key, vol); return true; }
    if (busy(side)) return false;
    if (busy(main)) { pendingSide = { key, vol, at: Date.now() }; return true; }
    playOn(side, key, vol); return true;
  }
  // read several lines one after another on the main channel (ending card)
  function speakSeq(lines, who) {
    let i = 0; const next = () => { if (i >= lines.length) { main.removeEventListener('ended', next); return; } speak(lines[i++], who, { interrupt: true }); };
    main.removeEventListener('ended', main._seq || (() => {})); main._seq = next; main.addEventListener('ended', next); next();
  }
  const stop = () => { if (ok) synth.cancel(); main.pause(); side.pause(); pendingSide = null; if (main._seq) main.removeEventListener('ended', main._seq); };
  // iOS/Safari need audio started inside a user gesture
  let primed = false;
  const SILENT = BASE + 'silence.mp3';
  const prime = () => {
    if (primed) return; primed = true;
    try { if (ok) { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; synth.speak(u); } } catch (e) {}
    [main, side].forEach(a => { a.src = SILENT; a.volume = 0; const pr = a.play(); if (pr && pr.catch) pr.catch(() => {}); });
  };
  const setEnabled = v => { enabled = v; if (!v) stop(); try { localStorage.setItem('starlit.voices', v ? '1' : '0'); } catch (e) {} };
  const hasClips = Object.keys(CLIPS).length > 0;

  return { ok: ok || hasClips, speak, speakSeq, stop, prime, setEnabled, keyOf, isEnabled: () => enabled && (ok || hasClips) };
})();
