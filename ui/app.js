'use strict';
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
let api = null, S = null, draft = null, saved = '', selStage = 0, selBtn = null, testing = false;
const hist = [];
const PAGES = {
  perf: ['Performance', 'Sensitivity, speed stages and status'],
  cust: ['Customize', 'Choose what each button does'],
  mac: ['Macros', 'Record and edit keystroke and click sequences'],
  ptr: ['Pointer & Scroll', 'Windows cursor and scrolling behaviour'],
  cal: ['Calibration', 'Measure and tune your sensor, surface, buttons and aim'],
  prof: ['Profiles', 'Save setups and switch per app'],
  pair: ['Pairing', 'Connect the mouse over its receiver or Bluetooth'],
  test: ['Polling Test', 'Measure what the TK-MS029 really sends'],
  diag: ['Device Info', 'Receiver, connection and remapping details'],
  set: ['Settings', 'Background, startup and notifications'],
};

/* ------------------------------------------------------------- utils */
function toast(msg, kind = 'ok', ms = 3800) {
  const t = document.createElement('div');
  t.className = 'toast ' + kind;
  t.innerHTML = `<span class="ti">${kind === 'ok' ? '✓' : kind === 'err' ? '⚠' : 'ℹ'}</span><span>${msg}</span>`;
  $('#toasts').appendChild(t);
  setTimeout(() => { t.style.transition = 'opacity .3s'; t.style.opacity = 0; setTimeout(() => t.remove(), 300); }, ms);
}
const clone = o => JSON.parse(JSON.stringify(o));
function setDirty() {
  const d = JSON.stringify(draft) !== saved;
  $('#dirty').classList.toggle('show', d);
  $('.applywrap') && $('.applywrap').classList.toggle('dirty-on', d);
  if (draft) api.save_profile(draft);   // autosave locally; Apply sends to mouse
}
function fillRange(el) {
  const p = ((el.value - el.min) / (el.max - el.min)) * 100;
  el.style.setProperty('--p', p + '%');
}
function nearestIdx(list, v) {
  let b = 0;
  list.forEach((x, i) => { if (Math.abs(x - v) < Math.abs(list[b] - v)) b = i; });
  return b;
}

/* ------------------------------------------------------------- segmented control */
function seg(el, items, value, onPick) {
  el.querySelectorAll('button').forEach(b => b.remove());
  items.forEach(it => {
    const b = document.createElement('button');
    b.innerHTML = it.label + (it.sub ? `<small>${it.sub}</small>` : '');
    b.disabled = !!it.disabled;
    if (it.title) b.title = it.title;
    b.onclick = () => { onPick(it.value); };
    b.dataset.v = it.value;
    el.appendChild(b);
  });
  segMark(el, value);
}
function segMark(el, value) {
  const th = el.querySelector('.thumb');
  let on = null;
  el.querySelectorAll('button').forEach(b => { const m = String(b.dataset.v) === String(value); b.classList.toggle('on', m); if (m) on = b; });
  if (on) { th.style.left = on.offsetLeft + 'px'; th.style.width = on.offsetWidth + 'px'; th.style.opacity = 1; }
  else th.style.opacity = 0;
}

/* ------------------------------------------------------------- nav */
function go(page) {
  $$('#nav button').forEach(b => b.classList.toggle('active', b.dataset.page === page));
  $$('.page').forEach(p => p.classList.toggle('active', p.id === 'page-' + page));
  $('#ptitle').textContent = PAGES[page][0];
  $('#pdesc').textContent = PAGES[page][1];
  for (const el of [$('#ptitle'), $('#pdesc')]) { el.classList.remove('enter'); void el.offsetWidth; el.classList.add('enter'); }
  if (page === 'perf') requestAnimationFrame(() => { segMark($('#hwseg'), draft.hw_dpi); });
  if (page === 'ptr') loadOs();
  if (page === 'mac' && window.Macros) Macros.render();
  if (page === 'set' && window.Macros) Macros.renderSettings();
  if (page !== 'test' && testing) toggleTest();
  if (window.Calib) { if (page === 'cal') Calib.show(); else Calib.hide(); }
  if (window.Pair) { if (page === 'pair') Pair.show(); else Pair.hide(); }
}

