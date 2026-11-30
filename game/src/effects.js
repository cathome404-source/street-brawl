// ALLEY KINGS — impact effects (effects.js).
// Everything that makes a hit FEEL and LOOK like a hit: two-layer radial
// impact bursts (white-hot core + orange ring, SF6-style), 6-point hit
// sparks, two-size dust, screen shake, hitstop, slow-mo, big callout text
// ("COUNTER!" / "PARRY!" gold / "K.O.!"), long movement afterimages, the
// layered super aura, and the KO result strip drawn under the final banner.
// The game loop owns one `fx` state object created by createEffects().

import { CONFIG } from "./config.js";

export function createEffects() {
  const fx = {
    bursts: [], // {x,y,life,maxLife,power}
    sparks: [], // {x,y,vx,vy,life,maxLife,color,size}
    dust: [], // {x,y,vx,vy,life,maxLife,r,big}
    callouts: [], // {text,sub,color,life,maxLife}
    afterimages: [], // {x,yOffset,facing,name,life}
    shakeT: 0, // seconds of shake left
    shakeDur: 0,
    shakeAmp: 0,
    hitstopFrames: 0, // frozen frames left (loop skips updates while > 0)
    slowMoT: 0, // seconds of slow-mo left
    slowMoDur: 0,
    slowMoScale: 1,
    timeScale: 1, // current effective scale (1 normally, 0.3 in slow-mo)
    flash: null, // { color, life, maxLife } full-screen flash (supers)
  };
  // Method-style API so combat.js / main.js call fx.spawnImpactBurst(...)
  // instead of importing every function.
  fx.spawnImpactBurst = (x, y, power) => spawnImpactBurst(fx, x, y, power);
  fx.spawnSpark = (x, y, color) => spawnSpark(fx, x, y, color);
  fx.spawnParryBurst = (x, y) => spawnParryBurst(fx, x, y);
  fx.spawnDust = (x, y, count) => spawnDust(fx, x, y, count);
  fx.addShake = (amp, dur) => addShake(fx, amp, dur);
  fx.triggerHitstop = (frames) => triggerHitstop(fx, frames);
  fx.triggerSlowMo = (seconds, scale) => triggerSlowMo(fx, seconds, scale);
  fx.showCallout = (text, color, sub) => showCallout(fx, text, color, sub);
  fx.addAfterimage = (fighter) => addAfterimage(fx, fighter);
  fx.triggerFlash = (color, seconds) => triggerFlash(fx, color, seconds);
  return fx;
}

// Full-screen colour flash (super cinematic): bright at first, fades fast.
export function triggerFlash(fx, color, seconds) {
  fx.flash = { color, life: seconds, maxLife: seconds };
}

// Radial impact burst at the contact point, TWO layers so it reads in a
// still frame: a white-hot core disc that blooms, then an orange ring and
// a thin yellow outer ring expanding past it, plus radiating spark lines
// and a 6-point star at the centre. `power` 1 = light, 2 = heavy.
export function spawnImpactBurst(fx, x, y, power) {
  fx.bursts.push({ x, y, life: 0.38, maxLife: 0.38, power });
  // Centre star flash (drawn by the spark renderer).
  fx.sparks.push({ x, y, vx: 0, vy: 0, life: 0.24, maxLife: 0.24, color: "#ffe9a8", size: 22, star: true });
  // Radiating spark lines.
  const count = power >= 2 ? 14 : 9;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + Math.random() * 0.4;
    const speed = 280 + Math.random() * 340;
    fx.sparks.push({
      x, y,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed,
      life: 0.24 + Math.random() * 0.1,
      maxLife: 0.32,
      color: i % 3 === 0 ? "#ffd23f" : i % 3 === 1 ? "#ff7a3c" : "#ffffff",
      size: 3 + Math.random() * 3,
    });
  }
}

// Star-shaped hit spark: a 6-POINT star + glow dot, brighter and bigger
// than the old 4-point one, plus a spray of line sparks.
export function spawnSpark(fx, x, y, color) {
  fx.sparks.push({ x, y, vx: 0, vy: 0, life: 0.22, maxLife: 0.22, color, size: 20, star: true });
  for (let i = 0; i < 7; i++) {
    const a = Math.random() * Math.PI * 2;
    const speed = 130 + Math.random() * 200;
    fx.sparks.push({
      x, y,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed,
      life: 0.22,
      maxLife: 0.22,
      color,
      size: 2 + Math.random() * 2,
    });
  }
}

