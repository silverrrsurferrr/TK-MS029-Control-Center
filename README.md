<div align="center">

# TK-MS029 Control Center
### The software the TECKNET TK-MS029 never came with

**Button remapping · Gestures · Macros · Speed stages · Precision mode · Calibration · Per-app profiles: in one free app for Windows 10 and 11.**

![TK-MS029 Control Center: speed stages, DPI level and live status](docs/performance.png)

</div>

---

## What it does

The **TECKNET TK-MS029** is an ergonomic wireless mouse with a **thumb (side) scroll wheel**, back and forward buttons, a DPI button (6 levels, 800 to 4800 DPI), a 2.4 GHz receiver and two Bluetooth channels. TECKNET ships no software for it. **TK-MS029 Control Center** adds everything a gaming-mouse app has:

- 🖱️ **Remap 9 controls**: left, right, wheel click, wheel up / down, back, forward, and the thumb wheel's left / right
- ✥ **Gesture button**: hold a button and swipe to switch desktops, open Task view, control media and more
- ⚡ **Macros** recorded with real timing, plus type text, launch a program or open a website from any button
- 🎚️ **Speed stages**: software sensitivity stages you cycle from a button, with an on-screen pop-up
- 🎯 **Precision (hold)**: slow the pointer right down while a button is held
- 📏 **Calibration suite**: measure your real DPI, rate your mouse pad, match sensitivity across games, test buttons and both scroll wheels
- 🎮 **Per-app profiles** that switch automatically when you open a game or app
- 🔒 **Only the TK-MS029 is affected**: every other mouse on the PC keeps working exactly as before

## How it works

TECKNET publishes no configuration protocol for this mouse, and its DPI and report rate are fixed inside the mouse. So this app **never writes anything to the mouse or receiver**. Everything happens on the PC:

- **Raw Input** tells the app which mouse each click came from.
- A **low-level mouse hook** holds a click of a *changed* button for the instant it takes to see which mouse sent it. A click from the TK-MS029 runs your new function; a click from any other mouse is passed on untouched.
- Buttons you leave alone, and all pointer movement, are never held. With nothing remapped, the hook isn't even installed.

Because of this, **the app has to be running** (it sits in the tray) for remaps, macros and profiles to work. *Pause button remapping* in the tray menu turns it all off instantly.

## Pages

| Page | |
| --- | --- |
| **Performance** | Speed stages (Windows pointer speed per stage, with effective DPI), the DPI level the mouse is on, Precision speed, live status |
| **Customize** | Click a control on the picture and choose: mouse buttons, scroll, speed stages, media, Windows and editing shortcuts, any key combination, rapid fire, precision, macros, text, launch, website, gestures |
| **Macros** | Record and edit keystroke and click sequences; play once, N times, while held or toggled |
| **Pointer & Scroll** | Windows pointer speed, acceleration, scroll lines, horizontal scroll and double-click speed |
| **Calibration** | DPI accuracy, surface tracking, sensitivity matcher, button chatter, scroll wheels, straight lines (follows the TK-MS029 even with other mice plugged in) |
| **Profiles** | As many as you like, linked to apps for automatic switching; import and export |
| **Polling Test** | The TK-MS029's real report rate, with a live graph |
| **Device Info** | Receiver, connection, remapping counters and recent activity |
| **Settings** | Tray, start with Windows, on-screen display, battery alert, updates |

## Install

1. Download **`TK-MS029-Control-Center.exe`** from Releases (or build it, below).
2. Plug in the TK-MS029's 2.4 GHz receiver (or pair it over Bluetooth) and run the exe.
3. Change what you like and press **Apply** (or <kbd>Ctrl</kbd> + <kbd>S</kbd>).

Settings live in `%APPDATA%\TKMS029Control`. It runs side by side with *TM-025 Control Center* without conflict.

## Notes and limits

- **DPI and report rate** are set by the mouse itself (DPI button). The app's speed stages work through the Windows pointer speed, so they affect every mouse while active.
- **Battery level** isn't exposed by the 2.4 GHz receiver (its only readable report is a fixed stored block). Over Bluetooth, the app shows the level Windows reports, if any. The mouse's LED flashes red when the battery is low.
- **The DPI button and the Bluetooth/2.4 GHz switch** work inside the mouse and never reach the PC, so they can't be remapped.
- Click remapping is per device, but Windows pointer speed, scroll and double-click settings are system-wide.

## Build from source

```powershell
pip install -r requirements.txt
python app.py            # open the app
python app.py --tray     # start in the tray only
python -m PyInstaller --noconfirm --windowed --onefile --name "TK-MS029-Control-Center" --icon icon.ico --add-data "ui;ui" --add-data "icon.ico;." --exclude-module pystray --exclude-module tkinter app.py
```

| File | Purpose |
| --- | --- |
| `app.py` | Entry point |
| `service.py` | Tray service: remapping, actions, profiles, speed stages, pop-ups |
| `remap.py` | Per-device remapping (low-level hook + Raw Input) |
| `tkms029.py` | TK-MS029 facts, read-only receiver access, button functions |
| `control_ui.py` | Settings window |
| `core.py` | Settings storage and profile model |
| `macros.py` | Macro playback and SendInput helpers |
| `rawinput_meter.py` | Report-rate meter and calibration recorder |
| `winmouse.py`, `winframe.py`, `updater.py` | Windows pointer settings, window frame, self-update |
| `ui/` | Interface (HTML / CSS / JS) |

<sub>TK-MS029 Control Center is an independent, unofficial project, not affiliated with or endorsed by TECKNET. The brand name is used only to identify compatible hardware.</sub>
