// The live Leaderboard: one plank per Entry, animated as Entries arrive, overtake, get knocked off the bottom or are
// removed by staff (wayfinder/13-leaderboard-animations.md). Needs art/layout.js (LAYOUT) and stage.js loaded first.
(() => {
  const HIGHLIGHT_MS = 15_000; // how long a just-saved Entry's plank glows
  const SPEED = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0.05 : 1; // scales every duration and delay
  const BELOW = 1920 + 80; // just under the bottom edge of the artboard
  // How far down a plank in slot i must move for all of it to be out of sight below the artboard, posed with a z lean
  // and a 3D tip and yaw. A leaning plank's raised end reaches above its centre, and #board's perspective (1800px,
  // centred) draws any part tipped away from the viewer up towards the middle of the screen.
  const offscreen = (i, z, tip = 0, yaw = 0) => {
    const p = LAYOUT.slots[i].plank, sin = d => Math.abs(Math.sin(d * Math.PI / 180)), cos = d => Math.abs(Math.cos(d * Math.PI / 180));
    const reach = sin(z) * p.w / 2 + cos(z) * p.h / 2, recede = sin(yaw) * p.w / 2 + sin(tip) * p.h / 2;
    return 1920 + 40 - (p.y + p.h / 2) + reach + recede * 1000 / 1800;
  };
  const $ = id => document.getElementById(id);
  const board = $("board");

  const rand = (a, b) => a + Math.random() * (b - a);
  const sign = () => (Math.random() < 0.5 ? -1 : 1);
  const px = n => n + "px";
  const place = (el, x, y, w, h) => Object.assign(el.style, { left: px(x), top: px(y), width: w == null ? "" : px(w), height: h == null ? "" : px(h) });
  const make = (tag, cls, parent) => { const e = document.createElement(tag); e.className = cls; parent.append(e); return e; };
  const hash = s => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
  const play = (el, frames, { duration, delay = 0, ...opts }) => el.animate(frames, { ...opts, duration: duration * SPEED, delay: delay * SPEED });
  // Every keyframe of a plank uses the same transform list, so multi-turn rotations interpolate instead of collapsing.
  const pose = ({ x = 0, y = 0, z = 0, flip = 0, yaw = 0 } = {}) =>
    `translate(${x}px, ${y}px) rotate(${z}deg) rotateX(${flip}deg) rotateY(${yaw}deg)`;

  // The title, as live text on the design's own coordinates.
  const [main, sub] = LAYOUT.title;
  document.querySelector(".title").innerHTML =
    `<text class="main" x="${main.x}" y="${main.y}" font-size="${main.size}">BUCKIN’ BRONCO</text>` +
    `<text class="sub" x="${sub.x}" y="${sub.y}" font-size="${sub.size}">LEADERBOARD</text>` + titleRules();

  const cards = new Map(); // Entry id -> its plank
  let shown = [], shownTotal = 0; // planks in Position order, and how many rides the board had

  function createCard(entry) {
    const el = make("div", "plank", board);
    el.dataset.id = entry.id;
    const card = { id: entry.id, el, grain: hash(entry.id), tier: null, slot: null };
    card.wood = make("img", "wood", el);
    card.wood.alt = "";
    card.nails = [make("i", "nail", el), make("i", "nail", el)];
    card.star = make("div", "star", el);
    card.starImg = make("img", "", card.star);
    card.starImg.alt = "";
    card.number = make("span", "number", card.star);
    card.name = make("div", "name fit", el);
    make("span", "", card.name).textContent = entry.name;
    card.time = make("div", "time", el);
    card.time.textContent = (entry.hundredths / 100).toFixed(2) + "s";
    cards.set(entry.id, card);
    return card;
  }

  // Puts the plank and its parts where Position i's design has them. The top 3 are bigger, with white stars;
  // each plank keeps one grain per size, so it looks the same wherever it sits.
  function layout(card, i) {
    const s = LAYOUT.slots[i], tier = i < 3 ? "big" : "small";
    card.slot = i;
    place(card.el, s.plank.x, s.plank.y, s.plank.w, s.plank.h);
    if (card.tier === tier) return;
    card.tier = tier;
    card.wood.src = `art/plank-${tier === "big" ? 1 + card.grain % 3 : 4 + card.grain % 7}.svg`;
    card.nails.forEach((n, k) => { const p = s.nails[k]; place(n, p.x - p.r, p.y - p.r, 2 * p.r, 2 * p.r); });
    place(card.star, s.star.x, s.star.y, s.star.w, s.star.h);
    card.starImg.src = `art/star-${s.star.kind}.svg`;
    card.number.style.fontSize = px(s.number.size);
    place(card.name, s.name.x, s.name.y, s.time.x - s.name.x - 16);
    fitText(card.name, s.name.size);
    place(card.time, s.time.x, s.time.y);
    card.time.style.fontSize = px(s.time.size);
  }
  function showNumber(card) {
    card.number.textContent = card.slot + 1;
    card.number.style.color = LAYOUT.slots[card.slot].number.fill;
  }
  const centre = n => [parseFloat(n.style.left) + parseFloat(n.style.width) / 2, parseFloat(n.style.top) + parseFloat(n.style.height) / 2];

  // A puff of dust at (cx, cy) on the plank: specks drifting outwards and fading. `away` sprays them roughly towards
  // that angle (radians, 0 = right, π/2 = down); without it they go all round.
  function puff(card, cx, cy, delay, { count = rand(6, 11), away = null, reach = [16, 52], sizes = [5, 15], life = [380, 640], cls = "dust" } = {}) {
    return Promise.all(Array.from({ length: Math.round(count) }, () => {
      const d = make("i", cls, card.el), size = rand(...sizes), dist = rand(...reach);
      const a = away == null ? rand(0, 2 * Math.PI) : away + rand(-0.9, 0.9);
      place(d, cx - size / 2, cy - size / 2, size, size);
      return play(d, [
        { transform: "translate(0px, 0px) scale(.4)", opacity: 0 },
        { transform: "translate(0px, 0px) scale(.6)", opacity: rand(.7, .95), offset: 0.05 },
        { transform: `translate(${Math.cos(a) * dist}px, ${Math.sin(a) * dist - rand(4, 16)}px) scale(${rand(1.3, 2.4)})`, opacity: 0 },
      ], { duration: rand(...life), delay, easing: "cubic-bezier(.1,.8,.3,1)", fill: "backwards" }).finished.then(() => d.remove());
    }));
  }
  const dust = (card, nail, delay) => puff(card, ...centre(nail), delay);

  // A plank snapping into its slot knocks clouds of dust off its edges: down from the bottom, up from the top, out of
  // the ends. Heavier and greyer than the nail dust so it reads against the parchment and the new-ride glow.
  function landDust(card) {
    const w = parseFloat(card.el.style.width), h = parseFloat(card.el.style.height), jobs = [];
    const cloud = { cls: "dust dirt", sizes: [18, 42], reach: [16, 56], life: [550, 850] };
    for (let k = 0, n = Math.round(rand(5, 8)); k < n; k++) {
      const bottom = Math.random() < 0.6;
      jobs.push(puff(card, rand(0.04, 0.96) * w, bottom ? h : 0, rand(0, 70),
        { ...cloud, count: rand(4, 8), away: bottom ? Math.PI / 2 : -Math.PI / 2 }));
    }
    for (const [x, away] of [[0, Math.PI], [w, 0]]) {
      if (Math.random() < 0.75) jobs.push(puff(card, x, rand(0.3, 0.7) * h, rand(0, 50), { ...cloud, count: rand(3, 6), away }));
    }
    return Promise.all(jobs);
  }

  // Each nail is hammered in from above, with a puff of dust and a jolt through the plank.
  function nailIn(card) {
    let at = rand(0, 40);
    return Promise.all(card.nails.map(n => {
      const delay = at, dur = rand(120, 180), impact = delay + dur * 0.7;
      at += rand(70, 150);
      play(card.el, [{ transform: pose() }, { transform: pose({ y: rand(2, 5), z: rand(-.5, .5) }) }, { transform: pose() }],
        { duration: 130, delay: impact, easing: "ease-out" });
      return Promise.all([
        play(n, [
          { transform: `translate(${rand(-4, 4)}px, -10px) scale(2.8)`, opacity: 0 },
          { transform: "translate(0px, 0px) scale(.8)", opacity: 1, offset: 0.7 },
          { transform: "translate(0px, 0px) scale(1)", opacity: 1 },
        ], { duration: dur, delay, easing: "ease-in", fill: "backwards" }).finished.then(() => { n.style.opacity = ""; }),
        dust(card, n, impact),
      ]);
    }));
  }

  // The sheriff's star spins like it was flicked, overshoots, then wiggles back and forth, each swing smaller, until it
  // settles. Only whole turns: the designer's star isn't evenly shaped (a 60° turn changes ~6% of it), so anything else
  // would snap back when the spin ends. Only the star turns; the number stays upright.
  function spin(card) {
    const dir = sign(), turns = (1 + Math.floor(Math.random() * 2)) * 360 * dir;
    const frames = [{ transform: "rotate(0deg)", easing: "cubic-bezier(.15,.85,.35,1)" }];
    let swing = rand(14, 24), at = rand(0.5, 0.58);
    for (let k = 0, wiggles = Math.round(rand(3, 5)); k < wiggles; k++) {
      frames.push({ transform: `rotate(${turns + dir * swing * (k % 2 ? -1 : 1)}deg)`, offset: at, easing: "ease-in-out" });
      swing *= rand(0.45, 0.62);
      at += (1 - at) * rand(0.28, 0.38);
    }
    frames.push({ transform: `rotate(${turns}deg)` });
    return play(card.starImg, frames, { duration: rand(1300, 1800) }).finished;
  }

  // A new plank flies up from below the screen at its own wonky angle, still crooked as it reaches its slot, then
  // snaps flat with a quick overshoot. Then it gets nailed and the star spins.
  async function enter(card, i, delay) {
    layout(card, i);
    showNumber(card);
    card.nails.forEach(n => { n.style.opacity = "0"; });
    card.el.style.zIndex = 5; // passes in front of the planks it overtakes
    const lean = rand(4, 30) * sign(), tip = rand(-35, 35), turn = rand(-25, 25); // some nearly level, some steep
    const rise = offscreen(i, lean, tip, turn); // starts wholly out of sight, so it slides in rather than popping into view
    const lean2 = lean * rand(-0.7, 1.1); // partway up it may hold its lean or swing the other way
    const late = rand(3, 13) * sign(); // still crooked on arrival
    await play(card.el, [
      { transform: pose({ x: rand(-90, 90), y: rise, z: lean, flip: tip, yaw: turn }), easing: "cubic-bezier(.2,.7,.4,1)" },
      { transform: pose({ x: rand(-30, 30), y: rise * rand(.15, .3), z: lean2, flip: tip * rand(.2, .6), yaw: turn * rand(.2, .6) }),
        offset: rand(0.45, 0.55), easing: "ease-in-out" },
      { transform: pose({ x: rand(-8, 8), y: rand(-4, 6), z: late, flip: tip * rand(0, .15) }), offset: rand(0.72, 0.8), easing: "cubic-bezier(.6,0,.2,1)" },
      { transform: pose({ y: -rand(3, 9), z: -late * rand(.12, .3) }), offset: rand(0.86, 0.9), easing: "ease-out" }, // the snap
      { transform: pose() },
    ], { duration: rand(560, 760), delay, fill: "backwards" }).finished;
    card.el.style.zIndex = "";
    await Promise.all([landDust(card), nailIn(card)]);
    await spin(card);
  }

  // A plank changes Position: it flips as it falls (or rises) past the plank overtaking it. Halfway, while it is
  // edge-on, it swaps to the new Position's size and art, so crossing into or out of the top 3 never shows a jump.
  async function move(card, to, delay) {
    const dy = LAYOUT.slots[to].plank.y - LAYOUT.slots[card.slot].plank.y;
    const flip = 90 * sign(), z = rand(-5, 5), dur = rand(440, 620) + 40 * Math.abs(to - card.slot);
    const half = play(card.el, [{ transform: pose() }, { transform: pose({ y: dy / 2, z, flip }) }],
      { duration: dur / 2, delay, easing: "ease-in", fill: "both" });
    await half.finished;
    layout(card, to);
    const land = play(card.el, [
      { transform: pose({ y: -dy / 2, z, flip: -flip }) },
      { transform: pose({ y: Math.sign(dy) * rand(3, 9), z: rand(-1.2, 1.2) }), offset: rand(0.75, 0.85) },
      { transform: pose() },
    ], { duration: dur / 2, easing: "ease-out" });
    half.cancel();
    await land.finished;
    showNumber(card);
    await Promise.all([landDust(card), spin(card)]);
  }

  function remove(card) {
    card.el.remove();
    cards.delete(card.id);
  }

  // The star comes loose and pings off: up and out to the side, usually off the plank's open end, tumbling, then it
  // drops off the bottom. It is moved out of the plank first so it flies its own path while the plank falls.
  function ping(card, delay) {
    const s = card.star, p = card.el.style;
    const x0 = parseFloat(p.left) + parseFloat(s.style.left), y0 = parseFloat(p.top) + parseFloat(s.style.top);
    board.append(s);
    s.classList.add("loose");
    Object.assign(s.style, { left: px(x0), top: px(y0) });
    // it hangs at the top of its hop while the plank drops away, so the two clearly part company
    const dx = rand(70, 170) * (Math.random() < 0.75 ? -1 : 1), up = rand(60, 130), tumble = sign() * rand(300, 820);
    return play(s, [
      { transform: "translate(0px, 0px) rotate(0deg)", easing: "cubic-bezier(.2,.8,.4,1)" },
      { transform: `translate(${dx * .5}px, ${-up}px) rotate(${tumble * .35}deg)`, offset: rand(0.3, 0.38), easing: "cubic-bezier(.5,0,1,.7)" },
      { transform: `translate(${dx}px, ${BELOW + 200 - y0}px) rotate(${tumble}deg)` },
    ], { duration: rand(1000, 1300), delay, fill: "forwards" }).finished.then(() => s.remove());
  }

  // Bumped off the board by a new ride: a jolt, then it tumbles off the bottom of the screen.
  async function knockOff(card, delay) {
    card.el.style.zIndex = 6;
    const z = rand(14, 40) * sign(), fall = offscreen(card.slot, z) + rand(20, 120);
    const star = ping(card, delay + rand(80, 140)); // shaken loose by the jolt
    await play(card.el, [
      { transform: pose() },
      { transform: pose({ y: -rand(6, 18), z: rand(-4, 4) }), offset: 0.15 },
      { transform: pose({ x: rand(-180, 180), y: fall, z, flip: sign() * 360 * Math.round(rand(1, 2)) }) },
    ], { duration: rand(760, 1000), delay, easing: "cubic-bezier(.5,0,.9,.6)", fill: "forwards" }).finished;
    remove(card);
    await star;
  }

  // Removed by staff: the nails pop out one by one with a puff, the plank swings on its last nail, then drops away.
  async function pryOff(card, delay) {
    card.el.style.zIndex = 6;
    const [first, last] = Math.random() < 0.5 ? card.nails : [...card.nails].reverse();
    const pop = (n, at) => {
      dust(card, n, at);
      play(n, [{ transform: "translate(0px, 0px) scale(1)", opacity: 1 },
        { transform: `translate(${rand(-14, 14)}px, ${-rand(10, 26)}px) scale(1.9)`, opacity: 0 }],
        { duration: 170, delay: at, easing: "ease-out", fill: "forwards" });
    };
    const dur = rand(900, 1150), swingEnd = rand(0.26, 0.34);
    const star = ping(card, delay + rand(20, 90)); // goes with the first nail
    pop(first, delay);
    pop(last, delay + dur * swingEnd);
    const [px0, py0] = centre(last);
    card.el.style.transformOrigin = `${px0}px ${py0}px`; // hangs from the nail still in
    const swing = -rand(14, 26); // the free (left) end drops
    await play(card.el, [
      { transform: pose() },
      { transform: pose({ z: swing }), offset: swingEnd, easing: "ease-in" },
      { transform: pose({ x: rand(-120, 120), y: BELOW + 260 - LAYOUT.slots[card.slot].plank.y, z: swing * rand(1.8, 3), flip: sign() * 360 }) },
    ], { duration: dur, delay: delay + 150, easing: "cubic-bezier(.4,0,.8,.5)", fill: "forwards" }).finished;
    remove(card);
    await star;
  }

  // Animates the board from what is shown to `next`, resolving once every plank has settled.
  async function apply(next) {
    const top = next.top, ids = new Set(top.map(e => e.id));
    const leaving = shown.filter(c => !ids.has(c.id));
    const arriving = top.filter(e => !cards.has(e.id));
    const firstFill = !shown.length;
    // More rides than before means a new ride pushed planks off; fewer means staff removed them. (Positions alone
    // can't tell: deleting 10th, with an 11th waiting, looks the same as a new ride landing 10th.)
    const knocked = next.total > shownTotal && !firstFill;
    shownTotal = next.total;
    const jobs = [];
    if (!top.length && leaving.length > 1) { // board reset: every plank is prised off, in a ragged cascade
      leaving.forEach(c => jobs.push(pryOff(c, rand(0, 450) + (9 - c.slot) * 35)));
    } else {
      leaving.forEach(c => jobs.push(knocked ? knockOff(c, rand(0, 80)) : pryOff(c, 0)));
    }
    const settle = leaving.length && !knocked ? 320 : 0; // after a removal, the rest wait for the first nail to pop
    top.forEach((e, i) => {
      const card = cards.get(e.id);
      // first load: the board builds up from the bottom; later, a plank arriving from 11th waits for the others to move up
      if (!card) jobs.push(enter(createCard(e), i, firstFill ? (top.length - 1 - i) * rand(80, 120) : settle + (knocked ? 0 : 280)));
      else if (card.slot !== i) jobs.push(move(card, i, settle + rand(0, 120)));
    });
    shown = top.map(e => cards.get(e.id));
    await Promise.all(jobs);
  }

  // Board updates play one after another, each waiting for the last to settle.
  let queue = Promise.resolve(), seenLatest, highlightId = null, highlightTimer;
  // The glow pulses in from nothing (its CSS keyframes start at none) and fades out from wherever its pulse has got to.
  const highlight = () => cards.forEach(c => {
    const on = c.id === highlightId, was = c.el.classList.contains("new");
    if (on && !was) c.el.classList.add("new");
    if (!on && was) {
      const from = getComputedStyle(c.wood).filter;
      c.el.classList.remove("new");
      if (from !== "none") play(c.wood, [{ filter: from }, { filter: "none" }], { duration: 1200, easing: "ease-out" });
    }
  });

  function connect() {
    // EventSource reconnects by itself and the server re-sends the whole board on connect.
    const events = new EventSource("/api/events");
    events.onopen = () => { $("status").textContent = ""; };
    events.onerror = () => { $("status").textContent = "Reconnecting to the server…"; };
    events.onmessage = e => {
      const next = JSON.parse(e.data);
      // Mark an Entry saved since this page started listening (not whatever was latest when it loaded).
      const fresh = seenLatest !== undefined && next.latestId && next.latestId !== seenLatest ? next.latestId : null;
      seenLatest = next.latestId;
      queue = queue.then(() => {
        const done = apply(next);
        if (fresh) {
          highlightId = fresh;
          clearTimeout(highlightTimer);
          highlightTimer = setTimeout(() => { highlightId = null; highlight(); }, HIGHLIGHT_MS);
        }
        highlight();
        return done;
      }).catch(err => console.error(err));
    };
  }

  // Text is placed on the design's baselines, which needs the real fonts' metrics, so wait for them.
  Promise.all(["900 43px 'Rozanova HUM'", "400 43px 'Rozanova HUM'", "95px Sancreek"].map(f => document.fonts.load(f)))
    .then(() => {
      $("stage").style.setProperty("--baseline-900", baselineEm("900 100px 'Rozanova HUM'"));
      $("stage").style.setProperty("--baseline-number", baselineEm("100px Sancreek"));
      connect();
    });
})();
