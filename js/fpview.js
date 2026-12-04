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
    F.haze = S.add.graphics();
    F.rock = S.add.image(0, 0, 'rock').setOrigin(0.5, 1).setVisible(false);
    F.lampGlow = S.add.image(0, 0, 'glow').setBlendMode(Phaser.BlendModes.ADD).setTint(0xffb860).setVisible(false);
    F.lamp = S.add.image(0, 0, 'lamp').setOrigin(0.5, 1).setVisible(false);
    // the van: seen from behind, from the front, or from the side, depending on where you stand
    F.van = S.add.container(0, 0).setVisible(false);
    F.vanEnd = S.add.image(0, 0, 'fpVanB').setOrigin(0.5, 1);
    F.vanSide = S.add.container(0, 0);
    F.vanBody = S.add.image(0, -18, 'van').setOrigin(0.5, 1);
    F.vanW1 = S.add.image(-95, -22, 'wheel'); F.vanW2 = S.add.image(100, -22, 'wheel');
    F.vanSide.add([S.add.image(0, -4, 'shadow').setScale(5.4, 0.5), F.vanBody, F.vanW1, F.vanW2]);
    F.vanSh = S.add.image(0, -2, 'shadow').setScale(3.8, 0.5);
    F.van.add([F.vanSh, F.vanEnd, F.vanSide]);
    F.vanLights = S.add.image(0, 0, 'glow').setBlendMode(Phaser.BlendModes.ADD).setTint(0xff3030).setVisible(false);
    F.actors = S.add.container(0, 0);
    F.fx = S.add.graphics();
    F.glows = [];
    F.root.add([F.far, F.mid, F.hill, F.ground, F.haze, F.lampGlow, F.actors, F.fx]);
    people().forEach(figure);
    F.actors.add([F.rock, F.lamp, F.van, F.vanLights]);
    F.handL = S.add.image(0, 0, 'pArm').setOrigin(0.5, 0.12).setDepth(30);
    F.handR = S.add.image(0, 0, 'pArm').setOrigin(0.5, 0.12).setDepth(30).setFlipX(true);
    F.handProp = S.add.image(0, 0, 'cig').setDepth(30.5).setVisible(false);
    F.smoke = S.add.particles(0, 0, 'soft', { lifespan: 2200, speedX: { min: -12, max: 10 }, speedY: { min: -34, max: -16 }, scale: { start: 0.1, end: 0.6 }, alpha: { start: 0.4, end: 0 }, tint: 0xd8d8de, emitting: false }).setDepth(30.6);
    F.dust = S.add.particles(0, 0, 'soft', { lifespan: 900, speedX: { min: -40, max: 40 }, speedY: { min: -30, max: -8 }, scale: { start: 0.15, end: 0.7 }, alpha: { start: 0.3, end: 0 }, tint: 0xe8d6b0, emitting: false }).setDepth(30.4);
    F.blink = S.add.rectangle(0, 0, 10, 10, 0x05060f).setOrigin(0, 0).setDepth(39).setAlpha(0);
    F.extra = [F.root, F.handL, F.handR, F.handProp, F.smoke, F.dust, F.blink];
    applyMode();
  };
  W$.fpLayout = () => { if (F.root) F.blink.setSize(M.W, M.H); };

  // ---------- geometry ----------
  // The view works in metres. In the march, Z runs forward along the race and L runs sideways; both live in the
  // group's own frame (the line stays put while the desert flows past). In the camp, L comes from the camp's
  // x position and Z from how far back someone stands.
  const HY = () => Math.round(M.horizonY + M.charH * 0.4);
  const FOC = () => Math.min(M.H * 0.42, M.W * 0.6);
  const mpp = () => 1.75 / M.charH;               // metres per side-view pixel (a person is 1.75 m)
  const KZ = 1.3;                                 // stretch along the race
  const squash = z => (z < 4 ? z : 4 + (z - 4) * 0.55); // keep far runners (and the guide) readable
  const LANE = 1.35, CAM_L = 0.68;                // the guide leads in the gap you look down
  const VAN_L = -5.6, VAN_AHEAD = 3.2;            // the van rolls along beside the line, on your left
  const lane = q => q.guide ? CAM_L : (q.row - 1) * LANE + ((q.jit || 0) / 7 - 0.5) * 0.3;
  const campZ = wy => 2.4 + (M.groundY + M.charH * 0.3 - wy) / M.charH * 10;
  const wrapA = a => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };

  // ---------- you: position, look, stamina ----------
  const C = W$.ctl = {
    rules: false,          // set by the story while the guide's rules apply
    rel: { L: 0, z: 0 },   // your offset from your place at the back of the line (metres)
    yaw: 0, stamina: 1, input: { f: 0, s: 0, turn: 0, run: false, look: 0 },
    free: false, pace: false, moving: 0, running: false, danger: 0, groupMS: 0, phase: 0
  };
  const cam = { L: CAM_L, Z: 0, wx: 0, eye: 1.6, kind: 'march', init: false, bob: 0, anchor: 0 };
  const van = { L: VAN_L, Z: 0, lastX: null, init: false };
  let blink = 0, fwdGround = 0;

  // absolute (L, Z) of a runner, the guide or anything else on the sand
  function where(q) {
    if (cam.kind === 'camp') {
      const wx = q.mode === 'world' ? q.wx : q.x - M.W / 2 + W$.camX; const wy = q.mode === 'world' ? q.wy : q.y;
      return { L: wx * mpp() * 0.9, Z: campZ(wy) };
    }
    if (q.vb) { // walking to the van: from where they were to the van door
      const v = q.vb; const t = I.clamp((v.x0 - q.x) / Math.max(1, v.x0 - v.door), 0, 1); const e = t * t * (3 - 2 * t);
      return { L: v.L0 + (van.L + 1.7 + v.k * 0.55 - v.L0) * e, Z: v.Z0 + (van.Z - 0.6 - v.Z0) * e, t };
    }
    return { L: lane(q), Z: q.x * mpp() * KZ };
  }
  // project a point on the sand (h metres above it) into the screen, from your eyes
  function project(L, Z, h) {
    const dx = L - cam.L, dzr = Z - cam.Z;
    const dz = cam.kind === 'camp' ? dzr : (dzr > 0 ? squash(dzr) : dzr);
    const cs = Math.cos(C.yaw), sn = Math.sin(C.yaw);
    const cx = dx * cs - dz * sn, cz = dx * sn + dz * cs;
    if (cz < 0.25) return { x: 0, y: 0, f: 0, cz, dx, dz, off: true };
    const f = FOC() / cz;
    return { x: M.W / 2 + cx * f, y: HY() + (cam.eye - (h || 0)) * f + cam.bob, f, cz, dx, dz, off: false };
  }

  // keyboard, mouse / touch look, joystick (wired from ui.js through W$.ctl.input)
  const keys = new Set();
  const typing = e => e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA');
  document.addEventListener('keydown', e => { if (typing(e)) return; keys.add(e.key.length === 1 ? e.key.toLowerCase() : e.key); if (C.free && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) e.preventDefault(); });
  document.addEventListener('keyup', e => keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key));
  window.addEventListener('blur', () => keys.clear());
  function readInput() {
    const k = n => keys.has(n); const j = C.input;
    let f = (k('w') || k('ArrowUp') ? 1 : 0) - (k('s') || k('ArrowDown') ? 1 : 0) + (j.jy || 0);
    let s = (k('d') ? 1 : 0) - (k('a') ? 1 : 0) + (j.jx || 0);
    const turn = (k('ArrowRight') || k('e') ? 1 : 0) - (k('ArrowLeft') || k('q') ? 1 : 0);
    const run = k('Shift') || !!j.run || (j.jy || 0) > 0.92;
    return { f: I.clamp(f, -1, 1), s: I.clamp(s, -1, 1), turn, run };
  }
  W$.look = dx => { C.yaw = wrapA(C.yaw + dx); C.lookT = 2.5; };

  // are you the one moving right now?
  function canMove() {
    const p = W$.player(); const mg = document.getElementById('mg');
    const choosing = document.getElementById('narr').classList.contains('choosing');
    return (W$.fp || C.pace) && !(window.UI && UI.auto) && document.body.classList.contains('playing') && W$.mode === 'march' &&
      p.mode === 'slot' && !p.vb && p.active !== false && (mg.classList.contains('hidden') || C.pace) && !choosing && !C.caught && !W$.frozen && !document.querySelector('.screen:not(.hidden)');
  }

  const warnT = { behind: 0, ahead: 0, away: 0 }, warned = { behind: -99, ahead: -99, away: -99 };
  function physics(dt, ts) {
    const p = W$.player();
    const marching = W$.mode === 'march';
    C.groupMS = marching ? W$.speed * M.charH * 1.1 * mpp() * KZ : 0;  // how fast the line moves through the desert
    C.free = canMove();
    const inp = readInput(); C.input.f = inp.f;
    const maxSt = 0.45 + (window.GAME && GAME.state ? GAME.state.will / 10 * 0.55 : 0.55);
    let v = 0, s = 0, runNow = false;
    if (C.free) {
      if (inp.turn) C.yaw = wrapA(C.yaw + inp.turn * 2.1 * dt);
      const walkMS = Math.max(2.7, C.groupMS * 0.93), runMS = Math.max(5.6, C.groupMS + 2.4);
      runNow = inp.run && C.stamina > 0.04 && inp.f >= 0;
      let cruise = 0;
      if (C.pace) { v = runNow ? runMS : 2.6; s = 0; }
      else {
        // you walk with the line by default; W walks faster, Shift runs, S holds you back
        const moving = C.groupMS > 0.5;
        cruise = inp.f < 0 ? 0 : C.groupMS;
        const fwd = moving ? (runNow ? 3.4 : 1.2) : (runNow ? runMS : walkMS);
        v = inp.f > 0 ? fwd * inp.f : (runNow ? fwd : inp.f * 1.8); s = inp.s * 2.3;
      }
      const cs = Math.cos(C.yaw), sn = Math.sin(C.yaw);
      C.rel.L += (s * cs + v * sn) * dt;
      C.rel.z += (v * cs - s * sn) * dt + (cruise - C.groupMS) * dt;
      C.cruise = cruise;
      // do not walk through people
      for (const q of O.people.concat([O.guide])) {
        if (q === p || !q.c.visible || q.active === false || q.vb) continue;
        const w = where(q); const dx = cam.L - w.L, dz = cam.Z - w.Z; const d = Math.hypot(dx, dz);
        if (d < 0.6 && d > 0.001) { const push = (0.6 - d); C.rel.L += dx / d * push; C.rel.z += dz / d * push; }
      }
    } else {
      // the story is steering: drift back to your place and face forward when a game needs you to
      const k = Math.min(1, dt * 1.6); C.rel.L -= C.rel.L * k; C.rel.z -= C.rel.z * k;
      const mgOpen = !document.getElementById('mg').classList.contains('hidden');
      let aim = null;
      if (p.vb) { const w = where(p); aim = w.t < 0.98 ? Math.atan2(van.L + 1.7 - cam.L, van.Z - 0.6 - cam.Z) : 0; }
      else if (p.dir < 0 && W$.mode === 'march') aim = Math.PI;
      else if (mgOpen || (window.UI && UI.auto) || W$.mode !== 'march') aim = 0;
      if (aim !== null && !(C.lookT > 0 && !p.vb && !mgOpen)) C.yaw = wrapA(C.yaw + wrapA(aim - C.yaw) * Math.min(1, dt * 3));
    }
    C.lookT = Math.max(0, (C.lookT || 0) - dt);
    C.running = runNow && (v > 0.1);
    C.stamina = I.clamp(C.stamina + (C.running ? -0.2 : 0.12) * dt, 0, maxSt);
    // how much you move over the sand (for your bob, footsteps and dust)
    const ground = C.free ? Math.hypot(v + (C.cruise || 0), s) : (marching ? C.groupMS : 0) + (p.vb && p.forceWalk ? 2.5 : 0);
    C.moving += (Math.min(1.6, ground / 2.7) - C.moving) * Math.min(1, dt * 6);
    const prev = Math.sin(C.phase); C.phase += dt * (5 + C.moving * 3.4) * (C.moving > 0.05 ? 1 : 0);
    if (C.moving > 0.2 && Math.sign(prev) !== Math.sign(Math.sin(C.phase)) && window.SFX) SFX.step(0.6 + C.moving * 0.25);
    if (C.running && !W$.calm && Math.random() < dt * 14) F.dust.emitParticleAt(M.W / 2 + (Math.random() - 0.5) * M.W * 0.5, M.H - 10, 1);
    rules(dt, ts);
  }

  // the guide's rules, as you move: fall behind, overtake him, or leave the line
  function rules(dt, ts) {
    C.danger = 0;
    const g = O.guide;
    if (!C.free || C.pace || !C.rules || !g.c.visible || g.active === false) { for (const k in warnT) warnT[k] = Math.max(0, warnT[k] - dt); return; }
    const marching = C.groupMS > 0.6;
    const gZ = where(g).Z; const myZ = cam.Z;
    const lim = {
      behind: marching ? I.clamp((-C.rel.z - 8) / 10, 0, 2) : 0,                     // 8 m behind: warning, 18 m: van
      ahead: I.clamp((myZ - (gZ - 1.2)) / 3, 0, 2),                                 // past the guide
      away: I.clamp((Math.hypot(C.rel.L, marching ? 0 : C.rel.z) - 5) / 4.5, 0, 2)  // out of the line
    };
    for (const k in lim) {
      const v = lim[k]; C.danger = Math.max(C.danger, Math.min(1, v + (v > 0 ? 0.25 : 0)));
      if (v > 0) {
        warnT[k] += dt;
        if (ts - warned[k] > 9) { warned[k] = ts; W$.onRule && W$.onRule(k, 'warn'); }
        if (v >= 1 || warnT[k] > 10) { warnT[k] = 0; W$.onRule && W$.onRule(k, 'van'); }
      } else warnT[k] = Math.max(0, warnT[k] - dt * 0.5);
    }
  }

  function updateCamera(dt) {
    const p = W$.player();
    const kind = W$.mode === 'camp' ? 'camp' : 'march';
    if (kind === 'march') {
      const slots = O.people.filter(q => q.active && q.mode === 'slot' && q.c.visible && !q.vb);
      const minX = slots.length ? Math.min(...slots.map(q => q.x)) : p.x;
      const anchor = (minX - M.spacing * 1.9) * mpp() * KZ;
      cam.anchor = cam.init && cam.kind === 'march' ? cam.anchor + (anchor - cam.anchor) * Math.min(1, dt * 4) : anchor;
      let tL, tZ;
      if (p.vb) { const w = where(p); tL = w.L; tZ = w.Z - 0.4; }
      else { tL = CAM_L + C.rel.L; tZ = cam.anchor + C.rel.z; }
      if (!cam.init || cam.kind !== kind || p.vb) { cam.L = tL; cam.Z = tZ; } else { cam.L += (tL - cam.L) * Math.min(1, dt * 12); cam.Z += (tZ - cam.Z) * Math.min(1, dt * 12); }
    } else {
      const target = (p.mode === 'world' ? p.wx : W$.camX);
      cam.wx = cam.kind === 'camp' && cam.init ? cam.wx + (target - cam.wx) * Math.min(1, dt * 6) : target;
      cam.L = cam.wx * mpp() * 0.9 + C.rel.L; cam.Z = C.rel.z;
    }
    if (!cam.init || kind !== cam.kind) { if (cam.init) blink = 1; cam.kind = kind; cam.init = true; }
    const eye = p.pose === 'sit' ? 0.95 : 1.6; cam.eye += (eye - cam.eye) * Math.min(1, dt * 3);
    const w = W$.calm ? 0 : Math.min(1.2, C.moving);
    cam.bob = -Math.abs(Math.sin(C.phase)) * M.H * 0.012 * w;
    blink = Math.max(0, blink - dt * 2.6);
    // the van keeps pace beside the line; when held or driving it moves on its own
    const v = O.vanState; const h = W$.vanHome();
    van.Z = cam.anchor + VAN_AHEAD + (v.x - h.x) * mpp() * KZ; van.L = VAN_L;
  }

  // ---------- ground ----------
  const pebbles = [...Array(70)].map(() => ({ L: (Math.random() - 0.5) * 40, z: Math.random() * 40, s: 0.5 + Math.random(), t: Math.random() < 0.22 }));
  function drawGround(P, ts, dt) {
    const g = F.ground; g.clear(); const hy = HY(); const W = M.W, H = M.H;
    const near = I.lerpC(P.ground, 0x000000, 0.08), far = I.lerpC(P.mid, P.ground, 0.4);
    g.fillGradientStyle(far, far, near, near, 1); g.fillRect(0, hy - 2, W, H - hy + 4);
    // the desert flows past at the line's speed; your own steps move you within the line
    if (cam.kind === 'march' && W$.mode !== 'still') fwdGround += C.groupMS * dt;
    const fwd = fwdGround + (cam.kind === 'march' ? cam.Z : cam.Z), lat = cam.L;
    // soft dune swells and ripples, sliding toward you as you move
    const cs = Math.cos(C.yaw);
    const line = I.lerpC(P.ground, 0x2a1a20, 0.2), swell = I.lerpC(P.ground, 0x3a2430, 0.12);
    const gap = 1.1; const off = ((fwd * cs) % gap + gap) % gap;
    for (let j = 0; j < 28; j++) {
      const z = 0.6 + j * gap - off; if (z <= 0.3) continue; const f = FOC() / z; const y = hy + cam.eye * f + cam.bob; if (y > H + 4) continue;
      if (j % 5 === 0) { g.fillStyle(swell, Math.max(0, 0.16 - z * 0.004)); g.fillRect(0, y - f * 0.06, W, f * 0.12); }
      g.lineStyle(Math.max(1, 2.4 - z * 0.08), line, Math.max(0, 0.2 - z * 0.007));
      g.beginPath(); for (let x = 0; x <= W; x += 32) { const yy = y + Math.sin(x * 0.012 + z * 1.7 + C.yaw * 4) * f * 0.025; if (x === 0) g.moveTo(x, yy); else g.lineTo(x, yy); } g.strokePath();
    }
    // pebbles and dry tufts, fixed in the desert, so they slide past when you walk or turn
    const peb = I.lerpC(P.ground, 0x2a1a20, 0.35), tuft = I.lerpC(P.ground, 0x5a5030, 0.45);
    for (const b of pebbles) {
      const Z = cam.Z + (((b.z - fwd) % 40 + 40) % 40) - 20; const L = cam.L + ((((b.L - lat) % 40) + 60) % 40) - 20;
      const pr = project(L, Z); if (pr.off || pr.y > H + 10 || pr.x < -40 || pr.x > W + 40 || pr.cz > 30) continue;
      const a = Math.min(0.55, 0.75 - pr.cz * 0.025);
      if (b.t) { g.lineStyle(Math.max(1, pr.f * 0.012), tuft, a); for (let k = -2; k <= 2; k++) g.lineBetween(pr.x, pr.y, pr.x + k * pr.f * 0.025, pr.y - pr.f * (0.07 + Math.abs(k) * -0.01)); }
      else { g.fillStyle(peb, a); g.fillEllipse(pr.x, pr.y, 0.12 * b.s * pr.f, 0.04 * b.s * pr.f); }
    }
    // the van's tracks, running toward the horizon
    if (O.tracks.visible && O.tracks.alpha > 0.01) {
      g.fillStyle(I.lerpC(P.ground, 0x1a1020, 0.45), 0.55 * O.tracks.alpha);
      for (let k = 0; k < 40; k++) { const z = 1 + k * 0.7 - (fwd % 0.7); for (const L of [-0.9, 0.9]) { const pr = project(cam.L + L, cam.Z + z); if (!pr.off) g.fillEllipse(pr.x, pr.y, 0.18 * pr.f, 0.06 * pr.f); } }
    }
    // haze on the horizon
    const hz = F.haze; hz.clear(); const hc = P.skyHor;
    hz.fillGradientStyle(hc, hc, hc, hc, 0, 0, 0.55, 0.55); hz.fillRect(0, hy - M.charH * 0.9, W, M.charH * 0.9);
    hz.fillGradientStyle(hc, hc, hc, hc, 0.55, 0.55, 0, 0); hz.fillRect(0, hy, W, M.charH * 0.7);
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
    if (a === 'smoke' || a === 'drink') { aR = -2.75 + Math.sin(ts * 2 + jit) * 0.06; prop = a === 'smoke' ? 'cig' : 'flask'; }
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
      f.up.bringToTop(f.armL); f.up.bringToTop(f.armR); f.up.bringToTop(f.head); f.up.bringToTop(f.beard); f.up.bringToTop(f.must); f.up.bringToTop(f.cap); f.up.bringToTop(f.prop);
    }
    return prop;
  }

  function updateFigures(dt, ts, P) {
    const lampOn = O.lamp.visible && O.lampGlow.visible;
    const lampW = lampOn ? (cam.kind === 'camp' ? { L: O.lamp.wx * mpp() * 0.9, Z: campZ(M.groundY - M.charH * 0.05) } : { L: CAM_L - 2.2, Z: (O.lamp.x) * mpp() * KZ }) : null;
    const p = W$.player();
    for (const q of people()) {
      const f = q.fp; if (!f) continue;
      let vis = q !== p && q.c.visible && q.active !== false;
      const w = vis ? where(q) : null; const pr = w ? project(w.L, w.Z) : null;
      if (pr && (pr.off || pr.cz < 0.9 || pr.cz > 60)) vis = false;
      f.vis = vis; f.c.setVisible(vis);
      if (!vis) { if (pr) { f.x = pr.cx < 0 ? -40 : M.W + 40; f.top = HY(); } continue; }
      const k = (q.guide ? 1.06 : (q.scaleK || 1)) * 1.75 * pr.f / 205;
      const front = cam.kind === 'camp' ? true : (q.dir || 1) * pr.dz < 0;
      const prop = poseFigure(q, f, front, ts);
      f.c.setPosition(pr.x, pr.y).setScale(k);
      f.c.setAlpha(q.c.alpha * I.clamp((pr.cz - 0.9) / 0.6, 0, 1));
      f.x = pr.x; f.top = pr.y - (q.pose === 'sit' ? 135 : 212) * k; f.z = pr.cz; f.c.zz = pr.cz; f.k = k;
      let tint = I.lerpC(0x000000, P.amb, (q.dark || 1) * (W$.speaker && W$.speaker !== q && !q.guide ? 0.8 : 1) * (1 - Math.min(0.35, pr.cz * 0.012)));
      if (lampW) { const d = Math.hypot(w.L - lampW.L, (w.Z - lampW.Z) * 0.6) / 4; tint = I.lerpC(tint, 0xffc890, I.clamp(1 - d, 0, 1) * O.lampGlow.alpha * 0.8); }
      if (f.tint !== tint) { f.parts.forEach(o => o.setTint(tint)); f.tint = tint; }
      const sp = W$.speaker === q; f.halo.setAlpha(f.halo.alpha + ((sp ? 0.5 + Math.sin(ts * 3) * 0.08 : 0) - f.halo.alpha) * Math.min(1, dt * 5));
      f.sh.setAlpha(0.15 + (W$.daylight || 0) * 0.55);
      if (prop === 'cig' && !W$.calm) { f.puffT -= dt; if (f.puffT <= 0) { f.puffT = 0.3; F.smoke.emitParticleAt(pr.x + 18 * k, pr.y - 190 * k, 1); } }
    }
    // the van
    const v = O.vanState;
    if (O.van.visible) {
      const vw = cam.kind === 'camp' ? where({ x: v.x, y: v.y, mode: 'free' }) : { L: van.L, Z: van.Z };
      const pr = project(vw.L, vw.Z);
      if (!pr.off && pr.cz > 1 && pr.cz < 80) {
        // which face of the van do you see?
        const ang = Math.atan2(pr.dx, pr.dz);          // where the van is, seen from you (0 = straight ahead of the race)
        const side = Math.abs(Math.sin(ang)) > 0.62;
        const m = pr.f; F.van.setVisible(true).setPosition(pr.x, pr.y).setAlpha(O.van.alpha); F.van.zz = pr.cz;
        F.vanEnd.setVisible(!side); F.vanSide.setVisible(side);
        if (side) { const sc = 5.4 * m / 320; const ah = project(vw.L, vw.Z + 1); F.vanSide.setScale(!ah.off && ah.x < pr.x ? -sc : sc, sc); }
        else { F.vanEnd.setTexture(pr.dz > 0 ? 'fpVanB' : 'fpVanF').setScale(2.3 * m / 170); }
        F.vanSh.setScale(3.8 * m / 64 * 0.9, 0.5 * m / 64 * 0.9).setAlpha(0.35);
        const roll = (v.mode === 'home' ? W$.speed : 0) + v.speed; F.vanW1.rotation += roll * dt * 6; F.vanW2.rotation = F.vanW1.rotation;
        const tint = I.lerpC(0, P.amb, 0.96); F.vanEnd.setTint(tint); F.vanBody.setTint(tint);
        const tail = pr.dz > 0 && !side;
        F.vanLights.setVisible(tail && (v.lightsOn || W$.nightness > 0.5)).setPosition(pr.x, pr.y - 1.0 * m).setScale(2.6 * m / 128, 0.9 * m / 128).setAlpha(O.van.alpha * (v.lightsOn ? 0.9 : 0.4)); F.vanLights.zz = pr.cz - 0.01;
      } else { F.van.setVisible(false); F.vanLights.setVisible(false); }
    } else { F.van.setVisible(false); F.vanLights.setVisible(false); }
    // the rock, the lamp, the hill
    if (O.rock.visible && cam.kind === 'march') {
      const pr = project(CAM_L + 9, O.rock.x * mpp() * KZ);
      if (!pr.off && pr.cz > 1) { F.rock.setVisible(true).setPosition(pr.x, pr.y).setScale(6.5 * pr.f / 400).setTint(I.lerpC(P.mid, 0, 0.12)); F.rock.zz = pr.cz; } else F.rock.setVisible(false);
    } else F.rock.setVisible(false);
    if (lampW) {
      const pr = project(lampW.L, lampW.Z); const fl = W$.calm ? 1 : 0.92 + Math.sin(ts * 13) * 0.04;
      if (!pr.off) {
        F.lamp.setVisible(true).setPosition(pr.x, pr.y).setScale(2.2 * pr.f / 220).setTint(I.lerpC(0, P.amb, 0.9)); F.lamp.zz = pr.cz + 0.05;
        F.lampGlow.setVisible(true).setPosition(pr.x, pr.y - 1.9 * pr.f).setScale(9 * pr.f / 128).setAlpha((O.lamp.lit || 0) * fl * 0.5);
      } else { F.lamp.setVisible(false); F.lampGlow.setVisible(false); }
    } else { F.lamp.setVisible(false); F.lampGlow.setVisible(false); }
    const hillA = wrapA(0.55 - C.yaw); F.hill.setVisible(O.hill.visible && Math.abs(hillA) < 1.4);
    if (F.hill.visible) F.hill.setPosition(M.W / 2 + hillA * FOC() * 0.95, HY() + 2).setScale(M.charH * 2.2 / 260).setTint(I.lerpC(P.far, 0, 0.3));
    // camp group lights (schools of thought)
    const groups = W$.campGroups || [];
    while (F.glows.length < groups.length) { const gl = S.add.image(0, 0, 'glow').setBlendMode(Phaser.BlendModes.ADD); F.actors.add(gl); F.glows.push(gl); }
    F.glows.forEach((gl, i) => {
      const g = groups[i]; if (!g || !g.glow || !g.glow.active) { gl.setVisible(false); return; }
      const z = campZ(M.groundY + M.charH * 0.05); const pr = project(g.wx * mpp() * 0.9, z);
      if (pr.off) { gl.setVisible(false); return; }
      gl.setVisible(true).setTint(g.col).setPosition(pr.x, pr.y - 0.6 * pr.f).setScale(3 * pr.f / 128, 1.8 * pr.f / 128).setAlpha(g.glow.alpha * 0.8); gl.zz = pr.cz + 0.4;
    });
    F.actors.list.sort((a, b) => (b.zz || 0) - (a.zz || 0));
    F.fx.clear(); const r = W$._ring, gf = O.guide.fp;
    if (r && gf && gf.vis) { F.fx.lineStyle(3, 0xffffff, r.a); F.fx.strokeCircle(gf.x, gf.top + 30 * gf.k, r.r * gf.k * 205 / M.charH); }
  }

  // ---------- your own arms ----------
  function updateHands(ts) {
    const p = W$.player(); const show = p.active !== false && p.c.visible && p.mode !== 'gone';
    const W = M.W, H = M.H; const sz = Math.min(H * 0.5, W * 0.42) / 300;
    [F.handL, F.handR].forEach(h => h.setVisible(show).setScale(sz));
    F.handProp.setVisible(false); if (!show) return;
    const s = Math.sin(C.phase); const A = W$.calm ? 0 : Math.min(1.3, C.moving); const sit = p.pose === 'sit';
    const Lh = 300 * sz; const hy = H - Lh * (sit ? 0.3 : 0.36); const dx = Math.min(W * 0.4, H * 0.62);
    const pump = C.running ? 1.7 : 1;
    F.handL.setPosition(W * 0.5 - dx + s * 14 * A, hy - Math.max(0, s) * H * 0.05 * A * pump).setRotation(0.45 - s * 0.08 * A * pump);
    F.handR.setPosition(W * 0.5 + dx + s * 14 * A, hy - Math.max(0, -s) * H * 0.05 * A * pump).setRotation(-0.45 - s * 0.08 * A * pump);
    const prop = p.act === 'drink' ? 'flask' : p.act === 'smoke' ? 'cig' : null;
    if (prop) {
      const lift = 0.5 + 0.5 * Math.sin(ts * 1.6);
      F.handR.setPosition(W * 0.5 + W * 0.12, H - H * (0.18 + 0.12 * lift)).setRotation(-0.25);
      F.handProp.setTexture(prop).setVisible(true).setScale(sz * 6).setPosition(F.handR.x - 8 * sz, F.handR.y - 30 * sz);
    }
    const tint = I.lerpC(0x000000, I.pal().amb, 1); F.handL.setTint(tint); F.handR.setTint(tint); F.handProp.setTint(tint);
  }

  // ---------- the sky turns with you ----------
  function updateSky() {
    const pxR = FOC() * 0.95; const OFF = -99999;
    O.stars.forEach(s => { const a = wrapA(s.fx * Math.PI * 2 - Math.PI - C.yaw); s.x = Math.abs(a) < 1.6 ? M.W / 2 + a * pxR * 1.4 : OFF; });
    const si = W$.sunInfo; if (si) { const a = wrapA((si.x / M.W - 0.5) * 1.6 - C.yaw); O.sun.x = O.sunGlow.x = Math.abs(a) < 1.7 ? M.W / 2 + a * pxR : OFF; }
    const mp = I.clamp((W$.t - 0.8) / 0.25, 0, 1);
    const ma = wrapA((0.4 - mp * 0.08) * 1.6 - C.yaw); O.moon.x = O.moonGlow.x = Math.abs(ma) < 1.7 ? M.W / 2 + ma * pxR : OFF;
  }
  function restoreSky() {
    O.stars.forEach(s => { s.x = s.fx * M.W; });
    W$.setTime(W$.t);
  }

  // ---------- frame ----------
  const sideObjs = () => [O.far, O.mid, O.ground, O.near, O.tracks, O.shimmer, O.rock, O.hill, O.lamp, O.lampGlow, O.lampHalo, O.van, O.dust, O.smoke, O.ring,
    ...O.people.map(q => q.c), O.guide.c, ...(W$.campGroups || []).map(g => g.glow).filter(Boolean)];
  function applyMode() {
    const id = S.cameras.main.id; const on = W$.fp;
    sideObjs().forEach(o => { if (o) o.cameraFilter = on ? id : 0; });
    F.extra.forEach(o => { o.cameraFilter = on ? 0 : id; });
    document.body.classList.toggle('fp', on);
    if (on) cam.init = false; else restoreSky();
  }
  W$.fpUpdate = (dt, ts) => {
    if (!F.root) return;
    updateCamera(dt); physics(dt, ts);
    document.body.classList.toggle('can-move', C.free);
    document.body.classList.toggle('pace', C.pace);
    document.body.style.setProperty('--danger', (C.free ? C.danger : 0).toFixed(3));
    if (!W$.fp) return;
    sideObjs().forEach(o => { if (o) o.cameraFilter = S.cameras.main.id; });
    const P = I.pal();
    const hy = HY(); const W = M.W;
    const fh = M.charH * 1.1, mh = M.charH * 0.9; const pxR = FOC() * 0.95;
    F.far.setSize(W, fh); F.far.tileScaleX = F.far.tileScaleY = fh / 200; F.far.setPosition(0, hy + 2).setTint(P.far);
    F.mid.setSize(W, mh); F.mid.tileScaleX = F.mid.tileScaleY = mh / 220; F.mid.setPosition(0, hy + 4).setTint(P.mid);
    F.far.tilePositionX = (C.yaw * pxR) / F.far.tileScaleX; F.mid.tilePositionX = (C.yaw * pxR + cam.L * 6) / F.mid.tileScaleX;
    drawGround(P, ts, dt); updateFigures(dt, ts, P); updateHands(ts); updateSky();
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
    const pr = project(wx * mpp() * 0.9, campZ(M.groundY + M.charH * 0.05));
    return { x: pr.x, y: pr.y + 12, off: pr.off || pr.x < -60 || pr.x > M.W + 60 };
  };
  W$.setView = on => {
    W$.fp = !!on; try { localStorage.setItem(KEY, on ? 'fp' : 'side'); } catch (e) {}
    if (F.root) applyMode();
  };
  // people walking to the van follow a path in this view too
  const stv = W$.sendToVan;
  W$.sendToVan = (list, opts) => {
    if (F.root && W$.mode === 'march') {
      const door = O.van.x + M.vanW * 0.12;
      list.forEach((q, k) => {
        const w = q.player ? { L: cam.L, Z: cam.Z } : where(q);
        q.vb = { x0: q.x, door: door - k * M.charH * 0.12, L0: w.L, Z0: w.Z, k };
      });
      if (list.includes(W$.player())) { C.rel.L = 0; C.rel.z = 0; }
    }
    return stv(list, opts);
  };
  const rc = W$.resetCast;
  W$.resetCast = () => {
    rc(); if (!O) return;
    O.people.forEach(q => { q.vb = null; }); C.rel.L = C.rel.z = 0; C.yaw = 0; C.stamina = 1; van.init = false; van.lastX = null; cam.init = false; fwdGround = 0;
  };
})();
