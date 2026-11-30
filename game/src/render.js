// ALLEY KINGS — canvas drawing: fierce fighters + rich HUD.
// Stage (city arena) lives in stage.js; this file draws the combatants,
// their bust portraits, health bars, super meters, timer, round pips,
// combo counters and the footer. All art is procedural canvas shapes.

import { CONFIG } from "./config.js";
import { attackPhase } from "./fighter.js";
import { drawSuperAura } from "./effects.js";

// ---- fighter palettes ------------------------------------------------------
// main = outfit/primary, dark = shading, light = highlight, accent = glow,
// skin = skin tone, pants = leg wear, hair = hair/beard, extra = kit colour.
const PALETTES = {
  RUST: {
    main: "#d63c1e", dark: "#7e1f0d", light: "#ff7a3c", accent: "#ffd23f",
    skin: "#e8b98a", pants: "#23232e", glow: "#ff5a2e",
    hair: "#2a160c", extra: "#c8102e",
  },
  VOLT: {
    main: "#0ea5c9", dark: "#075a75", light: "#5ee6ff", accent: "#ffe14d",
    skin: "#d9a06b", pants: "#14202e", glow: "#38e1ff",
    hair: "#12233d", extra: "#00e5ff",
  },
  MIRA: {
    main: "#7a3fd1", dark: "#3d1a75", light: "#b07fff", accent: "#7dff5e",
    skin: "#c98d5f", pants: "#1c1426", glow: "#b07fff",
    hair: "#1c0f2e", extra: "#2f8f3a",
  },
  BRUNO: {
    main: "#8a8f98", dark: "#43484f", light: "#c9ced6", accent: "#ffd23f",
    skin: "#b98a5e", pants: "#2e2a1e", glow: "#ffd23f",
    hair: "#241a10", extra: "#f5f0e6",
  },
};

function palette(fighter) {
  return PALETTES[fighter.name] || PALETTES.RUST;
}

