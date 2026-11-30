// ALLEY KINGS — game loop (session 3: core combat + effects wired in).
// States: "title" (press Enter) -> "fight" (two fighters, real combat).
// Rounds / supers / select land in later sessions; a KO here shows the
// callout + slow-mo and Enter rematches the round.

import { CONFIG } from "./config.js";
import { input } from "./input.js";
import { createStageState, updateStage, drawStage, drawStageLight } from "./stage.js";
import { createFighter, updateFighter } from "./fighter.js";
import { createCombatStats, resolveHit, updateDamageNumbers, drawDamageNumbers } from "./combat.js";
import { createEffects, updateEffects, drawEffects, drawAfterimages, shakeOffset } from "./effects.js";
import { drawFighter, drawFighterGhost, drawHUD } from "./render.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const p1 = createFighter("RUST", 380, 1);
const p2 = createFighter("VOLT", 900, -1);
const p1Stats = createCombatStats();
const p2Stats = createCombatStats();
const fx = createEffects();
const stage = createStageState();

// HUD state: chip ghost drains slowly toward real hp; meter/combo come
// straight from the live combat stats.
const hud = {
  timeLeft: CONFIG.roundTime,
  round: 1,
  p1Rounds: 0,
  p2Rounds: 0,
  p1Combo: 0,
  p2Combo: 0,
  p1Meter: 0,
  p2Meter: 0,
  p1Chip: 1,
  p2Chip: 1,
};

let state = "title";
const params = new URLSearchParams(location.search);
if (params.get("fight")) state = "fight";
const demoMode = params.get("demo") === "1"; // scripted fight for screenshots
let timeLeft = CONFIG.roundTime;
let elapsed = 0;
let koAt = -1; // elapsed time of the KO (rematch prompt after 2.5 s)
let last = performance.now();

// --- scripted demo fight (?demo=1): walks the fighters together and trades
// blows on a fixed timeline so screenshots show real combat effects. ---
const demoScript = [
  { t: 0.6, fn: () => { p1.x = 560; p2.x = 720; } },
  { t: 1.0, fn: () => startAttackSafe(p1, "jab") },
  { t: 1.5, fn: () => startAttackSafe(p2, "jab") },
  { t: 2.0, fn: () => startAttackSafe(p1, "kick") },
  { t: 2.6, fn: () => startAttackSafe(p2, "kick") },
  { t: 3.1, fn: () => startAttackSafe(p1, "jab") },
  { t: 3.5, fn: () => startAttackSafe(p1, "kick") },
  { t: 4.2, fn: () => startAttackSafe(p2, "jab") },
  { t: 4.7, fn: () => startAttackSafe(p1, "kick") },
];
let demoStep = 0;
function startAttackSafe(f, kind) {
  // Demo calls the fighter directly so the script works even mid-walk.
  if (f.state === "ko" || f.state === "hit" || f.state === "attack") return;
  f.state = "attack";
  f.stateT = 0;
  f.attack = { kind, move: f.def.moves[kind], frame: 0 };
  f.attackHitDone = false;
}
function runDemo() {
  while (demoStep < demoScript.length && elapsed >= demoScript[demoStep].t) {
    demoScript[demoStep].fn();
    demoStep++;
  }
}

function resetRound() {
  for (const [f, s] of [[p1, p1Stats], [p2, p2Stats]]) {
    f.hp = f.maxHp;
    f.x = f === p1 ? 380 : 900;
    f.yOffset = 0;
    f.vy = 0;
    f.kbVx = 0;
    f.state = "idle";
    f.stateT = 0;
    f.attack = null;
    f.stunT = 0;
    f.meter = 0;
    f.facing = f === p1 ? 1 : -1;
    Object.assign(s, createCombatStats());
  }
  timeLeft = CONFIG.roundTime;
  koAt = -1;
  demoStep = 0;
}

function controlsFor(player) {
  let move = 0;
  if (input.held(player, "left")) move -= 1;
  if (input.held(player, "right")) move += 1;
  return {
    move,
    jumpPressed: input.pressed(player, "jump"),
    blockHeld: input.held(player, "block"),
    blockPressed: input.pressed(player, "block"),
    jabPressed: input.pressed(player, "jab"),
    kickPressed: input.pressed(player, "kick"),
    tauntPressed: input.pressed(player, "taunt"),
  };
}

