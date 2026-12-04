// The five mini-games. Each opens with a one-line goal and a 3-2-1 countdown, shows almost no text while
// playing (big icons, a time bar, floating PERFECT/MISS judgements), and ends with a short result card.
// Each resolves with a result object; none can block the story (Skip is always there).
window.MG = (function () {
  const $ = UI.$;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const fast = () => WORLD.fast < 0.2;
  const sleep = ms => new Promise(r => setTimeout(r, fast() ? Math.min(ms, 15) : ms));

  const KEY = k => `<kbd>${k}</kbd>`;
  const TAP = '<span class="tapi"><svg viewBox="0 0 24 24"><path d="M9 11V5a2 2 0 0 1 4 0v6l4 1a2 2 0 0 1 1.6 2.3L18 20H10l-4-5a1.6 1.6 0 0 1 2.4-2.1L9 14"/></svg>tap</span>';

  // ---------- shared shell ----------
  function shell(o) {
    UI.hideNarr(); WORLD.resetCam(); UI.clearBubbles();
    const mg = $('mg'); mg.className = 'mg-' + o.kind;
    $('mg-title').textContent = o.title;
    $('mg-help').innerHTML = `<span class="goal">${o.goal}</span><span class="ctrls">${o.ctrls || ''}</span>`;
    $('mg-body').innerHTML = `<div class="mg-prog"><i></i></div>${o.html}`;
    mg.classList.remove('hidden');
    let skipFn = null, ended = false; const skipBtn = $('mg-skip');
    const onSkip = () => { ended = true; hideSplash(); skipFn && skipFn(); };
    skipBtn.addEventListener('click', onSkip);
    const keys = { down: e => { if (e.key === 'Escape') { onSkip(); return true; } return false; } };
    UI.pushKeys(keys);
    const bar = $('mg-body').querySelector('.mg-prog i');
    const sp = $('mg-splash');
    function hideSplash() { sp.className = 'hidden'; sp.innerHTML = ''; }
    return {
      body: $('mg-body'), q: s => $('mg-body').querySelector(s),
      get ended() { return ended; },
      onSkip: f => (skipFn = f),
      prog: f => { bar.style.width = Math.max(0, Math.min(1, f)) * 100 + '%'; },
      // big goal card, then 3-2-1-GO
      async intro(big, go) {
        sp.className = 'goal'; sp.innerHTML = `<b>${big}</b><small>${o.ctrls || ''}</small>`;
        await sleep(1500); if (ended) return;
        for (const n of ['3', '2', '1']) { sp.className = 'count'; sp.innerHTML = `<b>${n}</b>`; window.SFX && SFX.tick(); await sleep(480); if (ended) return; }
        sp.className = 'go'; sp.innerHTML = `<b>${go || 'GO!'}</b>`; window.SFX && SFX.good();
        setTimeout(() => { if (sp.className === 'go') hideSplash(); }, fast() ? 10 : 650);
      },
      fx(text, cls) {
        if (fast()) return; const f = document.createElement('div'); f.className = 'mgfx ' + (cls || ''); f.textContent = text;
        f.style.setProperty('--dx', (Math.random() * 60 - 30).toFixed(0) + 'px');
        $('mg-fx').appendChild(f); setTimeout(() => f.remove(), 900);
      },
      async result(title, sub, cls) {
        if (ended) return; ended = true;
        sp.className = 'result ' + (cls || ''); sp.innerHTML = `<b>${title}</b><small>${sub || ''}</small>`;
        window.SFX && (cls === 'bad' ? SFX.bad() : SFX.chime());
        await sleep(1400); hideSplash();
      },
      close: () => { ended = true; hideSplash(); skipBtn.removeEventListener('click', onSkip); UI.popKeys(keys); mg.classList.add('hidden'); mg.className = 'hidden'; $('mg-body').innerHTML = ''; $('mg-fx').innerHTML = ''; }
    };
  }
  function loop(fn) {
    let last = performance.now(), alive = true;
    const step = now => { if (!alive) return; const dt = Math.min(0.05, (now - last) / 1000); last = now; fn(dt); requestAnimationFrame(step); };
    requestAnimationFrame(step); return () => { alive = false; };
  }
  function holdable(el, onDown, onUp) {
    el.addEventListener('pointerdown', e => { e.preventDefault(); el.setPointerCapture && el.setPointerCapture(e.pointerId); onDown(); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => el.addEventListener(ev, () => onUp()));
  }
  const grade = (score, good, ok) => score >= good ? ['Great!', 'good'] : score >= ok ? ['Not bad', ''] : ['Ouch…', 'bad'];

  // ---------------- 1. The Silence ----------------
  // Temptations pop up. HOLD while one is showing. Don't hold too long or you gasp. Don't slip while the guide is looking.
  function silence() {
    return new Promise(async resolve => {
      const DUR = 14;
      const S = shell({ kind: 'silence', title: 'The Silence', goal: 'Hold when tempted', ctrls: `${KEY('Space')} or ${TAP} &amp; hold`,
        html: `<div class="sg">
          <div class="sg-eye" id="sg-eye"><svg viewBox="0 0 40 24"><path class="lid" d="M2 12Q20-6 38 12Q20 30 2 12z"/><circle cx="20" cy="12" r="6"/></svg><span>Guide</span></div>
          <div class="sg-stage">
            <div class="sg-bub" id="sg-bub"><b></b><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="17" class="ring"/></svg></div>
            <button class="sg-btn" id="sg-hold" aria-label="Hold to keep silent">
              <svg viewBox="0 0 60 60"><circle cx="30" cy="30" r="27" class="face"/><circle cx="21" cy="25" r="3"/><circle cx="39" cy="25" r="3"/>
                <path class="m-open" d="M20 40q10 8 20 0"/><path class="m-zip" d="M18 40h24M22 37v6M27 37v6M32 37v6M37 37v6"/></svg>
              <span>HOLD</span><i class="urge"><i></i></i></button>
          </div>
          <div class="sg-dots" id="sg-dots"></div></div>` });
      const btn = S.q('#sg-hold'), bub = S.q('#sg-bub'), eyeEl = S.q('#sg-eye'), dots = S.q('#sg-dots'), urgeEl = S.q('.urge i');
      const ring = S.q('.ring'); const RL = 2 * Math.PI * 17; ring.style.strokeDasharray = RL;
      let holding = false, urge = 0, gasp = 0, t = 0, caught = 0, leaks = 0, held = 0;
      let temp = null, nextTemp = 0.6, eye = false, eyeT = 0, nextEye = 2.2, started = false;
      const people = WORLD.activePeople().filter(p => !p.player);
      const TEMPT = [{ label: 'Psst!', who: 'neighbour' }, { label: 'Ha ha!' }, { label: 'Ask him!' }, { label: 'Your guess?', who: 'neighbour' }];
      let ti = 0;
      const setHold = v => { if (gasp > 0) v = false; holding = v; btn.classList.toggle('on', v); };
      holdable(btn, () => setHold(true), () => setHold(false));
      const keys = { down: e => { if (e.key === ' ' || e.key === 'Enter') { if (!e.repeat) setHold(true); return true; } return false; }, up: e => { if (e.key === ' ' || e.key === 'Enter') { setHold(false); return true; } return false; } };
      let stop = () => {};
      const finish = async (skipped) => {
        stop(); UI.popKeys(keys); WORLD.guideTurn(false); if (temp && temp.b) temp.b.kill();
        if (!skipped) { const [g, c] = grade(held - caught, 4, 2); await S.result(g, `${held} kept silent · ${caught} caught`, c); }
        S.close(); resolve({ caught, leaks, held });
      };
      S.onSkip(() => finish(true));
      await S.intro('Hold when tempted', 'GO!'); if (S.ended) return;
      UI.pushKeys(keys); started = true;
      stop = loop(dt => {
        t += dt / (fast() ? 0.05 : 1); S.prog(t / DUR);
        if (gasp > 0) { gasp -= dt; if (gasp <= 0) btn.classList.remove('gasp'); }
        urge = Math.max(0, Math.min(100, urge + (holding ? 34 : -55) * dt));
        if (urge >= 100 && holding) { setHold(false); gasp = 0.9; btn.classList.add('gasp'); S.fx('GASP!', 'warn'); SFX.bad(); }
        urgeEl.style.width = urge + '%'; btn.classList.toggle('hot', urge > 70);
        // the guide's third eye
        if (!eye && t > nextEye) { eye = true; eyeT = rnd(1.2, 2); WORLD.guideTurn(true); }
        if (eye) { eyeT -= dt; if (eyeT <= 0) { eye = false; nextEye = t + rnd(2.2, 4.2); WORLD.guideTurn(false); } }
        eyeEl.classList.toggle('on', eye);
        // temptations
        if (!temp && t > nextTemp && t < DUR - 1.6) {
          const d = TEMPT[ti++ % TEMPT.length];
          temp = { life: 1.9, max: 1.9, heldFor: 0, seen: false, b: d.who ? UI.bubble(people[Math.floor(Math.random() * people.length)], d.label, 0, null, d.who) : null };
          bub.querySelector('b').textContent = d.label; bub.classList.add('on'); SFX.tick();
          if (!eye && Math.random() < 0.5) nextEye = Math.min(nextEye, t + rnd(0.4, 1));
        }
        if (temp) {
          temp.life -= dt; if (holding) temp.heldFor += dt; if (eye && !holding) temp.seen = true;
          ring.style.strokeDashoffset = RL * (1 - temp.life / temp.max);
          if (temp.life <= 0) {
            const ok = temp.heldFor >= temp.max * 0.6; const d = document.createElement('i');
            if (ok) { held++; d.className = 'ok'; S.fx('SILENT ✓', 'good'); SFX.good(); }
            else { leaks++; if (temp.seen) { caught++; d.className = 'bad'; S.fx('CAUGHT!', 'bad'); SFX.bad(); WORLD.shake(200, 0.004); } else { d.className = 'meh'; S.fx('Phew… unseen', 'warn'); } }
            dots.appendChild(d); if (temp.b) temp.b.kill(); temp = null; bub.classList.remove('on'); nextTemp = t + rnd(0.7, 1.4);
          }
        }
        if (t >= DUR) finish(false);
      });
    });
  }

  // ---------------- 2. Copy me! ----------------
  // Footprints slide in. Tap when one is inside the gold circle. Combos glow; four misses in a row and you stagger.
  function rhythm() {
    return new Promise(async resolve => {
      const DUR = 15, TRAVEL = 1.5;
      const S = shell({ kind: 'rhythm', title: '“Copy me!”', goal: 'Tap on the beat', ctrls: `${KEY('Space')} or ${TAP}`,
        html: `<div class="rg-top"><span class="combo" id="rg-combo"></span><span class="score" id="rg-score">0</span></div>
          <div class="lane" id="rg-lane"><div class="zone"></div></div>` });
      const lane = S.q('#rg-lane'), zone = S.q('.zone'), comboEl = S.q('#rg-combo'), scoreEl = S.q('#rg-score');
      let t = 0, hits = 0, misses = 0, staggers = 0, combo = 0, missRun = 0, score = 0, nextBeat = 0.9; const notes = [];
      const zoneX = () => lane.clientWidth * 0.16;
      const showCombo = () => { comboEl.textContent = combo >= 3 ? `${combo}× combo` : ''; comboEl.classList.remove('pop'); void comboEl.offsetWidth; if (combo >= 3) comboEl.classList.add('pop'); };
      const press = () => {
        zone.classList.remove('hitz'); void zone.offsetWidth; zone.classList.add('hitz');
        let best = null, bd = 1e9;
        for (const n of notes) { if (n.done) continue; const d = Math.abs(n.hitAt - t); if (d < bd) { bd = d; best = n; } }
        if (best && bd < 0.17) {
          best.done = true; best.el.classList.add('hit'); hits++; combo++; missRun = 0;
          const perfect = bd < 0.07; score += perfect ? 100 : 50; S.fx(perfect ? 'PERFECT!' : 'GOOD', perfect ? 'good' : 'ok');
          SFX.step(1.3); showCombo(); scoreEl.textContent = score;
        } else if (!best || bd > 0.35) { combo = 0; showCombo(); }
      };
      lane.addEventListener('pointerdown', e => { e.preventDefault(); press(); });
      const keys = { down: e => { if (e.key === ' ' || e.key === 'Enter') { if (!e.repeat) press(); return true; } return false; } };
      let stop = () => {};
      const finish = async (skipped) => {
        stop(); UI.popKeys(keys);
        if (!skipped) { const tot = hits + misses || 1; const [g, c] = grade(hits / tot, 0.75, 0.45); await S.result(g, `${hits} of ${hits + misses} steps`, c); }
        S.close(); resolve({ hits, misses, staggers });
      };
      S.onSkip(() => finish(true));
      await S.intro('Tap on the beat', 'GO!'); if (S.ended) return;
      UI.pushKeys(keys);
      stop = loop(dt => {
        t += dt / (fast() ? 0.05 : 1); S.prog(t / DUR);
        const interval = 0.6 - Math.min(0.14, t * 0.008);
        if (t + TRAVEL >= nextBeat && nextBeat < DUR) {
          const el = document.createElement('div'); el.className = 'note' + (notes.length % 2 ? ' r' : ''); lane.appendChild(el);
          notes.push({ el, hitAt: nextBeat, done: false }); nextBeat += interval;
        }
        const w = lane.clientWidth;
        for (let i = notes.length - 1; i >= 0; i--) {
          const n = notes[i]; const x = zoneX() + (n.hitAt - t) / TRAVEL * (w - zoneX());
          n.el.style.transform = `translateX(${x}px)`;
          if (!n.done && t - n.hitAt > 0.17) {
            n.done = true; n.el.classList.add('miss'); misses++; combo = 0; missRun++; showCombo(); S.fx('MISS', 'bad');
            if (missRun >= 4) { staggers++; missRun = 0; S.fx('You stagger!', 'bad'); WORLD.shake(250, 0.005); SFX.bad(); }
          }
          if (t - n.hitAt > 0.5) { n.el.remove(); notes.splice(i, 1); }
        }
        if (t >= DUR + 0.3) finish(false);
      });
    });
  }

  // ---------------- 3. Lunch at the great rock ----------------
  // Food pops up on the cloth for a moment. Tap it before it disappears.
  const FOOD = [
    ['bread', '<svg viewBox="0 0 40 30"><ellipse cx="20" cy="17" rx="17" ry="10" fill="#d49a52"/><path d="M8 14q4-5 8 0M16 12q4-5 8 0M24 14q4-5 8 0" stroke="#a86a2a" stroke-width="2" fill="none"/></svg>'],
    ['chips', '<svg viewBox="0 0 40 30"><path d="M6 24l6-14 6 13zM16 24l7-16 6 15zM26 24l5-12 6 12z" fill="#f2cf5a" stroke="#c99b2a"/></svg>'],
    ['tomato', '<svg viewBox="0 0 40 30"><circle cx="20" cy="17" r="11" fill="#d8402e"/><path d="M15 7l5 4 5-4" stroke="#4a8a3a" stroke-width="2.5" fill="none"/></svg>'],
    ['meat', '<svg viewBox="0 0 40 30"><ellipse cx="20" cy="16" rx="15" ry="9" fill="#c4626a"/><ellipse cx="20" cy="16" rx="9" ry="5" fill="#e8a0a4"/></svg>'],
    ['orange', '<svg viewBox="0 0 40 30"><circle cx="20" cy="16" r="11" fill="#f39a1e"/><path d="M20 5q3-3 6-1" stroke="#4a8a3a" stroke-width="2.5" fill="none"/></svg>'],
    ['water', '<svg viewBox="0 0 40 30"><rect x="14" y="4" width="12" height="24" rx="4" fill="#9fd2ee"/><rect x="16" y="1" width="8" height="5" fill="#3a7bb0"/></svg>']
  ];
  function lunch() {
    return new Promise(async resolve => {
      const DUR = 12;
      const S = shell({ kind: 'lunch', title: 'Lunch at the great rock', goal: 'Tap the food', ctrls: `${TAP} or ${KEY('1')}–${KEY('6')}`,
        html: `<div class="lg-top"><span class="score" id="lg-n">0</span><span class="lg-lbl">eaten</span></div>
          <div class="plates">${[0, 1, 2, 3, 4, 5].map(i => `<button class="plate" data-i="${i}" aria-label="Plate ${i + 1}"><span class="k">${i + 1}</span></button>`).join('')}</div>` });
      const plates = [...S.body.querySelectorAll('.plate')]; const nEl = S.q('#lg-n');
      let eaten = 0, t = 0, nextPop = 0.3; const live = new Map();
      const eat = i => {
        const it = live.get(i); const pl = plates[i];
        if (!it) { pl.classList.remove('empty'); void pl.offsetWidth; pl.classList.add('empty'); return; }
        live.delete(i); eaten++; nEl.textContent = eaten; nEl.classList.remove('pop'); void nEl.offsetWidth; nEl.classList.add('pop');
        it.el.classList.add('eat'); setTimeout(() => it.el.remove(), 380); SFX.good(); S.fx(['Yum!', 'Crunch!', 'Mmm!', 'Gulp!'][eaten % 4], 'good');
        const me = WORLD.player(); if (me && me.pose === 'sit') { WORLD.act(me, 'eat', 0.9); }
      };
      plates.forEach((p, i) => p.addEventListener('pointerdown', e => { e.preventDefault(); eat(i); }));
      const keys = { down: e => { const n = parseInt(e.key, 10); if (n >= 1 && n <= 6) { eat(n - 1); return true; } return false; } };
      let stop = () => {};
      const finish = async (skipped) => {
        stop(); UI.popKeys(keys);
        if (!skipped) { const [g, c] = grade(eaten, 8, 4); await S.result(g, `${eaten} bites`, c); }
        S.close(); resolve({ eaten });
      };
      S.onSkip(() => finish(true));
      await S.intro('Tap the food', 'EAT!'); if (S.ended) return;
      UI.pushKeys(keys);
      stop = loop(dt => {
        t += dt / (fast() ? 0.05 : 1); S.prog(t / DUR);
        if (t > nextPop && t < DUR - 0.6) {
          nextPop = t + rnd(0.45, 0.75) - Math.min(0.15, t * 0.012);
          const free = plates.map((_, i) => i).filter(i => !live.has(i));
          if (free.length) {
            const i = free[Math.floor(Math.random() * free.length)]; const f = FOOD[Math.floor(Math.random() * FOOD.length)];
            const el = document.createElement('span'); el.className = 'fd'; el.innerHTML = f[1]; plates[i].appendChild(el);
            live.set(i, { el, die: t + rnd(1.0, 1.4) });
          }
        }
        live.forEach((it, i) => { if (t > it.die) { live.delete(i); it.el.classList.add('gone'); setTimeout(() => it.el.remove(), 300); } });
        if (t >= DUR) finish(false);
      });
    });
  }

  // ---------------- 4. Night run ----------------
  // Run in the dark. Steer left and right: dodge pits and rocks, grab water. Three hearts.
  function nightRun() {
    return new Promise(async resolve => {
      const DUR = 15; const Sc = WORLD.scene; const M = WORLD.M;
      const S = shell({ kind: 'run', title: 'Night run', goal: 'Dodge the pits!', ctrls: `${KEY('←')} ${KEY('→')} or ${TAP} left / right`,
        html: `<div class="nr-top"><span class="hearts" id="nr-h"><i></i><i></i><i></i></span><span class="water"><svg viewBox="0 0 20 24"><path d="M10 1C6 8 3 12 3 16a7 7 0 0 0 14 0c0-4-3-8-7-15z"/></svg><b id="nr-w">0</b></span></div>
          <div class="pad"><button id="nr-l" aria-label="Left">◀</button><button id="nr-r" aria-label="Right">▶</button></div>` });
      const W = Sc.scale.width, H = Sc.scale.height;
      const panelTop = $('mg').getBoundingClientRect().top;
      const py = Math.min(H * 0.66, panelTop - 70);
      const layer = Sc.add.container(0, 0).setDepth(100);
      const floor = Sc.add.tileSprite(0, 0, W, H, 'ripple').setOrigin(0, 0);
      layer.add(floor);
      const k = Math.max(0.6, Math.min(1.3, M.charH / 80));
      const mk = (big) => {
        const c = Sc.add.container(0, 0); const sh = Sc.add.ellipse(0, 6 * k, 34 * k * (big ? 1.3 : 1), 14 * k, 0x000000, 0.4);
        const body = Sc.add.ellipse(0, 0, 36 * k * (big ? 1.3 : 1), 20 * k, big ? 0x3a3f55 : 0x8f949e);
        const cap = Sc.add.circle(0, -4 * k, 9 * k * (big ? 1.2 : 1), 0xf8f6ef);
        c.add([sh, body, cap]); return c;
      };
      const guide = mk(true); const gl = Sc.add.image(0, 0, 'sparkle').setScale(0.4 * k).setBlendMode(Phaser.BlendModes.ADD);
      const me = mk(false); const meRing = Sc.add.image(0, 0, 'glow').setScale(0.6 * k, 0.3 * k).setTint(0xffd98a).setBlendMode(Phaser.BlendModes.ADD);
      layer.add([meRing, me]);
      const vig = Sc.add.image(0, 0, 'vignette'); vig.setScale(Math.max(W, H) * 2.6 / 256); layer.add(vig);
      const stars = Sc.add.graphics(); layer.add(stars);
      const gHalo = Sc.add.image(0, 0, 'glow').setTint(0x8899ff).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.35).setScale(0.9 * k);
      layer.add([gHalo, guide, gl]); guide.setAlpha(0.85);
      for (let i = 0; i < 70; i++) { stars.fillStyle(0xffffff, Math.random() * 0.6 + 0.2); stars.fillCircle(Math.random() * W, Math.random() * H * 0.18, Math.random() * 1.3 + 0.3); }
      layer.setAlpha(0); Sc.tweens.add({ targets: layer, alpha: 1, duration: WORLD.fast * 600 });
      let x = W / 2, vx = 0, t = 0, hits = 0, water = 0, inv = 0, nextSpawn = 0.8, nextDrop = 1.6; const obs = [];
      let left = false, right = false;
      const L = S.q('#nr-l'), R = S.q('#nr-r'), hearts = [...S.body.querySelectorAll('.hearts i')], wEl = S.q('#nr-w');
      holdable(L, () => (left = true), () => (left = false)); holdable(R, () => (right = true), () => (right = false));
      const keys = {
        down: e => { if (['ArrowLeft', 'a', 'A'].includes(e.key)) { left = true; return true; } if (['ArrowRight', 'd', 'D'].includes(e.key)) { right = true; return true; } return false; },
        up: e => { if (['ArrowLeft', 'a', 'A'].includes(e.key)) { left = false; return true; } if (['ArrowRight', 'd', 'D'].includes(e.key)) { right = false; return true; } return false; }
      };
      const touch = e => { if (e.target.closest('#mg,#hud')) return; const on = e.type === 'pointerdown' || (e.type === 'pointermove' && e.buttons); if (!on) { left = right = false; return; } left = e.clientX < W / 2; right = !left; };
      let stop = () => {};
      const cleanup = () => { stop(); UI.popKeys(keys); ['pointerdown', 'pointermove', 'pointerup'].forEach(ev => document.removeEventListener(ev, touch)); Sc.tweens.add({ targets: layer, alpha: 0, duration: WORLD.fast * 500, onComplete: () => layer.destroy() }); };
      const finish = async (skipped) => {
        cleanup();
        if (!skipped) { const [g, c] = grade(3 - hits, 3, 1); await S.result(hits === 0 ? 'Flawless!' : g, `${Math.max(0, 3 - hits)} hearts left · ${water} water`, hits === 0 ? 'good' : c); }
        S.close(); resolve({ hits, water });
      };
      S.onSkip(() => finish(true));
      let gx = W / 2;
      const place = () => { guide.setPosition(gx, H * 0.2); gHalo.setPosition(gx, H * 0.2); gl.setPosition(gx + 8 * k, H * 0.2 - 2); me.setPosition(x, py); meRing.setPosition(x, py + 8); vig.setPosition(x, py - H * 0.06); };
      place();
      await S.intro('Dodge the pits!', 'RUN!'); if (S.ended) { layer.destroy(); return; }
      UI.pushKeys(keys); ['pointerdown', 'pointermove', 'pointerup'].forEach(ev => document.addEventListener(ev, touch));
      stop = loop(dt => {
        t += dt / (fast() ? 0.05 : 1); S.prog(t / DUR);
        L.classList.toggle('active', left); R.classList.toggle('active', right);
        const speed = H * (0.42 + Math.min(0.35, t * 0.014));
        floor.tilePositionY -= speed * dt;
        gx = W / 2 + Math.sin(t * 0.7) * W * 0.28 + Math.sin(t * 1.9) * W * 0.06;
        guide.setPosition(gx, H * 0.2 + Math.sin(t * 9) * 2); gHalo.setPosition(gx, H * 0.2); gl.setPosition(gx + 8 * k, H * 0.2 - 2).setAlpha(0.5 + Math.sin(t * 3) * 0.5);
        const acc = W * 3.4; vx += ((right ? 1 : 0) - (left ? 1 : 0)) * acc * dt; vx *= Math.pow(0.02, dt); x = Math.max(24, Math.min(W - 24, x + vx * dt));
        me.setPosition(x, py + Math.sin(t * 14) * 2); me.setRotation(vx / W * 0.6); meRing.setPosition(x, py + 8);
        vig.setPosition(x, py - H * 0.06);
        if (t > nextSpawn && t < DUR - 1.5) {
          nextSpawn = t + rnd(0.5, 0.9) - Math.min(0.25, t * 0.01);
          let ox; let tries = 0; const futureGx = W / 2 + Math.sin((t + py / speed) * 0.7) * W * 0.28;
          do { ox = rnd(30, W - 30); tries++; } while (Math.abs(ox - futureGx) < W * 0.12 && tries < 10);
          const pit = Math.random() < 0.55; const o = Sc.add.image(ox, -40, pit ? 'pit' : 'stone').setScale((pit ? 0.75 : 0.55) * k);
          layer.addAt(o, 1); obs.push({ o, r: (pit ? 38 : 26) * k });
        }
        if (t > nextDrop && t < DUR - 1.5) {
          nextDrop = t + rnd(1.2, 2);
          const o = Sc.add.container(rnd(40, W - 40), -40); const gl2 = Sc.add.image(0, 0, 'glow').setTint(0x6ac8ff).setBlendMode(Phaser.BlendModes.ADD).setScale(0.35 * k);
          const d = Sc.add.circle(0, 0, 7 * k, 0x9fdcff); o.add([gl2, d]); layer.addAt(o, 2); obs.push({ o, r: 24 * k, drop: true });
        }
        inv -= dt; me.setAlpha(inv > 0 ? (Math.floor(t * 12) % 2 ? 0.35 : 1) : 1);
        for (let i = obs.length - 1; i >= 0; i--) {
          const ob = obs[i]; ob.o.y += speed * dt;
          const touching = Math.abs(ob.o.y - py) < ob.r * 0.7 && Math.abs(ob.o.x - x) < ob.r + 12 * k;
          if (ob.drop && touching) { water++; wEl.textContent = water; S.fx('+1 water', 'good'); SFX.good(); ob.o.destroy(); obs.splice(i, 1); continue; }
          if (!ob.drop && inv <= 0 && touching) {
            hits++; inv = 1.0; SFX.bad(); WORLD.shake(220, 0.008); S.fx(['Ouch!', 'Trip!', 'Oof!'][hits % 3], 'bad');
            const h = hearts[3 - hits]; if (h) h.classList.add('lost');
          }
          if (ob.o.y > H + 60) { ob.o.destroy(); obs.splice(i, 1); }
        }
        if (t > DUR) finish(false);
      });
    });
  }

  // ---------------- 5. Five schools of thought ----------------
  const GROUPS = [
    { key: 'stars', end: 'E7', name: 'Follow the stars', col: 0xb8c4ff, css: '#b8c4ff', lines: ['“Don’t lull yourself with a wish that may or may not come true!”', '“There’s nothing left for us but to depend on ourselves.”', 'The stars will be our only guide.'] },
    { key: 'stay', end: 'E4', name: 'Stay until rescued', col: 0xffb860, css: '#ffb860', lines: ['“Hadn’t we better stay where we are until they find us?”', '“Perhaps we should stay where we are until the morning.”', '“We might get lost and die of thirst and hunger.”'] },
    { key: 'oasis', end: 'E6', name: 'The oasis on the card', col: 0x6ad1c0, css: '#6ad1c0', lines: ['“Of course not. We must start moving straightaway.”', '“Every minute counts.”', 'We wrote our guesses. Let’s find the oasis!'] },
    { key: 'tracks', end: 'E5', name: 'Follow the van’s tracks', col: 0xff7a6a, css: '#ff7a6a', lines: ['“How dare he leave us in the desert without guidance?”', '“We will raise the matter before the Supreme Committee.”', 'The tracks lead back. Follow them!'] },
    { key: 'hill', end: 'E8', name: 'Climb the hill, wait for the sun', col: 0xffd98a, css: '#ffd98a', lines: ['“We must take the risk.”', '“Or be attacked by wild beasts or bandits.”', 'From the hilltop we will see the sunrise.'] }
  ];
  function schools() {
    return new Promise(resolve => {
      const Sc = WORLD.scene; const M = WORLD.M;
      const me = WORLD.player(); const others = WORLD.activePeople().filter(p => !p.player);
      const spread = Math.max(M.charH * 3.1, 150); const cx = WORLD.camX;
      const groups = GROUPS.map((g, i) => Object.assign({}, g, { wx: cx + (i - 2) * spread, members: [] }));
      others.forEach((p, i) => groups[i % 5].members.push(p));
      groups.forEach((g, i) => {
        g.members.forEach((p, j) => { p.mode = 'world'; p.wx = g.wx + (j - (g.members.length - 1) / 2) * M.charH * 0.38; p.wy = M.groundY + (j % 2) * M.charH * 0.1; p.ws = 0.98; p.pose = 'talk'; p.dir = j % 2 ? -1 : 1; });
        g.glow = Sc.add.image(0, 0, 'glow').setTint(g.col).setBlendMode(Phaser.BlendModes.ADD).setDepth(9).setAlpha(0.5);
        g.tag = document.createElement('button'); g.tag.className = 'gtag'; g.tag.style.color = g.css; g.tag.innerHTML = `<span class="n">${i + 1}</span>${g.name}`; $('bubbles').appendChild(g.tag);
        g.tag.addEventListener('click', () => join(g));
        g.li = 0; g.next = Math.random() * 2;
      });
      me.mode = 'world'; me.wx = cx; me.wy = M.groundY + M.charH * 0.16; me.ws = 1.05; me.pose = 'stand'; me.forceWalk = 0;
      WORLD.campGroups = groups;
      const S = shell({ kind: 'schools', title: 'Five schools of thought', goal: 'Pick your group', ctrls: `${TAP} a group · or walk ${KEY('←')} ${KEY('→')} + ${KEY('Enter')}`,
        html: `<div class="pad"><button id="fs-l" aria-label="Walk left">◀</button><button class="join" id="fs-join" disabled>Walk to a group</button><button id="fs-r" aria-label="Walk right">▶</button></div>` });
      $('mg-skip').textContent = 'List ›';
      let left = false, right = false, near = null, t = 0;
      const L = S.q('#fs-l'), R = S.q('#fs-r'), J = S.q('#fs-join');
      holdable(L, () => (left = true), () => (left = false)); holdable(R, () => (right = true), () => (right = false));
      function join(g) { if (g) done(g); }
      J.addEventListener('click', () => join(near));
      const keys = {
        down: e => {
          if (['ArrowLeft', 'a', 'A'].includes(e.key)) { left = true; return true; } if (['ArrowRight', 'd', 'D'].includes(e.key)) { right = true; return true; }
          if (e.key === 'Enter' || e.key === 'e' || e.key === 'E' || e.key === ' ') { join(near); return true; }
          const n = parseInt(e.key, 10); if (n >= 1 && n <= 5) { join(groups[n - 1]); return true; } return false;
        },
        up: e => { if (['ArrowLeft', 'a', 'A'].includes(e.key)) { left = false; return true; } if (['ArrowRight', 'd', 'D'].includes(e.key)) { right = false; return true; } return false; }
      };
      UI.pushKeys(keys);
      const touch = e => { if (e.target.closest('#mg,#hud,button,.screen')) return; const on = e.type === 'pointerdown' || (e.type === 'pointermove' && e.buttons); if (!on) { left = right = false; return; } left = e.clientX < Sc.scale.width / 2; right = !left; };
      ['pointerdown', 'pointermove', 'pointerup'].forEach(ev => document.addEventListener(ev, touch));
      let finished = false;
      function done(g) {
        if (finished) return; finished = true;
        stop(); UI.popKeys(keys); ['pointerdown', 'pointermove', 'pointerup'].forEach(ev => document.removeEventListener(ev, touch));
        $('mg-skip').textContent = 'Skip ›'; S.close(); WORLD.onUpdate = prevUpd; UI.clearBubbles();
        groups.forEach(gg => { gg.tag.remove(); });
        me.forceWalk = 0; resolve({ group: g, groups });
      }
      S.onSkip(async () => {
        if (finished) return;
        const i = await UI.choose('Which group will you join?', groups.map(g => ({ t: g.name, h: g.lines[0] })));
        join(groups[i]);
      });
      const prevUpd = WORLD.onUpdate;
      const stop = loop(dt => {
        t += dt; S.prog(0);
        const v = ((right ? 1 : 0) - (left ? 1 : 0)); const minX = groups[0].wx - spread * 0.4, maxX = groups[4].wx + spread * 0.4;
        me.wx = Math.max(minX, Math.min(maxX, me.wx + v * M.charH * 2.4 * dt)); if (v) me.dir = v; me.forceWalk = v ? 1 : 0;
        const span = maxX - minX; const target = span + 80 > M.W ? Math.max(minX + M.W / 2 - 40, Math.min(maxX - M.W / 2 + 40, me.wx)) : cx;
        WORLD.camX += (target - WORLD.camX) * Math.min(1, dt * 3);
        near = null; let bd = spread * 0.45;
        groups.forEach(g => {
          const d = Math.abs(g.wx - me.wx); if (d < bd) { bd = d; near = g; }
          const sx = WORLD.worldToScreenX(g.wx);
          g.glow.setPosition(sx, M.groundY - M.charH * 0.3).setScale(M.charH * 2.4 / 128, M.charH * 1.4 / 128);
          const gp = WORLD.groundPoint(g.wx, M.groundY + M.charH * 0.32);
          g.tag.style.left = gp.x + 'px'; g.tag.style.top = gp.y + 'px'; g.tag.style.visibility = gp.off ? 'hidden' : '';
          g.next -= dt;
          if (g.next <= 0 && g.members.length && (g === near || Math.random() < 0.35)) {
            const sp = g.members[g.li % g.members.length]; UI.bubble(sp, g.lines[g.li % g.lines.length], 3000, 'glow'); if (window.VOICES && g === near) VOICES.speak(g.lines[g.li % g.lines.length], 'crowd', { soft: true, ifFree: true }); g.li++; g.next = 3.4 + Math.random() * 1.5;
          } else if (g.next <= 0) g.next = 1.5;
        });
        groups.forEach(g => { g.glow.setAlpha(g === near ? 0.95 + Math.sin(t * 5) * 0.05 : 0.4); g.tag.classList.toggle('near', g === near); });
        J.disabled = !near; J.textContent = near ? 'Join: ' + near.name : 'Walk to a group';
        J.style.color = near ? near.css : '';
      });
    });
  }

  return { silence, rhythm, lunch, nightRun, schools, GROUPS };
})();
