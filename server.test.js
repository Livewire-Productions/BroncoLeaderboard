import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { start } from "./server.js";

const id = n => n.toString(16).padStart(32, "0");
const tempDir = () => fs.mkdtempSync(path.join(os.tmpdir(), "bronco-"));

async function withServer(dataDir, fn, options = {}) {
  const server = await start({ port: 0, host: "127.0.0.1", dataDir, ...options });
  try {
    await fn(`http://127.0.0.1:${server.address().port}`);
  } finally {
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
  }
}
const post = (base, body) => fetch(`${base}/api/entries`, { method: "POST", body: typeof body === "string" ? body : JSON.stringify(body) });
const getBoard = async base => (await fetch(`${base}/api/board`)).json();

test("ranks Entries, ignores a retried save, and keeps them across a restart", async () => {
  const dir = tempDir();
  await withServer(dir, async base => {
    for (let i = 0; i < 12; i++) {
      assert.equal((await post(base, { id: id(i + 1), name: `RIDER ${i}`, hundredths: 1000 + i * 100 })).status, 201);
    }
    // Ties the best Ride but was saved later, so it ranks just below it.
    assert.equal((await (await post(base, { id: id(99), name: "LATE TIE", hundredths: 2100 })).json()).position, 2);

    // The Plinth retrying a save it already made: no duplicate, and it learns its Position outside the top 10.
    const retry = await post(base, { id: id(1), name: "RIDER 0", hundredths: 1000 });
    assert.equal(retry.status, 200);
    const placed = await retry.json();
    assert.equal(placed.position, 13);
    assert.equal(placed.total, 13); // the Plinth shows "out of N rides"

    const board = await getBoard(base);
    assert.equal(board.total, 13);
    assert.deepEqual(board.top.map(e => e.name),
      ["RIDER 11", "LATE TIE", "RIDER 10", "RIDER 9", "RIDER 8", "RIDER 7", "RIDER 6", "RIDER 5", "RIDER 4", "RIDER 3"]);
    assert.deepEqual(board.top.map(e => e.position), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    assert.equal(board.latestId, id(99)); // the retry didn't count as a new save
  });
  await withServer(dir, async base => {
    const board = await getBoard(base);
    assert.equal(board.total, 13);
    assert.deepEqual(board.top.slice(0, 2).map(e => e.name), ["RIDER 11", "LATE TIE"]);
  });
});

test("rejects Entries the Plinth could never send", async () => {
  await withServer(tempDir(), async base => {
    const ok = { id: id(1), name: "TEX", hundredths: 1234 };
    for (const bad of [
      { ...ok, name: "tex" }, { ...ok, name: "ELEVEN CHAR" }, { ...ok, name: "   " }, { ...ok, name: "TEX!" },
      { ...ok, hundredths: 0 }, { ...ok, hundredths: 12.5 }, { ...ok, hundredths: "1234" },
      { ...ok, id: "abc" }, "not json", "null", "x".repeat(2000),
    ]) {
      const res = await post(base, bad);
      assert.ok(res.status === 400 || res.status === 413, `expected rejection for ${JSON.stringify(bad).slice(0, 60)}, got ${res.status}`);
    }
    assert.equal((await getBoard(base)).total, 0);
    assert.equal((await post(base, { ...ok, name: "  TEX " })).status, 201); // the server trims stray spaces
  });
});

test("pushes the board to listening Leaderboards", async () => {
  await withServer(tempDir(), async base => {
    const events = [];
    let wake;
    const req = http.get(`${base}/api/events`, res => {
      let buf = "";
      res.setEncoding("utf8");
      res.on("data", chunk => {
        buf += chunk;
        for (let i; (i = buf.indexOf("\n\n")) >= 0; buf = buf.slice(i + 2)) events.push(JSON.parse(buf.slice("data: ".length, i)));
        wake?.();
      });
    });
    const nth = async n => { while (events.length < n) await new Promise(r => (wake = r)); return events[n - 1]; };

    assert.equal((await nth(1)).total, 0); // current board on connect
    await post(base, { id: id(7), name: "SARAH M", hundredths: 3310 });
    assert.deepEqual((await nth(2)).top.map(e => [e.position, e.name]), [[1, "SARAH M"]]);
    req.destroy();
  });
});

test("serves files from public/ but nothing outside it", async () => {
  await withServer(tempDir(), async base => {
    assert.equal((await fetch(`${base}/staff.html`)).status, 200);
    assert.match(await (await fetch(`${base}/`)).text(), /Leaderboard/); // / serves index.html
    assert.equal((await fetch(`${base}/..%2Fserver.js`)).status, 404);
    assert.equal((await fetch(`${base}/missing.html`)).status, 404);
  });
});

test("staff can delete an Entry and reset the board with a backup, behind a PIN", async () => {
  const dir = tempDir();
  await withServer(dir, async base => {
    const staff = (method, url, pin = "4321") => fetch(base + url, { method, headers: { "X-Staff-Pin": pin } });
    await post(base, { id: id(1), name: "RUDE NAME", hundredths: 999 });
    await post(base, { id: id(2), name: "TEX", hundredths: 1234 });

    assert.equal((await staff("GET", "/api/entries", "0000")).status, 401);
    assert.equal((await staff("DELETE", `/api/entries/${id(1)}`, "")).status, 401);
    assert.equal((await getBoard(base)).total, 2);

    assert.deepEqual((await (await staff("GET", "/api/entries")).json()).map(e => e.name), ["TEX", "RUDE NAME"]);
    assert.equal((await staff("DELETE", `/api/entries/${id(1)}`)).status, 200);
    assert.equal((await staff("DELETE", `/api/entries/${id(1)}`)).status, 404);
    assert.deepEqual((await getBoard(base)).top.map(e => e.name), ["TEX"]);

    const { backup } = await (await staff("POST", "/api/reset")).json();
    assert.equal((await getBoard(base)).total, 0);
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(dir, backup), "utf8")).map(e => e.name), ["TEX"]);

    // 2 wrong PINs so far; 3 more lock staff routes out, even for the right PIN.
    for (let i = 0; i < 3; i++) assert.equal((await staff("GET", "/api/entries", "1111")).status, 401);
    assert.equal((await staff("GET", "/api/entries")).status, 429);
  }, { staffPin: "4321" });
});

test("staff routes stay shut when no PIN is configured", async () => {
  await withServer(tempDir(), async base => {
    assert.equal((await fetch(`${base}/api/entries`, { headers: { "X-Staff-Pin": "" } })).status, 503);
  }, { staffPin: "" });
});
