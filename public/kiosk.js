// Kiosk behaviour shared by the Leaderboard and the Plinth: see wayfinder/02-screen-lockdown.md
addEventListener("contextmenu", e => e.preventDefault());
addEventListener("gesturestart", e => e.preventDefault()); // iPadOS ignores user-scalable=no

// Keep the screen awake where the browser allows it (localhost or https only; elsewhere device settings do it).
const keepAwake = () => navigator.wakeLock?.request("screen").catch(() => {});
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") keepAwake(); });
keepAwake();
