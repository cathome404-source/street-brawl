// ALLEY KINGS — canvas drawing primitives: background, fighters, HUD.

import { CONFIG } from "./config.js";

// Night sky gradient + moon + layered building silhouettes with lit windows.
export function drawBackground(ctx) {
  const { width, height, floorY } = CONFIG;

  // Sky
  const sky = ctx.createLinearGradient(0, 0, 0, floorY);
  sky.addColorStop(0, "#070714");
  sky.addColorStop(0.55, "#141a33");
  sky.addColorStop(1, "#2c2140");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, floorY);

  // Moon
  ctx.fillStyle = "#f5eeda";
  ctx.beginPath();
  ctx.arc(1080, 110, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#d9d2b8";
  ctx.beginPath();
  ctx.arc(1065, 100, 9, 0, Math.PI * 2);
  ctx.arc(1095, 122, 7, 0, Math.PI * 2);
  ctx.fill();

  // Stars
  ctx.fillStyle = "#ffffff";
  for (let i = 0; i < 60; i++) {
    const x = (i * 211) % width;
    const y = (i * 97) % 220;
    ctx.globalAlpha = 0.25 + ((i * 37) % 50) / 100;
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.globalAlpha = 1;

  // Building layers: far (dark) then near (darker, taller), lit windows.
  drawBuildingLayer(ctx, 0.45, "#1a1f38", 90, 260, 7);
  drawBuildingLayer(ctx, 0.7, "#10142a", 130, 380, 11);

  // Street
  const street = ctx.createLinearGradient(0, floorY, 0, height);
  street.addColorStop(0, "#26232e");
  street.addColorStop(1, "#0d0c12");
  ctx.fillStyle = street;
  ctx.fillRect(0, floorY, width, height - floorY);

  // Wet-street neon reflections (soft vertical streaks under the skyline).
  ctx.globalAlpha = 0.12;
  ctx.fillStyle = "#ff4d6d";
  ctx.fillRect(180, floorY, 90, 70);
  ctx.fillStyle = "#38e1ff";
  ctx.fillRect(760, floorY, 110, 70);
  ctx.fillStyle = "#ffd23f";
  ctx.fillRect(1080, floorY, 80, 60);
  ctx.globalAlpha = 1;

  // Road centre line
  ctx.strokeStyle = "#c9a227";
  ctx.lineWidth = 4;
  ctx.setLineDash([40, 36]);
  ctx.beginPath();
  ctx.moveTo(0, floorY + 52);
  ctx.lineTo(width, floorY + 52);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawBuildingLayer(ctx, seed, color, minH, maxH, count) {
  const { width, floorY } = CONFIG;
  const slot = width / count;
  ctx.fillStyle = color;
  for (let i = 0; i < count; i++) {
    const h = minH + (((i + 1) * 137 * seed) % (maxH - minH));
    const x = i * slot + 4;
    const w = slot - 8;
    ctx.fillRect(x, floorY - h, w, h);
    // Lit windows
    for (let wy = floorY - h + 14; wy < floorY - 18; wy += 26) {
      for (let wx = x + 10; wx < x + w - 12; wx += 24) {
        if (((wx * 13 + wy * 7 + i * 31) % 10) < 3) {
          ctx.fillStyle = "#ffd76a";
          ctx.globalAlpha = 0.85;
          ctx.fillRect(wx, wy, 12, 16);
          ctx.globalAlpha = 1;
          ctx.fillStyle = color;
        }
      }
    }
    // Rooftop antenna on some buildings
    if (i % 3 === 0) {
      ctx.fillRect(x + w / 2 - 2, floorY - h - 26, 4, 26);
      ctx.fillStyle = "#ff4d4d";
      ctx.beginPath();
      ctx.arc(x + w / 2, floorY - h - 30, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = color;
    }
  }
}

// A simple fighter: coloured box body, head, eyes, name label.
export function drawFighter(ctx, fighter) {
  const { floorY } = CONFIG;
  const x = fighter.x - fighter.width / 2;
  const y = floorY - fighter.height + fighter.yOffset;

  // Shadow
  ctx.fillStyle = "rgba(0,0,0,0.45)";
  ctx.beginPath();
  ctx.ellipse(fighter.x, floorY + 6, fighter.width * 0.55, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Body
  ctx.fillStyle = fighter.color;
  ctx.fillRect(x, y + 46, fighter.width, fighter.height - 46);
  // Belt
  ctx.fillStyle = "#111111";
  ctx.fillRect(x, y + 130, fighter.width, 12);
  // Head
  ctx.fillStyle = fighter.skin;
  ctx.fillRect(x + 18, y, fighter.width - 36, 46);
  // Eyes (facing the opponent)
  ctx.fillStyle = "#ffffff";
  const eyeX = fighter.facing === 1 ? x + fighter.width - 34 : x + 22;
  ctx.fillRect(eyeX, y + 16, 10, 8);
  ctx.fillRect(eyeX + 14, y + 16, 10, 8);
  ctx.fillStyle = "#111111";
  ctx.fillRect(eyeX + 3, y + 18, 4, 4);
  ctx.fillRect(eyeX + 17, y + 18, 4, 4);

  // Name label
  ctx.font = "bold 20px sans-serif";
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffffff";
  ctx.fillText(fighter.name, fighter.x, y - 12);
}

// Simple health bars, timer placeholder, and footer controls hint.
export function drawHUD(ctx, p1, p2, timeLeft) {
  const { width } = CONFIG;

  drawHealthBar(ctx, 40, 28, 480, 26, p1.hp / p1.maxHp, "#ff3b30", false);
  drawHealthBar(ctx, width - 520, 28, 480, 26, p2.hp / p2.maxHp, "#ff3b30", true);

  ctx.font = "bold 28px sans-serif";
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffffff";
  ctx.fillText(p1.name, 40, 84);
  ctx.textAlign = "right";
  ctx.fillText(p2.name, width - 40, 84);

  // Timer
  ctx.textAlign = "center";
  ctx.font = "bold 44px sans-serif";
  ctx.fillStyle = "#ffd23f";
  ctx.fillText(String(Math.ceil(timeLeft)), width / 2, 66);
}

function drawHealthBar(ctx, x, y, w, h, frac, color, flip) {
  ctx.fillStyle = "#1c1c22";
  ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
  ctx.fillStyle = "#3a0d0d";
  ctx.fillRect(x, y, w, h);
  const fillW = Math.max(0, w * frac);
  ctx.fillStyle = color;
  if (flip) {
    ctx.fillRect(x + w - fillW, y, fillW, h);
  } else {
    ctx.fillRect(x, y, fillW, h);
  }
}
