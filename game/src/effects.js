
import { CONFIG } from "./config.js";

export function createEffects() {
  const fx = {
    bursts: [], 
    sparks: [], 
    dust: [], 
    callouts: [], 
    afterimages: [], 
    shakeT: 0, 
    shakeDur: 0,
    shakeAmp: 0,
    hitstopFrames: 0, 
    slowMoT: 0, 
    slowMoDur: 0,
    slowMoScale: 1,
    timeScale: 1, 
    flash: null, 
    sweep: null,
  };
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
  fx.triggerSweep = (color, seconds) => triggerSweep(fx, color, seconds);
  return fx;
}

export function triggerFlash(fx, color, seconds) {
  fx.flash = { color, life: seconds, maxLife: seconds };
}

export function triggerSweep(fx, color, seconds) {
  fx.sweep = { color, life: seconds, maxLife: seconds };
}

export function spawnImpactBurst(fx, x, y, power) {
  const bl = fx.shotHold ? 1.4 : 0.38;
  fx.bursts.push({ x, y, life: bl, maxLife: bl, power });
  const sl = fx.shotHold ? 0.9 : 0.24;
  fx.sparks.push({ x, y, vx: 0, vy: 0, life: sl, maxLife: sl, color: "#ffe9a8", size: 22, star: true });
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

export function spawnParryBurst(fx, x, y) {
  const bl = fx.shotHold ? 1.2 : 0.34;
  fx.bursts.push({ x, y, life: bl, maxLife: bl, power: 1, gold: true });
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

export function addShake(fx, amp, dur) {
  if (amp >= fx.shakeAmp || fx.shakeT <= 0) {
    fx.shakeAmp = amp;
    fx.shakeDur = dur;
    fx.shakeT = dur;
  }
}

export function shakeOffset(fx) {
  if (fx.shakeT <= 0) return { x: 0, y: 0 };
  const k = fx.shakeT / fx.shakeDur;
  return {
    x: (Math.random() * 2 - 1) * fx.shakeAmp * k,
    y: (Math.random() * 2 - 1) * fx.shakeAmp * k * 0.7,
  };
}

export function triggerHitstop(fx, frames) {
  fx.hitstopFrames = Math.max(fx.hitstopFrames, frames);
}

export function triggerSlowMo(fx, seconds, scale) {
  fx.slowMoT = Math.max(fx.slowMoT, seconds);
  fx.slowMoDur = seconds;
  fx.slowMoScale = scale || CONFIG.slowMoScale;
  fx.timeScale = fx.slowMoScale;
}

export function showCallout(fx, text, color, sub) {
  if (text === "PARRY!") color = "#ffd23f";
  fx.callouts.push({ text, sub: sub || "", color, life: 0.95, maxLife: 0.95 });
}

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
  if (fx.sweep) {
    fx.sweep.life -= dt;
    if (fx.sweep.life <= 0) fx.sweep = null;
  }
}

export function drawAfterimages(ctx, fx, drawGhost) {
  for (const g of fx.afterimages) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, (g.life / 0.5) * 0.5);
    drawGhost(ctx, g);
    ctx.restore();
  }
}