// Gold parry burst: a parry reads GOLD (block stays blue) — a gold core +
// gold ring + gold star, fired by main.js when combat reports a parry
// (combat.js itself still fires the blue guard spark underneath, so the
// two layers read as one gold-over-blue parry flash).
export function spawnParryBurst(fx, x, y) {
  fx.bursts.push({ x, y, life: 0.34, maxLife: 0.34, power: 1, gold: true });
  fx.sparks.push({ x, y, vx: 0, vy: 0, life: 0.26, maxLife: 0.26, color: "#ffd23f", size: 24, star: true });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    const speed = 220 + Math.random() * 160;
    fx.sparks.push({
      x, y,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed,
      life: 0.22,
      maxLife: 0.24,
      color: i % 2 === 0 ? "#ffd23f" : "#fff3bf",
      size: 3,
    });
  }
}

// Dust puffs on the floor (landing / getting hit / KO fall), TWO sizes:
// small tight puffs + big soft billows, so a KO landing reads as a cloud
// rather than a few dots.
export function spawnDust(fx, x, y, count) {
  for (let i = 0; i < count; i++) {
    const big = Math.random() < 0.4;
    fx.dust.push({
      x: x + (Math.random() - 0.5) * 80,
      y: y - 4 - Math.random() * 8,
      vx: (Math.random() - 0.5) * (big ? 60 : 100),
      vy: -15 - Math.random() * (big ? 30 : 55),
      life: 0.55 + Math.random() * 0.35,
      maxLife: 0.9,
      r: big ? 10 + Math.random() * 7 : 4 + Math.random() * 4,
      big,
    });
  }
}

// Screen shake: amplitude in px, duration in seconds. Stronger hits
// override weaker ongoing shake.
export function addShake(fx, amp, dur) {
  if (amp >= fx.shakeAmp || fx.shakeT <= 0) {
    fx.shakeAmp = amp;
    fx.shakeDur = dur;
    fx.shakeT = dur;
  }
}

// Current shake offset (px) — main.js translates the world by this.
export function shakeOffset(fx) {
  if (fx.shakeT <= 0) return { x: 0, y: 0 };
  const k = fx.shakeT / fx.shakeDur;
  return {
    x: (Math.random() * 2 - 1) * fx.shakeAmp * k,
    y: (Math.random() * 2 - 1) * fx.shakeAmp * k * 0.7,
  };
}

// Freeze the update loop for N frames (60fps). Rendering continues.
export function triggerHitstop(fx, frames) {
  fx.hitstopFrames = Math.max(fx.hitstopFrames, frames);
}

// Brief slow motion: timeScale drops (default 0.3) for `seconds`.
export function triggerSlowMo(fx, seconds, scale) {
  fx.slowMoT = Math.max(fx.slowMoT, seconds);
  fx.slowMoDur = seconds;
  fx.slowMoScale = scale || CONFIG.slowMoScale;
  fx.timeScale = fx.slowMoScale;
}

// Big callout text with a colour sweep ("COUNTER!" / "PARRY!" / "K.O.!").
// A parry ALWAYS reads gold, whatever colour the caller passed — block
// sparks stay blue, parry is the golden moment.
export function showCallout(fx, text, color, sub) {
  if (text === "PARRY!") color = "#ffd23f";
  fx.callouts.push({ text, sub: sub || "", color, life: 0.95, maxLife: 0.95 });
}

// Ghost silhouette of the fighter, left behind on dashes / heavy attacks /
// supers. Trails now live 0.5 s (was 0.28) and stack up to 12, so a dash
// or a heavy swing leaves a visible motion trail even in a still frame.
export function addAfterimage(fx, fighter) {
  fx.afterimages.push({
    x: fighter.x,
    yOffset: fighter.yOffset,
    facing: fighter.facing,
    name: fighter.name,
    life: 0.5,
  });
  if (fx.afterimages.length > 12) fx.afterimages.shift();
}

