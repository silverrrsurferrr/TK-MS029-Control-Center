// TK-MS029 illustration (drawn here as SVG) with clickable numbered labels.
// Coordinates are in a 408 x 515 box, the same frame the hotspots use.
window.MouseArt = (function () {
  const W = 408, H = 515;
  const buttons = [
    {id: 'L',   n: '1',  label: 'Left button',               box: [8, 92],    dot: [158, 128]},
    {id: 'R',   n: '2',  label: 'Right button',              box: [378, 62],  dot: [292, 122]},
    {id: 'M',   n: '3',  label: 'Wheel click',               box: [378, 140], dot: [222, 126]},
    {id: 'V1',  n: '4',  label: 'Wheel up',                  box: [378, 104], dot: [222, 100]},
    {id: 'V2',  n: '5',  label: 'Wheel down',                box: [378, 176], dot: [222, 152]},
    {id: 'DPI', n: '6',  label: 'DPI button',                box: [378, 212], dot: [222, 189]},
    {id: 'W1',  n: '7',  label: 'Thumb wheel: scroll left',  box: [8, 160],   dot: [114, 200]},
    {id: 'W2',  n: '8',  label: 'Thumb wheel: scroll right', box: [8, 206],   dot: [114, 226]},
    {id: 'S1',  n: '9',  label: 'Forward button (front)',    box: [8, 256],   dot: [84, 272]},
    {id: 'S2',  n: '10', label: 'Back button (rear)',        box: [8, 312],   dot: [80, 318]},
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
    <stop offset="0" stop-color="#3a3e45"/><stop offset=".45" stop-color="#202328"/><stop offset="1" stop-color="#0f1013"/></linearGradient>
  <linearGradient id="mtop" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#454a52"/><stop offset="1" stop-color="#25282d"/></linearGradient>
  <linearGradient id="mthumb" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#6a7078"/><stop offset=".35" stop-color="#3b3f46"/><stop offset="1" stop-color="#1c1e22"/></linearGradient>
  <linearGradient id="mwheel" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#6f757e"/><stop offset=".5" stop-color="#d7dbe0"/><stop offset="1" stop-color="#5d636b"/></linearGradient>
  <linearGradient id="mwheelh" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#5d636b"/><stop offset=".5" stop-color="#c9ced4"/><stop offset="1" stop-color="#4c5158"/></linearGradient>
  <radialGradient id="msheen" cx=".38" cy=".22" r=".6">
    <stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
  <filter id="mshadow" x="-20%" y="-10%" width="140%" height="130%"><feGaussianBlur stdDeviation="9"/></filter>
</defs>
<ellipse cx="206" cy="492" rx="140" ry="14" fill="#000" opacity=".55" filter="url(#mshadow)"/>
<!-- body (matte black, shape after TECKNET's product photos) -->
<path d="M220 35 C 262 35, 300 52, 317 87 C 332 120, 340 170, 344 237 C 348 280, 348 312, 346 340 C 343 380, 338 420, 326 448 C 314 474, 292 490, 265 490 C 238 490, 214 482, 190 474 C 150 466, 108 460, 85 447 C 64 432, 54 404, 55 372 C 56 330, 58 290, 62 260 C 66 238, 84 226, 104 214 C 102 160, 98 110, 100 72 C 130 46, 178 35, 220 35 Z" fill="url(#mbody)"/>
<path d="M220 35 C 262 35, 300 52, 317 87 C 332 120, 340 170, 344 237 C 348 280, 348 312, 346 340 C 343 380, 338 420, 326 448 C 314 474, 292 490, 265 490 C 238 490, 214 482, 190 474 C 150 466, 108 460, 85 447 C 64 432, 54 404, 55 372 C 56 330, 58 290, 62 260 C 66 238, 84 226, 104 214 C 102 160, 98 110, 100 72 C 130 46, 178 35, 220 35 Z" fill="url(#msheen)"/>
<!-- thumb rest flare with its light rim -->
<path d="M104 214 C 84 226, 66 238, 62 260 C 58 290, 56 330, 55 372 C 54 404, 64 432, 85 447 C 108 460, 150 466, 190 474 C 150 440, 128 400, 118 350 C 110 300, 108 250, 104 214 Z" fill="url(#mthumb)"/>
<path d="M104 214 C 84 226, 66 238, 62 260 C 58 290, 56 330, 55 372 C 54 404, 64 432, 85 447" fill="none" stroke="#a3a9b1" stroke-width="2.5" stroke-linecap="round" opacity=".6"/>
<!-- button shells -->
<path d="M100 72 C 130 46, 178 35, 220 35 L 220 236 C 180 234, 140 226, 104 214 C 102 160, 98 110, 100 72 Z" fill="url(#mtop)" opacity=".92"/>
<path d="M224 35 C 264 36, 300 52, 317 87 C 332 120, 340 170, 342 206 C 300 212, 262 212, 224 208 Z" fill="url(#mtop)" opacity=".92"/>
<path d="M104 214 C 140 226, 180 234, 220 236 L 222 208 C 262 212, 300 212, 342 206" fill="none" stroke="#08090a" stroke-width="2.4"/>
<path d="M222 37 L 222 208" stroke="#08090a" stroke-width="3"/>
<path d="M212 36 L 222 52 L 232 36" fill="#0e0f11"/>
<!-- scroll wheel -->
<rect x="208" y="86" width="28" height="80" rx="12" fill="#08090a"/>
<rect x="212" y="92" width="20" height="68" rx="9" fill="url(#mwheel)"/>
${Array.from({length: 12}, (_, i) => `<line x1="213" x2="231" y1="${97 + i * 5.3}" y2="${97 + i * 5.3}" stroke="#3c4148" stroke-width="1.2" opacity=".8"/>`).join('')}
<!-- DPI button -->
<rect x="212" y="176" width="20" height="26" rx="6" fill="#16181b" stroke="#08090a" stroke-width="1.6"/>
<!-- DPI level LEDs -->
${[0, 1, 2].map(i => `<rect x="${106 - i * 0.6}" y="${142 + i * 11}" width="5" height="7" rx="1.5" fill="#2f8cff" opacity=".95"/>`).join('')}
<!-- thumb wheel -->
<rect x="96" y="186" width="44" height="54" rx="12" fill="#08090a"/>
<rect x="101" y="191" width="34" height="44" rx="9" fill="url(#mwheelh)"/>
${Array.from({length: 9}, (_, i) => `<line y1="193" y2="233" x1="${104 + i * 3.6}" x2="${104 + i * 3.6}" stroke="#2c3036" stroke-width="1.3" opacity=".85"/>`).join('')}
<!-- thumb buttons (front = forward, rear = back) -->
<path d="M72 256 C 82 252, 96 254, 102 260 L 100 290 C 92 294, 80 294, 70 290 Z" fill="#1a1c20" stroke="#5b6068" stroke-width="1.4"/>
<path d="M68 302 C 78 298, 92 300, 98 306 L 96 336 C 88 340, 76 340, 66 336 Z" fill="#1a1c20" stroke="#5b6068" stroke-width="1.4"/>
<!-- brand mark -->
<text x="0" y="0" transform="translate(196 316) rotate(90)" font-family="Segoe UI" font-weight="700" font-size="14" letter-spacing="1.5" fill="#c9ced6" opacity=".7">TECKNET</text>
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