/* ------------------------------------------------------------- header / device */
function ago(sec) { return sec == null ? '–' : sec < 3 ? 'just now' : sec < 90 ? Math.round(sec) + ' s ago' : Math.round(sec / 60) + ' min ago'; }
function renderDevice() {
  const st = S.status || {};
  const dot = $('#cdot');
  if (S.online) { dot.className = 'dot on'; $('#ctext').textContent = 'Connected'; }
  else if (S.receiver || S.bluetooth) { dot.className = 'dot warn'; $('#ctext').textContent = 'Idle'; }
  else { dot.className = 'dot bad'; $('#ctext').textContent = 'Not connected'; }
  const pill = dot.parentElement;                      // not connecting? one click to Pairing
  pill.classList.toggle('link', !S.online);
  pill.title = S.online ? '' : 'Mouse not connecting? Open Pairing';
  pill.onclick = S.online ? null : () => go('pair');
  $('#devsub').textContent = S.receiver || S.bluetooth || S.online ? `${st.link || '2.4 GHz'} · ${draft.hw_dpi} DPI` : 'Plug in the receiver or use Bluetooth';
  if (st.battery != null) {
    $('#battpill').style.display = '';
    $('#battbar').style.width = Math.max(4, Math.min(100, st.battery)) + '%';
    $('#battbar').style.background = st.battery < 20 ? 'var(--bad)' : st.battery < 40 ? 'var(--warn)' : 'var(--accent)';
    $('#batttext').textContent = `${st.battery}%`;
  } else $('#battpill').style.display = 'none';
  const b = $('#banner');
  const nRemap = Object.keys(remapTable(draft)).length;
  if (!S.receiver && !S.bluetooth && !S.online) { b.innerHTML = '⚠ Mouse not connected. Plug in the TK-MS029 USB receiver (or connect it over Bluetooth); it will be detected automatically.'; b.classList.add('show'); }
  else if (!S.service) { b.innerHTML = '⚠ The background service isn\'t running, so button changes are off. Close this window and start TK-MS029 Control Center again.'; b.classList.add('show'); }
  else if (S.settings && S.settings.remap === false && nRemap) { b.innerHTML = '⏸ Button remapping is paused. Turn it back on in Settings or from the tray icon.'; b.classList.add('show'); }
  else b.classList.remove('show');
  const remapTxt = !S.service ? 'Off (service not running)' : S.settings.remap === false ? 'Paused' :
    S.remap_on ? `On · ${S.remapped.length} changed` : 'Idle (nothing changed)';
  const kv = [
    ['Receiver', S.receiver ? 'Connected' : S.bluetooth ? 'Not needed (on Bluetooth)' : 'Not found'],
    ['Mouse', S.online ? `Active (${st.link || '2.4 GHz'})` : st.last_seen != null ? 'Idle · last used ' + ago(st.last_seen) : 'Move it to show activity'],
    ['DPI', `${draft.hw_dpi} (on the mouse)`],
    ['Report rate', 'Set by the mouse'],
    ['Button remapping', remapTxt],
    ['Battery', st.battery != null ? st.battery + '%' : 'Charge lights on the mouse'],
  ];
  $('#livekv').innerHTML = kv.map(([k, v]) => `<div>${k}</div><div>${v}</div>`).join('');
  const rs = S.remap_stats || {};
  $('#diagkv').innerHTML = [
    ['Model', 'TECKNET TK-MS029'],
    ['Receiver', S.receiver ? `Connected (${S.receiver_pid})` : S.bluetooth ? 'Not needed (on Bluetooth)' : 'Not found'],
    ['Connection', st.link || '–'],
    ['Last activity', ago(st.last_seen)],
    ['Built-in DPI', (S.hw_dpi_levels || []).join(' / ')],
    ['Receiver block', st.block ? `<code>${st.block}</code>` : '–'],
    ['Button remapping', remapTxt],
    ['Clicks handled', rs.tk_events != null ? `${rs.tk_events} from the TK-MS029 · ${rs.other_events} from other mice passed through` : '–'],
    ['Background service', S.service ? 'Running' : 'Not running'],
    ['Pointer speed (Windows)', S.os ? S.os.pointer_speed + ' of 20' : '–'],
  ].map(([k, v]) => `<div>${k}</div><div>${v}</div>`).join('');
  $('#diaglog').innerHTML = (S.log || []).slice().reverse().map(l =>
    `<div class="logline">${new Date(l.t * 1000).toLocaleTimeString()}  ${l.text}</div>`).join('') || '<div class="empty">Nothing yet.</div>';
}
function remapTable(p) {
  const out = {};
  for (let i = 0; i < p.buttons.length; i++) {
    if ((p.actions || {})[i]) out[i] = 'action';
    else if (p.buttons[i] !== S.default_buttons[i]) out[i] = p.buttons[i];
  }
  return out;
}

/* ------------------------------------------------------------- profiles menu */
function renderProfMenu() {
  $('#profname').textContent = S.active;
  const m = $('#profmenu');
  m.innerHTML = S.profiles.map(p => `<button data-p="${p}" class="${p === S.active ? 'cur' : ''}">${p === S.active ? '●' : '○'} ${p}</button>`).join('') +
    '<hr><button data-act="new">＋ New profile…</button><button data-act="manage">Manage profiles</button>';
  m.querySelectorAll('[data-p]').forEach(b => b.onclick = async () => { m.classList.remove('open'); await switchProfile(b.dataset.p); });
  m.querySelector('[data-act=new]').onclick = () => { m.classList.remove('open'); newProfile(); };
  m.querySelector('[data-act=manage]').onclick = () => { m.classList.remove('open'); go('prof'); };
}
async function switchProfile(name) {
  S = await api.select_profile(name);
  loadDraft(S.profile);
  renderAll();
  toast(`Loaded “${name}”. Press Apply to send it to the mouse.`, 'info');
}
async function newProfile() {
  const name = prompt('Name for the new profile (copies current settings):');
  if (!name) return;
  const r = await api.new_profile(name, true);
  if (r.error) return toast(r.error, 'err');
  S = r; loadDraft(S.profile); renderAll(); toast(`Created “${name}”.`);
}

