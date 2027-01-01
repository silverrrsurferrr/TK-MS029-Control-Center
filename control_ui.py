"""TK-MS029 Control Center - the control window. Runs as its own process only
while it is open; the background service (service.py) does the always-on work."""
import copy
import json
import os
import sys
import threading
import time
import uuid
import winreg

import webview

import core
import macros as MX
import tkms029 as P
import winframe
import winmouse
from core import APP_NAME, BASE, DEFAULT_SETTINGS, default_profile, normalize
from rawinput_meter import RateMeter

RUN_KEY = r"Software\Microsoft\Windows\CurrentVersion\Run"


class Api:
    def __init__(self):
        self._rx = P.Receiver()
        self._store = core.Store()
        self._meter = RateMeter()
        self._meter.start()           # live "mouse active" status while the window is open
        self._window = None
        self._apply_lock = threading.Lock()
        self._rate_hist = []
        self._log = []
        self._rev = 0
        self._svc = {}
        self._reload_timer = None
        self._frame = winframe.Frame(APP_NAME)
        self._bt = {"devs": None, "t": 0.0, "want": 0.0}
        self._bt_on = False                   # connected over Bluetooth right now
        threading.Thread(target=self._bg, daemon=True).start()
        threading.Thread(target=self._bt_loop, daemon=True).start()

    # ------------------------------------------------------------ helpers
    def _note(self, text):
        self._log.append({"t": time.time(), "text": text})
        self._log = self._log[-50:]

    def _save(self):
        """Save settings and tell the background service to pick them up (debounced,
        so dragging a slider doesn't flood the service)."""
        self._store.save()
        if self._reload_timer:
            self._reload_timer.cancel()
        self._reload_timer = threading.Timer(0.5, core.send, args=({"cmd": "reload"},))
        self._reload_timer.daemon = True
        self._reload_timer.start()

    def _bg(self):
        """Receiver presence and its stored block, for the window (the service does the same)."""
        while True:
            try:
                self._bt_on = P.bt_connected()
                present = P.receiver_present()
                if present and not self._rx.connected:
                    self._rx.open()
                    self._note("Receiver connected")
                elif not present and self._rx.connected:
                    self._rx.close()
                    self._note("Receiver not found")
                if self._rx.connected:
                    self._rx.read_block()
            except Exception as e:  # never let the loop die
                self._rx.close()
                self._note(f"Receiver: {e}")
            time.sleep(2)

    # ------------------------------------------------------------ state
    def get_state(self):
        if self._store.refresh():                 # e.g. the service switched profile for a game
            self._rev += 1
        self._svc = core.send({"cmd": "state"}, 0.4) or {}
        seen = max(self._meter.tk_seen, self._svc.get("seen") or 0)
        active = bool(seen and time.time() - seen < 20)
        link = self._meter.tk_link or self._svc.get("link")
        battery = self._svc.get("battery")
        d = self._store.data
        blk = self._rx.last_block
        status = {
            "battery": battery, "charging": False, "full": False,
            "link": link or ("Bluetooth" if self._bt_on else "2.4 GHz" if self._rx.connected else None),
            "last_seen": round(time.time() - seen, 1) if seen else None,
            "block": blk.hex(" ") if blk else None,
        }
        return {
            "receiver": self._rx.connected,
            "receiver_pid": f"{P.VID:04X}:{P.PID:04X}" if self._rx.connected else None,
            "bluetooth": self._bt_on,
            "online": active,
            "status": status,
            "model": P.MODEL,
            "hw_dpi_levels": P.HW_DPI_LEVELS,
            "speed_mult": P.SPEED_MULT,
            "caps": self.capabilities(),
            "profiles": list(d["profiles"].keys()),
            "summaries": {n: {"speed": (q["speed"]["stages"][q["speed"]["current"]]["v"]
                                        if q["speed"].get("apply") else None),
                              "remapped": len(core.remap_table(q)),
                              "apps": q.get("apps", [])} for n, q in d["profiles"].items()},
            "active": d["active"],
            "profile": d["profiles"][d["active"]],
            "auto_switch": d.get("auto_switch", False),
            "default_profile": d.get("default_profile", "Default"),
            "os": winmouse.get_params(),
            "log": sorted(self._log + self._svc.get("log", []), key=lambda x: x["t"])[-8:],
            "rev": self._rev,
            "service": bool(self._svc),
            "remap_on": bool(self._svc.get("remap_on")),
            "remapped": self._svc.get("remapped", []),
            "remap_stats": self._svc.get("stats", {}),
            "vendor_events": self._svc.get("events", []),
            "mods": P.MODS,
            "button_funcs": P.BUTTON_FUNCS,
            "button_slots": P.BUTTON_SLOTS_FULL,
            "button_groups": P.BUTTON_GROUPS,
            "gesture_actions": [[k, v[0]] for k, v in MX.GESTURE_ACTIONS.items()],
            "gesture_default": MX.GESTURE_DEFAULT,
            "default_buttons": list(P.DEFAULT_BUTTONS),
            "macros": d.get("macros", {}),
            "settings": d["settings"],
            "measured": d.get("measured"),
            "pending": False,
        }

    # ------------------------------------------------------------ pairing
    # The TK-MS029 pairs from its own connection button, not from a command, so the
    # Pairing page guides the steps and watches what happens: the receiver, which link
    # the mouse's input arrives on, and the Bluetooth pairings Windows has for it.
    def _bt_loop(self):
        """Refresh the Bluetooth pairings every few seconds, only while the Pairing page asks."""
        while True:
            if time.time() - self._bt["want"] < 6:
                devs = P.bt_devices()
                if devs is not None:
                    old = {d["name"] for d in (self._bt["devs"] or [])}
                    for d in devs:
                        if self._bt["devs"] is not None and d["name"] not in old:
                            self._note(f"Bluetooth: {d['name']} paired")
                    self._bt.update(devs=devs, t=time.time())
                time.sleep(2.5)
            else:
                time.sleep(0.5)

    def pair_state(self):
        self._bt["want"] = time.time()
        svc = core.send({"cmd": "state"}, 0.3) or {}
        seen = max(self._meter.tk_seen, svc.get("seen") or 0)
        ago = time.time() - seen if seen else None
        return {
            "receiver": self._rx.connected,
            "receiver_pid": f"{P.VID:04X}:{P.PID:04X}" if self._rx.connected else None,
            "active": ago is not None and ago < 3,
            "last_seen": round(ago, 1) if ago is not None else None,
            "link": self._meter.tk_link or svc.get("link"),
            "bt": self._bt["devs"],
            "battery": svc.get("battery"),
        }

    def open_bt_settings(self):
        os.startfile("ms-settings:bluetooth")
        return True

    def capabilities(self):
        return P.CAPS

    # ------------------------------------------------------------ profiles
    def save_profile(self, profile):
        name = self._store.data["active"]
        profile = normalize(profile)
        profile["name"] = name
        self._store.data["profiles"][name] = profile
        self._save()
        return True

    def select_profile(self, name):
        if name in self._store.data["profiles"]:
            self._store.data["active"] = name
            self._save()
        return self.get_state()

    def new_profile(self, name, copy_current=True):
        name = (name or "").strip()[:32]
        if not name or name in self._store.data["profiles"]:
            return {"error": "Choose a unique name."}
        src = self._store.data["profiles"][self._store.data["active"]]
        p = copy.deepcopy(src) if copy_current else default_profile(name)
        p["name"], p["apps"] = name, []
        self._store.data["profiles"][name] = p
        self._store.data["active"] = name
        self._save()
        return self.get_state()

    def rename_profile(self, old, new):
        new = (new or "").strip()[:32]
        prof = self._store.data["profiles"]
        if not new or new in prof or old not in prof:
            return {"error": "Choose a unique name."}
        self._store.data["profiles"] = {(new if k == old else k): v for k, v in prof.items()}
        self._store.data["profiles"][new]["name"] = new
        if self._store.data["active"] == old:
            self._store.data["active"] = new
        if self._store.data.get("default_profile") == old:
            self._store.data["default_profile"] = new
        self._save()
        return self.get_state()

    def delete_profile(self, name):
        prof = self._store.data["profiles"]
        if len(prof) <= 1 or name not in prof:
            return {"error": "You need at least one profile."}
        del prof[name]
        if self._store.data["active"] == name:
            self._store.data["active"] = next(iter(prof))
        self._save()
        return self.get_state()

    def set_auto_switch(self, on, default_profile=None):
        self._store.data["auto_switch"] = bool(on)
        if default_profile:
            self._store.data["default_profile"] = default_profile
        self._save()
        return True

    def pick_exe(self):
        r = self._window.create_file_dialog(webview.OPEN_DIALOG, file_types=("Programs (*.exe)",))
        return os.path.basename(r[0]).lower() if r else None

    def export_profile(self):
        p = self._store.data["profiles"][self._store.data["active"]]
        r = self._window.create_file_dialog(webview.SAVE_DIALOG,
                                           save_filename=f"{p['name']}.tkms029.json")
        if not r:
            return False
        path = r if isinstance(r, str) else r[0]
        with open(path, "w", encoding="utf-8") as f:
            json.dump(p, f, indent=2)
        return True

    def import_profile(self):
        r = self._window.create_file_dialog(webview.OPEN_DIALOG,
                                           file_types=("TK-MS029 profile (*.json)",))
        if not r:
            return None
        try:
            with open(r[0], encoding="utf-8") as f:
                p = json.load(f)
            base = (p.get("name") or "Imported")[:28]
            name, i = base, 2
            while name in self._store.data["profiles"]:
                name, i = f"{base} {i}", i + 1
            if "speed" not in p and "dpi" in p:
                return {"error": "That is a profile from another mouse's app."}
            p["name"] = name
            merged = normalize(p)
            self._store.data["profiles"][name] = merged
            self._store.data["active"] = name
            self._save()
            return self.get_state()
        except (OSError, ValueError, KeyError) as e:
            return {"error": f"Couldn't import: {e}"}

    # ------------------------------------------------------------ device
    def apply(self, profile=None):
        """Save the profile and hand it to the background service, which does the remapping."""
        try:
            if profile:
                self.save_profile(profile)
            p = self._store.data["profiles"][self._store.data["active"]]
        except Exception as e:                    # always answer, so the button never hangs
            return {"ok": False, "error": f"Couldn't save settings: {type(e).__name__}: {e}"}
        if self._reload_timer:
            self._reload_timer.cancel()
        if core.send({"cmd": "apply"}) is None:
            return {"ok": False, "error": "The background service isn't running, so remapping is off. "
                                          "Close this window and start the app again."}
        n = len(core.remap_table(p))
        done = [f"{n} button{'s' if n != 1 else ''} remapped" if n else "all buttons as normal"]
        if p["speed"].get("apply"):
            done.append(f"pointer speed {p['speed']['stages'][p['speed']['current']]['v']}")
        self._note("Applied: " + ", ".join(done))
        return {"ok": True, "done": done}

    def save_measured(self, m):
        """Result of the DPI accuracy test: {"factor", "real", "set"}."""
        if isinstance(m, dict) and m.get("real"):
            self._store.data["measured"] = {"real": int(m["real"]), "set": int(m.get("set") or 0),
                                            "factor": float(m.get("factor") or 1), "t": time.time()}
            self._save()
        return True

    # ------------------------------------------------------------ macros & actions
    def save_macro(self, macro):
        mid = macro.get("id") or uuid.uuid4().hex[:10]
        steps = [s for s in macro.get("steps", []) if isinstance(s, dict) and s.get("t") in
                 ("key", "mouse", "wheel", "text", "delay")][:2000]
        self._store.data["macros"][mid] = {"id": mid, "name": (macro.get("name") or "Macro")[:40],
                                           "steps": steps}
        self._save()
        return mid

    def delete_macro(self, mid):
        self._store.data["macros"].pop(mid, None)
        for p in self._store.data["profiles"].values():
            p["actions"] = {k: v for k, v in p.get("actions", {}).items()
                            if not (v.get("type") == "macro" and v.get("macro") == mid)}
        self._save()
        return self.get_state()

    def test_macro(self, mid, delay_s=3):
        m = self._store.data["macros"].get(mid)
        if not m:
            return False
        def run():
            time.sleep(delay_s)
            MX.play_steps(m["steps"])
        threading.Thread(target=run, daemon=True).start()
        return True

    def pick_file(self):
        r = self._window.create_file_dialog(webview.OPEN_DIALOG,
                                           file_types=("Programs (*.exe;*.lnk;*.bat)", "All files (*.*)"))
        return r[0] if r else None

    # ------------------------------------------------------------ app settings
    def set_setting(self, key, value):
        sets = self._store.data["settings"]
        if key not in DEFAULT_SETTINGS:
            return False
        if key == "start_with_windows":
            value = bool(value)
            try:
                self._set_startup(value)
            except OSError as e:
                return {"error": f"Couldn't change startup: {e}"}
        sets[key] = value
        self._save()
        return True

    def _set_startup(self, on):
        core.set_startup(on)

    # ------------------------------------------------------------ updates (done by the service)
    def update_state(self):
        return core.send({"cmd": "update_state"}) or {"status": "error", "current": core.VERSION,
                                                     "error": "The background service isn't running.", "can_install": False}

    def check_update(self):
        return bool(core.send({"cmd": "update_check"}))

    def install_update(self):
        r = core.send({"cmd": "update_install"})
        return bool(r and r.get("ok"))

    def open_release(self):
        core.send({"cmd": "update_page"})

    def osd_preview(self):
        p = self._store.profile
        stages = p["speed"]["stages"]
        i = p["speed"]["current"]
        seg = [(x["color"], x["enabled"], j == i) for j, x in enumerate(stages)]
        r = core.send({"cmd": "osd", "big": f"Speed {stages[i]['v']}", "small": f"Stage {i + 1}",
                       "color": stages[i]["color"], "seg": seg})
        return r is not None

    def set_os(self, params):
        return winmouse.set_params(params)

    # ------------------------------------------------------------ meter
    def meter_start(self):
        self._rate_hist = []
        self._meter.peak = 0
        self._meter.start()
        return True

    def meter_stop(self):
        return True

    def meter_read(self):
        r = self._meter.rate()
        self._rate_hist.append(r)
        self._rate_hist = self._rate_hist[-240:]
        moving = [x for x in self._rate_hist[-40:] if x > 50]
        avg = round(sum(moving) / len(moving)) if moving else 0
        return {"rate": r, "peak": self._meter.peak, "avg": avg, "tk": getattr(self._meter, "last_is_tk", False)}

    # ------------------------------------------------------------ calibration
    def calib_start(self):
        self._meter.start()
        self._meter.record(True)
        return True

    def calib_stop(self):
        self._meter.record(False)
        return True

    def calib_tkdev(self):
        return self._meter.tk_ids()

    def calib_read(self, since=0):
        return self._meter.recorded(int(since))[:4000]

    # ------------------------------------------------------------ window
    def win_min(self):
        self._frame.minimize()

    def win_drag(self):
        # Run on the UI thread: Windows' own move loop then gives Snap, Snap Layouts, drag-to-restore.
        from System import Action
        self._window.native.BeginInvoke(Action(self._frame.drag_now))

    def win_max(self):
        self._frame.toggle_max()

    def win_is_max(self):
        return self._frame.is_max()

    def win_close(self):
        self._meter.stop()
        if self._store.data["settings"].get("close_to_tray"):
            if not self._store.data.get("tray_hint_shown"):
                self._store.data["tray_hint_shown"] = True
                self._store.save()
                core.send({"cmd": "notify", "title": APP_NAME,
                           "text": "Still running in the tray so your macros keep working."})
        else:
            core.send({"cmd": "quit"})
        self._window.destroy()

    def quit(self):
        core.send({"cmd": "quit"})
        self._window.destroy()


def main():
    api = Api()
    win = webview.create_window(
        APP_NAME, os.path.join(BASE, "ui", "index.html"), js_api=api,
        **winframe.fit(1240, 800), frameless=True, easy_drag=False,
        background_color="#07080a")
    api._window = win
    win.events.shown += lambda: api._frame.attach()
    webview.start(debug="--debug" in sys.argv)
    os._exit(0)