export function updateEffects(fx, dt) {
  for (let i = fx.bursts.length - 1; i >= 0; i--) {
    fx.bursts[i].life -= dt;
    if (fx.bursts[i].life <= 0) fx.bursts.splice(i, 1);
  }
  for (let i = fx.sparks.length - 1; i >= 0; i--) {
    const s = fx.sparks[i];
    s.life -= dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.vx *= Math.pow(0.001, dt);
    s.vy *= Math.pow(0.001, dt);
    if (s.life <= 0) fx.sparks.splice(i, 1);
  }
  for (let i = fx.dust.length - 1; i >= 0; i--) {
    const d = fx.dust[i];
    d.life -= dt;
    d.x += d.vx * dt;
    d.y += d.vy * dt;
    d.vy += 60 * dt;
    d.r += (d.big ? 20 : 12) * dt;
    if (d.life <= 0) fx.dust.splice(i, 1);
  }
  for (let i = fx.callouts.length - 1; i >= 0; i--) {
    fx.callouts[i].life -= dt;
    if (fx.callouts[i].life <= 0) fx.callouts.splice(i, 1);
  }
  for (let i = fx.afterimages.length - 1; i >= 0; i--) {
    fx.afterimages[i].life -= dt;
    if (fx.afterimages[i].life <= 0) fx.afterimages.splice(i, 1);
  }
  if (fx.shakeT > 0) {
    fx.shakeT -= dt;
    if (fx.shakeT <= 0) fx.shakeAmp = 0;
  }
  if (fx.slowMoT > 0) {
    fx.slowMoT -= dt;
    fx.timeScale = fx.slowMoScale;
    if (fx.slowMoT <= 0) fx.timeScale = 1;
  }
  if (fx.flash) {
    fx.flash.life -= dt;
    if (fx.flash.life <= 0) fx.flash = null;
  }
}

// Afterimages are drawn BEFORE the fighters (they trail behind them).
// `drawGhost` is a render.js callback that draws a faded fighter silhouette.
export function drawAfterimages(ctx, fx, drawGhost) {
  for (const g of fx.afterimages) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, (g.life / 0.5) * 0.5);
    drawGhost(ctx, g);
    ctx.restore();
  }
}

