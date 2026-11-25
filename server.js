// Local server for the Buckin' Bronco Leaderboard: stores and ranks Entries, serves the pages,
// and pushes the board to every open Leaderboard over server-sent events.
import http from "node:http";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const TYPES = {
  ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".json": "application/json",
  ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp",
  ".woff2": "font/woff2", ".otf": "font/otf", ".ttf": "font/ttf",
};
const ID = /^[0-9a-f]{32}$/; // 16 random bytes from the Plinth's crypto.getRandomValues()
const NAME = /^[A-Z0-9 ]{1,10}$/; // what the Plinth keyboard can type (MAX_NAME in plinth-machine.js)
const MAX_HUNDREDTHS = 24 * 60 * 60 * 100; // rejects garbage; not a ride time cap

// Longest Ride first; on a tie the earlier save wins (sort is stable, so equal timestamps keep save order).
const rank = list => list.sort((a, b) => b.hundredths - a.hundredths || a.savedAt - b.savedAt);
const httpError = (status, message) => Object.assign(new Error(message), { status });

export function start({
  port = 8080, host = "0.0.0.0", dataDir = path.join(ROOT, "data"), publicDir = path.join(ROOT, "public"),
  staffPin = process.env.STAFF_PIN,
} = {}) {
  const file = path.join(dataDir, "entries.json");
  fs.mkdirSync(dataDir, { recursive: true });
  // A corrupt file stops the server rather than being silently replaced by an empty board.
  let entries = rank(fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : []);
  const listeners = new Set();
  let wrongPins = [];
  let latestId = null; // the most recently saved Entry, so Leaderboards can mark it

  const checkPin = req => {
    if (!staffPin) throw httpError(503, "staff PIN not set: start the server with STAFF_PIN");
    const now = Date.now();
    wrongPins = wrongPins.filter(t => now - t < 60_000);
    // 5 guesses a minute keeps a 4-digit PIN out of reach for the length of an event.
    if (wrongPins.length >= 5) throw httpError(429, "too many wrong PINs, wait a minute");
    if (req.headers["x-staff-pin"] !== staffPin) {
      wrongPins.push(now);
      throw httpError(401, "wrong PIN");
    }
  };

  // Write-then-rename so a power cut leaves either the old file or the new one, never half of one.
  const persist = list => {
    fs.writeFileSync(file + ".tmp", JSON.stringify(list, null, 1), { flush: true });
    fs.renameSync(file + ".tmp", file);
  };
  const board = () => ({ top: entries.slice(0, 10).map((e, i) => ({ ...e, position: i + 1 })), total: entries.length, latestId });
  const broadcast = () => {
    const msg = `data: ${JSON.stringify(board())}\n\n`;
    for (const res of listeners) res.write(msg);
  };
  // Only adopt a new list once it is safely on disk, then tell every Leaderboard.
  const commit = next => {
    persist(next);
    entries = next;
    broadcast();
  };

  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, "http://localhost");

      if (req.method === "GET" && url.pathname === "/api/board") return send(res, 200, board());

      if (req.method === "GET" && url.pathname === "/api/events") {
        res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-cache", Connection: "keep-alive" });
        res.write(`data: ${JSON.stringify(board())}\n\n`);
        listeners.add(res);
        req.on("close", () => listeners.delete(res));
        return;
      }

      if (req.method === "POST" && url.pathname === "/api/entries") {
        const body = (await readJson(req)) ?? {};
        const name = typeof body.name === "string" ? body.name.trim() : "";
        if (!ID.test(body.id) || !NAME.test(name) || !Number.isInteger(body.hundredths) || body.hundredths < 1 || body.hundredths > MAX_HUNDREDTHS) {
          return send(res, 400, { error: "invalid entry" });
        }
        // A retried save (same id) returns the stored Entry instead of adding a duplicate.
        let entry = entries.find(e => e.id === body.id);
        const created = !entry;
        if (created) {
          entry = { id: body.id, name, hundredths: body.hundredths, savedAt: Date.now() };
          latestId = entry.id;
          commit(rank([...entries, entry]));
        }
        return send(res, created ? 201 : 200, { entry, position: entries.indexOf(entry) + 1, total: entries.length });
      }

      // Staff: every route below needs the X-Staff-Pin header.
      if (req.method === "GET" && url.pathname === "/api/entries") {
        checkPin(req);
        return send(res, 200, entries.map((e, i) => ({ ...e, position: i + 1 })));
      }
      const del = req.method === "DELETE" && url.pathname.match(/^\/api\/entries\/([0-9a-f]{32})$/);
      if (del) {
        checkPin(req);
        if (!entries.some(e => e.id === del[1])) return send(res, 404, { error: "no such entry" });
        commit(entries.filter(e => e.id !== del[1]));
        return send(res, 200, board());
      }
      if (req.method === "POST" && url.pathname === "/api/reset") {
        checkPin(req);
        const backup = `backup-${new Date().toISOString().replace(/[:.]/g, "-")}.json`;
        fs.writeFileSync(path.join(dataDir, backup), JSON.stringify(entries, null, 1), { flush: true });
        commit([]);
        return send(res, 200, { backup });
      }

      if (req.method === "GET" && !url.pathname.startsWith("/api/")) return serveFile(res, publicDir, url.pathname);
      send(res, 404, { error: "not found" });
    } catch (err) {
      if (!err.status) console.error(err);
      send(res, err.status ?? 500, { error: err.status ? err.message : "server error" });
    }
  });

  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, host, () => resolve(server));
  });
}

function send(res, status, body) {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(body));
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.setEncoding("utf8");
    req.on("data", chunk => {
      body += chunk;
      if (body.length > 1024) reject(httpError(413, "body too large"));
    });
    req.on("end", () => {
      try { resolve(JSON.parse(body)); } catch { reject(httpError(400, "invalid JSON")); }
    });
    req.on("error", reject);
  });
}

function serveFile(res, dir, pathname) {
  let file;
  try { file = path.join(dir, decodeURIComponent(pathname.endsWith("/") ? pathname + "index.html" : pathname)); }
  catch { return send(res, 400, { error: "bad path" }); }
  if (!file.startsWith(dir + path.sep)) return send(res, 404, { error: "not found" }); // blocks ../ escapes
  fs.readFile(file, (err, data) => {
    if (err) return send(res, 404, { error: "not found" });
    res.writeHead(200, { "Content-Type": TYPES[path.extname(file).toLowerCase()] ?? "application/octet-stream" });
    res.end(data);
  });
}

if (import.meta.main) {
  const server = await start({ port: Number(process.env.PORT) || 8080 }).catch(err => {
    if (err.code !== "EADDRINUSE") throw err;
    console.error(`Port ${err.port} is already in use. Is the server already running? Set PORT to use another port.`);
    process.exit(1);
  });
  const { port } = server.address();
  const lan = Object.values(os.networkInterfaces()).flat()
    .filter(a => a.family === "IPv4" && !a.internal).map(a => `http://${a.address}:${port}`);
  console.log(`Bronco Leaderboard server: http://localhost:${port}${lan.length ? `  (network: ${lan.join(", ")})` : ""}`);
  if (!process.env.STAFF_PIN) console.warn("STAFF_PIN is not set, so the staff page is disabled.");
}
