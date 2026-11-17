# How do we lock each screen into its page, fullscreen and touch-safe?

Research for wayfinder ticket 02. Checked 2026-11-17.

Setup: a Node server on the Windows 11 PC serves the Leaderboard and the Plinth over a closed Wi-Fi network, offline, over plain `http://`. The Plinth is either a second (touch) monitor on the PC or a tablet (iPad or Android, not yet chosen). The Plinth has its own on-screen keyboard; nothing should ever raise the system keyboard.

## Answer

| | Lock to the page | Keep the screen on | Touch gestures |
|---|---|---|---|
| **(a) Windows PC + Edge** | Two Edge instances: `--kiosk <url> --edge-kiosk-type=fullscreen --no-first-run --window-position=X,Y --user-data-dir=<own folder each>`, launched by one `.cmd` in the Startup folder after the server answers. Sysinternals Autologon so it boots without a password. | `powercfg /change monitor-timeout-ac 0` and `standby-timeout-ac 0`. The pages are opened as `http://localhost:…`, so they also get the Screen Wake Lock API. | Page CSS/JS (below). In Settings > Bluetooth & devices > Touch, turn off three- and four-finger gestures and both edge swipes. Map the touchscreen to the right monitor (Tablet PC Settings > Setup). No `<input>`, so the touch keyboard never opens. |
| **(b) iPad** | Add to Home Screen (it opens as a web app by default on iPadOS 26, with no address bar), then **Guided Access** with Software Keyboards off. Avoid the Fullscreen API on iPad. | **Auto-Lock: Never**, plus Guided Access > **Display Auto-Lock**. Keep it on power. The Wake Lock API is **not available** over `http://<LAN IP>`. | Page CSS/JS. iOS ignores `user-scalable=no`, so rely on `touch-action` and a `gesturestart` backstop. Text selection needs the `-webkit-user-select` prefix. |
| **(c) Android + Chrome** | Set `chrome://flags/#unsafely-treat-insecure-origin-as-secure` to the server's origin. Then **install** the Plinth as an app with manifest `display: "fullscreen"`, and use **App pinning** with a PIN. Without the flag: pin a Chrome tab and call `requestFullscreen()` on the first tap. | Developer options > **Stay awake** (screen stays on while plugged in). Turn the screen saver off. With the flag set, Wake Lock works too. | Page CSS/JS, plus `user-scalable=no` (Chrome honours it while Accessibility > **Force enable zoom** is off). `overscroll-behavior` stops pull-to-refresh. The system Back gesture can't be blocked by the page; test it under pinning. |

**Secure-context gotcha (affects the server):** `http://localhost` / `127.0.0.1` is a secure context, but `http://192.168.x.x` is **not**. Over a LAN IP the pages lose the Screen Wake Lock API, service workers, Chrome app install, and `crypto.randomUUID()`. So:

- On the PC, open both pages via `http://localhost:<port>`, never the LAN IP.
- Every page must feature-detect `navigator.wakeLock` and work without it.
- Make the Plinth's idempotency key with `crypto.getRandomValues()`, not `randomUUID()`.
- On a tablet the only routes back to a secure context are the Android Chrome flag, or HTTPS with a local CA installed and trusted on the device. The device settings above make Wake Lock unnecessary, so neither is required.

## The secure-context rules

A document is a secure context if it was delivered over `https`/`wss`/`file`, or from `127.0.0.0/8`, `::1`, `localhost` or `*.localhost`. A private LAN address matches none of these, so `http://192.168.1.20:3000` is **not** secure. A page can check with `window.isSecureContext`. [MDN Secure contexts]

