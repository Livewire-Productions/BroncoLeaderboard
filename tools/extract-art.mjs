// Splits the design team's approved Leaderboard SVGs into the pieces the pages build from:
//   public/art/background-<name>.jpg  parchment + drawings, with every plank, star, nail, text and title rule removed (2x for 4K)
//   public/art/plank-<n>.svg          the wood of plank n (each has its own grain)
//   public/art/star-white.svg / star-black.svg
//   public/art/layout.js              where every plank, star, nail and text sits on the 1080x1920 artboard
// Run after the design files change:  node tools/extract-art.mjs
// Needs Microsoft Edge (drives it headless over the DevTools protocol) and the gitignored DesignReference/ folder.
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "public", "art");
const DESIGNS = { // background name -> approved SVG
  brown: "DesignReference/SVGs/LiveWire_CowboyChristmas_Leaderboard_V2-01_approved.svg",
  white: "DesignReference/SVGs/LiveWire_CowboyChristmas_Leaderboard_V2-02_approved.svg",
};
const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const PORT = 9334;
const sleep = ms => new Promise(r => setTimeout(r, ms));

// Runs inside the SVG document. A row is a group holding [plank group, star group, nail, nail].
const FIND_ROWS = `[...document.querySelectorAll("g")].filter(g => {
  const k = [...g.children].map(c => c.tagName);
  return k.join() === "g,g,circle,circle" && g.children[0].children.length > 2;
}).sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top)`;

const EXTRACT = `(() => {
  const round = n => Math.round(n * 100) / 100;
  const box = el => { const r = el.getBoundingClientRect(); return { x: round(r.left), y: round(r.top), w: round(r.width), h: round(r.height) }; };
  // A standalone SVG of el: fills resolved from the stylesheet classes, ancestor transforms kept.
  // A strip of the plank's darkest colour along its bottom edge, drawn behind it: fills the notches cut into that edge.
  const NOTCH_DEPTH = 12, END_MARGIN = 12; // notches are ~8 units deep; the shaped plank ends are left alone
  const notchFill = plank => {
    const b = box(plank);
    const lum = c => { const [r, g, bl] = c.match(/\\d+/g).map(Number); return 0.3 * r + 0.59 * g + 0.11 * bl; };
    const darkest = [...plank.querySelectorAll("path, polygon, rect")].map(p => getComputedStyle(p).fill).sort((a, c) => lum(a) - lum(c))[0];
    return '<rect x="' + (b.x + END_MARGIN) + '" y="' + (b.y + b.h - NOTCH_DEPTH) + '" width="' + (b.w - 2 * END_MARGIN) +
      '" height="' + NOTCH_DEPTH + '" fill="' + darkest + '"/>';
  };
  const standalone = (el, under = "") => {
    const clone = el.cloneNode(true);
    const src = [el, ...el.querySelectorAll("*")], dst = [clone, ...clone.querySelectorAll("*")];
    src.forEach((s, i) => {
      const cs = getComputedStyle(s), d = dst[i];
      d.removeAttribute("class"); d.removeAttribute("id");
      if (s.tagName === "g") return;
      d.setAttribute("fill", cs.fill);
      if (cs.stroke !== "none") { d.setAttribute("stroke", cs.stroke); d.setAttribute("stroke-width", cs.strokeWidth); }
      if (cs.opacity !== "1") d.setAttribute("opacity", cs.opacity);
    });
    clone.querySelectorAll("text").forEach(t => t.remove()); // some star groups hold their number; pages write their own
    const m = el.parentNode.getCTM(), b = box(el), pad = 2;
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + [b.x - pad, b.y - pad, b.w + 2 * pad, b.h + 2 * pad].join(" ") + '">' + under +
      '<g transform="matrix(' + [m.a, m.b, m.c, m.d, m.e, m.f].join(" ") + ')">' + clone.outerHTML.replace(/ xmlns="[^"]*"/g, "") + "</g></svg>";
  };
  const texts = [...document.querySelectorAll("text")].map(t => {
    const [x, y] = (t.getAttribute("transform").match(/translate\\(([-\\d.]+)[ ,]+([-\\d.]+)/) || []).slice(1).map(Number);
    const cs = getComputedStyle(t);
    return { text: t.textContent, x, y, size: parseFloat(cs.fontSize), weight: cs.fontWeight, fill: cs.fill, family: cs.fontFamily };
  });
  const rows = ${FIND_ROWS}.map(row => {
    const [plank, star, ...nails] = row.children, pb = box(plank);
    return {
      plank: { box: pb, svg: standalone(plank, notchFill(plank)) }, // the user asked for the notches under each plank to go (25 Nov)
      star: { box: box(star), svg: standalone(star), fills: [...star.children].map(c => getComputedStyle(c).fill) },
      nails: nails.map(n => { const b = box(n); return { cx: round(b.x + b.w / 2), cy: round(b.y + b.h / 2), r: round(b.w / 2), fill: getComputedStyle(n).fill }; }),
      texts: texts.filter(t => t.y > pb.y && t.y < pb.y + pb.h),
    };
  });
  // the short rules either side of the subtitle belong with the title, which the pages draw as live text
  const rules = [...document.querySelectorAll("line")].map(l => ({
    x1: +l.getAttribute("x1"), y1: +l.getAttribute("y1"), x2: +l.getAttribute("x2"), y2: +l.getAttribute("y2"), width: parseFloat(getComputedStyle(l).strokeWidth) }));
  return JSON.stringify({ rows, title: texts.filter(t => t.y < 300), rules });
})()`;

