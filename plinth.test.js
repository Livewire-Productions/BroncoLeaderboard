import { test } from "node:test";
import assert from "node:assert/strict";
import { createPlinth, DEBOUNCE_MS, IDLE_MS, RETRY_MS, PLACED_MS } from "./public/plinth-machine.js";

const ID = "f".repeat(32);
const flush = () => new Promise(setImmediate);

// A Plinth on a fake clock: `tick` moves time, `advance` also fires any timers that fall due.
function rig(save = async () => ({ position: 1 })) {
  let t = 0;
  const timers = [];
  const saves = [];
  const plinth = createPlinth({
    now: () => t,
    newId: () => ID,
    onChange: () => {},
    save: entry => { saves.push(entry); return save(entry, saves.length); },
    setTimer: (fn, ms) => { const h = { fn, at: t + ms }; timers.push(h); return h; },
    clearTimer: h => { const i = timers.indexOf(h); if (i >= 0) timers.splice(i, 1); },
  });
  const tick = ms => { t += ms; };
  const advance = async ms => {
    t += ms;
    for (const h of timers.filter(h => h.at <= t)) {
      timers.splice(timers.indexOf(h), 1);
      await h.fn();
      await flush();
    }
  };
  const type = text => [...text].forEach(k => plinth.key(k));
  return { plinth, tick, advance, type, saves };
}

test("times a Ride, saves it and shows the Position", async () => {
  const { plinth, tick, advance, type, saves } = rig(async () => ({ position: 4, total: 37 }));
  plinth.start();
  tick(12_345);
  plinth.stop();
  assert.deepEqual(plinth.state, { screen: "naming", id: ID, name: "", hundredths: 1234 });
  type("TEX");
  plinth.submit();
  await flush();
  assert.deepEqual(saves, [{ id: ID, name: "TEX", hundredths: 1234 }]);
  assert.deepEqual(plinth.state, { screen: "placed", name: "TEX", hundredths: 1234, position: 4, total: 37 });
  await advance(PLACED_MS);
  assert.equal(plinth.state.screen, "ready");
});

test("a double tap can't start and instantly stop a Ride", () => {
  const { plinth, tick } = rig();
  plinth.start();
  tick(DEBOUNCE_MS - 1);
  plinth.stop();
  assert.equal(plinth.state.screen, "riding");
  tick(1);
  plinth.stop();
  assert.equal(plinth.state.screen, "naming");
});

test("the keyboard only builds names the server accepts", () => {
  const { plinth, tick, type } = rig();
  plinth.start(); tick(1000); plinth.stop();
  type(" WILD  BILL!b");
  assert.equal(plinth.state.name, "WILD BILL");
  type("2299");
  assert.equal(plinth.state.name, "WILD BILL2"); // 10-character cap
  plinth.key("BACK");
  assert.equal(plinth.state.name, "WILD BILL");
  for (let i = 0; i < 20; i++) plinth.key("BACK");
  plinth.submit(); // blank names can't be saved
  assert.equal(plinth.state.screen, "naming");
});

test("naming left alone discards the Ride; typing keeps it alive", async () => {
  const { plinth, tick, advance, saves } = rig();
  plinth.start(); tick(1000); plinth.stop();
  await advance(IDLE_MS - 1);
  plinth.key("A");
  await advance(IDLE_MS - 1);
  assert.equal(plinth.state.screen, "naming");
  await advance(1);
  assert.equal(plinth.state.screen, "ready");
  assert.equal(saves.length, 0);
});

test("Cancel discards a Ride while riding or naming", () => {
  const { plinth, tick } = rig();
  plinth.start(); tick(1000); plinth.cancel();
  assert.equal(plinth.state.screen, "ready");
  tick(1000); plinth.start(); tick(1000); plinth.stop(); plinth.cancel();
  assert.equal(plinth.state.screen, "ready");
});

test("keeps retrying with the same id until the server answers", async () => {
  const { plinth, tick, advance, type, saves } = rig(async (_, attempt) => {
    if (attempt < 3) throw new Error("network down");
    return { position: 2, total: 9 };
  });
  plinth.start(); tick(5000); plinth.stop(); type("TEX ");
  plinth.submit();
  await flush();
  assert.equal(plinth.state.screen, "saving");
  assert.equal(plinth.state.retrying, true);
  await advance(RETRY_MS);
  await advance(RETRY_MS);
  assert.deepEqual(plinth.state, { screen: "placed", name: "TEX", hundredths: 500, position: 2, total: 9 });
  assert.deepEqual(saves.map(s => s.id), [ID, ID, ID]);
  assert.ok(saves.every(s => s.name === "TEX")); // trailing space trimmed
});

test("a name the server rejects goes back to naming, keeping the Ride", async () => {
  const { plinth, tick, type } = rig(async () => { throw Object.assign(new Error("400"), { rejected: true }); });
  plinth.start(); tick(5000); plinth.stop(); type("TEX");
  plinth.submit();
  await flush();
  assert.equal(plinth.state.screen, "naming");
  assert.equal(plinth.state.hundredths, 500);
  assert.equal(plinth.state.name, "TEX");
  assert.ok(plinth.state.error);
});