| What the pages might use | Needs secure context? | Source |
|---|---|---|
| Screen Wake Lock API (`navigator.wakeLock`) | **Yes** | MDN Screen Wake Lock API (`{{securecontext_header}}`); Chrome docs: "only available when served over HTTPS" |
| Service workers | **Yes** (MDN notes `http://localhost` counts) | MDN Service Worker API |
| `crypto.randomUUID()` | **Yes** | MDN `Crypto.randomUUID()` |
| `crypto.getRandomValues()` | No ("the only member of the Crypto interface which can be used from an insecure context") | MDN `getRandomValues()` |
| Chrome "install app" (manifest `display` honoured on Android) | **Yes**: "Be served over HTTPS". In Chromium's code, an origin on the insecure-origin allowlist also passes. | web.dev install criteria; Chromium `installable_evaluator.cc` `IsOriginConsideredSecure()` checks `SecureOriginAllowlist` |
| Fullscreen API (`element.requestFullscreen()`) | No. It needs transient user activation (a tap) and the `fullscreen` permissions policy. | MDN `requestFullscreen()` |
| CSS (`touch-action`, `user-select`, `overscroll-behavior`, `-webkit-touch-callout`), viewport meta, `contextmenu` | No | MDN pages for each |
| `localStorage`, `fetch`, `EventSource` (server-sent events) | No | MDN (no secure-context marker) |

Ways to get a secure context on a tablet:

- **Android Chrome:** go to `chrome://flags/#unsafely-treat-insecure-origin-as-secure` and enter the origin, e.g. `http://192.168.1.20:3000`. The *command-line* form needs root on Android; the chrome://flags entry does not. [Chromium "Deprecating powerful features on insecure origins"; `network_switches.cc`]
- **iPad:** there is no equivalent flag. The only route is HTTPS with a certificate from a local CA, installed as a profile and then trusted under Settings > General > About > Certificate Trust Settings. A manually installed profile "isn't automatically trusted for SSL". [Apple 102390] This is real extra work (cert generation, an HTTPS listener, per-device install), so not recommended unless the iPad turns out to need Wake Lock.

Server implications:

- Don't hard-code a host in the pages. Use relative URLs so the same files work from `localhost` and from the LAN IP.
- For the tablet route, the server must listen on the LAN interface, not just loopback.

## Page-side measures (all three platforms)

This is what the page can do itself. It is the same code everywhere, with the per-platform notes in the table below.

```html
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
```

```css
html, body { height: 100%; margin: 0; overflow: hidden; overscroll-behavior: none; }
html { touch-action: none; }            /* no pan, pinch or double-tap zoom; taps/clicks still fire */
body { -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; }
```

```js
addEventListener('contextmenu', e => e.preventDefault());   // long-press menu (Chrome/Edge)
addEventListener('gesturestart', e => e.preventDefault());  // Safari-only pinch backstop
async function keepAwake() { try { await navigator.wakeLock?.request('screen'); } catch {} }
keepAwake();
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') keepAwake(); });
```

