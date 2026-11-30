// ALLEY KINGS — game loop (session 2: arena + visual fighter + HUD).
// States: "title" (press Enter) -> "fight" (two fighters walk/jump).
// Combat, rounds, supers and effects land in later sessions.

import { CONFIG } from "./config.js";
import { input } from "./input.js";
import { createStageState, updateStage, drawStage, drawStageLight } from "./stage.js";
import { drawFighter, drawHUD } from "./render.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

function makeFighter(name, color, skin, x, facing) {
  return {
    name,
    color,
    skin,
    x,
    yOffset: 0, // 0 = on the floor; negative while airborne
    vy: 0,
    width: CONFIG.fighterWidth,
    height: CONFIG.fighterHeight,
    facing, // 1 = faces right, -1 = faces left
    hp: CONFIG.maxHp,
    maxHp: CONFIG.maxHp,
    grounded: true,
    moving: false,
    walkPhase: 0,
  };
}

const p1 = makeFighter("RUST", "#c33d21", "#e8b98a", 380, 1);
const p2 = makeFighter("VOLT", "#1899c2", "#d9a06b", 900, -1);

const stage = createStageState();

// HUD state: chip ghost drains slowly toward real hp; meter/combo are
// wired to real combat in sessions 3-4 (0 until then).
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
if (new URLSearchParams(location.search).get("fight")) state = "fight";
let timeLeft = CONFIG.roundTime;
let elapsed = 0;
let last = performance.now();

function updateFighter(f, player, dt) {
  const speed = CONFIG.walkSpeed;
  let move = 0;
  if (input.held(player, "left")) move -= 1;
  if (input.held(player, "right")) move += 1;
  f.x += move * speed * dt;
  f.moving = move !== 0;
  if (f.moving) f.walkPhase += dt * 11;

  if (input.pressed(player, "jump") && f.grounded) {
    f.vy = -CONFIG.jumpVelocity;
    f.grounded = false;
  }

  if (!f.grounded) {
    f.vy += CONFIG.gravity * dt;
    f.yOffset += f.vy * dt;
    if (f.yOffset >= 0) {
      f.yOffset = 0;
      f.vy = 0;
      f.grounded = true;
    }
  }

  // Keep fighters inside the arena and apart.
  const half = f.width / 2;
  f.x = Math.max(half + 20, Math.min(CONFIG.width - half - 20, f.x));

  // Face the opponent.
  f.facing = f === p1 ? (p2.x >= f.x ? 1 : -1) : (p1.x >= f.x ? 1 : -1);
}

function update(dt) {
  elapsed += dt;
  updateStage(stage, dt);

  if (state === "title") {
    if (input.enterPressed()) state = "fight";
    return;
  }

  updateFighter(p1, "p1", dt);
  updateFighter(p2, "p2", dt);

  // Push fighters apart so they cannot overlap.
  const minGap = (p1.width + p2.width) / 2;
  const gap = p2.x - p1.x;
  if (Math.abs(gap) < minGap) {
    const push = (minGap - Math.abs(gap)) / 2;
    const dir = gap >= 0 ? 1 : -1;
    p1.x -= push * dir;
    p2.x += push * dir;
  }

  timeLeft = Math.max(0, timeLeft - dt);
  hud.timeLeft = timeLeft;
  // Chip ghost drains slowly toward the real hp (no damage yet in session 2).
  hud.p1Chip += (p1.hp / p1.maxHp - hud.p1Chip) * Math.min(1, dt * 2);
  hud.p2Chip += (p2.hp / p2.maxHp - hud.p2Chip) * Math.min(1, dt * 2);
}

function render() {
  drawStage(ctx, elapsed, stage);
  drawFighter(ctx, p1, elapsed);
  drawFighter(ctx, p2, elapsed);
  drawStageLight(ctx, stage);
  drawHUD(ctx, p1, p2, hud);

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
