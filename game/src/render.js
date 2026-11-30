// ALLEY KINGS — canvas drawing: fierce fighters + rich HUD.
// Stage (city arena) lives in stage.js; this file draws the combatants,
// their bust portraits, health bars, super meters, timer, round pips,
// combo counters and the footer. All art is procedural canvas shapes.

import { CONFIG } from "./config.js";
import { attackPhase } from "./fighter.js";
import { drawSuperAura } from "./effects.js";

// ---- fighter palettes ------------------------------------------------------
// main = outfit/primary, dark = shading, light = highlight, accent = glow,
// skin = skin tone, pants = leg wear.
const PALETTES = {
  RUST: {
    main: "#d63c1e", dark: "#7e1f0d", light: "#ff7a3c", accent: "#ffd23f",
    skin: "#e8b98a", pants: "#23232e", glow: "#ff5a2e",
  },
  VOLT: {
    main: "#0ea5c9", dark: "#075a75", light: "#5ee6ff", accent: "#ffe14d",
    skin: "#d9a06b", pants: "#14202e", glow: "#38e1ff",
  },
  MIRA: {
    main: "#7a3fd1", dark: "#3d1a75", light: "#b07fff", accent: "#7dff5e",
    skin: "#c98d5f", pants: "#1c1426", glow: "#b07fff",
  },
  BRUNO: {
    main: "#8a8f98", dark: "#43484f", light: "#c9ced6", accent: "#ffd23f",
    skin: "#b98a5e", pants: "#2e2a1e", glow: "#ffd23f",
  },
};

function palette(fighter) {
  return PALETTES[fighter.name] || PALETTES.RUST;
}

// ---- fighter ---------------------------------------------------------------
// Big, muscular, drawn from shapes. Local space: origin at the feet centre,
// +x faces the opponent (ctx is pre-flipped for facing -1).
// t = seconds (breathing / idle sway), walkPhase advances while walking.

