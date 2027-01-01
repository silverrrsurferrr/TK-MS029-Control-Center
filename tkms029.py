"""
TECKNET TK-MS029 wireless mouse: device facts, receiver access and the
software button engine's function codes.

What the hardware offers (read from the receiver's own HID descriptors):
  Receiver: Compx "2.4G Receiver", VID 0x25A7, PID 0xFA61.
    MI_00        boot keyboard
    MI_01 Col01  mouse: 5 buttons, 16-bit X/Y, wheel, AC Pan (the thumb wheel)
    MI_01 Col02  vendor page 0xFF01, input report 0x02 (7 bytes)
    MI_01 Col03  consumer control (report 0x05)
    MI_01 Col04  system control (report 0x03)
    MI_01 Col05  vendor page 0xFFBC, input report 0x04 (1 byte)
    MI_01 Col06  vendor page 0xFF02, feature report 0x06 (7 bytes): a stored block
  Bluetooth: shows up as "TK-MS029 BT1" / "TK-MS029 BT2".

TECKNET publishes no software and no configuration protocol for this mouse,
and its DPI (6 levels, 800-4800, DPI button) and report rate are set by the
mouse itself. This app therefore never writes to the receiver: it only reads.
Everything you customise is done in software on the PC, for this mouse only
(Raw Input tells us which mouse each click came from), so other mice keep
working normally.
"""
from __future__ import annotations

import ctypes
import os
import subprocess
import threading
import time
import uuid
from ctypes import wintypes as W

import hid

VID, PID = 0x25A7, 0xFA61
RAW_IDS = ("VID_25A7&PID_FA61",)
NAME_HINTS = ("MS029", "TK-MS029")
PAGE_BLOCK, PAGE_EVENTS, PAGE_EVENTS2 = 0xFF02, 0xFF01, 0xFFBC

MODEL = "TK-MS029"
HW_DPI_LEVELS = [800, 1200, 1600, 2400, 3200, 4800]   # 6 levels, cycled by the DPI button
HW_DPI_DEFAULT = 1600

# Windows pointer speed (1..20) -> pointer multiplier with "Enhance pointer precision" off.
SPEED_MULT = [0.03125, 0.0625, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1.0,
              1.25, 1.5, 1.75, 2.0, 2.25, 2.5, 2.75, 3.0, 3.25, 3.5]

# ---------------------------------------------------------------- button functions
# Same 3-byte codes as the TM-025 app ([type, a, b]) so profiles look alike,
# but here they are carried out by this app, not by the mouse.
#   0x10 mouse button mask   0x30 rapid fire [interval ms, clicks (0 = while held)]
#   0x40 pointer speed step  0x50 precision while held [pointer speed]
#   0x60 special             0x70 shortcut [modifiers, HID key]
#   0x80 media / app key [usage lo, usage hi]          0x000000 disabled
BUTTON_FUNCS = {
    "Left click": 0x100100, "Right click": 0x100200, "Middle click": 0x100400,
    "Back": 0x100800, "Forward": 0x101000,
    "Scroll up": 0x102000, "Scroll down": 0x104000,
    "Scroll left": 0x600600, "Scroll right": 0x600700,
    "Speed cycle": 0x400100, "Speed up": 0x400200, "Speed down": 0x400300,
    "Double click": 0x303202, "Triple click": 0x303203,
    "Play / Pause": 0x80CD00, "Next track": 0x80B500, "Previous track": 0x80B600,
    "Stop": 0x80B700, "Mute": 0x80E200, "Volume up": 0x80E900, "Volume down": 0x80EA00,
    "Media player": 0x808301, "Mail": 0x808A01, "Calculator": 0x809201,
    "This PC": 0x809401,
    "Show desktop": 0x600800, "Task view": 0x600900, "Alt + Tab": 0x600A00,
    "Close window": 0x70043D, "Minimize": 0x700851,
    "Maximize": 0x700852, "Run dialog": 0x700815, "Screenshot": 0x700A16,
    "Copy": 0x700106, "Paste": 0x700119, "Cut": 0x70011B, "Select all": 0x700104,
    "Undo": 0x70011D, "Redo": 0x70011C, "Save": 0x700116, "New": 0x700111, "Open": 0x700112,
    "Print": 0x700113,
    "Disabled": 0x000000,
}
BUTTON_GROUPS = {
    "Mouse": ["Left click", "Right click", "Middle click", "Back", "Forward", "Double click", "Triple click"],
    "Scroll": ["Scroll up", "Scroll down", "Scroll left", "Scroll right"],
    "Sensitivity": ["Speed cycle", "Speed up", "Speed down"],
    "Media": ["Play / Pause", "Next track", "Previous track", "Stop", "Mute",
              "Volume up", "Volume down", "Media player"],
    "Windows": ["Show desktop", "Task view", "Alt + Tab", "Close window", "Minimize", "Maximize",
                "Run dialog", "Screenshot", "This PC", "Mail", "Calculator"],
    "Editing": ["Copy", "Paste", "Cut", "Select all", "Undo", "Redo", "Save", "New", "Open", "Print"],
    "Other": ["Disabled"],
}
LEFT_CLICK = 0x100100
NUM_SLOTS = 9
# Slots: what the mouse sends -> 0 L, 1 R, 2 wheel click, 3 back, 4 forward,
# 5 thumb wheel left, 6 thumb wheel right, 7 wheel up, 8 wheel down.
DEFAULT_BUTTONS = [0x100100, 0x100200, 0x100400, 0x100800, 0x101000,
                   0x600600, 0x600700, 0x102000, 0x104000]
