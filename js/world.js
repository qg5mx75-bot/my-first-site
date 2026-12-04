// The living desert: sky, day–night cycle, parallax dunes, characters, van, props, effects.
window.WORLD = (function () {
  const W$ = { fast: 1, calm: false, ready: null };
  let S = null; // the Phaser scene
  let resolveReady;
  W$.ready = new Promise(r => (resolveReady = r));
  const D = ms => ms * W$.fast;

  // ---------- colour helpers ----------
  const hx = s => parseInt(s.slice(1), 16);
  function lerpC(a, b, f) {
    const ar = a >> 16, ag = (a >> 8) & 255, ab = a & 255, br = b >> 16, bg = (b >> 8) & 255, bb = b & 255;
    return (Math.round(ar + (br - ar) * f) << 16) | (Math.round(ag + (bg - ag) * f) << 8) | Math.round(ab + (bb - ab) * f);
  }
  const css = c => '#' + c.toString(16).padStart(6, '0');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

  // keyframes: t, skyTop, skyMid, skyHor, far, mid, near, ground, ambient, sun
  const KF = [
    [0.00, '#1b1f4a', '#4a3f6b', '#c98a7a', '#6d5a7a', '#86687a', '#a07a70', '#b0866c', '#9a8fb0', '#ff9a6a'],
    [0.10, '#4f6fa8', '#a3b4d4', '#ffc49a', '#d6a28c', '#e3ae8e', '#ebbb92', '#efc49a', '#ffe0cc', '#ffb070'],
    [0.25, '#5b9be0', '#acd3ef', '#f6e8cb', '#e2c39b', '#eac898', '#efcf9d', '#f3d6a3', '#fff3e4', '#fff0c8'],
    [0.45, '#79b3ea', '#d8eaf4', '#fffaf0', '#efdab0', '#f4dfad', '#f8e4b2', '#fbe8b8', '#ffffff', '#fffbe8'],
    [0.60, '#5f95d0', '#bcd3e6', '#f6dfb3', '#e4bd8c', '#e8bc86', '#edc48d', '#f0ca93', '#fff0dc', '#ffe6a8'],
    [0.70, '#3a3d7a', '#b0688a', '#ff9a5a', '#a85d78', '#c26c78', '#d48674', '#dc9478', '#ffc2a2', '#ff8a4a'],
    [0.78, '#1c1f4e', '#46397a', '#a45a78', '#43396a', '#554374', '#664d7c', '#715683', '#9a88c4', '#ff6a3a'],
    [0.88, '#070a24', '#111946', '#262c62', '#1a204c', '#212858', '#283062', '#2f366c', '#5d68ae', '#ff6a3a'],
    [1.00, '#05071c', '#0e1440', '#1e2458', '#181d48', '#1f2654', '#262d5e', '#2c3468', '#5560a4', '#ff6a3a'],
    [1.08, '#2a3470', '#7a6a9a', '#f0a080', '#7a6080', '#8c6a80', '#9c7478', '#a87e74', '#c0a8c0', '#ff9a6a']
  ].map(k => [k[0], ...k.slice(1).map(hx)]);
  function pal(t) {
    let i = 0; while (i < KF.length - 2 && t > KF[i + 1][0]) i++;
    const a = KF[i], b = KF[i + 1]; const f = clamp((t - a[0]) / (b[0] - a[0]), 0, 1);
    const o = []; for (let j = 1; j < a.length; j++) o.push(lerpC(a[j], b[j], f));
    return { skyTop: o[0], skyMid: o[1], skyHor: o[2], far: o[3], mid: o[4], near: o[5], ground: o[6], amb: o[7], sun: o[8] };
  }

  // ---------- texture factory ----------
  function canvasTex(key, w, h, draw) {
    if (S.textures.exists(key)) S.textures.remove(key);
    const t = S.textures.createCanvas(key, w, h); const c = t.context; draw(c, w, h); t.refresh(); return t;
  }
  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function radial(key, size, stops) {
    canvasTex(key, size, size, (c) => {
      const g = c.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
      stops.forEach(s => g.addColorStop(s[0], s[1])); c.fillStyle = g; c.fillRect(0, 0, size, size);
    });
  }
  function duneTex(key, w, h, seed, amp, base, shade) {
    canvasTex(key, w, h, (c) => {
      const ks = [1, 2, 3, 5, 7].map((k, i) => ({ k, a: amp * [0.5, 0.35, 0.22, 0.12, 0.07][i], p: seed * (i + 1) * 1.7 }));
      const y = x => base - ks.reduce((s, q) => s + q.a * (1 + Math.sin((x / w) * Math.PI * 2 * q.k + q.p)) / 2, 0);
      const hb = h - 3; // keep the bottom rows transparent so the tile does not bleed when wrapping
      c.beginPath(); c.moveTo(0, hb); for (let x = 0; x <= w; x += 2) c.lineTo(x, y(x)); c.lineTo(w, hb); c.closePath();
      const g = c.createLinearGradient(0, base - amp, 0, h); g.addColorStop(0, '#ffffff'); g.addColorStop(1, shade); c.fillStyle = g; c.fill();
      c.save(); c.clip();
      for (let x = 0; x < w; x += 1) {
        const s = (y(x + 4) - y(x)) / 4; if (s > 0) {
          const a = Math.min(0.26, s * 0.5); const y0 = y(x); const gg = c.createLinearGradient(0, y0, 0, y0 + h * 0.55);
          gg.addColorStop(0, `rgba(60,40,70,${a})`); gg.addColorStop(1, 'rgba(60,40,70,0)'); c.fillStyle = gg; c.fillRect(x, y0, 1, h * 0.55);
        }
      }
      // ripples
      c.strokeStyle = 'rgba(80,60,60,0.07)'; c.lineWidth = 1.2;
      for (let i = 0; i < 26; i++) { const yy = base + (i / 26) * (h - base); c.beginPath(); for (let x = 0; x <= w; x += 8) c.lineTo(x, yy + Math.sin(x * 0.03 + i) * 2); c.stroke(); }
      c.restore();
      c.beginPath(); for (let x = 0; x <= w; x += 2) c.lineTo(x, y(x)); c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = 2; c.stroke();
    });
  }

  function makeTextures() {
    radial('glow', 128, [[0, 'rgba(255,255,255,1)'], [0.25, 'rgba(255,255,255,0.45)'], [1, 'rgba(255,255,255,0)']]);
    radial('soft', 64, [[0, 'rgba(255,255,255,1)'], [0.4, 'rgba(255,255,255,0.6)'], [1, 'rgba(255,255,255,0)']]);
    radial('shadow', 64, [[0, 'rgba(20,10,30,0.55)'], [0.6, 'rgba(20,10,30,0.3)'], [1, 'rgba(20,10,30,0)']]);
    radial('vignette', 256, [[0, 'rgba(0,0,0,0)'], [0.09, 'rgba(0,0,0,0)'], [0.2, 'rgba(3,4,14,0.8)'], [0.3, 'rgba(3,4,14,1)'], [1, 'rgba(3,4,14,1)']]);
    canvasTex('grain', 4, 4, c => { c.fillStyle = '#fff'; c.beginPath(); c.arc(2, 2, 2, 0, 7); c.fill(); });
    canvasTex('star', 8, 8, c => { const g = c.createRadialGradient(4, 4, 0, 4, 4, 4); g.addColorStop(0, '#fff'); g.addColorStop(0.4, 'rgba(255,255,255,.8)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 8, 8); });
    canvasTex('sparkle', 32, 32, c => {
      c.fillStyle = '#fff'; c.beginPath(); c.moveTo(16, 0); c.quadraticCurveTo(17, 15, 32, 16); c.quadraticCurveTo(17, 17, 16, 32); c.quadraticCurveTo(15, 17, 0, 16); c.quadraticCurveTo(15, 15, 16, 0); c.fill();
    });
    canvasTex('sun', 128, 128, c => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, '#fff'); g.addColorStop(0.92, '#fff'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); });
    canvasTex('moon', 128, 128, c => {
      c.fillStyle = '#f4f1e0'; c.beginPath(); c.arc(64, 64, 58, 0, 7); c.fill();
      c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.arc(88, 50, 54, 0, 7); c.fill();
    });
    canvasTex('sky', 2, 256, () => {});
    duneTex('dFar', 1024, 200, 1.3, 70, 90, '#d8d0d8');
    duneTex('dMid', 1024, 220, 2.9, 80, 100, '#d4cad0');
    duneTex('dNear', 1024, 260, 4.2, 70, 70, '#cfc4c6');
    canvasTex('ground', 1024, 256, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#ddd2d0'); c.fillStyle = g; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(90,60,50,${Math.random() * 0.12})`; c.fillRect(Math.random() * w, Math.random() * h, 2, 1.5); }
      c.strokeStyle = 'rgba(90,60,60,0.08)'; c.lineWidth = 2;
      for (let i = 0; i < 14; i++) { const yy = 20 + i * 17; c.beginPath(); for (let x = 0; x <= w; x += 8) c.lineTo(x, yy + Math.sin((x / w) * Math.PI * 8 + i) * 4); c.stroke(); }
    });
    // people parts (2x scale: 200 units tall)
    canvasTex('leg', 22, 74, c => { rr(c, 1, 0, 20, 64, 8); c.fillStyle = '#525870'; c.fill(); rr(c, 0, 58, 22, 14, 6); c.fillStyle = '#26262c'; c.fill(); c.fillStyle = '#3a3a44'; c.fillRect(14, 60, 8, 6); });
    canvasTex('torso', 58, 78, c => {
      rr(c, 2, 2, 54, 74, 20); c.fillStyle = '#8f949e'; c.fill();
      c.save(); c.clip(); c.fillStyle = 'rgba(40,40,60,0.22)'; c.fillRect(38, 0, 20, 78); c.fillStyle = 'rgba(255,255,255,0.18)'; c.fillRect(2, 0, 10, 78);
      c.strokeStyle = 'rgba(40,40,60,0.25)'; c.lineWidth = 2; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(4, 66 + i * 3); c.lineTo(54, 66 + i * 3); c.stroke(); }
      c.restore(); c.fillStyle = '#7b808b'; c.beginPath(); c.ellipse(29, 6, 13, 6, 0, 0, 7); c.fill();
    });
    canvasTex('arm', 18, 64, c => { rr(c, 2, 0, 14, 52, 7); c.fillStyle = '#868b95'; c.fill(); c.fillStyle = '#b27f5a'; c.beginPath(); c.arc(9, 55, 7.5, 0, 7); c.fill(); });
    ['#c68e63', '#a8714b', '#e0b088', '#8a5a3c', '#d79f74'].forEach((col, i) => canvasTex('face' + i, 44, 44, c => {
      c.fillStyle = col; c.beginPath(); c.arc(21, 22, 19, 0, 7); c.fill(); c.beginPath(); c.moveTo(38, 20); c.lineTo(43, 27); c.lineTo(37, 28); c.fill();
      c.fillStyle = 'rgba(0,0,0,0.18)'; c.beginPath(); c.arc(12, 24, 5, 0, 7); c.fill();
      c.fillStyle = '#2a1a12'; c.beginPath(); c.arc(32, 21, 2.2, 0, 7); c.fill();
    }));
    canvasTex('cap', 48, 30, c => {
      c.fillStyle = '#f8f6ef'; c.beginPath(); c.ellipse(24, 26, 22, 22, 0, Math.PI, 0); c.fill(); rr(c, 1, 20, 46, 9, 4); c.fill();
      c.fillStyle = 'rgba(120,120,140,0.2)'; c.beginPath(); c.ellipse(30, 22, 14, 16, 0, Math.PI * 1.2, Math.PI * 1.9); c.fill();
      c.strokeStyle = 'rgba(120,120,140,0.35)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(1, 24); c.lineTo(47, 24); c.stroke();
    });
    // the guide's own uniform: dark jumper, crimson armband, silver buttons, peaked cap
    canvasTex('torsoG', 58, 82, c => {
      rr(c, 2, 2, 54, 78, 16); c.fillStyle = '#262b3d'; c.fill();
      c.save(); c.clip(); c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(38, 0, 20, 82); c.fillStyle = 'rgba(255,255,255,0.08)'; c.fillRect(2, 0, 9, 82);
      c.fillStyle = '#121522'; c.fillRect(2, 62, 56, 8); c.fillStyle = '#c9a54a'; c.fillRect(26, 62, 8, 8); c.restore();
      c.fillStyle = '#1a1e2c'; c.beginPath(); c.moveTo(14, 2); c.lineTo(29, 16); c.lineTo(44, 2); c.fill();
      c.fillStyle = '#c9ced8'; [24, 36, 48].forEach(y => { c.beginPath(); c.arc(29, y, 2.2, 0, 7); c.fill(); });
    });
    canvasTex('armG', 18, 64, c => { rr(c, 2, 0, 14, 52, 7); c.fillStyle = '#23283a'; c.fill(); c.fillStyle = '#9e2636'; c.fillRect(2, 12, 14, 8); c.fillStyle = '#8a5838'; c.beginPath(); c.arc(9, 55, 7.5, 0, 7); c.fill(); });
    canvasTex('legG', 22, 74, c => { rr(c, 1, 0, 20, 64, 8); c.fillStyle = '#1c2030'; c.fill(); rr(c, 0, 56, 22, 16, 6); c.fillStyle = '#0e0e12'; c.fill(); c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(4, 58, 14, 2); });
    canvasTex('capG', 56, 34, c => {
      c.fillStyle = '#1c2030'; c.beginPath(); c.ellipse(26, 24, 22, 20, 0, Math.PI, 0); c.fill(); rr(c, 3, 18, 46, 9, 3); c.fill();
      c.fillStyle = '#aab4c6'; c.fillRect(4, 19, 44, 4); c.fillStyle = '#0e1018'; c.beginPath(); c.moveTo(40, 24); c.lineTo(56, 30); c.lineTo(38, 30); c.fill();
      c.fillStyle = '#e6ebf3'; c.beginPath(); c.arc(26, 12, 3, 0, 7); c.fill();
    });
    canvasTex('beard', 40, 30, c => { c.fillStyle = '#2a1a12'; c.beginPath(); c.moveTo(4, 2); c.quadraticCurveTo(6, 26, 22, 28); c.quadraticCurveTo(38, 24, 40, 6); c.quadraticCurveTo(28, 14, 20, 12); c.quadraticCurveTo(10, 12, 4, 2); c.fill(); });
    canvasTex('mustache', 22, 10, c => { c.fillStyle = '#2a1a12'; c.beginPath(); c.moveTo(1, 6); c.quadraticCurveTo(11, -2, 21, 6); c.quadraticCurveTo(11, 4, 1, 6); c.fill(); });
    canvasTex('cig', 22, 6, c => { c.fillStyle = '#f4efe6'; c.fillRect(0, 1, 16, 4); c.fillStyle = '#d9a35a'; c.fillRect(0, 1, 5, 4); c.fillStyle = '#ff6a1a'; c.fillRect(16, 1, 4, 4); c.fillStyle = '#ffd27a'; c.fillRect(18, 2, 2, 2); });
    canvasTex('flask', 16, 24, c => { rr(c, 1, 5, 14, 18, 4); c.fillStyle = '#b9c2cc'; c.fill(); c.fillStyle = '#e8eef4'; c.fillRect(3, 7, 3, 13); c.fillStyle = '#5a6470'; c.fillRect(5, 0, 6, 6); });
    canvasTex('bread', 22, 14, c => { c.fillStyle = '#d49a52'; c.beginPath(); c.ellipse(11, 8, 10, 6, 0, 0, 7); c.fill(); c.strokeStyle = '#a86a2a'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(5, 6); c.lineTo(8, 9); c.moveTo(11, 5); c.lineTo(14, 8); c.stroke(); });
    canvasTex('whistle', 20, 26, c => {
      const g = c.createLinearGradient(0, 0, 20, 20); g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, '#b8c0cc'); g.addColorStop(1, '#6d7684'); c.fillStyle = g;
      c.beginPath(); c.arc(9, 16, 8, 0, 7); c.fill(); c.fillRect(9, 8, 10, 7); c.strokeStyle = '#ccd3dc'; c.beginPath(); c.moveTo(9, 8); c.lineTo(4, 0); c.stroke();
    });
    // van 300x140
    canvasTex('van', 320, 150, c => {
      rr(c, 6, 10, 300, 112, 16); const g = c.createLinearGradient(0, 10, 0, 122); g.addColorStop(0, '#f1ece0'); g.addColorStop(1, '#cfc6b2'); c.fillStyle = g; c.fill();
      c.fillStyle = '#e9e3d4'; c.beginPath(); c.moveTo(220, 10); c.lineTo(270, 12); c.quadraticCurveTo(300, 20, 312, 62); c.lineTo(312, 120); c.lineTo(220, 122); c.fill();
      c.fillStyle = '#9a5b3a'; c.fillRect(6, 78, 306, 12);
      c.fillStyle = '#34465a'; rr(c, 24, 26, 54, 38, 6); c.fill(); rr(c, 90, 26, 54, 38, 6); c.fill(); rr(c, 156, 26, 54, 38, 6); c.fill();
      c.beginPath(); c.moveTo(226, 24); c.lineTo(268, 24); c.quadraticCurveTo(290, 30, 300, 60); c.lineTo(226, 60); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.25)'; c.fillRect(30, 30, 12, 30); c.fillRect(96, 30, 12, 30);
      c.strokeStyle = 'rgba(60,50,40,0.35)'; c.lineWidth = 2; c.strokeRect(150, 22, 66, 96); c.beginPath(); c.moveTo(150, 70); c.lineTo(216, 70); c.stroke();
      c.fillStyle = '#ffd36a'; rr(c, 298, 70, 14, 12, 4); c.fill(); c.fillStyle = '#c8283a'; rr(c, 6, 64, 9, 16, 3); c.fill();
      c.fillStyle = '#3a3530'; rr(c, 2, 112, 316, 12, 5); c.fill();
    });
    canvasTex('wheel', 48, 48, c => { c.fillStyle = '#1f1d22'; c.beginPath(); c.arc(24, 24, 23, 0, 7); c.fill(); c.fillStyle = '#9a958c'; c.beginPath(); c.arc(24, 24, 10, 0, 7); c.fill(); c.fillStyle = '#1f1d22'; c.fillRect(22, 14, 4, 20); });
    // sphinx-shaped rock seen from behind
    canvasTex('rock', 520, 400, (c, w, h) => {
      c.beginPath(); c.moveTo(10, h);
      c.bezierCurveTo(30, 300, 90, 280, 140, 270); c.bezierCurveTo(150, 230, 170, 190, 175, 150);
      c.bezierCurveTo(170, 60, 230, 18, 262, 18); c.bezierCurveTo(300, 18, 352, 60, 348, 150);
      c.bezierCurveTo(352, 190, 372, 230, 382, 270); c.bezierCurveTo(440, 282, 500, 300, 512, h); c.closePath();
      const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#ffffff'); g.addColorStop(0.55, '#e8e0d8'); g.addColorStop(1, '#a89aa0'); c.fillStyle = g; c.fill();
      c.save(); c.clip(); c.strokeStyle = 'rgba(70,50,50,0.22)'; c.lineWidth = 3;
      c.lineWidth = 2; for (let i = 0; i < 7; i++) { const y = 150 + i * 34 + (i % 2) * 9; c.beginPath(); c.moveTo(0, y); for (let x = 0; x < w; x += 16) c.lineTo(x, y + Math.sin(x * 0.03 + i * 2) * 5); c.stroke(); }
      c.lineWidth = 3; c.beginPath(); c.moveTo(190, 150); c.quadraticCurveTo(262, 120, 334, 150); c.stroke();
      c.beginPath(); c.moveTo(262, 26); c.lineTo(262, 140); c.strokeStyle = 'rgba(70,50,50,0.12)'; c.stroke();
      c.fillStyle = 'rgba(60,40,50,0.25)'; c.beginPath(); c.moveTo(262, 18); c.bezierCurveTo(300, 20, 350, 60, 348, 150); c.bezierCurveTo(352, 200, 372, 240, 382, 270); c.lineTo(300, 290); c.bezierCurveTo(300, 200, 290, 80, 262, 18); c.fill();
      c.restore();
    });
    canvasTex('hill', 700, 260, (c, w, h) => {
      c.beginPath(); c.moveTo(0, h); c.bezierCurveTo(140, 140, 260, 20, 360, 18); c.bezierCurveTo(470, 18, 580, 150, 700, h); c.closePath();
      const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#bfb4c4'); c.fillStyle = g; c.fill();
      c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, h); c.bezierCurveTo(140, 140, 260, 20, 360, 18); c.stroke();
    });
    canvasTex('lamp', 40, 220, c => {
      c.fillStyle = '#3b3030'; c.fillRect(18, 30, 5, 190); c.fillRect(8, 26, 26, 4);
      c.fillStyle = '#4a3a30'; rr(c, 10, 30, 20, 30, 4); c.fill(); c.fillStyle = '#ffd88a'; rr(c, 13, 34, 14, 22, 3); c.fill();
    });
    canvasTex('tracks', 1024, 30, (c, w) => { c.fillStyle = 'rgba(60,40,40,0.35)'; for (let x = 0; x < w; x += 14) { c.fillRect(x, 4, 9, 6); c.fillRect(x + 5, 20, 9, 6); } });
    canvasTex('pit', 120, 70, c => { const g = c.createRadialGradient(60, 38, 4, 60, 38, 58); g.addColorStop(0, '#000'); g.addColorStop(0.7, '#090814'); g.addColorStop(1, 'rgba(60,60,90,0)'); c.fillStyle = g; c.beginPath(); c.ellipse(60, 36, 58, 32, 0, 0, 7); c.fill(); c.strokeStyle = 'rgba(160,160,210,.35)'; c.lineWidth = 2; c.beginPath(); c.ellipse(60, 34, 50, 26, 0, Math.PI * 1.05, Math.PI * 1.95); c.stroke(); });
    canvasTex('stone', 100, 80, c => { c.beginPath(); c.moveTo(6, 74); c.lineTo(18, 30); c.lineTo(46, 6); c.lineTo(80, 20); c.lineTo(96, 74); c.closePath(); c.fillStyle = '#5a5e7c'; c.fill(); c.fillStyle = '#8a8fb4'; c.beginPath(); c.moveTo(18, 30); c.lineTo(46, 6); c.lineTo(52, 40); c.closePath(); c.fill(); });
    canvasTex('ripple', 256, 256, (c) => { c.fillStyle = '#0d1026'; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 400; i++) { c.fillStyle = `rgba(160,160,220,${Math.random() * 0.25})`; c.fillRect(Math.random() * 256, Math.random() * 256, 2, 2); } c.strokeStyle = 'rgba(120,120,190,0.12)'; c.lineWidth = 2; for (let i = 0; i < 8; i++) { c.beginPath(); for (let x = 0; x <= 256; x += 8) c.lineTo(x, i * 32 + 10 + Math.sin(x / 256 * Math.PI * 4) * 5); c.stroke(); } });
  }

  // ---------- metrics ----------
  const M = {};
  function metrics() {
    const w = S.scale.width, h = S.scale.height; M.W = w; M.H = h;
    M.portrait = h > w * 1.05;
    M.charH = clamp(Math.min(h * (M.portrait ? 0.105 : 0.135), w / 6.4), 34, 112);
    M.groundY = Math.round(h * (M.portrait ? 0.43 : (h < 520 ? 0.6 : 0.63)));
    M.horizonY = M.groundY - M.charH * 1.25;
    M.spacing = M.charH * 0.5;
    M.groupX = w * (M.portrait ? 0.54 : 0.5);
    M.vanW = M.charH * (M.portrait ? 1.6 : 1.95);
    M.k = M.charH / 200; // part scale
  }

  // ---------- objects ----------
  const O = { stars: [], people: [], props: {} };
  W$.t = 0.92; let palNow = pal(0.92); let lastT = -1;
  W$.scroll = 0; W$.speed = 0; let speedTarget = 0; W$.wind = 0.4; let runFx = 0; let heat = 0;
  W$.camX = 0; W$.mode = 'march'; W$.formationShift = 0;
  let speedLines = [];

  function create() {
    S = this; W$.scene = S;
    makeTextures(); metrics();
    O.sky = S.add.image(0, 0, 'sky').setOrigin(0, 0).setDepth(0);
    for (let i = 0; i < 190; i++) {
      const s = S.add.image(0, 0, i % 23 === 0 ? 'sparkle' : 'star').setDepth(1).setBlendMode(Phaser.BlendModes.ADD);
      s.fx = Math.random(); s.fy = Math.pow(Math.random(), 1.4); s.ph = Math.random() * 7; s.sp = 0.6 + Math.random() * 2.2; s.base = 0.35 + Math.random() * 0.65;
      s.sz = i % 23 === 0 ? 0.35 + Math.random() * 0.2 : 0.5 + Math.random() * 0.9; O.stars.push(s);
    }
    O.shoot = S.add.image(-100, -100, 'soft').setDepth(1).setBlendMode(Phaser.BlendModes.ADD).setScale(0.12, 0.05).setAlpha(0);
    O.sunGlow = S.add.image(0, 0, 'glow').setDepth(2).setBlendMode(Phaser.BlendModes.ADD);
    O.sun = S.add.image(0, 0, 'sun').setDepth(2);
    O.moonGlow = S.add.image(0, 0, 'glow').setDepth(2).setBlendMode(Phaser.BlendModes.ADD).setTint(0x8899ff);
    O.moon = S.add.image(0, 0, 'moon').setDepth(2);
    O.far = S.add.tileSprite(0, 0, 10, 10, 'dFar').setOrigin(0, 1).setDepth(3);
    O.hill = S.add.image(0, 0, 'hill').setOrigin(0.5, 1).setDepth(3.5).setVisible(false);
    O.mid = S.add.tileSprite(0, 0, 10, 10, 'dMid').setOrigin(0, 1).setDepth(4);
    O.rock = S.add.image(0, 0, 'rock').setOrigin(0.5, 1).setDepth(4.5).setVisible(false);
    O.ground = S.add.tileSprite(0, 0, 10, 10, 'ground').setOrigin(0, 0).setDepth(5);
    O.tracks = S.add.tileSprite(0, 0, 10, 10, 'tracks').setOrigin(0, 0.5).setDepth(5.2).setVisible(false);
    O.shimmer = S.add.graphics().setDepth(4.8);
    O.near = S.add.tileSprite(0, 0, 10, 10, 'dNear').setOrigin(0, 1).setDepth(30);
    O.lampGlow = S.add.image(0, 0, 'glow').setDepth(5.5).setBlendMode(Phaser.BlendModes.ADD).setTint(0xffb860).setVisible(false);
    O.lamp = S.add.image(0, 0, 'lamp').setOrigin(0.5, 1).setDepth(6).setVisible(false);
    O.lampHalo = S.add.image(0, 0, 'glow').setDepth(29).setBlendMode(Phaser.BlendModes.ADD).setTint(0xffc070).setVisible(false);
    O.lines = S.add.graphics().setDepth(31);
    O.sandZone = new Phaser.Geom.Rectangle(0, 0, 100, 100);
    O.sand = S.add.particles(0, 0, 'grain', {
      emitZone: { type: 'random', source: O.sandZone }, lifespan: 2600, speedX: { min: -420, max: -160 }, speedY: { min: -18, max: 22 },
      scale: { min: 0.3, max: 1.1 }, alpha: { start: 0.55, end: 0 }, frequency: 60, quantity: 1, tint: 0xfff0d0
    }).setDepth(32);
    O.dust = S.add.particles(0, 0, 'soft', {
      lifespan: 1300, speedX: { min: -70, max: -20 }, speedY: { min: -30, max: -5 }, scale: { start: 0.25, end: 0.9 }, alpha: { start: 0.35, end: 0 },
      frequency: 90, quantity: 1, tint: 0xe8d6b0, emitting: false
    }).setDepth(7);
    O.ring = S.add.graphics().setDepth(33);
    O.smoke = S.add.particles(0, 0, 'soft', {
      lifespan: 2200, speedX: { min: -14, max: 10 }, speedY: { min: -38, max: -18 }, scale: { start: 0.08, end: 0.55 }, alpha: { start: 0.42, end: 0 },
      tint: 0xd8d8de, emitting: false, rotate: { min: 0, max: 360 }
    }).setDepth(36);
    buildPeople(); buildVan();
    if (W$.fpCreate) W$.fpCreate();
    S.scale.on('resize', layout);
    layout();
    applyTime(true);
    S.input.keyboard && S.input.keyboard.addCapture && S.input.keyboard.removeCapture('SPACE');
    resolveReady();
  }

  function layout() {
    metrics();
    const { W, H } = M;
    O.sky.setDisplaySize(W, M.horizonY + M.charH * 1.2);
    O.stars.forEach(s => { s.x = s.fx * W; s.y = s.fy * (M.horizonY - 10); s.setScale(s.sz * (W < 600 ? 0.8 : 1)); });
    const sc = (spr, texH, hgt, bottom) => { spr.setSize(W, hgt); spr.tileScaleX = spr.tileScaleY = hgt / texH; spr.y = bottom; spr.x = 0; };
    sc(O.far, 200, M.charH * 1.6, M.horizonY + M.charH * 0.5);
    sc(O.mid, 220, M.charH * 1.5, M.groundY - M.charH * 0.12);
    O.ground.setSize(W, H - (M.groundY - M.charH * 0.3)); O.ground.y = M.groundY - M.charH * 0.3; O.ground.tileScaleX = O.ground.tileScaleY = M.charH / 110;
    sc(O.near, 260, Math.max(M.charH * 1.2, (H - M.groundY) * 0.62), H + 2);
    O.tracks.setSize(W, M.charH * 0.3); O.tracks.y = M.groundY + M.charH * 0.05; O.tracks.tileScaleX = O.tracks.tileScaleY = M.charH / 120;
    O.sandZone.setTo(0, M.horizonY - M.charH, W * 1.15, H - M.horizonY + M.charH);
    O.hill.setScale(M.charH * 2.6 / 260);
    O.rock.setScale(M.charH * 2.9 / 400);
    O.lamp.setScale(M.charH * 1.5 / 220);
    O.van.setScale(M.vanW / 320);
    O.lampGlow.setScale(M.charH * 7 / 128); O.lampHalo.setScale(M.charH * 3.2 / 128);
    applyTime(true);
    if (W$.fpLayout) W$.fpLayout();
  }

  // ---------- people ----------
  function makePerson(id, opts) {
    const k = 1; const c = S.add.container(0, 0); const body = S.add.container(0, 0);
    const sh = S.add.image(0, 0, 'shadow').setScale(1.4, 0.35);
    const face = 'face' + (opts.face != null ? opts.face : Math.floor(Math.random() * 5));
    const G = opts.guide;
    const legB = S.add.image(-6, -78, G ? 'legG' : 'leg').setOrigin(0.5, 0);
    const armB = S.add.image(-8, -142, G ? 'armG' : 'arm').setOrigin(0.5, 0.06);
    const torso = S.add.image(0, G ? -116 : -114, G ? 'torsoG' : 'torso');
    const head = S.add.image(3, -168, face);
    const hair = [];
    if (opts.beard) hair.push(S.add.image(6, -156, 'beard'));
    if (opts.mustache) hair.push(S.add.image(12, -163, 'mustache'));
    const cap = S.add.image(G ? 4 : 1, G ? -184 : -183, G ? 'capG' : 'cap');
    const legF = S.add.image(6, -78, G ? 'legG' : 'leg').setOrigin(0.5, 0);
    const armF = S.add.image(8, -142, G ? 'armG' : 'arm').setOrigin(0.5, 0.06);
    const parts = [legB, armB, torso, head, ...hair, cap, legF, armF];
    body.add(parts);
    const prop = S.add.image(0, 0, 'cig').setScale(1.5).setVisible(false); body.add(prop);
    let whistle = null, glint = null;
    if (opts.guide) {
      whistle = S.add.image(12, -128, 'whistle').setScale(0.9); glint = S.add.image(16, -126, 'sparkle').setScale(0.6).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0);
      body.add([whistle, glint]);
    }
    let ring = null;
    const halo = S.add.image(0, -100, 'glow').setScale(2.2, 2.8).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0).setTint(0xffd98a);
    c.add(halo);
    if (opts.player) { ring = S.add.image(0, -2, 'glow').setScale(1.3, 0.28).setTint(0xffd98a).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.8); c.add(ring); }
    c.add([sh, body]);
    const p = { id, c, body, parts, prop, sh, halo, legB, legF, armB, armF, head, cap, whistle, glint, ring, player: !!opts.player, guide: !!opts.guide,
      slot: opts.slot, row: opts.row || 0, active: true, mode: 'slot', x: 0, y: 0, phase: Math.random() * 7, walk: 0, dir: 1, scaleK: opts.guide ? 1.42 : (opts.player ? 1 : 0.93 + Math.random() * 0.13),
      jit: Math.random() * 7, pose: 'stand', dark: (opts.row === 0 ? 0.86 : opts.row === 1 ? 0.93 : 1) };
    if (opts.player) { legB.setTint(0xffffff); }
    return p;
  }
  function buildPeople() {
    O.people = [];
    const faces = [0, 1, 2, 3, 4, 1, 0, 2, 4, 3, 1, 0, 2, 3, 4, 2, 1, 0];
    for (let i = 0; i < 18; i++) {
      const row = Math.floor(i / 6);
      O.people.push(makePerson('p' + i, { slot: i % 6, row, face: faces[i], player: i === 15, beard: [2, 7, 11, 16].includes(i), mustache: [4, 9, 13, 14, 17].includes(i) }));
    }
    O.guide = makePerson('guide', { guide: true, face: 3 });
    O.guide.mode = 'guide';
    O.people.forEach(p => p.c.setVisible(false)); O.guide.c.setVisible(false);
  }
  W$.person = i => O.people[i];
  W$.player = () => O.people[15];
  W$.guide = () => O.guide;
  W$.activePeople = () => O.people.filter(p => p.active);

  function rowY(row) { return M.groundY + [-0.13, 0, 0.14][row] * M.charH; }
  function rowScale(row) { return [0.9, 0.97, 1.05][row]; }
  function slotPositions() {
    // each row is centred; positions by order of original slot
    const pos = new Map();
    for (let r = 0; r < 3; r++) {
      const members = O.people.filter(p => p.active && p.mode === 'slot' && p.row === r).sort((a, b) => a.slot - b.slot);
      const n = members.length; const sp = M.spacing * (n <= 4 ? 1.15 : 1);
      members.forEach((p, i) => pos.set(p, { x: M.groupX + W$.formationShift + (i - (n - 1) / 2) * sp + (r - 1) * M.spacing * 0.3, y: rowY(r) }));
    }
    return pos;
  }
  W$.guideHome = () => ({ x: M.groupX + W$.formationShift + M.spacing * 3.2 + M.charH * 0.55, y: rowY(1) + M.charH * 0.02 });
  W$.vanHome = () => ({ x: M.groupX + W$.formationShift - M.spacing * 3.4 - M.vanW * 0.55, y: rowY(0) - M.charH * 0.05 });
  W$.M = M;

  // ---------- actions: props + gestures layered over the base pose ----------
  const HAND_L = 51; // arm pivot to hand centre, in texture px
  const handAt = (p, arm) => { const r = arm.rotation; return { x: arm.x - Math.sin(r) * HAND_L, y: arm.y + Math.cos(r) * HAND_L }; };
  const ease = (a, b, t) => a + (b - a) * (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t));
  const PROPS = { smoke: 'cig', drink: 'flask', eat: 'bread' };
  // world position of a point inside a person's body container
  const toWorld = (p, lx, ly) => { const sc = p.c.scaleY; return { x: p.c.x + lx * sc * p.dir, y: p.c.y + (ly + p.body.y) * sc }; };
  W$.act = (p, name, dur, phase) => {
    if (!p) return; if (p.act === 'look' && name !== 'look' && p.lookDir) { p.dir = p.lookDir; p.lookDir = 0; }
    p.act = name || null; p.actT = phase || 0; p.actUntil = dur || 0; p.puff = 0;
    if (name === 'look') { p.lookDir = p.dir; p.dir = -p.dir; }
  };
  function animateAct(p, dt, time) {
    // idle fidgets keep a standing crowd alive
    if (!p.act && !p.guide && !p.player && p.mode === 'slot' && p.pose === 'stand' && Math.random() < dt * 0.035) {
      const hot = (W$.sunInfo ? W$.sunInfo.elev : 0.5) > 0.55;
      const pickA = Math.random(); const name = pickA < 0.4 ? (hot ? 'wipe' : 'cap') : pickA < 0.7 ? 'cap' : (p.walk < 0.1 ? 'look' : 'wipe');
      W$.act(p, name, name === 'look' ? 1.3 : 1.1);
    }
    const a = p.act; const pr = p.prop;
    if (!a) { if (pr.visible) pr.setVisible(false); return; }
    p.actT += dt; const T = p.actT;
    if (p.actUntil && T > p.actUntil) { W$.act(p, null); pr.setVisible(false); return; }
    const sit = p.pose === 'sit';
    const MOUTH = -2.25;
    let showProp = !!PROPS[a];
    if (a === 'smoke' || a === 'drink' || a === 'eat') {
      const cyc = a === 'smoke' ? 3.4 : a === 'drink' ? 2.6 : 1.7; const u = (T % cyc) / cyc;
      const up = a === 'smoke' ? [0.0, 0.18, 0.45, 0.6] : [0.0, 0.2, 0.5, 0.68];
      const rest = sit ? -0.6 : -0.35;
      let r = rest;
      if (u < up[1]) r = ease(rest, MOUTH, u / up[1]); else if (u < up[2]) r = MOUTH + Math.sin(time * 3) * 0.03; else if (u < up[3]) r = ease(MOUTH, rest, (u - up[2]) / (up[3] - up[2]));
      p.armF.rotation = r;
      const atMouth = u >= up[1] * 0.8 && u < up[2];
      if (a === 'drink') p.body.rotation = atMouth ? -0.14 : 0;
      if (pr.texture.key !== PROPS[a]) pr.setTexture(PROPS[a]);
      const h = handAt(p, p.armF); pr.setPosition(h.x + 4, h.y - 2);
      pr.setRotation(a === 'smoke' ? r + 1.6 : a === 'drink' ? (atMouth ? r + 1.2 : 0) : 0);
      if (a === 'smoke' && !W$.calm) {
        p.puff -= dt;
        if (p.puff <= 0) { p.puff = atMouth ? 0.08 : 0.22; const tip = toWorld(p, h.x + 4 + Math.cos(pr.rotation) * 10, h.y - 2 + Math.sin(pr.rotation) * 10); O.smoke.emitParticleAt(tip.x, tip.y, 1); }
        if (u > 0.62 && u < 0.66) { const m = toWorld(p, 24, -160); O.smoke.emitParticleAt(m.x, m.y, 2); }
      }
    } else if (a === 'talk') {
      p.armF.rotation = -0.85 + Math.sin(time * 5.2 + p.jit) * 0.55; p.armB.rotation = -0.2 + Math.sin(time * 3.1 + p.jit) * 0.25;
      p.body.rotation = Math.sin(time * 2.4 + p.jit) * 0.03;
    } else if (a === 'whisper') {
      p.body.rotation = 0.13; p.armF.rotation = -2.0 + Math.sin(time * 6) * 0.05; p.armB.rotation = 0.1;
    } else if (a === 'laugh') {
      p.armF.rotation = -0.55; p.armB.rotation = -0.4; p.body.rotation = -0.1 + Math.sin(time * 24) * 0.04; p.body.y += Math.abs(Math.sin(time * 18)) * -4;
    } else if (a === 'protest') {
      p.armF.rotation = -1.25 + Math.sin(time * 7 + p.jit) * 0.3; p.armB.rotation = -1.05 + Math.sin(time * 6 + p.jit) * 0.3;
    } else if (a === 'hurt') {
      p.armF.rotation = -0.05; p.armB.rotation = 0.15; p.body.rotation = 0.1 + Math.sin(time * 3.2) * 0.07;
    } else if (a === 'limp') {
      p.body.rotation = Math.sin(p.phase) * 0.12; p.armB.rotation = 0.4;
    } else if (a === 'weary') {
      p.body.rotation = 0.32; p.body.y += 9 + Math.sin(time * 8 + p.jit) * 2; p.armF.rotation = 0.25; p.armB.rotation = 0.35;
    } else if (a === 'blow') {
      p.armF.rotation = -2.05; p.body.rotation = -0.05;
    } else if (a === 'wipe') {
      p.armF.rotation = -2.75 + Math.sin(T * 9) * 0.22;
    } else if (a === 'cap') {
      p.armF.rotation = -2.95; p.body.rotation = Math.sin(T * 6) * 0.02;
    } else if (a === 'look') {
      p.body.rotation = -0.04;
    }
    pr.setVisible(showProp);
  }

  function updatePeople(dt, time) {
    const pos = slotPositions(); const amb = palNow.amb; const lampOn = O.lamp.visible && O.lampGlow.visible;
    const all = O.people.concat([O.guide]);
    const sunInfo = W$.sunInfo || { x: M.W / 2, elev: 1, day: 1 };
    for (const p of all) {
      if (!p.c.visible) continue;
      if (p.mode === 'slot') {
        const t = pos.get(p); if (t) { p.x += (t.x - p.x) * Math.min(1, dt * 3); p.y += (t.y - p.y) * Math.min(1, dt * 3); }
      } else if (p.mode === 'guide') {
        const g = W$.guideHome(); p.x += (g.x - p.x) * Math.min(1, dt * 2.5); p.y = g.y;
      } else if (p.mode === 'world') {
        p.x = p.wx - W$.camX + M.W / 2; p.y = p.wy;
      }
      // walking anim
      const moving = p.forceWalk != null ? p.forceWalk : (p.mode === 'slot' || p.mode === 'guide' ? W$.speed : 0);
      const amp = clamp(moving, 0, 2.2);
      p.walk += (amp - p.walk) * Math.min(1, dt * 5);
      const freq = 5 + p.walk * 3.2;
      const prev = Math.sin(p.phase);
      p.phase += dt * freq * (p.walk > 0.05 ? 1 : 0);
      const s = Math.sin(p.phase); const A = 0.42 * Math.min(1, p.walk) + 0.18 * Math.max(0, p.walk - 1);
      if (p.pose === 'stand') {
        p.legF.rotation = s * A; p.legB.rotation = -s * A; p.armF.rotation = -s * A * 0.9; p.armB.rotation = s * A * 0.9;
        p.body.y = -Math.abs(s) * 5 * Math.min(1, p.walk) + Math.sin(time * 1.6 + p.jit) * 1.2; p.body.rotation = p.walk > 1.2 ? 0.08 : 0;
        if (p.player && p.walk > 0.2 && Math.sign(prev) !== Math.sign(s) && Math.random() < 0.8) window.SFX && SFX.step(0.6 + p.walk * 0.2);
      } else if (p.pose === 'sit') {
        p.legF.rotation = -1.35; p.legB.rotation = -1.2; p.armF.rotation = -0.5 + Math.sin(time * 2 + p.jit) * 0.08; p.armB.rotation = -0.3;
        p.body.y = 58; p.body.rotation = 0;
      } else if (p.pose === 'fallen') {
        p.body.rotation = -1.45; p.body.y = -8; p.legF.rotation = 0.3; p.legB.rotation = -0.2;
      } else if (p.pose === 'raise') {
        p.armF.rotation = -2.4 + Math.sin(time * 9 + p.jit) * 0.25; p.armB.rotation = -2.1 + Math.sin(time * 8 + p.jit) * 0.25; p.legF.rotation = 0; p.legB.rotation = 0;
        p.body.y = -Math.abs(Math.sin(time * 6 + p.jit)) * 6;
      } else if (p.pose === 'point') {
        p.armF.rotation = -1.6; p.armB.rotation = 0.1; p.legF.rotation = 0; p.legB.rotation = 0; p.body.y = 0;
      } else if (p.pose === 'talk') {
        p.armF.rotation = -0.6 + Math.sin(time * 4 + p.jit) * 0.5; p.armB.rotation = 0.2; p.legF.rotation = 0.05; p.legB.rotation = -0.05;
        p.body.y = Math.sin(time * 3 + p.jit) * 1.5;
      }
      animateAct(p, dt, time);
      const rs = p.mode === 'world' ? (p.ws || 1) : (p.guide ? 1.02 : rowScale(p.row));
      const scl = M.k * p.scaleK * rs * (p.depthScale || 1);
      p.c.setScale(scl * p.dir, scl);
      p.c.x = p.x; p.c.y = p.y; p.c.setDepth(10 + p.y / 1000 + (p.zBoost || 0));
      // tint by ambient (+ lamp)
      let tint = lerpC(0x000000, amb, p.dark * (W$.speaker && W$.speaker !== p && !p.guide ? 0.78 : 1));
      if (lampOn) { const d = Math.abs(p.x - O.lamp.x) / (M.charH * 3.5); const f = clamp(1 - d, 0, 1) * O.lampGlow.alpha; tint = lerpC(tint, 0xffc890, f * 0.75); }
      if (p.tintCache !== tint) { p.parts.forEach(q => q.setTint(tint)); if (p.whistle) p.whistle.setTint(lerpC(tint, 0xffffff, 0.5)); p.tintCache = tint; }
      // shadow
      const day = sunInfo.day; const elev = sunInfo.elev;
      const len = 1 + (1 - elev) * 2.6; const dirx = Math.sign(p.x - sunInfo.x) || 1;
      p.sh.setScale(1.3 * len, 0.32); p.sh.x = dirx * (len - 1) * 30 * p.dir; p.sh.setAlpha(0.15 + day * 0.6);
      if (p.ring) p.ring.setAlpha(0.45 + Math.sin(time * 2.2) * 0.2);
      const sp = W$.speaker === p; p.halo.setAlpha(p.halo.alpha + ((sp ? 0.55 + Math.sin(time * 3) * 0.1 : 0) - p.halo.alpha) * Math.min(1, dt * 5));
    }
  }

  // ---------- van ----------
  function buildVan() {
    const c = S.add.container(0, 0);
    const body = S.add.image(0, -18, 'van').setOrigin(0.5, 1);
    const w1 = S.add.image(-95, -22, 'wheel'); const w2 = S.add.image(100, -22, 'wheel');
    const tail = S.add.image(-158, -74, 'glow').setTint(0xff2a2a).setBlendMode(Phaser.BlendModes.ADD).setScale(0.6).setAlpha(0);
    const head = S.add.image(150, -68, 'glow').setTint(0xffe2a0).setBlendMode(Phaser.BlendModes.ADD).setScale(1.2, 0.6).setAlpha(0);
    const sh = S.add.image(0, -4, 'shadow').setScale(5.4, 0.5);
    c.add([sh, body, w1, w2, tail, head]);
    O.van = c; O.vanParts = { body, w1, w2, tail, head, sh };
    O.vanState = { mode: 'home', x: 0, y: 0, speed: 0 };
    c.setVisible(false);
  }
  function updateVan(dt) {
    const v = O.vanState; const c = O.van; if (!c.visible) return;
    if (v.mode === 'home') { const h = W$.vanHome(); v.x += (h.x - v.x) * Math.min(1, dt * 1.8); v.y = h.y; }
    c.x = v.x; c.y = v.y; c.setDepth(10 + c.y / 1000 - 0.01);
    const roll = (v.mode === 'home' ? W$.speed * 1.0 : 0) + v.speed;
    O.vanParts.w1.rotation += roll * dt * 6; O.vanParts.w2.rotation += roll * dt * 6;
    O.vanParts.body.y = -18 + (roll > 0.05 ? Math.sin(S.time.now / 70) * 0.8 : 0);
    const night = W$.nightness;
    O.vanParts.tail.setAlpha(v.lightsOn ? 0.9 : night * 0.6); O.vanParts.head.setAlpha(night * 0.8);
    O.vanParts.body.setTint(lerpC(0, palNow.amb, 0.96));
    O.dust.emitting = roll > 0.1 && W$.nightness < 0.9 && !W$.calm;
    O.dust.setPosition(c.x - M.vanW * 0.5, c.y - 6);
    window.SFX && SFX.engineLevel(clamp(roll, 0, 1));
  }

  // ---------- time / sky ----------
  function applyTime(force) {
    const t = W$.t; if (!force && Math.abs(t - lastT) < 0.0004) return; lastT = t;
    const P = pal(t); palNow = P;
    const tex = S.textures.get('sky'); const c = tex.context; const g = c.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, css(P.skyTop)); g.addColorStop(0.55, css(P.skyMid)); g.addColorStop(0.86, css(P.skyHor)); g.addColorStop(1, css(P.skyHor));
    c.fillStyle = g; c.fillRect(0, 0, 2, 256); tex.refresh();
    O.far.setTint(P.far); O.mid.setTint(P.mid); O.near.setTint(lerpC(P.near, 0, 0.08)); O.ground.setTint(P.ground);
    O.rock.setTint(lerpC(P.mid, 0, 0.12)); O.hill.setTint(lerpC(P.far, 0, 0.25)); O.tracks.setTint(P.ground);
    O.sand.particleTint = lerpC(P.ground, 0xffffff, 0.4);
    // sun arc
    const p = (t - 0.06) / (0.77 - 0.06); const up = p > 0 && p < 1;
    const sx = M.W * (0.06 + 0.88 * clamp(p, 0, 1)); const elev = up ? Math.sin(Math.PI * p) : 0;
    const sy = M.horizonY + M.charH * 0.3 - elev * (M.horizonY - M.H * 0.1);
    const sunSize = M.charH * (0.75 - elev * 0.2);
    O.sun.setPosition(sx, sy).setDisplaySize(sunSize, sunSize).setTint(P.sun).setVisible(up);
    O.sunGlow.setPosition(sx, sy).setDisplaySize(sunSize * (5 + elev * 4), sunSize * (5 + elev * 4)).setTint(P.sun).setAlpha(up ? 0.55 + elev * 0.3 : 0);
    const day = smooth(0.05, 0.14, t) * (1 - smooth(0.7, 0.8, t)) + smooth(1.02, 1.1, t) * 0.4;
    W$.sunInfo = { x: sx, elev, day }; W$.daylight = day;
    heat = smooth(0.3, 0.42, t) * (1 - smooth(0.5, 0.6, t));
    // night
    const n = smooth(0.72, 0.86, t) * (1 - smooth(1.0, 1.08, t)) + (t < 0.08 ? 1 - smooth(0.0, 0.08, t) : 0);
    W$.nightness = n;
    const mp = clamp((t - 0.8) / 0.25, 0, 1);
    O.moon.setPosition(M.W * (0.9 - mp * 0.08), M.horizonY - Math.sin(mp * Math.PI * 0.6) * (M.horizonY - M.H * 0.12)).setDisplaySize(M.charH * 0.55, M.charH * 0.55).setAlpha(n);
    O.moonGlow.setPosition(O.moon.x, O.moon.y).setDisplaySize(M.charH * 3, M.charH * 3).setAlpha(n * 0.35);
    window.SFX && SFX.setAmbience(day, W$.wind);
  }
  W$.setTime = (t, ms) => new Promise(res => {
    if (W$._timeTween) W$._timeTween.stop();
    if (!ms || W$.fast < 0.2) { W$.t = t; applyTime(true); return res(); }
    W$._timeTween = S.tweens.add({ targets: W$, t, duration: D(ms), ease: 'Sine.easeInOut', onComplete: res, onStop: res });
  });

  // ---------- update ----------
  let lastShoot = 0;
  function update(time, delta) {
    if (W$.frozen) return;
    const dt = Math.min(0.05, delta / 1000) * (W$.slowmo || 1); const ts = time / 1000;
    W$.speed += (speedTarget - W$.speed) * Math.min(1, dt * 2);
    const px = W$.speed * M.charH * 1.1 * dt;
    if (W$.mode === 'march') W$.scroll += px;
    const sc = W$.mode === 'camp' ? W$.camX : W$.scroll;
    O.far.tilePositionX = (sc * 0.12) / O.far.tileScaleX; O.mid.tilePositionX = (sc * 0.3) / O.mid.tileScaleX;
    O.ground.tilePositionX = sc / O.ground.tileScaleX; O.near.tilePositionX = (sc * 1.45) / O.near.tileScaleX;
    O.tracks.tilePositionX = sc / O.tracks.tileScaleX;
    O.far.y = M.horizonY + M.charH * 0.5 + (heat > 0.05 && !W$.calm ? Math.sin(ts * 5) * heat * 1.2 : 0);
    // props in world space
    for (const key of ['rock', 'hill', 'lamp']) {
      const o = O[key]; if (o.visible && o.wx != null) o.x = o.wx - sc * (o.par || 1) + M.W / 2;
    }
    if (O.lamp.visible) {
      O.lamp.y = M.groundY - M.charH * 0.12;
      const fl = W$.calm ? 1 : 0.92 + Math.sin(ts * 13) * 0.04 + Math.sin(ts * 7.3) * 0.04;
      O.lampGlow.setPosition(O.lamp.x, O.lamp.y - M.charH * 1.3).setAlpha((O.lamp.lit || 0) * fl * 0.55);
      O.lampHalo.setPosition(O.lamp.x, O.lamp.y - M.charH * 1.35).setAlpha((O.lamp.lit || 0) * fl * 0.6);
    }
    O.rock.y = M.groundY - M.charH * 0.2; O.hill.y = M.groundY - M.charH * 0.3;
    applyTime(false);
    // stars
    const n = W$.nightness;
    for (const s of O.stars) s.setAlpha(n * s.base * (W$.calm ? 0.85 : 0.55 + 0.45 * Math.sin(ts * s.sp + s.ph)) * (W$.starBoost || 1));
    if (n > 0.7 && !W$.calm && ts - lastShoot > 7 && Math.random() < 0.004) {
      lastShoot = ts; const x0 = Math.random() * M.W * 0.7 + M.W * 0.2, y0 = Math.random() * M.horizonY * 0.4;
      O.shoot.setPosition(x0, y0).setAlpha(1).setRotation(-2.7);
      S.tweens.add({ targets: O.shoot, x: x0 - M.W * 0.25, y: y0 + M.horizonY * 0.18, alpha: 0, duration: 900 });
    }
    // sand
    O.sand.frequency = W$.calm ? 400 : Math.max(18, 140 - (W$.wind * 80 + W$.speed * 40 + heat * 30));
    // shimmer
    O.shimmer.clear();
    if (heat > 0.05 && !W$.calm) {
      for (let i = 0; i < 9; i++) {
        const y = M.horizonY + M.charH * 0.15 + i * M.charH * 0.06; O.shimmer.lineStyle(2, 0xffffff, heat * 0.12 * (1 - i / 9));
        O.shimmer.beginPath(); for (let x = 0; x <= M.W; x += 24) O.shimmer.lineTo(x, y + Math.sin(x * 0.03 + ts * 6 + i) * 1.6); O.shimmer.strokePath();
      }
    }
    // speed lines
    runFx += ((W$.speed > 1.4 ? 1 : 0) - runFx) * Math.min(1, dt * 3);
    O.lines.clear();
    if (runFx > 0.05 && !W$.calm) {
      if (speedLines.length < 16) speedLines.push({ x: M.W + Math.random() * M.W, y: M.horizonY * 0.3 + Math.random() * (M.H - M.horizonY * 0.3), l: 40 + Math.random() * 120 });
      O.lines.lineStyle(2, 0xffffff, 0.35 * runFx);
      for (const l of speedLines) { l.x -= dt * M.W * 1.6; if (l.x + l.l < 0) { l.x = M.W + Math.random() * 200; l.y = M.horizonY * 0.3 + Math.random() * (M.H - M.horizonY * 0.3); } O.lines.lineBetween(l.x, l.y, l.x + l.l, l.y); }
    }
    // guide glint
    if (O.guide.glint && O.guide.c.visible) O.guide.glint.setAlpha(Math.max(0, Math.sin(ts * 1.3)) ** 12 * (0.6 + W$.daylight * 0.4) + (O.guide.glintBoost || 0));
    updatePeople(dt, ts); updateVan(dt);
    if (W$.fpUpdate) W$.fpUpdate(dt, ts);
    if (W$.onUpdate) W$.onUpdate(dt, ts);
  }

  // ---------- public helpers ----------
  W$.setSpeed = v => { speedTarget = v; };
  W$.toScreen = (x, y) => { const cam = S.cameras.main; return { x: (x - cam.midPoint.x) * cam.zoom + M.W / 2, y: (y - cam.midPoint.y) * cam.zoom + M.H / 2 }; };
  W$.screenPos = p => (W$.fp && W$.fpScreenPos) ? W$.fpScreenPos(p) : W$.toScreen(p.c.x, p.c.y - M.charH * p.scaleK * (p.mode === 'world' ? (p.ws || 1) : rowScale(p.row)) * 1.05 * (p.depthScale || 1));
  // cinematic camera: zoom toward whoever is speaking
  W$.focusOn = (p, strong) => {
    const cam = S.cameras.main; W$.speaker = p || null;
    if (W$.fp) { document.body.classList.toggle('cine', !!p && !W$.calm); if (cam.zoom !== 1) { cam.zoomTo(1, D(300)); cam.pan(M.W / 2, M.H / 2, D(300)); } return; }
    if (W$.calm || W$.mode === 'camp' || W$.noFocus) { document.body.classList.remove('cine'); if (cam.zoom !== 1) { cam.zoomTo(1, D(400)); cam.pan(M.W / 2, M.H / 2, D(400)); } return; }
    document.body.classList.toggle('cine', !!p);
    if (!p) { cam.pan(M.W / 2, M.H / 2, D(700), 'Sine.easeInOut', true); cam.zoomTo(1, D(700), 'Sine.easeInOut', true); return; }
    const z = M.portrait ? 1.55 : 1.4; const hw = M.W / (2 * z), hh = M.H / (2 * z);
    const tx = clamp(p.c.x, hw, M.W - hw); const ty = clamp(p.c.y - M.charH * 0.9 + (M.portrait ? M.H * 0.08 : M.H * 0.12) / z, hh, M.H - hh);
    cam.pan(tx, ty, D(700), 'Sine.easeInOut', true); cam.zoomTo(z, D(700), 'Sine.easeInOut', true);
  };
  W$.showCast = (on) => {
    O.people.forEach(p => { p.c.setVisible(on && p.active); if (on && p.mode === 'slot' && p.x === 0) { const pos = slotPositions().get(p); if (pos) { p.x = pos.x; p.y = pos.y; } } });
  };
  W$.resetCast = () => {
    O.people.forEach(p => { p.active = true; p.mode = 'slot'; p.pose = 'stand'; p.dir = 1; p.forceWalk = null; p.x = 0; p.c.setAlpha(1); p.depthScale = 1; p.zBoost = 0; p.c.setVisible(false); p.body.setRotation(0); p.act = null; p.lookDir = 0; p.prop.setVisible(false); });
    O.guide.act = null; O.guide.prop.setVisible(false);
    O.guide.mode = 'guide'; O.guide.pose = 'stand'; O.guide.dir = 1; O.guide.c.setVisible(false); O.guide.c.setAlpha(1); O.guide.forceWalk = null;
    O.van.setVisible(false); O.vanState.mode = 'home'; O.vanState.speed = 0; O.vanState.lightsOn = false; O.van.setAlpha(1); O.van.setScale(M.vanW / 320);
    W$.speaker = null; S.cameras.main.setZoom(1).centerOn(M.W / 2, M.H / 2); document.body.classList.remove('cine');
    W$.mode = 'march'; W$.camX = 0; W$.formationShift = 0; W$.starBoost = 1; W$.wind = 0.4;
    ['rock', 'hill', 'lamp', 'lampGlow', 'lampHalo', 'tracks'].forEach(k => O[k].setVisible(false)); O.tracks.setAlpha(1);
    speedTarget = 0; W$.speed = 0; W$.slowmo = 1; W$.frozen = false;
  };
  W$.tween = (cfg) => new Promise(res => { cfg.duration = D(cfg.duration || 500); const oc = cfg.onComplete; cfg.onComplete = () => { oc && oc(); res(); }; S.tweens.add(cfg); });
  W$.wait = ms => new Promise(r => setTimeout(r, D(ms)));

  W$.vanArrive = async () => {
    const v = O.vanState; const h = W$.vanHome(); O.van.setVisible(true); v.mode = 'drive'; v.x = -M.vanW; v.y = h.y; v.speed = 1;
    SFX.engineStart();
    await W$.tween({ targets: v, x: h.x, duration: 2600, ease: 'Cubic.easeOut' }); v.speed = 0; v.mode = 'home'; SFX.engineLevel(0);
  };
  W$.guideEnter = async () => {
    const g = O.guide; const h = W$.guideHome(); g.c.setVisible(true); g.mode = 'free'; g.x = M.W + M.charH; g.y = h.y; g.dir = -1; g.forceWalk = 1;
    await W$.tween({ targets: g, x: h.x, duration: 2400, ease: 'Sine.easeOut' }); g.forceWalk = null; g.dir = 1; g.mode = 'guide';
  };
  W$.guideTurn = (back) => { O.guide.dir = back ? -1 : 1; };
  W$.whistle = async (long) => {
    const g = O.guide; SFX.whistle(long); g.glintBoost = 1; if (!g.act) W$.act(g, 'blow', long ? 1.1 : 0.7);
    const p = W$.screenPos(g); const r = { r: 4, a: 0.9 }; W$._ring = r;
    const draw = () => { O.ring.clear(); O.ring.lineStyle(3, 0xffffff, r.a); O.ring.strokeCircle(g.c.x + 6 * M.k * 1.36, p.y + M.charH * 0.55, r.r); };
    if (!W$.calm) S.cameras.main.shake(D(260), 0.006);
    await W$.tween({ targets: r, r: M.charH * 1.6, a: 0, duration: 650, onUpdate: draw }); O.ring.clear(); g.glintBoost = 0; W$._ring = null;
  };
  W$.shake = (ms, k) => { if (!W$.calm) S.cameras.main.shake(D(ms), k); };
  W$.sendToVan = async (people, opts) => {
    opts = opts || {}; const h = W$.vanHome(); const door = O.van.x + M.vanW * 0.12;
    const jobs = people.map((p, i) => (async () => {
      p.mode = 'free'; p.dir = -1; p.forceWalk = opts.limp ? 0.55 : 0.8; p.pose = 'stand';
      if (opts.limp) W$.act(p, 'limp'); else if (!p.player && !['smoke', 'weary'].includes(p.act)) W$.act(p, 'protest', 1.6);
      await W$.wait(i * 250);
      const ty = h.y + M.charH * 0.04 + i * 2;
      await W$.tween({ targets: p, x: door - i * M.charH * 0.12, y: ty, duration: opts.dur || 2600 + Math.abs(p.x - door) * 3, ease: 'Sine.easeInOut' });
      p.forceWalk = 0; p.dir = 1;
      if (opts.stay) return;
      await W$.tween({ targets: p.c, alpha: 0, duration: 500 }); p.active = false; p.c.setVisible(false); p.c.setAlpha(1); p.mode = 'gone';
    })());
    await Promise.all(jobs);
  };
  W$.stumble = async (p) => {
    p.mode = 'free'; p.forceWalk = 0;
    await W$.tween({ targets: p, x: p.x - M.charH * 0.35, duration: 300 });
    p.pose = 'sit'; W$.shake(150, 0.003);
  };
  W$.matchFlare = (p) => {
    const pos = W$.screenPos(p); const f = S.add.image(pos.x + M.charH * 0.12, pos.y + M.charH * 0.35, 'glow').setTint(0xffa040).setBlendMode(Phaser.BlendModes.ADD).setScale(0.05).setDepth(40);
    SFX.match(); S.tweens.add({ targets: f, scale: M.charH / 128 * 0.9, alpha: { from: 1, to: 0 }, duration: D(1400), onComplete: () => f.destroy() });
  };
  W$.showRock = async (dist) => {
    const o = O.rock; o.setVisible(true); o.par = 1; o.wx = W$.scroll + M.W * (dist || 0.95);
  };
  W$.rockScreenX = () => O.rock.x;
  W$.campSetup = () => {
    // lamp beside the group, hill behind on the right
    O.lamp.setVisible(true); O.lampGlow.setVisible(true); O.lampHalo.setVisible(true); O.lamp.lit = 1; O.lamp.par = 1;
    O.lamp.wx = W$.scroll + M.groupX - M.W / 2 - M.spacing * 0.2; O.hill.setVisible(true); O.hill.par = 0.3; O.hill.wx = W$.scroll * 0.3 + M.W * 0.42;
  };
  W$.lampGone = async () => {
    const o = O.lamp; await W$.tween({ targets: o, lit: 0, duration: 800 });
    o.setVisible(false); O.lampGlow.setVisible(false); O.lampHalo.setVisible(false);
  };
  W$.lampPos = () => ({ x: O.lamp.x, y: O.lamp.y });
  W$.vanDriveOff = async () => {
    const v = O.vanState; v.mode = 'drive'; v.lightsOn = true; SFX.engineRev();
    v.speed = 1.5;
    await W$.tween({ targets: v, x: M.W + M.vanW * 0.2, y: M.horizonY + M.charH * 0.25, duration: 4200, ease: 'Quad.easeIn',
      onUpdate: (tw) => { const p = tw.progress; O.van.setScale((M.vanW / 320) * (1 - p * 0.75)); } });
    await W$.tween({ targets: O.van, alpha: 0, duration: 900 });
    O.van.setVisible(false); v.speed = 0;
  };
  W$.flash = async () => {
    const el = document.getElementById('flash');
    if (W$.calm) { el.style.background = '#000'; el.style.transition = 'opacity .3s'; el.style.opacity = 0.5; await W$.wait(400); el.style.opacity = 0; return; }
    el.style.background = '#fff'; el.style.transition = 'none'; el.style.opacity = 1; void el.offsetWidth; el.style.transition = 'opacity .9s ease-out'; el.style.opacity = 0;
  };
  W$.freeze = async (ms) => { W$.frozen = true; S.tweens.pauseAll(); await new Promise(r => setTimeout(r, D(ms))); S.tweens.resumeAll(); W$.frozen = false; };
  W$.slowMo = async (ms) => { W$.slowmo = 0.25; S.tweens.timeScale = 0.25; await new Promise(r => setTimeout(r, D(ms))); W$.slowmo = 1; S.tweens.timeScale = 1; };
  W$.resetCam = () => { W$.speaker = null; S.cameras.main.setZoom(1).centerOn(M.W / 2, M.H / 2); document.body.classList.remove('cine'); };
  W$.holdVan = () => { O.vanState.mode = 'hold'; };
  W$.showTracks = (on) => O.tracks.setVisible(on);
  W$.fadeTracks = (ms) => W$.tween({ targets: O.tracks, alpha: 0, duration: ms });
  W$.toCamp = () => {
    // convert people to world mode around the lamp
    W$.mode = 'camp'; W$.camX = W$.scroll;
    O.people.filter(p => p.active).forEach(p => { p.mode = 'world'; p.wx = p.x - M.W / 2 + W$.camX; p.wy = p.y; p.ws = rowScale(p.row); });
  };
  W$.worldToScreenX = wx => wx - W$.camX + M.W / 2;
  // a point on the camp ground, on screen (side view or first person)
  W$.groundPoint = (wx, wy) => (W$.fp && W$.fpGround) ? W$.fpGround(wx, wy) : { x: wx - W$.camX + M.W / 2, y: wy, s: 1 };
  // internals shared with the first-person view (js/fpview.js)
  W$._in = { O, M, get S() { return S; }, pal: () => palNow, rr, canvasTex, lerpC, clamp, smooth, rowScale, D };
  W$.layout = layout;

  W$.boot = () => {
    const cfg = {
      type: Phaser.AUTO, parent: 'game', backgroundColor: '#0b0e22', transparent: false,
      scale: { mode: Phaser.Scale.RESIZE, width: window.innerWidth, height: window.innerHeight },
      render: { antialias: true, roundPixels: false, powerPreference: 'high-performance' },
      fps: { target: 60 }, banner: false, audio: { noAudio: true },
      input: { keyboard: false },
      scene: { create, update }
    };
    W$.game = new Phaser.Game(cfg);
  };
  W$.lerpC = lerpC; W$.pal = pal; W$.clamp = clamp;
  return W$;
})();