function update(dt) {
  elapsed += dt;
  updateStage(stage, dt);

  if (state === "title") {
    if (input.enterPressed()) state = "fight";
    return;
  }

  // --- hitstop: freeze fighters + combat for N frames, render continues ---
  if (fx.hitstopFrames > 0) {
    fx.hitstopFrames -= 1;
    updateEffects(fx, dt);
    return;
  }

  // --- slow-mo scales the whole update ---
  const sdt = dt * fx.timeScale;

  if (demoMode) runDemo();

  const c1 = controlsFor("p1");
  const c2 = controlsFor("p2");
  updateFighter(p1, sdt, c1);
  updateFighter(p2, sdt, c2);

  // Face the opponent (unless KO'd).
  if (p1.state !== "ko") p1.facing = p2.x >= p1.x ? 1 : -1;
  if (p2.state !== "ko") p2.facing = p1.x >= p2.x ? 1 : -1;

  // Push fighters apart so they cannot overlap.
  const minGap = (p1.width + p2.width) / 2;
  const gap = p2.x - p1.x;
  if (Math.abs(gap) < minGap) {
    const push = (minGap - Math.abs(gap)) / 2;
    const dir = gap >= 0 ? 1 : -1;
    p1.x -= push * dir;
    p2.x += push * dir;
  }

  // Resolve hits both ways (a move connects once per swing).
  const r1 = resolveHit(p1, p2, fx, elapsed, p1Stats, p2Stats, stage);
  const r2 = resolveHit(p2, p1, fx, elapsed, p2Stats, p1Stats, stage);
  if ((r1 && r1.kind === "ko") || (r2 && r2.kind === "ko")) koAt = elapsed;

  // Combo counters decay when the chain goes quiet for >1.2 s.
  if (elapsed - p1Stats.lastHitT > CONFIG.comboResetSeconds) p1Stats.hits = 0;
  if (elapsed - p2Stats.lastHitT > CONFIG.comboResetSeconds) p2Stats.hits = 0;

  // Landing dust when a jump ends.
  if (p1.grounded && p1._wasAirborne) fx.spawnDust(p1.x, CONFIG.floorY, 4);
  if (p2.grounded && p2._wasAirborne) fx.spawnDust(p2.x, CONFIG.floorY, 4);
  p1._wasAirborne = !p1.grounded;
  p2._wasAirborne = !p2.grounded;

  updateEffects(fx, sdt);
  updateDamageNumbers(sdt);

  // Rematch after a KO (rounds flow proper lands in session 4).
  if (koAt >= 0 && elapsed - koAt > 2.5 && input.enterPressed()) resetRound();

  timeLeft = Math.max(0, timeLeft - sdt);
  hud.timeLeft = timeLeft;
  hud.p1Combo = p1Stats.hits;
  hud.p2Combo = p2Stats.hits;
  hud.p1Meter = p1.meter;
  hud.p2Meter = p2.meter;
  // Chip ghost drains slowly toward the real hp.
  hud.p1Chip += (p1.hp / p1.maxHp - hud.p1Chip) * Math.min(1, dt * 2);
  hud.p2Chip += (p2.hp / p2.maxHp - hud.p2Chip) * Math.min(1, dt * 2);
}

function render() {
  const shake = shakeOffset(fx);
  ctx.save();
  ctx.translate(shake.x, shake.y);
  drawStage(ctx, elapsed, stage);
  drawAfterimages(ctx, fx, drawFighterGhost);
  drawFighter(ctx, p1, elapsed);
  drawFighter(ctx, p2, elapsed);
  drawStageLight(ctx, stage);
  drawEffects(ctx, fx);
  drawDamageNumbers(ctx);
  drawHUD(ctx, p1, p2, hud);
  ctx.restore();

  if (koAt >= 0 && elapsed - koAt > 2.5) {
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 28px sans-serif";
    ctx.fillText("PRESS ENTER — REMATCH", CONFIG.width / 2, 480);
  }

  if (state === "title") {
    ctx.fillStyle = "rgba(5,5,12,0.66)";
    ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffd23f";
    ctx.font = "bold 96px sans-serif";
    ctx.shadowColor = "#ff2e63";
    ctx.shadowBlur = 30;
    ctx.fillText("ALLEY KINGS", CONFIG.width / 2, 280);
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 30px sans-serif";
    ctx.fillText("TWO-PLAYER FIGHTING GAME", CONFIG.width / 2, 340);
    ctx.font = "24px sans-serif";
    ctx.fillStyle = "#c8c8d8";
    ctx.fillText("P1: A/D move · W jump · F jab · G kick · H super · T taunt", CONFIG.width / 2, 430);
    ctx.fillText("P2: ←/→ move · ↑ jump · K jab · L kick · ; super · P taunt", CONFIG.width / 2, 466);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 32px sans-serif";
    ctx.fillText("PRESS ENTER TO FIGHT", CONFIG.width / 2, 540);
  }
}

function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  render();
  input.endFrame();
  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
