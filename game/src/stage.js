
import { CONFIG } from "./config.js";

function rng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = rng(20261129);

function buildLayer(count, minH, maxH, seedOff) {
  const r = rng(1337 + seedOff);
  const { width, floorY } = CONFIG;
  const slot = width / count;
  const layer = [];
  for (let i = 0; i < count; i++) {
    const h = minH + r() * (maxH - minH);
    const x = i * slot + 2;
    const w = slot - 4;
    const windows = [];
    for (let wy = floorY - h + 16; wy < floorY - 22; wy += 26) {
      for (let wx = x + 10; wx < x + w - 12; wx += 24) {
        if (r() < 0.34) {
          windows.push({
            x: wx,
            y: wy,
            w: 8 + Math.floor(r() * 9), 
            h: 10 + Math.floor(r() * 12), 
            lit: r() < 0.75, 
            warm: r() < 0.7,
            person: false,
          });
        }
      }
    }
    const lit = windows.filter((win) => win.lit);
    const pCh = 0; // REDRAW: tidak ada siluet orang di jendela (pita fighter)
    if (pCh && lit.length > 2 && r() < pCh) {
      const big = () => {
        const w = lit[Math.floor(r() * lit.length)];
        w.person = true; w.warm = true;
        w.w = 16 + Math.floor(r() * 5); w.h = 20 + Math.floor(r() * 5);
      };
      big();
      if (r() < 0.5) big();
    }
    layer.push({
      x, w, h, windows,
      antenna: r() < 0.4,
      beaconPhase: r() * Math.PI * 2, 
      tank: r() < 0.3, 
      roof: Math.floor(r() * 3), 
    });
  }
  return layer;
}

const LAYER_FAR = buildLayer(8, 120, 300, 1);
const LAYER_MID = buildLayer(6, 190, 400, 2);
const LAYER_NEAR = buildLayer(5, 260, 470, 3);

const SIGNS = [
  { text: "ALLEY KINGS", x: 150, y: 218, size: 34, color: "#ff2e63", phase: 0.0, bright: true },
  { text: "RAMEN", x: 30, y: 406, size: 26, color: "#ffd23f", phase: 1.3, bright: false },
  { text: "24H", x: 1120, y: 250, size: 30, color: "#38e1ff", phase: 2.1, bright: false },
  { text: "FIGHT CLUB", x: 1000, y: 300, size: 24, color: "#ff7a3c", phase: 0.7, bright: true },
  { text: "BAR", x: 600, y: 150, size: 22, color: "#ff5ea8", phase: 3.9, bright: false },
  { text: "GYM", x: 256, y: 300, size: 22, color: "#4dff88", phase: 5.1, erratic: true, bright: false },
];

const CROWD = [];
for (let i = 0; i < 16; i++) {
  CROWD.push({
    x: 44 + i * 76 + rand() * 44,
    h: 48 + rand() * 30,
    phase: rand() * Math.PI * 2,
    phone: rand() < 0.45,
    phoneArm: rand() * Math.PI,
    type: Math.floor(rand() * 4),
    jumpVar: rand(),
    arm: rand() < 0.45,
    flash: rand() < 0.14,
    shirt: ["#ffd23f", "#38e1ff", "#ff7a3c", "#ff5ea8", "#7dff5e", "#f5f5f5", "#c86bff", "#ff2e63"][i % 8],
    skin: ["#e8b98a", "#c98d5f", "#8a5a3b"][i % 3],
    hop: 4 + rand() * 10,
    arm2: rand() < 0.2,
  });
}

const PUDDLES = [
  { x: 210, y: 648, rx: 90, ry: 9 },
  { x: 700, y: 662, rx: 120, ry: 10 },
  { x: 1080, y: 650, rx: 100, ry: 9 },
];