| Gesture | Page measure | Support / caveats |
|---|---|---|
| Pinch zoom | `touch-action: none` on `html` ("Disable browser handling of all panning and zooming gestures"). It is not inherited, but the browser intersects the values of the touched element and its ancestors, so setting it on the root covers the page. | Chrome 36+, Edge, iOS Safari 13+ (iOS 9.3 to 12 supported only `auto` and `manipulation`). [MDN touch-action; caniuse css-touch-action] **iOS:** Safari has ignored `user-scalable`, `min-scale` and `max-scale` since iOS 10 [WebKit blog, 2017]. WebKit bug reports leave it unclear whether `touch-action: none` fully stops page pinch on iPadOS, so `gesturestart` + `preventDefault()` is the backstop (WebKit-proprietary `GestureEvent`) [MDN GestureEvent]. **Android:** `user-scalable=no` is honoured unless the user turns on Chrome's Accessibility > "Force enable zoom" [Chrome Help 96810]. MDN warns that `touch-action: none` blocks zoom for low-vision users. That trade-off is acceptable on a single-purpose station. |
| Double-tap zoom | Covered by `touch-action: none` (`manipulation` alone would also do it: "disable additional non-standard gestures such as double-tap to zoom"). | Same as above. `width=device-width` at scale 1 also enables iOS fast-tap [WebKit blog]. |
| Long-press menu / callout | `-webkit-touch-callout: none` (iOS link/image callout; non-standard) plus `contextmenu` `preventDefault()` (Chrome/Edge long-press). | [MDN -webkit-touch-callout] |
| Text selection | `user-select: none` **with** `-webkit-user-select`, because iOS Safari still needs the prefix in every version caniuse lists. | [caniuse user-select-none] |
| Pull-to-refresh / rubber-band | `overscroll-behavior: none` on the root, and a page that never scrolls. The Chrome team's guidance is `overscroll-behavior-y: contain` on `html`/`body` to disable pull-to-refresh, and `none` to also drop the glow. | Chrome 63+ (65+ fully); Safari / iOS 16.0+. [Chrome blog "overscroll-behavior"; caniuse css-overscroll-behavior] |
| Swipe back/forward (browser history) | `overscroll-behavior-x: none` (in `overscroll-behavior: none`) is the documented way to stop Chrome's swipe navigation. Load each page fresh (new tab or installed app) so there is no history to go back to anyway. | [Chrome blog] Desktop Chromium also has the feature `OverscrollHistoryNavigation` (on by default) [Chromium `content_features.cc`]. Safari's edge swipe and Android's system Back gesture are **not** page-controllable. |
| System keyboard | Don't put the name in an `<input>`: render the typed name into a plain element. If an `<input>` is ever needed, use `inputmode="none"` ("No virtual keyboard. For when the page implements its own keyboard input control."). | [MDN inputmode] |
| Screen sleep | Screen Wake Lock, re-requested on `visibilitychange` (the lock is released whenever the document is hidden). | Chrome/Edge 84+, Safari/iOS 16.4+. **Secure context only.** On iOS 16.4 to 18.3 it also did not work in Home Screen web apps (WebKit bug 254545, fixed in 18.4). [MDN; caniuse wake-lock; MDN BCD `api.WakeLock`] |

Web app manifest `display` values: `fullscreen` hides all browser UI, `standalone` drops the URL bar, and unsupported values fall back `fullscreen → standalone → minimal-ui → browser` [MDN manifest display]. iOS does not support `fullscreen` and falls back to `standalone` [MDN BCD `manifests.webapp.display`].

Fullscreen API per platform [MDN BCD `api.Element.requestFullscreen`; caniuse fullscreen]:

- **Edge/Chrome desktop:** supported (71+), but not needed: kiosk mode is already fullscreen.
- **Android Chrome:** supported. It needs a tap to start and ends on navigation or reload.
- **iPad:** 16.4+ unprefixed (12+ prefixed), **iPad only**. It "Shows an overlay button which can not be disabled" and "Swiping down exits fullscreen mode". **Unsuitable for the Plinth.**

## (a) Windows 11 PC, two monitors, Edge

### Keep each display locked to its page

Edge kiosk mode command line (Edge 87+; works without Assigned Access) [Microsoft Learn: Configure Edge kiosk mode]:

| Flag | Meaning | Source |
|---|---|---|
| `--kiosk <url>` | Kiosk mode ("not Chrome OS kiosk mode") | Microsoft Learn; Chromium `chrome_switches.h` |
| `--edge-kiosk-type=fullscreen` | "Digital/Interactive Signage": one site, full screen, InPrivate. F11, F12, Ctrl+N and Ctrl+T are blocked. (`public-browsing` is the multi-tab variant; not wanted.) | Microsoft Learn |
| `--no-first-run` | Skip Edge's first-run experience | Microsoft Learn |
| `--kiosk-idle-timeout-minutes=0` | Default for `fullscreen` is already 0 (off). Don't set a value: a reset "closes the browser" and "will not restart Microsoft Edge". | Microsoft Learn |
| `--window-position=x,y` | "Specify the initial window position" | Chromium `chrome_switches.h` |
| `--user-data-dir=<folder>` | Separate profile per window. **Required for two kiosk windows.** "two running Chrome instances cannot share the same user data directory". A second launch with the same directory joins the running browser instead of starting a new kiosk instance with its own flags. | Chromium `docs/user_data_dir.md` |

