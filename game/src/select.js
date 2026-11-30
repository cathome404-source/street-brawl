// ALLEY KINGS — character select + versus screen (select.js).
// 4 fighters, data-driven from fighter.js (stats) + meter.js (supers).
// P1: A/D move, F lock in. P2: arrow keys, K lock in. Mouse: click a card
// to lock the next unlocked player in. Both locked -> versus screen
// ("RUST vs VOLT" + big portraits + "FIGHT!") -> match starts.
//
// Honest numbers only: each fighter has jab + kick + super + taunt =
// 4 moves x 4 fighters = 16 moves. The KPI strip says 16, never 24.

import { CONFIG } from "./config.js";
import { FIGHTER_DEFS, createFighter } from "./fighter.js";
import { SUPERS } from "./meter.js";
import { drawFighter, drawFighterBust } from "./render.js";

export const FIGHTER_ORDER = ["RUST", "VOLT", "MIRA", "BRUNO"];

// One-line trade-off per fighter, printed on the card.
export const TRADEOFFS = {
  RUST: "Slow but hits like a truck — long reach, slow recovery.",
  VOLT: "Fastest jab in the alley — light hits, huge combos.",
  MIRA: "Balanced viper — spinning kicks, mid-range control.",
  BRUNO: "Slowest, strongest — one hit can end a round.",
};

// Only numbers that are really in the game: 4 fighters, 16 moves
// (jab/kick/super/taunt x 4), best of 3, super meter, 4 super moves
// (one signature super per fighter). No FPS claim — nothing measures it.
export const KPI_STRIP = "4 FIGHTERS · 16 MOVES · BEST OF 3 · SUPER METER · 4 SUPER MOVES";

const VERSUS_SECONDS = 1.4; // versus screen holds this long, then the match starts

// Stat bars, normalised from the real frame data in fighter.js:
// SPD = walk speed (/400), PWR = kick damage (/20), RNG = kick range (/140).
function statBars(defName) {
  const d = FIGHTER_DEFS[defName];
  return [
    { label: "SPD", value: d.walkSpeed / 400, color: "#38e1ff" },
    { label: "PWR", value: d.moves.kick.damage / 20, color: "#ff5a2e" },
    { label: "RNG", value: d.moves.kick.range / 140, color: "#7dff5e" },
  ];
}

export function createSelect() {
  return {
    p1: 0, // index into FIGHTER_ORDER (RUST)
    p2: 1, // VOLT
    p1Locked: false,
    p2Locked: false,
    phase: "pick", // "pick" | "versus"
    versusT: 0,
    clicks: [], // pending mouse clicks {x, y} in canvas coords
    // Bust portraits for the cards (fighter objects are only used for art).
    previews: FIGHTER_ORDER.map((n) => createFighter(n, 0, 1)),
  };
}

export function resetSelect(sel) {
  sel.p1 = 0;
  sel.p2 = 1;
  sel.p1Locked = false;
  sel.p2Locked = false;
  sel.phase = "pick";
  sel.versusT = 0;
  sel.clicks.length = 0;
}

// Click a card to lock the next unlocked player in. The listener lives on
// the canvas; coordinates are converted to the 1280x720 canvas space.
export function attachSelectMouse(canvas, sel) {
  canvas.addEventListener("click", (e) => {
    const r = canvas.getBoundingClientRect();
    if (r.width === 0) return;
    sel.clicks.push({
      x: ((e.clientX - r.left) * CONFIG.width) / r.width,
      y: ((e.clientY - r.top) * CONFIG.height) / r.height,
    });
  });
}

export function selectNames(sel) {
  return { p1: FIGHTER_ORDER[sel.p1], p2: FIGHTER_ORDER[sel.p2] };
}

// Card geometry, shared by draw + click hit-testing.
function cardRect(i) {
  return { x: 32 + i * (292 + 16), y: 130, w: 292, h: 500 };
}

function lockNext(sel, i) {
  if (!sel.p1Locked) {
    sel.p1 = i;
    sel.p1Locked = true;
  } else if (!sel.p2Locked) {
    sel.p2 = i;
    sel.p2Locked = true;
  }
}