WHEEL_SLOTS = {5, 6, 7, 8}
MODS = {"Ctrl": 0x01, "Shift": 0x02, "Alt": 0x04, "Win": 0x08}

# Physical controls -> slot (None = handled inside the mouse, can't be changed).
BUTTON_SLOTS_FULL = [
    {"phys": "L", "slot": 0}, {"phys": "R", "slot": 1}, {"phys": "M", "slot": 2},
    {"phys": "DPI", "slot": None, "fixed": "DPI (in the mouse)"},
    {"phys": "S1", "slot": 4}, {"phys": "S2", "slot": 3},
    {"phys": "W1", "slot": 5}, {"phys": "W2", "slot": 6},
    {"phys": "V1", "slot": 7}, {"phys": "V2", "slot": 8},
]
CAPS = {"write": False, "buttons": True, "software": True,
        "note": "Buttons are remapped by this app for the TK-MS029 only."}


def fire_code(interval: int, repeats: int) -> int:
    return (0x30 << 16) | (max(5, min(255, interval)) << 8) | max(0, min(255, repeats))


def combo_code(mods: int, key: int) -> int:
    return (0x70 << 16) | ((mods & 0x0F) << 8) | (key & 0xFF)


def precision_code(speed: int) -> int:
    return (0x50 << 16) | ((max(1, min(20, speed)) & 0xFF) << 8)


# ---------------------------------------------------------------- device detection
def receiver_present() -> bool:
    try:
        return bool(hid.enumerate(VID, PID))
    except Exception:
        return False


_hidp = ctypes.WinDLL("hid")
_k32 = ctypes.WinDLL("kernel32", use_last_error=True)
_k32.CreateFileW.restype = W.HANDLE
_k32.CreateFileW.argtypes = (W.LPCWSTR, W.DWORD, W.DWORD, W.LPVOID, W.DWORD, W.DWORD, W.HANDLE)
_k32.CloseHandle.argtypes = (W.HANDLE,)
_hidp.HidD_GetProductString.argtypes = (W.HANDLE, ctypes.c_void_p, W.ULONG)
INVALID = W.HANDLE(-1).value


def product_string(path: str) -> str:
    """Product name of a HID device path (needs no access rights)."""
    h = _k32.CreateFileW(path, 0, 3, None, 3, 0, None)
    if not h or h == INVALID:
        return ""
    try:
        buf = ctypes.create_unicode_buffer(128)
        if _hidp.HidD_GetProductString(h, buf, ctypes.sizeof(buf)):
            return buf.value
    finally:
        _k32.CloseHandle(h)
    return ""


# Windows' device tree (cfgmgr32): which Bluetooth device does an input device belong to?
class _PropKey(ctypes.Structure):
    _fields_ = [("fmtid", ctypes.c_byte * 16), ("pid", W.ULONG)]


def _key(guid, pid):
    return _PropKey((ctypes.c_byte * 16).from_buffer_copy(uuid.UUID(guid).bytes_le), pid)


_KEY_NAME = _key("a45c254e-df1c-4efd-8020-67d146a850e0", 14)        # friendly name
_KEY_CONTAINER = _key("8c7ed206-3f8a-4827-b3ab-ae9e1faefc6c", 2)    # same for all parts of one device
_KEY_CONNECTED = _key("83da6326-97a6-4088-9453-a1923f573b29", 15)   # Bluetooth: connected now
_cfg = ctypes.WinDLL("cfgmgr32")
_cfg.CM_Locate_DevNodeW.argtypes = (ctypes.POINTER(W.DWORD), W.LPCWSTR, W.ULONG)
_cfg.CM_Get_DevNode_PropertyW.argtypes = (W.DWORD, ctypes.POINTER(_PropKey), ctypes.POINTER(W.ULONG),
                                          ctypes.c_void_p, ctypes.POINTER(W.ULONG), W.ULONG)
