// DOM interface: dialogue with portraits, choices, dice checks, chapter cards, thoughts, meters, bubbles, keys.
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
    if (U.fast) finish();
    else typing = setInterval(() => { i += 2; el.textContent = full.slice(0, i); if (talk && i % 6 === 0 && window.SFX) SFX.voice(who); if (i >= full.length) finish(); }, 26);
    const advance = () => {
      if (!done) { finish(); return; }
      cleanup(); window.SFX && SFX.click(); resolve();
    };
    const keys = { down: e => { if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight') { if (!e.repeat) advance(); return true; } return false; } };
    const click = () => advance();
    const stageClick = (e) => { if (e.target.closest('button,#hud,#mg,#narr,.screen,#dice')) return; advance(); };
    function cleanup() { U.popKeys(keys); box.removeEventListener('click', click); document.removeEventListener('pointerup', stageClick); clearTimeout(autoT); }
    U.pushKeys(keys); box.addEventListener('click', click);
    setTimeout(() => document.addEventListener('pointerup', stageClick), 50);
    let autoT = null;
    if (U.auto) autoT = setTimeout(() => { finish(); cleanup(); resolve(); }, 30);
  });
  U.hideNarr = () => { $('narr').classList.add('hidden'); WORLD.focusOn && WORLD.focusOn(null); };

  // ---------- thoughts ----------
  U.thought = (text, ms) => {
    const d = document.createElement('div'); d.className = 'thought'; d.textContent = text;
    const box = $('thoughts'); box.innerHTML = ''; box.appendChild(d);
    setTimeout(() => d.remove(), (ms || 6000));
  };

  // ---------- choices (inside the dialogue frame) ----------
  const DICE_IC = '<svg class="dice-ic" viewBox="0 0 100 100"><polygon points="50,5 92,28 92,72 50,95 8,72 8,28"/><polygon points="50,25 74,64 26,64"/></svg>';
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
      if (o.check) tag = `<span class="tag ${o.check.stat}">${o.check.stat.toUpperCase()}${DICE_IC}</span>`;
      else if (o.tag) tag = `<span class="tag ${o.tag}">${o.tag === 'end' ? 'RISK' : o.tag.toUpperCase()}</span>`;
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

  // ---------- dice check (d20 + modifier vs DC) ----------
  const STAT_COL = { will: 'var(--will)', dignity: 'var(--dig)', obedience: 'var(--obe)' };
  U.roll = ({ stat, value, dc, label }) => new Promise(resolve => {
    const mod = Math.floor((value - 5) / 2);
    const roll = 1 + Math.floor(Math.random() * 20); const total = roll + mod;
    const ok = roll === 20 || (roll !== 1 && total >= dc);
    const d = $('dice'); d.classList.remove('hidden'); d.style.setProperty('--dk', STAT_COL[stat]);
    d.querySelector('.dice-kind').textContent = `${stat.toUpperCase()} CHECK · DC ${dc}`;
    d.querySelector('.dice-label').textContent = label;
    const num = d.querySelector('.d-num'), die = d.querySelector('.d20'), math = d.querySelector('.dice-math'), res = d.querySelector('.dice-res');
    math.textContent = `Your ${stat}: ${value} → modifier ${mod >= 0 ? '+' : '−'}${Math.abs(mod)}`; res.textContent = ''; res.className = 'dice-res';
    die.classList.add('rolling'); window.SFX && SFX.dice();
    let k = 0; const spin = setInterval(() => { num.textContent = 1 + Math.floor(Math.random() * 20); if (++k % 3 === 0 && window.SFX) SFX.tick(); }, 60);
    const land = () => {
      clearInterval(spin); die.classList.remove('rolling'); num.textContent = roll;
      math.textContent = `Rolled ${roll} ${mod >= 0 ? '+' : '−'} ${Math.abs(mod)} = ${total}  (needed ${dc})${roll === 20 ? ' · natural 20!' : roll === 1 ? ' · natural 1!' : ''}`;
      res.textContent = ok ? 'SUCCESS' : 'FAILURE'; res.classList.add(ok ? 'ok' : 'no');
      window.SFX && (ok ? SFX.good() : SFX.bad());
      const close = () => { clearTimeout(t); U.popKeys(keys); d.removeEventListener('click', close); d.classList.add('hidden'); resolve({ ok, roll, total, mod }); };
      const keys = { down: e => { if (e.key === ' ' || e.key === 'Enter') { close(); return true; } return true; } };
      U.pushKeys(keys); d.addEventListener('click', close);
      const t = setTimeout(close, U.fast ? 20 : 2600);
    };
    setTimeout(land, U.fast ? 10 : 1300);
  });

  // ---------- chapter card ----------
  U.chapter = (num, title, time) => new Promise(resolve => {
    $('thoughts').innerHTML = '';
    const c = $('chapter'); c.querySelector('.ch-num').textContent = num; c.querySelector('.ch-title').textContent = title; c.querySelector('.ch-time').textContent = time;
    c.classList.remove('hidden'); c.style.animation = 'none'; void c.offsetWidth; c.style.animation = '';
    window.SFX && SFX.gong();
    setTimeout(() => { c.classList.add('hidden'); resolve(); }, U.fast ? 10 : 2500);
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
    const b = { d, person }; bubs.add(b); positionBubble(b);
    const kill = () => { if (!bubs.has(b)) return; bubs.delete(b); d.style.opacity = 0; setTimeout(() => d.remove(), 400); };
    if (ms !== 0) setTimeout(kill, ms || 2600);
    b.kill = kill; return b;
  };
  function positionBubble(b) {
    if (!b.person || !window.WORLD || !WORLD.screenPos) return;
    const p = WORLD.screenPos(b.person); const hw = b.d.offsetWidth / 2 + 6;
    b.d.style.left = Math.max(hw, Math.min(window.innerWidth - hw, p.x)) + 'px'; b.d.style.top = Math.max(b.d.offsetHeight + 60, p.y - 6) + 'px';
  }
  U.updateBubbles = () => bubs.forEach(positionBubble);
  U.clearBubbles = () => { bubs.forEach(b => b.kill()); };

  // ---------- misc ----------
  U.sceneLabel = () => { $('thoughts').innerHTML = ''; };
  U.show = id => $(id).classList.remove('hidden');
  U.hide = id => $(id).classList.add('hidden');
  U.$ = $;
  return U;
})();