// Advance the select. Returns "start" when the versus screen has played
// out (or Enter was pressed on it) and the match should begin.
// `opts.holdVersus` (screenshot mode) freezes the versus screen so the
// capture always lands on it.
export function updateSelect(sel, dt, input, opts = {}) {
  if (sel.phase === "pick") {
    // P1: A/D move, F lock in.
    if (!sel.p1Locked) {
      if (input.pressed("p1", "left")) sel.p1 = (sel.p1 + FIGHTER_ORDER.length - 1) % FIGHTER_ORDER.length;
      if (input.pressed("p1", "right")) sel.p1 = (sel.p1 + 1) % FIGHTER_ORDER.length;
      if (input.pressed("p1", "jab")) sel.p1Locked = true;
    }
    // P2: arrow keys, K lock in.
    if (!sel.p2Locked) {
      if (input.pressed("p2", "left")) sel.p2 = (sel.p2 + FIGHTER_ORDER.length - 1) % FIGHTER_ORDER.length;
      if (input.pressed("p2", "right")) sel.p2 = (sel.p2 + 1) % FIGHTER_ORDER.length;
      if (input.pressed("p2", "jab")) sel.p2Locked = true;
    }
    // Mouse clicks: each click locks the next unlocked player onto a card.
    while (sel.clicks.length > 0) {
      const c = sel.clicks.shift();
      for (let i = 0; i < FIGHTER_ORDER.length; i++) {
        const r = cardRect(i);
        if (c.x >= r.x && c.x <= r.x + r.w && c.y >= r.y && c.y <= r.y + r.h) {
          lockNext(sel, i);
          break;
        }
      }
    }
    if (sel.p1Locked && sel.p2Locked) {
      sel.phase = "versus";
      sel.versusT = 0;
    }
    return null;
  }

  // Versus screen: holds VERSUS_SECONDS, then the match starts.
  sel.versusT += dt;
  if (opts.holdVersus) return null;
  if (sel.versusT >= VERSUS_SECONDS || input.enterPressed()) return "start";
  return null;
}

// KPI strip: measured numbers only, gold on a dark plate, top centre.
export function drawKpiStrip(ctx, y = 14) {
  const { width } = CONFIG;
  ctx.save();
  ctx.font = "bold 22px sans-serif";
  const w = ctx.measureText(KPI_STRIP).width + 48;
  ctx.fillStyle = "rgba(8,8,16,0.82)";
  ctx.beginPath();
  ctx.roundRect(width / 2 - w / 2, y, w, 34, 8);
  ctx.fill();
  ctx.strokeStyle = "#ffd23f";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#ffd23f";
  ctx.fillText(KPI_STRIP, width / 2, y + 18);
  ctx.restore();
}

function drawStatBar(ctx, x, y, w, bar) {
  ctx.font = "bold 15px sans-serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#c8c8d8";
  ctx.fillText(bar.label, x, y + 15);
  const bx = x + 48;
  const bw = w - 48;
  ctx.fillStyle = "#101016";
  ctx.fillRect(bx - 1, y - 1, bw + 2, 16);
  ctx.fillStyle = bar.color;
  ctx.fillRect(bx, y, Math.max(4, bw * Math.min(1, bar.value)), 14);
}

// Wrap one trade-off line into at most two lines inside a card.
function drawTradeoff(ctx, text, cx, y, maxW) {
  ctx.font = "italic 15px sans-serif";
  ctx.textAlign = "center";
  ctx.fillStyle = "#d8d8e8";
  const words = text.split(" ");
  const lines = [];
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  lines.slice(0, 2).forEach((l, i) => ctx.fillText(l, cx, y + i * 19));
}

