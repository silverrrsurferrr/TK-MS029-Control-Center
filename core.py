"""Shared by the background service and the control window: settings store,
profile helpers and the tiny message channel between the two processes."""
import copy
import getpass
import json
import os
import sys
import threading
import time

import macros as MX
import tkms029 as P

APP_NAME = "TK-MS029 Control Center"
VERSION = "1.0.2"
REPO = "silverrrsurferrr/TK-MS029-Control-Center"
EXE_NAME = "TK-MS029-Control-Center.exe"
DEFAULT_SETTINGS = {"close_to_tray": True, "start_with_windows": False,
                    "osd": True, "battery_alert": 15, "auto_update": True,
                    "remap": True}
BASE = getattr(sys, "_MEIPASS", os.path.dirname(os.path.abspath(__file__)))
DATA_DIR = os.path.join(os.environ.get("APPDATA", os.path.expanduser("~")), "TKMS029Control")
DATA_FILE = os.path.join(DATA_DIR, "settings.json")
STAGE_COLORS = ["#ff4d4d", "#3ddc84", "#4d8dff", "#2fe0e0", "#ffd84d", "#ff4dff", "#ffffff"]
PIPE = "\\\\.\\pipe\\TKMS029Control-" +"".join(c for c in getpass.getuser() if c.isalnum())


def default_profile(name="Default"):
    """Everything as the mouse does it out of the box: nothing is changed until you choose to."""
    return {
        "name": name,
        "buttons": list(P.DEFAULT_BUTTONS),
        "actions": {},          # slot (str) -> software action (macro, launch, url, text, gesture)
        # Software sensitivity: Windows pointer speed stages (1..20) for this profile.
        "speed": {"apply": False, "current": 1,
                  "stages": [{"v": v, "enabled": True, "color": STAGE_COLORS[i]}
                             for i, v in enumerate([6, 10, 14, 18])]},
        "precision": 4,         # pointer speed while a "Precision (hold)" button is held
        "hw_dpi": P.HW_DPI_DEFAULT,   # DPI level you keep the mouse on (for the effective-DPI maths)
        "apps": [],
    }


def normalize(p):
    """Bring a saved profile up to the current format."""
    d = default_profile(p.get("name", "Default"))
    for k in ("actions", "apps", "name", "precision", "hw_dpi"):
        if k in p:
            d[k] = p[k]
    b = p.get("buttons") or []
    if len(b) == P.NUM_SLOTS and all(isinstance(x, int) for x in b):
        d["buttons"] = b
    sp = p.get("speed")
    if isinstance(sp, dict) and isinstance(sp.get("stages"), list) and sp["stages"]:
        st = [{"v": max(1, min(20, int(x.get("v", 10)))), "enabled": bool(x.get("enabled", True)),
               "color": x.get("color") or STAGE_COLORS[i % len(STAGE_COLORS)]}
              for i, x in enumerate(sp["stages"][:7]) if isinstance(x, dict)]
        if st:
            cur = int(sp.get("current", 0))
            d["speed"] = {"apply": bool(sp.get("apply")), "stages": st,
                          "current": cur if 0 <= cur < len(st) else 0}
    d["precision"] = max(1, min(20, int(d.get("precision") or 4)))
    try:
        d["hw_dpi"] = max(100, min(26000, int(d.get("hw_dpi") or P.HW_DPI_DEFAULT)))
    except (TypeError, ValueError):
        d["hw_dpi"] = P.HW_DPI_DEFAULT
    d["actions"] = {k: v for k, v in (d.get("actions") or {}).items()
                    if k.isdigit() and 0 <= int(k) < P.NUM_SLOTS and isinstance(v, dict)}
    return d


def remap_table(p):
    """slot -> ("action", None) | ("code", int) for every control that isn't left as the mouse sends it."""
    out = {}
    for i in range(P.NUM_SLOTS):
        if str(i) in (p.get("actions") or {}):
            out[i] = ("action", None)
        elif p["buttons"][i] != P.DEFAULT_BUTTONS[i]:
            out[i] = ("code", int(p["buttons"][i]))
    return out


class Store:
    """settings.json, shared by both processes. refresh() picks up the other one's edits."""

    def __init__(self):
        self.lock = threading.RLock()
        self._mtime = None
        self.data = self._load()

    def _stat(self):
        try:
            return os.stat(DATA_FILE).st_mtime_ns
        except OSError:
            return None

    def _load(self):
        self._mtime = self._stat()
        try:
            with open(DATA_FILE, encoding="utf-8") as f:
                d = json.load(f)
            if d.get("profiles"):
                d["profiles"] = {n: normalize(q) for n, q in d["profiles"].items()}
                d.setdefault("macros", {})
                d["settings"] = {**DEFAULT_SETTINGS, **d.get("settings", {})}
                if d.get("active") not in d["profiles"]:
                    d["active"] = next(iter(d["profiles"]))
                return d
        except (OSError, ValueError):
            pass
        return {"active": "Default", "profiles": {"Default": default_profile()},
                "auto_switch": False, "apply_on_switch": True,
                "macros": {}, "settings": dict(DEFAULT_SETTINGS)}

    def refresh(self):
        """Reload if the other process changed the file. Returns True if it did."""
        with self.lock:
            if self._stat() != self._mtime:
                self.data = self._load()
                return True
        return False

    def save(self):
        with self.lock:
            os.makedirs(DATA_DIR, exist_ok=True)
            tmp = DATA_FILE + ".tmp"
            with open(tmp, "w", encoding="utf-8") as f:
                json.dump(self.data, f, indent=2)
            for i in range(20):            # the other process may be reading it this instant
                try:
                    os.replace(tmp, DATA_FILE)
                    break
                except PermissionError:
                    if i == 19:
                        raise
                    time.sleep(0.025)
            self._mtime = self._stat()

    @property
    def profile(self):
        return self.data["profiles"][self.data["active"]]


def send(msg, timeout=1.5):
    """Send one request to the background service. Returns its reply, or None if it isn't running."""
    from multiprocessing.connection import Client
    try:
        c = Client(PIPE)
    except OSError:
        return None
    try:
        c.send_bytes(json.dumps(msg).encode())
        if c.poll(timeout):
            return json.loads(c.recv_bytes())
    except (OSError, EOFError, ValueError):
        pass
    finally:
        c.close()
    return None


# ---------------------------------------------------------------- start with Windows
RUN_KEY = r"Software\Microsoft\Windows\CurrentVersion\Run"


def set_startup(on):
    """Add or remove the startup entry. It always points at the exe that is running now."""
    import winreg
    exe = sys.executable if getattr(sys, "frozen", False) else None
    with winreg.OpenKey(winreg.HKEY_CURRENT_USER, RUN_KEY, 0, winreg.KEY_SET_VALUE) as k:
        if on:
            if not exe:
                raise OSError("only available in the installed app (.exe)")
            winreg.SetValueEx(k, APP_NAME, 0, winreg.REG_SZ, f'"{exe}" --tray')
        else:
            try:
                winreg.DeleteValue(k, APP_NAME)
            except FileNotFoundError:
                pass
