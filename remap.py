"""
Per-device button remapping for the TK-MS029, in software.

Windows has no API that says which mouse a click came from *and* lets you block
it. So two sources are paired on one thread:

  * a low-level mouse hook (WH_MOUSE_LL) sees every click and can swallow it,
    but doesn't know the device;
  * Raw Input (WM_INPUT) says which device sent each click, but can't block it.

For a button that the active profile changes, the hook holds the click for the
instant it takes the matching WM_INPUT to arrive (usually well under 1 ms). If it
came from the TK-MS029 the app carries out the new function; if it came from any
other mouse the original click is replayed untouched. Clicks on buttons that keep
their normal function, and all pointer movement, are never held.

Nothing runs at all while no button is remapped: the hook and Raw Input are only
registered while they are needed.
"""
from __future__ import annotations

import collections
import ctypes
import queue
import threading
import time
from ctypes import wintypes as W

import tkms029 as P

user32 = ctypes.WinDLL("user32", use_last_error=True)
kernel32 = ctypes.WinDLL("kernel32", use_last_error=True)

LRESULT = ctypes.c_ssize_t
ULONG_PTR = ctypes.c_size_t
WNDPROC = ctypes.WINFUNCTYPE(LRESULT, W.HWND, W.UINT, W.WPARAM, W.LPARAM)
HOOKPROC = ctypes.WINFUNCTYPE(LRESULT, ctypes.c_int, W.WPARAM, W.LPARAM)

WH_MOUSE_LL = 14
WM_INPUT, WM_TIMER, WM_CLOSE, WM_DESTROY, WM_APP = 0x00FF, 0x0113, 0x0010, 0x0002, 0x8000
WM_MOUSEMOVE = 0x0200
WM_LBUTTONDOWN, WM_LBUTTONUP = 0x0201, 0x0202
WM_RBUTTONDOWN, WM_RBUTTONUP = 0x0204, 0x0205
WM_MBUTTONDOWN, WM_MBUTTONUP = 0x0207, 0x0208
WM_MOUSEWHEEL, WM_XBUTTONDOWN, WM_XBUTTONUP, WM_MOUSEHWHEEL = 0x020A, 0x020B, 0x020C, 0x020E
LLMHF_INJECTED, LLMHF_LOWER_IL_INJECTED = 0x01, 0x02
RID_INPUT, RIDI_DEVICENAME, RIM_TYPEMOUSE = 0x10000003, 0x20000007, 0
RIDEV_INPUTSINK, RIDEV_REMOVE = 0x00000100, 0x00000001
HWND_MESSAGE = W.HWND(-3)
WM_RECONF = WM_APP + 7
TIMER_FLUSH = 1
HOLD_MS = 120          # give up waiting for Raw Input after this and replay the click
RAW_KEEP_S = 0.5

# Raw Input button flags -> (slot, phase)
RAW_BTN = [(0x0001, 0, "d"), (0x0002, 0, "u"), (0x0004, 1, "d"), (0x0008, 1, "u"),
           (0x0010, 2, "d"), (0x0020, 2, "u"), (0x0040, 3, "d"), (0x0080, 3, "u"),
           (0x0100, 4, "d"), (0x0200, 4, "u")]
RI_WHEEL, RI_HWHEEL = 0x0400, 0x0800
MSG_BTN = {WM_LBUTTONDOWN: (0, "d"), WM_LBUTTONUP: (0, "u"), WM_RBUTTONDOWN: (1, "d"),
           WM_RBUTTONUP: (1, "u"), WM_MBUTTONDOWN: (2, "d"), WM_MBUTTONUP: (2, "u")}
# re-injection flags per slot (down, up, xbutton data)
INJ = {0: (0x0002, 0x0004, 0), 1: (0x0008, 0x0010, 0), 2: (0x0020, 0x0040, 0),
       3: (0x0080, 0x0100, 1), 4: (0x0080, 0x0100, 2)}
MAGIC = 0x7E029