function drawCard(ctx, sel, i, elapsed) {
  const name = FIGHTER_ORDER[i];
  const def = FIGHTER_DEFS[name];
  const sup = SUPERS[name];
  const r = cardRect(i);
  const cx = r.x + r.w / 2;
  const isP1 = sel.p1 === i;
  const isP2 = sel.p2 === i;

  // Panel (semi-transparent so the night city shows through).
  ctx.fillStyle = "rgba(10,10,20,0.82)";
  ctx.beginPath();
  ctx.roundRect(r.x, r.y, r.w, r.h, 12);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#3a3a48";
  ctx.stroke();

  // Cursor borders: red = P1, cyan = P2, gold = locked.
  ctx.lineWidth = 4;
  if (sel.p1Locked && isP1 && sel.p2Locked && isP2) {
    ctx.strokeStyle = "#ffd23f"; // both locked on the same fighter
  } else if (isP1 && isP2) {
    ctx.strokeStyle = "#ff5a2e";
  } else if (isP1) {
    ctx.strokeStyle = sel.p1Locked ? "#ffd23f" : "#ff5a2e";
  } else if (isP2) {
    ctx.strokeStyle = sel.p2Locked ? "#ffd23f" : "#38e1ff";
  }
  if (isP1 || isP2) {
    ctx.beginPath();
    ctx.roundRect(r.x + 2, r.y + 2, r.w - 4, r.h - 4, 10);
    ctx.stroke();
  }

  // P1 / P2 tags (top corners) + LOCKED stamp.
  ctx.font = "bold 17px sans-serif";
  ctx.textAlign = "left";
  if (isP1) {
    ctx.fillStyle = "#ff5a2e";
    ctx.beginPath();
    ctx.roundRect(r.x + 10, r.y + 10, 44, 26, 6);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.fillText("P1", r.x + 20, r.y + 29);
  }
  if (isP2) {
    ctx.textAlign = "right";
    ctx.fillStyle = "#0ea5c9";
    ctx.beginPath();
    ctx.roundRect(r.x + r.w - 54, r.y + 10, 44, 26, 6);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.fillText("P2", r.x + r.w - 20, r.y + 29);
    ctx.textAlign = "left";
  }

  // Bust portrait.
  drawFighterBust(ctx, sel.previews[i], cx - 75, r.y + 48, 150);

  // Name + title.
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 32px sans-serif";
  ctx.fillText(name, cx, r.y + 238);
  ctx.fillStyle = "#ffd23f";
  ctx.font = "bold 17px sans-serif";
  ctx.fillText(def.title.toUpperCase(), cx, r.y + 264);

  // Stat bars.
  const bars = statBars(name);
  bars.forEach((b, bi) => drawStatBar(ctx, r.x + 24, r.y + 288 + bi * 30, r.w - 48, b));

  // Signature super (16px: "SUPER: LIGHTNING FLURRY" must fit the card).
  // NOTE: drawStatBar above leaves textAlign "left" — reset to centre
  // here, or the name starts at the card centre and runs off the right
  // edge under the next card (S7 visual check caught this).
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffe14d";
  ctx.font = "bold 16px sans-serif";
  ctx.fillText(`SUPER: ${sup.name}`, cx, r.y + 402);
  ctx.fillStyle = "#c8c8d8";
  ctx.font = "15px sans-serif";
  ctx.fillText(sup.blurb, cx, r.y + 424);

  // Trade-off (honest, one line wrapped to two).
  drawTradeoff(ctx, TRADEOFFS[name], cx, r.y + 452, r.w - 36);

  // LOCKED stamp.
  if ((isP1 && sel.p1Locked) || (isP2 && sel.p2Locked)) {
    ctx.font = "bold 22px sans-serif";
    ctx.fillStyle = "#ffd23f";
    ctx.fillText("— LOCKED —", cx, r.y + 492);
  }
  void elapsed;
}