export function createStageState() {
  const rainFar = [];
  for (let i = 0; i < 70; i++) {
    rainFar.push({
      x: rand() * CONFIG.width,
      y: rand() * CONFIG.height,
      len: 10 + rand() * 12,
      speed: 520 + rand() * 260,
    });
  }
  const rainNear = [];
  for (let i = 0; i < 45; i++) {
    rainNear.push({
      x: rand() * CONFIG.width,
      y: rand() * CONFIG.height,
      len: 18 + rand() * 14,
      speed: 760 + rand() * 300,
    });
  }
  const steam = [];
  for (let i = 0; i < 7; i++) {
    steam.push({ vent: 420, x: 420 + rand() * 14, y: 616, r: 8 + rand() * 10, life: rand(), seed: rand() * Math.PI * 2 });
  }
  for (let i = 0; i < 5; i++) {
    steam.push({ vent: 900, x: 900 + rand() * 12, y: 616, r: 7 + rand() * 9, life: rand(), seed: rand() * Math.PI * 2 });
  }
  const papers = [];
  for (let i = 0; i < 6; i++) {
    papers.push({
      x: rand() * CONFIG.width,
      y: 630 + rand() * 60,
      rot: rand() * Math.PI,
      spin: (rand() - 0.5) * 0.6,
      vx: 12 + rand() * 22,
      air: false,
    });
  }
  for (let i = 0; i < 3; i++) {
    papers.push({
      x: rand() * CONFIG.width,
      y: 380 + rand() * 160,
      rot: rand() * Math.PI,
      spin: (rand() - 0.5) * 2.4,
      vx: 26 + rand() * 30,
      vy: 0,
      air: true,
      seed: rand() * Math.PI * 2,
    });
  }
  return {
    t: 0,
    rainFar,
    rainNear,
    steam,
    papers,
    excitement: 0.15, 
    cheerT: 0, 
    carTimer: 14, 
    carX: -260,
    carActive: false,
    carWash: 0, 
    crates: makeCrates(),
    crateDebris: [], 
    pickups: [], 
    pickupNext: 0, 
  };
}

function makeCrates() {
  return [
    { x: 1188, y: 620, s: 52, alive: true },
    { x: 1204, y: 568, s: 44, alive: true },
    { x: 18, y: 620, s: 44, alive: true },
  ];
}

export function resetCrates(state) {
  state.crates = makeCrates();
  state.crateDebris = [];
  state.pickups = [];
  state.pickupNext = 0;
}

export function crowdCheer(state) {
  state.excitement = 1;
  state.cheerT = 1.2;
}

export function checkCrateHit(state, box) {
  if (!box) return null;
  for (const c of state.crates) {
    if (!c.alive) continue;
    const cb = { x: c.x, y: c.y - c.s, w: c.s, h: c.s };
    const overlap =
      box.x < cb.x + cb.w && box.x + box.w > cb.x &&
      box.y < cb.y + cb.h && box.y + box.h > cb.y;
    if (!overlap) continue;
    c.alive = false;
    for (let i = 0; i < 10; i++) {
      state.crateDebris.push({
        x: c.x + c.s / 2 + (Math.random() - 0.5) * 30,
        y: c.y - c.s / 2,
        vx: (Math.random() - 0.5) * 320,
        vy: -120 - Math.random() * 220,
        life: 1.4 + Math.random() * 0.6,
        rot: Math.random() * Math.PI,
        spin: (Math.random() - 0.5) * 12,
        size: 8 + Math.random() * 12,
      });
    }
    const kind = state.pickupNext % 2 === 0 ? "health" : "meter";
    state.pickupNext += 1;
    state.pickups.push({
      x: c.x + c.s / 2,
      y: CONFIG.floorY - 14,
      kind,
      life: CONFIG.pickupLifeSeconds,
      delay: 0.4,
    });
    return c;
  }
  return null;
}

export function updatePickups(state, p1, p2, dt) {
  for (let i = state.pickups.length - 1; i >= 0; i--) {
    const pk = state.pickups[i];
    pk.life -= dt || 1 / 60;
    if (pk.life <= 0) {
      state.pickups.splice(i, 1);
      continue;
    }
    if (pk.delay > 0) {
      pk.delay -= dt || 1 / 60;
      continue;
    }
    for (const f of [p1, p2]) {
      if (!f || f.state === "ko") continue;
      const dx = Math.abs(f.x - pk.x);
      const dy = Math.abs(CONFIG.floorY + f.yOffset - pk.y);
      if (dx < f.width / 2 + 26 && dy < 130) {
        state.pickups.splice(i, 1);
        if (pk.kind === "health") f.hp = Math.min(f.maxHp, f.hp + CONFIG.pickupHealth);
        else f.meter = Math.min(1, f.meter + CONFIG.pickupMeter);
        return { fighter: f, kind: pk.kind };
      }
    }
  }
  return null;
}