class MSLLHOOKSTRUCT(ctypes.Structure):
    _fields_ = [("pt", W.POINT), ("mouseData", W.DWORD), ("flags", W.DWORD),
                ("time", W.DWORD), ("dwExtraInfo", ULONG_PTR)]


class WNDCLASSEXW(ctypes.Structure):
    _fields_ = [("cbSize", W.UINT), ("style", W.UINT), ("lpfnWndProc", WNDPROC),
                ("cbClsExtra", ctypes.c_int), ("cbWndExtra", ctypes.c_int),
                ("hInstance", W.HINSTANCE), ("hIcon", W.HICON), ("hCursor", W.HANDLE),
                ("hbrBackground", W.HBRUSH), ("lpszMenuName", W.LPCWSTR),
                ("lpszClassName", W.LPCWSTR), ("hIconSm", W.HICON)]


class RAWINPUTDEVICE(ctypes.Structure):
    _fields_ = [("usUsagePage", W.USHORT), ("usUsage", W.USHORT),
                ("dwFlags", W.DWORD), ("hwndTarget", W.HWND)]


class RAWINPUTHEADER(ctypes.Structure):
    _fields_ = [("dwType", W.DWORD), ("dwSize", W.DWORD),
                ("hDevice", W.HANDLE), ("wParam", W.WPARAM)]


class RAWMOUSE(ctypes.Structure):
    _fields_ = [("usFlags", W.USHORT), ("_pad", W.USHORT), ("usButtonFlags", W.USHORT),
                ("usButtonData", W.USHORT), ("ulRawButtons", W.ULONG),
                ("lLastX", W.LONG), ("lLastY", W.LONG), ("ulExtraInformation", W.ULONG)]


class RAWINPUT(ctypes.Structure):
    _fields_ = [("header", RAWINPUTHEADER), ("mouse", RAWMOUSE)]


class MOUSEINPUT(ctypes.Structure):
    _fields_ = [("dx", W.LONG), ("dy", W.LONG), ("mouseData", W.DWORD),
                ("dwFlags", W.DWORD), ("time", W.DWORD), ("dwExtraInfo", ULONG_PTR)]


class INPUT(ctypes.Structure):
    class _U(ctypes.Union):
        _fields_ = [("mi", MOUSEINPUT), ("pad", ctypes.c_byte * 32)]
    _anonymous_ = ("u",)
    _fields_ = [("type", W.DWORD), ("u", _U)]


def _sig(fn, res, *args):
    fn.restype, fn.argtypes = res, args


_sig(user32.SetWindowsHookExW, W.HANDLE, ctypes.c_int, HOOKPROC, W.HINSTANCE, W.DWORD)
_sig(user32.UnhookWindowsHookEx, W.BOOL, W.HANDLE)
_sig(user32.CallNextHookEx, LRESULT, W.HANDLE, ctypes.c_int, W.WPARAM, W.LPARAM)
_sig(user32.DefWindowProcW, LRESULT, W.HWND, W.UINT, W.WPARAM, W.LPARAM)
_sig(user32.CreateWindowExW, W.HWND, W.DWORD, W.LPCWSTR, W.LPCWSTR, W.DWORD, ctypes.c_int,
     ctypes.c_int, ctypes.c_int, ctypes.c_int, W.HWND, W.HMENU, W.HINSTANCE, W.LPVOID)
_sig(user32.RegisterClassExW, W.ATOM, ctypes.POINTER(WNDCLASSEXW))
_sig(user32.RegisterRawInputDevices, W.BOOL, ctypes.POINTER(RAWINPUTDEVICE), W.UINT, W.UINT)
_sig(user32.GetRawInputData, W.UINT, W.HANDLE, W.UINT, ctypes.c_void_p, ctypes.POINTER(W.UINT), W.UINT)
_sig(user32.GetRawInputDeviceInfoW, W.UINT, W.HANDLE, W.UINT, ctypes.c_void_p, ctypes.POINTER(W.UINT))
_sig(user32.PostMessageW, W.BOOL, W.HWND, W.UINT, W.WPARAM, W.LPARAM)
_sig(user32.SetTimer, ctypes.c_size_t, W.HWND, ctypes.c_size_t, W.UINT, W.LPVOID)
_sig(user32.KillTimer, W.BOOL, W.HWND, ctypes.c_size_t)
_sig(user32.SendInput, W.UINT, W.UINT, ctypes.POINTER(INPUT), ctypes.c_int)
_sig(kernel32.GetModuleHandleW, W.HMODULE, W.LPCWSTR)