_cfg.CM_Get_Device_ID_List_SizeW.argtypes = (ctypes.POINTER(W.ULONG), W.LPCWSTR, W.ULONG)
_cfg.CM_Get_Device_ID_ListW.argtypes = (W.LPCWSTR, ctypes.c_void_p, W.ULONG, W.ULONG)


def _dev_prop(instance_id, key) -> bytes:
    node = W.DWORD()
    if _cfg.CM_Locate_DevNodeW(ctypes.byref(node), instance_id, 1):      # 1 = also if not present
        return b""
    buf, size, typ = ctypes.create_string_buffer(1024), W.ULONG(1024), W.ULONG()
    if _cfg.CM_Get_DevNode_PropertyW(node, ctypes.byref(key), ctypes.byref(typ), buf, ctypes.byref(size), 0):
        return b""
    return buf.raw[:size.value]


def _bt_nodes():
    """Instance ids of every device paired over Bluetooth (classic and Low Energy)."""
    ids = []
    for enum in ("BTHENUM", "BTHLE"):
        size = W.ULONG()
        if _cfg.CM_Get_Device_ID_List_SizeW(ctypes.byref(size), enum, 1) or size.value < 2:
            continue
        buf = ctypes.create_unicode_buffer(size.value)
        if not _cfg.CM_Get_Device_ID_ListW(enum, buf, size.value, 1):
            ids += [i for i in buf[:size.value].split("\0") if i.upper().startswith(enum + "\\DEV_")]
    return ids


def _node_name(instance_id) -> str:
    return _dev_prop(instance_id, _KEY_NAME).decode("utf-16-le", "ignore").rstrip("\0")


def _is_tk_name(name) -> bool:
    return any(h in (name or "").upper() for h in NAME_HINTS)


def bt_owner_name(raw_name: str) -> str:
    """Name of the paired Bluetooth device (as in Windows' Bluetooth settings) that a
    Raw Input device belongs to, or "" if there is none."""
    path = raw_name[4:] if raw_name[:4] in ("\\\\?\\", "\\??\\") else raw_name
    container = _dev_prop(path.rsplit("#{", 1)[0].replace("#", "\\"), _KEY_CONTAINER)
    if not container:
        return ""
    for i in _bt_nodes():
        if _dev_prop(i, _KEY_CONTAINER) == container:
            return _node_name(i)
    return ""


def bt_connected() -> bool:
    """True while Windows has the TK-MS029 connected over Bluetooth. Fast, no PowerShell."""
    try:
        return any(_dev_prop(i, _KEY_CONNECTED)[:1] not in (b"", b"\0")
                   for i in _bt_nodes() if _is_tk_name(_node_name(i)))
    except Exception:
        return False


def is_tk_device(raw_name: str) -> bool:
    """True if a Raw Input device name is the TK-MS029 (2.4 GHz receiver or Bluetooth)."""
    up = (raw_name or "").upper()
    if any(i in up for i in RAW_IDS):
        return True
    # Bluetooth input devices are named by service, with the ids written VID& (not VID_):
    #   \\?\HID#{00001812-...}_Dev_VID&02...   Low Energy
    #   \\?\HID#{00001124-...}_VID&0002...     classic
    if "HID#{00001812" in up or "HID#{00001124" in up:
        try:
            return _is_tk_name(bt_owner_name(raw_name)) or _is_tk_name(product_string(raw_name))
        except Exception:
            return False
    return False


def link_of(raw_name: str) -> str:
    return "2.4 GHz" if any(i in (raw_name or "").upper() for i in RAW_IDS) else "Bluetooth"