Two windows on two displays:

- Microsoft's Q&A answer (Microsoft external staff, accepted, and confirmed working by the asker) is one launch per monitor: `--kiosk <url> --edge-kiosk-type=fullscreen --window-position=X,Y --user-data-dir=C:\monitorN`.
- In another thread, the same pattern **without** `--edge-kiosk-type` put both windows on monitor 1. That thread's working fallback was `--app=<url> --start-fullscreen --window-position=… --user-data-dir=…`. [Microsoft Q&A 1369469, 1162281]
- `--start-fullscreen` is "like if the user had pressed F11 right after startup" [Chromium `content_switches.cc`]. `--app` mode is not InPrivate and has no F11 lock. Use it only if kiosk ignores the position.

**Window coordinates on this laptop (measured 2026-11-17, per-monitor-DPI-aware query):**

| Display | Primary? | Physical bounds | Scaling |
|---|---|---|---|
| DISPLAY1 | yes | 2880×1800 at (0,0) | 150% (it reads as 1920×1200 to a DPI-unaware process) |
| DISPLAY2 | no | 1920×1080 at (2880,0) | 100% |

The scaling mismatch makes the exact edge coordinate ambiguous: physical 2880 vs about 1920 in scaled units.

- *Inference, to test:* pick a point well inside each display that is correct under either reading. `--window-position=3000,100` lands on DISPLAY2 whether Chromium reads it as physical pixels or as scaled units. `--window-position=100,100` lands on DISPLAY1.
- Re-measure at the venue if the monitors change.

Launcher sketch (`C:\Bronco\start.cmd`; the port, paths and `node` entry point are placeholders for the build ticket):

```bat
@echo off
start "" /min node C:\Bronco\server.js
:wait
curl -s -o nul http://localhost:3000/ || (timeout /t 1 /nobreak >nul & goto wait)
set EDGE="C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
start "" %EDGE% --kiosk http://localhost:3000/ --edge-kiosk-type=fullscreen --no-first-run --window-position=3000,100 --user-data-dir=%LOCALAPPDATA%\Bronco\edge-leaderboard
start "" %EDGE% --kiosk http://localhost:3000/plinth --edge-kiosk-type=fullscreen --no-first-run --window-position=100,100 --user-data-dir=%LOCALAPPDATA%\Bronco\edge-plinth
```

- The wait loop matters: a kiosk window has no address bar, so a page loaded before the server is up stays on the error page.
- Edge 157 is installed at that path on this machine, and Chrome 157 at `C:\Program Files\Google\Chrome\Application\chrome.exe`. Chrome takes the same `--kiosk`, `--window-position`, `--user-data-dir` and `--no-first-run` flags (they are Chromium switches) but not `--edge-kiosk-type`.

### Auto-start at login

Pick one:

- **Startup folder (simplest).** Put a shortcut to `start.cmd` in `shell:startup` (`%userprofile%\AppData\Roaming\Microsoft\Windows\Start Menu\Programs\Startup`). [Microsoft Support: Configure startup applications]
- **Task Scheduler (adds a delay).** `schtasks /create /tn BroncoKiosk /tr C:\Bronco\start.cmd /sc onlogon /delay 0000:30 /it`.
  - `ONLOGON` runs "whenever a user (any user) logs on".
  - `/delay` takes `mmmm:ss` and is valid only for ONSTART, ONLOGON and ONEVENT.
  - `/it` runs only while the user is logged on, so the windows are visible.
  - Don't use `/ru System`: "The System account doesn't have interactive logon rights". [Microsoft Learn: schtasks create]
