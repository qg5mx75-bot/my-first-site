// Builds the story flowchart as an SVG string. Works in the browser and in Node.
(function (root) {
  function wrap(text, max) {
    const words = text.split(' '); const lines = []; let cur = '';
    for (const w of words) {
      if ((cur + ' ' + w).trim().length > max && cur) { lines.push(cur); cur = w; } else cur = (cur + ' ' + w).trim();
    }
    if (cur) lines.push(cur);
    return lines;
  }
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  // opts: {taken:Set of ids, found:Set of ending ids, revealAll:boolean, theme:'dark'|'light', title:boolean}
  function build(STORY, opts) {
    opts = opts || {};
    const taken = opts.taken || new Set(); const found = opts.found || new Set();
    const light = opts.theme === 'light'; const reveal = !!opts.revealAll;
    const hasHistory = taken.size > 0;
    const C = light
      ? { bg: '#fbf6ec', ink: '#2a2218', line: '#9a8b73', dec: '#e9b44c', decInk: '#2a1a05', path: '#2f8f8a', end: '#6b4fc4', lock: '#cfc6b6', sub: '#7a6a50' }
      : { bg: '#10132d', ink: '#f5ecdc', line: '#6d7196', dec: '#e9b44c', decInk: '#2a1a05', path: '#2f8f8a', end: '#7a5bd1', lock: '#2d3052', sub: '#b9b0d8' };
    const W = 1000; const top = opts.title ? 120 : 30; const rowH = 196;
    const out = []; const defs = [];
    defs.push(`<marker id="ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="${C.line}"/></marker>`);
    defs.push(`<marker id="art" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#ffd98a"/></marker>`);
    defs.push(`<filter id="glow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`);
    const font = `font-family="Inter,Segoe UI,Arial,sans-serif"`; const serif = `font-family="Cormorant Garamond,Georgia,serif"`;
    const isTaken = id => taken.has(id);
    const dim = id => (hasHistory && !isTaken(id) && !reveal ? ' opacity="0.55"' : '');

    function arrow(x1, y1, x2, y2, on) {
      const my = (y1 + y2) / 2;
      const d = Math.abs(x1 - x2) < 1 ? `M${x1} ${y1}L${x2} ${y2}` : `M${x1} ${y1}C${x1} ${my} ${x2} ${my} ${x2} ${y2}`;
      out.push(`<path d="${d}" fill="none" stroke="${on ? '#ffd98a' : C.line}" stroke-width="${on ? 3 : 1.6}" marker-end="url(#${on ? 'art' : 'ar'})"${on ? '' : ' opacity="0.9"'}/>`);
    }
    function hArrow(x1, y, x2, on) {
      out.push(`<path d="M${x1} ${y}L${x2} ${y}" fill="none" stroke="${on ? '#ffd98a' : C.line}" stroke-width="${on ? 3 : 1.6}" marker-end="url(#${on ? 'art' : 'ar'})"/>`);
    }
    function box(cx, y, w, h, fill, inkc, lines, opt) {
      opt = opt || {};
      const x = cx - w / 2; const on = opt.on;
      out.push(`<g${opt.dim || ''}>`);
      out.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${opt.r || 12}" fill="${fill}"${on ? ' stroke="#fff" stroke-width="3" filter="url(#glow)"' : ''}/>`);
      const lh = opt.lh || 17; const start = y + h / 2 - ((lines.length - 1) * lh) / 2 + 5;
      lines.forEach((l, i) => out.push(`<text x="${cx}" y="${start + i * lh}" text-anchor="middle" ${opt.serif ? serif : font} font-size="${opt.fs || 14}" font-weight="${opt.fw || 600}" fill="${inkc}">${esc(l)}</text>`));
      out.push('</g>');
    }

    if (opts.title) {
      out.push(`<text x="${W / 2}" y="54" text-anchor="middle" ${serif} font-size="40" font-weight="700" fill="${C.ink}">Under a Starlit Sky: narrative paths</text>`);
      out.push(`<text x="${W / 2}" y="84" text-anchor="middle" ${font} font-size="14" fill="${C.sub}">An interactive game based on Naguib Mahfouz’s short story (trans. Rasheed El-Enany) · 7 decision points · 8 endings</text>`);
      const lg = [['Decision point', C.dec], ['Path (player choice)', C.path], ['Ending', C.end]];
      lg.forEach((l, i) => { const x = 300 + i * 150; out.push(`<rect x="${x}" y="96" width="14" height="10" rx="3" fill="${l[1]}"/><text x="${x + 20}" y="105" ${font} font-size="12" fill="${C.ink}">${l[0]}</text>`); });
    }
    // start
    box(420, top, 260, 36, light ? '#2a2218' : '#f5ecdc', light ? '#fbf6ec' : '#10132d', ['START · sign the race card'], { r: 18, fs: 13, on: false });
    arrow(420, top + 36, 420, top + 64, hasHistory);

    const timeCol = { dawn: '#f3a77a', noon: '#f1d36b', dusk: '#e2765a', night: '#8b8fe0' };
    STORY.DECISIONS.forEach((d, i) => {
      const y0 = top + 64 + i * rowH;
      const decOn = isTaken(d.id);
      // time label
      out.push(`<text x="18" y="${y0 + 24}" ${font} font-size="11" font-weight="600" fill="${timeCol[d.time]}" letter-spacing="1">${d.time.toUpperCase()}</text>`);
      out.push(`<text x="18" y="${y0 + 42}" ${font} font-size="11" fill="${C.sub}">Decision ${d.n}</text>`);
      box(420, y0, 360, 60, C.dec, C.decInk, [`${d.n}. ${d.title}`, d.q], { on: decOn, fs: 14, lh: 19, dim: dim(d.id) });
      const last = i === STORY.DECISIONS.length - 1;
      if (!last) {
        const xs = [190, 420, 650];
        d.opts.forEach((o, k) => {
          const cx = xs[k]; const py = y0 + 92; const on = isTaken(o.id);
          arrow(420, y0 + 60, cx, py, on);
          box(cx, py, 214, 50, C.path, '#fff', wrap(o.t, 28), { on, fs: 13, lh: 16, dim: dim(o.id) });
          if (o.end) {
            const e = o.end; const eOn = found.has(e) || reveal; const E = STORY.ENDINGS[e];
            hArrow(cx + 107, py + 25, 770, isTaken(o.id));
            box(880, py - 12, 216, 74, eOn ? C.end : C.lock, eOn ? '#fff' : C.sub,
              eOn ? [`ENDING · ${E.title}`, ...wrap(E.theme.split(' · ')[0], 30)] : ['ENDING · locked', '???'],
              { on: isTaken(e), fs: 13, lh: 17, dim: dim(e) });
          } else {
            arrow(cx, py + 50, 420, y0 + rowH, on);
          }
        });
      } else {
        d.opts.forEach((o, k) => {
          const cx = 100 + k * 200; const py = y0 + 96; const on = isTaken(o.id);
          arrow(420, y0 + 60, cx, py, on);
          box(cx, py, 184, 54, C.path, '#fff', wrap(o.t, 22), { on, fs: 13, lh: 16, dim: dim(o.id) });
          const e = o.end; const eOn = found.has(e) || reveal; const E = STORY.ENDINGS[e];
          arrow(cx, py + 54, cx, py + 92, on);
          box(cx, py + 92, 184, 96, eOn ? C.end : C.lock, eOn ? '#fff' : C.sub,
            eOn ? ['ENDING', ...wrap(E.title, 20), ...wrap(E.theme.split(' · ')[0], 24)] : ['ENDING · locked', '???'],
            { on: isTaken(e), fs: 13, lh: 16, dim: dim(e) });
        });
        out.push(`<text x="${W / 2}" y="${y0 + 96 + 92 + 96 + 30}" text-anchor="middle" ${serif} font-style="italic" font-size="17" fill="${C.sub}">Each night ending opens with a line shaped by your stance at the slap (silent · voice · shield). None says whether anyone survives.</text>`);
      }
    });
    const H = top + 64 + 6 * rowH + 96 + 92 + 96 + 48;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Flowchart of the story's decision points, paths and endings"><defs>${defs.join('')}</defs><rect width="${W}" height="${H}" fill="${C.bg}"/>${out.join('')}</svg>`;
  }

  const api = { build };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.FLOW = api;
})(typeof window !== 'undefined' ? window : globalThis);
