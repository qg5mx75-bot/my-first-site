// Animated emblem and mood for each ending card. Pure SVG + CSS animation (see style.css, "ending emblems").
window.ENDFX = (function () {
  // a small person: head + body, standing at (x, y = feet)
  const fig = (x, y, s = 1, cls = '', extra = '') =>
    `<g class="fg ${cls}" transform="translate(${x} ${y}) scale(${s})" ${extra}><circle cx="0" cy="-27" r="5.5"/><rect x="-5" y="-21" width="10" height="16" rx="4"/><rect x="-4.5" y="-6" width="3.6" height="6" rx="1.5"/><rect x="0.9" y="-6" width="3.6" height="6" rx="1.5"/></g>`;
  const stars = (n, seed) => { let h = ''; let r = seed; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < n * 2; i++) h += `<circle class="tw" cx="${(rnd() * 640 - 200).toFixed(1)}" cy="${(rnd() * 70).toFixed(1)}" r="${(0.6 + rnd() * 1.1).toFixed(1)}" style="animation-delay:${(rnd() * 3).toFixed(2)}s"/>`;
    return h; };
  const dune = '<path class="dune" d="M-400 100 Q-280 86 -160 96 T80 96 Q160 86 240 96 T480 94 T640 96 V120 H-400Z"/>';

  const E = {
    E1: { mood: 'Safe, and silenced', icon: '🤐', svg: `
      <rect class="sky day" x="-400" width="1040" height="120"/>${dune}
      <g class="e1-line">${[0, 1, 2, 3, 4, 5].map(i => fig(22 + i * 15, 100, 0.62, 'walk', `style="animation-delay:${i * 0.12}s"`)).join('')}</g>
      <g class="van"><rect x="150" y="62" width="70" height="30" rx="6"/><rect class="win" x="158" y="68" width="22" height="12" rx="2"/><rect class="win" x="184" y="68" width="14" height="12" rx="2"/>
        <circle class="whl" cx="165" cy="94" r="6"/><circle class="whl" cx="205" cy="94" r="6"/>${fig(169, 82, 0.4, 'inside')}</g>` },
    E2: { mood: 'Kind, and punished', icon: '🤝', svg: `
      <rect class="sky day" x="-400" width="1040" height="120"/>${dune}
      <circle class="glow" cx="120" cy="64" r="18"/>
      <g class="hand l"><line class="arm" x1="-80" y1="66" x2="88" y2="66"/><rect class="cuff" x="80" y="59" width="8" height="14" rx="3"/><ellipse class="palm" cx="97" cy="66" rx="10" ry="7.5"/><line class="fng" x1="102" y1="61" x2="113" y2="60"/><line class="fng" x1="104" y1="65" x2="115" y2="65"/><line class="fng" x1="103" y1="69" x2="113" y2="70"/><line class="fng" x1="96" y1="59" x2="101" y2="54"/></g>
      <g transform="translate(240 0) scale(-1 1)"><g class="hand r"><line class="arm" x1="-80" y1="66" x2="88" y2="66"/><rect class="cuff" x="80" y="59" width="8" height="14" rx="3"/><ellipse class="palm" cx="97" cy="66" rx="10" ry="7.5"/><line class="fng" x1="102" y1="61" x2="113" y2="60"/><line class="fng" x1="104" y1="65" x2="115" y2="65"/><line class="fng" x1="103" y1="69" x2="113" y2="70"/><line class="fng" x1="96" y1="59" x2="101" y2="54"/></g></g>
      <path class="heart" d="M120 52 c-4 -8 -14 -5 -12 3 c1 5 8 9 12 13 c4 -4 11 -8 12 -13 c2 -8 -8 -11 -12 -3z"/>` },
    E3: { mood: 'Weary, and lost', icon: '😔', svg: `
      <rect class="sky dusk" x="-400" width="1040" height="120"/><circle class="sun sink" cx="170" cy="80" r="16"/>${dune}
      <g class="prints">${[0, 1, 2, 3, 4, 5, 6].map(i => `<ellipse cx="${30 + i * 16}" cy="${108 - (i % 2) * 4}" rx="3" ry="1.6" style="animation-delay:${i * 0.35}s"/>`).join('')}</g>
      ${fig(150, 102, 0.85, 'slump')}` },
    E4: { mood: 'Hopeful, and waiting', icon: '⏳', svg: `
      <rect class="sky night" x="-400" width="1040" height="120"/>${stars(26, 7)}${dune}
      <g class="lamp"><rect x="116" y="70" width="3" height="32"/><circle class="flame" cx="117.5" cy="66" r="5"/><circle class="halo" cx="117.5" cy="66" r="16"/></g>
      ${fig(92, 103, 0.7, 'sit')}${fig(145, 103, 0.7, 'sit')}
      <path class="shoot" d="M40 18 l40 14"/>` },
    E5: { mood: 'Homesick, and adrift', icon: '🌬️', svg: `
      <rect class="sky night" x="-400" width="1040" height="120"/>${stars(18, 3)}${dune}
      <g class="tracks">${[...Array(12)].map((_, i) => `<ellipse cx="${14 + i * 18}" cy="${104 - (i % 2) * 3}" rx="4" ry="1.8" style="animation-delay:${(i * 0.28).toFixed(2)}s"/>`).join('')}</g>
      <g class="sand">${[...Array(14)].map((_, i) => `<circle cx="0" cy="${86 + (i * 7) % 26}" r="${0.8 + (i % 3) * 0.4}" style="animation-delay:${(i * 0.31).toFixed(2)}s"/>`).join('')}</g>
      ${fig(200, 101, 0.7, 'lookback')}` },
    E6: { mood: 'Hopeful, and thirsty', icon: '🌴', svg: `
      <rect class="sky night" x="-400" width="1040" height="120"/>${stars(20, 11)}${dune}
      <g class="mirage"><ellipse class="water" cx="150" cy="100" rx="46" ry="6"/>
        <g class="palm"><path class="trunk" d="M150 98 q-4 -22 2 -40"/><path class="leaf" d="M152 58 q-18 -6 -28 6"/><path class="leaf" d="M152 58 q18 -6 28 6"/><path class="leaf" d="M152 58 q-10 -14 -24 -12"/><path class="leaf" d="M152 58 q10 -14 24 -12"/></g></g>
      ${fig(50, 103, 0.7, 'walk')}${fig(66, 103, 0.7, 'walk', 'style="animation-delay:.2s"')}` },
    E7: { mood: 'Free, and afraid', icon: '✨', svg: `
      <rect class="sky night deep" x="-400" width="1040" height="120"/>${stars(30, 5)}
      <polyline class="const" points="30,62 64,40 100,48 136,24 172,34 206,14"/>
      ${[[30, 62], [64, 40], [100, 48], [136, 24], [172, 34], [206, 14]].map(([x, y], i) => `<circle class="node" cx="${x}" cy="${y}" r="2.6" style="animation-delay:${(i * 0.45).toFixed(2)}s"/>`).join('')}
      ${dune}${fig(108, 103, 0.75, 'up')}${fig(126, 103, 0.75, 'up')}` },
    E8: { mood: 'Uncertain, and together', icon: '🌅', svg: `
      <rect class="sky night" x="-400" width="1040" height="120"/><rect class="dawn" x="-400" width="1040" height="120"/>${stars(22, 9)}
      <circle class="sun rise" cx="196" cy="104" r="15"/>
      <path class="hill" d="M-400 120 V100 Q-200 90 0 98 Q70 54 140 92 T240 100 Q400 92 640 100 V120Z"/>
      ${[0, 1, 2, 3].map(i => fig(56 + i * 11, 82 + (i % 2), 0.55, 'huddle')).join('')}` }
  };
  return {
    mood: id => (E[id] || {}).mood || '',
    icon: id => (E[id] || {}).icon || '',
    svg: id => `<svg viewBox="0 0 240 120" class="em-${id}" aria-hidden="true" preserveAspectRatio="xMidYMid meet">${(E[id] || {}).svg || ''}</svg>`
  };
})();