# ---------------------------------------------------------------- receiver (read only)
class Receiver:
    """Read-only access to the receiver's vendor collections, for the Device Info
    page and to notice any report the mouse sends. Nothing is ever written."""

    def __init__(self):
        self.block_dev = None
        self.event_devs = []
        self.lock = threading.Lock()
        self.last_block = None
        self.events = []             # (time, page, bytes) recent vendor reports

    def open(self):
        self.close()
        cols = hid.enumerate(VID, PID)
        if not cols:
            raise NotFound("TK-MS029 receiver (25A7:FA61) not found")
        for d in cols:
            if d["usage_page"] == PAGE_BLOCK and not self.block_dev:
                h = hid.device()
                try:
                    h.open_path(d["path"])
                    self.block_dev = h
                except OSError:
                    pass
            elif d["usage_page"] in (PAGE_EVENTS, PAGE_EVENTS2):
                h = hid.device()
                try:
                    h.open_path(d["path"])
                    self.event_devs.append((d["usage_page"], h))
                except OSError:
                    pass
        return True

    def close(self):
        for h in [self.block_dev] + [h for _, h in self.event_devs]:
            try:
                if h:
                    h.close()
            except Exception:
                pass
        self.block_dev, self.event_devs = None, []

    @property
    def connected(self):
        return self.block_dev is not None or bool(self.event_devs)

    def read_block(self):
        if not self.block_dev:
            return None
        with self.lock:
            try:
                r = bytes(self.block_dev.get_feature_report(0x06, 8))
            except OSError:
                return None
        self.last_block = r
        return r

    def wait_event(self, timeout_ms=60000):
        """Blocks (no CPU) until a vendor report arrives on the main event page."""
        devs = [h for p, h in self.event_devs if p == PAGE_EVENTS] or [h for _, h in self.event_devs]
        if not devs:
            time.sleep(timeout_ms / 1000)
            return None
        r = devs[0].read(64, timeout_ms)
        if r:
            ev = (time.time(), PAGE_EVENTS, bytes(r))
            self.events.append(ev)
            del self.events[:-20]
            return ev
        return None


class NotFound(Exception):
    pass


# ---------------------------------------------------------------- Bluetooth battery
_BT_CACHE = {"t": 0.0, "v": None}


def bt_battery(max_age=300):
    """Battery % that Windows reports for the mouse over Bluetooth (None if not paired
    or not reported). Runs a tiny PowerShell query at most every few minutes."""
    now = time.time()
    if now - _BT_CACHE["t"] < max_age:
        return _BT_CACHE["v"]
    _BT_CACHE["t"] = now
    ps = ("$d=Get-PnpDevice -PresentOnly -ErrorAction SilentlyContinue | ?{$_.FriendlyName -match 'MS029'};"
          "foreach($x in $d){$p=Get-PnpDeviceProperty -InstanceId $x.InstanceId "
          "-KeyName '{104EA319-6EE2-4701-BD47-8DDBF425BBE5} 2' -ErrorAction SilentlyContinue;"
          "if($p.Data -ne $null){$p.Data;break}}")
    try:
        out = subprocess.run(["powershell", "-NoProfile", "-NonInteractive", "-Command", ps],
                             capture_output=True, text=True, timeout=15,
                             creationflags=0x08000000).stdout.strip()
        v = int(out.splitlines()[0]) if out else None
        _BT_CACHE["v"] = v if v is not None and 0 <= v <= 100 else None
    except Exception:
        _BT_CACHE["v"] = None
    return _BT_CACHE["v"]


def bt_devices():
    """The TK-MS029's Bluetooth pairings in Windows (one per channel it was paired on,
    named like "TK-MS029 BT1"), each with whether Windows says it's connected now.
    Returns None if the query failed. Takes about a second: call it off the UI thread."""
    ps = ("Get-PnpDevice -Class Bluetooth -ErrorAction SilentlyContinue | "
          "?{$_.FriendlyName -match 'MS029' -and $_.InstanceId -match '^BTH(ENUM|LE)\\\\DEV_'} | "
          "%{$c=(Get-PnpDeviceProperty -InstanceId $_.InstanceId "
          "-KeyName '{83DA6326-97A6-4088-9453-A1923F573B29} 15' -ErrorAction SilentlyContinue).Data;"
          "$_.FriendlyName + '|' + [int][bool]$c}")
    try:
        out = subprocess.run(["powershell", "-NoProfile", "-NonInteractive", "-Command", ps],
                             capture_output=True, text=True, timeout=15,
                             creationflags=0x08000000).stdout
    except Exception:
        return None
    devs = []
    for line in out.splitlines():
        name, _, c = line.strip().rpartition("|")
        if name:
            devs.append({"name": name, "connected": c == "1"})
    return sorted(devs, key=lambda d: d["name"])


# ---------------------------------------------------------------- carrying out a code
user32 = ctypes.WinDLL("user32", use_last_error=True)
HID_TO_VK = {}
for _i in range(26):
    HID_TO_VK[0x04 + _i] = 0x41 + _i                      # A..Z
