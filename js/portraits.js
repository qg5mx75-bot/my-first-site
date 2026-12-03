// Character registry + hand-drawn SVG portraits (Baldur's Gate–style dialogue busts).
window.CHARS = (function () {
  const C = {
    guide: { name: 'The Guide', role: 'Leader of the race', color: '#cfd8ea', look: { skin: '#9a6440', jumper: '#23283a', cap: 'peaked', brow: 'stern', jaw: 1.08, mouth: 'flat', whistle: true, scar: false } },
    you: { name: 'You', role: 'Participant · the narrator', color: '#ffd98a', look: { skin: '#c68e63', jumper: '#8f949e', brow: 'soft', mouth: 'neutral' } },
    man: { name: 'The Smoker', role: 'Participant', color: '#f0a27a', look: { skin: '#a8714b', jumper: '#8a8f99', brow: 'worried', mouth: 'open', mustache: true } },
    neighbour: { name: 'His Neighbour', role: 'Participant', color: '#9fc6e8', look: { skin: '#e0b088', jumper: '#90959f', brow: 'worried', mouth: 'neutral' } },
    laugher: { name: 'The Laugher', role: 'Participant', color: '#f6d36b', look: { skin: '#c68e63', jumper: '#8a8f99', brow: 'soft', mouth: 'open', beard: true } },
    runner: { name: 'The Young Runner', role: 'Participant', color: '#a8e0a0', look: { skin: '#d79f74', jumper: '#8f949e', brow: 'pained', mouth: 'open' } },
    youth: { name: 'The Defiant Youth', role: 'Participant', color: '#ff8a7a', look: { skin: '#8a5a3c', jumper: '#8c919b', brow: 'angry', mouth: 'grit', stubble: true } },
    crowd: { name: 'The Participants', role: 'All together', color: '#e9b44c', crowd: true },
    weary: { name: 'Two Weary Men', role: 'Participants', color: '#c3b0e6', look: { skin: '#a8714b', jumper: '#8a8f99', brow: 'pained', mouth: 'down', beard: true } }
  };

  function face(L, opts) {
    opts = opts || {};
    const s = L.skin, j = L.jumper, jaw = L.jaw || 1;
    const brows = {
      stern: ['M70 92 L94 98', 'M130 92 L106 98'], angry: ['M70 88 L95 99', 'M130 88 L105 99'],
      soft: ['M71 92 Q82 88 94 92', 'M106 92 Q118 88 129 92'], worried: ['M72 96 L94 89', 'M128 96 L106 89'],
      pained: ['M72 97 L95 90', 'M128 97 L105 90']
    }[L.brow || 'soft'];
    const mouth = {
      flat: 'M88 146 L112 146', neutral: 'M89 146 Q100 150 111 146', open: 'M90 145 Q100 154 110 145 Q100 149 90 145',
      grit: 'M87 146 L113 146 M90 143 L110 143', down: 'M89 149 Q100 143 111 149', smirk: 'M88 147 Q102 151 113 142'
    }[L.mouth || 'neutral'];
    let cap;
    if (L.cap === 'peaked') {
      cap = `<path d="M54 84 C54 46 146 46 146 84 Z" fill="#1c2030"/><rect x="54" y="74" width="92" height="11" rx="3" fill="#9aa6bc"/>
        <path d="M50 86 Q100 74 156 86 Q100 98 50 86 Z" fill="#11141e"/><circle cx="100" cy="66" r="6" fill="#d7dfee"/><path d="M58 62 Q100 44 142 62" stroke="rgba(255,255,255,.12)" stroke-width="4" fill="none"/>`;
    } else {
      cap = `<path d="M56 90 C54 48 146 48 144 90 Q100 78 56 90 Z" fill="#f7f4ec"/><path d="M118 56 C138 64 144 76 144 90 Q132 86 120 84 Z" fill="rgba(120,120,150,.18)"/>
        <path d="M56 90 Q100 78 144 90" stroke="#dcd6c8" stroke-width="3" fill="none"/>`;
    }
    const extra = [];
    if (L.mustache) extra.push(`<path d="M84 139 Q100 132 116 139 Q108 143 100 140 Q92 143 84 139 Z" fill="#2a1a12"/>`);
    if (L.beard) extra.push(`<path d="M62 118 Q64 168 100 172 Q136 168 138 118 Q132 150 100 156 Q68 150 62 118 Z" fill="#2a1a12" opacity=".85"/>`);
    if (L.stubble) extra.push(`<path d="M66 128 Q70 166 100 168 Q130 166 134 128 Q126 158 100 160 Q74 158 66 128 Z" fill="#1a0f0a" opacity=".28"/>`);
    if (opts.slapped) extra.push(`<ellipse cx="124" cy="128" rx="13" ry="9" fill="#e0303a" opacity=".45"/>`);
    let chest = '';
    if (L.whistle) chest = `<path d="M84 186 Q100 206 116 186" stroke="#c7cfdc" stroke-width="2" fill="none"/><circle cx="100" cy="206" r="7" fill="url(#silver)"/><rect x="100" y="200" width="12" height="6" fill="#aeb7c6"/>
      <path class="glint" d="M106 196 l2 6 6 2 -6 2 -2 6 -2-6 -6-2 6-2z" fill="#fff"/><rect x="24" y="196" width="26" height="14" rx="3" fill="#8e2230" transform="rotate(-14 37 203)"/>`;
    return `<defs><radialGradient id="silver" cx=".3" cy=".3"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#7d8696"/></radialGradient></defs>
      <path d="M14 230 C22 172 60 162 100 162 C140 162 178 172 186 230 Z" fill="${j}"/>
      <path d="M14 230 C22 172 60 162 100 162 L100 230 Z" fill="rgba(255,255,255,.06)"/>
      ${L.cap === 'peaked' ? '<path d="M70 166 L100 190 L130 166 L124 160 L100 176 L76 160 Z" fill="#11141e"/>' : `<path d="M78 164 Q100 178 122 164" stroke="rgba(0,0,0,.25)" stroke-width="6" fill="none"/>`}
      ${chest}
      <rect x="86" y="140" width="28" height="28" rx="6" fill="${s}"/>
      <ellipse cx="56" cy="112" rx="8" ry="12" fill="${s}"/><ellipse cx="144" cy="112" rx="8" ry="12" fill="${s}"/>
      <path d="M58 100 C58 60 142 60 142 100 C142 ${132 * jaw} 128 ${158 * jaw} 100 ${160 * jaw} C72 ${158 * jaw} 58 ${132 * jaw} 58 100 Z" fill="${s}"/>
      <path d="M118 70 C138 84 142 104 140 120 C136 146 122 158 104 160 C122 140 128 104 118 70 Z" fill="rgba(0,0,0,.16)"/>
      <g class="eyes"><ellipse cx="83" cy="107" rx="6" ry="${L.brow === 'angry' || L.brow === 'stern' ? 4 : 5}" fill="#1c120c"/><ellipse cx="117" cy="107" rx="6" ry="${L.brow === 'angry' || L.brow === 'stern' ? 4 : 5}" fill="#1c120c"/>
        <circle cx="85" cy="105" r="1.6" fill="#fff"/><circle cx="119" cy="105" r="1.6" fill="#fff"/></g>
      ${L.cap === 'peaked' ? '<path d="M66 100 L134 100 L130 112 L70 112 Z" fill="rgba(0,0,0,.18)"/>' : ''}
      <g stroke="#2a1a12" stroke-width="${L.brow === 'stern' || L.brow === 'angry' ? 5 : 4}" stroke-linecap="round" fill="none"><path d="${brows[0]}"/><path d="${brows[1]}"/></g>
      <path d="M100 108 L94 130 Q100 134 106 130" stroke="rgba(0,0,0,.35)" stroke-width="3" fill="none" stroke-linecap="round"/>
      ${extra.join('')}
      <path class="mouth" d="${mouth}" stroke="#4a1e1a" stroke-width="4" fill="${L.mouth === 'open' ? '#4a1e1a' : 'none'}" stroke-linecap="round"/>
      ${cap}`;
  }

  function crowdSvg() {
    const one = (x, s, sk) => `<g transform="translate(${x} ${40 + (1 - s) * 90}) scale(${s})"><path d="M10 200 C16 150 46 140 70 140 C94 140 124 150 130 200 Z" fill="#8a8f99"/>
      <circle cx="70" cy="100" r="34" fill="${sk}"/><path d="M38 96 C36 60 104 60 102 96 Q70 86 38 96 Z" fill="#f7f4ec"/>
      <path d="M52 86 L66 92 M88 86 L74 92" stroke="#2a1a12" stroke-width="4" stroke-linecap="round"/><path d="M58 122 Q70 112 82 122" stroke="#4a1e1a" stroke-width="5" fill="#4a1e1a"/></g>`;
    return one(-20, 0.75, '#a8714b') + one(110, 0.75, '#e0b088') + one(40, 0.95, '#c68e63');
  }

  function svg(id, opts) {
    const c = C[id] || C.you;
    const inner = c.crowd ? crowdSvg() : face(c.look, opts);
    return `<svg viewBox="0 0 200 230" class="por-svg" aria-hidden="true"><rect width="200" height="230" fill="url(#bg-${id})"/>
      <defs><radialGradient id="bg-${id}" cx=".5" cy=".38" r=".75"><stop offset="0" stop-color="${c.color}" stop-opacity=".55"/><stop offset=".7" stop-color="#151a33"/><stop offset="1" stop-color="#0b0e22"/></radialGradient></defs>
      <g class="breathe">${inner}</g></svg>`;
  }
  return { C, svg };
})();