export function drawFighter(ctx, fighter, t) {
  const { floorY } = CONFIG;
  const pal = palette(fighter);
  const H = fighter.height; // ~240 = 1/3 of the 720 screen
  const W = fighter.width; // ~110
  const feetY = floorY + fighter.yOffset;
  const breathe = Math.sin(t * 2.2) * 2;
  const moving = fighter.moving;
  const walk = fighter.walkPhase || 0;
  const legSwing = moving ? Math.sin(walk) * 16 : 0;
  const armSwing = moving ? Math.sin(walk) * 9 : 0;
  const airborne = !fighter.grounded;

  // --- pose state (session 3) ---
  const st = fighter.state || "idle";
  const phase = attackPhase(fighter);
  const isJab = st === "attack" && fighter.attack && fighter.attack.kind === "jab";
  const isKick = st === "attack" && fighter.attack && fighter.attack.kind === "kick";
  const isSuper = st === "super"; // cinematic super pose: full extension + glow
  // Limb extension 0..1: ramps up through startup, full during active frames.
  const ext = st === "attack"
    ? phase === "active" ? 1 : phase === "startup" ? 0.45 : 0.35
    : isSuper ? 1 : 0;

  // Ground shadow (shrinks while jumping; stretches when lying KO'd)
  const shadowScale = fighter.grounded ? 1 : 0.6;
  ctx.fillStyle = "rgba(0,0,0,0.5)";
  ctx.beginPath();
  if (st === "ko") ctx.ellipse(fighter.x - fighter.facing * 60, floorY + 8, W * 0.9, 10, 0, 0, Math.PI * 2);
  else ctx.ellipse(fighter.x, floorY + 8, W * 0.55 * shadowScale, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  // Super aura (placeholder glow while the meter is full).
  drawSuperAura(ctx, fighter);

  ctx.save();
  ctx.translate(fighter.x, feetY);
  ctx.scale(fighter.facing, 1);
  // Aggressive forward lean; hit knocks the body backward, KO lies flat.
  const lean = st === "ko" ? -1.45 : st === "hit" ? -0.20 : st === "taunt" ? -0.10 : moving ? 0.10 : 0.06;
  ctx.rotate(lean);

  const hipY = -H * 0.50;
  const shoulderY = -H * 0.82;
  const headY = -H * 0.94;

  // -- legs (pants, thick thighs) --
  ctx.fillStyle = pal.pants;
  if (airborne) {
    // Tucked jump legs
    ctx.beginPath();
    ctx.ellipse(-14, hipY + 34, 15, 30, 0.5, 0, Math.PI * 2);
    ctx.ellipse(16, hipY + 26, 15, 28, -0.6, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (isKick) {
    // Back leg planted, front leg extended straight forward
    ctx.beginPath();
    ctx.ellipse(-18, hipY + 42, 16, 46, -0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(28 + ext * 46, hipY + 18 + ext * 6, 46, 14, 0.08, 0, Math.PI * 2);
    ctx.fill();
    // Extended boot
    ctx.fillStyle = "#17171c";
    ctx.fillRect(52 + ext * 46, hipY + 6 + ext * 6, 30, 14);
    ctx.fillStyle = pal.pants;
    ctx.fillRect(-36, -16, 30, 14);
  } else {
    // Back leg
    ctx.beginPath();
    ctx.ellipse(-16 - legSwing * 0.4, hipY + 42, 16, 46, -0.08, 0, Math.PI * 2);
    ctx.fill();
    // Front leg
    ctx.beginPath();
    ctx.ellipse(18 + legSwing * 0.4, hipY + 42, 16, 46, 0.08, 0, Math.PI * 2);
    ctx.fill();
    // Boots
    ctx.fillStyle = "#17171c";
    ctx.fillRect(-34 - legSwing * 0.5, -16, 30, 14);
    ctx.fillRect(6 + legSwing * 0.5, -16, 30, 14);
  }

  // -- back arm (darker, behind torso) --
  if (st === "block") {
    // Crossed guard: both forearms form an X in front of the chest
    ctx.fillStyle = pal.dark;
    ctx.beginPath();
    ctx.ellipse(-W * 0.30, shoulderY + 30, 12, 34, 0.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pal.skin;
    ctx.beginPath();
    ctx.arc(-W * 0.30 + 12, shoulderY + 6, 11, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = pal.dark;
    ctx.beginPath();
    ctx.ellipse(-W * 0.42, shoulderY + 34, 13, 34, 0.5 + armSwing * 0.01, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pal.skin;
    ctx.beginPath();
    ctx.arc(-W * 0.42 - 8, shoulderY + 58, 11, 0, Math.PI * 2);
    ctx.fill();
  }

  // -- torso: broad chest, muscle shading --
  const chest = ctx.createLinearGradient(0, shoulderY, 0, hipY);
  chest.addColorStop(0, pal.light);
  chest.addColorStop(0.45, pal.main);
  chest.addColorStop(1, pal.dark);
  ctx.fillStyle = chest;
  ctx.beginPath();
  ctx.moveTo(-W * 0.52, shoulderY + 6);
  ctx.lineTo(W * 0.46, shoulderY + 2);
  ctx.lineTo(W * 0.40, hipY + 6);
  ctx.lineTo(-W * 0.44, hipY + 6);
  ctx.closePath();
  ctx.fill();
  // Pec lines
  ctx.strokeStyle = "rgba(0,0,0,0.35)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-W * 0.30, shoulderY + 34 + breathe * 0.4);
  ctx.quadraticCurveTo(0, shoulderY + 44 + breathe * 0.4, W * 0.28, shoulderY + 32 + breathe * 0.4);
  ctx.stroke();
  // Belt
  ctx.fillStyle = "#111116";
  ctx.fillRect(-W * 0.46, hipY - 2, W * 0.88, 12);
  ctx.fillStyle = pal.accent;
  ctx.fillRect(-8, hipY, 16, 8);

  // -- shoulders: wide deltoids --
  ctx.fillStyle = pal.main;
  ctx.beginPath();
  ctx.arc(-W * 0.44, shoulderY + 8, 20, 0, Math.PI * 2);
  ctx.arc(W * 0.44, shoulderY + 8, 21, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = pal.light;
  ctx.beginPath();
  ctx.arc(W * 0.44, shoulderY + 2, 12, 0, Math.PI * 2);
  ctx.fill();

  // -- front arm: guard fist, extended jab, crossed block, raised taunt,
  // or the super's full-extension strike --
  const guardY = airborne ? shoulderY - 6 : shoulderY + 18 + armSwing * 0.5;
  if (isJab || isSuper) {
    // Straight punch: arm stretched forward, fist at full extension
    const reach = 34 + ext * 62;
    ctx.fillStyle = pal.skin;
    ctx.beginPath();
    ctx.ellipse(W * 0.40 + reach * 0.45, shoulderY + 26, 40, 12, -0.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(W * 0.40 + reach, shoulderY + 24, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pal.accent;
    ctx.beginPath();
    ctx.arc(W * 0.40 + reach, shoulderY + 24, 14, -0.6, 0.9);
    ctx.lineWidth = 4;
    ctx.strokeStyle = pal.accent;
    ctx.stroke();
    // Super strike crackles with the fighter's glow colour
    if (isSuper) {
      ctx.save();
      ctx.strokeStyle = pal.glow;
      ctx.shadowColor = pal.glow;
      ctx.shadowBlur = 18;
      ctx.lineWidth = 3;
      for (let i = 0; i < 3; i++) {
        const jx = W * 0.40 + reach + 6 + i * 8;
        ctx.beginPath();
        ctx.moveTo(jx, shoulderY + 12 + i * 8);
        ctx.lineTo(jx + 14, shoulderY + 18 + i * 8);
        ctx.stroke();
      }
      ctx.restore();
    }
  } else if (st === "block") {
    // Crossed forearms in front of the chest (the X of the guard)
    ctx.fillStyle = pal.skin;
    ctx.beginPath();
    ctx.ellipse(W * 0.34, shoulderY + 30, 12, 34, -0.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(W * 0.34 - 12, shoulderY + 6, 11, 0, Math.PI * 2);
    ctx.fill();
  } else if (st === "taunt") {
    // Both arms raised, palms up — "come on!"
    ctx.fillStyle = pal.skin;
    ctx.beginPath();
    ctx.ellipse(W * 0.46, shoulderY - 6, 12, 30, -1.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(W * 0.52, shoulderY - 30, 11, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = pal.skin;
    ctx.beginPath();
    ctx.ellipse(W * 0.40, shoulderY + 34, 13, 32, -0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(W * 0.52, guardY, 13, 0, Math.PI * 2);
    ctx.fill();
    // Knuckle wrap
    ctx.fillStyle = pal.accent;
    ctx.beginPath();
    ctx.arc(W * 0.52, guardY, 13, -0.6, 0.9);
    ctx.lineWidth = 4;
    ctx.strokeStyle = pal.accent;
    ctx.stroke();
  }

  // -- head: jaw, headband, glowing eyes, angry brow --
  const hy = headY + breathe * 0.5;
  ctx.fillStyle = pal.skin;
  ctx.beginPath();
  ctx.moveTo(-20, hy - 6);
  ctx.lineTo(20, hy - 6);
  ctx.lineTo(18, hy + 22);
  ctx.quadraticCurveTo(10, hy + 32, 0, hy + 32);
  ctx.quadraticCurveTo(-10, hy + 32, -18, hy + 22);
  ctx.closePath();
  ctx.fill();
  // Headband (tails flutter)
  ctx.fillStyle = pal.main;
  ctx.fillRect(-21, hy - 8, 42, 9);
  ctx.beginPath();
  ctx.moveTo(-20, hy - 4);
  ctx.lineTo(-38 - Math.sin(t * 5) * 3, hy + 2);
  ctx.lineTo(-20, hy + 2);
  ctx.closePath();
  ctx.fill();
  // Glowing eyes
  ctx.fillStyle = pal.glow;
  ctx.shadowColor = pal.glow;
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.moveTo(2, hy + 8);
  ctx.lineTo(18, hy + 6);
  ctx.lineTo(16, hy + 12);
  ctx.lineTo(4, hy + 13);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  // Angry brow
  ctx.strokeStyle = "#1a0f08";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(1, hy + 4);
  ctx.lineTo(19, hy + 2);
  ctx.stroke();
  // Grimace
  ctx.strokeStyle = "rgba(0,0,0,0.55)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(4, hy + 24);
  ctx.lineTo(16, hy + 24);
  ctx.stroke();

  ctx.restore();

  // White hit flash: translucent silhouette over the body while hitFlashT runs
  if (fighter.hitFlashT > 0) {
    const a = Math.min(0.42, (fighter.hitFlashT / 0.22) * 0.42);
    ctx.fillStyle = `rgba(255,255,255,${a})`;
    ctx.beginPath();
    ctx.ellipse(fighter.x, feetY - H * 0.5, W * 0.48, H * 0.46, fighter.facing * (st === "hit" ? -0.2 : 0), 0, Math.PI * 2);
    ctx.fill();
  }

  // Guard flash: bright cyan arc in front of a blocking fighter
  if (fighter.blockFlashT > 0) {
    const a = Math.min(0.85, (fighter.blockFlashT / 0.25) * 0.85);
    const gx = fighter.x + fighter.facing * (W * 0.55);
    const gy = feetY - H * 0.62;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.strokeStyle = "#7df3ff";
    ctx.lineWidth = 5;
    ctx.shadowColor = "#38e1ff";
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.arc(gx, gy, 44, -Math.PI * 0.62, Math.PI * 0.62);
    ctx.stroke();
    ctx.restore();
  }

  // Name label above the fighter — hidden mid-super (the super callout
  // already fills that space; the label would collide with its sub-line).
  if (fighter.state !== "super") {
    ctx.font = "bold 19px sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffffff";
    ctx.shadowColor = "rgba(0,0,0,0.8)";
    ctx.shadowBlur = 4;
    ctx.fillText(fighter.name, fighter.x, feetY - H - 14);
    ctx.shadowBlur = 0;
  }
}

// Faded ghost silhouette for afterimages (effects.js draws these behind the
// fighters). `g` = { x, yOffset, facing, name, life }.
export function drawFighterGhost(ctx, g) {
  const pal = PALETTES[g.name] || PALETTES.RUST;
  const feetY = CONFIG.floorY + g.yOffset;
  const H = 240;
  const W = 110;
  ctx.fillStyle = pal.main;
  ctx.beginPath();
  ctx.ellipse(g.x, feetY - H * 0.5, W * 0.5, H * 0.48, 0.08 * g.facing, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(g.x + g.facing * 6, feetY - H * 0.92, 20, 0, Math.PI * 2);
  ctx.fill();
}

// Small bust portrait for the HUD (same palette, head + shoulders).
export function drawFighterBust(ctx, fighter, x, y, size) {
  const pal = palette(fighter);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, size, size);
  ctx.clip();
  const bg = ctx.createLinearGradient(0, y, 0, y + size);
  bg.addColorStop(0, pal.dark);
  bg.addColorStop(1, "#0c0c14");
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, size, size);
  const cx = x + size / 2;
  const cy = y + size * 0.58;
  // Shoulders
  ctx.fillStyle = pal.main;
  ctx.beginPath();
  ctx.ellipse(cx, cy + size * 0.34, size * 0.48, size * 0.26, 0, Math.PI, 0);
  ctx.fill();
  // Head
  ctx.fillStyle = pal.skin;
  ctx.beginPath();
  ctx.arc(cx, cy - size * 0.08, size * 0.26, 0, Math.PI * 2);
  ctx.fill();
  // Headband
  ctx.fillStyle = pal.main;
  ctx.fillRect(cx - size * 0.26, cy - size * 0.24, size * 0.52, size * 0.07);
  // Glowing eyes
  ctx.fillStyle = pal.glow;
  ctx.shadowColor = pal.glow;
  ctx.shadowBlur = 6;
  ctx.fillRect(cx - size * 0.14, cy - size * 0.10, size * 0.09, size * 0.045);
  ctx.fillRect(cx + size * 0.05, cy - size * 0.10, size * 0.09, size * 0.045);
  ctx.shadowBlur = 0;
  ctx.restore();
  // Frame
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, size - 2, size - 2);
}

// ---- HUD -------------------------------------------------------------------

// Layered health bar: dark shell, red damage base, yellow main fill, and a
// pink "chip ghost" that drains slowly after damage (passed in as chipFrac).
export function drawHealthBar(ctx, x, y, w, h, frac, chipFrac, flip) {
  ctx.fillStyle = "#101016";
  ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
  ctx.fillStyle = "#4a0d0d";
  ctx.fillRect(x, y, w, h);
  // Chip ghost (recent damage, drains slowly)
  const chipW = Math.max(0, w * chipFrac);
  ctx.fillStyle = "#ff9db1";
  if (flip) ctx.fillRect(x + w - chipW, y, chipW, h);
  else ctx.fillRect(x, y, chipW, h);
  // Main fill: yellow -> red gradient, drains from the outer edge
  const fillW = Math.max(0, w * frac);
  const g = ctx.createLinearGradient(x, y, x + w, y);
  g.addColorStop(0, "#ffe14d");
  g.addColorStop(0.7, "#ffb02e");
  g.addColorStop(1, "#ff3b30");
  ctx.fillStyle = g;
  if (flip) ctx.fillRect(x + w - fillW, y, fillW, h);
  else ctx.fillRect(x, y, fillW, h);
  // Gloss line
  ctx.fillStyle = "rgba(255,255,255,0.25)";
  ctx.fillRect(x, y, w, 3);
  ctx.strokeStyle = "#000000";
  ctx.lineWidth = 2;
  ctx.strokeRect(x - 3, y - 3, w + 6, h + 6);
}

// Super meter under the health bar: 5 segments + SUPER label BESIDE the
// segments (never above them, so it cannot collide with the health bar).
// Glows when full.
export function drawSuperMeter(ctx, x, y, w, frac, flip, labelSide) {
  const h = 12;
  const segs = 5;
  const gap = 3;
  const labelW = 56;
  const segX = labelSide === "left" ? x + labelW : x;
  const segWTotal = w - labelW;
  const segW = (segWTotal - gap * (segs - 1)) / segs;
  // Label, vertically centred with the segments
  ctx.font = "bold 13px sans-serif";
  ctx.textBaseline = "middle";
  ctx.textAlign = labelSide === "left" ? "left" : "right";
  ctx.fillStyle = frac >= 1 ? "#ffe14d" : "#9fb2c8";
  const labelX = labelSide === "left" ? x : x + w;
  ctx.fillText(frac >= 1 ? "SUPER!" : "SUPER", labelX, y + h / 2 + 1);
  ctx.textBaseline = "alphabetic";
  for (let i = 0; i < segs; i++) {
    const sx = flip ? segX + segWTotal - (i + 1) * segW - i * gap : segX + i * (segW + gap);
    const filled = frac * segs - i;
    ctx.fillStyle = "#101016";
    ctx.fillRect(sx - 1, y - 1, segW + 2, h + 2);
    if (filled > 0) {
      const g = ctx.createLinearGradient(sx, y, sx + segW, y);
      g.addColorStop(0, "#38e1ff");
      g.addColorStop(1, "#7a5cff");
      ctx.fillStyle = g;
      ctx.globalAlpha = filled >= 1 ? 1 : 0.45;
      ctx.fillRect(sx, y, segW * Math.min(1, filled), h);
      ctx.globalAlpha = 1;
    }
  }
  if (frac >= 1) {
    // Blinking gold frame while SUPER READY — visible even in a still shot.
    const blink = 0.55 + 0.45 * Math.sin((typeof performance !== "undefined" ? performance.now() : 0) / 160);
    ctx.strokeStyle = `rgba(255,225,77,${blink})`;
    ctx.lineWidth = 2;
    ctx.strokeRect(segX - 2, y - 2, segWTotal + 4, h + 4);
  }
}

// Big centre timer in a dark plate.
export function drawTimer(ctx, timeLeft) {
  const { width } = CONFIG;
  const cx = width / 2;
  ctx.fillStyle = "rgba(8,8,16,0.85)";
  ctx.beginPath();
  ctx.roundRect(cx - 52, 12, 104, 62, 8);
  ctx.fill();
  ctx.strokeStyle = "#ffd23f";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.fillStyle = timeLeft <= 10 ? "#ff3b30" : "#ffd23f";
  ctx.font = "bold 46px sans-serif";
  ctx.fillText(String(Math.max(0, Math.ceil(timeLeft))), cx, 60);
}

// Round pips under the timer: filled = rounds won.
export function drawRoundPips(ctx, p1Rounds, p2Rounds, round) {
  const { width } = CONFIG;
  const cx = width / 2;
  const y = 88;
  ctx.font = "bold 13px sans-serif";
  ctx.textAlign = "center";
  ctx.fillStyle = "#c8c8d8";
  ctx.fillText(`ROUND ${round}`, cx, y + 4);
  for (let i = 0; i < 2; i++) {
    // P1 pips (left of centre)
    ctx.fillStyle = i < p1Rounds ? "#ff5a2e" : "#3a3a48";
    ctx.beginPath();
    ctx.arc(cx - 26 - i * 20, y + 18, 7, 0, Math.PI * 2);
    ctx.fill();
    // P2 pips (right of centre)
    ctx.fillStyle = i < p2Rounds ? "#38e1ff" : "#3a3a48";
    ctx.beginPath();
    ctx.arc(cx + 26 + i * 20, y + 18, 7, 0, Math.PI * 2);
    ctx.fill();
  }
}

// Big combo counter on the side of the screen ("HITS x5").
export function drawComboCounter(ctx, side, hits) {
  if (hits < 2) return;
  const { width } = CONFIG;
  const x = side === "left" ? 26 : width - 26;
  const align = side === "left" ? "left" : "right";
  const y = 300;
  ctx.save();
  ctx.textAlign = align;
  ctx.fillStyle = "rgba(8,8,16,0.7)";
  const w = 190;
  const bx = side === "left" ? x - 8 : x - w + 8;
  ctx.beginPath();
  ctx.roundRect(bx, y - 52, w, 92, 8);
  ctx.fill();
  ctx.fillStyle = "#ffd23f";
  ctx.font = "bold 44px sans-serif";
  ctx.shadowColor = "#ff5a2e";
  ctx.shadowBlur = 12;
  ctx.fillText(`${hits} HITS`, x, y);
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 20px sans-serif";
  ctx.fillText("COMBO", x, y + 28);
  ctx.restore();
}

// Big centre round banner ("ROUND 2", "FIGHT!", "K.O.!", "TIME UP",
// "DOUBLE K.O."): colour sweep + scale-in, drawn over the fighters.
// `rounds.banner` is owned by rounds.js; this only draws it.
export function drawRoundBanner(ctx, rounds) {
  const b = rounds.banner;
  if (!b) return;
  const p = 1 - b.life / b.maxLife; // 0 -> 1
  const scaleIn = p < 0.15 ? 0.6 + (p / 0.15) * 0.4 : 1;
  const alpha = b.life < 0.3 ? b.life / 0.3 : 1;
  const { width } = CONFIG;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(width / 2, 290); // above the fighters' heads; the sub sits
  // INSIDE the sweep, so it never collides with damage numbers below it.
  ctx.scale(scaleIn, scaleIn);
  // Colour sweep bar behind the text (SF6-style, wider than the text)
  const sweepW = Math.min(1000, 160 + b.text.length * 78) * Math.min(1, p * 3 + 0.25);
  const g = ctx.createLinearGradient(-sweepW / 2, 0, sweepW / 2, 0);
  g.addColorStop(0, b.color + "00");
  g.addColorStop(0.5, b.color);
  g.addColorStop(1, b.color + "00");
  ctx.fillStyle = g;
  ctx.fillRect(-sweepW / 2, -62, sweepW, 132);
  // Main text
  ctx.textAlign = "center";
  ctx.font = "bold 104px sans-serif";
  ctx.shadowColor = "#000000";
  ctx.shadowBlur = 16;
  ctx.fillStyle = "#ffffff";
  ctx.fillText(b.text, 0, 36);
  ctx.shadowBlur = 0;
  // Sub-line (round winner / draw note), inside the sweep under the text
  if (b.sub) {
    ctx.font = "bold 26px sans-serif";
    ctx.fillStyle = "#ffe14d";
    ctx.fillText(b.sub, 0, 58);
  }
  ctx.restore();
}

// Small footer with both players' controls, always visible.
export function drawFooter(ctx) {
  const { width, height } = CONFIG;
  ctx.font = "15px sans-serif";
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(200,200,216,0.75)";
  ctx.fillText(
    "P1: A/D move · W jump · F jab · G kick · H super · T taunt      P2: ←/→ move · ↑ jump · K jab · L kick · ; super · P taunt      P pause",
    width / 2,
    height - 10,
  );
}

// Full HUD: busts + names + health + super meters + timer + pips + combos.
export function drawHUD(ctx, p1, p2, hud) {
  const { width } = CONFIG;

  // Portraits
  drawFighterBust(ctx, p1, 16, 12, 62);
  drawFighterBust(ctx, p2, width - 78, 12, 62);

  // Names
  ctx.font = "bold 20px sans-serif";
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "left";
  ctx.fillText(p1.name, 90, 30);
  ctx.textAlign = "right";
  ctx.fillText(p2.name, width - 90, 30);

  // Health bars (layered, with chip ghost)
  drawHealthBar(ctx, 90, 36, 470, 22, p1.hp / p1.maxHp, hud.p1Chip, false);
  drawHealthBar(ctx, width - 560, 36, 470, 22, p2.hp / p2.maxHp, hud.p2Chip, true);

  // Super meters below the health bars
  drawSuperMeter(ctx, 90, 68, 300, hud.p1Meter, false, "left");
  drawSuperMeter(ctx, width - 390, 68, 300, hud.p2Meter, true, "right");

  drawTimer(ctx, hud.timeLeft);
  drawRoundPips(ctx, hud.p1Rounds, hud.p2Rounds, hud.round);
  drawComboCounter(ctx, "left", hud.p1Combo);
  drawComboCounter(ctx, "right", hud.p2Combo);
  drawFooter(ctx);
}