export function drawEffects(ctx, fx) {
  if (fx.sweep) {
    const p = fx.sweep.life / fx.sweep.maxLife;
    ctx.save();
    ctx.globalAlpha = p * 0.16;
    ctx.fillStyle = fx.sweep.color;
    ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
    ctx.globalAlpha = p * 0.32;
    const gt = ctx.createLinearGradient(0, 0, 0, 70);
    gt.addColorStop(0, fx.sweep.color);
    gt.addColorStop(1, fx.sweep.color + "00");
    ctx.fillStyle = gt;
    ctx.fillRect(0, 0, CONFIG.width, 70);
    const gb = ctx.createLinearGradient(0, CONFIG.height - 70, 0, CONFIG.height);
    gb.addColorStop(0, fx.sweep.color + "00");
    gb.addColorStop(1, fx.sweep.color);
    ctx.fillStyle = gb;
    ctx.fillRect(0, CONFIG.height - 70, CONFIG.width, 70);
    ctx.restore();
  }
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

  for (const d of fx.dust) {
    const a = Math.max(0, (d.life / d.maxLife) * (d.big ? 0.3 : 0.45));
    ctx.fillStyle = `rgba(200,195,180,${a})`;
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
    ctx.fill();
  }

  for (const b of fx.bursts) {
    const p = 1 - b.life / b.maxLife; 
    const heavy = b.power >= 2;
    const gold = !!b.gold;
    const rMid = Math.min(120, 14 + p * (heavy ? 110 : 70));
    const rOut = Math.min(120, 20 + p * (heavy ? 140 : 95));
    const rCore = Math.min(60, 10 + p * (heavy ? 52 : 34));
    const ringColor = gold ? "#ffd23f" : "#ff7a3c";
    const coreColor = gold ? "255,226,120" : "255,244,200";
    ctx.save();
    ctx.globalAlpha = 1 - p;
    ctx.strokeStyle = gold ? "#ffe9a8" : "#ffd23f";
    ctx.lineWidth = 3;
    ctx.shadowColor = ringColor;
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.arc(b.x, b.y, rOut, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = ringColor;
    ctx.lineWidth = heavy ? 8 : 6;
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.arc(b.x, b.y, rMid, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = `rgba(${coreColor},0.95)`;
    ctx.shadowBlur = 22;
    ctx.beginPath();
    ctx.arc(b.x, b.y, Math.max(2, rCore * (1 - p) + 6), 0, Math.PI * 2);
    ctx.fill();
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

  let slot = 0;
  for (const c of fx.callouts) {
    const p = 1 - c.life / c.maxLife; 
    const scaleIn = p < 0.15 ? 0.6 + (p / 0.15) * 0.4 : 1;
    const alpha = c.life < 0.3 ? c.life / 0.3 : 1;
    const y = 250 + slot * 90;
    slot++;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(CONFIG.width / 2, y);
    ctx.scale(scaleIn, scaleIn);
    const sweepW = 560 * Math.min(1, p * 3 + 0.25);
    const g = ctx.createLinearGradient(-sweepW / 2, 0, sweepW / 2, 0);
    g.addColorStop(0, c.color + "00");
    g.addColorStop(0.5, c.color);
    g.addColorStop(1, c.color + "00");
    ctx.fillStyle = g;
    ctx.fillRect(-sweepW / 2, -38, sweepW, 76);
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

const AURA_COLORS = { RAKA: "#ff7a1a", BIMA: "#2dd4bf", MIRA: "#b07fff", BRUNO: "#ffd23f" };
const AURA_INNER = { RAKA: "#ffe9a8", BIMA: "#d8fbff", MIRA: "#e6d4ff", BRUNO: "#fff3bf" };
export function drawSuperAura(ctx, fighter, visualScale) {
  const vs = visualScale || 1;
  const midSuper = fighter.state === "super";
  if (fighter.meter < 1 && !midSuper) return;
  const color = AURA_COLORS[fighter.name] || "#ffd23f";
  const inner = AURA_INNER[fighter.name] || "#ffffff";
  const feetY = CONFIG.floorY + fighter.yOffset;
  const t = typeof performance !== "undefined" ? performance.now() / 180 : 0;
  const pulse = 0.6 + 0.4 * Math.sin(t);
  const strength = midSuper ? 1 : 0.35 * pulse + 0.25;
  ctx.save();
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
  ctx.globalAlpha = Math.min(1, strength);
  ctx.strokeStyle = color;
  ctx.lineWidth = midSuper ? 7 : 4;
  ctx.shadowColor = color;
  ctx.shadowBlur = midSuper ? 40 : 24;
  ctx.beginPath();
  ctx.ellipse(fighter.x, feetY - (fighter.height * vs) / 2, fighter.width * 0.78 * vs * 0.8, fighter.height * vs * 0.56, 0, 0, Math.PI * 2);
  ctx.stroke();
  const rakaKneeFire = midSuper && fighter.name === "RAKA";
  for (let i = 0; i < 7; i++) {
    if (rakaKneeFire) break; // RAKA super: api HANYA di lutut (figure.js)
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
    if (rakaKneeFire) break;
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
  if (rakaKneeFire) {
    const kx = fighter.x + fighter.facing * 34;
    const ky = feetY - fighter.height * vs * 0.55;
    for (let i = 0; i < 5; i++) {
      const fx = kx + (i - 2) * 10;
      const fh = 26 + Math.sin(t * 2.1 + i * 2.4) * 7;
      ctx.globalAlpha = Math.min(1, strength) * 0.9;
      ctx.fillStyle = i % 2 === 0 ? "#ff7a1a" : "#ffd23f";
      ctx.shadowColor = "#ff7a1a";
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.moveTo(fx - 8, ky + 6);
      ctx.quadraticCurveTo(fx, ky - fh, fx + 8, ky + 6);
      ctx.closePath();
      ctx.fill();
    }
  }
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
  ctx.globalAlpha = (midSuper ? 0.9 : 0.35 + 0.35 * pulse);
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(fighter.x, feetY + 6, fighter.width * 0.72, 12, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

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
  const py = 118; // REDRAW: strip hasil di y 120-190, jangan tutupi tubuh KO
  const ph = 72;
  ctx.fillStyle = "rgba(8,8,18,0.88)";
  ctx.beginPath();
  ctx.roundRect(px, py, pw, ph, 12);
  ctx.fill();
  ctx.strokeStyle = "#ffd23f";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = "#ffd23f";
  ctx.font = "bold 25px sans-serif";
  ctx.fillText(line1, width / 2, py + 30);
  ctx.fillStyle = "#d8d8e8";
  ctx.font = "17px sans-serif";
  ctx.fillText(line2, width / 2, py + 56);
  ctx.restore();
}
