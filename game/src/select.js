
import { CONFIG } from "./config.js";
import { FIGHTER_DEFS, createFighter } from "./fighter.js";
import { SUPERS } from "./meter.js";
import { drawFighter } from "./render.js";

export const FIGHTER_ORDER = ["RUST", "VOLT", "MIRA", "BRUNO"];

export const TRADEOFFS = {
  RUST: "Slow but hits like a truck — long reach, slow recovery.",
  VOLT: "Fastest jab in the alley — light hits, huge combos.",
  MIRA: "Balanced viper — spinning kicks, mid-range control.",
  BRUNO: "Slowest, strongest — one hit can end a round.",
};

export const KPI_STRIP = "4 FIGHTERS · 16 MOVES · BEST OF 3 · SUPER METER · 4 SUPER MOVES";

const VERSUS_SECONDS = 1.4; 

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
    p1: 0, 
    p2: 1, 
    p1Locked: false,
    p2Locked: false,
    phase: "pick", 
    versusT: 0,
    clicks: [], 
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

export function updateSelect(sel, dt, input, opts = {}) {
  if (sel.phase === "pick") {
    if (!sel.p1Locked) {
      if (input.pressed("p1", "left")) sel.p1 = (sel.p1 + FIGHTER_ORDER.length - 1) % FIGHTER_ORDER.length;
      if (input.pressed("p1", "right")) sel.p1 = (sel.p1 + 1) % FIGHTER_ORDER.length;
      if (input.pressed("p1", "jab")) sel.p1Locked = true;
    }
    if (!sel.p2Locked) {
      if (input.pressed("p2", "left")) sel.p2 = (sel.p2 + FIGHTER_ORDER.length - 1) % FIGHTER_ORDER.length;
      if (input.pressed("p2", "right")) sel.p2 = (sel.p2 + 1) % FIGHTER_ORDER.length;
      if (input.pressed("p2", "jab")) sel.p2Locked = true;
    }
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

  sel.versusT += dt;
  if (opts.holdVersus) return null;
  if (sel.versusT >= VERSUS_SECONDS || input.enterPressed()) return "start";
  return null;
}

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

  ctx.fillStyle = "rgba(10,10,20,0.82)";
  ctx.beginPath();
  ctx.roundRect(r.x, r.y, r.w, r.h, 12);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#3a3a48";
  ctx.stroke();

  ctx.lineWidth = 4;
  if (sel.p1Locked && isP1 && sel.p2Locked && isP2) {
    ctx.strokeStyle = "#ffd23f"; 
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

  const pv = sel.previews[i];
  pv.x = cx;
  const pg = ctx.createLinearGradient(0, r.y + 40, 0, r.y + 244);
  pg.addColorStop(0, "rgba(255,255,255,0.10)");
  pg.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = pg;
  ctx.fillRect(r.x + 6, r.y + 40, r.w - 12, 204);
  ctx.fillStyle = "rgba(0,0,0,0.45)";
  ctx.beginPath();
  ctx.ellipse(cx, r.y + 242, 62, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  drawFighter(ctx, pv, elapsed, { scale: 200 / pv.height, feetY: r.y + 238, noShadow: true, noLabel: true, pose: "taunt" });

  ctx.textAlign = "center";
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 32px sans-serif";
  ctx.fillText(name, cx, r.y + 272);
  ctx.fillStyle = "#ffd23f";
  ctx.font = "bold 17px sans-serif";
  ctx.fillText(def.title.toUpperCase(), cx, r.y + 296);

  const bars = statBars(name);
  bars.forEach((b, bi) => drawStatBar(ctx, r.x + 24, r.y + 314 + bi * 30, r.w - 48, b));

  ctx.textAlign = "center";
  ctx.fillStyle = "#ffe14d";
  ctx.font = "bold 16px sans-serif";
  ctx.fillText(`SUPER: ${sup.name}`, cx, r.y + 424);
  ctx.fillStyle = "#c8c8d8";
  ctx.font = "15px sans-serif";
  ctx.fillText(sup.blurb, cx, r.y + 446);

  drawTradeoff(ctx, TRADEOFFS[name], cx, r.y + 472, r.w - 36);

  if ((isP1 && sel.p1Locked) || (isP2 && sel.p2Locked)) {
    ctx.font = "bold 22px sans-serif";
    ctx.fillStyle = "#ffd23f";
    ctx.fillText("— LOCKED —", cx, r.y + 496);
  }
  void elapsed;
}

export function drawSelect(ctx, sel, elapsed) {
  drawKpiStrip(ctx, 12);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 44px sans-serif";
  ctx.shadowColor = "#ff2e63";
  ctx.shadowBlur = 18;
  ctx.fillText("CHOOSE YOUR FIGHTER", CONFIG.width / 2, 92);
  ctx.shadowBlur = 0;
  ctx.font = "18px sans-serif";
  const cw = ctx.measureText("P1: A / D to pick · F to lock in      P2: ← / → to pick · K to lock in      or click a card").width;
  ctx.fillStyle = "rgba(8,8,16,0.78)";
  ctx.beginPath();
  ctx.roundRect(CONFIG.width / 2 - cw / 2 - 14, 99, cw + 28, 30, 8);
  ctx.fill();
  ctx.fillStyle = "#c8c8d8";
  ctx.fillText("P1: A / D to pick · F to lock in      P2: ← / → to pick · K to lock in      or click a card", CONFIG.width / 2, 120);
  for (let i = 0; i < FIGHTER_ORDER.length; i++) drawCard(ctx, sel, i, elapsed);
  ctx.fillStyle = "#9fb2c8";
  ctx.font = "16px sans-serif";
  ctx.fillText("Both players lock in to see the versus screen — mirror matches allowed.", CONFIG.width / 2, 662);
}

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

export function drawVersus(ctx, sel, elapsed) {
  const names = selectNames(sel);
  const p1Def = FIGHTER_DEFS[names.p1];
  const p2Def = FIGHTER_DEFS[names.p2];
  drawKpiStrip(ctx, 12);
  void elapsed;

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

  drawVersusStats(ctx, names.p1, 380, 196);
  drawVersusStats(ctx, names.p2, 900, 196);

  const v1 = createFighter(names.p1, 205, 1);
  const v2 = createFighter(names.p2, 1075, -1);
  for (const v of [v1, v2]) {
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.beginPath();
    ctx.ellipse(v.x, 654, 62, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    drawFighter(ctx, v, elapsed, { scale: 0.85, feetY: 650, noShadow: true, noLabel: true, pose: "taunt" });
  }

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