function renderProfiles() {
  const pl = $('#plist');
  pl.innerHTML = '';
  S.profiles.forEach(name => {
    const isAct = name === S.active;
    const p = isAct ? draft : null;
    const c = document.createElement('div');
    c.className = 'pcard' + (isAct ? ' act' : '');
    const sm = (S.summaries || {})[name] || {};
    const nR = p ? Object.keys(remapTable(p)).length : sm.remapped;
    const spd = p ? (p.speed.apply ? p.speed.stages[p.speed.current].v : null) : sm.speed;
    const meta = `${nR ? nR + ' button' + (nR === 1 ? '' : 's') + ' changed' : 'Buttons as normal'}${spd ? ' · speed ' + spd : ''}`;
    const apps = p ? (p.apps || []) : (sm.apps || []);
    c.innerHTML = `<h4>${name} ${isAct ? '<span class="badge">ACTIVE</span>' : ''}${S.default_profile === name ? '<span class="badge" style="background:#2b3038;color:var(--fg2)">DEFAULT</span>' : ''}</h4>
      <div class="meta">${meta}</div>
      <div class="apps">${apps.map(a => `<span class="app-chip">${a}${isAct ? `<button data-rm="${a}" title="Unlink">×</button>` : ''}</span>`).join('')}${isAct ? '<button class="chip" data-addapp>＋ Link app</button>' : (apps.length ? '' : '<span class="noapps">No linked apps · click to load</span>')}</div>
      <div class="acts">
        <button class="btn sm" data-a="rename">Rename</button>
        <button class="btn sm" data-a="dup">Duplicate</button>
        <button class="btn sm danger" data-a="del">Delete</button>
      </div>`;
    c.onclick = e => { if (!e.target.closest('button') && !isAct) switchProfile(name); };
    c.querySelector('[data-a=rename]').onclick = async () => {
      const n = prompt('New name:', name); if (!n || n === name) return;
      const r = await api.rename_profile(name, n); if (r.error) return toast(r.error, 'err');
      S = r; loadDraft(S.profile); renderAll();
    };
    c.querySelector('[data-a=dup]').onclick = async () => {
      if (!isAct) S = await api.select_profile(name);
      const r = await api.new_profile(name + ' copy', true); if (r.error) return toast(r.error, 'err');
      S = r; loadDraft(S.profile); renderAll();
    };
    c.querySelector('[data-a=del]').onclick = async () => {
      if (!confirm(`Delete profile “${name}”?`)) return;
      const r = await api.delete_profile(name); if (r.error) return toast(r.error, 'err');
      S = r; loadDraft(S.profile); renderAll();
    };
    if (isAct) {
      c.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { draft.apps = draft.apps.filter(a => a !== b.dataset.rm); setDirty(); renderProfiles(); });
      c.querySelector('[data-addapp]').onclick = async () => {
        const exe = await api.pick_exe(); if (!exe) return;
        draft.apps = [...new Set([...(draft.apps || []), exe])]; setDirty(); renderProfiles();
        toast(`Linked ${exe} to “${name}”.`);
      };
    }
    pl.appendChild(c);
  });
  $('#autosw').checked = S.auto_switch;
  $('#defprof').innerHTML = S.profiles.map(p => `<option ${p === S.default_profile ? 'selected' : ''}>${p}</option>`).join('');
}