export function updateStage(state, dt) {
  state.t += dt;

  for (const layer of [state.rainFar, state.rainNear]) {
    for (const drop of layer) {
      drop.y += drop.speed * dt;
      drop.x -= drop.speed * 0.22 * dt;
      if (drop.y > CONFIG.height) {
        drop.y = -20;
        drop.x = rand() * (CONFIG.width + 200);
      }
      if (drop.x < -20) drop.x = CONFIG.width + 10;
    }
  }

  for (const puff of state.steam) {
    puff.life += dt * 0.35;
    puff.y -= 26 * dt;
    puff.x += Math.sin(puff.life * 6 + puff.seed) * 16 * dt;
    puff.r += 11 * dt;
    if (puff.life >= 1) {
      puff.life = 0;
      puff.y = 616;
      puff.r = 8 + rand() * 8;
      puff.x = puff.vent + rand() * 14;
    }
  }

  for (const p of state.papers) {
    p.x += p.vx * dt;
    p.rot += p.spin * dt;
    if (p.air) p.y += Math.sin(state.t * 2.2 + p.seed) * 14 * dt;
    if (p.x > CONFIG.width + 20) {
      p.x = -20;
      if (p.air) p.y = 380 + rand() * 160;
    }
  }

  state.excitement += (0.15 - state.excitement) * dt * 0.5;
  if (state.cheerT > 0) state.cheerT -= dt;

  for (let i = state.crateDebris.length - 1; i >= 0; i--) {
    const d = state.crateDebris[i];
    d.life -= dt;
    d.vy += 1400 * dt;
    d.x += d.vx * dt;
    d.y += d.vy * dt;
    d.rot += d.spin * dt;
    if (d.y > CONFIG.floorY + 6) {
      d.y = CONFIG.floorY + 6;
      d.vy *= -0.3;
      d.vx *= 0.6;
    }
    if (d.life <= 0) state.crateDebris.splice(i, 1);
  }

  if (!state.carActive) {
    state.carTimer -= dt;
    if (state.carTimer <= 0) {
      state.carActive = true;
      state.carX = -260;
    }
  } else {
    state.carX += 340 * dt;
    const mid = CONFIG.width / 2;
    const d = Math.abs(state.carX - mid) / mid;
    state.carWash = Math.max(0, 1 - d);
    if (state.carX > CONFIG.width + 280) {
      state.carActive = false;
      state.carTimer = 20;
      state.carWash = 0;
    }
  }
}


