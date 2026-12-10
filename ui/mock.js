// Design-preview stand-in for the Python backend (only used outside the app).
(function () {
  const ST = {"hw_dpi_levels": [800, 1200, 1600, 2400, 3200, 4800], "speed_mult": [0.03125, 0.0625, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1.0, 1.25, 1.5, 1.75, 2.0, 2.25, 2.5, 2.75, 3.0, 3.25, 3.5], "mods": {"Ctrl": 1, "Shift": 2, "Alt": 4, "Win": 8}, "button_funcs": {"Left click": 1048832, "Right click": 1049088, "Middle click": 1049600, "Back": 1050624, "Forward": 1052672, "Scroll up": 1056768, "Scroll down": 1064960, "Scroll left": 6292992, "Scroll right": 6293248, "Speed cycle": 4194560, "Speed up": 4194816, "Speed down": 4195072, "Double click": 3158530, "Triple click": 3158531, "Play / Pause": 8441088, "Next track": 8434944, "Previous track": 8435200, "Stop": 8435456, "Mute": 8446464, "Volume up": 8448256, "Volume down": 8448512, "Media player": 8422145, "Mail": 8423937, "Calculator": 8425985, "This PC": 8426497, "Show desktop": 6293504, "Task view": 6293760, "Alt + Tab": 6294016, "Close window": 7341117, "Minimize": 7342161, "Maximize": 7342162, "Run dialog": 7342101, "Screenshot": 7342614, "Copy": 7340294, "Paste": 7340313, "Cut": 7340315, "Select all": 7340292, "Undo": 7340317, "Redo": 7340316, "Save": 7340310, "New": 7340305, "Open": 7340306, "Print": 7340307, "Disabled": 0}, "button_slots": [{"phys": "L", "slot": 0}, {"phys": "R", "slot": 1}, {"phys": "M", "slot": 2}, {"phys": "DPI", "slot": null, "fixed": "DPI (in the mouse)"}, {"phys": "S1", "slot": 4}, {"phys": "S2", "slot": 3}, {"phys": "W1", "slot": 5}, {"phys": "W2", "slot": 6}, {"phys": "V1", "slot": 7}, {"phys": "V2", "slot": 8}], "button_groups": {"Mouse": ["Left click", "Right click", "Middle click", "Back", "Forward", "Double click", "Triple click"], "Scroll": ["Scroll up", "Scroll down", "Scroll left", "Scroll right"], "Sensitivity": ["Speed cycle", "Speed up", "Speed down"], "Media": ["Play / Pause", "Next track", "Previous track", "Stop", "Mute", "Volume up", "Volume down", "Media player"], "Windows": ["Show desktop", "Task view", "Alt + Tab", "Close window", "Minimize", "Maximize", "Run dialog", "Screenshot", "This PC", "Mail", "Calculator"], "Editing": ["Copy", "Paste", "Cut", "Select all", "Undo", "Redo", "Save", "New", "Open", "Print"], "Other": ["Disabled"]}, "gesture_actions": [["none", "Nothing"], ["task_view", "Task view"], ["switch_app", "Switch app (Alt + Tab)"], ["desktop", "Show desktop"], ["desk_left", "Previous virtual desktop"], ["desk_right", "Next virtual desktop"], ["snap_left", "Snap window left"], ["snap_right", "Snap window right"], ["maximize", "Maximize window"], ["minimize", "Minimize window"], ["close", "Close window"], ["explorer", "File Explorer"], ["screenshot", "Screenshot (Snipping Tool)"], ["back", "Back"], ["forward", "Forward"], ["new_tab", "New tab"], ["close_tab", "Close tab"], ["reopen_tab", "Reopen closed tab"], ["next_tab", "Next tab"], ["prev_tab", "Previous tab"], ["copy", "Copy"], ["paste", "Paste"], ["undo", "Undo"], ["redo", "Redo"], ["play", "Play / pause"], ["next_track", "Next track"], ["prev_track", "Previous track"], ["vol_up", "Volume up"], ["vol_down", "Volume down"], ["mute", "Mute"]], "gesture_default": {"click": "task_view", "up": "maximize", "down": "desktop", "left": "desk_left", "right": "desk_right"}, "default_buttons": [1048832, 1049088, 1049600, 1050624, 1052672, 6292992, 6293248, 1056768, 1064960]};
  const base = {"name": "Default", "buttons": [1048832, 1049088, 1049600, 1050624, 1052672, 6292992, 6293248, 1056768, 1064960], "actions": {}, "speed": {"apply": false, "current": 1, "stages": [{"v": 6, "enabled": true, "color": "#ff4d4d"}, {"v": 10, "enabled": true, "color": "#3ddc84"}, {"v": 14, "enabled": true, "color": "#4d8dff"}, {"v": 18, "enabled": true, "color": "#2fe0e0"}]}, "precision": 4, "hw_dpi": 1600, "apps": []};
  const prof = name => Object.assign(JSON.parse(JSON.stringify(base)), {name, apps: name === 'Photoshop' ? ['photoshop.exe'] : []});
  const profiles = {Default: prof('Default'), Photoshop: prof('Photoshop'), Work: prof('Work')};
  profiles.Photoshop.buttons[3] = ST.button_funcs['Undo']; profiles.Photoshop.speed.apply = true;
  let active = 'Default';
  const macros = {m1: {id: 'm1', name: 'Email signature', steps: [{t: 'text', s: 'Thanks!'}]}};
  const settings = {close_to_tray: true, start_with_windows: false, osd: true, battery_alert: 15, auto_update: true, remap: true};
  const os = {pointer_speed: 10, enhance_precision: true, scroll_page: false, scroll_lines: 3, hscroll_chars: 3, double_click_ms: 500};
  let measured = null;
  const remapped = p => p.buttons.map((b, i) => (p.actions[i] || b !== ST.default_buttons[i]) ? i : -1).filter(i => i >= 0);
  const state = () => Object.assign({}, ST, {
    receiver: true, receiver_pid: '25A7:FA61', online: true, model: 'TK-MS029',
    status: {battery: null, link: '2.4 GHz', last_seen: 0.8, block: '06 00 02 64 64 64 1a 5f'},
    caps: {write: false}, profiles: Object.keys(profiles), active,
    summaries: Object.fromEntries(Object.entries(profiles).map(([n, q]) => [n, {speed: q.speed.apply ? q.speed.stages[q.speed.current].v : null, remapped: remapped(q).length, apps: q.apps}])),
    profile: profiles[active], auto_switch: false, default_profile: 'Default', os,
    log: [{t: Date.now() / 1000, text: 'Receiver connected'}], rev: 0, service: true,
    remap_on: remapped(profiles[active]).length > 0, remapped: remapped(profiles[active]), remap_stats: {tk_events: 12, other_events: 40},
    macros, settings, measured, pending: false});
  let t = 0;
  window.pywebview = {api: {
    get_state: async () => state(), save_profile: async p => { profiles[active] = p; return true; },
    select_profile: async n => { active = n; return state(); },
    new_profile: async n => { profiles[n] = JSON.parse(JSON.stringify(profiles[active])); profiles[n].name = n; active = n; return state(); },
    rename_profile: async (o, n) => { profiles[n] = profiles[o]; delete profiles[o]; active = n; return state(); },
    delete_profile: async n => { delete profiles[n]; active = Object.keys(profiles)[0]; return state(); },
    set_auto_switch: async () => true, pick_exe: async () => 'game.exe', export_profile: async () => true, import_profile: async () => null,
    apply: async () => { await new Promise(r => setTimeout(r, 500)); return {ok: true, done: ['2 buttons remapped']}; },
    save_measured: async m => { measured = m; return true; },
    open_bt_settings: async () => true,
    pair_state: async () => ({receiver: window.__rx ?? true, receiver_pid: '25A7:FA61', active: window.__act ?? true,
      last_seen: 0.4, link: window.__link ?? '2.4 GHz', battery: null,
      bt: window.__bt ?? [{name: 'TK-MS029 BT1', connected: false}]}),
    set_os: async p => Object.assign(os, p), meter_start: async () => true, calib_tkdev: async () => [0],
    calib_start: async () => { window.__cal = {t0: performance.now(), sent: 0}; return true; }, calib_stop: async () => true,
    calib_read: async since => { const c = window.__cal; if (!c) return []; const out = []; const now = performance.now() - c.t0;
      for (let t = c.sent; t < now; t += 8) { const ph = t / 900, v = Math.sin(ph * 6.28) * 30; out.push([t, 0, Math.round(v), Math.round(Math.random() * 2 - 1), 0, 0]); }
      c.sent = Math.ceil(now); return out; }, meter_stop: async () => true,
    meter_read: async () => { t++; const r = Math.round(125 + Math.random() * 4); return {rate: r, peak: 129, avg: 126, tk: true}; },
    save_macro: async m => { const id = m.id || ('m' + Date.now()); macros[id] = Object.assign({}, m, {id}); return id; },
    delete_macro: async id => { delete macros[id]; return state(); },
    test_macro: async () => true, pick_file: async () => 'C:\\Program Files\\App\\App.exe',
    set_setting: async (k, v) => { settings[k] = v; return true; }, osd_preview: async () => true,
    update_state: async () => ({status: 'uptodate', current: '1.0.3'}), check_update: async () => true,
    win_min: async () => {}, win_drag: async () => {}, win_max: async () => {}, win_is_max: async () => false, win_close: async () => {},
  }};
  window.dispatchEvent(new Event('pywebviewready'));
})();