for _i in range(9):
    HID_TO_VK[0x1E + _i] = 0x31 + _i                      # 1..9
HID_TO_VK[0x27] = 0x30
for _i in range(12):
    HID_TO_VK[0x3A + _i] = 0x70 + _i                      # F1..F12
HID_TO_VK.update({0x28: 0x0D, 0x29: 0x1B, 0x2A: 0x08, 0x2B: 0x09, 0x2C: 0x20, 0x2D: 0xBD, 0x2E: 0xBB,
                  0x2F: 0xDB, 0x30: 0xDD, 0x31: 0xDC, 0x33: 0xBA, 0x34: 0xDE, 0x35: 0xC0, 0x36: 0xBC,
                  0x37: 0xBE, 0x38: 0xBF, 0x46: 0x2C, 0x49: 0x2D, 0x4A: 0x24, 0x4B: 0x21, 0x4C: 0x2E,
                  0x4D: 0x23, 0x4E: 0x22, 0x4F: 0x27, 0x50: 0x25, 0x51: 0x28, 0x52: 0x26})
MOD_VK = [(0x01, 0x11), (0x02, 0x10), (0x04, 0x12), (0x08, 0x5B)]
CONSUMER_VK = {0xCD: 0xB3, 0xB5: 0xB0, 0xB6: 0xB1, 0xB7: 0xB2, 0xE2: 0xAD, 0xE9: 0xAF, 0xEA: 0xAE,
               0x183: 0xB5, 0x18A: 0xB4, 0x192: 0xB7, 0x194: 0xB6}
MASK_BTN = {0x01: "left", 0x02: "right", 0x04: "middle", 0x08: "back", 0x10: "forward"}
SPECIAL_KEYS = {0x08: (0x5B, 0x44), 0x09: (0x5B, 0x09), 0x0A: (0x12, 0x09)}   # Win+D, Win+Tab, Alt+Tab


class Executor:
    """Turns a function code into input, on behalf of one physical control.
    ctx provides speed_step(kind) and precision(on, speed) for the software sensitivity."""

    def __init__(self, mx, ctx=None):
        self.mx = mx                 # macros module (SendInput helpers)
        self.ctx = ctx
        self.fire = {}               # slot -> stop event for rapid fire while held

    def _combo_keys(self, code):
        mods, k = (code >> 8) & 0x0F, code & 0xFF
        keys = [vk for bit, vk in MOD_VK if mods & bit]
        vk = HID_TO_VK.get(k)
        if vk:
            keys.append(vk)
        return keys

    def press(self, slot, code, down):
        t, a, b = code >> 16, (code >> 8) & 0xFF, code & 0xFF
        mx = self.mx
        if code == 0:
            return
        if t == 0x10:
            mask = a | (b << 8)
            for bit, name in MASK_BTN.items():
                if mask & bit:
                    mx.mouse(name, down)
            if down and mask & 0x20:
                mx.wheel(1)
            if down and mask & 0x40:
                mx.wheel(-1)
        elif t == 0x60:
            if not down:
                return
            if a == 0x06:
                mx.wheel(-1, horizontal=True)
            elif a == 0x07:
                mx.wheel(1, horizontal=True)
            elif a in SPECIAL_KEYS:
                mx.combo(SPECIAL_KEYS[a])
        elif t == 0x70:
            keys = self._combo_keys(code)
            for vk in (keys if down else reversed(keys)):
                mx.key(vk, down)
        elif t == 0x80:
            if down:
                vk = CONSUMER_VK.get(a | (b << 8))
                if vk:
                    mx.key(vk, True)
                    mx.key(vk, False)
        elif t == 0x30:
            if down:
                stop = threading.Event()
                self.fire[slot] = stop
                threading.Thread(target=self._fire, args=(a, b, stop), daemon=True).start()
            elif slot in self.fire and b == 0:
                self.fire.pop(slot).set()
        elif t == 0x40:
            if down and self.ctx:
                self.ctx.speed_step({1: "cycle", 2: "up", 3: "down"}.get(a, "cycle"))
        elif t == 0x50:
            if self.ctx:
                self.ctx.precision(down, a or 4)

    def _fire(self, interval, count, stop):
        n = 0
        while not stop.is_set() and (count == 0 or n < count):
            self.mx.mouse("left", True)
            time.sleep(0.008)
            self.mx.mouse("left", False)
            n += 1
            stop.wait(max(5, interval) / 1000.0)

    def stop_all(self):
        for s in self.fire.values():
            s.set()
        self.fire.clear()
