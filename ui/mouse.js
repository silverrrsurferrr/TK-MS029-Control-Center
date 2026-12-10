// TK-MS029 illustration (drawn here as SVG) with clickable numbered labels.
// Coordinates are in a 408 x 515 box, the same frame the hotspots use.
window.MouseArt = (function () {
  const W = 408, H = 515;
  const buttons = [
    {id: 'L',   n: '1',  label: 'Left button',            box: [28, 96],   dot: [150, 120]},
    {id: 'R',   n: '2',  label: 'Right button',           box: [358, 96],  dot: [262, 120]},
    {id: 'M',   n: '3',  label: 'Wheel click',            box: [28, 150],  dot: [204, 128]},
    {id: 'V1',  n: '4',  label: 'Wheel up',               box: [358, 146], dot: [207, 104]},
    {id: 'V2',  n: '5',  label: 'Wheel down',             box: [384, 146], dot: [207, 150]},
    {id: 'DPI', n: '6',  label: 'DPI button',             box: [358, 202], dot: [204, 204]},
    {id: 'W1',  n: '7',  label: 'Thumb wheel: scroll left',  box: [10, 250], dot: [93, 268]},
    {id: 'W2',  n: '8',  label: 'Thumb wheel: scroll right', box: [36, 250], dot: [93, 274]},
    {id: 'S1',  n: '9',  label: 'Forward button',         box: [10, 316],  dot: [96, 322]},
    {id: 'S2',  n: '10', label: 'Back button',            box: [10, 376],  dot: [104, 376]},
  ];
  const pct = (v, t) => (v / t * 100).toFixed(3) + '%';

  function svg(labels) {
    const lab = labels ? buttons.map(b => {
      const bx = b.box[0], by = b.box[1], cx = bx + 11, cy = by + 11;
      const toRight = b.dot[0] > cx;
      const lx = toRight ? bx + 22 : bx;
      return `<line x1="${toRight ? lx : lx}" y1="${cy}" x2="${b.dot[0]}" y2="${b.dot[1]}" stroke="#ff3b3b" stroke-opacity=".75" stroke-width="1.1"/>
        <circle cx="${b.dot[0]}" cy="${b.dot[1]}" r="2.6" fill="none" stroke="#ff3b3b" stroke-width="1.3"/>
        <rect x="${bx}" y="${by}" width="22" height="22" rx="3" fill="#e81d1d"/>
        <text x="${cx}" y="${cy + 5}" text-anchor="middle" font-family="Segoe UI" font-weight="700" font-size="${b.n.length > 1 ? 11.5 : 14}" fill="#fff">${b.n}</text>`;
    }).join('') : '';
    return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" aria-label="TK-MS029">
<defs>
  <linearGradient id="mbody" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#4a4f57"/><stop offset=".45" stop-color="#2b2f35"/><stop offset="1" stop-color="#15171a"/></linearGradient>
  <linearGradient id="mtop" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#5a6069"/><stop offset="1" stop-color="#30343a"/></linearGradient>
  <linearGradient id="mthumb" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#121417"/><stop offset="1" stop-color="#2a2e34"/></linearGradient>
  <linearGradient id="mwheel" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#6f757e"/><stop offset=".5" stop-color="#d7dbe0"/><stop offset="1" stop-color="#5d636b"/></linearGradient>
  <radialGradient id="msheen" cx=".38" cy=".22" r=".6">
    <stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
  <filter id="mshadow" x="-20%" y="-10%" width="140%" height="130%"><feGaussianBlur stdDeviation="9"/></filter>
</defs>
<ellipse cx="214" cy="488" rx="120" ry="14" fill="#000" opacity=".55" filter="url(#mshadow)"/>
<!-- thumb rest / left flank -->
<path d="M118 220 C 84 236, 70 268, 72 312 C 74 360, 86 402, 112 430 L 150 300 Z" fill="url(#mthumb)"/>
<!-- body -->
<path d="M204 44 C 270 44, 312 78, 318 150 C 324 230, 318 330, 300 400 C 284 456, 246 484, 204 484
         C 160 484, 126 458, 112 420 C 98 380, 96 320, 104 260 C 112 196, 120 120, 140 84 C 156 58, 178 44, 204 44 Z" fill="url(#mbody)"/>
<path d="M204 44 C 270 44, 312 78, 318 150 C 324 230, 318 330, 300 400 C 284 456, 246 484, 204 484
         C 160 484, 126 458, 112 420 C 98 380, 96 320, 104 260 C 112 196, 120 120, 140 84 C 156 58, 178 44, 204 44 Z" fill="url(#msheen)"/>
<!-- button split and top shell -->
<path d="M140 84 C 156 58, 178 44, 204 44 C 270 44, 312 78, 318 150 L 316 200 C 280 214, 240 220, 204 220 C 170 220, 140 214, 116 204 C 120 160, 126 112, 140 84 Z" fill="url(#mtop)" opacity=".9"/>
<path d="M116 204 C 140 214, 170 220, 204 220 C 240 220, 280 214, 316 200" fill="none" stroke="#0c0d0f" stroke-width="2.2"/>
<path d="M204 46 L 204 220" stroke="#0c0d0f" stroke-width="2.4"/>
<!-- wheel well + wheel -->
<rect x="192" y="88" width="24" height="76" rx="11" fill="#0b0c0e"/>
<rect x="196" y="94" width="16" height="64" rx="8" fill="url(#mwheel)"/>
${Array.from({length: 11}, (_, i) => `<line x1="197" x2="211" y1="${99 + i * 5.4}" y2="${99 + i * 5.4}" stroke="#3c4148" stroke-width="1.2" opacity=".8"/>`).join('')}
<!-- DPI button -->
<rect x="194" y="190" width="20" height="28" rx="7" fill="#17191c" stroke="#0a0b0c" stroke-width="1.5"/>
<rect x="198" y="196" width="12" height="3" rx="1.5" fill="#3df2a3" opacity=".85"/>
<!-- thumb wheel -->
<rect x="82" y="240" width="22" height="62" rx="9" fill="#0b0c0e" transform="rotate(-8 93 271)"/>
<rect x="86" y="246" width="14" height="50" rx="7" fill="url(#mwheel)" transform="rotate(-8 93 271)"/>
${Array.from({length: 8}, (_, i) => `<line x1="87" x2="99" y1="${251 + i * 5.6}" y2="${251 + i * 5.6}" stroke="#3c4148" stroke-width="1.1" opacity=".8" transform="rotate(-8 93 271)"/>`).join('')}
<!-- side buttons -->
<path d="M86 310 C 92 306, 104 306, 112 310 L 110 342 C 102 346, 92 346, 86 342 Z" fill="#202328" stroke="#0a0b0c" stroke-width="1.5"/>
<path d="M90 352 C 98 348, 112 348, 120 352 L 118 392 C 110 396, 98 396, 92 392 Z" fill="#202328" stroke="#0a0b0c" stroke-width="1.5"/>
<!-- brand mark -->
<text x="214" y="404" text-anchor="middle" font-family="Segoe UI" font-weight="600" font-size="13" letter-spacing="3" fill="#8b929c" opacity=".55">TECKNET</text>
${lab}
</svg>`;
  }

  function html(opts) {
    opts = opts || {};
    let hot = '';
    if (opts.hotspots) {
      hot = buttons.map(b => `
        <span class="mdot" data-dot="${b.id}" style="left:${pct(b.dot[0], W)};top:${pct(b.dot[1], H)}"></span>
        <button class="mhot" data-b="${b.id}" title="${b.label}"
          style="left:${pct(b.box[0] - 3, W)};top:${pct(b.box[1] - 3, H)};width:${pct(28, W)};height:${pct(28, H)}"></button>`).join('');
    }
    return `<div class="mpic ${opts.cls || ''}">${svg(!opts.clean)}${hot}</div>`;
  }
  return {html, buttons, W, H};
})();