/* ------------------------------------------------------------- performance */
const mult = v => S.speed_mult[Math.max(1, Math.min(20, v)) - 1];
function effDpi(v) { const m = S.measured && S.measured.factor ? S.measured.factor : 1; return Math.round(draft.hw_dpi * m * mult(v) / 10) * 10; }
function renderRate() {   // DPI level the mouse is on (set with its DPI button)
  const items = (S.hw_dpi_levels || []).map(v => ({value: v, label: String(v), sub: v === 1600 ? 'Default' : ''}));
  seg($('#hwseg'), items, draft.hw_dpi, v => { draft.hw_dpi = v; segMark($('#hwseg'), v); setDirty(); renderStages(); renderHw(); renderDevice(); });
  renderHw();
}
function renderHw() {
  const m = S.measured;
  const kv = [['On the mouse', draft.hw_dpi + ' DPI']];
  if (m && m.real) {
    const dev = m.set ? Math.round((m.real - m.set) / m.set * 1000) / 10 : null;
    kv.push(['Measured', `${m.real} DPI${dev != null ? ` (${dev > 0 ? '+' : ''}${dev}% at ${m.set})` : ''}`]);
  } else kv.push(['Measured', 'Not yet · use Calibration']);
  $('#hwkv').innerHTML = kv.map(([k, v]) => `<div>${k}</div><div>${v}</div>`).join('');
}
function renderLod() {   // precision speed
  const r = $('#prec_r');
  r.value = draft.precision;
  const show = () => { $('#prec_v').textContent = `${draft.precision} (×${mult(draft.precision)} · ≈ ${effDpi(draft.precision)} DPI)`; fillRange(r); };
  $('#prec_ticks').innerHTML = [1, 5, 10, 15, 20].map(v => `<span>${v}</span>`).join('');
  r.oninput = () => { draft.precision = +r.value; show(); setDirty(); };
  show();
}
function renderStages() {
  const d = draft.speed;
  if (selStage >= d.stages.length) selStage = d.stages.length - 1;
  $('#spon').checked = !!d.apply;
  $('#stages').innerHTML = d.stages.map((s, i) => `
    <div class="stage ${i === selStage ? 'sel' : ''} ${s.enabled ? '' : 'off'} ${i === d.current ? 'active' : ''}" data-i="${i}" style="--c:${s.color}">
      <div class="lv"><i style="background:${s.color}"></i>STAGE ${i + 1}<span class="cur">ACTIVE</span></div>
      <div class="val">${s.v}<small>× ${mult(s.v)}</small></div>
    </div>`).join('');
  $$('#stages .stage').forEach(el => el.onclick = () => { selStage = +el.dataset.i; renderStages(); });
  const s = d.stages[selStage];
  $('#bigdpi').innerHTML = `${s.v}<small>SPEED</small>`;
  $('#stageinfo').textContent = `Stage ${selStage + 1}${selStage === d.current ? ' · active' : ''}${s.enabled ? '' : ' · off'}`;
  const r = $('#dpix'), n = $('#dpixn');
  r.value = s.v; fillRange(r); n.value = s.v;
  $('#effdpi').innerHTML = `Pointer multiplier <b>×${mult(s.v)}</b> · feels like about <b>${effDpi(s.v)} DPI</b> with the mouse on ${draft.hw_dpi} DPI${S.measured && S.measured.factor ? ' (using your measured DPI)' : ''}. Windows default is speed 10 (×1).`;
  $('#togglestage').textContent = s.enabled ? 'Turn stage off' : 'Turn stage on';
  $('#setactive').disabled = selStage === d.current;
  $('#addstage').disabled = d.stages.length >= 7;
  $('#delstage').disabled = d.stages.length <= 1;
}
function setStageSpeed(v) {
  v = Math.max(1, Math.min(20, Math.round(+v || 10)));
  draft.speed.stages[selStage].v = v;
  renderStages(); setDirty();
}
const STAGE_COLORS = ['#ff4d4d', '#3ddc84', '#4d8dff', '#2fe0e0', '#ffd84d', '#ff4dff', '#ffffff'];
const PRESETS = {
  office: [8, 10, 12],
  fps: [4, 6, 8, 10],
  design: [3, 6, 10, 14],
  wide: [10, 14, 17, 20],
};

