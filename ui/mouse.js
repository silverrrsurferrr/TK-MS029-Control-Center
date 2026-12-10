// TK-MS029 picture (TECKNET product photo) with clickable numbered labels.
// Coordinates are in a 520 x 515 box, the same frame the hotspots use.
window.MouseArt = (function () {
  // TECKNET's product photo (ui/assets/mouse.png) inside a 520 x 515 frame,
  // with room either side for the numbered labels.
  const W = 520, H = 515;
  const IMG = {x: 59, y: 12, w: 402, h: 490};
  // Thumb wheel, measured on the real mouse: rolling it forward (toward the
  // scroll wheel) sends scroll right, rolling it back sends scroll left.
  const buttons = [
    {id: 'L',   n: '1',  label: 'Left button',                         box: [60, 70],   dot: [241, 126]},
    {id: 'R',   n: '2',  label: 'Right button',                        box: [490, 64],  dot: [352, 126]},
    {id: 'M',   n: '3',  label: 'Wheel click',                         box: [490, 132], dot: [295, 108]},
    {id: 'V1',  n: '4',  label: 'Wheel up',                            box: [490, 98],  dot: [295, 90]},
    {id: 'V2',  n: '5',  label: 'Wheel down',                          box: [490, 166], dot: [295, 128]},
    {id: 'DPI', n: '6',  label: 'DPI button',                          box: [490, 200], dot: [312, 189]},
    {id: 'W1',  n: '7',  label: 'Thumb wheel back: scroll left',       box: [238, 294], dot: [226, 258]},
    {id: 'W2',  n: '8',  label: 'Thumb wheel forward: scroll right',   box: [126, 126], dot: [219, 209]},
    {id: 'S1',  n: '9',  label: 'Forward button (front)',              box: [60, 206],  dot: [184, 217]},
    {id: 'S2',  n: '10', label: 'Back button (rear)',                  box: [60, 253],  dot: [197, 264]},
  ];
  const pct = (v, t) => (v / t * 100).toFixed(3) + '%';

  function svg(labels) {
    const lab = labels ? buttons.map(b => {
      const bx = b.box[0], by = b.box[1], cx = bx + 11, cy = by + 11;
      // leave the box from the side (or top/bottom) that faces the dot
      const dx = b.dot[0] - cx, dy = b.dot[1] - cy;
      const [lx, ly] = Math.abs(dx) > Math.abs(dy) * 1.5 ? [dx > 0 ? bx + 22 : bx, cy] : [cx, dy > 0 ? by + 22 : by];
      return `<line x1="${lx}" y1="${ly}" x2="${b.dot[0]}" y2="${b.dot[1]}" stroke="#ff3b3b" stroke-opacity=".85" stroke-width="1.2"/>
        <circle cx="${b.dot[0]}" cy="${b.dot[1]}" r="2.8" fill="none" stroke="#ff3b3b" stroke-width="1.4"/>
        <rect x="${bx}" y="${by}" width="22" height="22" rx="3" fill="#e81d1d"/>
        <text x="${cx}" y="${cy + 5}" text-anchor="middle" font-family="Segoe UI" font-weight="700" font-size="${b.n.length > 1 ? 11.5 : 14}" fill="#fff">${b.n}</text>`;
    }).join('') : '';
    const v = labels ? `0 0 ${W} ${H}` : `${IMG.x} ${IMG.y} ${IMG.w} ${IMG.h}`;
    return `<svg viewBox="${v}" xmlns="http://www.w3.org/2000/svg" aria-label="TK-MS029">
<image href="assets/mouse.png" x="${IMG.x}" y="${IMG.y}" width="${IMG.w}" height="${IMG.h}"/>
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
