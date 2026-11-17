---
id: 2
title: How do we lock each screen into its page, fullscreen and touch-safe?
labels: [wayfinder:research]
parent: map
status: closed
assignee:
blocked_by: []
---

## Question

Cover three device setups:

- **(a)** A Windows 11 PC with two monitors, running Edge or Chrome. How do we open two fullscreen kiosk windows at login, each pinned to a specific display (Leaderboard on one, Plinth on the other)?
- **(b)** An iPad in Safari.
- **(c)** An Android tablet in Chrome.

For each one, answer:
- How do we keep the device locked to the one page?
- How do we keep the screen from sleeping or dimming?
- How do we stop touch gestures from breaking the page? The gestures to cover are pinch zoom, double-tap zoom, the long-press menu, text selection, pull-to-refresh, and swipe-back/forward.

Separate what the page can do itself (CSS, JS, the Screen Wake Lock API, a web app manifest) from what must be set on the device or browser.

## Resolution

Full findings, sources and a "Verify on hardware" list are on branch `research/screen-lockdown`, file `research/screen-lockdown.md` (commit `3743514`). None of this has been tried on real hardware yet.

### Every page

These go on every page:
- `touch-action: none`
- `overscroll-behavior: none`
- `user-select: none`, with the `-webkit-` prefix
- `-webkit-touch-callout: none`
- a `contextmenu` block
- a Wake Lock that's re-requested whenever the page becomes visible again, used only if `navigator.wakeLock` exists

The name is typed on the in-page keyboard and the page has no `<input>`, so the Windows touch keyboard never appears.

### Windows PC with Edge

- **Launch:** two kiosk windows, each opened with `msedge.exe --kiosk <url> --edge-kiosk-type=fullscreen --no-first-run --window-position=X,Y --user-data-dir=<separate dir each>`. Without separate data dirs, the second launch is swallowed by the first.
- **Start-up:** a `.cmd` file in the Startup folder (or a `schtasks /sc onlogon` task) starts Node, waits until the server answers, then opens both windows. Sysinternals Autologon handles sign-in.
- **Screens awake:** set the `powercfg` monitor and standby timeouts to `0`.
- **Touch:** turn off the edge swipes and three- and four-finger gestures in Settings. Map the touchscreen to the Plinth monitor in Tablet PC Settings.
- **Limits:**
  - This machine is Windows 11 **Home**, so it can't use Assigned Access or the edge-swipe policy.
  - Nothing relaunches a kiosk window that gets closed.
  - Kiosk mode wipes `localStorage` when the window closes.
- **Displays measured on this laptop:**
  - DISPLAY1 is 2880×1800 at 150% scaling.
  - DISPLAY2 is 1920×1080, starting at x=2880.
  - The evidence on whether Edge honours `--window-position` in kiosk mode is mixed. If it doesn't, fall back to `--app=<url> --start-fullscreen`.

### iPad

- **Lock:** Add to Home Screen (it opens as a web app on iPadOS 26), then Guided Access with Software Keyboards off.
- **Screen awake:** set Auto-Lock to Never, and also set Guided Access Display Auto-Lock.
- **Avoid:** don't use the Fullscreen API.
- **Zoom:** iOS ignores `user-scalable=no`, so rely on `touch-action` plus a `gesturestart` backstop.

### Android

- **Lock:** in Chrome, set `chrome://flags/#unsafely-treat-insecure-origin-as-secure` to the PC's address. Install the Plinth as an app with manifest `display: "fullscreen"`, then use App pinning with a PIN.
- **Screen awake:** turn on Developer options > Stay awake.
- **Limit:** the page can't block the system Back gesture.

### Secure context

`http://localhost` is a secure context, but `http://<LAN IP>` is not.

- **On the PC:** open both pages via `localhost`.
- **In the pages:** use relative URLs. Make idempotency keys with `crypto.getRandomValues()`, because `randomUUID()` is missing over a LAN IP.
- **On the server:** listen on the LAN interface for the tablet route.
- **On the iPad:** it gets no Wake Lock over the LAN. The device settings keep the screen on instead.