/* ------------------------------------------------------------- customize */
function renderCustomize() {
  const stage = $('#mousestage');
  if (!stage.dataset.built) {
    stage.innerHTML = MouseArt.html({hotspots: true, cls: 'big'});
    stage.dataset.built = 1;
    stage.addEventListener('click', e => { const h = e.target.closest('.mhot'); if (h) pickBtn(h.dataset.b); });
  }
  const slots = S.button_slots;
  const editable = id => { const sl = slots.find(x => x.phys === id); return sl && sl.slot != null; };
  stage.querySelectorAll('.mhot').forEach(h => {
    h.classList.toggle('locked', !editable(h.dataset.b));
    h.classList.toggle('sel', selBtn === h.dataset.b);
  });
  stage.querySelectorAll('.mdot').forEach(d => d.classList.toggle('sel', selBtn === d.dataset.dot));
  renderFuncs();
}
const HID = (() => {
  const m = {};
  'abcdefghijklmnopqrstuvwxyz'.split('').forEach((c, i) => m['Key' + c.toUpperCase()] = [0x04 + i, c.toUpperCase()]);
  '1234567890'.split('').forEach((c, i) => m['Digit' + c] = [0x1E + i, c]);
  for (let i = 1; i <= 12; i++) m['F' + i] = [0x39 + i, 'F' + i];
  Object.assign(m, {Enter: [0x28, 'Enter'], Escape: [0x29, 'Esc'], Backspace: [0x2A, 'Backspace'], Tab: [0x2B, 'Tab'],
    Space: [0x2C, 'Space'], Minus: [0x2D, '-'], Equal: [0x2E, '='], BracketLeft: [0x2F, '['], BracketRight: [0x30, ']'],
    Backslash: [0x31, '\\'], Semicolon: [0x33, ';'], Quote: [0x34, "'"], Backquote: [0x35, '`'], Comma: [0x36, ','],
    Period: [0x37, '.'], Slash: [0x38, '/'], PrintScreen: [0x46, 'PrtSc'], Insert: [0x49, 'Insert'], Home: [0x4A, 'Home'],
    PageUp: [0x4B, 'PgUp'], Delete: [0x4C, 'Delete'], End: [0x4D, 'End'], PageDown: [0x4E, 'PgDn'],
    ArrowRight: [0x4F, '→'], ArrowLeft: [0x50, '←'], ArrowDown: [0x51, '↓'], ArrowUp: [0x52, '↑']});
  const byCode = {}; Object.values(m).forEach(([c, n]) => byCode[c] = n);
  return {fromEvent: e => m[e.code], name: c => byCode[c] || ('Key 0x' + c.toString(16))};
})();
const MODN = [[1, 'Ctrl'], [2, 'Shift'], [4, 'Alt'], [8, 'Win']];
function codeLabel(code) {
  const rev = Object.fromEntries(Object.entries(S.button_funcs).map(([k, v]) => [v, k]));
  if (rev[code] !== undefined) return rev[code];
  const t = code >> 16, a = (code >> 8) & 0xFF, b = code & 0xFF;
  if (t === 0x70) return 'Shortcut: ' + [...MODN.filter(([bit]) => a & bit).map(([, n]) => n), HID.name(b)].join('+');
  if (t === 0x30) return `Rapid fire${b ? ' ×' + b : ' (while held)'}`;
  if (t === 0x50) return `Precision (hold) · speed ${a}`;
  return 'Custom';
}
function fnName(id) {
  const sl = S.button_slots.find(x => x.phys === id);
  if (!sl || sl.slot == null) return (sl && sl.fixed) || 'Fixed';
  const act = (draft.actions || {})[sl.slot];
  if (act && window.Macros) return Macros.actionLabel(act);
  return codeLabel(draft.buttons[sl.slot]);
}
function pickBtn(id) {
  const sl = S.button_slots.find(x => x.phys === id);
  if (!sl || sl.slot == null) { toast('The DPI button works inside the mouse (it changes its DPI) and never reaches the PC, so it can’t be remapped.', 'info'); return; }
  selBtn = selBtn === id ? null : id; renderCustomize();
}
function setBtnCode(code) {
  const sl = S.button_slots.find(x => x.phys === selBtn);
  const trial = draft.buttons.slice(); trial[sl.slot] = code;
  const acts = Object.assign({}, draft.actions || {}); delete acts[sl.slot];
  const effective = trial.map((c, i) => acts[i] ? -1 : c);
  if (!effective.includes(S.button_funcs['Left click'])) { toast('At least one button must stay Left click, or you couldn’t click anything.', 'err'); return false; }
  draft.buttons = trial; draft.actions = acts; setDirty(); renderCustomize(); return true;
}
function advancedHtml(cur) {
  const t = cur >> 16, a = (cur >> 8) & 0xFF, b = cur & 0xFF;
  const isC = t === 0x70, isF = t === 0x30 && cur !== S.button_funcs['Triple click'], isL = t === 0x50;
  const mods = isC ? a : 0, key = isC ? b : 0;
  const lockSp = isL ? a : 4;
  return `<div class="fgroup">Advanced</div>
    <div class="func ${isC ? 'on' : ''}" data-adv="combo"><span class="ic">⌨</span><span>Keyboard shortcut</span>${isC ? '<span class="chk">✓</span>' : ''}</div>
    ${isC ? `<div class="combo"><div class="mods">${MODN.map(([bit, n]) => `<label class="${mods & bit ? 'on' : ''}"><input type="checkbox" data-mod="${bit}" ${mods & bit ? 'checked' : ''}>${n}</label>`).join('')}</div>
      <div class="keybox"><div class="key" tabindex="0" id="keycap">${key ? HID.name(key) : 'Click, then press a key'}</div></div></div>` : ''}
    <div class="func ${isF ? 'on' : ''}" data-adv="fire"><span class="ic">⚡</span><span>Rapid fire</span>${isF ? '<span class="chk">✓</span>' : ''}</div>
    ${isF ? `<div class="combo"><div class="numrow">Delay between clicks (ms)<input class="num" type="number" min="5" max="255" id="fire_i" value="${a}"></div>
      <div class="numrow">Clicks per press (0 = while held)<input class="num" type="number" min="0" max="255" id="fire_n" value="${b}"></div></div>` : ''}
    <div class="func ${isL ? 'on' : ''}" data-adv="lock"><span class="ic">◎</span><span>Precision (hold to slow down)</span>${isL ? '<span class="chk">✓</span>' : ''}</div>
    ${isL ? `<div class="combo"><div class="numrow">Pointer speed while held<select class="num" id="lock_v">${Array.from({length: 20}, (_, i) => i + 1).map(v => `<option value="${v}" ${v === lockSp ? 'selected' : ''}>${v} (×${mult(v)})</option>`).join('')}</select></div></div>` : ''}`;
}
function bindAdvanced(box) {
  const cur = () => { const sl = S.button_slots.find(x => x.phys === selBtn); return draft.buttons[sl.slot]; };
  box.querySelectorAll('[data-adv]').forEach(el => el.onclick = () => {
    const k = el.dataset.adv, c = cur(), t = c >> 16;
    if (k === 'combo' && t !== 0x70) setBtnCode(0x700106);              // Ctrl+C to start
    if (k === 'fire' && (t !== 0x30 || c === S.button_funcs['Triple click'])) setBtnCode(0x303200);
    if (k === 'lock' && t !== 0x50) setBtnCode(0x500000 | ((draft.precision || 4) << 8));
  });
  box.querySelectorAll('[data-mod]').forEach(i => i.onchange = () => {
    const c = cur(); let m = (c >> 8) & 0xFF; m = i.checked ? m | +i.dataset.mod : m & ~+i.dataset.mod;
    setBtnCode(0x700000 | (m << 8) | (c & 0xFF));
  });
  const kc = box.querySelector('#keycap');
  if (kc) kc.onkeydown = e => {
    if (['Control', 'Shift', 'Alt', 'Meta'].includes(e.key)) return;
    e.preventDefault(); const h = HID.fromEvent(e);
    if (!h) { toast('That key can’t be used in a button shortcut yet.', 'info'); return; }
    const c = cur(); setBtnCode((c & 0xFFFF00) | h[0]);
  };
  const fi = box.querySelector('#fire_i'), fn = box.querySelector('#fire_n');
  if (fi) fi.onchange = fn.onchange = () => {
    const i = Math.max(5, Math.min(255, +fi.value || 50)), n = Math.max(0, Math.min(255, +fn.value || 0));
    setBtnCode(0x300000 | (i << 8) | n);
  };
  const lv = box.querySelector('#lock_v');
  if (lv) lv.onchange = () => setBtnCode(0x500000 | (+lv.value << 8));
}
const FUNC_ICONS = {
  'Left click': 'L', 'Right click': 'R', 'Middle click': 'M', 'Back': '←', 'Forward': '→',
  'Speed cycle': '⟳', 'Speed up': '+', 'Speed down': '−', 'Disabled': '⦸', 'Triple click': '3×', 'Double click': '2×',
  'Task view': '⧉', 'Alt + Tab': '⇥', 'Screenshot': '✂', 'Redo': 'Y',
  'Scroll up': '↑', 'Scroll down': '↓', 'Scroll left': '⇠', 'Scroll right': '⇢',
  'Play / Pause': '⏯', 'Next track': '⏭', 'Previous track': '⏮', 'Stop': '⏹', 'Mute': '🔇',
  'Volume up': '🔊', 'Volume down': '🔉', 'Media player': '♫', 'Mail': '✉', 'Calculator': '#', 'This PC': '🖥',
  'Show desktop': '▭', 'Close window': '✕', 'Minimize': '_', 'Maximize': '□', 'Run dialog': '▶',
  'Copy': 'C', 'Paste': 'V', 'Cut': 'X', 'Select all': 'A', 'Undo': 'Z', 'Save': 'S', 'New': 'N', 'Open': 'O', 'Print': 'P',
};
function renderFuncs() {
  const box = $('#funcs');
  const groups = S.button_groups || {'Mouse': Object.keys(S.button_funcs)};
  box.innerHTML = MouseArt.buttons.map(b => {
    const sl = S.button_slots.find(x => x.phys === b.id);
    const ed = sl && sl.slot != null;
    const open = selBtn === b.id;
    let opts = '';
    if (open) {
      const hasAct = !!(draft.actions || {})[sl.slot];
      const cur = hasAct ? -1 : draft.buttons[sl.slot];
      opts = '<div class="bopts">' + Object.entries(groups).map(([g, names]) =>
        `<div class="fgroup">${g}</div>` + names.map(n =>
          `<div class="func ${S.button_funcs[n] === cur ? 'on' : ''}" data-f="${n}"><span class="ic">${FUNC_ICONS[n] || '•'}</span><span>${n}</span>${S.button_funcs[n] === cur ? '<span class="chk">✓</span>' : ''}</div>`).join('')).join('')
        + advancedHtml(cur) + (window.Macros ? Macros.actionsHtml(sl.slot) : '') + '</div>';
    }
    return `<div class="brow ${open ? 'open' : ''} ${ed ? '' : 'lk'}" data-b="${b.id}">
      <span class="bnum">${b.n}</span>
      <span class="bname">${b.label}</span>
      <span class="bfn">${fnName(b.id)}</span>
      <span class="bchev">${ed ? (open ? '▴' : '▾') : '🔒'}</span>
    </div>${opts}`;
  }).join('');
  box.querySelectorAll('.brow').forEach(r => r.onclick = () => pickBtn(r.dataset.b));
  bindAdvanced(box);
  if (selBtn && window.Macros) { const sl = S.button_slots.find(x => x.phys === selBtn); Macros.bindActions(box, sl.slot); }
  box.querySelectorAll('.func[data-f]').forEach(f => f.onclick = () => setBtnCode(S.button_funcs[f.dataset.f]));
}

