<div align="center">

# TK-MS029 Control Center
### The software the TECKNET TK-MS029 never came with

**Button remapping · Thumb wheel · Gestures · Macros · Speed stages · Precision mode · Calibration · Pairing · Per-app profiles: in one fast, free app for Windows 10 and 11.**

<sub>For the **TECKNET TK-MS029** ergonomic wireless mouse (sold as the *TECKNET Ergo Tri-Mode Silent Mouse*), with 2.4 GHz and Bluetooth, a thumb scroll wheel and six DPI levels up to 4800.</sub>

[![Download for Windows](https://img.shields.io/badge/Download-Windows%20.exe-2fe0b0?style=for-the-badge&logo=windows&logoColor=white)](https://github.com/silverrrsurferrr/TK-MS029-Control-Center/releases/latest)
[![Latest release](https://img.shields.io/github/v/release/silverrrsurferrr/TK-MS029-Control-Center?style=for-the-badge&color=4d8dff)](https://github.com/silverrrsurferrr/TK-MS029-Control-Center/releases/latest)
[![Downloads](https://img.shields.io/github/downloads/silverrrsurferrr/TK-MS029-Control-Center/total?style=for-the-badge&color=ff4dff)](https://github.com/silverrrsurferrr/TK-MS029-Control-Center/releases)

![TK-MS029 Control Center: remap every button and the thumb wheel of the TECKNET TK-MS029 mouse](docs/customize.png)

</div>

---

## Get everything out of your TK-MS029

The **TECKNET TK-MS029** is a comfortable, MX-style ergonomic mouse: a big thumb rest, a **thumb scroll wheel**, forward and back buttons, a metal scroll wheel, a **DPI button** with six levels, silent clicks, a 700 mAh rechargeable battery, and one 2.4 GHz plus two Bluetooth connections. TECKNET doesn't make any software for it, so out of the box every button does one fixed thing.

**TK-MS029 Control Center** fixes that. It's a single, portable `.exe`: download it, double-click it, and you're in control. There's no installer, no account, no ads and no telemetry.

- 🖱️ **Remap 9 controls**: left, right, wheel click, wheel up / down, both thumb buttons, and **both directions of the thumb wheel**
- 🔒 **Only the TK-MS029 changes**: every other mouse on the PC keeps working exactly as before
- ✥ **Gesture button**: hold a button and swipe to switch desktops, open Task view, snap windows, control media and more
- ⚡ **Macros** recorded with real timing, plus type text, launch a program or open a website from any button
- 🎚️ **Speed stages**: switch sensitivity from a button, with an on-screen pop-up showing the effective DPI
- 🎯 **Precision (hold)**: slow the pointer right down while you hold a button, for pixel-exact work or aiming
- 📏 **Calibration suite**: measure your real DPI, rate your mouse pad, match sensitivity across games, and test buttons and both scroll wheels
- 📡 **Pairing guide** for the 2.4 GHz receiver and both Bluetooth channels, with a live check that the mouse is connected
- 🎮 **Per-app profiles** that switch automatically when you open a game or app
- 🔄 **Updates itself** from GitHub, checked against GitHub's checksum
- 🪶 **Light**: the settings window only exists while it's open; a tiny tray service does the rest

Not sure you have this mouse? See **[Is this my mouse?](#is-this-my-mouse)**

---

## Features

### Button remapping
Click a control on the picture of the mouse, or in the list, and choose what it does:

| # | Control | Out of the box |
| --- | --- | --- |
| 1 | Left button | Left click |
| 2 | Right button | Right click |
| 3 | Wheel click | Middle click |
| 4 / 5 | Wheel up / down | Scroll up / down |
| 6 | DPI button | Changes DPI inside the mouse (can't be remapped) |
| 7 | Thumb wheel rolled **back** (toward your wrist) | Scroll left |
| 8 | Thumb wheel rolled **forward** (toward the scroll wheel) | Scroll right |
| 9 | Front thumb button | Forward |
| 10 | Rear thumb button | Back |

Each one can be set to:

| Category | Actions |
| --- | --- |
| **Mouse** | Left, right and middle click, back, forward, double click, triple click |
| **Scroll** | Scroll up, down, left or right |
| **Sensitivity** | Speed cycle, speed up, speed down, **precision (hold)** |
| **Media** | Play / pause, next, previous, stop, mute, volume up / down |
| **Windows** | Show desktop, Task view, Alt + Tab, screenshot, close / minimize / maximize window, Run, This PC, Mail, Calculator |
| **Editing** | Copy, paste, cut, select all, undo, redo, save, new, open, print |
| **Shortcuts** | Any key combination, such as Ctrl + Shift + Esc |
| **Software actions** | Play a macro, type text, launch a program, open a website, rapid fire, **gestures** |

The thumb wheel's two directions are separate controls, so it can become a volume knob, a tab switcher, zoom, undo / redo, or anything else.

### Gesture button
Turn any button into a gesture button: **hold it, move the mouse up, down, left or right, and let go.** A press without moving counts as a click, so one button does five jobs:

| | Choose from |
| --- | --- |
| **Windows** | Task view, Alt + Tab, show desktop, next / previous virtual desktop, snap left / right, maximize, minimize, close window, File Explorer, screenshot |
| **Browser** | Back, forward, new tab, close tab, reopen closed tab, next / previous tab |
| **Editing and media** | Copy, paste, undo, redo, play / pause, next / previous track, volume, mute |
| **Macros** | Any macro you've recorded |

### Performance: speed stages, DPI and precision
![Performance: speed stages, the mouse's DPI level, precision mode and live status](docs/performance.png)

- **Speed stages**: up to 7 sensitivity stages, each with its own colour, switched with *Speed cycle / up / down* on any button and shown in an on-screen pop-up
- **Effective DPI** for every stage, worked out from the DPI level the mouse is on
- **One-click presets**: Office, FPS, Design and Big screen
- **DPI on the mouse**: tell the app which of the six levels (800, 1200, 1600, 2400, 3200, 4800) you picked with the DPI button, or **measure** it in Calibration
- **Precision (hold)**: pick the slow speed, then hold a button set to *Precision* for fine work
- **Live status**: receiver, connection (2.4 GHz or Bluetooth), DPI, remapping activity and battery

### Calibration
![Calibration: DPI accuracy, surface tracking, sensitivity matcher, button chatter, scroll wheel and straight-line tests](docs/calibration.png)

Six tools that measure your actual mouse instead of trusting the box. They follow the TK-MS029 even with other mice plugged in.

| Tool | What it tells you |
| --- | --- |
| **DPI accuracy** | Slide the mouse along a bank card or ruler 3 times to measure your **real DPI**, then save it so every speed stage shows the true effective DPI |
| **Surface tracking** | Swipe for 8 seconds and get a score for your pad and connection: **skipped reports** (wireless interference), **jumps and reversals** (surface problems) and top speed, with advice |
| **Sensitivity matcher** | Your **cm/360** and **eDPI**, and sensitivity converted between CS2, Valorant, Apex Legends, Overwatch 2, Call of Duty and more, using your measured DPI |
| **Button chatter** | Catches a **worn switch** that turns one click into two |
| **Scroll wheel** | Finds notches that **skip or scroll the wrong way**, on the main wheel and the thumb wheel |
| **Straight lines** | Shows how much your swipes **tilt and wobble** |

### Pairing
![Pairing: guided steps to connect the TK-MS029 over its 2.4 GHz receiver or Bluetooth, with live connection status](docs/pairing.png)

Mouse stopped connecting, or setting it up on Bluetooth? The **Pairing** page walks you through it and checks each step live:

- **2.4 GHz and Bluetooth guides** showing the mouse's underside: the on/off switch, the connection button and the **2.4G · BT1 · BT2** channel lights
- **Live check:** turns green the moment the app sees the mouse move, and tells you if it's on a different channel than the one you're setting up
- **Bluetooth pairings at a glance:** which of *TK-MS029 BT1* / *BT2* Windows has paired, and which is connected right now
- **One click to Windows Bluetooth settings**, plus troubleshooting for both connections
- When the mouse isn't connecting, the status in the sidebar takes you straight to Pairing

> The TK-MS029 pairs from its own connection button, so the app guides you rather than sending a pairing command to the receiver.

### Macros
- **Record** keystrokes and mouse clicks with their real timing, then edit every step
- Play **once**, **N times**, **while held** or **toggled** on and off
- Put any macro on any button or gesture

### Profiles and automatic switching
- Create as many profiles as you like (Work, Gaming, Photoshop…)
- **Link a profile to an app**: it switches the moment that app comes to the front, then switches back
- **Import and export** profiles as files to back them up or share them

### Tray, notifications and updates
![Settings: button remapping switch, tray, on-screen display and automatic updates](docs/settings.png)

- **Pause button remapping** from the tray menu or Settings to use the mouse exactly as it comes, without quitting
- **On-screen display** for speed stage and profile changes
- **Low battery alert** when Windows reports the level (over Bluetooth)
- **Starts with Windows**, hidden in the tray
- **Automatic updates** from this repository's releases, each checked against GitHub's SHA-256 checksum before it installs

### Pointer, scroll and polling test
- Windows pointer speed, *Enhance pointer precision*, scroll lines, horizontal scroll speed (for the thumb wheel) and double-click speed in one place
- **Polling test** that measures the TK-MS029's real report rate, with a live graph
- **Device info**: receiver, connection, remapping counters and recent activity

---

## How it works

TECKNET doesn't publish a configuration protocol for the TK-MS029, and the mouse keeps its DPI and report rate to itself. So this app **never writes anything to the mouse or its receiver**, and can't damage it. Everything happens on the PC:

- **Raw Input** tells the app which mouse each click and scroll came from.
- A **low-level mouse hook** holds a click of a *changed* button for the instant it takes to see which mouse sent it. A click from the TK-MS029 runs your new function; a click from any other mouse is passed on untouched.
- Buttons you leave alone, and all pointer movement, are never held. With nothing remapped, the hook isn't even installed.

Because of this, **the app has to be running** (it sits in the tray) for remaps, macros and profiles to work. Quit it, or pause remapping, and the mouse goes straight back to its normal behaviour.

---

## Download and install

1. Go to **[Releases](https://github.com/silverrrsurferrr/TK-MS029-Control-Center/releases/latest)** and download **`TK-MS029-Control-Center.exe`**.
2. Plug in the mouse's 2.4 GHz USB receiver (or pair the mouse over Bluetooth) and double-click the exe.
3. Change what you like and press **Apply** (or <kbd>Ctrl</kbd> + <kbd>S</kbd>).

**Requirements:** Windows 10 or 11 (64-bit) and a TECKNET TK-MS029. The WebView2 runtime is built into Windows 11 and most Windows 10 PCs.

Settings are kept in `%APPDATA%\TKMS029Control`. It runs side by side with [TM-025 Control Center](https://github.com/silverrrsurferrr/TM-025-Control-Center) without conflict.

> **"Windows protected your PC"?** The exe isn't code-signed yet, so SmartScreen may warn you the first time. Click **More info → Run anyway**. The full source code is in this repository if you'd rather check it or build it yourself.

---

## Is this my mouse?

You have a TK-MS029 if it matches this:

- **TECKNET** printed on the palm, a large sculpted thumb rest and a black matte finish
- A **thumb scroll wheel** on the left side, with **two thumb buttons** beside it (one in front, one behind)
- A metal scroll wheel with a small **DPI button** behind it, and **three blue charge lights** on the left side
- Underneath: an **ON / OFF** switch, a **connection button** with **2.4G · BT1 · BT2** lights, and a slot that stores the USB receiver
- **2.4 GHz USB-A receiver** plus **Bluetooth** (it shows up as *TK-MS029 BT1* / *BT2*)
- **4800 DPI** max in 6 levels, rechargeable **700 mAh** battery over USB-C, about **95 g** and **12.5 × 8.3 × 4.6 cm**
- Model **TK-MS029** on the label underneath; the receiver appears in Windows as *Compx 2.4G Receiver* (USB ID `25A7:FA61`)

---

## FAQ

**Is there a driver or software for the TECKNET TK-MS029?**
TECKNET doesn't offer one; the mouse uses Windows' built-in driver. TK-MS029 Control Center adds the customization other mice get from their own software: button remapping, the thumb wheel, gestures, macros and per-app profiles.

**How do I remap the thumb wheel or side buttons?**
Open the app → **Customize** → click the thumb wheel or a thumb button on the picture → choose a function → **Apply**. Rolling the thumb wheel forward and back are separate controls.

**Which way does the thumb wheel scroll?**
Rolled **forward** (toward the scroll wheel) it scrolls **right**; rolled **back** it scrolls **left**. To reverse it, swap the two on **Customize**.

**How do I change the DPI on the TK-MS029?**
Press the DPI button behind the scroll wheel: it steps through 800, 1200, 1600, 2400, 3200 and 4800 DPI (1600 out of the box). The app can't change the mouse's DPI directly, but **speed stages** give you button-switchable sensitivity on top of it, with a pop-up on screen.

**Can I change the polling rate?**
No. The report rate is fixed inside the mouse. The **Polling Test** page shows what it actually sends.

**Will my other mouse be affected?**
No. Remapping is per device: clicks from any other mouse pass through untouched. Only the Windows pointer settings (and speed stages, which use them) are system-wide.

**Does it need to stay running?**
Yes, for remaps, gestures, macros and profiles, because the mouse has no memory for settings. It sits in the tray and uses almost no CPU. Quit it and the mouse works exactly as it came.

**Can I see the battery level?**
Over Bluetooth, if Windows reports it, the app shows it and can warn you when it's low. The 2.4 GHz receiver doesn't report battery, so there the three charge lights on the side of the mouse are the indicator.

**Does it work over Bluetooth?**
Yes. Remapping works the same over the 2.4 GHz receiver and over Bluetooth.

**How do I pair the TK-MS029 with Bluetooth?**
Switch it on, press the connection button underneath until the **BT1** or **BT2** light is on, then hold the button for 3–5 seconds until the light blinks quickly. In Windows, open **Bluetooth settings → Add device → Bluetooth** and pick *TK-MS029 BT1* (or BT2). The app's **Pairing** page shows each step and confirms when it's connected.

**My TK-MS029 won't connect. What should I check?**
Open **Pairing** (or click the status in the sidebar). Check that the light underneath is on the channel you want (2.4G, BT1 or BT2), that the receiver is plugged in for 2.4G, and that the mouse is charged. For Bluetooth, removing the old pairing in Windows and pairing again usually fixes it.

**How do I update TK-MS029 Control Center?**
You don't have to. The app checks its GitHub releases a few times a day and updates itself while its window is closed, keeping your profiles and settings. You can also press **Check for updates** in **Settings → Updates**. Every download is checked against the SHA-256 checksum GitHub publishes before it replaces anything.

---

## Build from source

```powershell
git clone https://github.com/silverrrsurferrr/TK-MS029-Control-Center.git
cd TK-MS029-Control-Center
pip install -r requirements.txt
python app.py            # open the app
python app.py --tray     # start in the tray only
```

Build the single-file exe:

```powershell
pip install pyinstaller
python -m PyInstaller --noconfirm --windowed --onefile --name "TK-MS029-Control-Center" --icon icon.ico --add-data "ui;ui" --add-data "icon.ico;." --exclude-module pystray --exclude-module tkinter app.py
```

<details>
<summary>Project layout</summary>

| File | Purpose |
| --- | --- |
| `app.py` | Entry point |
| `service.py` | Background tray service: remapping, actions, profiles, speed stages, pop-ups |
| `remap.py` | Per-device remapping (low-level hook + Raw Input) |
| `tkms029.py` | TK-MS029 facts, read-only receiver access, button functions |
| `control_ui.py` | Settings window |
| `core.py` | Settings storage and profile model |
| `macros.py` | Macro playback and SendInput helpers |
| `rawinput_meter.py` | Report-rate meter and calibration recorder |
| `winmouse.py`, `winframe.py`, `updater.py` | Windows pointer settings, window frame, self-update from GitHub releases |
| `ui/` | Interface (HTML / CSS / JS), including the calibration tools |

</details>

---

<sub>TK-MS029 Control Center is an independent, unofficial project and is not affiliated with or endorsed by TECKNET. The brand name and product photo are used only to identify compatible hardware.</sub>

<sub>Keywords: TECKNET TK-MS029 software, TK-MS029 driver, TKMS029 mouse software, TECKNET mouse software, TECKNET mouse driver download, TECKNET Ergo Tri-Mode Silent Mouse software, TECKNET ergonomic wireless mouse button remapping, thumb wheel remap Windows, side scroll wheel mouse software, mouse gesture button Windows, free mouse macro software, per-app mouse profiles, mouse DPI accuracy test, cm/360 sensitivity converter, Bluetooth 2.4G ergonomic mouse customization, Compx 2.4G Receiver.</sub>