// Character select: KPI strip + title + 4 fighter cards + controls hint.
// The stage is drawn underneath by main.js.
export function drawSelect(ctx, sel, elapsed) {
  drawKpiStrip(ctx, 12);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 44px sans-serif";
  ctx.shadowColor = "#ff2e63";
  ctx.shadowBlur = 18;
  ctx.fillText("CHOOSE YOUR FIGHTER", CONFIG.width / 2, 92);
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#c8c8d8";
  ctx.font = "18px sans-serif";
  ctx.fillText("P1: A / D to pick · F to lock in      P2: ← / → to pick · K to lock in      or click a card", CONFIG.width / 2, 120);
  for (let i = 0; i < FIGHTER_ORDER.length; i++) drawCard(ctx, sel, i, elapsed);
  ctx.fillStyle = "#9fb2c8";
  ctx.font = "16px sans-serif";
  ctx.fillText("Both players lock in to see the versus screen — mirror matches allowed.", CONFIG.width / 2, 662);
}

// Mini stat bars + trade-off under one fighter's name on the versus
// screen (same real numbers as the select cards). A dark plate sits
// behind the block so the neon signs behind it cannot clutter the bars.
function drawVersusStats(ctx, name, cx, y) {
  ctx.fillStyle = "rgba(8,8,16,0.62)";
  ctx.beginPath();
  ctx.roundRect(cx - 122, y - 10, 244, 132, 10);
  ctx.fill();
  const bars = statBars(name);
  bars.forEach((b, i) => {
    const by = y + i * 26;
    ctx.font = "bold 14px sans-serif";
    ctx.textAlign = "left";
    ctx.fillStyle = "#c8c8d8";
    ctx.fillText(b.label, cx - 110, by + 13);
    ctx.fillStyle = "#101016";
    ctx.fillRect(cx - 62, by, 172, 13);
    ctx.fillStyle = b.color;
    ctx.fillRect(cx - 62, by, Math.max(4, 172 * Math.min(1, b.value)), 13);
  });
  drawTradeoff(ctx, TRADEOFFS[name], cx, y + 96, 300);
}

// Versus screen: big names, the two fighters standing in the arena,
// "VS" between them and "FIGHT!" once the beat lands. Fighters are drawn
// by main.js (they are the real match fighters); this draws the overlay.
export function drawVersus(ctx, sel, elapsed) {
  const names = selectNames(sel);
  const p1Def = FIGHTER_DEFS[names.p1];
  const p2Def = FIGHTER_DEFS[names.p2];
  drawKpiStrip(ctx, 12);
  void elapsed;

  // Big names + titles, left and right.
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 64px sans-serif";
  ctx.shadowColor = "#000000";
  ctx.shadowBlur = 14;
  ctx.fillText(names.p1, 380, 118);
  ctx.fillText(names.p2, 900, 118);
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#ffd23f";
  ctx.font = "bold 20px sans-serif";
  ctx.fillText(p1Def.title.toUpperCase(), 380, 148);
  ctx.fillText(p2Def.title.toUpperCase(), 900, 148);
  ctx.fillStyle = "#ffe14d";
  ctx.font = "bold 18px sans-serif";
  ctx.fillText(`SUPER: ${SUPERS[names.p1].name}`, 380, 176);
  ctx.fillText(`SUPER: ${SUPERS[names.p2].name}`, 900, 176);

  // Stat bars + trade-off under each name (the select's info, on the
  // versus screen too, so shot 1 shows all four systems at once).
  drawVersusStats(ctx, names.p1, 380, 196);
  drawVersusStats(ctx, names.p2, 900, 196);

  // VS badge between the fighters, above their heads.
  ctx.save();
  ctx.translate(CONFIG.width / 2, 260);
  ctx.fillStyle = "#ff2e63";
  ctx.beginPath();
  ctx.arc(0, 0, 58, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#ffd23f";
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 56px sans-serif";
  ctx.textBaseline = "middle";
  ctx.fillText("VS", 0, 3);
  ctx.restore();
  ctx.textBaseline = "alphabetic";

  // "FIGHT!" lands once the versus beat has played (~0.9 s in).
  if (sel.versusT > 0.9) {
    ctx.save();
    ctx.translate(CONFIG.width / 2, 500);
    ctx.fillStyle = "#ffd23f";
    ctx.font = "bold 76px sans-serif";
    ctx.shadowColor = "#ff2e63";
    ctx.shadowBlur = 26;
    ctx.fillText("FIGHT!", 0, 0);
    ctx.restore();
  }
}
