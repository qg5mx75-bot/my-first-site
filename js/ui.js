// DOM interface: dialogue with portraits, choices, chapter cards, thoughts, meters, bubbles, keys.
window.UI = (function () {
  const $ = id => document.getElementById(id);
  const U = { auto: false, fast: false, playerName: 'You' };
  const keyStack = [];
  U.pushKeys = h => keyStack.push(h);
  U.popKeys = h => { const i = keyStack.lastIndexOf(h); if (i >= 0) keyStack.splice(i, 1); };
  document.addEventListener('keydown', e => {
    if (e.target && e.target.tagName === 'INPUT') return;
    if (e.key === 'm' || e.key === 'M') { $('btn-mute').click(); return; }
    for (let i = keyStack.length - 1; i >= 0; i--) { if (keyStack[i].down && keyStack[i].down(e) !== false) { e.preventDefault(); return; } }
  });
  document.addEventListener('keyup', e => {
    for (let i = keyStack.length - 1; i >= 0; i--) { if (keyStack[i].up && keyStack[i].up(e) !== false) { e.preventDefault(); return; } }
  });

  // ---------- speaker / portrait ----------
  let curPor = null;
  function setSpeaker(who, kind) {
    const box = $('narr'), por = $('por');
    const c = who ? CHARS.C[who] : null;
    if (!c) { por.innerHTML = ''; curPor = null; $('sp-name').textContent = kind === 'think' ? '' : ''; $('sp-role').textContent = ''; box.style.removeProperty('--pc'); return; }
    const key = who + (U.slapped && who === 'youth' ? '!' : '');
    if (curPor !== key) { por.innerHTML = CHARS.svg(who, { slapped: U.slapped && who === 'youth' }); curPor = key; }
    $('sp-name').textContent = who === 'you' ? U.playerName : c.name;
    $('sp-role').textContent = kind === 'think' ? 'Your thoughts' : c.role;
    box.style.setProperty('--pc', c.color + '88'); box.style.setProperty('--sc', c.color);
  }

  // ---------- narration / dialogue ----------
  let typing = null;
  U.say = (text, opt) => new Promise(resolve => {
    opt = opt || {};
    const box = $('narr'), el = $('narr-text');
    box.classList.remove('hidden', 'ready', 'choosing'); $('choices').classList.add('hidden');
    const who = opt.who || (opt.kind === 'think' ? 'you' : null);
    setSpeaker(who, opt.kind);
    if (window.WORLD && WORLD.focusOn) WORLD.focusOn(opt.focus !== undefined ? opt.focus : (who && who !== 'you' && opt.kind !== 'think' ? opt.person : null), opt.kind === 'say');
    el.className = opt.kind || 'narr';
    el.textContent = '';
    const full = opt.kind === 'say' && !text.startsWith('“') ? `“${text}”` : text;
    let i = 0; let done = false;
    const talk = opt.kind === 'say';
    const finish = () => { if (typing) clearInterval(typing); typing = null; el.textContent = full; box.classList.add('ready'); box.classList.remove('talking'); done = true; };
    if (talk) box.classList.add('talking');
    const spoken = window.VOICES && VOICES.speak(text, talk || opt.kind === 'think' ? (who || 'you') : 'narrator', { interrupt: true, think: opt.kind === 'think' });
    if (U.fast) finish();
    else typing = setInterval(() => { i += 3; el.textContent = full.slice(0, i); if (talk && !spoken && i % 9 === 0 && window.SFX) SFX.voice(who); if (i >= full.length) finish(); }, 26);
    // the story flows on by itself: once the line has been read (or spoken), it moves on while you walk.
    // Space / Enter / a tap on the box skips ahead.
    const bar = $('narr-next').firstElementChild;
    bar.style.transition = 'none'; bar.style.width = '0%';
    let flowT = null, over = false;
    const end = () => { if (over) return; over = true; cleanup(); if (cur === end) cur = null; resolve(); };
    const startFlow = () => {
      if (flowT || over) return;
      const voiceMs = window.VOICES && VOICES.isEnabled && VOICES.isEnabled() ? VOICES.until() : 0;
      const ms = (spoken && voiceMs > 0 ? voiceMs : Math.min(9000, full.length * 55 + 1200)) + 450;
      void bar.offsetWidth; bar.style.transition = `width ${ms}ms linear`; bar.style.width = '100%';
      flowT = setTimeout(end, ms);
    };
    const origFinish = finish;
    const advance = () => {
      if (!done) { finishAndFlow(); return; }
      window.SFX && SFX.click(); end();
    };
    function finishAndFlow() { origFinish(); startFlow(); }
    const keys = { down: e => { if (e.key === ' ' || e.key === 'Enter') { if (!e.repeat) advance(); return true; } return false; } };
    const click = () => advance();
    function cleanup() { U.popKeys(keys); box.removeEventListener('click', click); clearTimeout(autoT); clearTimeout(flowT); clearInterval(poll); }
    U.pushKeys(keys); box.addEventListener('click', click);
    cur = end;
    // start the countdown as soon as the typing has finished
    const poll = setInterval(() => { if (done) { clearInterval(poll); startFlow(); } }, 60);
    let autoT = null;
    if (U.auto) autoT = setTimeout(() => { origFinish(); end(); }, 30);
  });
  let cur = null;
  U.interrupt = () => { if (cur) cur(); };
  U.hideNarr = () => { $('narr').classList.add('hidden'); WORLD.focusOn && WORLD.focusOn(null); };

  // ---------- thoughts ----------
  U.thought = (text, ms) => { const v = window.VOICES ? VOICES.speak(text, 'you', { think: true }) : 0;
    const d = document.createElement('div'); d.className = 'thought'; d.textContent = text;
    const box = $('thoughts'); box.innerHTML = ''; box.appendChild(d);
    setTimeout(() => d.remove(), Math.max(ms || 6000, v + 500));
  };

  // ---------- choices (inside the dialogue frame) ----------
  U.choose = (prompt, options, who) => new Promise(resolve => {
    const box = $('narr'), list = $('choices');
    box.classList.remove('hidden', 'talking'); box.classList.add('ready', 'choosing');
    setSpeaker(who === undefined ? 'you' : who, 'think');
    $('sp-role').textContent = 'Your choice';
    const el = $('narr-text'); el.className = 'think'; el.textContent = prompt;
    list.innerHTML = ''; list.classList.remove('hidden');
    const btns = options.map((o, i) => {
      const li = document.createElement('li'); li.style.animationDelay = (i * 0.09) + 's';
      const b = document.createElement('button'); b.className = 'choice';
      let tag = '';
      if (o.tag) tag = `<span class="tag ${o.tag}">${o.tag === 'end' ? 'RISK' : o.tag.toUpperCase()}</span>`;
      b.innerHTML = `<span class="n">${i + 1}.</span><span>${tag ? tag + ' ' : ''}<span class="t"></span>${o.h ? '<span class="h"></span>' : ''}</span>`;
      b.querySelector('.t').textContent = o.t; if (o.h) b.querySelector('.h').textContent = o.h;
      b.addEventListener('click', (e) => { e.stopPropagation(); pick(i); }); li.appendChild(b); list.appendChild(li); return b;
    });
    let picked = false;
    const keys = { down: e => { const n = parseInt(e.key, 10); if (n >= 1 && n <= options.length) { pick(n - 1); return true; } return e.key === ' ' || e.key === 'Enter' ? true : false; } };
    U.pushKeys(keys);
    function pick(i) {
      if (picked) return; picked = true; U.popKeys(keys); btns[i].classList.add('picked'); window.SFX && SFX.click();
      setTimeout(() => { list.classList.add('hidden'); list.innerHTML = ''; box.classList.remove('choosing'); resolve(i); }, U.fast ? 10 : 420);
    }
  });

  // ---------- chapter card ----------
  U.chapter = (num, title, time) => new Promise(resolve => {
    $('thoughts').innerHTML = '';
    const c = $('chapter'); c.querySelector('.ch-num').textContent = num; c.querySelector('.ch-title').textContent = title; c.querySelector('.ch-time').textContent = time;
    c.classList.remove('hidden'); c.style.animation = 'none'; void c.offsetWidth; c.style.animation = '';
    window.SFX && SFX.gong();
    setTimeout(() => { c.classList.add('hidden'); resolve(); }, U.fast ? 10 : 1800);
  });
  U.cine = on => document.body.classList.toggle('cine', on);

  // ---------- meters ----------
  const COLORS = { will: 'var(--will)', dignity: 'var(--dig)', obedience: 'var(--obe)' };
  const NAMES = { will: 'Will', dignity: 'Dignity', obedience: 'Obedience' };
  const ICONS = {
    will: '<svg viewBox="0 0 24 24"><path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-6 0 2 1 3 2 3 0-4-1-6 1-9z" fill="var(--will)"/></svg>',
    dignity: '<svg viewBox="0 0 24 24"><path d="M3 8l4 4 5-7 5 7 4-4-2 11H5z" fill="var(--dig)"/></svg>',
    obedience: '<svg viewBox="0 0 24 24"><g fill="none" stroke="var(--obe)" stroke-width="2.4"><rect x="2" y="8" width="10" height="8" rx="4"/><rect x="12" y="8" width="10" height="8" rx="4"/></g></svg>'
  };
  U.renderMeters = (st) => {
    const m = $('meters');
    if (!m.children.length) {
      m.innerHTML = ['will', 'dignity', 'obedience'].map(k => `<div class="meter" id="m-${k}" title="${NAMES[k]}">${ICONS[k]}<b style="color:${COLORS[k]}">${NAMES[k]}</b><div class="bar"><div class="fill" style="background:${COLORS[k]};color:${COLORS[k]}"></div></div><span class="val"></span></div>`).join('');
    }
    for (const k of ['will', 'dignity', 'obedience']) {
      const el = $('m-' + k); el.querySelector('.fill').style.width = (st[k] * 10) + '%'; el.querySelector('.val').textContent = st[k];
    }
  };
  U.pop = (stat, delta) => {
    const el = $('m-' + stat); if (!el) return;
    el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump');
    const r = el.getBoundingClientRect(); const d = document.createElement('div'); d.className = 'pop';
    d.textContent = `${delta > 0 ? '+' : '−'}${Math.abs(delta)} ${NAMES[stat]}`; d.style.color = COLORS[stat];
    d.style.left = (r.left + r.width / 2) + 'px'; d.style.top = (r.bottom + 6) + 'px';
    $('pops').appendChild(d); setTimeout(() => d.remove(), 2100);
  };

  // ---------- world speech bubbles ----------
  const bubs = new Set();
  U.bubble = (person, text, ms, cls, who) => {
    const d = document.createElement('div'); d.className = 'bub' + (cls ? ' ' + cls : '');
    if (who && CHARS.C[who]) { const c = CHARS.C[who]; d.style.setProperty('--bc', c.color); const w = document.createElement('span'); w.className = 'who'; w.textContent = who === 'you' ? U.playerName : c.name; d.appendChild(w); }
    d.appendChild(document.createTextNode(text)); $('bubbles').appendChild(d);
    const v = who && !cls && window.VOICES ? VOICES.speak(text, who, { soft: true }) : 0;
    if (ms && v) ms = Math.max(ms, v + 450);           // stay up until the line has been said
    const b = { d, person }; bubs.add(b); positionBubble(b);
    const kill = () => { if (!bubs.has(b)) return; bubs.delete(b); d.style.opacity = 0; setTimeout(() => d.remove(), 400); };
    if (ms !== 0) setTimeout(kill, ms || 2600);
    b.kill = kill; b.ms = ms || 2600; return b;
  };
  function positionBubble(b) {
    if (!b.person || !window.WORLD || !WORLD.screenPos) return;
    const p = WORLD.screenPos(b.person); const hw = b.d.offsetWidth / 2 + 6;
    b.d.style.left = Math.max(hw, Math.min(window.innerWidth - hw, p.x)) + 'px'; b.d.style.top = Math.max(b.d.offsetHeight + 60, p.y - 6) + 'px';
  }
  U.updateBubbles = () => { bubs.forEach(positionBubble); spreadBubbles(); placeMarker(); };
  // nudge overlapping bubbles apart (people stand close together in the first-person view)
  function spreadBubbles() {
    if (bubs.size < 2) return;
    const list = [...bubs].map(b => ({ b, l: parseFloat(b.d.style.left) || 0, t: parseFloat(b.d.style.top) || 0, w: b.d.offsetWidth, h: b.d.offsetHeight }));
    list.sort((a, c) => c.t - a.t);
    for (let i = 1; i < list.length; i++) for (let j = 0; j < i; j++) {
      const a = list[i], c = list[j];
      if (Math.abs(a.l - c.l) < (a.w + c.w) / 2 + 4 && Math.abs(a.t - c.t) < (a.h + c.h) / 2 + 4 && a.t <= c.t) { a.t = c.t - c.h - 6; a.b.d.style.top = a.t + 'px'; }
    }
  }
  U.clearBubbles = () => { bubs.forEach(b => b.kill()); };

  // ---------- event animations ----------
  const EV_ICONS = {
    van: '<svg viewBox="0 0 24 24"><path d="M2 7h13v9H2zM15 10h4l3 3v3h-7z"/><circle cx="6" cy="17.5" r="2"/><circle cx="18" cy="17.5" r="2"/></svg>',
    whistle: '<svg viewBox="0 0 24 24"><circle cx="9" cy="14" r="6"/><path d="M13 9l8-3v5l-6 2"/></svg>',
    bolt: '<svg viewBox="0 0 24 24"><path d="M13 2L4 14h7l-1 8 9-12h-7z"/></svg>',
    flame: '<svg viewBox="0 0 24 24"><path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-6 0 2 1 3 2 3 0-4-1-6 1-9z"/></svg>',
    fist: '<svg viewBox="0 0 24 24"><path d="M6 11V7a2 2 0 0 1 4 0v3-4a2 2 0 0 1 4 0v4-3a2 2 0 0 1 4 0v8a6 6 0 0 1-6 6h-1a6 6 0 0 1-5-3l-2-4a2 2 0 0 1 3-2z"/></svg>',
    star: '<svg viewBox="0 0 24 24"><path d="M12 2l3 7 7 .6-5.3 4.6L18.4 22 12 18l-6.4 4 1.7-7.8L2 9.6 9 9z"/></svg>'
  };
  U.event = (text, tone, icon) => {
    if (U.auto) return;
    const host = $('events'); const d = document.createElement('div');
    d.className = 'ev ' + (tone || ''); d.innerHTML = (EV_ICONS[icon] || '') + '<span></span>'; d.querySelector('span').textContent = text;
    host.appendChild(d); setTimeout(() => d.remove(), tone === 'impact' || tone === 'big' ? 2300 : 1900);
  };
  const fxAt = person => { if (!person || !window.WORLD || !WORLD.screenPos) return null; const p = WORLD.screenPos(person); return { x: p.x, y: p.y + (WORLD.M ? WORLD.M.charH * 0.45 : 30) }; };
  U.burst = (person, color, big) => {
    if (U.auto) return; const at = fxAt(person); if (!at) return;
    const b = document.createElement('div'); b.className = 'burst' + (big ? ' big' : ''); b.style.left = at.x + 'px'; b.style.top = at.y + 'px'; b.style.setProperty('--c', color);
    let h = '<i class="ring"></i>';
    for (let k = 0; k < 10; k++) h += `<i class="spark" style="--a:${k * 36 + Math.random() * 20}deg;--d:${(big ? 70 : 46) + Math.random() * 26}px"></i>`;
    b.innerHTML = h; $('pops').appendChild(b); setTimeout(() => b.remove(), 1100);
  };
  U.statFx = (person, stat, delta) => {
    if (U.auto) return; const at = fxAt(person); if (!at) return;
    U.burst(person, COLORS[stat]);
    const f = document.createElement('div'); f.className = 'sfloat'; f.innerHTML = ICONS[stat] + `<b>${delta > 0 ? '+' : '−'}${Math.abs(delta)}</b>`;
    f.style.left = at.x + 'px'; f.style.top = (at.y - 30) + 'px'; f.style.color = COLORS[stat];
    $('pops').appendChild(f); setTimeout(() => f.remove(), 1700);
  };

  // ---------- "you" marker over your character ----------
  let lastX = null, moveT = 0;
  function placeMarker() {
    const m = $('you-mark'); if (!m || !window.WORLD || !WORLD.player) return;
    const p = WORLD.player();
    const show = document.body.classList.contains('playing') && !WORLD.fp && p && p.c && p.c.visible && p.active !== false && $('mg').classList.contains('hidden');
    m.classList.toggle('on', !!show); if (!show) { lastX = null; return; }
    const sp = WORLD.screenPos(p);
    m.style.transform = `translate(${sp.x}px, ${sp.y - 8}px)`;
    const moving = (lastX !== null && Math.abs(sp.x - lastX) > 0.3) || p.forceWalk > 0 || (WORLD.speed || 0) > 0.05;
    if (moving) moveT = 20; else moveT = Math.max(0, moveT - 1);
    m.classList.toggle('moving', moveT > 0); lastX = sp.x;
    m.querySelector('.nm').textContent = U.playerName || 'You';
  }

  // ---------- misc ----------
  U.sceneLabel = () => { $('thoughts').innerHTML = ''; };
  U.show = id => $(id).classList.remove('hidden');
  U.hide = id => $(id).classList.add('hidden');
  U.$ = $;
  return U;
})();