/* ------------------------------------------------------------- pointer */
async function loadOs() {
  const o = await api.set_os({});
  const bind = (id, val, fmt) => { const el = $(id); el.value = val; fillRange(el); $(id + '_v').textContent = fmt(val); };
  bind('#os_speed', o.pointer_speed, v => v);
  bind('#os_lines', o.scroll_lines, v => v);
  bind('#os_hs', o.hscroll_chars, v => v);
  bind('#os_dbl', o.double_click_ms, v => v + ' ms');
  $('#os_acc').checked = o.enhance_precision; $('#os_acc_t').textContent = o.enhance_precision ? 'On' : 'Off';
  $('#os_page').checked = o.scroll_page; $('#os_lines').disabled = o.scroll_page;
}
function osBind(id, key, fmt) {
  const el = $(id);
  el.oninput = () => { fillRange(el); $(id + '_v').textContent = fmt(+el.value); };
  el.onchange = async () => { await api.set_os({[key]: +el.value}); toast('Windows setting updated.'); };
}

/* ------------------------------------------------------------- test */
async function toggleTest() {
  testing = !testing;
  $('#rstart').textContent = testing ? 'Stop test' : 'Start test';
  if (testing) { hist.length = 0; await api.meter_start(); loopTest(); }
  else await api.meter_stop();
}
async function loopTest() {
  if (!testing) return;
  const r = await api.meter_read();
  $('#rnow').textContent = r.rate; $('#ravg').textContent = r.avg; $('#rpeak').textContent = r.peak;
  $('#rset').textContent = r.rate ? (r.tk ? 'TK-MS029' : 'Other') : '–';
  hist.push(r.rate); if (hist.length > 200) hist.shift();
  drawGraph();
  setTimeout(loopTest, 100);
}
function drawGraph() {
  const c = $('#graph'), dpr = window.devicePixelRatio || 1;
  const w = c.clientWidth, h = c.clientHeight;
  if (c.width !== w * dpr) { c.width = w * dpr; c.height = h * dpr; }
  const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
  const top = Math.max(1100, ...hist) * 1.08;
  g.font = '11px Segoe UI'; g.fillStyle = '#5c636e'; g.strokeStyle = '#1e2228'; g.lineWidth = 1;
  [125, 250, 500, 1000].forEach(v => { const y = h - (v / top) * h; g.beginPath(); g.moveTo(40, y); g.lineTo(w, y); g.stroke(); g.fillText(v, 4, y + 4); });
  if (hist.length < 2) return;
  const step = (w - 40) / 199;
  const grad = g.createLinearGradient(0, 0, 0, h); grad.addColorStop(0, 'rgba(61,242,163,.35)'); grad.addColorStop(1, 'rgba(61,242,163,0)');
  g.beginPath();
  hist.forEach((v, i) => { const x = 40 + i * step, y = h - (v / top) * h; i ? g.lineTo(x, y) : g.moveTo(x, y); });
  g.strokeStyle = '#3df2a3'; g.lineWidth = 2; g.shadowColor = 'rgba(61,242,163,.6)'; g.shadowBlur = 10; g.stroke(); g.shadowBlur = 0;
  g.lineTo(40 + (hist.length - 1) * step, h); g.lineTo(40, h); g.closePath(); g.fillStyle = grad; g.fill();
}