def device_name(h) -> str:
    size = W.UINT(0)
    user32.GetRawInputDeviceInfoW(h, RIDI_DEVICENAME, None, ctypes.byref(size))
    if not size.value:
        return ""
    buf = ctypes.create_unicode_buffer(size.value + 1)
    user32.GetRawInputDeviceInfoW(h, RIDI_DEVICENAME, buf, ctypes.byref(size))
    return buf.value


class DeviceCache:
    """Raw Input device handle -> is it the TK-MS029?"""

    def __init__(self):
        self.known = {}

    def is_tk(self, h):
        v = self.known.get(h)
        if v is None:
            name = device_name(h)
            v = P.is_tk_device(name)
            self.known[h] = v
            if v:
                self.known[("link", h)] = P.link_of(name)
        return v


class RemapEngine:
    """Runs its own thread (hook + Raw Input + message loop). Call configure() with
    {slot: ("code", int) | ("action", None)} for every slot that isn't left as it is."""

    def __init__(self, on_press, on_activity=None, on_note=None):
        self.on_press = on_press            # (slot, mapping, down) on a worker thread
        self.on_activity = on_activity      # (link) when the TK-MS029 is seen, rate limited
        self.on_note = on_note or (lambda s: None)
        self.map = {}
        self.devices = DeviceCache()
        self.hwnd = None
        self.hook = None
        self.thread = None
        self.raw_q = collections.deque()     # (t, slot, phase, is_tk, delta)
        self.hold_q = collections.deque()    # (t, slot, phase, delta)
        self.tk_down = {}                    # slot -> mapping used for the press
        self.wheel_acc = collections.defaultdict(int)
        self.work = queue.Queue()
        self.stats = {"tk_events": 0, "other_events": 0, "replayed": 0, "timeouts": 0}
        self._last_act = 0.0
        self._hookproc = HOOKPROC(self._hook_cb)
        self._wndproc = WNDPROC(self._wnd)
        threading.Thread(target=self._worker, daemon=True, name="remap-work").start()

    # ---------------------------------------------------------------- public
    def configure(self, mapping: dict):
        self.map = dict(mapping)
        if self.map and not (self.thread and self.thread.is_alive()):
            self.thread = threading.Thread(target=self._run, daemon=True, name="remap")
            self.thread.start()
        elif self.hwnd:
            user32.PostMessageW(self.hwnd, WM_RECONF, 0, 0)

    @property
    def active(self):
        return bool(self.hook)

    def stop(self):
        self.map = {}
        if self.hwnd:
            user32.PostMessageW(self.hwnd, WM_RECONF, 0, 0)

    # ---------------------------------------------------------------- thread
    def _run(self):
        hinst = kernel32.GetModuleHandleW(None)
        wc = WNDCLASSEXW(cbSize=ctypes.sizeof(WNDCLASSEXW), lpfnWndProc=self._wndproc,
                         hInstance=hinst, lpszClassName="TKMS029.Remap")
        user32.RegisterClassExW(ctypes.byref(wc))
        self.hwnd = user32.CreateWindowExW(0, "TKMS029.Remap", "", 0, 0, 0, 0, 0,
                                           HWND_MESSAGE, None, hinst, None)
        self._enable(True)
        msg = W.MSG()
        while user32.GetMessageW(ctypes.byref(msg), None, 0, 0) > 0:
            user32.TranslateMessage(ctypes.byref(msg))
            user32.DispatchMessageW(ctypes.byref(msg))
        self._enable(False)
        self.hwnd = None

    def _enable(self, on):
        rid = RAWINPUTDEVICE(1, 2, RIDEV_INPUTSINK if on else RIDEV_REMOVE, self.hwnd if on else None)
        if on and not self.hook:
            user32.RegisterRawInputDevices(ctypes.byref(rid), 1, ctypes.sizeof(rid))
            self.hook = user32.SetWindowsHookExW(WH_MOUSE_LL, self._hookproc,
                                                 kernel32.GetModuleHandleW(None), 0)
            if not self.hook:
                self.on_note(f"Couldn't start button remapping (error {ctypes.get_last_error()})")
            else:
                self.on_note("Button remapping on")
        elif not on and self.hook:
            user32.UnhookWindowsHookEx(self.hook)
            self.hook = None
            user32.RegisterRawInputDevices(ctypes.byref(rid), 1, ctypes.sizeof(rid))
            self._flush(force=True)
            self.on_note("Button remapping off (no button is changed)")

    def _wnd(self, hwnd, msg, wp, lp):
        try:
            if msg == WM_INPUT:
                self._raw(lp)
            elif msg == WM_TIMER and wp == TIMER_FLUSH:
                self._flush()
                return 0
            elif msg == WM_RECONF:
                if self.map and not self.hook:
                    self._enable(True)
                elif not self.map and self.hook and not self.tk_down:
                    self._enable(False)
                return 0
        except Exception as e:
            self.on_note(f"Remap error: {e}")
        return user32.DefWindowProcW(hwnd, msg, wp, lp)

    # ---------------------------------------------------------------- matching
    def _watched(self, slot):
        return slot in self.map or slot in self.tk_down

    def _hook_cb(self, code, wp, lp):
        if code < 0 or wp == WM_MOUSEMOVE:
            return user32.CallNextHookEx(None, code, wp, lp)
        try:
            ms = ctypes.cast(lp, ctypes.POINTER(MSLLHOOKSTRUCT)).contents
            if ms.flags & (LLMHF_INJECTED | LLMHF_LOWER_IL_INJECTED):
                return user32.CallNextHookEx(None, code, wp, lp)
            ev = self._event_of(wp, ms.mouseData)
            if ev and self._watched(ev[0]):
                slot, phase, delta = ev
                hit = self._take(self.raw_q, slot, phase)
                if hit is not None:
                    if hit[3]:
                        self._tk(slot, phase, delta)
                        return 1
                    return user32.CallNextHookEx(None, code, wp, lp)
                self.hold_q.append((time.perf_counter(), slot, phase, delta))
                if self.hwnd:
                    user32.SetTimer(self.hwnd, TIMER_FLUSH, 30, None)
                return 1
        except Exception:
            pass
        return user32.CallNextHookEx(None, code, wp, lp)

    @staticmethod
    def _event_of(wp, data):
        if wp in MSG_BTN:
            s, p = MSG_BTN[wp]
            return s, p, 0
        if wp in (WM_XBUTTONDOWN, WM_XBUTTONUP):
            x = (data >> 16) & 0xFFFF
            if x not in (1, 2):
                return None
            return (3 if x == 1 else 4), ("d" if wp == WM_XBUTTONDOWN else "u"), 0
        if wp in (WM_MOUSEWHEEL, WM_MOUSEHWHEEL):
            delta = ctypes.c_short((data >> 16) & 0xFFFF).value
            if not delta:
                return None
            if wp == WM_MOUSEHWHEEL:
                return (6 if delta > 0 else 5), "w", delta
            return (7 if delta > 0 else 8), "w", delta
        return None

    @staticmethod
    def _take(q, slot, phase):
        now = time.perf_counter()
        while q and now - q[0][0] > RAW_KEEP_S:
            q.popleft()
        for i, e in enumerate(q):
            if e[1] == slot and e[2] == phase:
                del q[i]
                return e
        return None

    def _raw(self, lp):
        ri = RAWINPUT()
        size = W.UINT(ctypes.sizeof(ri))
        if user32.GetRawInputData(lp, RID_INPUT, ctypes.byref(ri), ctypes.byref(size),
                                  ctypes.sizeof(RAWINPUTHEADER)) <= 0 or ri.header.dwType != RIM_TYPEMOUSE:
            return
        m = ri.mouse
        f = m.usButtonFlags
        tk = self.devices.is_tk(ri.header.hDevice)
        if tk:
            now = time.time()
            if self.on_activity and now - self._last_act > 2:
                self._last_act = now
                self.on_activity(self.devices.known.get(("link", ri.header.hDevice), "2.4 GHz"))
        if not f:
            return
        evs = [(s, p, 0) for bit, s, p in RAW_BTN if f & bit]
        if f & (RI_WHEEL | RI_HWHEEL):
            d = ctypes.c_short(m.usButtonData).value
            if d:
                if f & RI_HWHEEL:
                    evs.append(((6 if d > 0 else 5), "w", d))
                else:
                    evs.append(((7 if d > 0 else 8), "w", d))
        self._raw_events(evs, tk)

    def _raw_events(self, evs, tk):
        for slot, phase, delta in evs:
            if not self._watched(slot):
                continue
            self.stats["tk_events" if tk else "other_events"] += 1
            held = self._take(self.hold_q, slot, phase)
            if held is not None:
                if tk:
                    self._tk(slot, phase, held[3] or delta)
                else:
                    self._replay(slot, phase, held[3] or delta)
            else:
                self.raw_q.append((time.perf_counter(), slot, phase, tk, delta))
        if not self.hold_q and self.hwnd:
            user32.KillTimer(self.hwnd, TIMER_FLUSH)

    def _flush(self, force=False):
        """Clicks held too long without a Raw Input match: let them through."""
        now = time.perf_counter()
        while self.hold_q and (force or (now - self.hold_q[0][0]) * 1000 > HOLD_MS):
            _, slot, phase, delta = self.hold_q.popleft()
            self.stats["timeouts"] += 1
            self._replay(slot, phase, delta)
        if not self.hold_q and self.hwnd:
            user32.KillTimer(self.hwnd, TIMER_FLUSH)

    def _replay(self, slot, phase, delta):
        self.stats["replayed"] += 1
        i = INPUT(type=0)
        if phase == "w":
            flags = 0x1000 if slot in (5, 6) else 0x0800
            i.mi = MOUSEINPUT(0, 0, ctypes.c_uint32(delta).value, flags, 0, MAGIC)
        else:
            d, u, x = INJ[slot]
            i.mi = MOUSEINPUT(0, 0, x, d if phase == "d" else u, 0, MAGIC)
        user32.SendInput(1, ctypes.byref(i), ctypes.sizeof(INPUT))

    # ---------------------------------------------------------------- TK-MS029 events
    def _tk(self, slot, phase, delta):
        if phase == "d":
            mp = self.map.get(slot)
            if mp is None:                 # mapping removed meanwhile: behave normally
                self._replay(slot, phase, delta)
                return
            self.tk_down[slot] = mp
            self.work.put((slot, mp, True))
        elif phase == "u":
            mp = self.tk_down.pop(slot, None)
            if mp is None:
                mp = self.map.get(slot)
                if mp is None:
                    self._replay(slot, phase, delta)
                    return
            self.work.put((slot, mp, False))
            if not self.map and self.hwnd:
                user32.PostMessageW(self.hwnd, WM_RECONF, 0, 0)
        else:
            mp = self.map.get(slot)
            if mp is None:
                self._replay(slot, phase, delta)
                return
            self.wheel_acc[slot] += abs(delta)
            while self.wheel_acc[slot] >= 120:
                self.wheel_acc[slot] -= 120
                self.work.put((slot, mp, True))
                self.work.put((slot, mp, False))

    def _worker(self):
        while True:
            slot, mp, down = self.work.get()
            try:
                self.on_press(slot, mp, down)
            except Exception as e:
                self.on_note(f"Button action failed: {e}")
