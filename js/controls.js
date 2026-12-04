// Your own body in the desert: walk, run and look around.
// Desktop: W A S D (or arrows) to move, Shift to run, drag the mouse (or ← → / Q E) to look.
// Phone: the stick on the left walks, the RUN button runs, a drag anywhere else looks around.
(function () {
  const C = WORLD.ctl; const $ = id => document.getElementById(id);
  const touch = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;
  document.body.classList.toggle('touch', touch);

  // ---------- look: drag on the scene ----------
  const blocked = t => t.closest && t.closest('button,a,input,#hud,#narr,#mg,.screen,#joy,#runbtn,#mg-splash');
  let look = null;
  document.addEventListener('pointerdown', e => {
    if (!WORLD.fp || !C.free || blocked(e.target) || look) return;
    look = { id: e.pointerId, x: e.clientX };
  });
  document.addEventListener('pointermove', e => {
    if (!look || e.pointerId !== look.id) return;
    const dx = e.clientX - look.x; look.x = e.clientX;
    if (C.free) WORLD.look(dx * (touch ? 0.0085 : 0.0055));
  });
  const endLook = e => { if (look && e.pointerId === look.id) look = null; };
  document.addEventListener('pointerup', endLook); document.addEventListener('pointercancel', endLook);

  // ---------- phone: stick + run ----------
  const joy = $('joy'), knob = joy.querySelector('i'), run = $('runbtn');
  let jid = null, cx = 0, cy = 0;
  const R = () => joy.getBoundingClientRect().width * 0.42;
  const setStick = (dx, dy) => {
    const r = R(); const d = Math.hypot(dx, dy); const k = d > r ? r / d : 1; dx *= k; dy *= k;
    knob.style.transform = `translate(${dx}px,${dy}px)`;
    C.input.jx = Math.abs(dx / r) < 0.15 ? 0 : dx / r; C.input.jy = Math.abs(dy / r) < 0.15 ? 0 : -dy / r;
  };
  joy.addEventListener('pointerdown', e => {
    e.preventDefault(); jid = e.pointerId; joy.setPointerCapture(e.pointerId);
    const b = joy.getBoundingClientRect(); cx = b.left + b.width / 2; cy = b.top + b.height / 2; setStick(e.clientX - cx, e.clientY - cy); joy.classList.add('on');
  });
  joy.addEventListener('pointermove', e => { if (e.pointerId === jid) setStick(e.clientX - cx, e.clientY - cy); });
  const endJoy = e => { if (e.pointerId !== jid) return; jid = null; setStick(0, 0); joy.classList.remove('on'); };
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => joy.addEventListener(ev, endJoy));
  run.addEventListener('pointerdown', e => { e.preventDefault(); run.setPointerCapture && run.setPointerCapture(e.pointerId); C.input.run = true; run.classList.add('on'); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => run.addEventListener(ev, () => { if (!C.pace) C.input.run = false; run.classList.remove('on'); }));

  // ---------- stamina, danger and the first-time hint ----------
  const stam = $('stam').querySelector('i'), hint = $('move-hint');
  let shown = false; try { shown = localStorage.getItem('starlit.moved') === '1'; } catch (e) {}
  let moved = 0, fr = 0; const narr = $('narr');
  (function tick() {
    if (++fr % 10 === 0) { const h = narr.classList.contains('hidden') ? 0 : narr.getBoundingClientRect().height; document.body.style.setProperty('--narr-h', Math.round(h) + 'px'); }
    stam.style.width = (C.stamina * 100).toFixed(1) + '%';
    $('stam').classList.toggle('low', C.stamina < 0.25);
    $('stam').classList.toggle('run', !!C.running);
    if (C.free && !shown) {
      hint.classList.add('on');
      if (Math.abs(C.input.f) > 0.1 || C.running || C.lookT > 0) moved += 1 / 60;
      moved += 1 / 600;
      if (moved > 1.2) { shown = true; hint.classList.remove('on'); try { localStorage.setItem('starlit.moved', '1'); } catch (e) {} }
    } else hint.classList.remove('on');
    requestAnimationFrame(tick);
  })();
  hint.innerHTML = touch
    ? '<b>You are free to move</b><span>Stick: walk · RUN: run · drag: look around</span><small>You march with the line. Fall behind, pass the guide or leave the line, and it is the van.</small>'
    : '<b>You are free to move</b><span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> walk · <kbd>Shift</kbd> run · drag or <kbd>←</kbd><kbd>→</kbd> look</span><small>You march with the line. Fall behind, pass the guide or leave the line, and it is the van.</small>';
})();