/* ------------------------------------------------------------- apply */
async function apply() {
  const btn = $('#apply');
  if (btn.disabled) return;
  btn.disabled = true; btn.classList.add('busy'); $('#applytxt').textContent = 'Applying…';
  let r;
  try { r = await api.apply(draft); }
  catch (e) { r = {ok: false, error: 'Could not apply: ' + ((e && e.message) || e)}; }
  r = r || {ok: false};
  btn.disabled = false; btn.classList.remove('busy'); $('#applytxt').textContent = 'Apply';
  if (r.ok) { saved = JSON.stringify(draft); setDirty(); btn.classList.remove('done'); void btn.offsetWidth; btn.classList.add('done'); toast('Applied: ' + r.done.join(', ') + '.'); }
  else if (r.pending) { saved = JSON.stringify(draft); setDirty(); toast(r.error, 'info', 6000); }
  else toast(r.error || 'Something went wrong.', 'err', 6000);
}

/* ------------------------------------------------------------- boot */
function loadDraft(p) {
  draft = clone(p);
  draft.actions = draft.actions || {};
  saved = JSON.stringify(draft);
  selStage = draft.speed.current;
  $('#dirty').classList.remove('show');
}
function renderAll() {
  renderDevice(); renderProfMenu(); renderRate(); renderLod(); renderStages(); renderProfiles(); renderCustomize();
}
async function refresh() {
  try {
    const n = await api.get_state();
    const maxChanged = !S || JSON.stringify(S.measured) !== JSON.stringify(n.measured);
    const switched = S && (n.rev !== S.rev || n.active !== S.active);
    S = n;
    if (switched) {                       // changed outside this window (tray menu, game profile)
      if (JSON.stringify(draft) === saved) { loadDraft(S.profile); renderAll(); if (window.Macros) Macros.render(); }
      else renderProfMenu();
    } else {
      renderDevice();
      if (maxChanged) { renderRate(); renderStages(); renderLod(); }
    }
  } catch (e) { /* ignore */ }
  // Only poll while the window is visible; minimized costs nothing.
  if (document.hidden) document.addEventListener('visibilitychange', refresh, {once: true});
  else setTimeout(refresh, 1200);
}
function wire() {
  $$('#nav button').forEach(b => b.onclick = () => go(b.dataset.page));
  $$('#nav button').forEach(b => { b.title = b.textContent.trim(); });   // names for the icon-only menu in narrow windows
  $('#wmin').onclick = () => api.win_min();
  $('#wclose').onclick = () => api.win_close();
  // Title bar: hand the drag to Windows so Snap, Snap Layouts and drag-to-restore work.
  $$('[data-drag]').forEach(el => {
    el.addEventListener('mousedown', e => { if (e.button === 0 && e.detail === 1) api.win_drag(); });
    el.addEventListener('dblclick', () => api.win_max());
  });
  $('#wmax').onclick = () => api.win_max();
  const syncMax = async () => document.body.classList.toggle('maxed', !!(api.win_is_max && await api.win_is_max()));
  let rt; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(syncMax, 120); });
  $('#apply').onclick = apply;
  document.addEventListener('keydown', e => { if (e.ctrlKey && e.key.toLowerCase() === 's') { e.preventDefault(); apply(); } });
  $('#profbtn').onclick = e => { e.stopPropagation(); $('#profmenu').classList.toggle('open'); };
  document.addEventListener('click', e => { if (!e.target.closest('.profsel')) $('#profmenu').classList.remove('open'); });
  // speed stages
  $('#spon').onchange = e => { draft.speed.apply = e.target.checked; setDirty(); };
  $('#dpix').oninput = e => { fillRange(e.target); setStageSpeed(e.target.value); };
  $('#dpixn').onchange = e => setStageSpeed(e.target.value);
  $('#setactive').onclick = () => { const s = draft.speed.stages[selStage]; s.enabled = true; draft.speed.current = selStage; renderStages(); setDirty(); };
  $('#togglestage').onclick = () => {
    const s = draft.speed.stages[selStage];
    if (s.enabled && draft.speed.stages.filter(x => x.enabled).length === 1) return toast('At least one stage must stay on.', 'err');
    if (s.enabled && selStage === draft.speed.current) return toast('Pick another active stage before turning this one off.', 'err');
    s.enabled = !s.enabled; renderStages(); setDirty();
  };
  $('#addstage').onclick = () => {
    const st = draft.speed.stages; if (st.length >= 7) return;
    st.push({v: Math.min(20, st[st.length - 1].v + 2), enabled: true, color: STAGE_COLORS[st.length % 7]});
    selStage = st.length - 1; renderStages(); setDirty();
  };
  $('#delstage').onclick = () => {
    const st = draft.speed.stages; if (st.length <= 1) return;
    st.splice(selStage, 1);
    if (draft.speed.current >= st.length || draft.speed.current === selStage) draft.speed.current = 0;
    else if (draft.speed.current > selStage) draft.speed.current--;
    if (!st[draft.speed.current].enabled) st[draft.speed.current].enabled = true;
    selStage = Math.min(selStage, st.length - 1); renderStages(); setDirty();
  };
  $$('[data-preset]').forEach(c => c.onclick = () => {
    const v = PRESETS[c.dataset.preset];
    draft.speed.stages = v.map((x, i) => ({v: x, enabled: true, color: STAGE_COLORS[i]}));
    draft.speed.current = v.indexOf(10) >= 0 ? v.indexOf(10) : 0; selStage = draft.speed.current;
    draft.speed.apply = true;
    renderStages(); setDirty(); toast(`${c.textContent} preset loaded. Press Apply to use it.`, 'info');
  });
  $('#measurebtn').onclick = () => go('cal');
  $('#resetbtns').onclick = () => { draft.buttons = clone(S.default_buttons); setDirty(); renderCustomize(); };
  // pointer
  osBind('#os_speed', 'pointer_speed', v => v);
  osBind('#os_lines', 'scroll_lines', v => v);
  osBind('#os_hs', 'hscroll_chars', v => v);
  osBind('#os_dbl', 'double_click_ms', v => v + ' ms');
  $('#os_acc').onchange = async e => { await api.set_os({enhance_precision: e.target.checked}); $('#os_acc_t').textContent = e.target.checked ? 'On' : 'Off'; toast('Windows setting updated.'); };
  $('#os_page').onchange = async e => { await api.set_os({scroll_page: e.target.checked, scroll_lines: +$('#os_lines').value}); $('#os_lines').disabled = e.target.checked; toast('Windows setting updated.'); };
  $('#os_reset').onclick = async () => { await api.set_os({pointer_speed: 10, enhance_precision: true, scroll_lines: 3, scroll_page: false, hscroll_chars: 3, double_click_ms: 500}); loadOs(); toast('Windows defaults restored.'); };
  $('#dbltest').ondblclick = e => { const el = e.currentTarget; el.classList.add('hit'); el.textContent = 'Double-click detected ✓'; setTimeout(() => { el.classList.remove('hit'); el.textContent = 'Double-click here'; }, 900); };
  // profiles
  $('#pnew').onclick = newProfile;
  $('#pexport').onclick = async () => { if (await api.export_profile()) toast('Profile exported.'); };
  $('#pimport').onclick = async () => { const r = await api.import_profile(); if (!r) return; if (r.error) return toast(r.error, 'err'); S = r; loadDraft(S.profile); renderAll(); toast('Profile imported.'); };
  $('#autosw').onchange = e => { api.set_auto_switch(e.target.checked, $('#defprof').value); toast(e.target.checked ? 'Automatic switching on.' : 'Automatic switching off.', 'info'); };
  $('#defprof').onchange = e => { api.set_auto_switch($('#autosw').checked, e.target.value); S.default_profile = e.target.value; renderProfiles(); };
  // test
  $('#rstart').onclick = toggleTest;
  window.addEventListener('resize', () => { segMark($('#hwseg'), draft.hw_dpi); });
}
async function boot() {
  api = window.pywebview.api;
  $('#thumb').innerHTML = MouseArt.html({cls: 'small', clean: true});
  S = await api.get_state();
  loadDraft(S.profile);
  wire();
  renderAll();
  go('perf');
  refresh();
  // Re-measure once the intro has faded (layout settles after the entrance animation).
  setTimeout(() => segMark($('#hwseg'), draft.hw_dpi), 1000);
  document.querySelector('.intro')?.addEventListener('animationend', e => e.target.remove(), {once: true});
}
window.addEventListener('pywebviewready', boot);
// Outside the desktop app (design preview), load simulated data.
setTimeout(() => { if (!window.pywebview) { const s = document.createElement('script'); s.src = 'mock.js'; document.body.appendChild(s); } }, 600);
