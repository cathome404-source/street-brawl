
import { CONFIG } from "./config.js";
import { attackPhase, FIGHTER_DEFS } from "./fighter.js";
import { solvePose, drawFigure, figureProps, VISUAL_SCALE } from "./figure.js";
import { drawSuperAura } from "./effects.js";

const PALETTES = {
  RAKA: {
    main: "#b91c1c", dark: "#6d0f0f", light: "#ff7a3c", accent: "#ffd23f",
    skin: "#c98d5f", pants: "#b91c1c", glow: "#ff7a1a",
    hair: "#1a0f08", extra: "#f5f0e6",
  },
  BIMA: {
    main: "#0e7a6e", dark: "#07332f", light: "#5ee6d2", accent: "#ffd23f",
    skin: "#c98d5f", pants: "#10241f", glow: "#2dd4bf",
    hair: "#1a0f08", extra: "#d4a017",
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
  return PALETTES[fighter.name] || PALETTES.RAKA;
}

function drawFace(ctx, name, pal, cx, cy, r, mood) {
  const ko = mood === "ko";
  const hit = mood === "hit";
  ctx.save();
  ctx.translate(cx, cy);

  if (name === "MIRA") {
    ctx.fillStyle = pal.hair;
    ctx.beginPath();
    ctx.moveTo(-r * 0.7, -r * 0.5);
    ctx.quadraticCurveTo(-r * 1.9, -r * 0.2, -r * 1.7, r * 1.1);
    ctx.quadraticCurveTo(-r * 1.5, r * 1.5, -r * 1.1, r * 1.0);
    ctx.quadraticCurveTo(-r * 1.0, r * 0.1, -r * 0.7, -r * 0.1);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = pal.accent;
    ctx.fillRect(-r * 1.05, -r * 0.42, r * 0.22, r * 0.16);
  } else if (name === "BIMA") {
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
  } else if (name === "RAKA") {
    ctx.fillStyle = pal.hair;
    ctx.beginPath();
    ctx.moveTo(-r * 0.95, -r * 0.4);
    ctx.quadraticCurveTo(-r * 1.05, -r * 0.9, -r * 0.5, -r * 0.95);
    ctx.lineTo(-r * 0.55, -r * 0.45);
    ctx.closePath();
    ctx.fill();
  }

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
  ctx.fillStyle = pal.skin;
  ctx.beginPath();
  ctx.arc(-r * 0.82, r * 0.05, r * 0.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,0.45)";
  ctx.lineWidth = Math.max(1.5, r * 0.07);
  ctx.beginPath();
  ctx.moveTo(r * 0.55, -r * 0.08);
  ctx.lineTo(r * 0.86, r * 0.22);
  ctx.lineTo(r * 0.58, r * 0.3);
  ctx.stroke();

  const eyeY = -r * 0.12;
  const drawEye = (ex, ew, eh) => {
    if (ko) {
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
      ctx.strokeStyle = "#1a0f08";
      ctx.lineWidth = Math.max(2, r * 0.08);
      ctx.beginPath();
      ctx.moveTo(ex - ew, eyeY - eh);
      ctx.lineTo(ex + ew * 0.4, eyeY);
      ctx.lineTo(ex - ew, eyeY + eh);
      ctx.stroke();
      return;
    }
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
    ctx.strokeStyle = "#14100c";
    ctx.lineWidth = Math.max(1.5, r * 0.07);
    ctx.beginPath();
    ctx.moveTo(ex - ew, eyeY);
    ctx.quadraticCurveTo(ex, eyeY - eh * 1.6, ex + ew, eyeY);
    ctx.stroke();
  };
  drawEye(r * 0.38, r * 0.27, r * 0.14);
  drawEye(-r * 0.18, r * 0.2, r * 0.12);

  const brow = (bx, by, len, ang, thick) => {
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(ang);
    ctx.fillStyle = name === "BRUNO" ? pal.hair : "#1a0f08";
    ctx.fillRect(-len / 2, -thick / 2, len, thick);
    ctx.restore();
  };
  if (name === "BRUNO") {
    for (let k = 0; k < 3; k++) {
      brow(r * 0.38, eyeY - r * 0.34 - k * r * 0.05, r * 0.56, -0.28, r * 0.1);
      brow(-r * 0.18, eyeY - r * 0.32 - k * r * 0.05, r * 0.42, -0.22, r * 0.1);
    }
  } else {
    brow(r * 0.38, eyeY - r * 0.3, r * 0.52, -0.32, r * 0.12);
    brow(-r * 0.18, eyeY - r * 0.28, r * 0.38, -0.24, r * 0.11);
  }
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

  if (name === "MIRA") {
    ctx.fillStyle = "#2a1150";
    ctx.beginPath();
    ctx.moveTo(-r * 0.78, r * 0.18);
    ctx.lineTo(r * 0.8, r * 0.12);
    ctx.quadraticCurveTo(r * 0.85, r * 0.55, r * 0.4, r * 0.88);
    ctx.quadraticCurveTo(0, r * 0.95, -r * 0.42, r * 0.86);
    ctx.quadraticCurveTo(-r * 0.85, r * 0.55, -r * 0.78, r * 0.18);
    ctx.closePath();
    ctx.fill();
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
    ctx.fillStyle = pal.hair;
    ctx.beginPath();
    ctx.moveTo(-r * 0.8, r * 0.3);
    ctx.lineTo(r * 0.78, r * 0.26);
    ctx.quadraticCurveTo(r * 0.85, r * 0.6, r * 0.45, r * 0.92);
    ctx.quadraticCurveTo(0, r * 1.02, -r * 0.45, r * 0.9);
    ctx.quadraticCurveTo(-r * 0.85, r * 0.58, -r * 0.8, r * 0.3);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.14)";
    ctx.lineWidth = Math.max(1, r * 0.04);
    for (let k = 0; k < 5; k++) {
      const bx = -r * 0.5 + k * r * 0.26;
      ctx.beginPath();
      ctx.moveTo(bx, r * 0.5);
      ctx.lineTo(bx + r * 0.04, r * 0.78);
      ctx.stroke();
    }
    ctx.fillStyle = pal.hair;
    ctx.beginPath();
    ctx.ellipse(r * 0.42, r * 0.42, r * 0.3, r * 0.11, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#0c0805";
    ctx.lineWidth = Math.max(1.5, r * 0.06);
    ctx.beginPath();
    ctx.moveTo(r * 0.22, r * 0.58);
    ctx.lineTo(r * 0.62, r * 0.56);
    ctx.stroke();
  } else if (name === "RAKA") {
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
    ctx.strokeStyle = "rgba(0,0,0,0.6)";
    ctx.lineWidth = Math.max(1.5, r * 0.07);
    ctx.beginPath();
    ctx.moveTo(r * 0.1, r * 0.56);
    ctx.quadraticCurveTo(r * 0.4, r * 0.62, r * 0.66, r * 0.44);
    ctx.stroke();
  }

  if (name === "RAKA") {
    ctx.fillStyle = pal.hair;
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.5, r * 0.9, r * 0.42, 0, Math.PI, 0);
    ctx.fill();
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
  } else if (name === "BIMA") {
    ctx.fillStyle = "#c8102e";
    ctx.beginPath();
    ctx.moveTo(-r * 0.82, -r * 0.5);
    ctx.lineTo(-r * 1.12, r * 0.05);
    ctx.lineTo(-r * 0.98, r * 0.12);
    ctx.lineTo(-r * 0.68, -r * 0.42);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-r * 0.86, -r * 0.46);
    ctx.lineTo(-r * 1.02, -r * 0.02);
    ctx.lineTo(-r * 0.9, r * 0.04);
    ctx.lineTo(-r * 0.72, -r * 0.38);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#c8102e";
    ctx.fillRect(-r * 0.88, -r * 0.62, r * 1.76, r * 0.26);
    ctx.fillStyle = pal.accent;
    ctx.fillRect(-r * 0.88, -r * 0.4, r * 1.76, r * 0.05);
    ctx.fillStyle = pal.extra;
    ctx.beginPath();
    ctx.arc(-r * 0.82, -r * 0.49, r * 0.17, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.5)";
    ctx.lineWidth = Math.max(1, r * 0.04);
    ctx.stroke();
  } else if (name === "BRUNO") {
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


export function drawFighter(ctx, fighter, t, o) {
  o = o || {};
  const { floorY } = CONFIG;
  const pal = palette(fighter);
  const H = fighter.height;
  const W = fighter.width;
  const feetY = o.feetY != null ? o.feetY : floorY + fighter.yOffset;
  const st = o.pose || fighter.state || "idle";
  const pr = figureProps(fighter.name);
  const mood = st === "ko" ? "ko" : st === "hit" ? "hit" : st === "taunt" ? "taunt" : st === "super" ? "super" : "idle";

  // KO: jatuh menjauhi penyerang, tapi ke arah tengah kalau dekat tepi layar.
  let fallFlip = false;
  if (st === "ko") {
    if (fighter.facing === 1 && fighter.x < 340) fallFlip = true;
    if (fighter.facing === -1 && fighter.x > CONFIG.width - 340) fallFlip = true;
  }

  if (!o.noShadow) {
    const spanVisual = pr.shoulderSpan * VISUAL_SCALE;
    ctx.fillStyle = "rgba(0,0,0,0.5)";
    ctx.beginPath();
    if (st === "ko") ctx.ellipse(fighter.x - fighter.facing * 100, floorY + 8, H * 0.45, 10, 0, 0, Math.PI * 2);
    else ctx.ellipse(fighter.x, floorY + 8, spanVisual * 0.35 * (fighter.grounded ? 1 : 0.6), 9, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  drawSuperAura(ctx, fighter, VISUAL_SCALE);

  // squash 12% saat mendarat (landT 0,28 dtk, visual-only)
  const sq = (fighter.landT || 0) > 0 ? Math.sin(((fighter.landT || 0) / 0.28) * Math.PI) * 0.12 : 0;
  const pose = solvePose(fighter, t, { pose: o.pose, fallFlip });
  ctx.save();
  ctx.translate(fighter.x, feetY);
  ctx.scale(fighter.facing * (o.scale || 1) * VISUAL_SCALE * (1 + sq), (o.scale || 1) * VISUAL_SCALE * (1 - sq));
  drawFigure(ctx, pose, pal, drawFace, { mood });
  ctx.restore();

  // Hit: kilat putih penutup torso DIHAPUS. Ganti rim light + burst bintang
  // 4 titik HANYA di titik kontak (tepi depan attack box).
  if (fighter.hitFlashT > 0) {
    const a = Math.min(1, (fighter.hitFlashT || 0) / 0.22);
    const rx = fighter.x + fighter.facing * (pr.shoulderSpan * 0.5 * VISUAL_SCALE * 0.9);
    ctx.save();
    ctx.globalAlpha = a * 0.9;
    ctx.strokeStyle = "#fff3bf";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(rx, feetY - H * VISUAL_SCALE * 0.85);
    ctx.lineTo(rx, feetY - H * VISUAL_SCALE * 0.45);
    ctx.stroke();
    const bx = fighter.x + fighter.facing * (W / 2 + 12);
    const by = feetY - H * VISUAL_SCALE * 0.62;
    ctx.fillStyle = "#ffe9a8";
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const rad = i % 2 === 0 ? 14 : 5;
      const px = bx + Math.cos(ang) * rad;
      const py = by + Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Kilat block: arc biru DI DEPAN lengan bawah, bukan di tengah badan.
  if (fighter.blockFlashT > 0) {
    const a = Math.min(0.85, ((fighter.blockFlashT || 0) / 0.25) * 0.85);
    const gx = fighter.x + fighter.facing * (pr.shoulderSpan * 0.5 * VISUAL_SCALE + 16);
    const gy = feetY - H * VISUAL_SCALE * 0.72;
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

  if (fighter.state !== "super" && !o.noLabel) {
    ctx.font = "bold 19px sans-serif";
    ctx.textAlign = "center";
    const lw = ctx.measureText(fighter.name).width + 18;
    const ly = feetY - H * VISUAL_SCALE - 16;
    ctx.fillStyle = "rgba(8,8,16,0.68)";
    ctx.beginPath();
    ctx.roundRect(fighter.x - lw / 2, ly - 20, lw, 26, 7);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.shadowColor = "rgba(0,0,0,0.8)";
    ctx.shadowBlur = 4;
    ctx.fillText(fighter.name, fighter.x, ly);
    ctx.shadowBlur = 0;
  }
}

const FIGHTER_VISUALS = {
  RAKA: { shoulder: 1.06, head: 1.0 },
  BIMA: { shoulder: 0.82, head: 0.94 },
  MIRA: { shoulder: 0.9, head: 0.94 },
  BRUNO: { shoulder: 1.18, head: 1.06 },
};

export function drawFighterGhost(ctx, g) {
  // Siluet datar dari POSE YANG SAMA (super), satu warna glow, alpha diatur
  // pemanggil (drawAfterimages). Dijamin cocok dengan figur baru.
  const pal = PALETTES[g.name] || PALETTES.RAKA;
  const def = FIGHTER_DEFS[g.name];
  const feetY = CONFIG.floorY + (g.yOffset || 0);
  const fake = {
    name: g.name, def, height: def.height, width: def.width,
    x: g.x, yOffset: g.yOffset || 0, facing: g.facing,
    state: "super", stateT: 0.35, grounded: true, moving: false,
    walkPhase: 0, walkAmp: 0, vy: 0, landT: 0, koT: 0,
    hitFlashT: 0, blockFlashT: 0, stunT: 0, superT: 0.3, superLunge: 0,
    attack: null,
  };
  const pose = solvePose(fake, 0, {});
  ctx.save();
  ctx.translate(g.x, feetY);
  ctx.scale(g.facing * VISUAL_SCALE, VISUAL_SCALE);
  drawFigure(ctx, pose, pal, null, { flat: pal.glow });
  ctx.restore();
}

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
  ctx.fillStyle = pal.glow;
  ctx.globalAlpha = 0.25;
  ctx.fillRect(x + size - size * 0.06, y, size * 0.06, size);
  ctx.globalAlpha = 1;
  const cx = x + size / 2;
  const cy = y + size * 0.58;
  ctx.fillStyle = pal.skin;
  ctx.fillRect(cx - size * 0.09, cy - size * 0.02, size * 0.18, size * 0.16);
  ctx.fillStyle = name === "RAKA" ? pal.skin : pal.main;
  ctx.beginPath();
  ctx.ellipse(cx, cy + size * 0.36, size * 0.5, size * 0.28, 0, Math.PI, 0);
  ctx.fill();
  if (name === "RAKA") {
    ctx.fillStyle = "rgba(0,0,0,0.30)";
    ctx.beginPath();
    ctx.ellipse(cx - size * 0.14, cy + size * 0.22, size * 0.1, size * 0.05, 0.1, 0, Math.PI * 2);
    ctx.ellipse(cx + size * 0.14, cy + size * 0.22, size * 0.1, size * 0.05, -0.1, 0, Math.PI * 2);
    ctx.fill();
  } else if (name === "BIMA") {
    ctx.fillStyle = pal.dark;
    ctx.beginPath();
    ctx.ellipse(cx - size * 0.16, cy + size * 0.12, size * 0.2, size * 0.09, -0.3, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = pal.accent;
    ctx.beginPath();
    ctx.moveTo(cx + size * 0.08, cy + size * 0.16);
    ctx.lineTo(cx + size * 0.15, cy + size * 0.24);
    ctx.lineTo(cx + size * 0.08, cy + size * 0.32);
    ctx.lineTo(cx + size * 0.01, cy + size * 0.24);
    ctx.closePath();
    ctx.fill();
  } else if (name === "MIRA") {
    ctx.fillStyle = pal.extra;
    ctx.fillRect(cx - size * 0.4, cy + size * 0.16, size * 0.8, size * 0.045);
    ctx.fillRect(cx - size * 0.4, cy + size * 0.26, size * 0.8, size * 0.045);
  } else {
    ctx.fillStyle = "#2e2a1e";
    ctx.fillRect(cx - size * 0.34, cy + size * 0.1, size * 0.14, size * 0.26);
    ctx.fillRect(cx + size * 0.2, cy + size * 0.1, size * 0.14, size * 0.26);
  }
  drawFace(ctx, name, pal, cx, cy - size * 0.06, size * 0.26, "idle");
  ctx.restore();
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, size - 2, size - 2);
}


export function drawHealthBar(ctx, x, y, w, h, frac, chipFrac, flip) {
  ctx.fillStyle = "#ffd23f";
  ctx.fillRect(x - 5, y - 5, w + 10, h + 10);
  ctx.fillStyle = "#101016";
  ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
  ctx.fillStyle = "#4a0d0d";
  ctx.fillRect(x, y, w, h);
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
  const fillW = Math.max(0, w * frac);
  const g = ctx.createLinearGradient(x, y, x + w, y);
  g.addColorStop(0, "#ffe14d");
  g.addColorStop(0.7, "#ffb02e");
  g.addColorStop(1, "#ff3b30");
  ctx.fillStyle = g;
  if (flip) ctx.fillRect(x + w - fillW, y, fillW, h);
  else ctx.fillRect(x, y, fillW, h);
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
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  for (let i = 1; i < 10; i++) ctx.fillRect(x + (w * i) / 10, y, 1, h);
  ctx.fillStyle = "rgba(255,255,255,0.28)";
  ctx.fillRect(x, y, w, 3);
  ctx.strokeStyle = "#000000";
  ctx.lineWidth = 2;
  ctx.strokeRect(x - 3, y - 3, w + 6, h + 6);
}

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
      ctx.fillStyle = "rgba(255,255,255,0.35)";
      ctx.fillRect(sx, y, segW * Math.min(1, filled), 3);
    }
  }
  if (full) {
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

export function drawRoundPips(ctx, p1Rounds, p2Rounds, round) {
  const { width } = CONFIG;
  const cx = width / 2;
  const y = 88;
  ctx.font = "bold 13px sans-serif";
  ctx.textAlign = "center";
  ctx.fillStyle = "#c8c8d8";
  ctx.fillText(`ROUND ${round}`, cx, y + 4);
  for (let i = 0; i < 2; i++) {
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

export function drawRoundBanner(ctx, rounds) {
  const b = rounds.banner;
  if (!b) return;
  const p = 1 - b.life / b.maxLife; 
  const scaleIn = p < 0.15 ? 0.6 + (p / 0.15) * 0.4 : 1;
  const alpha = b.life < 0.3 ? b.life / 0.3 : 1;
  const { width } = CONFIG;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(width / 2, 228); 
  ctx.scale(scaleIn, scaleIn);
  const sweepW = Math.min(1000, 160 + b.text.length * 78) * Math.min(1, p * 3 + 0.25);
  const g = ctx.createLinearGradient(-sweepW / 2, 0, sweepW / 2, 0);
  g.addColorStop(0, b.color + "00");
  g.addColorStop(0.5, b.color);
  g.addColorStop(1, b.color + "00");
  ctx.fillStyle = g;
  ctx.fillRect(-sweepW / 2, -62, sweepW, 132);
  ctx.textAlign = "center";
  ctx.font = "bold 104px sans-serif";
  ctx.shadowColor = "#000000";
  ctx.shadowBlur = 16;
  ctx.fillStyle = "#ffffff";
  ctx.fillText(b.text, 0, 36);
  ctx.shadowBlur = 0;
  if (b.sub) {
    ctx.font = "bold 26px sans-serif";
    ctx.fillStyle = "#ffe14d";
    ctx.fillText(b.sub, 0, 58);
  }
  ctx.restore();
}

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

export function drawHUD(ctx, p1, p2, hud) {
  const { width } = CONFIG;

  drawFighterBust(ctx, p1, 16, 12, 62);
  drawFighterBust(ctx, p2, width - 78, 12, 62);

  ctx.font = "bold 20px sans-serif";
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "left";
  ctx.fillText(p1.name, 90, 30);
  ctx.textAlign = "right";
  ctx.fillText(p2.name, width - 90, 30);

  drawHealthBar(ctx, 90, 36, 470, 22, p1.hp / p1.maxHp, hud.p1Chip, false);
  drawHealthBar(ctx, width - 560, 36, 470, 22, p2.hp / p2.maxHp, hud.p2Chip, true);

  drawSuperMeter(ctx, 90, 68, 300, hud.p1Meter, false, "left", palette(p1).glow);
  drawSuperMeter(ctx, width - 390, 68, 300, hud.p2Meter, true, "right", palette(p2).glow);

  drawTimer(ctx, hud.timeLeft);
  drawRoundPips(ctx, hud.p1Rounds, hud.p2Rounds, hud.round);
  drawComboCounter(ctx, "left", hud.p1Combo);
  drawComboCounter(ctx, "right", hud.p2Combo);
  drawFooter(ctx);
}