- **Sign in without a password.** Use Sysinternals **Autologon**: it stores the credentials "encrypted in the Registry" as an LSA secret, readable by any admin. Hold Shift at boot to skip it once. [Microsoft Learn: Autologon]

Windows 11 **Home** limits (this machine is Home 10.0.26200):

- **Assigned Access** (the real Windows kiosk: Edge "executed in full screen, above the lock screen … If the kiosk app is closed, it automatically restarts") needs Pro, Enterprise, Education or IoT Enterprise. [Microsoft Learn: Assigned Access]
  - It also can't place two windows on two monitors: "the use of multiple monitors isn't supported for multi-app kiosk mode". [Microsoft Q&A 1369469]
  - So the Startup-folder route is the right one here.
- **Nothing restarts Edge if a kiosk window is closed.** Staff re-run `start.cmd`.
- **Kiosk sessions are InPrivate.** `localStorage` is wiped when the window closes. If the Plinth keeps unsent Entries in `localStorage`, they don't survive an Edge restart in kiosk mode. That only matters for the PC Plinth, where the server is on the same machine.

### Keep the screens on

- `powercfg /change monitor-timeout-ac 0` and `powercfg /change standby-timeout-ac 0`. Add the `-dc` variants if the laptop might run on battery.
  - `/change` "Modifies a setting value in the current power scheme", in minutes. [Microsoft Learn: powercfg]
  - The doc doesn't spell out that 0 means "Never". Confirm in Settings > System > Power after running it.
- `powercfg /requests` lists what is holding the display on. Use it to confirm the pages' wake locks show up. [Microsoft Learn: powercfg]
- The Wake Lock in the page also works here, because the pages are on `localhost` (a secure context). Both kiosk windows are visible, so neither lock is dropped.

### Windows touch quirks

- **Edge swipes:** right edge opens notification center; left edge opens widgets. Turn off both under Settings > Bluetooth & devices > Touch > **Touch screen edge gestures**, and turn off **Three- and four-finger touch gestures** on the same page. [Microsoft Support: Touch gestures for Windows]
  - The `AllowEdgeSwipe` policy (`HKLM\Software\Policies\Microsoft\Windows\EdgeUI`, value `AllowEdgeSwipe`=0) blocks swipes from every edge. Microsoft lists it for Pro/Enterprise/Education only, so on Home it is untested. [Microsoft Learn: LockDown Policy CSP]
  - Top and bottom edge swipes aren't documented for Windows 11. Test them on the touch monitor.
- **Touch keyboard:** Windows raises it for focused text fields.
  - The Plinth uses no `<input>`, so it shouldn't appear. `inputmode="none"` is the page fallback.
  - The device setting ("Show the touch keyboard": Never / When no keyboard attached / Always) has moved between Windows 11 builds. Microsoft Support documents a "Touch keyboard" dropdown under Personalization > Taskbar > System tray icons. Third-party guides put "Show the touch keyboard" under Time & language > Typing. Verify on the build.
- **Touch mapped to the wrong monitor:** with two displays, Windows can send the touchscreen's input to the other display. Fix: Control Panel > **Tablet PC Settings** > Setup, then tap the touch screen when prompted. [Microsoft Surface Hub blog "Touchback sent to the wrong screen"] Check this at every venue setup.
- **Pinch zoom / swipe-back in Edge:** handled by the page CSS above (`touch-action: none`, `overscroll-behavior: none`).
  - Untested device-level backstop: add `--disable-features=OverscrollHistoryNavigation` to the Plinth's command line (a Chromium feature that is on by default).
  - Kiosk mode itself already blocks F11 and F12.

## (b) iPad, Safari

### Keep it locked to the one page

