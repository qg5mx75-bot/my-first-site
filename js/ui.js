// DOM interface: narration, choices, thoughts, meters, speech bubbles, key handling.
window.UI = (function () {
  const $ = id => document.getElementById(id);
  const U = { auto: false, fast: false };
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

  // ---------- narration ----------
  let typing = null;
  U.say = (text, opt) => new Promise(resolve => {
    opt = opt || {};
    const box = $('narr'), el = $('narr-text'), sp = $('speaker');
    box.classList.remove('hidden'); box.classList.remove('ready');
    sp.textContent = opt.speaker || (opt.kind === 'think' ? 'Your thoughts' : '');
    el.className = opt.kind || '';
    el.textContent = '';
    const full = opt.kind === 'say' && !text.startsWith('“') ? `“${text}”` : text;
    let i = 0; let done = false;
    const finish = () => { if (typing) clearInterval(typing); typing = null; el.textContent = full; box.classList.add('ready'); done = true; };
    if (U.fast) finish();
    else typing = setInterval(() => { i += 1; el.textContent = full.slice(0, i); if (i % 3 === 0 && window.SFX && opt.kind !== 'think') {} if (i >= full.length) finish(); }, opt.kind === 'say' ? 24 : 20);
    const advance = () => {
      if (!done) { finish(); return; }
      cleanup(); window.SFX && SFX.click(); resolve();
    };
    const keys = { down: e => { if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight') { if (!e.repeat) advance(); return true; } return false; } };
    const click = () => advance();
    const stageClick = (e) => { if (e.target.closest('button,#hud,#mg,#choices,.screen')) return; advance(); };
    function cleanup() { U.popKeys(keys); box.removeEventListener('click', click); document.removeEventListener('pointerup', stageClick); clearTimeout(autoT); }
    U.pushKeys(keys); box.addEventListener('click', click);
    setTimeout(() => document.addEventListener('pointerup', stageClick), 50);
    let autoT = null;
    if (U.auto) autoT = setTimeout(() => { finish(); cleanup(); resolve(); }, 30);
  });
  U.hideNarr = () => $('narr').classList.add('hidden');

  // ---------- thoughts ----------
  U.thought = (text, ms) => {
    const d = document.createElement('div'); d.className = 'thought'; d.textContent = text;
    const box = $('thoughts'); box.innerHTML = ''; box.appendChild(d);
    setTimeout(() => d.remove(), (ms || 6000));
  };

  // ---------- choices ----------
  U.choose = (prompt, options) => new Promise(resolve => {
    const box = $('choices'); box.innerHTML = ''; box.classList.remove('hidden');
    const nb = $('narr'); box.style.bottom = nb.classList.contains('hidden') ? '' : (window.innerHeight - nb.getBoundingClientRect().top + 10) + 'px';
    const p = document.createElement('p'); p.className = 'prompt'; p.textContent = prompt; box.appendChild(p);
    const btns = options.map((o, i) => {
      const b = document.createElement('button'); b.className = 'choice'; b.style.animationDelay = (i * 0.12) + 's';
      b.innerHTML = `<span class="n">${i + 1}</span><span class="t"></span>${o.h ? '<span class="h"></span>' : ''}`;
      b.querySelector('.t').textContent = o.t; if (o.h) b.querySelector('.h').textContent = o.h;
      b.addEventListener('click', () => pick(i)); box.appendChild(b); return b;
    });
    let picked = false;
    const keys = { down: e => { const n = parseInt(e.key, 10); if (n >= 1 && n <= options.length) { pick(n - 1); return true; } return false; } };
    U.pushKeys(keys);
    function pick(i) {
      if (picked) return; picked = true; U.popKeys(keys); btns[i].classList.add('picked'); window.SFX && SFX.click();
      setTimeout(() => { box.classList.add('hidden'); box.innerHTML = ''; resolve(i); }, U.fast ? 10 : 380);
    }
  });

  // ---------- meters ----------
  const COLORS = { will: 'var(--will)', dignity: 'var(--dig)', obedience: 'var(--obe)' };
  const NAMES = { will: 'Will', dignity: 'Dignity', obedience: 'Obedience' };
  U.renderMeters = (st) => {
    const m = $('meters');
    if (!m.children.length) {
      m.innerHTML = ['will', 'dignity', 'obedience'].map(k => `<div class="meter" id="m-${k}" title="${NAMES[k]}"><b style="color:${COLORS[k]}">${NAMES[k]}</b><div class="bar"><div class="fill" style="background:${COLORS[k]}"></div></div><span class="val"></span></div>`).join('');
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
    $('pops').appendChild(d); setTimeout(() => d.remove(), 1900);
  };

  // ---------- world speech bubbles ----------
  const bubs = new Set();
  U.bubble = (person, text, ms, cls) => {
    const d = document.createElement('div'); d.className = 'bub' + (cls ? ' ' + cls : ''); d.textContent = text; $('bubbles').appendChild(d);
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
  U.sceneLabel = (txt) => { $('thoughts').innerHTML = ''; const el = $('scene-label'); el.textContent = txt; el.classList.add('show'); clearTimeout(U._sl); U._sl = setTimeout(() => el.classList.remove('show'), 3800); };
  U.show = id => $(id).classList.remove('hidden');
  U.hide = id => $(id).classList.add('hidden');
  U.$ = $;
  return U;
})();
