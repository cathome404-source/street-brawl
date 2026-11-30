// ALLEY KINGS — minimal game loop (scaffold).
// States: "title" (press Enter) -> "fight" (two fighters walk/jump).
// Combat, rounds, supers and effects land in later sessions.

import { CONFIG } from "./config.js";
import { input } from "./input.js";
import { drawBackground, drawFighter, drawHUD } from "./render.js";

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
  };
}

const p1 = makeFighter("RUST", "#c33d21", "#e8b98a", 380, 1);
const p2 = makeFighter("VOLT", "#1899c2", "#d9a06b", 900, -1);

let state = "title";
let timeLeft = CONFIG.roundTime;
let last = performance.now();

function updateFighter(f, player, dt) {
  const speed = CONFIG.walkSpeed;
  let move = 0;
  if (input.held(player, "left")) move -= 1;
  if (input.held(player, "right")) move += 1;
  f.x += move * speed * dt;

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
}

function render() {
  drawBackground(ctx);
  drawFighter(ctx, p1);
  drawFighter(ctx, p2);
  drawHUD(ctx, p1, p2, timeLeft);

  if (state === "title") {
    ctx.fillStyle = "rgba(5,5,12,0.72)";
    ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffd23f";
    ctx.font = "bold 96px sans-serif";
    ctx.fillText("ALLEY KINGS", CONFIG.width / 2, 280);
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
