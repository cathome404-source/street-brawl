// ALLEY KINGS — living night-city arena (stage.js).
// Everything is drawn procedurally on canvas: no image assets, no network.
// Deterministic: window lights and crowd placement come from a fixed seed,
// so the stage looks identical every run (only time-driven motion changes).

import { CONFIG } from "./config.js";

// Small deterministic PRNG (mulberry32) — same skyline every run.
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

// Precomputed building layers: [ {x, w, h, windows: [{x,y,lit,color}]} ]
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
            lit: r() < 0.75,
            warm: r() < 0.7,
          });
        }
      }
    }
    layer.push({ x, w, h, windows, antenna: r() < 0.4 });
  }
  return layer;
}

const LAYER_FAR = buildLayer(8, 120, 300, 1);
const LAYER_MID = buildLayer(6, 190, 400, 2);
const LAYER_NEAR = buildLayer(5, 260, 470, 3);

// Neon signs mounted on the mid/near buildings (original names only).
// RAMEN sits at the far left and 24H at the far right so neither sits
// behind a fighter's name label or a super callout in the middle arena.
const SIGNS = [
  { text: "ALLEY KINGS", x: 150, y: 218, size: 34, color: "#ff2e63", phase: 0.0 },
  { text: "RAMEN", x: 30, y: 420, size: 26, color: "#ffd23f", phase: 1.3 },
  { text: "24H", x: 1120, y: 250, size: 30, color: "#38e1ff", phase: 2.1 },
  { text: "FIGHT CLUB", x: 1000, y: 300, size: 24, color: "#ff7a3c", phase: 0.7 },
];

// Crowd silhouettes behind the fence (fixed x, bob phase per person).
const CROWD = [];
for (let i = 0; i < 16; i++) {
  CROWD.push({
    x: 60 + i * 76 + rand() * 30,
    h: 52 + rand() * 22,
    phase: rand() * Math.PI * 2,
    phone: rand() < 0.3,
    phoneArm: rand() * Math.PI,
  });
}

// Puddle positions on the wet street.
const PUDDLES = [
  { x: 210, y: 648, rx: 90, ry: 9 },
  { x: 700, y: 662, rx: 120, ry: 10 },
  { x: 1080, y: 650, rx: 100, ry: 9 },
];

export function createStageState() {
  const rain = [];
  for (let i = 0; i < 90; i++) {
    rain.push({
      x: rand() * CONFIG.width,
      y: rand() * CONFIG.height,
      len: 10 + rand() * 12,
      speed: 520 + rand() * 260,
    });
  }
  const steam = [];
  for (let i = 0; i < 7; i++) {
    steam.push({ x: 420 + rand() * 14, y: 616, r: 8 + rand() * 10, life: rand() });
  }
  const papers = [];
  for (let i = 0; i < 6; i++) {
    papers.push({
      x: rand() * CONFIG.width,
      y: 630 + rand() * 60,
      rot: rand() * Math.PI,
      spin: (rand() - 0.5) * 0.6,
      vx: 12 + rand() * 22,
    });
  }
  return {
    t: 0,
    rain,
    steam,
    papers,
    excitement: 0.15, // crowd energy 0..1; KO/super push it up (session 5)
    cheerT: 0, // seconds left of the crowd's big cheer jump (KO / super)
    carTimer: 14, // seconds until the next passing car
    carX: -260,
    carActive: false,
    carWash: 0, // 0..1 headlight brightness overlay
    // Destructible crates at the arena edges (session 5): a hitbox overlap
    // smashes a crate into wooden debris + drops a pickup.
    crates: makeCrates(),
    crateDebris: [], // {x,y,vx,vy,life,rot,spin,size}
    pickups: [], // {x,y,kind:"health"|"meter",life}
    pickupNext: 0, // alternates health / meter so drops stay fair
  };
}

// Fresh crate set: two stacked at the right edge, one small at the left.
function makeCrates() {
  return [
    { x: 1188, y: 620, s: 52, alive: true },
    { x: 1204, y: 568, s: 44, alive: true },
    { x: 18, y: 620, s: 44, alive: true },
  ];
}

// Restore all crates + clear debris/pickups (fresh match / rematch).
export function resetCrates(state) {
  state.crates = makeCrates();
  state.crateDebris = [];
  state.pickups = [];
  state.pickupNext = 0;
}

