// The five mini-games. Each resolves with a result object; none can block the story.
window.MG = (function () {
  const $ = UI.$;
  const rnd = (a, b) => a + Math.random() * (b - a);

  function panel(title, help, html) {
    UI.hideNarr(); WORLD.resetCam();
    $('mg-title').textContent = title; $('mg-help').innerHTML = help; $('mg-body').innerHTML = html;
    $('mg').classList.remove('hidden');
    let skipFn = null; const skipBtn = $('mg-skip');
    const onSkip = () => skipFn && skipFn();
    skipBtn.addEventListener('click', onSkip);
    const keys = { down: e => { if (e.key === 'Escape') { onSkip(); return true; } return false; } };
    UI.pushKeys(keys);
    return {
      body: $('mg-body'), q: s => $('mg-body').querySelector(s),
      onSkip: f => (skipFn = f),
      close: () => { skipBtn.removeEventListener('click', onSkip); UI.popKeys(keys); $('mg').classList.add('hidden'); $('mg-body').innerHTML = ''; }
    };
  }
  function loop(fn) {
    let last = performance.now(), alive = true;
    const step = now => { if (!alive) return; const dt = Math.min(0.05, (now - last) / 1000); last = now; fn(dt); requestAnimationFrame(step); };
    requestAnimationFrame(step); return () => { alive = false; };
  }
  function holdable(btn, onDown, onUp) {
    btn.addEventListener('pointerdown', e => { e.preventDefault(); btn.setPointerCapture && btn.setPointerCapture(e.pointerId); onDown(); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => btn.addEventListener(ev, () => onUp()));
  }
  const fast = () => WORLD.fast < 0.2;

  // ---------------- 1. The Silence ----------------
  function silence() {
    return new Promise(resolve => {
      const DUR = 14;
      const P = panel('The Silence', 'Hold <b>Space</b> (or press and hold the button) to bite your tongue when a temptation appears. Holding makes the urge to speak grow, so let go when it is safe. Watch the guide’s <b>third eye</b>.',
        `<div class="mg-row"><div class="gauge">Urge to speak<div class="bar"><div class="fill" id="sg-urge" style="background:var(--dig)"></div></div></div>
         <span class="eye" id="sg-eye"><i></i><span>Guide facing ahead</span></span><span class="timer" id="sg-t"></span></div>
         <div class="mg-row" style="margin-top:10px"><button class="big-btn" id="sg-hold">Hold to keep silent</button></div>
         <div class="status" id="sg-status">The wind. The sand. Your own breathing.</div>`);
      let holding = false, urge = 0, t = 0, gasp = 0, caught = 0, leaks = 0, held = 0;
      let temp = null, nextTemp = 1.4, eye = false, eyeT = 0, nextEye = 3;
      const btn = P.q('#sg-hold'), urgeEl = P.q('#sg-urge'), eyeEl = P.q('#sg-eye'), st = P.q('#sg-status'), tEl = P.q('#sg-t');
      const setHold = v => { if (gasp > 0) v = false; holding = v; btn.classList.toggle('active', v); btn.textContent = v ? 'Silent…' : 'Hold to keep silent'; };
      holdable(btn, () => setHold(true), () => setHold(false));
      const keys = { down: e => { if (e.key === ' ') { if (!e.repeat) setHold(true); return true; } return false; }, up: e => { if (e.key === ' ') { setHold(false); return true; } return false; } };
      UI.pushKeys(keys);
      const people = WORLD.activePeople().filter(p => !p.player);
      const temptations = [
        () => ({ kind: 'whisper', b: UI.bubble(people[Math.floor(Math.random() * people.length)], 'Psst… psst…', 0, null, 'neighbour'), msg: 'A neighbour whispers. Answer him?' }),
        () => ({ kind: 'laugh', b: null, msg: 'Someone trips over his own feet. An itch to laugh rises in your throat…', th: 'Don’t laugh. Don’t laugh.' }),
        () => ({ kind: 'thought', b: null, msg: 'A question burns on your tongue…', th: 'Where is he taking us?! Just ask him!' }),
        () => ({ kind: 'whisper', b: UI.bubble(people[Math.floor(Math.random() * people.length)], 'Hey… what did you guess?', 0, null, 'neighbour'), msg: 'Someone asks about your guess.' })
      ];
      let ti = 0;
      const finish = () => {
        stop(); UI.popKeys(keys); if (temp && temp.b) temp.b.kill(); WORLD.guideTurn(false); P.close();
        resolve({ caught, leaks, held });
      };
      P.onSkip(finish);
      const stop = loop(dt => {
        t += dt / (fast() ? 0.05 : 1); tEl.textContent = Math.max(0, Math.ceil(DUR - t)) + 's';
        if (gasp > 0) { gasp -= dt; if (gasp <= 0) btn.disabled = false; }
        urge = Math.max(0, Math.min(100, urge + (holding ? 30 : -48) * dt));
        if (urge >= 100 && holding) { setHold(false); gasp = 0.9; btn.disabled = true; btn.textContent = 'You gasp for air!'; }
        urgeEl.style.width = urge + '%';
        // third eye
        if (!eye && t > nextEye) { eye = true; eyeT = rnd(1.4, 2.2); WORLD.guideTurn(true); }
        if (eye) { eyeT -= dt; if (eyeT <= 0) { eye = false; nextEye = t + rnd(2.5, 5); WORLD.guideTurn(false); } }
        eyeEl.classList.toggle('on', eye); eyeEl.querySelector('span').textContent = eye ? 'The guide turns around!' : 'Guide facing ahead';
        // temptations
        if (!temp && t > nextTemp) { temp = temptations[ti++ % temptations.length](); temp.life = 2.5; temp.leaked = false; st.textContent = temp.msg; if (temp.th) UI.thought(temp.th, 2600); if (Math.random() < 0.5 && !eye) nextEye = Math.min(nextEye, t + rnd(0.6, 1.4)); }
        if (temp) {
          temp.life -= dt;
          if (!holding && !temp.leaked && temp.life < 2.1) {
            temp.leaked = true; leaks++;
            if (eye) { caught++; st.textContent = 'His eyes find you. He says nothing. He does not need to.'; SFX.bad(); WORLD.shake(200, 0.004); }
            else st.textContent = 'A small sound escapes you. Nobody noticed… this time.';
          }
          if (temp.life <= 0) { if (!temp.leaked) { held++; st.textContent = 'You swallow the words. Silence.'; SFX.good(); } if (temp.b) temp.b.kill(); temp = null; nextTemp = t + rnd(1.4, 2.6); }
        }
        if (t >= DUR) finish();
      });
    });
  }

  // ---------------- 2. Copy me! ----------------
  function rhythm() {
    return new Promise(resolve => {
      const DUR = 15, TRAVEL = 1.6;
      const P = panel('“Copy me!”', 'Tap in time with the guide’s steps: press <b>Space</b>, tap the button, or tap the lane when a footprint reaches the gold box. The heat drains your stamina.',
        `<div class="mg-row"><div class="gauge">Stamina<div class="bar"><div class="fill" id="rg-st" style="background:var(--will)"></div></div></div><span class="timer" id="rg-t"></span></div>
         <div class="mg-row" style="margin-top:8px"><div class="lane" id="rg-lane"><div class="zone"></div></div></div>
         <div class="mg-row" style="margin-top:8px"><button class="big-btn" id="rg-tap">Step!</button></div>
         <div class="status" id="rg-status">Keep pace. Don’t fall behind.</div>`);
      const lane = P.q('#rg-lane'), stEl = P.q('#rg-st'), tEl = P.q('#rg-t'), status = P.q('#rg-status'), tap = P.q('#rg-tap');
      let t = 0, stamina = 100, hits = 0, misses = 0, staggers = 0, nextBeat = 1.0; const notes = [];
      const zoneX = () => lane.clientWidth * 0.18;
      const press = () => {
        tap.classList.add('active'); setTimeout(() => tap.classList.remove('active'), 90);
        let best = null, bd = 1e9;
        for (const n of notes) { if (n.done) continue; const d = Math.abs(n.hitAt - t); if (d < bd) { bd = d; best = n; } }
        if (best && bd < 0.17) { best.done = true; best.el.classList.add('hit'); hits++; stamina = Math.min(100, stamina + 4); SFX.step(1.3); status.textContent = ['In step.', 'Good.', 'Keep pace.', 'Copy him.'][hits % 4]; }
        else { stamina -= 3; status.textContent = 'Out of step!'; }
      };
      tap.addEventListener('pointerdown', e => { e.preventDefault(); press(); });
      lane.addEventListener('pointerdown', e => { e.preventDefault(); press(); });
      const keys = { down: e => { if (e.key === ' ' || e.key === 'Enter') { if (!e.repeat) press(); return true; } return false; } };
      UI.pushKeys(keys);
      const finish = () => { stop(); UI.popKeys(keys); P.close(); resolve({ hits, misses, staggers }); };
      P.onSkip(finish);
      const stop = loop(dt => {
        t += dt / (fast() ? 0.05 : 1); tEl.textContent = Math.max(0, Math.ceil(DUR - t)) + 's';
        const interval = 0.62 - Math.min(0.16, t * 0.006);
        if (t + TRAVEL >= nextBeat && nextBeat < DUR) {
          const el = document.createElement('div'); el.className = 'note'; lane.appendChild(el);
          notes.push({ el, hitAt: nextBeat, done: false }); nextBeat += interval;
        }
        const w = lane.clientWidth;
        for (let i = notes.length - 1; i >= 0; i--) {
          const n = notes[i]; const x = zoneX() + (n.hitAt - t) / TRAVEL * (w - zoneX());
          n.el.style.left = x + 'px';
          if (!n.done && t - n.hitAt > 0.17) { n.done = true; n.el.classList.add('miss'); misses++; stamina -= 7; status.textContent = 'You lose the rhythm…'; }
          if (t - n.hitAt > 0.5) { n.el.remove(); notes.splice(i, 1); }
        }
        stamina -= dt * 4.2;
        if (stamina <= 0) { staggers++; stamina = 45; status.textContent = 'You stagger in the heat, but you keep going.'; WORLD.shake(250, 0.005); SFX.bad(); }
        stEl.style.width = Math.max(0, stamina) + '%';
        if (t >= DUR + 0.4) finish();
      });
    });
  }

  // ---------------- 3. Lunch at the rock ----------------
  const FOOD = [
    ['bread', 'Roll of bread', '<svg viewBox="0 0 40 30"><ellipse cx="20" cy="17" rx="17" ry="10" fill="#d49a52"/><path d="M8 14q4-5 8 0M16 12q4-5 8 0M24 14q4-5 8 0" stroke="#a86a2a" stroke-width="2" fill="none"/></svg>'],
    ['chips', 'Chips', '<svg viewBox="0 0 40 30"><path d="M6 24l6-14 6 13zM16 24l7-16 6 15zM26 24l5-12 6 12z" fill="#f2cf5a" stroke="#c99b2a"/></svg>'],
    ['tomato', 'Tomato', '<svg viewBox="0 0 40 30"><path d="M8 20a12 9 0 0 0 24 0z" fill="#d8402e"/><path d="M8 20h24" stroke="#f6a090" stroke-width="2"/></svg>'],
    ['meat', 'Cold meat', '<svg viewBox="0 0 40 30"><ellipse cx="20" cy="16" rx="15" ry="9" fill="#c4626a"/><ellipse cx="20" cy="16" rx="9" ry="5" fill="#e8a0a4"/></svg>'],
    ['orange', 'Orange', '<svg viewBox="0 0 40 30"><circle cx="20" cy="16" r="11" fill="#f39a1e"/><path d="M20 5q3-3 6-1" stroke="#4a8a3a" stroke-width="2.5" fill="none"/></svg>'],
    ['water', 'Water', '<svg viewBox="0 0 40 30"><rect x="14" y="4" width="12" height="24" rx="4" fill="#9fd2ee"/><rect x="16" y="1" width="8" height="5" fill="#3a7bb0"/></svg>']
  ];
  function lunch(events) {
    return new Promise(resolve => {
      const DUR = 13;
      const P = panel('Lunch at the great rock', 'Drag the food to <b>you</b> to eat (or press <b>1–6</b>). Eat and drink to recover. The guide is watching.',
        `<div class="lunch"><div class="cloth" id="lg-cloth">${FOOD.map((f, i) => `<div class="food" data-i="${i}" title="${f[1]}">${f[2]}<span>${f[1]}</span></div>`).join('')}</div>
         <div class="mouth" id="lg-mouth">You<br>(drop here)</div></div>
         <div class="mg-row" style="margin-top:8px"><span class="eye on" id="lg-eye"><i></i><span>The guide is watching</span></span><span class="timer" id="lg-t"></span></div>
         <div class="status" id="lg-status">“We ate with great appetite and quenched our thirst.”</div>`);
      const mouth = P.q('#lg-mouth'), tEl = P.q('#lg-t'), status = P.q('#lg-status');
      let eaten = 0, t = 0;
      const eat = (el) => {
        if (el.classList.contains('eaten')) return; el.classList.add('eaten'); eaten++; SFX.good();
        const name = FOOD[+el.dataset.i][1];
        status.textContent = eaten >= 6 ? 'You have eaten everything. Your strength returns a little.' : `${name}: eaten. (${eaten} of 6)`;
      };
      P.body.querySelectorAll('.food').forEach(el => {
        el.addEventListener('pointerdown', e => {
          if (el.classList.contains('eaten')) return; e.preventDefault();
          const ghost = el.cloneNode(true); ghost.classList.add('drag'); document.body.appendChild(ghost);
          const move = ev => { ghost.style.left = (ev.clientX - 32) + 'px'; ghost.style.top = (ev.clientY - 29) + 'px'; const r = mouth.getBoundingClientRect(); mouth.classList.toggle('over', ev.clientX > r.left && ev.clientX < r.right && ev.clientY > r.top && ev.clientY < r.bottom); };
          const up = ev => {
            document.removeEventListener('pointermove', move); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up);
            const r = mouth.getBoundingClientRect(); ghost.remove(); mouth.classList.remove('over');
            if (ev.clientX > r.left - 20 && ev.clientX < r.right + 20 && ev.clientY > r.top - 20 && ev.clientY < r.bottom + 20) eat(el);
          };
          move(e); document.addEventListener('pointermove', move); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
        });
      });
      const keys = { down: e => { const n = parseInt(e.key, 10); if (n >= 1 && n <= 6) { eat(P.body.querySelectorAll('.food')[n - 1]); return true; } return false; } };
      UI.pushKeys(keys);
      const msgs = events || [];
      const finish = () => { stop(); UI.popKeys(keys); P.close(); resolve({ eaten }); };
      P.onSkip(finish);
      const stop = loop(dt => {
        t += dt / (fast() ? 0.05 : 1); tEl.textContent = Math.max(0, Math.ceil(DUR - t)) + 's';
        for (const m of msgs) if (!m.done && t >= m.at) { m.done = true; status.textContent = m.text; }
        if (t >= DUR || eaten >= 6 && t > 8.5) finish();
      });
    });
  }

  // ---------------- 4. Night run ----------------
  function nightRun() {
    return new Promise(resolve => {
      const DUR = 15; const S = WORLD.scene; const M = WORLD.M;
      const P = panel('Night run', 'Move <b>← →</b> (or hold the arrow buttons, or touch the left/right side) to avoid pits and rocks. The guide’s silhouette knows the way.',
        `<div class="mg-row"><div class="pad" style="flex:1"><button id="nr-l" aria-label="Left">◀</button><button id="nr-r" aria-label="Right">▶</button></div>
         <span class="timer" id="nr-t"></span></div><div class="status" id="nr-status">“We waded through the darkness under the faint glimmer of the stars.”</div>`);
      const W = S.scale.width, H = S.scale.height;
      const panelTop = $('mg').getBoundingClientRect().top;
      const py = Math.min(H * 0.66, panelTop - 70);
      const layer = S.add.container(0, 0).setDepth(100);
      const floor = S.add.tileSprite(0, 0, W, H, 'ripple').setOrigin(0, 0);
      layer.add(floor);
      const k = Math.max(0.6, Math.min(1.3, M.charH / 80));
      const mk = (big) => {
        const c = S.add.container(0, 0); const sh = S.add.ellipse(0, 6 * k, 34 * k * (big ? 1.3 : 1), 14 * k, 0x000000, 0.4);
        const body = S.add.ellipse(0, 0, 36 * k * (big ? 1.3 : 1), 20 * k, big ? 0x3a3f55 : 0x8f949e);
        const cap = S.add.circle(0, -4 * k, 9 * k * (big ? 1.2 : 1), 0xf8f6ef);
        c.add([sh, body, cap]); return c;
      };
      const guide = mk(true); const gl = S.add.image(0, 0, 'sparkle').setScale(0.4 * k).setBlendMode(Phaser.BlendModes.ADD);
      const me = mk(false); const meRing = S.add.image(0, 0, 'glow').setScale(0.6 * k, 0.3 * k).setTint(0xffd98a).setBlendMode(Phaser.BlendModes.ADD);
      layer.add([meRing, guide, gl, me]);
      const vig = S.add.image(0, 0, 'vignette'); const vigScale = Math.max(W, H) * 2.6 / 256; vig.setScale(vigScale); layer.add(vig);
      const stars = S.add.graphics(); layer.add(stars);
      const gHalo = S.add.image(0, 0, 'glow').setTint(0x8899ff).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.35).setScale(0.9 * k);
      layer.remove(guide); layer.remove(gl); layer.add([gHalo, guide, gl]); guide.setAlpha(0.85);
      for (let i = 0; i < 70; i++) { stars.fillStyle(0xffffff, Math.random() * 0.6 + 0.2); stars.fillCircle(Math.random() * W, Math.random() * H * 0.18, Math.random() * 1.3 + 0.3); }
      layer.setAlpha(0); S.tweens.add({ targets: layer, alpha: 1, duration: WORLD.fast * 600 });
      let x = W / 2, vx = 0, t = 0, hits = 0, inv = 0, nextSpawn = 0.8; const obs = [];
      let left = false, right = false;
      const L = P.q('#nr-l'), R = P.q('#nr-r');
      holdable(L, () => (left = true), () => (left = false)); holdable(R, () => (right = true), () => (right = false));
      const keys = {
        down: e => { if (['ArrowLeft', 'a', 'A'].includes(e.key)) { left = true; return true; } if (['ArrowRight', 'd', 'D'].includes(e.key)) { right = true; return true; } return false; },
        up: e => { if (['ArrowLeft', 'a', 'A'].includes(e.key)) { left = false; return true; } if (['ArrowRight', 'd', 'D'].includes(e.key)) { right = false; return true; } return false; }
      };
      UI.pushKeys(keys);
      const touch = e => { if (e.target.closest('#mg,#hud')) return; const on = e.type === 'pointerdown' || (e.type === 'pointermove' && e.buttons); if (!on) { left = right = false; return; } left = e.clientX < W / 2; right = !left; };
      ['pointerdown', 'pointermove', 'pointerup'].forEach(ev => document.addEventListener(ev, touch));
      const status = P.q('#nr-status'), tEl = P.q('#nr-t');
      const finish = () => {
        stop(); UI.popKeys(keys); ['pointerdown', 'pointermove', 'pointerup'].forEach(ev => document.removeEventListener(ev, touch)); P.close();
        S.tweens.add({ targets: layer, alpha: 0, duration: WORLD.fast * 500, onComplete: () => layer.destroy() });
        resolve({ hits });
      };
      P.onSkip(finish);
      let gx = W / 2;
      const stop = loop(dt => {
        t += dt / (fast() ? 0.05 : 1); tEl.textContent = Math.max(0, Math.ceil(DUR - t)) + 's';
        const speed = H * (0.42 + Math.min(0.35, t * 0.012));
        floor.tilePositionY -= speed * dt;
        gx = W / 2 + Math.sin(t * 0.7) * W * 0.28 + Math.sin(t * 1.9) * W * 0.06;
        guide.setPosition(gx, H * 0.2 + Math.sin(t * 9) * 2); gHalo.setPosition(gx, H * 0.2); gl.setPosition(gx + 8 * k, H * 0.2 - 2).setAlpha(0.5 + Math.sin(t * 3) * 0.5);
        const acc = W * 3.2; vx += ((right ? 1 : 0) - (left ? 1 : 0)) * acc * dt; vx *= Math.pow(0.02, dt); x = Math.max(24, Math.min(W - 24, x + vx * dt));
        me.setPosition(x, py + Math.sin(t * 14) * 2); meRing.setPosition(x, py + 8);
        vig.setPosition(x, py - H * 0.06);
        // spawn obstacles away from the guide's path (follow him = safe)
        if (t > nextSpawn && t < DUR - 1.5) {
          nextSpawn = t + rnd(0.5, 0.95) - Math.min(0.25, t * 0.008);
          let ox; let tries = 0; const futureGx = W / 2 + Math.sin((t + (py - 0) / speed) * 0.7) * W * 0.28;
          do { ox = rnd(30, W - 30); tries++; } while (Math.abs(ox - futureGx) < W * 0.12 && tries < 10);
          const pit = Math.random() < 0.55; const o = S.add.image(ox, -40, pit ? 'pit' : 'stone').setScale((pit ? 0.75 : 0.55) * k);
          layer.addAt(o, 1); obs.push({ o, r: (pit ? 38 : 26) * k });
        }
        inv -= dt;
        for (let i = obs.length - 1; i >= 0; i--) {
          const ob = obs[i]; ob.o.y += speed * dt;
          if (inv <= 0 && Math.abs(ob.o.y - py) < ob.r * 0.7 && Math.abs(ob.o.x - x) < ob.r + 12 * k) {
            hits++; inv = 1.0; SFX.bad(); WORLD.shake(220, 0.008); status.textContent = ['You stumble into a pit!', 'Your foot strikes a rock!', 'You fall, and get up again.'][hits % 3];
            if (!WORLD.calm) S.tweens.add({ targets: me, alpha: 0.3, yoyo: true, repeat: 3, duration: 90 });
          }
          if (ob.o.y > H + 60) { ob.o.destroy(); obs.splice(i, 1); }
        }
        if (t > DUR) finish();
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
      const S = WORLD.scene; const M = WORLD.M;
      const me = WORLD.player(); const others = WORLD.activePeople().filter(p => !p.player);
      const spread = Math.max(M.charH * 3.1, 150); const cx = WORLD.camX;
      const groups = GROUPS.map((g, i) => Object.assign({}, g, { wx: cx + (i - 2) * spread, members: [] }));
      others.forEach((p, i) => groups[i % 5].members.push(p));
      groups.forEach(g => {
        g.members.forEach((p, j) => { p.mode = 'world'; p.wx = g.wx + (j - (g.members.length - 1) / 2) * M.charH * 0.38; p.wy = M.groundY + (j % 2) * M.charH * 0.1; p.ws = 0.98; p.pose = 'talk'; p.dir = j % 2 ? -1 : 1; });
        g.glow = S.add.image(0, 0, 'glow').setTint(g.col).setBlendMode(Phaser.BlendModes.ADD).setDepth(9).setAlpha(0.5);
        g.tag = document.createElement('div'); g.tag.className = 'gtag'; g.tag.style.color = g.css; g.tag.textContent = g.name; $('bubbles').appendChild(g.tag);
        g.li = 0; g.next = Math.random() * 2;
      });
      me.mode = 'world'; me.wx = cx; me.wy = M.groundY + M.charH * 0.16; me.ws = 1.05; me.pose = 'stand'; me.forceWalk = 0;
      WORLD.campGroups = groups;
      const P = panel('Five schools of thought', 'Walk with <b>← →</b> (or the buttons, or touch either side) through the camp. Listen. Stand by a group and press <b>Join</b> (Enter). Shortcut: keys <b>1–5</b>.',
        `<div class="mg-row"><div class="pad" style="flex:1"><button id="fs-l" aria-label="Walk left">◀</button><button class="join" id="fs-join" disabled>Walk to a group</button><button id="fs-r" aria-label="Walk right">▶</button></div></div>
         <div class="status" id="fs-status">“The conflict of opinion was so wild that almost no two people agreed.”</div>`);
      $('mg-skip').textContent = 'List ›';
      let left = false, right = false, near = null, t = 0;
      const L = P.q('#fs-l'), R = P.q('#fs-r'), J = P.q('#fs-join');
      holdable(L, () => (left = true), () => (left = false)); holdable(R, () => (right = true), () => (right = false));
      const join = (g) => { if (!g) return; done(g); };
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
      const touch = e => { if (e.target.closest('#mg,#hud,button,.screen')) return; const on = e.type === 'pointerdown' || (e.type === 'pointermove' && e.buttons); if (!on) { left = right = false; return; } left = e.clientX < S.scale.width / 2; right = !left; };
      ['pointerdown', 'pointermove', 'pointerup'].forEach(ev => document.addEventListener(ev, touch));
      let finished = false;
      function done(g) {
        if (finished) return; finished = true;
        stop(); UI.popKeys(keys); ['pointerdown', 'pointermove', 'pointerup'].forEach(ev => document.removeEventListener(ev, touch));
        $('mg-skip').textContent = 'Skip ›'; P.close(); WORLD.onUpdate = prevUpd; UI.clearBubbles();
        groups.forEach(gg => { gg.tag.remove(); });
        me.forceWalk = 0; resolve({ group: g, groups });
      }
      P.onSkip(async () => {
        if (finished) return;
        const i = await UI.choose('Which group will you join?', groups.map(g => ({ t: g.name, h: g.lines[0] })));
        join(groups[i]);
      });
      const prevUpd = WORLD.onUpdate;
      const stop = loop(dt => {
        t += dt;
        const v = ((right ? 1 : 0) - (left ? 1 : 0)); const minX = groups[0].wx - spread * 0.4, maxX = groups[4].wx + spread * 0.4;
        me.wx = Math.max(minX, Math.min(maxX, me.wx + v * M.charH * 2.2 * dt)); if (v) me.dir = v; me.forceWalk = v ? 1 : 0;
        // camera: follow when the camp is wider than the screen
        const span = maxX - minX; const target = span + 80 > M.W ? Math.max(minX + M.W / 2 - 40, Math.min(maxX - M.W / 2 + 40, me.wx)) : cx;
        WORLD.camX += (target - WORLD.camX) * Math.min(1, dt * 3);
        near = null; let bd = spread * 0.45;
        groups.forEach(g => {
          const d = Math.abs(g.wx - me.wx); if (d < bd) { bd = d; near = g; }
          const sx = WORLD.worldToScreenX(g.wx);
          g.glow.setPosition(sx, M.groundY - M.charH * 0.3).setScale(M.charH * 2.4 / 128, M.charH * 1.4 / 128);
          g.tag.style.left = sx + 'px'; g.tag.style.top = (M.groundY + M.charH * 0.32) + 'px';
          g.next -= dt;
          if (g.next <= 0 && g.members.length) {
            const sp = g.members[g.li % g.members.length]; UI.bubble(sp, g.lines[g.li % g.lines.length], 3000, 'glow'); if (window.VOICES) VOICES.speak(g.lines[g.li % g.lines.length], 'crowd', { soft: true }); g.li++; g.next = 3.4 + Math.random() * 1.5;
          }
        });
        groups.forEach(g => g.glow.setAlpha(g === near ? 0.95 + Math.sin(t * 5) * 0.05 : 0.4));
        J.disabled = !near; J.textContent = near ? 'Join: ' + near.name : 'Walk to a group';
        P.q('#fs-status').style.color = near ? near.css : '';
        if (near) P.q('#fs-status').textContent = near.lines[(Math.floor(t / 3)) % near.lines.length];
      });
    });
  }

  return { silence, rhythm, lunch, nightRun, schools, GROUPS };
})();
