// ALLEY KINGS — impact effects (effects.js).
// Everything that makes a hit FEEL and LOOK like a hit: radial impact
// bursts (SF6-style), hit sparks, dust, screen shake, hitstop, slow-mo,
// big callout text ("COUNTER!" / "PARRY!" / "K.O.!"), movement afterimages
// and the super-aura glow placeholder (meter/super land in session 5).
// The game loop owns one `fx` state object created by createEffects().

import { CONFIG } from "./config.js";

export function createEffects() {
  const fx = {
    bursts: [], // {x,y,life,maxLife,power}
    sparks: [], // {x,y,vx,vy,life,maxLife,color,size}
    dust: [], // {x,y,vx,vy,life,maxLife,r}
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

// Radial impact burst at the contact point: expanding rings + radiating
// spark lines, orange/yellow like an SF6 hit. `power` 1 = light, 2 = heavy.
export function spawnImpactBurst(fx, x, y, power) {
  fx.bursts.push({ x, y, life: 0.28, maxLife: 0.28, power });
  // Radiating spark lines.
  const count = power >= 2 ? 12 : 7;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + Math.random() * 0.4;
    const speed = 260 + Math.random() * 320;
    fx.sparks.push({
      x, y,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed,
      life: 0.22 + Math.random() * 0.1,
      maxLife: 0.3,
      color: i % 3 === 0 ? "#ffd23f" : i % 3 === 1 ? "#ff7a3c" : "#ffffff",
      size: 3 + Math.random() * 3,
    });
  }
}

// Star-shaped hit spark (4-point star + glow dot).
export function spawnSpark(fx, x, y, color) {
  fx.sparks.push({ x, y, vx: 0, vy: 0, life: 0.18, maxLife: 0.18, color, size: 16, star: true });
  for (let i = 0; i < 5; i++) {
    const a = Math.random() * Math.PI * 2;
    const speed = 120 + Math.random() * 180;
    fx.sparks.push({
      x, y,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed,
      life: 0.2,
      maxLife: 0.2,
      color,
      size: 2 + Math.random() * 2,
    });
  }
}

// Dust puffs on the floor (landing / getting hit / KO fall).
export function spawnDust(fx, x, y, count) {
  for (let i = 0; i < count; i++) {
    fx.dust.push({
      x: x + (Math.random() - 0.5) * 70,
      y: y - 4 - Math.random() * 8,
      vx: (Math.random() - 0.5) * 90,
      vy: -20 - Math.random() * 50,
      life: 0.5 + Math.random() * 0.3,
      maxLife: 0.8,
      r: 5 + Math.random() * 8,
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

// Big callout text with a colour sweep ("COUNTER!", "PARRY!", "K.O.!").
export function showCallout(fx, text, color, sub) {
  fx.callouts.push({ text, sub: sub || "", color, life: 0.95, maxLife: 0.95 });
}

// Ghost silhouette of the fighter, left behind on dashes / heavy attacks.
export function addAfterimage(fx, fighter) {
  fx.afterimages.push({
    x: fighter.x,
    yOffset: fighter.yOffset,
    facing: fighter.facing,
    name: fighter.name,
    life: 0.28,
  });
  if (fx.afterimages.length > 8) fx.afterimages.shift();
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
    d.r += 14 * dt;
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
    ctx.globalAlpha = Math.max(0, (g.life / 0.28) * 0.45);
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

  // --- dust (behind the bursts) ---
  for (const d of fx.dust) {
    const a = Math.max(0, (d.life / d.maxLife) * 0.4);
    ctx.fillStyle = `rgba(200,195,180,${a})`;
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // --- impact bursts: expanding ring + radiating lines ---
  for (const b of fx.bursts) {
    const p = 1 - b.life / b.maxLife; // 0 -> 1
    const r = 12 + p * (b.power >= 2 ? 90 : 55);
    ctx.save();
    ctx.globalAlpha = 1 - p;
    // Outer ring
    ctx.strokeStyle = b.power >= 2 ? "#ff7a3c" : "#ffd23f";
    ctx.lineWidth = b.power >= 2 ? 7 : 5;
    ctx.shadowColor = "#ff5a2e";
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.arc(b.x, b.y, r, 0, Math.PI * 2);
    ctx.stroke();
    // Inner flash disc
    ctx.fillStyle = "rgba(255,240,180,0.9)";
    ctx.beginPath();
    ctx.arc(b.x, b.y, Math.max(2, r * (1 - p) * 0.55), 0, Math.PI * 2);
    ctx.fill();
    // Radiating lines
    ctx.strokeStyle = "#ffd23f";
    ctx.lineWidth = 3;
    const lines = b.power >= 2 ? 10 : 6;
    for (let i = 0; i < lines; i++) {
      const a = (i / lines) * Math.PI * 2 + 0.3;
      ctx.beginPath();
      ctx.moveTo(b.x + Math.cos(a) * r * 0.7, b.y + Math.sin(a) * r * 0.7);
      ctx.lineTo(b.x + Math.cos(a) * (r + 26), b.y + Math.sin(a) * (r + 26));
      ctx.stroke();
    }
    ctx.restore();
  }

  // --- sparks (lines + stars) ---
  for (const s of fx.sparks) {
    const a = Math.max(0, s.life / s.maxLife);
    ctx.save();
    ctx.globalAlpha = a;
    if (s.star) {
      ctx.fillStyle = s.color;
      ctx.shadowColor = s.color;
      ctx.shadowBlur = 16;
      const r = s.size * (0.6 + 0.4 * a);
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2;
        const rad = i % 2 === 0 ? r : r * 0.32;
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
    ctx.fillRect(-sweepW / 2, -34, sweepW, 68);
    // Text
    ctx.textAlign = "center";
    ctx.font = "bold 64px sans-serif";
    ctx.shadowColor = "#000000";
    ctx.shadowBlur = 10;
    ctx.fillStyle = "#ffffff";
    ctx.fillText(c.text, 0, 20);
    ctx.shadowBlur = 0;
    if (c.sub) {
      ctx.font = "bold 20px sans-serif";
      ctx.fillStyle = "#ffe14d";
      ctx.fillText(c.sub, 0, 52);
    }
    ctx.restore();
  }
}

// Super aura: a fighter with a full meter burns with their own glow colour
// (pulsing ring + rising flame tongues + blinking meter in the HUD), and a
// fighter mid-super blazes brighter still. Visible even in a still frame.
const AURA_COLORS = { RUST: "#ff5a2e", VOLT: "#38e1ff", MIRA: "#b07fff", BRUNO: "#ffd23f" };
export function drawSuperAura(ctx, fighter) {
  const midSuper = fighter.state === "super";
  if (fighter.meter < 1 && !midSuper) return;
  const color = AURA_COLORS[fighter.name] || "#ffd23f";
  const feetY = CONFIG.floorY + fighter.yOffset;
  const t = typeof performance !== "undefined" ? performance.now() / 180 : 0;
  const pulse = 0.6 + 0.4 * Math.sin(t);
  const strength = midSuper ? 1 : 0.35 * pulse + 0.25;
  ctx.save();
  // Outer glow ellipse around the body
  ctx.globalAlpha = Math.min(1, strength);
  ctx.strokeStyle = color;
  ctx.lineWidth = midSuper ? 7 : 4;
  ctx.shadowColor = color;
  ctx.shadowBlur = midSuper ? 40 : 24;
  ctx.beginPath();
  ctx.ellipse(fighter.x, feetY - fighter.height / 2, fighter.width * 0.78, fighter.height * 0.56, 0, 0, Math.PI * 2);
  ctx.stroke();
  // Rising flame tongues around the feet
  ctx.fillStyle = color;
  ctx.shadowBlur = 18;
  for (let i = 0; i < 5; i++) {
    const px = fighter.x + (i - 2) * fighter.width * 0.28;
    const flick = Math.sin(t * 1.7 + i * 2.1) * 6;
    const h = (midSuper ? 46 : 26) + flick;
    ctx.globalAlpha = Math.min(1, strength) * 0.75;
    ctx.beginPath();
    ctx.moveTo(px - 9, feetY - 4);
    ctx.quadraticCurveTo(px, feetY - h, px + 9, feetY - 4);
    ctx.closePath();
    ctx.fill();
  }
  // Ground ring, blinking while SUPER READY
  ctx.globalAlpha = (midSuper ? 0.9 : 0.35 + 0.35 * pulse);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(fighter.x, feetY + 6, fighter.width * 0.72, 12, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}