// Crowd erupts: full excitement + a big synchronised jump (KO / super).
// main.js calls this on KO and on super; meter.js sets excitement directly.
export function crowdCheer(state) {
  state.excitement = 1;
  state.cheerT = 1.2;
}

// An attack hitbox overlapping a live crate smashes it: wooden debris flies
// and a pickup drops (health +10 / meter +50%, alternating). Returns the
// smashed crate, or null. `box` = {x,y,w,h} in world coords.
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
    // Wooden debris chunks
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
    // Pickup drops at the crate's base, alternating kind. It pops out of
    // the crate for 0.4 s first (visible, not yet collectible) so a fighter
    // standing on the drop point does not swallow it unseen.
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

// A fighter walking over a pickup collects it (health +10, capped at max
// HP, or meter +50%). Expired pickups (8 s) vanish. Returns the collected
// pickup { fighter, kind } or null.
export function updatePickups(state, p1, p2, dt) {
  for (let i = state.pickups.length - 1; i >= 0; i--) {
    const pk = state.pickups[i];
    pk.life -= dt || 1 / 60;
    if (pk.life <= 0) {
      state.pickups.splice(i, 1);
      continue;
    }
    // Pop-out window: the pickup is still bouncing out of the crate.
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

  // Rain falls diagonally (wind), wraps to the top.
  for (const drop of state.rain) {
    drop.y += drop.speed * dt;
    drop.x -= drop.speed * 0.22 * dt;
    if (drop.y > CONFIG.height) {
      drop.y = -20;
      drop.x = rand() * (CONFIG.width + 200);
    }
    if (drop.x < -20) drop.x = CONFIG.width + 10;
  }

  // Steam puffs rise from the manhole and fade out, then restart.
  for (const puff of state.steam) {
    puff.life += dt * 0.35;
    puff.y -= 26 * dt;
    puff.r += 9 * dt;
    if (puff.life >= 1) {
      puff.life = 0;
      puff.y = 616;
      puff.r = 8 + rand() * 8;
      puff.x = 420 + rand() * 14;
    }
  }

  // Litter paper drifts along the street.
  for (const p of state.papers) {
    p.x += p.vx * dt;
    p.rot += p.spin * dt;
    if (p.x > CONFIG.width + 20) p.x = -20;
  }

  // Crowd excitement settles back to idle murmur.
  state.excitement += (0.15 - state.excitement) * dt * 0.5;
  if (state.cheerT > 0) state.cheerT -= dt;

  // Crate debris flies, spins, falls to the street and fades.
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

  // Passing car every ~20 s: crosses the street, headlights sweep the arena.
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

// ---- drawing helpers -------------------------------------------------------

function drawBuildingLayer(ctx, layer, color, windowAlpha) {
  const { floorY } = CONFIG;
  for (const b of layer) {
    ctx.fillStyle = color;
    ctx.fillRect(b.x, floorY - b.h, b.w, b.h);
    for (const w of b.windows) {
      if (!w.lit) continue;
      ctx.globalAlpha = windowAlpha;
      ctx.fillStyle = w.warm ? "#ffd76a" : "#9fd8ff";
      ctx.fillRect(w.x, w.y, 11, 15);
    }
    ctx.globalAlpha = 1;
    if (b.antenna) {
      ctx.fillStyle = color;
      ctx.fillRect(b.x + b.w / 2 - 2, floorY - b.h - 24, 4, 24);
      ctx.fillStyle = "#ff4d4d";
      ctx.beginPath();
      ctx.arc(b.x + b.w / 2, floorY - b.h - 28, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// Neon sign with a soft flicker (never fully off, just breathing + rare dip).
function drawNeonSign(ctx, sign, t) {
  const flicker = 0.78 + 0.22 * Math.sin(t * 2.4 + sign.phase);
  const dip = Math.sin(t * 7 + sign.phase * 9) > 0.96 ? 0.45 : 1;
  const a = flicker * dip;
  ctx.save();
  ctx.globalAlpha = a;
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

function drawCrowd(ctx, state) {
  const { floorY } = CONFIG;
  const baseY = floorY - 74; // crowd stands behind the fence, feet hidden
  // Fence posts + rails
  ctx.fillStyle = "#0a0a10";
  for (let x = 20; x < CONFIG.width; x += 90) ctx.fillRect(x, baseY - 8, 5, 84);
  ctx.fillStyle = "#1c1c28";
  ctx.fillRect(0, baseY + 6, CONFIG.width, 5);
  ctx.fillRect(0, baseY + 34, CONFIG.width, 5);

  for (const person of CROWD) {
    // Cheer jump: big and synchronised during crowdCheer, small bob otherwise.
    const cheer = state.cheerT > 0 ? 26 : 3 * state.excitement;
    const jump = Math.abs(Math.sin(state.t * 3 + person.phase)) * cheer;
    const bob = Math.sin(state.t * 1.6 + person.phase) * 2;
    const y = baseY - jump - bob;
    // Shoulders + head silhouette
    ctx.fillStyle = "#08080f";
    ctx.beginPath();
    ctx.ellipse(person.x, y + person.h - 12, 17, 14, 0, Math.PI, 0);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(person.x, y + person.h - 30, 10, 0, Math.PI * 2);
    ctx.fill();
    // Faint rim light from the neon
    ctx.strokeStyle = "rgba(255,46,99,0.5)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(person.x, y + person.h - 30, 10, Math.PI * 1.15, Math.PI * 1.7);
    ctx.stroke();
    // Raised phone = tiny glowing screen
    if (person.phone) {
      const px = person.x + 16;
      const py = y + person.h - 52 + Math.sin(state.t * 2 + person.phoneArm) * 3;
      ctx.fillStyle = "#cfe9ff";
      ctx.shadowColor = "#9fd8ff";
      ctx.shadowBlur = 8;
      ctx.fillRect(px - 3, py - 5, 7, 10);
      ctx.shadowBlur = 0;
    }
  }
}

function drawParkedCar(ctx) {
  const x = 70;
  const y = 556;
  ctx.save();
  // Body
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
  // Cabin + windows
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
  // Wheels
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
  // Dim parking light
  ctx.fillStyle = "#ffb02e";
  ctx.shadowColor = "#ffb02e";
  ctx.shadowBlur = 10;
  ctx.fillRect(x + 202, y + 30, 6, 8);
  ctx.shadowBlur = 0;
  ctx.restore();
}

function drawCrates(ctx, state) {
  // Live crates only — smashed ones are gone (their debris is drawn below).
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

// Wooden debris chunks from smashed crates (spinning, fading).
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

// Pickups: green cross (health +10) or cyan star (meter +50%), bobbing and
// blinking when about to expire so the player notices them.
function drawPickups(ctx, state) {
  for (const pk of state.pickups) {
    const bob = Math.sin(state.t * 4) * 4;
    const blink = pk.life < 2 ? (Math.sin(state.t * 14) > 0 ? 1 : 0.25) : 1;
    // While popping out of the crate, the pickup rides up above the debris.
    const pop = pk.delay > 0 ? pk.delay * 130 : 0;
    const y = pk.y + bob - pop;
    ctx.save();
    ctx.globalAlpha = blink;
    // Glow ring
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
      // Green cross
      ctx.fillStyle = "#7dff5e";
      ctx.fillRect(pk.x - 4, y - 12, 8, 24);
      ctx.fillRect(pk.x - 12, y - 4, 24, 8);
    } else {
      // Cyan star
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
  // Headlight beams sweeping ahead of the car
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
  // Body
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
  // Wheels
  ctx.fillStyle = "#0a0a0a";
  ctx.beginPath();
  ctx.arc(x + 50, y + 54, 15, 0, Math.PI * 2);
  ctx.arc(x + 160, y + 54, 15, 0, Math.PI * 2);
  ctx.fill();
  // Headlights
  ctx.fillStyle = "#fff6c8";
  ctx.shadowColor = "#fff2a8";
  ctx.shadowBlur = 22;
  ctx.beginPath();
  ctx.arc(x + 204, y + 34, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  // Taillight
  ctx.fillStyle = "#ff2e2e";
  ctx.fillRect(x + 2, y + 32, 5, 8);
}

// ---- main stage draw -------------------------------------------------------

export function drawStage(ctx, t, state) {
  const { width, height, floorY } = CONFIG;

  // Night sky
  const sky = ctx.createLinearGradient(0, 0, 0, floorY);
  sky.addColorStop(0, "#05050f");
  sky.addColorStop(0.55, "#121830");
  sky.addColorStop(1, "#2c2140");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, floorY);

  // Stars
  ctx.fillStyle = "#ffffff";
  for (let i = 0; i < 60; i++) {
    const x = (i * 211) % width;
    const y = (i * 97) % 200;
    ctx.globalAlpha = 0.2 + ((i * 37) % 50) / 100;
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.globalAlpha = 1;

  // Moon with halo
  ctx.fillStyle = "rgba(245,238,218,0.12)";
  ctx.beginPath();
  ctx.arc(1080, 104, 68, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#f5eeda";
  ctx.beginPath();
  ctx.arc(1080, 104, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#d9d2b8";
  ctx.beginPath();
  ctx.arc(1066, 96, 8, 0, Math.PI * 2);
  ctx.arc(1094, 118, 6, 0, Math.PI * 2);
  ctx.fill();

  // Thin drifting clouds
  ctx.fillStyle = "rgba(180,190,220,0.10)";
  for (let i = 0; i < 4; i++) {
    const cx = ((i * 340 + t * (6 + i * 2)) % (width + 320)) - 160;
    const cy = 60 + i * 46;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 130, 12, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 60, cy + 6, 90, 10, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Building layers: far, mid, near
  drawBuildingLayer(ctx, LAYER_FAR, "#1a1f38", 0.8);
  drawBuildingLayer(ctx, LAYER_MID, "#10142a", 0.9);
  drawBuildingLayer(ctx, LAYER_NEAR, "#0b0e22", 1.0);
  // Neon signs sit on the NEAR buildings (drawn last so they stay visible).
  for (const sign of SIGNS) drawNeonSign(ctx, sign, t);

  // Crowd behind the fence
  drawCrowd(ctx, state);

  // Wet street
  const street = ctx.createLinearGradient(0, floorY, 0, height);
  street.addColorStop(0, "#2a2531");
  street.addColorStop(1, "#0d0c12");
  ctx.fillStyle = street;
  ctx.fillRect(0, floorY, width, height - floorY);

  // Neon reflections smeared on the wet asphalt
  const reflections = [
    { x: 150, w: 150, color: "#ff2e63" },
    { x: 30, w: 90, color: "#ffd23f" },
    { x: 1120, w: 70, color: "#38e1ff" },
    { x: 1000, w: 130, color: "#ff7a3c" },
  ];
  for (const r of reflections) {
    const g = ctx.createLinearGradient(0, floorY, 0, floorY + 84);
    g.addColorStop(0, r.color + "55");
    g.addColorStop(1, r.color + "00");
    ctx.fillStyle = g;
    ctx.fillRect(r.x, floorY, r.w, 84);
  }

  // Puddles catching the neon
  for (const p of PUDDLES) {
    const g = ctx.createRadialGradient(p.x, p.y, 4, p.x, p.y, p.rx);
    g.addColorStop(0, "rgba(120,180,255,0.20)");
    g.addColorStop(1, "rgba(120,180,255,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Road centre line
  ctx.strokeStyle = "#c9a227";
  ctx.lineWidth = 4;
  ctx.setLineDash([40, 36]);
  ctx.beginPath();
  ctx.moveTo(0, floorY + 56);
  ctx.lineTo(width, floorY + 56);
  ctx.stroke();
  ctx.setLineDash([]);

  drawParkedCar(ctx);
  drawCrates(ctx, state);
  drawCrateDebris(ctx, state);
  drawPickups(ctx, state);
  drawPassingCar(ctx, state);

  // Steam rising from the manhole
  for (const puff of state.steam) {
    ctx.fillStyle = `rgba(200,205,220,${0.10 * (1 - puff.life)})`;
    ctx.beginPath();
    ctx.arc(puff.x, puff.y, puff.r, 0, Math.PI * 2);
    ctx.arc(puff.x + 12, puff.y - 6, puff.r * 0.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Drifting litter paper
  ctx.fillStyle = "rgba(220,220,210,0.7)";
  for (const p of state.papers) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.fillRect(-5, -3, 10, 6);
    ctx.restore();
  }

  // Drizzle — thin slanted streaks
  ctx.strokeStyle = "rgba(180,200,255,0.28)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (const drop of state.rain) {
    ctx.moveTo(drop.x, drop.y);
    ctx.lineTo(drop.x - 3, drop.y + drop.len);
  }
  ctx.stroke();
}

// Headlight wash drawn AFTER the fighters, so the passing car lights them too.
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
