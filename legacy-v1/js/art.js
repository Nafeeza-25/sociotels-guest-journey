/* Original SVG "photos" generated from each property's colour theme (no external images needed). */
window.SOC = window.SOC || {};
(function (S) {
  const sky = (a, b, id) => `<defs><linearGradient id="g${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>`;
  const palm = (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-3" y="0" width="6" height="70" rx="3" fill="${c}" opacity=".8"/><path d="M0 2C-30-14-52-4-60 12C-38 2-18 4 0 2ZM0 2C28-18 52-8 62 8C40-2 20 2 0 2ZM0 0C-6-26-26-40-44-38C-24-28-10-16 0 0ZM0 0C8-26 28-36 46-32C26-24 10-12 0 0Z" fill="${c}"/></g>`;
  const lights = (n, w, y, c) => `<path d="M0 ${y} Q${w / 2} ${y + 26} ${w} ${y}" stroke="#333" stroke-width="1.5" fill="none" opacity=".5"/>` + Array.from({ length: n }, (_, i) => { const t = (i + 0.5) / n; const x = t * w; const yy = y + 26 * 2 * t * (1 - t) * 1; return `<circle cx="${x}" cy="${yy + 4}" r="5" fill="${c}"/>`; }).join('');

  const scenes = {
    facade: (t, id) => `${sky(t[0], '#fff6e5', id)}<rect width="400" height="260" fill="url(#g${id})"/><circle cx="320" cy="62" r="34" fill="#fff" opacity=".7"/>
      <rect x="0" y="212" width="400" height="48" fill="${t[2]}" opacity=".9"/>
      <rect x="70" y="92" width="250" height="124" fill="#fff8ee"/><rect x="70" y="80" width="250" height="16" fill="${t[1]}"/>
      <path d="M170 216V150a25 25 0 0 1 50 0v66Z" fill="${t[2]}"/>
      ${[92, 124, 246, 278].map((x) => `<rect x="${x}" y="116" width="22" height="34" rx="11" fill="${t[2]}" opacity=".8"/>`).join('')}
      ${[92, 278].map((x) => `<rect x="${x}" y="168" width="22" height="30" rx="2" fill="${t[2]}" opacity=".55"/>`).join('')}
      <text x="195" y="75" text-anchor="middle" font-size="12" font-weight="700" fill="${t[2]}" font-family="system-ui">STAY · CONNECT · EXPERIENCE</text>
      ${palm(40, 150, 0.9, '#2d6a4f')}${palm(360, 160, 0.8, '#40916c')}`,
    dorm: (t, id) => `<rect width="400" height="260" fill="#fff6e5"/><rect width="400" height="170" fill="${t[0]}" opacity=".3"/><rect x="262" y="34" width="96" height="86" rx="6" fill="#bde0fe"/><path d="M310 34V120M262 77H358" stroke="#fff" stroke-width="4"/>
      <rect y="200" width="400" height="60" fill="${t[2]}" opacity=".85"/>
      ${[0, 1].map((k) => { const x = 28 + k * 118; return `<g><rect x="${x}" y="40" width="8" height="170" fill="#6b4f3a"/><rect x="${x + 96}" y="40" width="8" height="170" fill="#6b4f3a"/>
        <rect x="${x}" y="82" width="104" height="14" fill="#6b4f3a"/><rect x="${x + 6}" y="56" width="92" height="26" rx="6" fill="${t[1]}"/><rect x="${x + 6}" y="62" width="30" height="14" rx="5" fill="#fff" opacity=".85"/>
        <rect x="${x}" y="164" width="104" height="14" fill="#6b4f3a"/><rect x="${x + 6}" y="138" width="92" height="26" rx="6" fill="${t[0]}"/><rect x="${x + 6}" y="144" width="30" height="14" rx="5" fill="#fff" opacity=".85"/></g>`; }).join('')}
      <circle cx="240" cy="190" r="0" /><rect x="252" y="176" width="40" height="30" rx="4" fill="${t[1]}" opacity=".8"/>`,
    lounge: (t, id) => `<rect width="400" height="260" fill="#fff3dc"/><rect width="400" height="150" fill="${t[2]}" opacity=".12"/>${lights(9, 400, 26, '#ffd23f')}
      <rect y="200" width="400" height="60" fill="${t[2]}" opacity=".85"/>
      <rect x="40" y="130" width="170" height="64" rx="14" fill="${t[1]}"/><rect x="28" y="150" width="26" height="46" rx="10" fill="${t[1]}"/><rect x="196" y="150" width="26" height="46" rx="10" fill="${t[1]}"/>
      <rect x="52" y="112" width="60" height="40" rx="10" fill="${t[0]}"/><rect x="128" y="112" width="60" height="40" rx="10" fill="#fff" opacity=".85"/>
      <rect x="248" y="170" width="112" height="14" rx="3" fill="#6b4f3a"/><rect x="262" y="184" width="8" height="26" fill="#6b4f3a"/><rect x="338" y="184" width="8" height="26" fill="#6b4f3a"/>
      <circle cx="285" cy="158" r="12" fill="${t[0]}"/><circle cx="325" cy="158" r="12" fill="${t[1]}"/>`,
    rooftop: (t, id) => `${sky(t[2], t[1], id)}<rect width="400" height="260" fill="url(#g${id})"/><circle cx="90" cy="150" r="44" fill="${t[0]}"/>
      <g fill="#10162f" opacity=".85"><rect x="150" y="150" width="34" height="80"/><rect x="190" y="120" width="40" height="110"/><rect x="236" y="160" width="30" height="70"/><rect x="272" y="134" width="44" height="96"/><rect x="322" y="166" width="40" height="64"/></g>
      ${lights(8, 400, 30, '#ffd23f')}<rect y="226" width="400" height="34" fill="#10162f"/>
      <rect x="30" y="196" width="90" height="10" rx="4" fill="#fff" opacity=".85"/><rect x="40" y="206" width="6" height="20" fill="#fff" opacity=".8"/><rect x="104" y="206" width="6" height="20" fill="#fff" opacity=".8"/>`,
    cowork: (t, id) => `<rect width="400" height="260" fill="#f3f5f9"/><rect width="400" height="150" fill="${t[0]}" opacity=".22"/><rect x="250" y="26" width="110" height="80" rx="4" fill="#fff"/><path d="M250 66H360M305 26V106" stroke="${t[2]}" stroke-width="3" opacity=".35"/>
      <rect y="206" width="400" height="54" fill="${t[2]}" opacity=".85"/>
      ${[0, 1, 2].map((k) => { const x = 28 + k * 120; return `<g><rect x="${x}" y="150" width="104" height="10" rx="3" fill="#6b4f3a"/><rect x="${x + 10}" y="160" width="7" height="46" fill="#6b4f3a"/><rect x="${x + 87}" y="160" width="7" height="46" fill="#6b4f3a"/>
        <rect x="${x + 22}" y="112" width="60" height="38" rx="3" fill="#1f2937"/><rect x="${x + 26}" y="116" width="52" height="28" fill="${[t[0], t[1], '#7dd3fc'][k]}"/><rect x="${x + 36}" y="150" width="32" height="3" fill="#9ca3af"/></g>`; }).join('')}`,
  };
  const order = ['facade', 'dorm', 'lounge', 'rooftop', 'cowork'];
  S.art = (kind, theme, cls) => `<svg class="art ${cls || ''}" viewBox="0 0 400 260" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Illustration: ${S.esc(kind)}">${scenes[kind](theme, S.hash(kind + theme.join('')) % 9999)}</svg>`;
  S.gallery = (p) => ['facade', 'dorm', 'lounge', 'rooftop'].map((k) => ({ kind: k, label: { facade: 'Entrance', dorm: 'Dorm', lounge: 'Common lounge', rooftop: 'Rooftop' }[k] }));
  S.cover = (p) => S.art(p.id === 'kochi' || p.id === 'varkala' ? 'cowork' : order[S.hash(p.id) % 4], p.theme);
})(window.SOC);