function drawBuildingLayer(ctx, layer, color, windowAlpha, t, blink) {
  const { floorY } = CONFIG;
  for (const b of layer) {
    ctx.fillStyle = color;
    ctx.fillRect(b.x, floorY - b.h, b.w, b.h);
    if (b.tank) {
      ctx.fillStyle = color;
      ctx.fillRect(b.x + b.w * 0.2, floorY - b.h - 14, 20, 14);
      ctx.fillRect(b.x + b.w * 0.2 + 4, floorY - b.h - 18, 12, 4);
    }
    let wi = 0;
    for (const w of b.windows) {
      if (!w.lit) continue;
      wi++;
      if (wi % 2 === 1) continue; // REDRAW: jumlah jendela menyala -50%
      ctx.globalAlpha = windowAlpha * 0.5; // REDRAW: alpha 0,5
      ctx.fillStyle = w.warm ? "#ffd76a" : "#9fd8ff";
      ctx.fillRect(w.x, w.y, w.w, w.h);
      if (w.person) {
        ctx.fillStyle = "#14101f";
        ctx.beginPath();
        ctx.arc(w.x + w.w / 2, w.y + w.h * 0.3, Math.min(6, w.w * 0.3), 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(w.x + w.w * 0.17, w.y + w.h * 0.52, w.w * 0.66, w.h * 0.48);
      }
    }
    ctx.globalAlpha = 1;
    if (b.antenna) {
      ctx.fillStyle = color;
      ctx.fillRect(b.x + b.w / 2 - 2, floorY - b.h - 24, 4, 24);
      const on = blink ? Math.sin(t * 2 + b.beaconPhase) > 0.1 : true;
      ctx.globalAlpha = on ? 1 : 0.15;
      ctx.fillStyle = "#ff4d4d";
      ctx.shadowColor = "#ff4d4d";
      ctx.shadowBlur = on ? 8 : 0;
      ctx.beginPath();
      ctx.arc(b.x + b.w / 2, floorY - b.h - 28, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.globalAlpha = 1;
    }
  }
}

function drawNearRoofs(ctx) {
  const { floorY } = CONFIG;
  for (const b of LAYER_NEAR) {
    const top = floorY - b.h;
    if (b.roof === 0) {
      ctx.fillStyle = "#141a30";
      ctx.fillRect(b.x + 14, top - 16, 34, 16);
      ctx.strokeStyle = "#2a3352";
      ctx.lineWidth = 1;
      ctx.strokeRect(b.x + 14, top - 16, 34, 16);
      ctx.beginPath();
      ctx.arc(b.x + 31, top - 8, 5, 0, Math.PI * 2);
      ctx.moveTo(b.x + 26, top - 8);
      ctx.lineTo(b.x + 36, top - 8);
      ctx.moveTo(b.x + 31, top - 13);
      ctx.lineTo(b.x + 31, top - 3);
      ctx.stroke();
    } else if (b.roof === 1) {
      ctx.fillStyle = "#141a30";
      ctx.fillRect(b.x + b.w - 26, top - 26, 10, 26);
      ctx.fillRect(b.x + b.w - 30, top - 30, 18, 5);
    } else {
      ctx.strokeStyle = "#1c2340";
      ctx.lineWidth = 2;
      const ax = b.x + b.w / 2;
      ctx.beginPath();
      ctx.moveTo(ax, top);
      ctx.lineTo(ax, top - 34);
      ctx.stroke();
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 3; i++) {
        const ay = top - 30 + i * 8;
        const half = 12 - i * 3;
        ctx.beginPath();
        ctx.moveTo(ax - half, ay);
        ctx.lineTo(ax + half, ay);
        ctx.stroke();
      }
    }
  }
  ctx.strokeStyle = "rgba(10,10,18,0.9)";
  ctx.lineWidth = 2;
  for (let i = 0; i < LAYER_NEAR.length - 1; i++) {
    const b1 = LAYER_NEAR[i];
    const b2 = LAYER_NEAR[i + 1];
    const x1 = b1.x + b1.w - 6;
    const y1 = floorY - b1.h + 26;
    const x2 = b2.x + 6;
    const y2 = floorY - b2.h + 26;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo((x1 + x2) / 2, Math.max(y1, y2) + 26, x2, y2);
    ctx.stroke();
  }
}

function drawTornPoster(ctx, x, y, w, h, color) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w, y + h - 8);
  ctx.lineTo(x + w * 0.72, y + h);
  ctx.lineTo(x + w * 0.45, y + h - 6);
  ctx.lineTo(x + w * 0.2, y + h + 2);
  ctx.lineTo(x, y + h - 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(10,10,18,0.55)";
  ctx.fillRect(x + 7, y + 9, w - 14, 7);
  ctx.fillRect(x + 7, y + 22, w - 20, 5);
  ctx.fillRect(x + 7, y + 32, w - 26, 5);
  ctx.fillRect(x + 7, y + 42, w - 18, 5);
  ctx.fillStyle = "rgba(230,225,210,0.9)";
  ctx.beginPath();
  ctx.moveTo(x + w, y);
  ctx.lineTo(x + w - 12, y);
  ctx.lineTo(x + w, y + 12);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawNeonSign(ctx, sign, t) {
  const flicker = 0.78 + 0.22 * Math.sin(t * 2.4 + sign.phase);
  const dip = Math.sin(t * 7 + sign.phase * 9) > 0.96 ? 0.45 : 1;
  let a = flicker * dip;
  if (sign.erratic) {
    const slot = Math.floor(t * 9 + sign.phase * 7);
    const hash = ((slot * 2654435761) >>> 0) / 4294967296;
    if (hash < 0.16) a *= 0.15;
  }
  ctx.save();
  ctx.globalAlpha = a * (sign.bright ? 0.55 : 0.3); // REDRAW: 2 cerah, sisanya redup
  ctx.font = `bold ${sign.size}px sans-serif`;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.shadowColor = sign.color;
  ctx.shadowBlur = 18;
  ctx.fillStyle = sign.color;
  ctx.fillText(sign.text, sign.x, sign.y);
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#ffffff";
  ctx.globalAlpha = a * 0.85;
  ctx.fillText(sign.text, sign.x, sign.y);
  ctx.restore();
}

function drawNeonArrow(ctx, t) {
  const x = 1150;
  const y = 424;
  const a = 0.72 + 0.28 * Math.sin(t * 2.4 + 4.4);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.strokeStyle = "#c86bff";
  ctx.fillStyle = "#c86bff";
  ctx.shadowColor = "#c86bff";
  ctx.shadowBlur = 16;
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y + 26);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 10, y + 16);
  ctx.lineTo(x, y + 34);
  ctx.lineTo(x + 10, y + 16);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawCrowd(ctx, state) {
  const { floorY } = CONFIG;
  const baseY = floorY - 74; 
  ctx.fillStyle = "#0a0a10";
  for (let x = 20; x < CONFIG.width; x += 90) ctx.fillRect(x, baseY - 8, 5, 84);
  ctx.fillStyle = "#1c1c28";
  ctx.fillRect(0, baseY + 6, CONFIG.width, 5);
  ctx.fillRect(0, baseY + 34, CONFIG.width, 5);

  for (const person of CROWD) {
    // REDRAW: kerumunan = siluet gelap (penonton, bukan peserta)
    const shirt = "#23232e";
    const skin = "#2a2018";
    const cheer = state.cheerT > 0 ? 30 + person.jumpVar * 16 : 3 * state.excitement;
    const jump = Math.abs(Math.sin(state.t * 3 + person.phase)) * (cheer + person.hop);
    const bob = Math.sin(state.t * 1.6 + person.phase) * 2;
    const y = baseY - jump - bob;
    const h = person.type === 0 ? person.h + 14 : person.type === 1 ? person.h - 12 : person.h;
    const halfW = person.type === 3 ? 19 : person.type === 1 ? 14 : 17;
    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = shirt;
    ctx.beginPath();
    ctx.ellipse(person.x, y + h - 12, halfW, 14, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.arc(person.x, y + h - 30, 10, 0, Math.PI * 2);
    ctx.fill();
    if (person.type === 2) {
      ctx.fillStyle = shirt;
      ctx.fillRect(person.x - 11, y + h - 40, 24, 4);
      ctx.beginPath();
      ctx.arc(person.x, y + h - 34, 10, Math.PI, 0);
      ctx.fill();
    } else if (person.type === 3) {
      ctx.fillStyle = shirt;
      ctx.beginPath();
      ctx.moveTo(person.x - 11, y + h - 26);
      ctx.quadraticCurveTo(person.x, y + h - 46, person.x + 11, y + h - 26);
      ctx.closePath();
      ctx.fill();
    }
    if (person.arm) {
      const lift = state.cheerT > 0 ? 18 : 8;
      ctx.strokeStyle = shirt;
      ctx.lineWidth = 6;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(person.x + 13, y + h - 20);
      ctx.lineTo(person.x + 22, y + h - 44 - lift);
      ctx.stroke();
      if (person.arm2) {
        ctx.beginPath();
        ctx.moveTo(person.x - 13, y + h - 20);
        ctx.lineTo(person.x - 22, y + h - 44 - lift);
        ctx.stroke();
      }
      ctx.fillStyle = skin;
      ctx.beginPath();
      ctx.arc(person.x + 22, y + h - 46 - lift, 4, 0, Math.PI * 2);
      ctx.fill();
      if (person.arm2) {
        ctx.beginPath();
        ctx.arc(person.x - 22, y + h - 46 - lift, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.strokeStyle = "rgba(255,46,99,0.5)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(person.x, y + h - 30, 10, Math.PI * 1.15, Math.PI * 1.7);
    ctx.stroke();
    if (person.phone) {
      const px = person.x + 16;
      const py = y + h - 56 + Math.sin(state.t * 2 + person.phoneArm) * 3;
      ctx.fillStyle = "#4a5a6a";
      ctx.shadowColor = "#4a5a6a";
      ctx.shadowBlur = 0;
      ctx.fillRect(px - 5, py - 8, 11, 16);
      ctx.shadowBlur = 0;
      if (person.flash) {
        const cycle = (state.t * 0.5 + person.phase) % 4;
        if (cycle < 0.15) {
          const fa = (0.15 - cycle) / 0.15;
          ctx.save();
          ctx.globalAlpha = fa;
          ctx.fillStyle = "#ffffff";
          ctx.shadowColor = "#ffffff";
          ctx.shadowBlur = 18;
          ctx.beginPath();
          ctx.arc(px, py, 7, 0, Math.PI * 2);
          ctx.fill();
          ctx.shadowBlur = 0;
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(px - 13, py);
          ctx.lineTo(px + 13, py);
          ctx.moveTo(px, py - 13);
          ctx.lineTo(px, py + 13);
          ctx.stroke();
          ctx.restore();
        }
      }
    }
    ctx.restore();
  }
}

function drawStreetProps(ctx) {
  const { floorY } = CONFIG;
  const tx = 292;
  ctx.fillStyle = "#2a2f3a";
  ctx.fillRect(tx, floorY - 46, 34, 46);
  ctx.fillStyle = "#3a4152";
  ctx.fillRect(tx, floorY - 46, 8, 46);
  ctx.strokeStyle = "#171b24";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(tx + 14, floorY - 44);
  ctx.lineTo(tx + 14, floorY - 2);
  ctx.moveTo(tx + 24, floorY - 44);
  ctx.lineTo(tx + 24, floorY - 2);
  ctx.stroke();
  ctx.fillStyle = "#454e61";
  ctx.beginPath();
  ctx.ellipse(tx + 17, floorY - 46, 19, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#2a2f3a";
  ctx.fillRect(tx + 30, floorY - 52, 10, 4);
  const hx = 1010;
  ctx.fillStyle = "#a02020";
  ctx.fillRect(hx, floorY - 44, 22, 44);
  ctx.beginPath();
  ctx.arc(hx + 11, floorY - 44, 11, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = "#c03030";
  ctx.fillRect(hx - 5, floorY - 30, 8, 10);
  ctx.fillRect(hx + 19, floorY - 30, 8, 10);
  ctx.fillStyle = "#e8c832";
  ctx.fillRect(hx + 8, floorY - 52, 6, 6);
  ctx.fillStyle = "rgba(255,255,255,0.25)";
  ctx.fillRect(hx + 3, floorY - 42, 4, 38);
}

function drawParkedCar(ctx) {
  const x = 70;
  const y = 556;
  ctx.save();
  ctx.fillStyle = "#3d1520";
  ctx.beginPath();
  ctx.moveTo(x, y + 52);
  ctx.lineTo(x + 8, y + 18);
  ctx.lineTo(x + 52, y + 10);
  ctx.lineTo(x + 148, y + 10);
  ctx.lineTo(x + 196, y + 20);
  ctx.lineTo(x + 208, y + 52);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#571b28";
  ctx.beginPath();
  ctx.moveTo(x + 52, y + 12);
  ctx.lineTo(x + 72, y - 22);
  ctx.lineTo(x + 152, y - 22);
  ctx.lineTo(x + 172, y + 12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(159,216,255,0.55)";
  ctx.fillRect(x + 78, y - 18, 28, 24);
  ctx.fillRect(x + 114, y - 18, 28, 24);
  ctx.fillStyle = "#0a0a0a";
  ctx.beginPath();
  ctx.arc(x + 48, y + 52, 15, 0, Math.PI * 2);
  ctx.arc(x + 162, y + 52, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#666";
  ctx.beginPath();
  ctx.arc(x + 48, y + 52, 6, 0, Math.PI * 2);
  ctx.arc(x + 162, y + 52, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffb02e";
  ctx.shadowColor = "#ffb02e";
  ctx.shadowBlur = 10;
  ctx.fillRect(x + 202, y + 30, 6, 8);
  ctx.shadowBlur = 0;
  ctx.restore();
}

function drawCrates(ctx, state) {
  for (const c of state.crates) {
    if (!c.alive) continue;
    ctx.fillStyle = "#7a5230";
    ctx.fillRect(c.x, c.y - c.s, c.s, c.s);
    ctx.strokeStyle = "#4a2f1a";
    ctx.lineWidth = 2;
    ctx.strokeRect(c.x + 1, c.y - c.s + 1, c.s - 2, c.s - 2);
    ctx.beginPath();
    ctx.moveTo(c.x, c.y - c.s);
    ctx.lineTo(c.x + c.s, c.y);
    ctx.moveTo(c.x + c.s, c.y - c.s);
    ctx.lineTo(c.x, c.y);
    ctx.stroke();
    ctx.fillStyle = "#a87b4a";
    ctx.fillRect(c.x + 3, c.y - c.s + 3, c.s - 6, 6);
  }
}

function drawCrateDebris(ctx, state) {
  for (const d of state.crateDebris) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, d.life / 0.4);
    ctx.translate(d.x, d.y);
    ctx.rotate(d.rot);
    ctx.fillStyle = "#8a5f36";
    ctx.fillRect(-d.size / 2, -d.size / 4, d.size, d.size / 2);
    ctx.strokeStyle = "#4a2f1a";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-d.size / 2, -d.size / 4, d.size, d.size / 2);
    ctx.restore();
  }
}

function drawPickups(ctx, state) {
  for (const pk of state.pickups) {
    const bob = Math.sin(state.t * 4) * 4;
    const blink = pk.life < 2 ? (Math.sin(state.t * 14) > 0 ? 1 : 0.25) : 1;
    const pop = pk.delay > 0 ? pk.delay * 130 : 0;
    const y = pk.y + bob - pop;
    ctx.save();
    ctx.globalAlpha = blink;
    ctx.strokeStyle = pk.kind === "health" ? "#7dff5e" : "#38e1ff";
    ctx.lineWidth = 2;
    ctx.shadowColor = pk.kind === "health" ? "#7dff5e" : "#38e1ff";
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(pk.x, y, 20, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "rgba(8,8,16,0.85)";
    ctx.beginPath();
    ctx.arc(pk.x, y, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    if (pk.kind === "health") {
      ctx.fillStyle = "#7dff5e";
      ctx.fillRect(pk.x - 4, y - 12, 8, 24);
      ctx.fillRect(pk.x - 12, y - 4, 24, 8);
    } else {
      ctx.fillStyle = "#38e1ff";
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
        const r = i % 2 === 0 ? 13 : 5.5;
        const px = pk.x + Math.cos(a) * r;
        const py = y + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawPassingCar(ctx, state) {
  if (!state.carActive) return;
  const x = state.carX;
  const y = 540;
  const beam = ctx.createLinearGradient(x + 190, y + 30, x + 420, y + 60);
  beam.addColorStop(0, "rgba(255,240,180,0.35)");
  beam.addColorStop(1, "rgba(255,240,180,0)");
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(x + 185, y + 28);
  ctx.lineTo(x + 430, y + 8);
  ctx.lineTo(x + 430, y + 78);
  ctx.lineTo(x + 185, y + 44);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#1d2f45";
  ctx.beginPath();
  ctx.moveTo(x, y + 54);
  ctx.lineTo(x + 10, y + 20);
  ctx.lineTo(x + 56, y + 12);
  ctx.lineTo(x + 150, y + 12);
  ctx.lineTo(x + 196, y + 22);
  ctx.lineTo(x + 208, y + 54);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#27435f";
  ctx.beginPath();
  ctx.moveTo(x + 56, y + 14);
  ctx.lineTo(x + 76, y - 20);
  ctx.lineTo(x + 148, y - 20);
  ctx.lineTo(x + 168, y + 14);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(200,230,255,0.7)";
  ctx.fillRect(x + 82, y - 16, 26, 24);
  ctx.fillRect(x + 116, y - 16, 26, 24);
  ctx.fillStyle = "#0a0a0a";
  ctx.beginPath();
  ctx.arc(x + 50, y + 54, 15, 0, Math.PI * 2);
  ctx.arc(x + 160, y + 54, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fff6c8";
  ctx.shadowColor = "#fff2a8";
  ctx.shadowBlur = 22;
  ctx.beginPath();
  ctx.arc(x + 204, y + 34, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#ff2e2e";
  ctx.fillRect(x + 2, y + 32, 5, 8);
}


export function drawStage(ctx, t, state) {
  const { width, height, floorY } = CONFIG;

  const sky = ctx.createLinearGradient(0, 0, 0, floorY);
  sky.addColorStop(0, "#05050f");
  sky.addColorStop(0.55, "#121830");
  sky.addColorStop(1, "#2c2140");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, floorY);

  ctx.fillStyle = "#ffffff";
  for (let i = 0; i < 60; i++) {
    const x = (i * 211) % width;
    const y = (i * 97) % 200;
    ctx.globalAlpha = 0.2 + ((i * 37) % 50) / 100;
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.globalAlpha = 1;

  ctx.fillStyle = "rgba(245,238,218,0.12)";
  ctx.beginPath();
  ctx.arc(1080, 104, 68, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.globalAlpha = 0.8;
  ctx.fillStyle = "#f5eeda";
  ctx.beginPath();
  ctx.arc(1080, 104, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = "#d9d2b8";
  ctx.beginPath();
  ctx.arc(1066, 96, 8, 0, Math.PI * 2);
  ctx.arc(1094, 118, 6, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "rgba(180,190,220,0.10)";
  for (let i = 0; i < 4; i++) {
    const cx = ((i * 340 + t * (6 + i * 2)) % (width + 320)) - 160;
    const cy = 60 + i * 46;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 130, 12, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 60, cy + 6, 90, 10, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  drawBuildingLayer(ctx, LAYER_FAR, "#1a1f38", 0.8, t, true);
  drawBuildingLayer(ctx, LAYER_MID, "#10142a", 0.9, t, false);
  drawBuildingLayer(ctx, LAYER_NEAR, "#0b0e22", 1.0, t, false);
  drawNearRoofs(ctx);
  for (const sign of SIGNS) drawNeonSign(ctx, sign, t);
  drawNeonArrow(ctx, t);

  drawTornPoster(ctx, 96, 470, 54, 72, "#8a7a5a");
  drawTornPoster(ctx, 1080, 458, 48, 64, "#5a6a8a");

  drawCrowd(ctx, state);

  const street = ctx.createLinearGradient(0, floorY, 0, height);
  street.addColorStop(0, "#1e1a24"); // REDRAW: lantai digelapkan
  street.addColorStop(1, "#0a090e");
  ctx.fillStyle = street;
  ctx.fillRect(0, floorY, width, height - floorY);

  const reflections = [
    { x: 150, w: 150, color: "#ff2e63" },
    { x: 30, w: 90, color: "#ffd23f" },
    { x: 1120, w: 70, color: "#38e1ff" },
    { x: 1000, w: 130, color: "#ff7a3c" },
    { x: 600, w: 60, color: "#ff5ea8" },
    { x: 256, w: 60, color: "#4dff88" },
  ];
  for (const r of reflections) {
    const g = ctx.createLinearGradient(0, floorY, 0, floorY + 84);
    g.addColorStop(0, r.color + "33"); // REDRAW: refleksi diredupkan
    g.addColorStop(1, r.color + "00");
    ctx.fillStyle = g;
    ctx.fillRect(r.x, floorY, r.w, 84);
  }

  const puddleNeon = ["#ff2e63", "#38e1ff", "#ffd23f"];
  for (let pi = 0; pi < PUDDLES.length; pi++) {
    const p = PUDDLES[pi];
    const g = ctx.createRadialGradient(p.x, p.y, 4, p.x, p.y, p.rx);
    g.addColorStop(0, "rgba(120,180,255,0.20)");
    g.addColorStop(1, "rgba(120,180,255,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = puddleNeon[pi % puddleNeon.length];
    ctx.fillRect(p.x - 3, p.y - p.ry + 2, 6, (p.ry - 2) * 2);
    ctx.globalAlpha = 0.85;
    ctx.fillRect(p.x - 1, p.y - p.ry + 3, 2, (p.ry - 3) * 2);
    ctx.restore();
    for (let s = 0; s < 2; s++) {
      const phase = (t * 0.7 + pi * 0.37 + s * 0.53) % 1;
      const sx = p.x + Math.sin(pi * 13 + s * 7) * p.rx * 0.55;
      const sr = 3 + phase * 13;
      ctx.save();
      ctx.globalAlpha = (1 - phase) * 0.4;
      ctx.strokeStyle = "#bcd6ff";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(sx, p.y, sr, sr * 0.28, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  ctx.strokeStyle = "#c9a227";
  ctx.lineWidth = 4;
  ctx.setLineDash([40, 36]);
  ctx.beginPath();
  ctx.moveTo(0, floorY + 56);
  ctx.lineTo(width, floorY + 56);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.save();
  ctx.globalAlpha = 0.6; // REDRAW: mobil diredupkan 40%
  drawParkedCar(ctx);
  ctx.restore();
  drawStreetProps(ctx);
  drawCrates(ctx, state);
  drawCrateDebris(ctx, state);
  drawPickups(ctx, state);
  ctx.save();
  ctx.globalAlpha = 0.6; // REDRAW: mobil lewat diredupkan 40%
  drawPassingCar(ctx, state);
  ctx.restore();

  for (const puff of state.steam) {
    ctx.fillStyle = `rgba(200,205,220,${0.16 * (1 - puff.life)})`;
    ctx.beginPath();
    ctx.arc(puff.x, puff.y, puff.r, 0, Math.PI * 2);
    ctx.arc(puff.x + 12, puff.y - 6, puff.r * 0.8, 0, Math.PI * 2);
    ctx.arc(puff.x - 10, puff.y - 10, puff.r * 0.6, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = "rgba(220,220,210,0.7)";
  for (const p of state.papers) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.fillRect(-5, -3, 10, 6);
    ctx.restore();
  }

  ctx.strokeStyle = "rgba(180,200,255,0.20)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (const drop of state.rainFar) {
    ctx.moveTo(drop.x, drop.y);
    ctx.lineTo(drop.x - 3, drop.y + drop.len);
  }
  ctx.stroke();
  ctx.strokeStyle = "rgba(190,210,255,0.42)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (const drop of state.rainNear) {
    ctx.moveTo(drop.x, drop.y);
    ctx.lineTo(drop.x - 4, drop.y + drop.len);
  }
  ctx.stroke();

  // REDRAW: spotlight — terang di tengah arena, gelap di tepi + atas layar.
  const spot = ctx.createRadialGradient(640, 380, 60, 640, 380, 520);
  spot.addColorStop(0, "rgba(0,0,0,0)");
  spot.addColorStop(0.6, "rgba(0,0,0,0.12)");
  spot.addColorStop(1, "rgba(0,0,0,0.65)");
  ctx.fillStyle = spot;
  ctx.fillRect(0, 0, width, height);
  const topDim = ctx.createLinearGradient(0, 0, 0, 200);
  topDim.addColorStop(0, "rgba(0,0,0,0.4)");
  topDim.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = topDim;
  ctx.fillRect(0, 0, width, 200);
}

export function drawStageLight(ctx, state) {
  if (state.carWash <= 0) return;
  const g = ctx.createRadialGradient(
    state.carX + 200, 560, 40,
    state.carX + 200, 560, 560,
  );
  g.addColorStop(0, `rgba(255,240,190,${0.20 * state.carWash})`);
  g.addColorStop(1, "rgba(255,240,190,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
}