// ---- shared face painter ---------------------------------------------------
// One face, used by the in-fight head AND the bust portraits (select cards,
// HUD), so the face is always the same character. Local space: origin at
// the head centre, +x faces the opponent. r = head radius. mood: "idle" |
// "hit" (squeezed eyes, open mouth) | "ko" (X eyes) | "taunt" | "super".
function drawFace(ctx, name, pal, cx, cy, r, mood) {
  const ko = mood === "ko";
  const hit = mood === "hit";
  ctx.save();
  ctx.translate(cx, cy);

  // -- hair behind the head (ponytail / spikes) --
  if (name === "MIRA") {
    ctx.fillStyle = pal.hair;
    ctx.beginPath();
    ctx.moveTo(-r * 0.7, -r * 0.5);
    ctx.quadraticCurveTo(-r * 1.9, -r * 0.2, -r * 1.7, r * 1.1);
    ctx.quadraticCurveTo(-r * 1.5, r * 1.5, -r * 1.1, r * 1.0);
    ctx.quadraticCurveTo(-r * 1.0, r * 0.1, -r * 0.7, -r * 0.1);
    ctx.closePath();
    ctx.fill();
    // Ponytail band
    ctx.fillStyle = pal.accent;
    ctx.fillRect(-r * 1.05, -r * 0.42, r * 0.22, r * 0.16);
  } else if (name === "VOLT") {
    ctx.fillStyle = pal.hair;
    for (let i = 0; i < 5; i++) {
      const bx = -r * 0.85 + i * r * 0.42;
      const tipY = -r * (1.25 + (i % 2) * 0.35);
      ctx.beginPath();
      ctx.moveTo(bx - r * 0.22, -r * 0.55);
      ctx.lineTo(bx + r * 0.05, tipY);
      ctx.lineTo(bx + r * 0.28, -r * 0.5);
      ctx.closePath();
      ctx.fill();
    }
    // Cyan tips
    ctx.fillStyle = pal.extra;
    for (let i = 0; i < 5; i++) {
      const bx = -r * 0.85 + i * r * 0.42;
      const tipY = -r * (1.25 + (i % 2) * 0.35);
      ctx.beginPath();
      ctx.moveTo(bx - r * 0.02, tipY + r * 0.28);
      ctx.lineTo(bx + r * 0.05, tipY);
      ctx.lineTo(bx + r * 0.12, tipY + r * 0.28);
      ctx.closePath();
      ctx.fill();
    }
  } else if (name === "RUST") {
    // Short dark hair at the back of the head
    ctx.fillStyle = pal.hair;
    ctx.beginPath();
    ctx.moveTo(-r * 0.95, -r * 0.4);
    ctx.quadraticCurveTo(-r * 1.05, -r * 0.9, -r * 0.5, -r * 0.95);
    ctx.lineTo(-r * 0.55, -r * 0.45);
    ctx.closePath();
    ctx.fill();
  }

  // -- head: jaw with cheekbones + chin --
  ctx.fillStyle = pal.skin;
  ctx.beginPath();
  ctx.moveTo(-r * 0.82, -r * 0.55);
  ctx.lineTo(r * 0.72, -r * 0.62);
  ctx.quadraticCurveTo(r * 0.95, -r * 0.1, r * 0.78, r * 0.42);
  ctx.quadraticCurveTo(r * 0.55, r * 0.88, 0, r * 0.92);
  ctx.quadraticCurveTo(-r * 0.6, r * 0.88, -r * 0.8, r * 0.35);
  ctx.quadraticCurveTo(-r * 0.92, -r * 0.1, -r * 0.82, -r * 0.55);
  ctx.closePath();
  ctx.fill();
  // Cheek shading (back side) + jaw line
  ctx.fillStyle = "rgba(0,0,0,0.16)";
  ctx.beginPath();
  ctx.moveTo(-r * 0.82, -r * 0.1);
  ctx.quadraticCurveTo(-r * 0.9, r * 0.5, -r * 0.4, r * 0.85);
  ctx.quadraticCurveTo(-r * 0.75, r * 0.6, -r * 0.82, -r * 0.1);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,0.35)";
  ctx.lineWidth = Math.max(1, r * 0.05);
  ctx.beginPath();
  ctx.moveTo(r * 0.15, r * 0.86);
  ctx.quadraticCurveTo(r * 0.45, r * 0.82, r * 0.62, r * 0.6);
  ctx.stroke();
  // Ear
  ctx.fillStyle = pal.skin;
  ctx.beginPath();
  ctx.arc(-r * 0.82, r * 0.05, r * 0.16, 0, Math.PI * 2);
  ctx.fill();
  // Nose: angular, pointing forward
  ctx.strokeStyle = "rgba(0,0,0,0.45)";
  ctx.lineWidth = Math.max(1.5, r * 0.07);
  ctx.beginPath();
  ctx.moveTo(r * 0.55, -r * 0.08);
  ctx.lineTo(r * 0.86, r * 0.22);
  ctx.lineTo(r * 0.58, r * 0.3);
  ctx.stroke();

  // -- eyes + brows --
  const eyeY = -r * 0.12;
  const drawEye = (ex, ew, eh) => {
    if (ko) {
      // X eyes
      ctx.strokeStyle = "#1a0f08";
      ctx.lineWidth = Math.max(2, r * 0.09);
      ctx.beginPath();
      ctx.moveTo(ex - ew, eyeY - eh);
      ctx.lineTo(ex + ew, eyeY + eh);
      ctx.moveTo(ex + ew, eyeY - eh);
      ctx.lineTo(ex - ew, eyeY + eh);
      ctx.stroke();
      return;
    }
    if (hit) {
      // Squeezed shut: > < shapes
      ctx.strokeStyle = "#1a0f08";
      ctx.lineWidth = Math.max(2, r * 0.08);
      ctx.beginPath();
      ctx.moveTo(ex - ew, eyeY - eh);
      ctx.lineTo(ex + ew * 0.4, eyeY);
      ctx.lineTo(ex - ew, eyeY + eh);
      ctx.stroke();
      return;
    }
    // Almond eye: white, dark pupil looking forward, glow rim
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(ex - ew, eyeY);
    ctx.quadraticCurveTo(ex, eyeY - eh * 1.5, ex + ew, eyeY);
    ctx.quadraticCurveTo(ex, eyeY + eh * 1.1, ex - ew, eyeY);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#14100c";
    ctx.beginPath();
    ctx.arc(ex + ew * 0.3, eyeY - eh * 0.1, ew * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pal.glow;
    ctx.beginPath();
    ctx.arc(ex + ew * 0.3, eyeY - eh * 0.1, ew * 0.2, 0, Math.PI * 2);
    ctx.fill();
  };
  drawEye(r * 0.38, r * 0.24, r * 0.13);
  drawEye(-r * 0.18, r * 0.17, r * 0.11);

  // Brows: thick, angled down toward the nose (angry). Per fighter:
  const brow = (bx, by, len, ang, thick) => {
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(ang);
    ctx.fillStyle = name === "BRUNO" ? pal.hair : "#1a0f08";
    ctx.fillRect(-len / 2, -thick / 2, len, thick);
    ctx.restore();
  };
  if (name === "BRUNO") {
    // Bushy brows: three overlapping strokes each
    for (let k = 0; k < 3; k++) {
      brow(r * 0.38, eyeY - r * 0.34 - k * r * 0.05, r * 0.56, -0.28, r * 0.1);
      brow(-r * 0.18, eyeY - r * 0.32 - k * r * 0.05, r * 0.42, -0.22, r * 0.1);
    }
  } else {
    brow(r * 0.38, eyeY - r * 0.3, r * 0.52, -0.32, r * 0.12);
    brow(-r * 0.18, eyeY - r * 0.28, r * 0.38, -0.24, r * 0.11);
  }
  // MIRA: sharp eyeliner wings flicking up-back from the outer corners
  if (name === "MIRA") {
    ctx.strokeStyle = "#0c0616";
    ctx.lineWidth = Math.max(2, r * 0.09);
    ctx.beginPath();
    ctx.moveTo(r * 0.58, eyeY - r * 0.02);
    ctx.lineTo(r * 0.86, eyeY - r * 0.3);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-r * 0.02, eyeY - r * 0.02);
    ctx.lineTo(-r * 0.3, eyeY - r * 0.26);
    ctx.stroke();
  }

  // -- lower face: mask / beard / mouth --
  if (name === "MIRA") {
    // Half-mask: dark cloth from below the eyes to the chin
    ctx.fillStyle = "#2a1150";
    ctx.beginPath();
    ctx.moveTo(-r * 0.78, r * 0.18);
    ctx.lineTo(r * 0.8, r * 0.12);
    ctx.quadraticCurveTo(r * 0.85, r * 0.55, r * 0.4, r * 0.88);
    ctx.quadraticCurveTo(0, r * 0.95, -r * 0.42, r * 0.86);
    ctx.quadraticCurveTo(-r * 0.85, r * 0.55, -r * 0.78, r * 0.18);
    ctx.closePath();
    ctx.fill();
    // Mask folds + top seam
    ctx.strokeStyle = "rgba(255,255,255,0.18)";
    ctx.lineWidth = Math.max(1, r * 0.04);
    ctx.beginPath();
    ctx.moveTo(-r * 0.6, r * 0.34);
    ctx.quadraticCurveTo(0, r * 0.42, r * 0.62, r * 0.3);
    ctx.stroke();
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = Math.max(1.5, r * 0.06);
    ctx.beginPath();
    ctx.moveTo(-r * 0.78, r * 0.18);
    ctx.lineTo(r * 0.8, r * 0.12);
    ctx.stroke();
  } else if (name === "BRUNO") {
    // Full beard: dark mass over jaw + chin, moustache bar above the mouth
    ctx.fillStyle = pal.hair;
    ctx.beginPath();
    ctx.moveTo(-r * 0.8, r * 0.3);
    ctx.lineTo(r * 0.78, r * 0.26);
    ctx.quadraticCurveTo(r * 0.85, r * 0.6, r * 0.45, r * 0.92);
    ctx.quadraticCurveTo(0, r * 1.02, -r * 0.45, r * 0.9);
    ctx.quadraticCurveTo(-r * 0.85, r * 0.58, -r * 0.8, r * 0.3);
    ctx.closePath();
    ctx.fill();
    // Beard texture: short vertical strokes
    ctx.strokeStyle = "rgba(255,255,255,0.14)";
    ctx.lineWidth = Math.max(1, r * 0.04);
    for (let k = 0; k < 5; k++) {
      const bx = -r * 0.5 + k * r * 0.26;
      ctx.beginPath();
      ctx.moveTo(bx, r * 0.5);
      ctx.lineTo(bx + r * 0.04, r * 0.78);
      ctx.stroke();
    }
    // Moustache
    ctx.fillStyle = pal.hair;
    ctx.beginPath();
    ctx.ellipse(r * 0.42, r * 0.42, r * 0.3, r * 0.11, -0.15, 0, Math.PI * 2);
    ctx.fill();
    // Mouth slit inside the beard
    ctx.strokeStyle = "#0c0805";
    ctx.lineWidth = Math.max(1.5, r * 0.06);
    ctx.beginPath();
    ctx.moveTo(r * 0.22, r * 0.58);
    ctx.lineTo(r * 0.62, r * 0.56);
    ctx.stroke();
  } else if (name === "RUST") {
    // Gritted teeth
    ctx.fillStyle = "#f5f0e6";
    ctx.fillRect(r * 0.08, r * 0.52, r * 0.5, r * 0.14);
    ctx.strokeStyle = "#1a0f08";
    ctx.lineWidth = Math.max(1, r * 0.05);
    ctx.strokeRect(r * 0.08, r * 0.52, r * 0.5, r * 0.14);
    ctx.beginPath();
    for (let k = 1; k < 3; k++) {
      ctx.moveTo(r * 0.08 + (r * 0.5 * k) / 3, r * 0.52);
      ctx.lineTo(r * 0.08 + (r * 0.5 * k) / 3, r * 0.66);
    }
    ctx.stroke();
    if (ko || hit) {
      ctx.fillStyle = "#5a0d0d";
      ctx.beginPath();
      ctx.ellipse(r * 0.33, r * 0.62, r * 0.16, r * 0.12, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // VOLT: cocky smirk, asymmetric
    ctx.strokeStyle = "rgba(0,0,0,0.6)";
    ctx.lineWidth = Math.max(1.5, r * 0.07);
    ctx.beginPath();
    ctx.moveTo(r * 0.1, r * 0.56);
    ctx.quadraticCurveTo(r * 0.4, r * 0.62, r * 0.66, r * 0.44);
    ctx.stroke();
  }

  // -- headgear on top --
  if (name === "RUST") {
    // Red bandana across the forehead + knot + tails
    ctx.fillStyle = pal.extra;
    ctx.fillRect(-r * 0.88, -r * 0.72, r * 1.72, r * 0.24);
    ctx.fillStyle = "rgba(0,0,0,0.25)";
    ctx.fillRect(-r * 0.88, -r * 0.52, r * 1.72, r * 0.05);
    // Knot at the back
    ctx.beginPath();
    ctx.arc(-r * 0.9, -r * 0.6, r * 0.14, 0, Math.PI * 2);
    ctx.fillStyle = pal.extra;
    ctx.fill();
    // Scar: diagonal across the cheek + stitches
    ctx.strokeStyle = "#ff8a7a";
    ctx.lineWidth = Math.max(1.5, r * 0.06);
    ctx.beginPath();
    ctx.moveTo(r * 0.05, -r * 0.28);
    ctx.lineTo(r * 0.52, r * 0.38);
    ctx.stroke();
    ctx.strokeStyle = "rgba(0,0,0,0.5)";
    ctx.lineWidth = Math.max(1, r * 0.04);
    for (let k = 0; k < 3; k++) {
      const sx = r * 0.14 + k * r * 0.16;
      const sy = -r * 0.16 + k * r * 0.2;
      ctx.beginPath();
      ctx.moveTo(sx - r * 0.07, sy - r * 0.05);
      ctx.lineTo(sx + r * 0.07, sy + r * 0.05);
      ctx.stroke();
    }
  } else if (name === "VOLT") {
    // Cyan visor: glowing band across the eyes
    ctx.save();
    ctx.shadowColor = pal.extra;
    ctx.shadowBlur = r * 0.35;
    ctx.fillStyle = "rgba(0,229,255,0.9)";
    ctx.beginPath();
    ctx.roundRect(-r * 0.55, -r * 0.34, r * 1.35, r * 0.34, r * 0.15);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.fillRect(-r * 0.4, -r * 0.3, r * 1.05, r * 0.07);
    ctx.fillStyle = "#0a2a3a";
    ctx.beginPath();
    ctx.arc(r * 0.42, -r * 0.17, r * 0.07, 0, Math.PI * 2);
    ctx.arc(-r * 0.1, -r * 0.17, r * 0.07, 0, Math.PI * 2);
    ctx.fill();
  } else if (name === "BRUNO") {
    // Bald shine + sweat drops
    ctx.fillStyle = "rgba(255,255,255,0.28)";
    ctx.beginPath();
    ctx.ellipse(-r * 0.1, -r * 0.62, r * 0.34, r * 0.14, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#bfe8ff";
    ctx.beginPath();
    ctx.arc(r * 0.55, -r * 0.35, r * 0.09, 0, Math.PI * 2);
    ctx.arc(-r * 0.35, -r * 0.75, r * 0.07, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// ---- fighter ---------------------------------------------------------------
// Big, muscular, drawn from shapes. Local space: origin at the feet centre,
// +x faces the opponent (ctx is pre-flipped for facing -1).
// t = seconds (breathing / idle sway), walkPhase advances while walking.

export function drawFighter(ctx, fighter, t) {
  const { floorY } = CONFIG;
  const pal = palette(fighter);
  const vis = fighter.def.visual || {};
  const H = fighter.height; // ~240 = 1/3 of the 720 screen
  const W = fighter.width; // ~110
  const shW = W * (vis.shoulder ?? 1); // shoulder span (silhouette)
  const toW = W * (vis.torso ?? 1); // torso width (silhouette)
  const legBulk = vis.legBulk ?? 1;
  const headR = 22 * (vis.head ?? 1);
  const feetY = floorY + fighter.yOffset;
  // Idle breathing, TWO phases: chest rises on sin(t), guard arms bob on
  // sin(t + 1.3) — the body never freezes in a still frame.
  const breathe = Math.sin(t * 2.2) * 2;
  const breathe2 = Math.sin(t * 2.2 + 1.3) * 2.2;
  const moving = fighter.moving;
  const walk = fighter.walkPhase || 0;
  const legSwing = moving ? Math.sin(walk) * 16 : 0;
  const armSwing = moving ? Math.sin(walk) * 9 : 0;
  const legLift = moving ? Math.max(0, Math.cos(walk)) * 9 : 0; // 2nd walk phase: foot lift
  const airborne = !fighter.grounded;

  // --- pose state (session 3) ---
  const st = fighter.state || "idle";
  const phase = attackPhase(fighter);
  const isJab = st === "attack" && fighter.attack && fighter.attack.kind === "jab";
  const isKick = st === "attack" && fighter.attack && fighter.attack.kind === "kick";
  const isSuper = st === "super"; // cinematic super pose: full extension + glow
  const name = fighter.name;
  // Limb extension 0..1: ramps up through startup, full during active frames.
  const ext = st === "attack"
    ? phase === "active" ? 1 : phase === "startup" ? 0.45 : 0.35
    : isSuper ? 1 : 0;
  // Attack poses, sharpened per phase: windup pulls the fist back and
  // twists the torso away; recovery droops the arm and leans back.
  const twist = st === "attack"
    ? phase === "startup" ? -0.10 : phase === "active" ? 0.10 : -0.05
    : 0;
  const mood = st === "ko" ? "ko" : st === "hit" ? "hit" : st === "taunt" ? "taunt" : isSuper ? "super" : "idle";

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
  // BRUNO's hunch adds a permanent stoop.
  const lean = st === "ko" ? -1.45 : st === "hit" ? -0.28 : st === "taunt" ? -0.10 : moving ? 0.10 : 0.06;
  ctx.rotate(lean + (vis.hunch || 0) + twist);

  const hipY = -H * 0.50 + (isSuper && name === "BRUNO" ? 26 : 0); // BRUNO crouches for DEMOLITION
  const shoulderY = -H * 0.82 + breathe * 0.6;
  const headY = -H * 0.94 + breathe * 0.5 + (st === "hit" ? 6 : 0); // hit throws the head back/down

  // -- legs (pants, thick thighs) --
  ctx.fillStyle = pal.pants;
  if (airborne) {
    // Tucked jump legs
    ctx.beginPath();
    ctx.ellipse(-14, hipY + 34, 15 * legBulk, 30, 0.5, 0, Math.PI * 2);
    ctx.ellipse(16, hipY + 26, 15 * legBulk, 28, -0.6, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (isKick) {
    // Back leg planted, front leg extended straight forward.
    // Startup: knee raised, shin tucked (windup). Recovery: leg lowering.
    if (phase === "startup") {
      ctx.beginPath();
      ctx.ellipse(-18, hipY + 42, 16 * legBulk, 46, -0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(24, hipY + 2, 34, 13, -0.9, 0, Math.PI * 2); // thigh raised
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(34, hipY + 34, 12, 26, 0.5, 0, Math.PI * 2); // shin tucked
      ctx.fill();
      ctx.fillStyle = "#17171c";
      ctx.fillRect(22, hipY + 52, 28, 12);
    } else {
      const drop = phase === "recovery" ? 14 : 0;
      ctx.beginPath();
      ctx.ellipse(-18, hipY + 42, 16 * legBulk, 46, -0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(28 + ext * 46, hipY + 18 + ext * 6 + drop, 46, 14, 0.08, 0, Math.PI * 2);
      ctx.fill();
      // Extended boot
      ctx.fillStyle = "#17171c";
      ctx.fillRect(52 + ext * 46, hipY + 6 + ext * 6 + drop, 30, 14);
      ctx.fillStyle = pal.pants;
      ctx.fillRect(-36, -16, 30, 14);
    }
  } else if (isSuper && name === "MIRA") {
    // VIPER STORM: spinning high kick — leg up high, body twisted
    ctx.beginPath();
    ctx.ellipse(-18, hipY + 42, 16 * legBulk, 46, -0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(44, hipY - 34, 48, 13, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#17171c";
    ctx.fillRect(78, hipY - 52, 30, 13);
  } else {
    // Back leg
    ctx.beginPath();
    ctx.ellipse(-16 - legSwing * 0.4, hipY + 42, 16 * legBulk, 46, -0.08 - legSwing * 0.004, 0, Math.PI * 2);
    ctx.fill();
    // Front leg (lifts on the second walk phase)
    ctx.beginPath();
    ctx.ellipse(18 + legSwing * 0.4, hipY + 42 - legLift, 16 * legBulk, 46, 0.08 + legSwing * 0.004, 0, Math.PI * 2);
    ctx.fill();
    // Boots + sole stripe
    ctx.fillStyle = "#17171c";
    ctx.fillRect(-34 - legSwing * 0.5, -16, 30, 14);
    ctx.fillRect(6 + legSwing * 0.5, -16 - legLift, 30, 14);
    ctx.fillStyle = pal.accent;
    ctx.fillRect(-34 - legSwing * 0.5, -5, 30, 3);
    ctx.fillRect(6 + legSwing * 0.5, -5 - legLift, 30, 3);
    // Knee pads: VOLT cyan, BRUNO dark steel
    if (name === "VOLT" || name === "BRUNO") {
      ctx.fillStyle = name === "VOLT" ? "#0ea5c9" : "#3a3f46";
      ctx.beginPath();
      ctx.ellipse(18 + legSwing * 0.4, hipY + 22 - legLift, 11, 9, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // -- back arm (darker, behind torso) --
  if (st === "block") {
    // Crossed guard: both forearms form an X in front of the chest
    ctx.fillStyle = pal.dark;
    ctx.beginPath();
    ctx.ellipse(-shW * 0.30, shoulderY + 30, 12, 34, 0.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pal.skin;
    ctx.beginPath();
    ctx.arc(-shW * 0.30 + 12, shoulderY + 6, 11, 0, Math.PI * 2);
    ctx.fill();
  } else if (st === "ko") {
    // Arm sprawled out on the ground behind the body
    ctx.fillStyle = pal.dark;
    ctx.beginPath();
    ctx.ellipse(-shW * 0.5, shoulderY + 44, 30, 11, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pal.skin;
    ctx.beginPath();
    ctx.arc(-shW * 0.5 - 28, shoulderY + 52, 10, 0, Math.PI * 2);
    ctx.fill();
  } else if (st === "taunt" && name === "BRUNO") {
    // Chest thump: fist stays at the chest
    ctx.fillStyle = pal.skin;
    ctx.beginPath();
    ctx.arc(-shW * 0.2, shoulderY + 30 + Math.sin(t * 6) * 4, 12, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = pal.dark;
    ctx.beginPath();
    ctx.ellipse(-shW * 0.42, shoulderY + 34, 13, 34, 0.5 + armSwing * 0.01, 0, Math.PI * 2);
    ctx.fill();
    // Bicep highlight on the back arm
    ctx.fillStyle = "rgba(255,255,255,0.14)";
    ctx.beginPath();
    ctx.ellipse(-shW * 0.42 - 4, shoulderY + 22, 5, 16, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pal.skin;
    ctx.beginPath();
    ctx.arc(-shW * 0.42 - 8, shoulderY + 58, 11, 0, Math.PI * 2);
    ctx.fill();
  }

  // -- torso: broad chest, muscle shading --
  const chest = ctx.createLinearGradient(0, shoulderY, 0, hipY);
  chest.addColorStop(0, pal.light);
  chest.addColorStop(0.45, pal.main);
  chest.addColorStop(1, pal.dark);
  ctx.fillStyle = chest;
  ctx.beginPath();
  ctx.moveTo(-toW * 0.52, shoulderY + 6);
  ctx.lineTo(toW * 0.46, shoulderY + 2);
  ctx.lineTo(toW * 0.40, hipY + 6);
  ctx.lineTo(-toW * 0.44, hipY + 6);
  ctx.closePath();
  ctx.fill();
  // Side shading (back edge) + front-edge highlight
  ctx.fillStyle = "rgba(0,0,0,0.28)";
  ctx.beginPath();
  ctx.moveTo(-toW * 0.52, shoulderY + 6);
  ctx.lineTo(-toW * 0.34, shoulderY + 4);
  ctx.lineTo(-toW * 0.30, hipY + 6);
  ctx.lineTo(-toW * 0.44, hipY + 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.16)";
  ctx.beginPath();
  ctx.moveTo(toW * 0.30, shoulderY + 4);
  ctx.lineTo(toW * 0.46, shoulderY + 2);
  ctx.lineTo(toW * 0.40, hipY + 6);
  ctx.lineTo(toW * 0.28, hipY + 6);
  ctx.closePath();
  ctx.fill();
  // Pec lines + abs (breathe moves them)
  ctx.strokeStyle = "rgba(0,0,0,0.35)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-toW * 0.30, shoulderY + 34 + breathe * 0.4);
  ctx.quadraticCurveTo(0, shoulderY + 44 + breathe * 0.4, toW * 0.28, shoulderY + 32 + breathe * 0.4);
  ctx.stroke();
  ctx.strokeStyle = "rgba(0,0,0,0.25)";
  ctx.beginPath();
  ctx.moveTo(-toW * 0.24, shoulderY + 62 + breathe * 0.3);
  ctx.quadraticCurveTo(0, shoulderY + 68 + breathe * 0.3, toW * 0.22, shoulderY + 60 + breathe * 0.3);
  ctx.moveTo(-toW * 0.20, shoulderY + 82);
  ctx.quadraticCurveTo(0, shoulderY + 87, toW * 0.18, shoulderY + 80);
  ctx.stroke();
  // -- clothing per fighter --
  if (name === "RUST") {
    // Open jacket: dark lapels forming a V + undershirt + gold chain
    ctx.fillStyle = "#5a1408";
    ctx.beginPath();
    ctx.moveTo(-toW * 0.34, shoulderY + 6);
    ctx.lineTo(-toW * 0.05, shoulderY + 58);
    ctx.lineTo(-toW * 0.30, shoulderY + 44);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(toW * 0.32, shoulderY + 4);
    ctx.lineTo(toW * 0.05, shoulderY + 58);
    ctx.lineTo(toW * 0.28, shoulderY + 42);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#ffd23f";
    for (let k = 0; k < 6; k++) {
      const cxp = -toW * 0.24 + k * toW * 0.1;
      const cyp = shoulderY + 26 + Math.abs(k - 2.5) * 7;
      ctx.beginPath();
      ctx.arc(cxp, cyp, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (name === "VOLT") {
    // Hoodie: hood bump, kangaroo pocket, drawstrings, bolt emblem
    ctx.fillStyle = pal.dark;
    ctx.beginPath();
    ctx.ellipse(-toW * 0.3, shoulderY + 2, toW * 0.3, 14, -0.3, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = "rgba(0,0,0,0.3)";
    ctx.beginPath();
    ctx.roundRect(-toW * 0.26, shoulderY + 66, toW * 0.52, 30, 6);
    ctx.fill();
    ctx.strokeStyle = "#e8f6ff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-toW * 0.08, shoulderY + 14);
    ctx.lineTo(-toW * 0.12, shoulderY + 34);
    ctx.moveTo(toW * 0.08, shoulderY + 14);
    ctx.lineTo(toW * 0.12, shoulderY + 34);
    ctx.stroke();
    ctx.fillStyle = "#ffe14d";
    ctx.beginPath();
    ctx.moveTo(toW * 0.12, shoulderY + 34);
    ctx.lineTo(toW * 0.0, shoulderY + 48);
    ctx.lineTo(toW * 0.1, shoulderY + 48);
    ctx.lineTo(toW * -0.02, shoulderY + 62);
    ctx.lineTo(toW * 0.16, shoulderY + 44);
    ctx.lineTo(toW * 0.06, shoulderY + 44);
    ctx.closePath();
    ctx.fill();
  } else if (name === "MIRA") {
    // Vest: side panels + two green straps + waist sash
    ctx.fillStyle = "rgba(0,0,0,0.3)";
    ctx.fillRect(-toW * 0.52, shoulderY + 10, toW * 0.12, hipY - shoulderY - 6);
    ctx.fillStyle = pal.extra;
    ctx.fillRect(-toW * 0.44, shoulderY + 30, toW * 0.86, 7);
    ctx.fillRect(-toW * 0.44, shoulderY + 52, toW * 0.86, 7);
    ctx.fillStyle = "#2f8f3a";
    ctx.fillRect(-toW * 0.46, hipY - 8, toW * 0.9, 12);
    ctx.fillStyle = pal.accent;
    ctx.fillRect(-toW * 0.06, hipY - 8, 10, 12);
  } else {
    // BRUNO: singlet straps + torn hem + gold emblem
    ctx.fillStyle = "#2e2a1e";
    ctx.fillRect(-toW * 0.42, shoulderY + 2, toW * 0.2, 44);
    ctx.fillRect(toW * 0.22, shoulderY + 2, toW * 0.2, 44);
    ctx.fillStyle = pal.accent;
    ctx.beginPath();
    ctx.moveTo(0, shoulderY + 34);
    ctx.lineTo(toW * 0.09, shoulderY + 46);
    ctx.lineTo(0, shoulderY + 58);
    ctx.lineTo(-toW * 0.09, shoulderY + 46);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.4)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-toW * 0.4, hipY + 2);
    ctx.lineTo(-toW * 0.28, hipY + 8);
    ctx.lineTo(-toW * 0.14, hipY + 1);
    ctx.lineTo(0, hipY + 8);
    ctx.lineTo(toW * 0.16, hipY + 1);
    ctx.lineTo(toW * 0.3, hipY + 8);
    ctx.lineTo(toW * 0.4, hipY + 2);
    ctx.stroke();
  }
  // Belt + per-fighter buckle
  ctx.fillStyle = "#111116";
  ctx.fillRect(-toW * 0.46, hipY - 2, toW * 0.88, 12);
  ctx.fillStyle = pal.accent;
  if (name === "VOLT") {
    ctx.beginPath();
    ctx.moveTo(4, hipY - 2);
    ctx.lineTo(-4, hipY + 4);
    ctx.lineTo(4, hipY + 4);
    ctx.lineTo(-4, hipY + 10);
    ctx.lineTo(10, hipY + 2);
    ctx.closePath();
    ctx.fill();
  } else if (name === "MIRA") {
    ctx.beginPath();
    ctx.ellipse(0, hipY + 4, 10, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillRect(-8, hipY, 16, 8);
  }

  // -- shoulders: wide deltoids (silhouette factor) --
  ctx.fillStyle = pal.main;
  ctx.beginPath();
  ctx.arc(-shW * 0.44, shoulderY + 8, 20 * (vis.shoulder ?? 1), 0, Math.PI * 2);
  ctx.arc(shW * 0.44, shoulderY + 8, 21 * (vis.shoulder ?? 1), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = pal.light;
  ctx.beginPath();
  ctx.arc(shW * 0.44, shoulderY + 2, 12, 0, Math.PI * 2);
  ctx.fill();
  // Trapezius shading between neck and shoulders
  ctx.fillStyle = "rgba(0,0,0,0.22)";
  ctx.beginPath();
  ctx.moveTo(-shW * 0.2, shoulderY + 2);
  ctx.lineTo(shW * 0.2, shoulderY + 2);
  ctx.lineTo(shW * 0.12, shoulderY + 16);
  ctx.lineTo(-shW * 0.12, shoulderY + 16);
  ctx.closePath();
  ctx.fill();

  // -- front arm: guard fist, extended jab, crossed block, raised taunt,
  // or the super's full-extension strike --
  const guardY = airborne ? shoulderY - 6 : shoulderY + 18 + armSwing * 0.5 + breathe2 * 0.5;
  const armSwing2 = moving ? Math.sin(walk + 1.3) * 9 : 0; // 2nd-phase arm swing
  if (isJab || (isSuper && name !== "MIRA" && name !== "BRUNO")) {
    // Straight punch (or RUST's overhead slam / VOLT's dash strike):
    // startup pulls the fist back to the chest, active is full extension.
    const reach = phase === "startup" && st === "attack" ? -6 : 34 + ext * 62;
    const punchY = isSuper && name === "RUST" ? shoulderY - 34 : shoulderY + 26;
    const punchAng = isSuper && name === "RUST" ? -0.9 : -0.06;
    ctx.fillStyle = pal.skin;
    ctx.beginPath();
    ctx.ellipse(shW * 0.40 + reach * 0.45, punchY, 40, 12, punchAng, 0, Math.PI * 2);
    ctx.fill();
    // Bicep bulge on the extended arm
    ctx.fillStyle = pal.light;
    ctx.beginPath();
    ctx.ellipse(shW * 0.40 + reach * 0.22, punchY - 6, 12, 8, punchAng, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pal.skin;
    ctx.beginPath();
    ctx.arc(shW * 0.40 + reach, punchY - 2, 14, 0, Math.PI * 2);
    ctx.fill();
    // Wrist wrap in the fighter's accent colour
    ctx.fillStyle = pal.extra;
    ctx.beginPath();
    ctx.arc(shW * 0.40 + reach, punchY - 2, 14, -0.6, 0.9);
    ctx.lineWidth = 4;
    ctx.strokeStyle = pal.extra;
    ctx.stroke();
    // Super strike crackles with the fighter's glow colour
    if (isSuper) {
      ctx.save();
      ctx.strokeStyle = pal.glow;
      ctx.shadowColor = pal.glow;
      ctx.shadowBlur = 18;
      ctx.lineWidth = 3;
      for (let i = 0; i < 3; i++) {
        const jx = shW * 0.40 + reach + 6 + i * 8;
        ctx.beginPath();
        ctx.moveTo(jx, punchY - 14 + i * 8);
        ctx.lineTo(jx + 14, punchY - 8 + i * 8);
        ctx.stroke();
      }
      ctx.restore();
    }
  } else if (isSuper && name === "MIRA") {
    // VIPER STORM: arms out wide for balance during the spin
    ctx.fillStyle = pal.skin;
    ctx.beginPath();
    ctx.ellipse(shW * 0.46, shoulderY + 6, 12, 30, -1.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(shW * 0.58, shoulderY - 16, 11, 0, Math.PI * 2);
    ctx.fill();
  } else if (isSuper && name === "BRUNO") {
    // DEMOLITION: both fists hammer down toward the ground
    ctx.fillStyle = pal.skin;
    ctx.beginPath();
    ctx.ellipse(shW * 0.34, shoulderY + 52, 13, 30, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(shW * 0.40, shoulderY + 78, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pal.extra;
    ctx.beginPath();
    ctx.arc(shW * 0.40, shoulderY + 78, 14, -0.6, 0.9);
    ctx.lineWidth = 4;
    ctx.strokeStyle = pal.extra;
    ctx.stroke();
  } else if (st === "block") {
    // Crossed forearms in front of the chest (the X of the guard)
    ctx.fillStyle = pal.skin;
    ctx.beginPath();
    ctx.ellipse(shW * 0.34, shoulderY + 30, 12, 34, -0.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(shW * 0.34 - 12, shoulderY + 6, 11, 0, Math.PI * 2);
    ctx.fill();
  } else if (st === "hit") {
    // Arm flung up-back by the impact
    ctx.fillStyle = pal.skin;
    ctx.beginPath();
    ctx.ellipse(shW * 0.42, shoulderY - 6, 12, 30, -1.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(shW * 0.52, shoulderY - 30, 11, 0, Math.PI * 2);
    ctx.fill();
  } else if (st === "ko") {
    // Arm sprawled forward on the ground
    ctx.fillStyle = pal.skin;
    ctx.beginPath();
    ctx.ellipse(shW * 0.5, shoulderY + 52, 30, 11, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(shW * 0.5 + 28, shoulderY + 58, 10, 0, Math.PI * 2);
    ctx.fill();
  } else if (st === "taunt") {
    if (name === "RUST") {
      // Beckon: palm-up arm, fingers curling in ("come on!")
      const bob = Math.sin(t * 8) * 4;
      ctx.fillStyle = pal.skin;
      ctx.beginPath();
      ctx.ellipse(shW * 0.46, shoulderY + 26, 34, 11, -0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(shW * 0.46 + 34, shoulderY + 22 + bob, 11, 0, Math.PI * 2);
      ctx.fill();
    } else if (name === "VOLT") {
      // Finger wag: arm up, index finger sweeping side to side
      const wag = Math.sin(t * 10) * 8;
      ctx.fillStyle = pal.skin;
      ctx.beginPath();
      ctx.ellipse(shW * 0.44, shoulderY - 8, 12, 30, -0.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(shW * 0.52 + wag, shoulderY - 34, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = pal.skin;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(shW * 0.52 + wag, shoulderY - 42);
      ctx.lineTo(shW * 0.52 + wag + 6, shoulderY - 54);
      ctx.stroke();
    } else if (name === "MIRA") {
      // Hair flip: hand flicks the ponytail, head tossed
      ctx.fillStyle = pal.skin;
      ctx.beginPath();
      ctx.ellipse(-shW * 0.3, shoulderY - 10, 11, 28, 0.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(-shW * 0.36, shoulderY - 34, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pal.skin;
      ctx.beginPath();
      ctx.ellipse(shW * 0.44, shoulderY + 30, 12, 28, -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(shW * 0.52, shoulderY + 52, 11, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // BRUNO: chest thump — fist hammers the chest
      const thump = Math.sin(t * 6) * 5;
      ctx.fillStyle = pal.skin;
      ctx.beginPath();
      ctx.arc(shW * 0.22, shoulderY + 30 + thump, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(shW * 0.18, shoulderY + 30, 12, 26, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Guard: fist up, bobbing on the second breathing phase
    ctx.fillStyle = pal.skin;
    ctx.beginPath();
    ctx.ellipse(shW * 0.40, shoulderY + 34, 13, 32, -0.55 + armSwing2 * 0.004, 0, Math.PI * 2);
    ctx.fill();
    // Bicep highlight
    ctx.fillStyle = pal.light;
    ctx.beginPath();
    ctx.ellipse(shW * 0.40 - 3, shoulderY + 22, 5, 14, -0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pal.skin;
    ctx.beginPath();
    ctx.arc(shW * 0.52, guardY, 13, 0, Math.PI * 2);
    ctx.fill();
    // Knuckle wrap
    ctx.fillStyle = pal.extra;
    ctx.beginPath();
    ctx.arc(shW * 0.52, guardY, 13, -0.6, 0.9);
    ctx.lineWidth = 4;
    ctx.strokeStyle = pal.extra;
    ctx.stroke();
  }

  // -- head: shared face painter (same face as the busts) --
  const headTilt = st === "hit" ? -0.22 : st === "taunt" && name === "MIRA" ? -0.12 : st === "taunt" && name === "VOLT" ? 0.12 : 0;
  ctx.save();
  ctx.translate(0, headY);
  ctx.rotate(headTilt);
  // Neck + trapezius
  ctx.fillStyle = pal.skin;
  ctx.fillRect(-10, 6, 20, 16);
  ctx.fillStyle = "rgba(0,0,0,0.25)";
  ctx.fillRect(-10, 6, 20, 5);
  drawFace(ctx, name, pal, 0, -headR * 0.5, headR, mood);
  ctx.restore();

  ctx.restore();

  // White hit flash: translucent silhouette over the body while hitFlashT runs
  if (fighter.hitFlashT > 0) {
    const a = Math.min(0.42, (fighter.hitFlashT / 0.22) * 0.42);
    ctx.fillStyle = `rgba(255,255,255,${a})`;
    ctx.beginPath();
    ctx.ellipse(fighter.x, feetY - H * 0.5, toW * 0.48, H * 0.46, fighter.facing * (st === "hit" ? -0.2 : 0), 0, Math.PI * 2);
    ctx.fill();
  }

  // Guard flash: bright cyan arc in front of a blocking fighter
  if (fighter.blockFlashT > 0) {
    const a = Math.min(0.85, (fighter.blockFlashT / 0.25) * 0.85);
    const gx = fighter.x + fighter.facing * (toW * 0.55);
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

// Per-fighter silhouette factors for the ghost (same numbers as fighter.js
// visual blocks; duplicated here so render.js stays import-light).
const FIGHTER_VISUALS = {
  RUST: { shoulder: 1.06, head: 1.0 },
  VOLT: { shoulder: 0.82, head: 0.94 },
  MIRA: { shoulder: 0.9, head: 0.94 },
  BRUNO: { shoulder: 1.18, head: 1.06 },
};

// Faded ghost silhouette for afterimages (effects.js draws these behind the
// fighters). `g` = { x, yOffset, facing, name, life }. Keeps the fighter's
// own silhouette (shoulder width + head size) so the trail reads as them.
export function drawFighterGhost(ctx, g) {
  const pal = PALETTES[g.name] || PALETTES.RUST;
  const vis = FIGHTER_VISUALS[g.name] || {};
  const feetY = CONFIG.floorY + g.yOffset;
  const H = 240;
  const W = 110 * (vis.shoulder ?? 1);
  ctx.fillStyle = pal.main;
  ctx.beginPath();
  ctx.ellipse(g.x, feetY - H * 0.5, W * 0.5, H * 0.48, 0.08 * g.facing, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(g.x + g.facing * 6, feetY - H * 0.92, 20 * (vis.head ?? 1), 0, Math.PI * 2);
  ctx.fill();
}

// Small bust portrait for the HUD (same palette + same face painter as the
// in-fight head, so the card, the HUD and the fighter are one character).
export function drawFighterBust(ctx, fighter, x, y, size) {
  const pal = palette(fighter);
  const name = fighter.name;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, size, size);
  ctx.clip();
  const bg = ctx.createLinearGradient(0, y, 0, y + size);
  bg.addColorStop(0, pal.dark);
  bg.addColorStop(1, "#0c0c14");
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, size, size);
  // Accent rim light on one side
  ctx.fillStyle = pal.glow;
  ctx.globalAlpha = 0.25;
  ctx.fillRect(x + size - size * 0.06, y, size * 0.06, size);
  ctx.globalAlpha = 1;
  const cx = x + size / 2;
  const cy = y + size * 0.58;
  // Neck + trapezius
  ctx.fillStyle = pal.skin;
  ctx.fillRect(cx - size * 0.09, cy - size * 0.02, size * 0.18, size * 0.16);
  // Shoulders / outfit per fighter
  ctx.fillStyle = pal.main;
  ctx.beginPath();
  ctx.ellipse(cx, cy + size * 0.36, size * 0.5, size * 0.28, 0, Math.PI, 0);
  ctx.fill();
  if (name === "RUST") {
    // Open jacket lapels
    ctx.fillStyle = "#5a1408";
    ctx.beginPath();
    ctx.moveTo(cx - size * 0.2, cy + size * 0.1);
    ctx.lineTo(cx, cy + size * 0.32);
    ctx.lineTo(cx - size * 0.3, cy + size * 0.24);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx + size * 0.2, cy + size * 0.1);
    ctx.lineTo(cx, cy + size * 0.32);
    ctx.lineTo(cx + size * 0.3, cy + size * 0.24);
    ctx.closePath();
    ctx.fill();
  } else if (name === "VOLT") {
    // Hoodie hood bump
    ctx.fillStyle = pal.dark;
    ctx.beginPath();
    ctx.ellipse(cx - size * 0.16, cy + size * 0.12, size * 0.2, size * 0.09, -0.3, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = "#ffe14d";
    ctx.beginPath();
    ctx.moveTo(cx + size * 0.1, cy + size * 0.18);
    ctx.lineTo(cx + size * 0.02, cy + size * 0.28);
    ctx.lineTo(cx + size * 0.1, cy + size * 0.28);
    ctx.lineTo(cx + size * 0.02, cy + size * 0.38);
    ctx.lineTo(cx + size * 0.14, cy + size * 0.26);
    ctx.lineTo(cx + size * 0.06, cy + size * 0.26);
    ctx.closePath();
    ctx.fill();
  } else if (name === "MIRA") {
    // Vest straps
    ctx.fillStyle = pal.extra;
    ctx.fillRect(cx - size * 0.4, cy + size * 0.16, size * 0.8, size * 0.045);
    ctx.fillRect(cx - size * 0.4, cy + size * 0.26, size * 0.8, size * 0.045);
  } else {
    // BRUNO: singlet straps
    ctx.fillStyle = "#2e2a1e";
    ctx.fillRect(cx - size * 0.34, cy + size * 0.1, size * 0.14, size * 0.26);
    ctx.fillRect(cx + size * 0.2, cy + size * 0.1, size * 0.14, size * 0.26);
  }
  // Head: the same face as in the fight, scaled to the bust
  drawFace(ctx, name, pal, cx, cy - size * 0.06, size * 0.26, "idle");
  ctx.restore();
  // Frame
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, size - 2, size - 2);
}

// ---- HUD -------------------------------------------------------------------

// Layered health bar: 2-layer border (gold outer, black inner), red damage
// base, pink "chip ghost" that drains slowly after damage, yellow->red
// gradient fill, gloss line, and a moving shine streak while fresh damage
// is still showing as chip.
export function drawHealthBar(ctx, x, y, w, h, frac, chipFrac, flip) {
  // Outer border (gold) + inner shell
  ctx.fillStyle = "#ffd23f";
  ctx.fillRect(x - 5, y - 5, w + 10, h + 10);
  ctx.fillStyle = "#101016";
  ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
  ctx.fillStyle = "#4a0d0d";
  ctx.fillRect(x, y, w, h);
  // Chip ghost (recent damage, drains slowly) — brighter + outlined
  const chipW = Math.max(0, w * chipFrac);
  if (chipW > 0) {
    ctx.fillStyle = "#ff9db1";
    if (flip) ctx.fillRect(x + w - chipW, y, chipW, h);
    else ctx.fillRect(x, y, chipW, h);
    ctx.strokeStyle = "rgba(255,157,177,0.7)";
    ctx.lineWidth = 1;
    if (flip) ctx.strokeRect(x + w - chipW + 0.5, y + 0.5, chipW - 1, h - 1);
    else ctx.strokeRect(x + 0.5, y + 0.5, chipW - 1, h - 1);
  }
  // Main fill: yellow -> red gradient, drains from the outer edge
  const fillW = Math.max(0, w * frac);
  const g = ctx.createLinearGradient(x, y, x + w, y);
  g.addColorStop(0, "#ffe14d");
  g.addColorStop(0.7, "#ffb02e");
  g.addColorStop(1, "#ff3b30");
  ctx.fillStyle = g;
  if (flip) ctx.fillRect(x + w - fillW, y, fillW, h);
  else ctx.fillRect(x, y, fillW, h);
  // Moving shine while fresh damage is showing (chip > fill)
  if (chipFrac > frac + 0.01 && fillW > 20) {
    const now = typeof performance !== "undefined" ? performance.now() : 0;
    const sx = flip
      ? x + w - fillW + ((now / 9) % Math.max(20, fillW - 20))
      : x + ((now / 9) % Math.max(20, fillW - 20));
    ctx.fillStyle = "rgba(255,255,255,0.45)";
    ctx.beginPath();
    ctx.moveTo(sx, y);
    ctx.lineTo(sx + 10, y);
    ctx.lineTo(sx + 4, y + h);
    ctx.lineTo(sx - 6, y + h);
    ctx.closePath();
    ctx.fill();
  }
  // Segment ticks every 10%
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  for (let i = 1; i < 10; i++) ctx.fillRect(x + (w * i) / 10, y, 1, h);
  // Gloss line
  ctx.fillStyle = "rgba(255,255,255,0.28)";
  ctx.fillRect(x, y, w, 3);
  ctx.strokeStyle = "#000000";
  ctx.lineWidth = 2;
  ctx.strokeRect(x - 3, y - 3, w + 6, h + 6);
}

// Super meter under the health bar: 5 segments with hard borders + SUPER /
// MAX label BESIDE the segments (never above them, so it cannot collide
// with the health bar). When full: "MAX" label, a moving shine sweep and a
// glow frame in the fighter's own super colour.
export function drawSuperMeter(ctx, x, y, w, frac, flip, labelSide, glow) {
  const h = 12;
  const segs = 5;
  const gap = 3;
  const labelW = 56;
  const segX = labelSide === "left" ? x + labelW : x;
  const segWTotal = w - labelW;
  const segW = (segWTotal - gap * (segs - 1)) / segs;
  const full = frac >= 1;
  const glowColor = glow || "#38e1ff";
  // Label, vertically centred with the segments
  ctx.font = "bold 13px sans-serif";
  ctx.textBaseline = "middle";
  ctx.textAlign = labelSide === "left" ? "left" : "right";
  if (full) {
    ctx.save();
    ctx.shadowColor = glowColor;
    ctx.shadowBlur = 10;
    ctx.fillStyle = "#ffe14d";
    ctx.font = "bold 15px sans-serif";
    const labelX = labelSide === "left" ? x : x + w;
    ctx.fillText("MAX", labelX, y + h / 2 + 1);
    ctx.restore();
  } else {
    ctx.fillStyle = "#9fb2c8";
    const labelX = labelSide === "left" ? x : x + w;
    ctx.fillText("SUPER", labelX, y + h / 2 + 1);
  }
  ctx.textBaseline = "alphabetic";
  for (let i = 0; i < segs; i++) {
    const sx = flip ? segX + segWTotal - (i + 1) * segW - i * gap : segX + i * (segW + gap);
    const filled = frac * segs - i;
    ctx.fillStyle = "#101016";
    ctx.fillRect(sx - 1, y - 1, segW + 2, h + 2);
    ctx.strokeStyle = "rgba(255,255,255,0.25)";
    ctx.lineWidth = 1;
    ctx.strokeRect(sx - 0.5, y - 0.5, segW + 1, h + 1);
    if (filled > 0) {
      const g = ctx.createLinearGradient(sx, y, sx + segW, y);
      g.addColorStop(0, "#38e1ff");
      g.addColorStop(1, "#7a5cff");
      ctx.fillStyle = g;
      ctx.globalAlpha = filled >= 1 ? 1 : 0.45;
      ctx.fillRect(sx, y, segW * Math.min(1, filled), h);
      ctx.globalAlpha = 1;
      // Gloss on filled segments
      ctx.fillStyle = "rgba(255,255,255,0.35)";
      ctx.fillRect(sx, y, segW * Math.min(1, filled), 3);
    }
  }
  if (full) {
    // Moving shine sweep across the whole meter
    const now = typeof performance !== "undefined" ? performance.now() : 0;
    const sweepX = segX + ((now / 6) % (segWTotal + 40)) - 20;
    ctx.save();
    ctx.beginPath();
    ctx.rect(segX, y, segWTotal, h);
    ctx.clip();
    const sg = ctx.createLinearGradient(sweepX - 18, y, sweepX + 18, y);
    sg.addColorStop(0, "rgba(255,255,255,0)");
    sg.addColorStop(0.5, "rgba(255,255,255,0.55)");
    sg.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = sg;
    ctx.fillRect(sweepX - 18, y, 36, h);
    ctx.restore();
    // Blinking glow frame in the fighter's super colour
    const blink = 0.55 + 0.45 * Math.sin(now / 160);
    ctx.strokeStyle = glowColor;
    ctx.globalAlpha = blink;
    ctx.lineWidth = 2;
    ctx.shadowColor = glowColor;
    ctx.shadowBlur = 12;
    ctx.strokeRect(segX - 2, y - 2, segWTotal + 4, h + 4);
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
  }
}

// Big centre timer in a dark plate: 2-layer frame, red + pulsing under 10 s.
export function drawTimer(ctx, timeLeft) {
  const { width } = CONFIG;
  const cx = width / 2;
  const low = timeLeft <= 10;
  const now = typeof performance !== "undefined" ? performance.now() : 0;
  const pulse = low ? 0.6 + 0.4 * Math.sin(now / 140) : 1;
  ctx.fillStyle = "#ffd23f";
  ctx.beginPath();
  ctx.roundRect(cx - 55, 9, 110, 68, 10);
  ctx.fill();
  ctx.fillStyle = "rgba(8,8,16,0.92)";
  ctx.beginPath();
  ctx.roundRect(cx - 52, 12, 104, 62, 8);
  ctx.fill();
  ctx.strokeStyle = low ? `rgba(255,59,48,${pulse})` : "#ffd23f";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.fillStyle = low ? "#ff3b30" : "#ffd23f";
  ctx.font = "bold 46px sans-serif";
  if (low) {
    ctx.shadowColor = "#ff3b30";
    ctx.shadowBlur = 14 * pulse;
  }
  ctx.fillText(String(Math.max(0, Math.ceil(timeLeft))), cx, 60);
  ctx.shadowBlur = 0;
}

// Round pips under the timer: bigger, filled = rounds won, with glow.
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
    ctx.save();
    if (i < p1Rounds) { ctx.shadowColor = "#ff5a2e"; ctx.shadowBlur = 10; }
    ctx.fillStyle = i < p1Rounds ? "#ff5a2e" : "#3a3a48";
    ctx.beginPath();
    ctx.arc(cx - 28 - i * 22, y + 20, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = i < p1Rounds ? "#ffd23f" : "#55555f";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx - 28 - i * 22, y + 20, 9, 0, Math.PI * 2);
    ctx.stroke();
    // P2 pips (right of centre)
    ctx.save();
    if (i < p2Rounds) { ctx.shadowColor = "#38e1ff"; ctx.shadowBlur = 10; }
    ctx.fillStyle = i < p2Rounds ? "#38e1ff" : "#3a3a48";
    ctx.beginPath();
    ctx.arc(cx + 28 + i * 22, y + 20, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = i < p2Rounds ? "#bff6ff" : "#55555f";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx + 28 + i * 22, y + 20, 9, 0, Math.PI * 2);
    ctx.stroke();
  }
}

// Big combo counter on the side of the screen ("HITS x5"), larger than v1,
// with an "ON FIRE" streak label + flames at combo >= 5.
export function drawComboCounter(ctx, side, hits) {
  if (hits < 2) return;
  const { width } = CONFIG;
  const x = side === "left" ? 26 : width - 26;
  const align = side === "left" ? "left" : "right";
  const y = 300;
  const onFire = hits >= 5;
  const now = typeof performance !== "undefined" ? performance.now() : 0;
  ctx.save();
  ctx.textAlign = align;
  ctx.fillStyle = "rgba(8,8,16,0.72)";
  const w = 220;
  const plateH = onFire ? 128 : 96;
  const bx = side === "left" ? x - 8 : x - w + 8;
  ctx.beginPath();
  ctx.roundRect(bx, y - 56, w, plateH, 8);
  ctx.fill();
  ctx.strokeStyle = onFire ? "#ff7a3c" : "#ffd23f";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = "#ffd23f";
  ctx.font = "bold 54px sans-serif";
  ctx.shadowColor = "#ff5a2e";
  ctx.shadowBlur = 14;
  ctx.fillText(`${hits} HITS`, x, y);
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 22px sans-serif";
  ctx.fillText("COMBO", x, y + 30);
  if (onFire) {
    // Flames: three flickering tongues between COMBO and the ON FIRE label
    const fx0 = side === "left" ? x + 8 : x - 8;
    const dir = side === "left" ? 1 : -1;
    for (let i = 0; i < 3; i++) {
      const fh = 13 + 5 * Math.sin(now / 130 + i * 2.1);
      const fxx = fx0 + dir * i * 26;
      ctx.fillStyle = i === 1 ? "#ffd23f" : "#ff7a3c";
      ctx.beginPath();
      ctx.moveTo(fxx - 8, y + 48);
      ctx.quadraticCurveTo(fxx - 4, y + 48 - fh, fxx, y + 44 - fh);
      ctx.quadraticCurveTo(fxx + 4, y + 48 - fh, fxx + 8, y + 48);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = "#ff7a3c";
    ctx.font = "bold 22px sans-serif";
    ctx.shadowColor = "#ff5a2e";
    ctx.shadowBlur = 10;
    ctx.fillText("ON FIRE", x, y + 68);
    ctx.shadowBlur = 0;
  }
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
    "P1: A/D move · W jump · F jab · G kick · H super · T taunt      P2: ←/→ move · ↑ jump · K jab · L kick · ; super · P taunt",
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

  // Super meters below the health bars (glow = fighter's super colour)
  drawSuperMeter(ctx, 90, 68, 300, hud.p1Meter, false, "left", palette(p1).glow);
  drawSuperMeter(ctx, width - 390, 68, 300, hud.p2Meter, true, "right", palette(p2).glow);

  drawTimer(ctx, hud.timeLeft);
  drawRoundPips(ctx, hud.p1Rounds, hud.p2Rounds, hud.round);
  drawComboCounter(ctx, "left", hud.p1Combo);
  drawComboCounter(ctx, "right", hud.p2Combo);
  drawFooter(ctx);
}