- **Guided Access:** Settings > Accessibility > Guided Access > on, and set a Passcode (or Face ID/Touch ID). Open the page, then **triple-click the top button** (or the Home button) to start. [Apple Support 111795] Session options to set:
  - **Software Keyboards: off.** "Prevents the onscreen keyboard from appearing." The Plinth has its own keyboard.
  - **Touch: leave on.** Off means "Ignores all screen touches".
  - **Motion:** optional. It "Limits how the device responds to movement, including shaking and rotation". The pages adapt to orientation anyway.
  - **Side/Top/Home button and Volume buttons:** block them.
  - In plain Safari, **circle the address/tab bar** so it stops responding to touch.
  - To end a session: triple-click, authenticate, then End.
- **Run it as a Home Screen web app rather than a Safari tab.**
  - On iPadOS 26, "every website added to the Home Screen opens as a web app" by default, and "nothing is required beyond the basics of an HTML file and a URL". [WebKit blog, WWDC25 / Safari 26] On older iPadOS, add `display: "standalone"` in a manifest.
  - That removes the address bar, tabs and the history to swipe back through. Then start Guided Access inside the web app.
  - *Not verified:* whether an `http://` LAN URL opens as a web app (the WebKit post doesn't mention HTTPS). Test it on the actual iPad.
- **Don't use the Fullscreen API on iPad.** It has an undismissable overlay button, and a swipe down exits it (see above).

### Keep the screen on

- Settings > Display & Brightness > **Auto-Lock > Never**.
- **Also** set Settings > Accessibility > Guided Access > **Display Auto-Lock**: "Set how quickly your device automatically locks when not in use during a Guided Access session." [Apple Support 111795]
- Keep the iPad on power. Community reports say Auto-Lock is greyed out while Low Power Mode is on (not verified against an Apple source).
- The Wake Lock API exists on iOS 16.4+, but it is **unavailable over `http://<LAN IP>`** (insecure context). It only worked in Home Screen web apps from 18.4. So the device setting is the mechanism.

### Touch gestures

- Use the page CSS/JS above. On iPad specifically:
  - `user-scalable=no` is ignored.
  - `touch-action` is supported from iOS 13, with `gesturestart` as the pinch backstop.
  - The `-webkit-` prefix is needed for `user-select`.
  - `-webkit-touch-callout: none` stops the long-press callout.
  - `overscroll-behavior` is supported from iOS 16.
- Swipe back/forward: Safari's edge swipe can't be disabled by the page. Avoid it by having no history: use a Home Screen web app, or open the URL in a fresh tab.
- iOS system **Zoom** (Accessibility, three-finger) is a device setting. Make sure it is off.

## (c) Android tablet, Chrome

### Keep it locked to the one page

1. On the tablet, open `chrome://flags/#unsafely-treat-insecure-origin-as-secure`, enter `http://<PC LAN IP>:<port>`, enable it and relaunch Chrome. This makes the pages a secure context (no root needed for the flags page). [Chromium security page]
2. **Install** the Plinth as an app. This needs a manifest with `name`/`short_name`, 192 px and 512 px icons, `start_url` and `display: "fullscreen"`, plus at least one tap and 30 s of viewing. [web.dev install criteria]
   - Chromium's installability check accepts origins on the insecure-origin allowlist [Chromium `installable_evaluator.cc`].
   - The result is a launcher icon that opens with no browser UI at all.
3. **App pinning:** Settings > Security (or Security & location) > Advanced > App pinning > on. Keep "ask for PIN/pattern before unpinning". Open the app, swipe up and hold (or tap Overview), tap the app icon, then **Pin**.
   - To unpin with gesture navigation, swipe up and hold. With 3-button navigation, touch and hold Back + Overview. [Android Help 9455138]
   - Pinning is weaker than managed "lock task mode": "the person using the device can exit the mode whenever they want" (with the PIN). True lock task mode needs a device-policy-controller (DPC) app, so it's overkill here. [Android Developers: Lock task mode]

Without the flag, the steps are:

- Pin a normal Chrome tab.
- Call `document.documentElement.requestFullscreen()` on the first tap (e.g. the START button). Fullscreen needs a user tap and doesn't need a secure context.
- Fullscreen is lost on reload. A plain "Add to Home screen" shortcut won't get `display: fullscreen`, because installation needs a secure origin.

### Keep the screen on

- Developer options (tap **Build number** 7 times) > **Stay awake**: "Sets your screen to stay on while the device is plugged in." [Android Developers: Configure on-device developer options] Keep the tablet on power.
- Also set Display > **Screen timeout** to its maximum, and turn off **Adaptive timeout** and the **screen saver**. Labels vary by maker. [Pixel Help 6111557, 2818748]
- With the flag set, the page's Wake Lock works too (Chrome Android 84+).

### Touch gestures

- Use the page CSS/JS above. Chrome honours `user-scalable=no` while Chrome > Settings > Accessibility > **Force enable zoom** is off. [Chrome Help 96810]
- Pull-to-refresh is stopped by `overscroll-behavior` (Chrome 63+). An installed fullscreen app has no pull-to-refresh UI anyway.
- **The system Back gesture can't be blocked by the page.**
  - With a single-page app there is no history to go back to, so Back would close the app or tab.
  - Under pinning, Home and Recents are blocked. *Not verified:* what Back does inside a pinned app. Test it on the chosen tablet. If it drops out of the page, staff re-open the app.

## Verify on hardware (open items)

1. Edge kiosk honours `--window-position` with `--edge-kiosk-type=fullscreen` on this laptop's mixed-DPI pair. If not, fall back to `--app … --start-fullscreen`.
2. Touch input is mapped to the Plinth monitor, and edge and top/bottom swipes are dead on it.
3. `powercfg … 0` shows as "Never". The screens stay on for more than 2 hours with no input.
4. iPad: an `http://` LAN URL added to the Home Screen opens as a web app. Pinch zoom is really blocked. Guided Access holds.
5. Android: the flag makes `window.isSecureContext` true, install offers fullscreen, and Back behaves acceptably under pinning.

## Sources

- MDN, Secure contexts: https://developer.mozilla.org/en-US/docs/Web/Security/Secure_Contexts
- MDN, Screen Wake Lock API: https://developer.mozilla.org/en-US/docs/Web/API/Screen_Wake_Lock_API (source: https://github.com/mdn/content/blob/main/files/en-us/web/api/screen_wake_lock_api/index.md)
- Chrome for Developers, Screen Wake Lock: https://developer.chrome.com/docs/capabilities/web-apis/wake-lock
- MDN, Service Worker API; `Crypto.randomUUID()`; `Crypto.getRandomValues()`; `Element.requestFullscreen()`; `inputmode`: source files under https://github.com/mdn/content/tree/main/files/en-us/web/ (`api/service_worker_api`, `api/crypto/randomuuid`, `api/crypto/getrandomvalues`, `api/element/requestfullscreen`, `html/reference/global_attributes/inputmode`)
- MDN, `touch-action`: https://developer.mozilla.org/en-US/docs/Web/CSS/touch-action
- MDN, `-webkit-touch-callout`: https://developer.mozilla.org/en-US/docs/Web/CSS/-webkit-touch-callout
- MDN, `GestureEvent`: https://developer.mozilla.org/en-US/docs/Web/API/GestureEvent
- MDN, manifest `display`: https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest/Reference/display
- MDN browser-compat-data (`api/WakeLock.json`, `api/Element.json` requestFullscreen, `manifests/webapp/display.json`): https://github.com/mdn/browser-compat-data
- caniuse data (`wake-lock`, `fullscreen`, `css-touch-action`, `css-overscroll-behavior`, `user-select-none`, `web-app-manifest`): https://github.com/Fyrd/caniuse/tree/main/features-json
- Chrome for Developers, Take control of your scroll (overscroll-behavior): https://developer.chrome.com/blog/overscroll-behavior
- web.dev, Installation criteria: https://web.dev/articles/install-criteria
- Chromium, Deprecating powerful features on insecure origins (testing flag): https://www.chromium.org/Home/chromium-security/deprecating-powerful-features-on-insecure-origins/
- Chromium source: `chrome/common/chrome_switches.h` (kiosk, window-position, user-data-dir, no-first-run, app), `content/public/common/content_switches.cc` (start-fullscreen), `content/public/common/content_features.cc` (OverscrollHistoryNavigation), `services/network/public/cpp/network_switches.cc` (unsafely-treat-insecure-origin-as-secure), `components/webapps/browser/installable/installable_evaluator.cc` (IsOriginConsideredSecure), `docs/user_data_dir.md`: https://chromium.googlesource.com/chromium/src/+/refs/heads/main/
- WebKit blog, New Interaction Behaviors in iOS 10: https://webkit.org/blog/7367/new-interaction-behaviors-in-ios-10/
- WebKit blog, News from WWDC25 (Home Screen web apps): https://webkit.org/blog/16993/news-from-wwdc25-web-technology-coming-this-fall-in-safari-26-beta/
- Microsoft Learn, Configure Microsoft Edge kiosk mode: https://learn.microsoft.com/en-us/deployedge/microsoft-edge-configure-kiosk-mode
- Microsoft Q&A (multi-monitor Edge kiosk): https://learn.microsoft.com/en-us/answers/questions/1369469/how-to-start-three-different-pages-on-three-differ and https://learn.microsoft.com/en-us/answers/questions/1162281/what-is-syntax-for-command-line-to-run-edge-in-kio
- Microsoft Learn, Assigned Access overview: https://learn.microsoft.com/en-us/windows/configuration/assigned-access/
- Microsoft Learn, LockDown Policy CSP (AllowEdgeSwipe): https://learn.microsoft.com/en-us/windows/client-management/mdm/policy-csp-lockdown
- Microsoft Learn, Powercfg command-line options: https://learn.microsoft.com/en-us/windows-hardware/design/device-experiences/powercfg-command-line-options
- Microsoft Learn, schtasks create: https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/schtasks-create
- Microsoft Learn, Sysinternals Autologon: https://learn.microsoft.com/en-us/sysinternals/downloads/autologon
- Microsoft Support, Touch gestures for Windows: https://support.microsoft.com/en-us/windows/touch-gestures-for-windows-a9d28305-4818-a5df-4e2b-e5590f850741
- Microsoft Support, Enable and disable the touch keyboard: https://support.microsoft.com/en-US/windows/hardware/input-devices/enable-and-disable-the-touch-keyboard-in-windows
- Microsoft Support, Configure startup applications: https://support.microsoft.com/en-us/windows/configure-startup-applications-in-windows-115a420a-0bff-4a6f-90e0-1934c844e473
- Microsoft Surface Hub blog (archived), Touchback sent to the wrong screen: https://learn.microsoft.com/en-us/archive/blogs/surfacehub/touchback-sent-to-the-wrong-screen
- Apple Support, Use Guided Access: https://support.apple.com/en-us/111795
- Apple Support, Trust manually installed certificate profiles: https://support.apple.com/en-us/102390
- Android Help, Pin & unpin screens: https://support.google.com/android/answer/9455138
- Android Developers, Lock task mode: https://developer.android.com/work/dpc/dedicated-devices/lock-task-mode
- Android Developers, Configure on-device developer options: https://developer.android.com/studio/debug/dev-options
- Pixel Help, screen & display settings / screen saver: https://support.google.com/pixelphone/answer/6111557, https://support.google.com/pixelphone/answer/2818748
- Chrome Help (Android), Change text size / Force enable zoom: https://support.google.com/chrome/answer/96810?co=GENIE.Platform%3DAndroid
