/* Pairing page: connect the TK-MS029 over its 2.4 GHz receiver or Bluetooth.
   The mouse pairs from its own connection button underneath (there's no pairing
   command to send), so this page walks through the steps and watches live what
   happens: receiver plugged in, which link the mouse's input arrives on, and the
   Bluetooth pairings Windows has for it (pair_state in control_ui.py). */
'use strict';
window.Pair = (() => {
  let visible = false, timer = 0, P = null, mode = null, lastHtml = '', wasActive = null, btSeen = null;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));

  // The underside, front at the top, traced from photos of a real TK-MS029: front glide pad
  // under the charging port, the printed label strip down the middle (three channel lights,
  // the connection button, the sensor and the round ON/OFF switch), side and rear glide
  // pads, the serial sticker and the receiver slot. The thumb rest flares to the right
  // because the mouse is upside down.
  function under(ch) {
    const lit = {'2.4': 0, 'bt1': 1, 'bt2': 2}[ch] ?? 0;
    const lights = [0, 1, 2].map(i => `<circle cx="${232 + i * 22}" cy="172" r="5.5" class="pl ${i === lit ? 'on' : ''}"/>`).join('');
    const call = (y, x2, y2, t) => `<path d="M-6 ${y} H ${x2 < 120 ? x2 - 10 : 120} L ${x2} ${y2}" class="pcl"/>
      <circle cx="${x2}" cy="${y2}" r="3" class="pcd"/><text x="-12" y="${y + 6}" text-anchor="end" class="plt">${t}</text>`;
    return `<svg class="punder" viewBox="-190 10 640 560" aria-label="Underside of the TK-MS029">
      <defs><radialGradient id="pug" cx=".45" cy=".4" r=".7"><stop offset="0" stop-color="#26282d"/><stop offset="1" stop-color="#111215"/></radialGradient></defs>
      <path class="pbody" d="M160 45 C 205 24 318 22 352 46 C 372 72 372 140 376 196 C 380 236 418 262 434 312
        C 448 362 440 430 412 478 C 384 526 330 552 262 550 C 200 548 148 532 104 514 C 66 498 50 460 50 404
        C 50 340 60 260 78 190 C 92 130 118 74 160 45 Z"/>
      <path class="pedge" d="M376 196 C 380 236 418 262 434 312 C 448 362 440 430 412 478"/>
      <rect x="236" y="22" width="40" height="12" rx="4" class="pport"/>
      <path class="ppad" d="M170 58 C 215 44 312 42 344 58 C 350 74 350 96 344 108 C 300 116 220 116 172 108 C 164 92 164 72 170 58 Z"/>
      <rect x="80" y="276" width="42" height="124" rx="12" class="ppad"/>
      <rect x="350" y="300" width="44" height="140" rx="12" class="ppad"/>
      <rect x="186" y="140" width="108" height="276" rx="8" class="plabel"/>
      ${[0, 1, 2, 3, 4, 5, 6, 7].map(i => `<rect x="${i % 2 ? 268 : 194}" y="${150 + i * 32}" width="${i % 3 ? 18 : 12}" height="3" rx="1.5" class="ptxt"/>`).join('')}
      ${lights}
      <rect x="228" y="182" width="8" height="10" rx="1.5" class="pico"/><text x="254" y="191" text-anchor="middle" class="plt s ico">ᛒ1</text><text x="276" y="191" text-anchor="middle" class="plt s ico">ᛒ2</text>
      <text x="232" y="160" text-anchor="middle" class="plt s">2.4G</text><text x="254" y="160" text-anchor="middle" class="plt s">BT1</text><text x="276" y="160" text-anchor="middle" class="plt s">BT2</text>
      <circle cx="244" cy="218" r="13" class="pbtn"/><circle cx="244" cy="218" r="13" class="pbtn-ring"/>
      <text x="270" y="256" class="pmark">FC</text>
      <rect x="226" y="278" width="24" height="40" rx="5" class="psens"/><rect x="231" y="288" width="14" height="20" rx="3" class="psens-l"/>
      <text x="224" y="350" class="pmark">CE</text>
      <circle cx="232" cy="384" r="14" class="psw"/><rect x="226" y="372" width="12" height="12" rx="3" class="psw-k"/>
      <text x="212" y="376" text-anchor="end" class="plt s l">ON</text><text x="212" y="398" text-anchor="end" class="plt s">OFF</text>
      <ellipse cx="318" cy="362" rx="34" ry="21" class="pstk"/>
      <rect x="158" y="428" width="104" height="44" rx="9" class="pslot"/><rect x="172" y="440" width="76" height="20" rx="4" class="prx"/>
      <path class="ppad" d="M166 484 C 200 478 236 478 270 484 C 270 508 246 528 218 528 C 190 528 166 508 166 484 Z"/>
      ${call(34, 236, 28, 'Charging port')}
      ${call(172, 226, 172, 'Channel lights')}
      ${call(220, 231, 218, 'Connection button')}
      ${call(386, 198, 386, 'ON / OFF switch')}
      ${call(450, 158, 450, 'Receiver slot')}
    </svg>`;
  }

  function html() {
    return `
      <div class="grid">
        <div class="card s8" id="pcard">
          <div class="row between"><h2>Connect your mouse</h2>
            <div class="seg pmode" id="pmode"><div class="thumb"></div>
              <button data-v="2.4">2.4 GHz receiver</button><button data-v="bt">Bluetooth</button></div></div>
          <div id="pbody"></div>
        </div>
        <div class="card s4">
          <h2>Connection</h2>
          <div class="plink" id="plink"></div>
          <div class="pnote">
            <b>Three channels, one button</b>
            The TK-MS029 remembers three connections: the 2.4 GHz receiver, BT1 and BT2. Press the connection button underneath to move between them; the light next to it shows which one is on.
          </div>
        </div>
      </div>`;
  }

  const row = (k, v, cls = '') => `<div class="ckv"><span>${k}</span><b class="${cls}">${v}</b></div>`;
  function ago(s) { return s < 60 ? Math.round(s) + ' s ago' : s < 3600 ? Math.round(s / 60) + ' min ago' : 'over an hour ago'; }

  function renderLink() {
    const box = document.getElementById('plink'); if (!box || !P) return;
    const mouse = P.active ? [`Active · ${esc(P.link || '')}`, 'good']
      : P.last_seen != null ? [`Last moved ${ago(P.last_seen)}`, ''] : ['Not seen yet', 'bad'];
    const bt = P.bt == null ? 'Checking…'
      : P.bt.length ? P.bt.map(d => `${esc(d.name.replace(/^.*?(BT\d)$/i, '$1'))} <small class="${d.connected ? 'good' : ''}">${d.connected ? 'connected' : 'paired'}</small>`).join('<br>')
      : 'None';
    const onBt = P.link === 'Bluetooth' && P.active || (P.bt || []).some(d => d.connected);
    box.innerHTML =
      row('Receiver', P.receiver ? `Plugged in <small>${esc(P.receiver_pid || '')}</small>` : onBt ? 'Not needed <small>on Bluetooth</small>' : 'Not found', P.receiver ? 'good' : onBt ? '' : 'bad') +
      row('Mouse', mouse[0], mouse[1]) +
      row('Bluetooth', bt) +
      row('Battery', P.battery != null ? P.battery + '%' : (P.link === 'Bluetooth' ? '–' : 'Charge lights on the mouse'));
  }

  // A step: done (✓), now (highlighted) or waiting.
  const step = (state, title, text) => `<li class="${state}"><strong>${title}</strong>${text}</li>`;

  function live(want) {
    const ok = P && P.active && (want === '2.4' ? P.link === '2.4 GHz' : P.link === 'Bluetooth');
    const other = P && P.active && !ok;
    if (ok) return `<div class="plive2 good"><div class="pbig good">✓</div><div><h3>Connected over ${want === '2.4' ? '2.4 GHz' : 'Bluetooth'}</h3>
      <p>The app sees the TK-MS029 moving${want === 'bt' && P.bt && P.bt.find(d => d.connected) ? ` as <b>${esc(P.bt.find(d => d.connected).name)}</b>` : ''}. Your buttons and profiles work on this connection.</p></div></div>`;
    return `<div class="plive2"><div class="pdot ${other ? 'warn' : ''}"><i></i></div><div><h3>${other ? `It's on ${esc(P.link)} right now` : 'Move the mouse to check'}</h3>
      <p>${other ? `Press the connection button underneath until the ${want === '2.4' ? '2.4G' : 'BT1 or BT2'} light is on.`
        : 'This turns green the moment the app sees the mouse move on this connection.'}</p></div></div>`;
  }

  function body24() {
    const rx = P && P.receiver, on = P && P.active && P.link === '2.4 GHz';
    return `
      <div class="pflow">
        <div class="pmouse-wrap">${under('2.4')}</div>
        <ol class="pslist">
          ${step(rx ? 'ok' : 'now', 'Plug in the receiver', rx ? `<span class="pgood">Receiver found</span>` :
            `It's stored in the slot underneath the mouse. Plug it into a USB port near where you use the mouse; this page notices it straight away.`)}
          ${step(on ? 'ok' : rx ? 'now' : '', 'Switch the mouse on', `Slide the <b>ON / OFF</b> switch underneath to ON.`)}
          ${step(on ? 'ok' : rx ? 'now' : '', 'Choose the 2.4G channel', `Press the <b>connection button</b> underneath until the <b>2.4G</b> light is on. The receiver comes paired with the mouse, so it connects by itself.`)}
        </ol>
      </div>
      ${live('2.4')}
      ${on || !P || P.last_seen == null || P.last_seen < 30 ? '' : tips24()}`;
  }

  function bodyBt() {
    const paired = P && P.bt && P.bt.length, conn = P && P.active && P.link === 'Bluetooth';
    return `
      <div class="pflow">
        <div class="pmouse-wrap">${under('bt1')}</div>
        <ol class="pslist">
          ${step(conn ? 'ok' : 'now', 'Pick BT1 or BT2', `With the mouse switched on, press the <b>connection button</b> underneath until the <b>BT1</b> or <b>BT2</b> light is on. Use a free channel to keep your other pairings.`)}
          ${step(conn ? 'ok' : '', 'Put it in pairing mode', `<b>Hold</b> the connection button for <b>3–5 seconds</b>, until the light blinks quickly.`)}
          ${step(conn || paired ? 'ok' : '', 'Add it in Windows', `In Bluetooth settings choose <b>Add device → Bluetooth</b>, then pick <b>TK-MS029 BT1</b> (or BT2).
            <div><button class="btn sm ghost" id="pbtgo">Open Bluetooth settings</button></div>`)}
        </ol>
      </div>
      ${live('bt')}
      ${conn ? '' : tipsBt()}`;
  }

  const tips24 = () => `<details class="ptroub"><summary>Not connecting?</summary><ul class="ptips">
      <li>Charge the mouse for a few minutes over USB-C; the side lights show the charge.</li>
      <li>Check the light underneath: it must be on <b>2.4G</b>, not BT1 or BT2.</li>
      <li>Plug the receiver into a port facing you, or use a USB extension cable: USB 3 ports, Wi-Fi routers and metal desks can block the signal.</li>
      <li>Switch the mouse off and on again.</li></ul></details>`;
  const tipsBt = () => `<details class="ptroub"><summary>Not connecting?</summary><ul class="ptips">
      <li>If Windows already lists <b>TK-MS029 BT1/BT2</b> but it won't connect, remove it in Bluetooth settings and pair it again.</li>
      <li>Pairing mode only lasts a short while: hold the connection button again and add it in Windows straight away.</li>
      <li>Each channel pairs with one device. To keep a phone or tablet on BT1, use BT2 for this PC.</li>
      <li>Charge the mouse and keep it within a few metres of the PC.</li></ul></details>`;

  function render(force) {
    renderLink();
    if (!mode) mode = P && P.link === 'Bluetooth' ? 'bt' : '2.4';
    const seg = document.getElementById('pmode');
    if (seg && window.segMark) segMark(seg, mode);
    const b = document.getElementById('pbody'); if (!b) return;
    const h = mode === 'bt' ? bodyBt() : body24();
    if (force || h !== lastHtml) {
      const open = !!b.querySelector('details[open]');
      b.innerHTML = lastHtml = h;
      if (open) b.querySelector('details')?.setAttribute('open', '');
      const go = document.getElementById('pbtgo'); if (go) go.onclick = () => api.open_bt_settings();
    }
    // toasts on changes while the page is open
    const act = !!(P && P.active);
    if (wasActive === false && act) toast(`Mouse connected over ${P.link}`);
    wasActive = act;
    if (P && P.bt) {
      const names = P.bt.map(d => d.name);
      if (btSeen) names.filter(n => !btSeen.includes(n)).forEach(n => toast(`${n} paired with Windows`));
      btSeen = names;
    }
    document.getElementById('pcard')?.classList.toggle('calrun', !act);
  }

  async function tick() { try { P = await api.pair_state(); render(); } catch (e) { /* window closing */ } }
  function loop() { if (!visible) return; tick().finally(() => { if (visible) timer = setTimeout(loop, 500); }); }

  function show() {
    const page = document.getElementById('page-pair');
    if (!page.dataset.built) {
      page.innerHTML = html(); page.dataset.built = '1';
      document.querySelectorAll('#pmode button').forEach(b => b.onclick = () => { mode = b.dataset.v; render(true); });
    }
    visible = true; lastHtml = ''; wasActive = null;
    clearTimeout(timer); loop();
  }
  function hide() { visible = false; clearTimeout(timer); }

  return {show, hide};
})();