// The artwork left once planks, stars, nails and text are gone.
const STRIP = `${FIND_ROWS}.forEach(g => g.remove()); document.querySelectorAll("text, line").forEach(t => t.remove()); true`;

async function openPage(url) {
  const target = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: "PUT" })).json();
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
  let n = 0;
  const pending = new Map(), waiters = [];
  ws.onmessage = m => {
    const msg = JSON.parse(m.data);
    if (msg.id) pending.get(msg.id)?.(msg);
    else waiters.filter(w => w.method === msg.method).forEach(w => w.resolve(msg));
  };
  const send = (method, params = {}) => new Promise(r => { const id = ++n; pending.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
  const once = method => new Promise(resolve => waiters.push({ method, resolve }));
  const evaluate = async expression => {
    const { result } = await send("Runtime.evaluate", { expression, returnByValue: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? "evaluate failed");
    return result.result.value;
  };
  await send("Emulation.setDeviceMetricsOverride", { width: 1080, height: 1920, deviceScaleFactor: 2, mobile: false });
  await send("Page.enable");
  const loaded = once("Page.loadEventFired");
  await send("Page.navigate", { url });
  await loaded;
  return { evaluate, send, close: () => ws.close() };
}

const edge = spawn(EDGE, ["--headless=new", "--disable-gpu", "--no-first-run", "--hide-scrollbars", `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${fs.mkdtempSync(path.join(os.tmpdir(), "bronco-extract-"))}`, "about:blank"], { stdio: "ignore" });
try {
  for (let i = 0; ; i++) {
    try { await fetch(`http://127.0.0.1:${PORT}/json/version`); break; } catch { if (i > 100) throw new Error("Edge did not start"); await sleep(200); }
  }
  fs.mkdirSync(OUT, { recursive: true });
  let layout;
  for (const [name, file] of Object.entries(DESIGNS)) {
    const page = await openPage(pathToFileURL(path.join(ROOT, file)).href);
    const art = JSON.parse(await page.evaluate(EXTRACT));
    if (art.rows.length !== 10) throw new Error(`${file}: expected 10 planks, found ${art.rows.length}`);
    if (!layout) {
      layout = toLayout(art);
      // planks may be stretched into other panel shapes (Plinth buttons), so let them fill any box
      art.rows.forEach((r, i) => fs.writeFileSync(path.join(OUT, `plank-${i + 1}.svg`), r.plank.svg.replace("<svg ", '<svg preserveAspectRatio="none" ')));
      fs.writeFileSync(path.join(OUT, "star-white.svg"), art.rows[0].star.svg); // Positions 1-3
      fs.writeFileSync(path.join(OUT, "star-black.svg"), art.rows[3].star.svg); // Positions 4-10
    } else {
      // Both backgrounds share one set of planks, so their layouts must agree.
      const other = toLayout(art);
      const drift = layout.slots.flatMap((s, i) => ["x", "y", "w", "h"].map(k => Math.abs(s.plank[k] - other.slots[i].plank[k]))).reduce((a, b) => Math.max(a, b));
      if (drift > 1) throw new Error(`${file}: planks are ${drift}px away from the brown design's; the shared layout no longer fits`);
    }
    await page.evaluate(STRIP);
    const shot = await page.send("Page.captureScreenshot", { format: "jpeg", quality: 86 });
    fs.writeFileSync(path.join(OUT, `background-${name}.jpg`), Buffer.from(shot.result.data, "base64"));
    page.close();
    console.log(`${name}: background-${name}.jpg`);
  }
  fs.writeFileSync(path.join(OUT, "layout.js"),
    "// Generated by tools/extract-art.mjs from the approved design: positions on the 1080x1920 artboard. Do not edit by hand.\n" +
    `const LAYOUT = ${JSON.stringify(layout, null, 1)};\n`);
  console.log("planks 1-10, star-white.svg, star-black.svg, layout.js");
} finally {
  edge.kill();
}

// Plank, star, nail and text positions per Position, made relative to the plank so a plank moves as one piece.
function toLayout({ rows, title, rules }) {
  const rel = (b, p) => ({ x: +(b.x - p.x).toFixed(2), y: +(b.y - p.y).toFixed(2), w: b.w, h: b.h });
  return {
    title: title.map(({ text, x, y, size }) => ({ text, x, y, size })),
    rules,
    slots: rows.map(({ plank, star, nails, texts }, i) => {
      const p = plank.box;
      const name = texts.find(t => /[A-Z]{2}/.test(t.text) && !/s$/.test(t.text));
      const time = texts.find(t => /^\d+\.\d\ds$/.test(t.text));
      const number = texts.filter(t => /^\d$/.test(t.text));
      if (!name || !time || !number.length) throw new Error(`plank ${i + 1}: could not find its name, time and number texts`);
      return {
        plank: p,
        star: { ...rel(star.box, p), kind: i < 3 ? "white" : "black" },
        nails: nails.map(n => ({ x: +(n.cx - p.x).toFixed(2), y: +(n.cy - p.y).toFixed(2), r: n.r })),
        // text x is where it starts and y its baseline, relative to the plank
        name: { x: +(name.x - p.x).toFixed(2), y: +(name.y - p.y).toFixed(2), size: name.size, fill: name.fill },
        time: { x: +(time.x - p.x).toFixed(2), y: +(time.y - p.y).toFixed(2), size: time.size, fill: time.fill },
        number: { size: number[0].size, fill: number[0].fill, weight: number[0].weight },
      };
    }),
  };
}
