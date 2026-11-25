// The Plinth's flow, kept free of the DOM so it can be tested with a fake clock and a fake server.
// Screens: ready → riding → naming → saving → placed → ready.
export const MAX_NAME = 10; // the longest name fits every Leaderboard plank at 85% size or more, so names never need to scroll
export const DEBOUNCE_MS = 800; // a double tap can't start and instantly stop a Ride
export const IDLE_MS = 60_000; // naming left alone this long discards the Ride
export const RETRY_MS = 2_000; // gap between save attempts while the server can't be reached
export const PLACED_MS = 8_000; // how long "You placed #N" stays up

export const formatTime = hundredths => (hundredths / 100).toFixed(2);
// getRandomValues, not randomUUID: the tablet reaches the server over plain http on a LAN IP.
const randomId = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, "0")).join("");

export function createPlinth({ save, onChange, now = () => performance.now(), newId = randomId, setTimer = setTimeout, clearTimer = clearTimeout }) {
  let state = { screen: "ready" };
  let lastTap = -Infinity;
  let timer;

  const set = next => { state = next; onChange(state); };
  const after = (ms, fn) => { clearTimer(timer); timer = setTimer(fn, ms); };
  const toReady = () => { clearTimer(timer); set({ screen: "ready" }); };
  const tooSoon = () => {
    const t = now();
    if (t - lastTap < DEBOUNCE_MS) return true;
    lastTap = t;
    return false;
  };

  // Retries with the same id until the server answers, so a Wi-Fi blip never costs a Ride
  // and a save that landed but whose reply was lost doesn't create a duplicate.
  async function attemptSave() {
    const { id, name, hundredths } = state;
    try {
      const { position, total } = await save({ id, name, hundredths });
      set({ screen: "placed", name, hundredths, position, total });
      after(PLACED_MS, toReady);
    } catch (err) {
      if (err.rejected) { // the server refused it, so retrying would never succeed
        set({ screen: "naming", id, name, hundredths, error: "That name couldn't be saved. Try another." });
        after(IDLE_MS, toReady);
      } else {
        set({ ...state, retrying: true });
        after(RETRY_MS, attemptSave);
      }
    }
  }

  return {
    get state() { return state; },
    start() {
      if (state.screen !== "ready" || tooSoon()) return;
      set({ screen: "riding", startedAt: now() });
    },
    stop() {
      if (state.screen !== "riding" || tooSoon()) return;
      const hundredths = Math.max(1, Math.floor((now() - state.startedAt) / 10));
      set({ screen: "naming", id: newId(), name: "", hundredths });
      after(IDLE_MS, toReady);
    },
    cancel() {
      if (state.screen === "riding" || state.screen === "naming") toReady();
    },
    key(k) { // "A"–"Z", "0"–"9", " " or "BACK"
      if (state.screen !== "naming") return;
      let { name } = state;
      if (k === "BACK") name = name.slice(0, -1);
      else if (/^[A-Z0-9 ]$/.test(k) && name.length < MAX_NAME && !(k === " " && (name === "" || name.endsWith(" ")))) name += k;
      set({ ...state, name, error: undefined });
      after(IDLE_MS, toReady);
    },
    submit() {
      const name = state.name?.trim();
      if (state.screen !== "naming" || !name) return;
      clearTimer(timer);
      set({ screen: "saving", id: state.id, name, hundredths: state.hundredths, retrying: false });
      attemptSave();
    },
    done() {
      if (state.screen === "placed") toReady();
    },
  };
}
