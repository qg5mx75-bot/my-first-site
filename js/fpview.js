// First-person view: the same living desert, seen through your own eyes.
// world.js keeps simulating the scene exactly as before (positions, poses, the van, the rock, the camp);
// this layer re-projects that simulation in perspective from where you stand, hides the side-view
// drawing, and draws the runners from behind (or from the front when they turn to face you).
(function () {
  const W$ = window.WORLD;
  let I, O, M, S;
  const KEY = 'starlit.view';
  try { W$.fp = localStorage.getItem(KEY) !== 'side'; } catch (e) { W$.fp = true; }

  // ---------- textures (a person is ~205 units tall, feet at y = 0) ----------
  const SKIN = ['#c68e63', '#a8714b', '#e0b088', '#8a5a3c', '#d79f74'];
  function makeTex() {
    const T = I.canvasTex, rr = I.rr;
    T('fLeg', 24, 84, c => { rr(c, 2, 0, 20, 72, 8); c.fillStyle = '#525870'; c.fill(); rr(c, 1, 66, 22, 16, 7); c.fillStyle = '#26262c'; c.fill(); c.fillStyle = 'rgba(255,255,255,.08)'; c.fillRect(4, 4, 5, 60); });
    T('fLegG', 24, 84, c => { rr(c, 2, 0, 20, 72, 8); c.fillStyle = '#1c2030'; c.fill(); rr(c, 1, 64, 22, 18, 7); c.fillStyle = '#0e0e12'; c.fill(); c.fillStyle = 'rgba(255,255,255,.22)'; c.fillRect(5, 67, 13, 2); });
    T('fArm', 20, 70, c => { rr(c, 2, 0, 16, 56, 8); c.fillStyle = '#868b95'; c.fill(); c.fillStyle = 'rgba(40,40,60,.25)'; c.fillRect(2, 50, 16, 5); c.fillStyle = '#b27f5a'; c.beginPath(); c.arc(10, 61, 8, 0, 7); c.fill(); });
    T('fArmG', 20, 70, c => { rr(c, 2, 0, 16, 56, 8); c.fillStyle = '#23283a'; c.fill(); c.fillStyle = '#9e2636'; c.fillRect(2, 13, 16, 8); c.fillStyle = '#8a5838'; c.beginPath(); c.arc(10, 61, 8, 0, 7); c.fill(); });
    const jumper = (front) => c => {
      rr(c, 3, 2, 62, 80, 22); c.fillStyle = '#8f949e'; c.fill();
      c.save(); c.clip();
      const g = c.createLinearGradient(0, 0, 68, 0); g.addColorStop(0, 'rgba(255,255,255,.16)'); g.addColorStop(0.45, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(30,30,50,.28)'); c.fillStyle = g; c.fillRect(0, 0, 68, 84);
      c.strokeStyle = 'rgba(40,40,60,.25)'; c.lineWidth = 2; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(4, 72 + i * 3); c.lineTo(64, 72 + i * 3); c.stroke(); }
      if (!front) { c.strokeStyle = 'rgba(40,40,60,.18)'; c.beginPath(); c.moveTo(34, 10); c.lineTo(34, 68); c.stroke(); }
      c.restore();
      c.fillStyle = '#7b808b'; c.beginPath(); c.ellipse(34, 6, 15, 6, 0, 0, 7); c.fill();
      if (front) { c.fillStyle = '#6f7480'; c.beginPath(); c.moveTo(22, 3); c.lineTo(34, 20); c.lineTo(46, 3); c.fill(); }
    };
    T('bTorso', 68, 84, jumper(false)); T('fTorso', 68, 84, jumper(true));
    const uniform = (front) => c => {
      rr(c, 3, 2, 62, 80, 18); c.fillStyle = '#262b3d'; c.fill();
      c.save(); c.clip(); const g = c.createLinearGradient(0, 0, 68, 0); g.addColorStop(0, 'rgba(255,255,255,.1)'); g.addColorStop(1, 'rgba(0,0,0,.3)'); c.fillStyle = g; c.fillRect(0, 0, 68, 84);
      c.fillStyle = '#121522'; c.fillRect(0, 64, 68, 9); if (front) { c.fillStyle = '#c9a54a'; c.fillRect(29, 64, 10, 9); }
      c.restore();
      if (front) {
        c.fillStyle = '#1a1e2c'; c.beginPath(); c.moveTo(18, 2); c.lineTo(34, 20); c.lineTo(50, 2); c.fill();
        c.fillStyle = '#c9ced8'; [28, 40, 52].forEach(y => { c.beginPath(); c.arc(34, y, 2.6, 0, 7); c.fill(); });
        c.fillStyle = '#e6ebf3'; c.beginPath(); c.moveTo(48, 26); c.lineTo(52, 33); c.lineTo(44, 33); c.fill();
      } else { c.fillStyle = '#1a1e2c'; c.fillRect(22, 2, 24, 6); }
    };
    T('bTorsoG', 68, 84, uniform(false)); T('fTorsoG', 68, 84, uniform(true));
    SKIN.forEach((col, i) => {
      T('bHead' + i, 50, 50, c => {
        c.fillStyle = col; c.beginPath(); c.ellipse(5, 25, 5, 8, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(45, 25, 5, 8, 0, 0, 7); c.fill();
        c.fillStyle = col; c.fillRect(16, 34, 18, 16); c.beginPath(); c.arc(25, 24, 20, 0, 7); c.fill();
        // short hair under the cap, with the neck and the back of the ears showing
        c.save(); c.beginPath(); c.arc(25, 24, 20, 0, 7); c.clip();
        c.fillStyle = '#4a3428'; c.beginPath(); c.moveTo(4, 10); c.lineTo(46, 10); c.lineTo(46, 30); c.quadraticCurveTo(25, 40, 4, 30); c.closePath(); c.fill();
        c.strokeStyle = 'rgba(255,255,255,.1)'; c.lineWidth = 1; for (let x = 8; x < 44; x += 4) { c.beginPath(); c.moveTo(x, 14); c.lineTo(x + 1, 30); c.stroke(); }
        c.restore();
        c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(16, 40, 18, 3);
      });
      T('fHead' + i, 50, 50, c => {
        c.fillStyle = col; c.beginPath(); c.ellipse(5, 25, 5, 8, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(45, 25, 5, 8, 0, 0, 7); c.fill();
        c.fillRect(17, 36, 16, 14);
        c.beginPath(); c.arc(25, 24, 20, 0, 7); c.fill();
        c.fillStyle = 'rgba(0,0,0,.12)'; c.beginPath(); c.ellipse(25, 31, 3, 4, 0, 0, 7); c.fill();
        c.fillStyle = '#2a1a12'; c.beginPath(); c.arc(18, 24, 2.4, 0, 7); c.fill(); c.beginPath(); c.arc(32, 24, 2.4, 0, 7); c.fill();
        c.strokeStyle = '#2a1a12'; c.lineWidth = 2; c.beginPath(); c.moveTo(14, 18); c.lineTo(22, 17); c.moveTo(28, 17); c.lineTo(36, 18); c.stroke();
        c.lineWidth = 1.6; c.beginPath(); c.moveTo(21, 37); c.quadraticCurveTo(25, 39, 29, 37); c.stroke();
      });
    });
    T('capW', 52, 30, c => { c.fillStyle = '#f8f6ef'; c.beginPath(); c.ellipse(26, 26, 23, 22, 0, Math.PI, 0); c.fill(); rr(c, 2, 20, 48, 9, 4); c.fill(); c.fillStyle = 'rgba(120,120,140,.22)'; c.beginPath(); c.ellipse(34, 20, 12, 15, 0, Math.PI * 1.15, Math.PI * 1.9); c.fill(); c.strokeStyle = 'rgba(120,120,140,.35)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(2, 24); c.lineTo(50, 24); c.stroke(); });
    T('capGB', 56, 32, c => { c.fillStyle = '#1c2030'; c.beginPath(); c.ellipse(28, 24, 24, 20, 0, Math.PI, 0); c.fill(); rr(c, 3, 18, 50, 10, 3); c.fill(); c.fillStyle = '#aab4c6'; c.fillRect(4, 19, 48, 4); });
    T('capGF', 56, 38, c => { c.fillStyle = '#1c2030'; c.beginPath(); c.ellipse(28, 24, 24, 20, 0, Math.PI, 0); c.fill(); rr(c, 3, 18, 50, 10, 3); c.fill(); c.fillStyle = '#aab4c6'; c.fillRect(4, 19, 48, 4); c.fillStyle = '#0e1018'; c.beginPath(); c.ellipse(28, 30, 22, 6, 0, 0, Math.PI); c.fill(); c.fillStyle = '#e6ebf3'; c.beginPath(); c.arc(28, 11, 4, 0, 7); c.fill(); });
    T('fBeard', 36, 22, c => { c.fillStyle = '#2a1a12'; c.beginPath(); c.moveTo(2, 2); c.quadraticCurveTo(4, 20, 18, 21); c.quadraticCurveTo(32, 20, 34, 2); c.quadraticCurveTo(26, 10, 18, 10); c.quadraticCurveTo(10, 10, 2, 2); c.fill(); });
    T('fMust', 22, 8, c => { c.fillStyle = '#2a1a12'; c.beginPath(); c.moveTo(1, 6); c.quadraticCurveTo(11, -2, 21, 6); c.quadraticCurveTo(11, 3, 1, 6); c.fill(); });
    T('lap', 104, 36, c => { c.fillStyle = '#525870'; c.beginPath(); c.ellipse(52, 18, 50, 15, 0, 0, 7); c.fill(); c.fillStyle = '#26262c'; c.beginPath(); c.ellipse(14, 22, 12, 7, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(90, 22, 12, 7, 0, 0, 7); c.fill(); });
    // your own arm, reaching up from the bottom of the screen
    T('pArm', 96, 300, c => {
      const sk = '#c68e63';
      rr(c, 10, 70, 76, 240, 34); const g = c.createLinearGradient(10, 0, 86, 0); g.addColorStop(0, '#9aa0aa'); g.addColorStop(0.6, '#868b95'); g.addColorStop(1, '#6c717c'); c.fillStyle = g; c.fill();
      c.fillStyle = '#767b86'; rr(c, 8, 62, 80, 22, 10); c.fill();
      c.strokeStyle = 'rgba(40,40,60,.25)'; c.lineWidth = 2; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(12, 68 + i * 5); c.lineTo(84, 68 + i * 5); c.stroke(); }
      c.fillStyle = sk; rr(c, 20, 6, 56, 64, 24); c.fill();
      c.fillStyle = 'rgba(0,0,0,.1)'; c.fillRect(60, 10, 14, 54);
      c.fillStyle = sk; [[24, 0], [36, -6], [48, -6], [60, -2]].forEach(([x, y]) => { rr(c, x, 6 + y, 12, 30, 6); c.fill(); });
    });
    T('fpVanB', 220, 170, c => {
      rr(c, 6, 4, 208, 140, 18); const g = c.createLinearGradient(0, 0, 0, 150); g.addColorStop(0, '#f1ece0'); g.addColorStop(1, '#cfc6b2'); c.fillStyle = g; c.fill();
      c.fillStyle = '#34465a'; rr(c, 22, 18, 80, 52, 6); c.fill(); rr(c, 118, 18, 80, 52, 6); c.fill();
      c.fillStyle = 'rgba(255,255,255,.22)'; c.fillRect(28, 22, 14, 44); c.fillRect(124, 22, 14, 44);
      c.fillStyle = '#9a5b3a'; c.fillRect(6, 86, 208, 12); c.strokeStyle = 'rgba(60,50,40,.35)'; c.lineWidth = 2; c.beginPath(); c.moveTo(110, 10); c.lineTo(110, 140); c.stroke();
      c.fillStyle = '#c8283a'; rr(c, 10, 100, 16, 22, 4); c.fill(); rr(c, 194, 100, 16, 22, 4); c.fill();
      c.fillStyle = '#3a3530'; rr(c, 2, 132, 216, 14, 5); c.fill(); c.fillStyle = '#1f1d22'; rr(c, 18, 146, 34, 22, 6); c.fill(); rr(c, 168, 146, 34, 22, 6); c.fill();
    });
    T('fpVanF', 220, 170, c => {
      rr(c, 6, 4, 208, 140, 18); const g = c.createLinearGradient(0, 0, 0, 150); g.addColorStop(0, '#f1ece0'); g.addColorStop(1, '#cfc6b2'); c.fillStyle = g; c.fill();
      c.fillStyle = '#34465a'; c.beginPath(); c.moveTo(24, 66); c.lineTo(36, 18); c.lineTo(184, 18); c.lineTo(196, 66); c.fill();
      c.fillStyle = 'rgba(255,255,255,.2)'; c.beginPath(); c.moveTo(48, 62); c.lineTo(58, 22); c.lineTo(76, 22); c.lineTo(66, 62); c.fill();
      c.fillStyle = '#9a5b3a'; c.fillRect(6, 86, 208, 12);
      c.fillStyle = '#ffd36a'; rr(c, 14, 100, 30, 18, 6); c.fill(); rr(c, 176, 100, 30, 18, 6); c.fill();
      c.fillStyle = '#5a5248'; for (let i = 0; i < 4; i++) c.fillRect(80, 102 + i * 6, 60, 3);
      c.fillStyle = '#3a3530'; rr(c, 2, 132, 216, 14, 5); c.fill(); c.fillStyle = '#1f1d22'; rr(c, 18, 146, 34, 22, 6); c.fill(); rr(c, 168, 146, 34, 22, 6); c.fill();
    });
  }

  // ---------- objects ----------
  const F = {}; // view objects
  const people = () => O.people.concat([O.guide]);
  function figure(q) {
    const g = q.guide; const skin = q.face != null ? q.face : 0;
    const c = S.add.container(0, 0);
    const halo = S.add.image(0, -110, 'glow').setScale(2.4, 3).setBlendMode(Phaser.BlendModes.ADD).setTint(0xffd98a).setAlpha(0);
    const sh = S.add.image(0, 0, 'shadow').setScale(1.7, 0.45);
    const legL = S.add.image(-11, -84, g ? 'fLegG' : 'fLeg').setOrigin(0.5, 0);
    const legR = S.add.image(11, -84, g ? 'fLegG' : 'fLeg').setOrigin(0.5, 0);
    const lap = S.add.image(0, -14, 'lap').setVisible(false);
    const up = S.add.container(0, 0);
    const torso = S.add.image(0, -120, g ? 'bTorsoG' : 'bTorso');
    const armL = S.add.image(-32, -156, g ? 'fArmG' : 'fArm').setOrigin(0.5, 0.06);
    const armR = S.add.image(32, -156, g ? 'fArmG' : 'fArm').setOrigin(0.5, 0.06);
    const head = S.add.image(0, -180, 'bHead' + skin);
    const beard = S.add.image(0, -164, 'fBeard').setVisible(false);
    const must = S.add.image(0, -172, 'fMust').setVisible(false);
    const cap = S.add.image(0, -197, g ? 'capGB' : 'capW');
    const prop = S.add.image(0, 0, 'cig').setScale(1.6).setVisible(false);
    up.add([torso, armL, armR, head, beard, must, cap, prop]);
    c.add([halo, sh, legL, legR, lap, up]);
    F.actors.add(c);
    q.fp = { c, halo, sh, legL, legR, lap, up, torso, armL, armR, head, beard, must, cap, prop, skin, front: null, vis: false, x: 0, top: 0, z: 9, puffT: 0 };
    q.fp.parts = [legL, legR, lap, torso, armL, armR, head, beard, must, cap];
  }
  W$.fpCreate = () => {
    I = W$._in; O = I.O; M = I.M; S = I.S;
    // remember each runner's face so their head matches the side view
    const faces = [0, 1, 2, 3, 4, 1, 0, 2, 4, 3, 1, 0, 2, 3, 4, 2, 1, 0];
    O.people.forEach((q, i) => { q.face = faces[i]; q.beardy = [2, 7, 11, 16].includes(i); q.musty = [4, 9, 13, 14, 17].includes(i); });
    O.guide.face = 3; O.guide.musty = true;
    makeTex();
    F.root = S.add.container(0, 0).setDepth(9);
    F.far = S.add.tileSprite(0, 0, 10, 10, 'dFar').setOrigin(0, 1);
    F.mid = S.add.tileSprite(0, 0, 10, 10, 'dMid').setOrigin(0, 1);
    F.hill = S.add.image(0, 0, 'hill').setOrigin(0.5, 1).setVisible(false);
    F.ground = S.add.graphics();
    F.rock = S.add.image(0, 0, 'rock').setOrigin(0.5, 1).setVisible(false);
    F.lampGlow = S.add.image(0, 0, 'glow').setBlendMode(Phaser.BlendModes.ADD).setTint(0xffb860).setVisible(false);
    F.lamp = S.add.image(0, 0, 'lamp').setOrigin(0.5, 1).setVisible(false);
    F.van = S.add.image(0, 0, 'fpVanB').setOrigin(0.5, 1).setVisible(false);
    F.vanLights = S.add.image(0, 0, 'glow').setBlendMode(Phaser.BlendModes.ADD).setTint(0xff3030).setVisible(false);
    F.actors = S.add.container(0, 0);
    F.fx = S.add.graphics();
    F.glows = [];
    F.root.add([F.far, F.mid, F.hill, F.ground, F.lampGlow, F.actors, F.fx]);
    people().forEach(figure);
    F.actors.add([F.rock, F.lamp, F.van, F.vanLights]);
    F.handL = S.add.image(0, 0, 'pArm').setOrigin(0.5, 0.12).setDepth(30);
    F.handR = S.add.image(0, 0, 'pArm').setOrigin(0.5, 0.12).setDepth(30).setFlipX(true);
    F.handProp = S.add.image(0, 0, 'bread').setDepth(30.5).setVisible(false);
    F.smoke = S.add.particles(0, 0, 'soft', { lifespan: 2200, speedX: { min: -12, max: 10 }, speedY: { min: -34, max: -16 }, scale: { start: 0.1, end: 0.6 }, alpha: { start: 0.4, end: 0 }, tint: 0xd8d8de, emitting: false }).setDepth(30.6);
    F.blink = S.add.rectangle(0, 0, 10, 10, 0x05060f).setOrigin(0, 0).setDepth(39).setAlpha(0);
    F.extra = [F.root, F.handL, F.handR, F.handProp, F.smoke, F.blink];
    applyMode();
  };
  W$.fpLayout = () => {
    if (!F.root) return;
    F.blink.setSize(M.W, M.H);
  };

  // ---------- camera ----------
  const cam = { x: 0, L: 0.68, facing: 1, eye: 1.6, kind: 'march', wx: 0, init: false, yaw: 0, bob: 0 };
  let blink = 0;
  const HY = () => Math.round(M.horizonY + M.charH * 0.4);
  const FOC = () => Math.min(M.H * 0.42, M.W * 0.6);
  const mpp = () => 1.75 / M.charH;             // metres per side-view pixel (a person is 1.75 m)
  const squash = z => (z < 4 ? z : 4 + (z - 4) * 0.55); // keep far runners (and the guide) readable
  const LANE = 1.35, CAM_L = 0.68; // the guide leads in the gap you look down
const lane = q => q.guide ? CAM_L : (q.row - 1) * LANE + ((q.jit || 0) / 7 - 0.5) * 0.3;
  function project(L, z, h) {
    const f = FOC() / z; return { x: M.W / 2 + (L - cam.L) * f + cam.yaw, y: HY() + (cam.eye - (h || 0)) * f + cam.bob, f };
  }
  // where a runner is, in metres from your eyes: lateral L, depth z
  function place(q) {
    if (cam.kind === 'camp') {
      const wx = q.mode === 'world' ? q.wx : q.x - M.W / 2 + W$.camX; const wy = q.mode === 'world' ? q.wy : q.y;
      return { L: (wx - cam.wx) * mpp() * 0.9, z: campZ(wy) };
    }
    return { L: lane(q), z: squash((q.x - cam.x) * mpp() * 1.3 * cam.facing) };
  }
  const campZ = wy => 2.4 + (M.groundY + M.charH * 0.3 - wy) / M.charH * 10;

  function updateCamera(dt) {
    const p = W$.player();
    const kind = W$.mode === 'camp' ? 'camp' : 'march';
    let facing = 1, tx = cam.x, tL = CAM_L;
    if (kind === 'march') {
      const slots = O.people.filter(q => q.active && q.mode === 'slot' && q.c.visible);
      if (p.mode === 'slot' || !slots.length) {
        const minX = slots.length ? Math.min(...slots.map(q => q.x)) : p.x;
        tx = minX - M.spacing * 1.9; facing = p.act === 'look' ? -1 : 1;
      } else { tx = p.x; tL = lane(p); facing = p.mode === 'free' ? (p.dir || 1) : 1; }
    } else { cam.wx += (((p.mode === 'world' ? p.wx : W$.camX)) - cam.wx) * Math.min(1, dt * 6); }
    if (!cam.init || kind !== cam.kind) { if (cam.init) blink = 1; cam.kind = kind; cam.x = tx; cam.L = tL; cam.wx = p.mode === 'world' ? p.wx : W$.camX; cam.init = true; }
    if (facing !== cam.facing) { blink = 1; cam.facing = facing; cam.x = tx; }
    cam.x += (tx - cam.x) * Math.min(1, dt * 4); cam.L += (tL - cam.L) * Math.min(1, dt * 3);
    const eye = p.pose === 'sit' ? 0.95 : 1.6; cam.eye += (eye - cam.eye) * Math.min(1, dt * 3);
    // you look a little toward whoever is speaking
    let yaw = 0; const sp = W$.speaker; if (sp && sp !== p && sp.fp && sp.fp.vis) yaw = (M.W / 2 - sp.fp.x) * 0.25;
    cam.yaw += (yaw - cam.yaw) * Math.min(1, dt * 2.5);
    const w = W$.calm ? 0 : Math.min(1, p.walk || 0);
    cam.bob = -Math.abs(Math.sin(p.phase || 0)) * M.H * 0.012 * w;
    blink = Math.max(0, blink - dt * 2.6);
  }

  // ---------- ground ----------
  const pebbles = [...Array(46)].map(() => ({ L: (Math.random() - 0.5) * 26, z: Math.random() * 30, s: 0.5 + Math.random() }));
  function drawGround(P, ts) {
    const g = F.ground; g.clear(); const hy = HY(); const W = M.W, H = M.H;
    const near = I.lerpC(P.ground, 0x000000, 0.06), far = I.lerpC(P.mid, P.ground, 0.4);
    g.fillGradientStyle(far, far, near, near, 1); g.fillRect(0, hy - 2, W, H - hy + 4);
    const fwd = (cam.kind === 'camp' ? 0 : W$.scroll * mpp() * 1.3);
    // ripples sliding toward you as you run
    const gap = 1.1; const off = fwd % gap; const line = I.lerpC(P.ground, 0x2a1a20, 0.22);
    for (let j = 0; j < 26; j++) {
      const z = 0.6 + j * gap - off; if (z <= 0.3) continue; const pr = project(0, z); if (pr.y > H + 4) continue;
      g.lineStyle(Math.max(1, 2.4 - z * 0.08), line, Math.max(0, 0.22 - z * 0.008));
      g.beginPath(); for (let x = 0; x <= W; x += 32) { const yy = pr.y + Math.sin(x * 0.012 + z * 1.7) * pr.f * 0.025; if (x === 0) g.moveTo(x, yy); else g.lineTo(x, yy); } g.strokePath();
    }
    // pebbles and tufts in the sand
    const latOff = cam.kind === 'camp' ? cam.wx * mpp() * 0.9 : 0; const peb = I.lerpC(P.ground, 0x2a1a20, 0.35);
    for (const b of pebbles) {
      let z = ((b.z - fwd) % 30 + 30) % 30 + 0.5; let L = ((b.L - latOff) % 26 + 39) % 26 - 13;
      const pr = project(L, z); if (pr.y > H + 10 || pr.x < -40 || pr.x > W + 40) continue;
      g.fillStyle(peb, Math.min(0.5, 0.7 - z * 0.02)); g.fillEllipse(pr.x, pr.y, 0.12 * b.s * pr.f, 0.04 * b.s * pr.f);
    }
    // the van's tracks, running back toward the horizon
    if (O.tracks.visible && O.tracks.alpha > 0.01) {
      g.fillStyle(I.lerpC(P.ground, 0x1a1020, 0.45), 0.55 * O.tracks.alpha);
      for (let k = 0; k < 40; k++) { const z = 1 + k * 0.7 - (fwd % 0.7); for (const L of [-0.9, 0.9]) { const pr = project(L + 0.6, z); g.fillEllipse(pr.x, pr.y, 0.18 * pr.f, 0.06 * pr.f); } }
    }
  }

  // ---------- figures ----------
  function poseFigure(q, f, front, ts) {
    const s = Math.sin(q.phase || 0); const A = Math.min(1, q.walk || 0); const jit = q.jit || 0;
    let aL = 0.12, aR = -0.12, upY = 0, upR = 0, sitting = false;
    f.legL.y = -84 - Math.max(0, s) * 12 * A; f.legR.y = -84 - Math.max(0, -s) * 12 * A;
    f.legL.scaleY = 1 - Math.max(0, s) * 0.2 * A; f.legR.scaleY = 1 - Math.max(0, -s) * 0.2 * A;
    aL += s * 0.3 * A; aR += s * 0.3 * A; upY = -Math.abs(s) * 6 * A + Math.sin(ts * 1.6 + jit) * 1.2; upR = s * 0.03 * A;
    f.c.rotation = 0;
    if (q.pose === 'sit') { sitting = true; upY = 74 + Math.sin(ts * 1.4 + jit) * 1; aL = 0.4; aR = -0.4; }
    else if (q.pose === 'fallen') { f.c.rotation = jit > 3.5 ? 1.45 : -1.45; }
    else if (q.pose === 'raise') { aL = 2.6 + Math.sin(ts * 9 + jit) * 0.22; aR = -2.6 - Math.sin(ts * 8 + jit) * 0.22; upY = -Math.abs(Math.sin(ts * 6 + jit)) * 6; }
    else if (q.pose === 'point') { aR = -2.1; }
    else if (q.pose === 'talk') { aR = -0.5 + Math.sin(ts * 4 + jit) * 0.45; }
    let prop = null; const a = q.act;
    if (a === 'smoke' || a === 'drink' || a === 'eat') { aR = -2.75 + Math.sin(ts * 2 + jit) * 0.06; prop = a === 'smoke' ? 'cig' : a === 'drink' ? 'flask' : 'bread'; }
    else if (a === 'blow' || a === 'wipe' || a === 'cap') aR = -2.8;
    else if (a === 'whisper') { aR = -2.5; upR = 0.08; }
    else if (a === 'laugh') { upY += Math.sin(ts * 32) * 2.5; aL = 0.7; upR = Math.sin(ts * 6) * 0.04; }
    else if (a === 'protest') { aL = 2.5 + Math.sin(ts * 10) * 0.3; aR = -2.5 - Math.sin(ts * 11) * 0.3; }
    else if (a === 'hurt' || a === 'limp') { upR = 0.1; upY += 4; aL = 0.5; }
    else if (a === 'weary') { upY += 9; upR = 0.07; aL = 0.02; aR = -0.02; }
    else if (a === 'talk' && q.pose !== 'sit') { aR = -0.5 + Math.sin(ts * 4 + jit) * 0.45; }
    f.armL.rotation = aL; f.armR.rotation = aR; f.up.y = upY; f.up.rotation = upR;
    f.legL.setVisible(!sitting); f.legR.setVisible(!sitting); f.lap.setVisible(sitting);
    if (prop) { f.prop.setTexture(prop).setVisible(true); f.prop.setPosition(18, -186); }
    else f.prop.setVisible(false);
    if (front !== f.front) {
      f.front = front; const g = q.guide;
      f.torso.setTexture(front ? (g ? 'fTorsoG' : 'fTorso') : (g ? 'bTorsoG' : 'bTorso'));
      f.head.setTexture((front ? 'fHead' : 'bHead') + f.skin);
      f.cap.setTexture(g ? (front ? 'capGF' : 'capGB') : 'capW'); f.cap.y = g && front ? -194 : -197;
      f.beard.setVisible(front && !!q.beardy); f.must.setVisible(front && !!q.musty);
      // in front of the body when facing you, behind it when seen from the back
      f.up.bringToTop(f.armL); f.up.bringToTop(f.armR); f.up.bringToTop(f.head); f.up.bringToTop(f.beard); f.up.bringToTop(f.must); f.up.bringToTop(f.cap); f.up.bringToTop(f.prop);
    }
    return prop;
  }

  function updateFigures(dt, ts, P) {
    const lampOn = O.lamp.visible && O.lampGlow.visible;
    const lampP = lampOn ? place({ mode: 'world', wx: O.lamp.wx, wy: M.groundY - M.charH * 0.05, x: O.lamp.x, y: O.lamp.y, row: 1 }) : null;
    for (const q of people()) {
      const f = q.fp; if (!f) continue;
      const p = W$.player();
      let vis = q !== p && q.c.visible && q.active !== false;
      let pl = vis ? place(q) : null;
      if (pl && (pl.z < 0.9 || pl.z > 60)) vis = false;
      f.vis = vis; f.c.setVisible(vis);
      if (!vis) { if (pl) { f.x = pl.L < cam.L ? -40 : M.W + 40; f.top = HY(); } continue; }
      const pr = project(pl.L, pl.z); const k = (q.guide ? 1.06 : (q.scaleK || 1)) * 1.75 * pr.f / 205;
      const front = cam.kind === 'camp' ? true : (q.dir || 1) * cam.facing < 0;
      const prop = poseFigure(q, f, front, ts);
      f.c.setPosition(pr.x, pr.y).setScale(k);
      const near = I.clamp((pl.z - 0.9) / 0.6, 0, 1);
      f.c.setAlpha(q.c.alpha * near);
      f.x = pr.x; f.top = pr.y - (q.pose === 'sit' ? 135 : 212) * k; f.z = pl.z; f.c.zz = pl.z; f.k = k;
      // light: ambient, the lamp, and a dimmer world when someone else speaks
      let tint = I.lerpC(0x000000, P.amb, (q.dark || 1) * (W$.speaker && W$.speaker !== q && !q.guide ? 0.8 : 1) * (1 - Math.min(0.35, pl.z * 0.012)));
      if (lampP) { const d = Math.hypot(pl.L - lampP.L, (pl.z - lampP.z) * 0.6) / 4; tint = I.lerpC(tint, 0xffc890, I.clamp(1 - d, 0, 1) * O.lampGlow.alpha * 0.8); }
      if (f.tint !== tint) { f.parts.forEach(o => o.setTint(tint)); f.tint = tint; }
      const sp = W$.speaker === q; f.halo.setAlpha(f.halo.alpha + ((sp ? 0.5 + Math.sin(ts * 3) * 0.08 : 0) - f.halo.alpha) * Math.min(1, dt * 5));
      f.sh.setAlpha(0.15 + (W$.daylight || 0) * 0.55);
      if (prop === 'cig' && !W$.calm) { f.puffT -= dt; if (f.puffT <= 0) { f.puffT = 0.3; F.smoke.emitParticleAt(pr.x + 18 * k * (front ? -1 : 1), pr.y - 190 * k, 1); } }
    }
    // vehicles and landmarks
    const v = O.vanState;
    if (O.van.visible) {
      const vq = { x: v.x, y: v.y, mode: 'free', guide: false, row: 0, jit: 3.5 };
      const pl = cam.kind === 'camp' ? place(vq) : { L: -0.4, z: squash((v.x - cam.x) * mpp() * 1.3 * cam.facing) };
      if (pl.z > 0.9 && pl.z < 70) {
        const pr = project(pl.L, pl.z); const sc = 2.4 * pr.f / 170 * (O.van.scaleX / (M.vanW / 320) || 1);
        const ahead = cam.kind === 'camp' || cam.facing > 0;
        F.van.setTexture(ahead ? 'fpVanB' : 'fpVanF').setVisible(true).setPosition(pr.x, pr.y).setScale(sc).setAlpha(O.van.alpha).setTint(I.lerpC(0, P.amb, 0.96)); F.van.zz = pl.z;
        F.vanLights.setVisible(ahead && (v.lightsOn || W$.nightness > 0.5)).setPosition(pr.x, pr.y - 60 * sc).setScale(sc * 2.2, sc * 0.9).setAlpha(O.van.alpha * (v.lightsOn ? 0.9 : 0.4)); F.vanLights.zz = pl.z - 0.01;
      } else { F.van.setVisible(false); F.vanLights.setVisible(false); }
    } else { F.van.setVisible(false); F.vanLights.setVisible(false); }
    if (O.rock.visible && cam.kind === 'march') {
      const z = squash((O.rock.x - cam.x) * mpp() * 1.3);
      if (z > 1) { const pr = project(3.4, z); F.rock.setVisible(true).setPosition(pr.x, pr.y).setScale(6.5 * pr.f / 400).setTint(I.lerpC(P.mid, 0, 0.12)); F.rock.zz = z; } else F.rock.setVisible(false);
    } else F.rock.setVisible(false);
    if (lampOn) {
      const pr = project(lampP.L, lampP.z); const fl = W$.calm ? 1 : 0.92 + Math.sin(ts * 13) * 0.04;
      F.lamp.setVisible(true).setPosition(pr.x, pr.y).setScale(2.2 * pr.f / 220).setTint(I.lerpC(0, P.amb, 0.9)); F.lamp.zz = lampP.z + 0.05;
      F.lampGlow.setVisible(true).setPosition(pr.x, pr.y - 1.9 * pr.f).setScale(9 * pr.f / 128).setAlpha((O.lamp.lit || 0) * fl * 0.5);
    } else { F.lamp.setVisible(false); F.lampGlow.setVisible(false); }
    F.hill.setVisible(O.hill.visible);
    if (O.hill.visible) F.hill.setPosition(M.W * 0.74 - cam.wx * 0.04 + cam.yaw * 0.2, HY() + 2).setScale(M.charH * 2.2 / 260).setTint(I.lerpC(P.far, 0, 0.3));
    // camp group lights (schools of thought)
    const groups = W$.campGroups || [];
    while (F.glows.length < groups.length) { const gl = S.add.image(0, 0, 'glow').setBlendMode(Phaser.BlendModes.ADD); F.actors.add(gl); F.glows.push(gl); }
    F.glows.forEach((gl, i) => {
      const g = groups[i]; if (!g || !g.glow || !g.glow.active) { gl.setVisible(false); return; }
      const pr = project((g.wx - cam.wx) * mpp() * 0.9, campZ(M.groundY + M.charH * 0.05)); gl.setVisible(true).setTint(g.col).setPosition(pr.x, pr.y - 0.6 * pr.f).setScale(3 * pr.f / 128, 1.8 * pr.f / 128).setAlpha(g.glow.alpha * 0.8); gl.zz = campZ(M.groundY + M.charH * 0.05) + 0.4;
    });
    // far things first
    F.actors.list.sort((a, b) => (b.zz || 0) - (a.zz || 0));
    // the guide's whistle
    F.fx.clear(); const r = W$._ring, gf = O.guide.fp;
    if (r && gf && gf.vis) { F.fx.lineStyle(3, 0xffffff, r.a); F.fx.strokeCircle(gf.x, gf.top + 30 * gf.k, r.r * gf.k * 205 / M.charH); }
  }

  // ---------- your own arms ----------
  function updateHands(ts) {
    const p = W$.player(); const show = p.active !== false && p.c.visible && p.mode !== 'gone';
    const W = M.W, H = M.H; const sz = Math.min(H * 0.5, W * 0.42) / 300;
    [F.handL, F.handR].forEach(h => h.setVisible(show).setScale(sz));
    F.handProp.setVisible(false); if (!show) return;
    const s = Math.sin(p.phase || 0); const A = W$.calm ? 0 : Math.min(1, p.walk || 0); const sit = p.pose === 'sit';
    const Lh = 300 * sz; const hy = H - Lh * (sit ? 0.3 : 0.36); const dx = Math.min(W * 0.4, H * 0.62);
    F.handL.setPosition(W * 0.5 - dx + s * 14 * A, hy - Math.max(0, s) * H * 0.05 * A).setRotation(0.45 - s * 0.08 * A);
    F.handR.setPosition(W * 0.5 + dx + s * 14 * A, hy - Math.max(0, -s) * H * 0.05 * A).setRotation(-0.45 - s * 0.08 * A);
    const a = p.act; const prop = a === 'eat' ? 'bread' : a === 'drink' ? 'flask' : a === 'smoke' ? 'cig' : null;
    if (prop) {
      const lift = 0.5 + 0.5 * Math.sin(ts * 1.6);
      F.handR.setPosition(W * 0.5 + W * 0.12, H - H * (0.18 + 0.12 * lift)).setRotation(-0.25);
      F.handProp.setTexture(prop).setVisible(true).setScale(sz * 6).setPosition(F.handR.x - 8 * sz, F.handR.y - 30 * sz);
    }
    const tint = I.lerpC(0x000000, I.pal().amb, 1); F.handL.setTint(tint); F.handR.setTint(tint); F.handProp.setTint(tint);
  }

  // ---------- frame ----------
  const sideObjs = () => [O.far, O.mid, O.ground, O.near, O.tracks, O.shimmer, O.rock, O.hill, O.lamp, O.lampGlow, O.lampHalo, O.van, O.dust, O.smoke, O.ring,
    ...O.people.map(q => q.c), O.guide.c, ...(W$.campGroups || []).map(g => g.glow).filter(Boolean)];
  function applyMode() {
    const id = S.cameras.main.id; const on = W$.fp;
    sideObjs().forEach(o => { if (o) o.cameraFilter = on ? id : 0; });
    F.extra.forEach(o => { o.cameraFilter = on ? 0 : id; });
    document.body.classList.toggle('fp', on);
    if (on) cam.init = false;
  }
  W$.fpUpdate = (dt, ts) => {
    if (!F.root) return;
    if (!W$.fp) return;
    sideObjs().forEach(o => { if (o) o.cameraFilter = S.cameras.main.id; });
    const P = I.pal(); updateCamera(dt);
    const hy = HY(); const W = M.W;
    const fh = M.charH * 1.1, mh = M.charH * 0.9;
    F.far.setSize(W, fh); F.far.tileScaleX = F.far.tileScaleY = fh / 200; F.far.setPosition(0, hy + 2).setTint(P.far);
    F.mid.setSize(W, mh); F.mid.tileScaleX = F.mid.tileScaleY = mh / 220; F.mid.setPosition(0, hy + 4).setTint(P.mid);
    const lat = (cam.kind === 'camp' ? cam.wx * 0.08 : cam.L * 30) - cam.yaw;
    F.far.tilePositionX = lat * 0.3 / F.far.tileScaleX + (cam.facing < 0 ? 400 : 0); F.mid.tilePositionX = lat * 0.6 / F.mid.tileScaleX + (cam.facing < 0 ? 300 : 0);
    drawGround(P, ts); updateFigures(dt, ts, P); updateHands(ts);
    F.root.y = 0;
    F.blink.setAlpha(blink * blink * 0.9);
  };

  // positions for speech bubbles, bursts and the camp tags
  W$.fpScreenPos = q => {
    if (!M || !F.root) return { x: 0, y: 0 };
    if (q === W$.player()) return { x: M.W / 2, y: M.H * (M.portrait ? 0.5 : 0.56) };
    const f = q.fp; if (!f) return { x: M.W / 2, y: HY() };
    return { x: I.clamp(f.x, 30, M.W - 30), y: Math.max(70, f.top) };
  };
  W$.fpGround = (wx) => {
    const z = campZ(M.groundY + M.charH * 0.05); const pr = project((wx - cam.wx) * mpp() * 0.9, z);
    return { x: pr.x, y: pr.y + 12, off: pr.x < -60 || pr.x > M.W + 60 };
  };
  W$.setView = on => {
    W$.fp = !!on; try { localStorage.setItem(KEY, on ? 'fp' : 'side'); } catch (e) {}
    if (F.root) applyMode();
  };
})();
