// Scales #stage to fit the screen, at whatever size its CSS gives it: 1080x1920 for the Leaderboard, 1920x1080 for
// the Plinth. Shared by the pages built on an artboard.
const stageEl = document.getElementById("stage");
const fitStage = () => stageEl.style.setProperty("--scale", Math.min(innerWidth / stageEl.offsetWidth, innerHeight / stageEl.offsetHeight));
addEventListener("resize", fitStage);
fitStage();

// The short rules either side of the title's subtitle, as SVG lines for the page's title <svg>.
const titleRules = () => LAYOUT.rules.map(r => `<line class="rule" x1="${r.x1}" y1="${r.y1}" x2="${r.x2}" y2="${r.y2}" stroke-width="${r.width}"/>`).join("");

// Resolves once each font has loaded or failed, never rejecting. A missing font file (the licensed Rozanova HUM isn't
// in git: see the README) must only cost the look, with text in the fallback face, never stop the page working.
const fontsReady = fonts => Promise.allSettled(fonts.map(f => document.fonts.load(f))).then(results =>
  results.forEach((r, i) => { if (r.status === "rejected") console.warn(`Font not loaded: ${fonts[i]}. See "Fonts" in the README.`); }));

// Shrinks the text in box (a .fit element whose first child holds the text) until it fits box's width.
// Names are capped at 10 characters, so the worst case is ~85% of size: still legible from across the room.
function fitText(box, size) {
  const text = box.firstElementChild;
  box.style.fontSize = size + "px";
  const room = box.clientWidth, need = text.offsetWidth;
  if (need > room) box.style.fontSize = size * room / need + "px";
}

// How far below the top of a line-height:1 line box the text baseline sits, in em.
// Lets text be placed on the design's baselines, which is how Illustrator positions it.
function baselineEm(font) {
  const probe = document.createElement("div");
  probe.style.cssText = `position:absolute; visibility:hidden; font:${font}; line-height:1`; // after font: the shorthand resets line-height
  probe.innerHTML = 'X<i style="display:inline-block; width:0; height:0; vertical-align:baseline"></i>';
  document.body.append(probe);
  const em = probe.lastChild.offsetTop / parseFloat(getComputedStyle(probe).fontSize);
  probe.remove();
  return em;
}