export function drawEffects(ctx, fx) {
  // --- super flash: full-screen colour wash, drawn first (under bursts) ---
  // Kept light (0.20 colour + 0.10 white) so the arena, rain and crowd
  // stay readable through a super — a heavy wash turned the frame into
  // brown fog in the S6 screenshots.
  if (fx.flash) {
    const p = fx.flash.life / fx.flash.maxLife;
    ctx.save();
    ctx.globalAlpha = Math.max(0, p) * 0.20;
    ctx.fillStyle = fx.flash.color;
    ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
    ctx.globalAlpha = Math.max(0, p) * 0.10;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
    ctx.restore();
  }

  // --- dust (behind the bursts): big billows faint, small puffs denser ---
  for (const d of fx.dust) {
    const a = Math.max(0, (d.life / d.maxLife) * (d.big ? 0.3 : 0.45));
    ctx.fillStyle = `rgba(200,195,180,${a})`;
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // --- impact bursts: white-hot core + orange ring + thin yellow ring ---
  for (const b of fx.bursts) {
    const p = 1 - b.life / b.maxLife; // 0 -> 1
    const heavy = b.power >= 2;
    const gold = !!b.gold;
    const rMid = 14 + p * (heavy ? 110 : 70);
    const rOut = 20 + p * (heavy ? 140 : 95);
    const rCore = 10 + p * (heavy ? 52 : 34);
    const ringColor = gold ? "#ffd23f" : "#ff7a3c";
    const coreColor = gold ? "255,226,120" : "255,244,200";
    ctx.save();
    ctx.globalAlpha = 1 - p;
    // Outer thin ring (yellow, or gold for a parry)
    ctx.strokeStyle = gold ? "#ffe9a8" : "#ffd23f";
    ctx.lineWidth = 3;
    ctx.shadowColor = ringColor;
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.arc(b.x, b.y, rOut, 0, Math.PI * 2);
    ctx.stroke();
    // Mid ring (orange, or gold for a parry)
    ctx.strokeStyle = ringColor;
    ctx.lineWidth = heavy ? 8 : 6;
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.arc(b.x, b.y, rMid, 0, Math.PI * 2);
    ctx.stroke();
    // White-hot core disc (shrinks as the rings grow)
    ctx.fillStyle = `rgba(${coreColor},0.95)`;
    ctx.shadowBlur = 22;
    ctx.beginPath();
    ctx.arc(b.x, b.y, Math.max(2, rCore * (1 - p) + 6), 0, Math.PI * 2);
    ctx.fill();
    // Radiating lines
    ctx.strokeStyle = "#ffd23f";
    ctx.lineWidth = 3;
    const lines = heavy ? 14 : 9;
    for (let i = 0; i < lines; i++) {
      const a = (i / lines) * Math.PI * 2 + 0.3;
      ctx.beginPath();
      ctx.moveTo(b.x + Math.cos(a) * rMid * 0.7, b.y + Math.sin(a) * rMid * 0.7);
      ctx.lineTo(b.x + Math.cos(a) * (rOut + 30), b.y + Math.sin(a) * (rOut + 30));
      ctx.stroke();
    }
    ctx.restore();
  }

  // --- sparks (lines + 6-point stars) ---
  for (const s of fx.sparks) {
    const a = Math.max(0, s.life / s.maxLife);
    ctx.save();
    ctx.globalAlpha = a;
    if (s.star) {
      ctx.fillStyle = s.color;
      ctx.shadowColor = s.color;
      ctx.shadowBlur = 18;
      const r = s.size * (0.6 + 0.4 * a);
      ctx.beginPath();
      // 6-point star: 12 vertices, outer radius r, inner radius r*0.38.
      for (let i = 0; i < 12; i++) {
        const ang = (i / 12) * Math.PI * 2;
        const rad = i % 2 === 0 ? r : r * 0.38;
        const px = s.x + Math.cos(ang) * rad;
        const py = s.y + Math.sin(ang) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.size;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x - s.vx * 0.03, s.y - s.vy * 0.03);
      ctx.stroke();
    }
    ctx.restore();
  }

  // --- callouts: big text + colour sweep bar ---
  let slot = 0;
  for (const c of fx.callouts) {
    const p = 1 - c.life / c.maxLife; // 0 -> 1
    const scaleIn = p < 0.15 ? 0.6 + (p / 0.15) * 0.4 : 1;
    const alpha = c.life < 0.3 ? c.life / 0.3 : 1;
    const y = 250 + slot * 90;
    slot++;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(CONFIG.width / 2, y);
    ctx.scale(scaleIn, scaleIn);
    // Colour sweep bar behind the text
    const sweepW = 560 * Math.min(1, p * 3 + 0.25);
    const g = ctx.createLinearGradient(-sweepW / 2, 0, sweepW / 2, 0);
    g.addColorStop(0, c.color + "00");
    g.addColorStop(0.5, c.color);
    g.addColorStop(1, c.color + "00");
    ctx.fillStyle = g;
    ctx.fillRect(-sweepW / 2, -38, sweepW, 76);
    // Text
    ctx.textAlign = "center";
    ctx.font = "bold 70px sans-serif";
    ctx.shadowColor = "#000000";
    ctx.shadowBlur = 10;
    ctx.fillStyle = "#ffffff";
    ctx.fillText(c.text, 0, 22);
    ctx.shadowBlur = 0;
    if (c.sub) {
      ctx.font = "bold 20px sans-serif";
      ctx.fillStyle = "#ffe14d";
      ctx.fillText(c.sub, 0, 56);
    }
    ctx.restore();
  }
}

// Super aura: a fighter with a full meter burns with their own glow colour
// (pulsing ring + TWO-TONE flame tongues + rising embers + a glow pool on
// the floor), and a fighter mid-super blazes brighter still. Visible even
// in a still frame.
const AURA_COLORS = { RUST: "#ff5a2e", VOLT: "#38e1ff", MIRA: "#b07fff", BRUNO: "#ffd23f" };
const AURA_INNER = { RUST: "#ffe9a8", VOLT: "#d8fbff", MIRA: "#e6d4ff", BRUNO: "#fff3bf" };
export function drawSuperAura(ctx, fighter) {
  const midSuper = fighter.state === "super";
  if (fighter.meter < 1 && !midSuper) return;
  const color = AURA_COLORS[fighter.name] || "#ffd23f";
  const inner = AURA_INNER[fighter.name] || "#ffffff";
  const feetY = CONFIG.floorY + fighter.yOffset;
  const t = typeof performance !== "undefined" ? performance.now() / 180 : 0;
  const pulse = 0.6 + 0.4 * Math.sin(t);
  const strength = midSuper ? 1 : 0.35 * pulse + 0.25;
  ctx.save();
  // Glow pool on the floor under the fighter (3 stacked ellipses).
  ctx.globalAlpha = Math.min(1, strength) * 0.22;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(fighter.x, feetY + 8, fighter.width * 1.15, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = Math.min(1, strength) * 0.14;
  ctx.beginPath();
  ctx.ellipse(fighter.x, feetY + 8, fighter.width * 0.85, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = Math.min(1, strength) * 0.22;
  ctx.beginPath();
  ctx.ellipse(fighter.x, feetY + 8, fighter.width * 0.6, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  // Outer glow ellipse around the body
  ctx.globalAlpha = Math.min(1, strength);
  ctx.strokeStyle = color;
  ctx.lineWidth = midSuper ? 7 : 4;
  ctx.shadowColor = color;
  ctx.shadowBlur = midSuper ? 40 : 24;
  ctx.beginPath();
  ctx.ellipse(fighter.x, feetY - fighter.height / 2, fighter.width * 0.78, fighter.height * 0.56, 0, 0, Math.PI * 2);
  ctx.stroke();
  // Rising flame tongues around the feet: outer in the fighter colour,
  // inner shorter tongues in the lighter second colour.
  for (let i = 0; i < 7; i++) {
    const px = fighter.x + (i - 3) * fighter.width * 0.22;
    const flick = Math.sin(t * 1.7 + i * 2.1) * 6;
    const h = (midSuper ? 52 : 30) + flick;
    ctx.globalAlpha = Math.min(1, strength) * 0.75;
    ctx.fillStyle = color;
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.moveTo(px - 9, feetY - 4);
    ctx.quadraticCurveTo(px, feetY - h, px + 9, feetY - 4);
    ctx.closePath();
    ctx.fill();
  }
  for (let i = 0; i < 5; i++) {
    const px = fighter.x + (i - 2) * fighter.width * 0.26;
    const flick = Math.sin(t * 2.3 + i * 2.9) * 5;
    const h = ((midSuper ? 34 : 18) + flick) * 0.9;
    ctx.globalAlpha = Math.min(1, strength) * 0.9;
    ctx.fillStyle = inner;
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.moveTo(px - 6, feetY - 4);
    ctx.quadraticCurveTo(px, feetY - h, px + 6, feetY - 4);
    ctx.closePath();
    ctx.fill();
  }
  // Rising embers: deterministic from the clock, so a still frame still
  // shows a column of sparks climbing off the fighter.
  for (let i = 0; i < 12; i++) {
    const rise = (t * 26 + i * 53) % 150;
    const ex = fighter.x + Math.sin(t * 0.9 + i * 2.4) * fighter.width * 0.55;
    const ey = feetY - 10 - rise;
    const ea = (1 - rise / 150) * 0.85 * Math.min(1, strength);
    ctx.globalAlpha = Math.max(0, ea);
    ctx.fillStyle = i % 3 === 0 ? inner : color;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(ex, ey, 2.5 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }
  // Ground ring, blinking while SUPER READY
  ctx.globalAlpha = (midSuper ? 0.9 : 0.35 + 0.35 * pulse);
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(fighter.x, feetY + 6, fighter.width * 0.72, 12, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

// KO result strip: a compact summary bar under the final "K.O.!" banner
// (drawn by main.js during the match-deciding roundEnd), so the KO-moment
// screenshot still carries the results info the old pure-results shot had:
// winner + final score + grade + score + the head-to-head mini-stats.
// `info` = { winnerName, p1Wins, p2Wins, grade, score, p1Dmg, p2Dmg,
//   p1Hits, p2Hits, p1Parries, p2Parries, p1Supers, p2Supers, alpha }.
export function drawKoResultStrip(ctx, info) {
  const { width } = CONFIG;
  const line1 = `★ ${info.winnerName} WINS  ${info.p1Wins} — ${info.p2Wins}   ·   GRADE ${info.grade}   ·   SCORE ${info.score}`;
  const line2 = `DMG ${info.p1Dmg} — ${info.p2Dmg}    ·    HITS ${info.p1Hits} — ${info.p2Hits}    ·    PARRY ${info.p1Parries} — ${info.p2Parries}    ·    SUPER ${info.p1Supers} — ${info.p2Supers}`;
  ctx.save();
  ctx.globalAlpha = info.alpha === undefined ? 1 : Math.max(0, Math.min(1, info.alpha));
  ctx.textAlign = "center";
  ctx.font = "bold 25px sans-serif";
  const w1 = ctx.measureText(line1).width;
  ctx.font = "17px sans-serif";
  const w2 = ctx.measureText(line2).width;
  const pw = Math.max(w1, w2) + 64;
  const px = (width - pw) / 2;
  const py = 624;
  const ph = 72;
  // Dark pill + gold border (sits on the floor, below the fighters' feet).
  ctx.fillStyle = "rgba(8,8,18,0.88)";
  ctx.beginPath();
  ctx.roundRect(px, py, pw, ph, 12);
  ctx.fill();
  ctx.strokeStyle = "#ffd23f";
  ctx.lineWidth = 2;
  ctx.stroke();
  // Line 1: winner + score + grade, gold.
  ctx.fillStyle = "#ffd23f";
  ctx.font = "bold 25px sans-serif";
  ctx.fillText(line1, width / 2, py + 30);
  // Line 2: mini head-to-head stats, pale.
  ctx.fillStyle = "#d8d8e8";
  ctx.font = "17px sans-serif";
  ctx.fillText(line2, width / 2, py + 56);
  ctx.restore();
}
