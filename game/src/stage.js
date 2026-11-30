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

// Precomputed building layers: [ {x, w, h, windows: [{x,y,w,h,lit,warm,person}]} ]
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
            w: 8 + Math.floor(r() * 9), // 8..16 px wide — varied panes
            h: 10 + Math.floor(r() * 12), // 10..21 px tall
            lit: r() < 0.75, // ~25% of windows stay dark
            warm: r() < 0.7,
            person: false,
          });
        }
      }
    }
    // Mid layer only: one or two lit windows hold a watching silhouette.
    const lit = windows.filter((win) => win.lit);
    if (seedOff === 2 && lit.length > 2 && r() < 0.7) {
      lit[Math.floor(r() * lit.length)].person = true;
      if (r() < 0.4) lit[Math.floor(r() * lit.length)].person = true;
    }
    layer.push({
      x, w, h, windows,
      antenna: r() < 0.4,
      beaconPhase: r() * Math.PI * 2, // far-layer beacon blink offset
      tank: r() < 0.3, // rooftop water tank silhouette (far/mid only)
      roof: Math.floor(r() * 3), // near-layer rooftop prop kind: 0 AC, 1 pipe, 2 TV antenna
    });
  }
  return layer;
}

const LAYER_FAR = buildLayer(8, 120, 300, 1);
const LAYER_MID = buildLayer(6, 190, 400, 2);
const LAYER_NEAR = buildLayer(5, 260, 470, 3);

// Neon signs mounted on the mid/near buildings (original names only).
// RAMEN sits at the far left and 24H at the far right so neither sits
// behind a fighter's name label or a super callout in the middle arena.
// BAR (top centre, clear of timer/banner) and GYM (left, clear of the
// combo plate and fighter names) are the fix-round additions; the neon
// arrow at the far right points down the alley, clear of crates and
// P2's name label.
const SIGNS = [
  { text: "ALLEY KINGS", x: 150, y: 218, size: 34, color: "#ff2e63", phase: 0.0 },
  { text: "RAMEN", x: 30, y: 420, size: 26, color: "#ffd23f", phase: 1.3 },
  { text: "24H", x: 1120, y: 250, size: 30, color: "#38e1ff", phase: 2.1 },
  { text: "FIGHT CLUB", x: 1000, y: 300, size: 24, color: "#ff7a3c", phase: 0.7 },
  { text: "BAR", x: 600, y: 150, size: 22, color: "#ff5ea8", phase: 3.9 },
  { text: "GYM", x: 220, y: 300, size: 22, color: "#4dff88", phase: 5.1, erratic: true },
];

// Crowd silhouettes behind the fence (fixed x, bob phase per person).
// type: 0 tall, 1 short, 2 cap, 3 hoodie. arm: raised cheering arm.
// flash: camera flash that pops at irregular intervals.
const CROWD = [];
for (let i = 0; i < 16; i++) {
  CROWD.push({
    x: 60 + i * 76 + rand() * 30,
    h: 52 + rand() * 22,
    phase: rand() * Math.PI * 2,
    phone: rand() < 0.3,
    phoneArm: rand() * Math.PI,
    type: Math.floor(rand() * 4),
    jumpVar: rand(),
    arm: rand() < 0.28,
    flash: rand() < 0.14,
  });
}

// Puddle positions on the wet street.
const PUDDLES = [
  { x: 210, y: 648, rx: 90, ry: 9 },
  { x: 700, y: 662, rx: 120, ry: 10 },
  { x: 1080, y: 650, rx: 100, ry: 9 },
];

export function createStageState() {
  // Two rain layers: far = thin + slow, near = thick + fast.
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
  // Steam from two vents: the manhole (x ~420) and a wall vent (x ~900).
  // Each puff swirls sideways as it rises (berpilin).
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
  // Airborne litter: newspaper sheets fluttering above the street.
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

  // Rain falls diagonally (wind), wraps to the top. Near layer is
  // thicker and faster; far layer is thin and slow (depth).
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

  // Steam puffs rise from the two vents, swirling sideways as they
  // climb, growing and fading out, then restart at their vent.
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

  // Litter paper drifts along the street; airborne sheets flutter
  // above it, bobbing on the wind.
  for (const p of state.papers) {
    p.x += p.vx * dt;
    p.rot += p.spin * dt;
    if (p.air) p.y += Math.sin(state.t * 2.2 + p.seed) * 14 * dt;
    if (p.x > CONFIG.width + 20) {
      p.x = -20;
      if (p.air) p.y = 380 + rand() * 160;
    }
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

function drawBuildingLayer(ctx, layer, color, windowAlpha, t, blink) {
  const { floorY } = CONFIG;
  for (const b of layer) {
    ctx.fillStyle = color;
    ctx.fillRect(b.x, floorY - b.h, b.w, b.h);
    // Rooftop water tank silhouette (far/mid layers).
    if (b.tank) {
      ctx.fillStyle = color;
      ctx.fillRect(b.x + b.w * 0.2, floorY - b.h - 14, 20, 14);
      ctx.fillRect(b.x + b.w * 0.2 + 4, floorY - b.h - 18, 12, 4);
    }
    for (const w of b.windows) {
      if (!w.lit) continue;
      ctx.globalAlpha = windowAlpha;
      ctx.fillStyle = w.warm ? "#ffd76a" : "#9fd8ff";
      ctx.fillRect(w.x, w.y, w.w, w.h);
      // A watcher silhouetted in a lit window (mid layer).
      if (w.person) {
        ctx.fillStyle = "#1a1426";
        ctx.beginPath();
        ctx.arc(w.x + w.w / 2, w.y + w.h * 0.32, Math.min(3.5, w.w * 0.28), 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(w.x + w.w * 0.22, w.y + w.h * 0.5, w.w * 0.56, w.h * 0.5);
      }
    }
    ctx.globalAlpha = 1;
    if (b.antenna) {
      ctx.fillStyle = color;
      ctx.fillRect(b.x + b.w / 2 - 2, floorY - b.h - 24, 4, 24);
      // Far-layer beacons blink red; mid/near stay steady.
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

// Rooftop props on the near buildings: AC outdoor units, vent pipes,
// TV antennas — plus sagging power cables strung between rooftops.
function drawNearRoofs(ctx) {
  const { floorY } = CONFIG;
  for (const b of LAYER_NEAR) {
    const top = floorY - b.h;
    if (b.roof === 0) {
      // AC outdoor unit: box + fan circle + cross slats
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
      // Vent pipe + cap
      ctx.fillStyle = "#141a30";
      ctx.fillRect(b.x + b.w - 26, top - 26, 10, 26);
      ctx.fillRect(b.x + b.w - 30, top - 30, 18, 5);
    } else {
      // TV antenna: mast + three crossed elements, shrinking upward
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
  // Sagging power cables between adjacent near rooftops.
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

// Torn poster on a near-building wall: faded paper, jagged torn bottom,
// dark "text" bars. Original content only.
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
  // A curling corner, peeling off the wall.
  ctx.fillStyle = "rgba(230,225,210,0.9)";
  ctx.beginPath();
  ctx.moveTo(x + w, y);
  ctx.lineTo(x + w - 12, y);
  ctx.lineTo(x + w, y + 12);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// Neon sign with a soft flicker (never fully off, just breathing + rare dip).
// An erratic sign (GYM) drops out at irregular intervals.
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

// Neon arrow pointing down the alley (far right, clear of crates + names).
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
  const baseY = floorY - 74; // crowd stands behind the fence, feet hidden
  // Fence posts + rails
  ctx.fillStyle = "#0a0a10";
  for (let x = 20; x < CONFIG.width; x += 90) ctx.fillRect(x, baseY - 8, 5, 84);
  ctx.fillStyle = "#1c1c28";
  ctx.fillRect(0, baseY + 6, CONFIG.width, 5);
  ctx.fillRect(0, baseY + 34, CONFIG.width, 5);

  for (const person of CROWD) {
    // Cheer jump: high and synchronised during crowdCheer (KO / super),
    // taller for the excitable ones; small bob otherwise.
    const cheer = state.cheerT > 0 ? 30 + person.jumpVar * 16 : 3 * state.excitement;
    const jump = Math.abs(Math.sin(state.t * 3 + person.phase)) * cheer;
    const bob = Math.sin(state.t * 1.6 + person.phase) * 2;
    const y = baseY - jump - bob;
    // Type changes the silhouette: tall (+14), short (-12), cap, hoodie.
    const h = person.type === 0 ? person.h + 14 : person.type === 1 ? person.h - 12 : person.h;
    const halfW = person.type === 3 ? 19 : person.type === 1 ? 14 : 17;
    // Shoulders + head silhouette
    ctx.fillStyle = "#08080f";
    ctx.beginPath();
    ctx.ellipse(person.x, y + h - 12, halfW, 14, 0, Math.PI, 0);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(person.x, y + h - 30, 10, 0, Math.PI * 2);
    ctx.fill();
    if (person.type === 2) {
      // Cap: brim sticking out over the forehead
      ctx.fillRect(person.x - 11, y + h - 40, 24, 4);
      ctx.beginPath();
      ctx.arc(person.x, y + h - 34, 10, Math.PI, 0);
      ctx.fill();
    } else if (person.type === 3) {
      // Hoodie: pointed hood over the head
      ctx.beginPath();
      ctx.moveTo(person.x - 11, y + h - 26);
      ctx.quadraticCurveTo(person.x, y + h - 46, person.x + 11, y + h - 26);
      ctx.closePath();
      ctx.fill();
    }
    // Raised cheering arm (some of the crowd, higher during a cheer).
    if (person.arm) {
      const lift = state.cheerT > 0 ? 14 : 6;
      ctx.strokeStyle = "#08080f";
      ctx.lineWidth = 5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(person.x + 13, y + h - 20);
      ctx.lineTo(person.x + 22, y + h - 44 - lift);
      ctx.stroke();
      ctx.fillStyle = "#08080f";
      ctx.beginPath();
      ctx.arc(person.x + 22, y + h - 46 - lift, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    // Faint rim light from the neon
    ctx.strokeStyle = "rgba(255,46,99,0.5)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(person.x, y + h - 30, 10, Math.PI * 1.15, Math.PI * 1.7);
    ctx.stroke();
    // Raised phone = tiny glowing screen
    if (person.phone) {
      const px = person.x + 16;
      const py = y + h - 52 + Math.sin(state.t * 2 + person.phoneArm) * 3;
      ctx.fillStyle = "#cfe9ff";
      ctx.shadowColor = "#9fd8ff";
      ctx.shadowBlur = 8;
      ctx.fillRect(px - 3, py - 5, 7, 10);
      ctx.shadowBlur = 0;
      // Camera flash: a brief white starburst at irregular intervals.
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
  }
}

// Street props: dented trash can (left) + fire hydrant (right).
function drawStreetProps(ctx) {
  const { floorY } = CONFIG;
  // Trash can: dented metal cylinder with a loose lid.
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
  // Fire hydrant: red body, dome top, side caps.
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

  // Building layers: far (blinking beacons), mid, near (rooftop props).
  drawBuildingLayer(ctx, LAYER_FAR, "#1a1f38", 0.8, t, true);
  drawBuildingLayer(ctx, LAYER_MID, "#10142a", 0.9, t, false);
  drawBuildingLayer(ctx, LAYER_NEAR, "#0b0e22", 1.0, t, false);
  drawNearRoofs(ctx);
  // Neon signs sit on the NEAR buildings (drawn last so they stay visible).
  for (const sign of SIGNS) drawNeonSign(ctx, sign, t);
  drawNeonArrow(ctx, t);

  // Torn posters on the near-building walls (above the crowd's heads).
  drawTornPoster(ctx, 96, 470, 54, 72, "#8a7a5a");
  drawTornPoster(ctx, 1080, 458, 48, 64, "#5a6a8a");

  // Crowd behind the fence
  drawCrowd(ctx, state);

  // Wet street
  const street = ctx.createLinearGradient(0, floorY, 0, height);
  street.addColorStop(0, "#2a2531");
  street.addColorStop(1, "#0d0c12");
  ctx.fillStyle = street;
  ctx.fillRect(0, floorY, width, height - floorY);

  // Neon reflections smeared on the wet asphalt (now including the
  // new BAR + GYM signs).
  const reflections = [
    { x: 150, w: 150, color: "#ff2e63" },
    { x: 30, w: 90, color: "#ffd23f" },
    { x: 1120, w: 70, color: "#38e1ff" },
    { x: 1000, w: 130, color: "#ff7a3c" },
    { x: 600, w: 60, color: "#ff5ea8" },
    { x: 220, w: 60, color: "#4dff88" },
  ];
  for (const r of reflections) {
    const g = ctx.createLinearGradient(0, floorY, 0, floorY + 84);
    g.addColorStop(0, r.color + "55");
    g.addColorStop(1, r.color + "00");
    ctx.fillStyle = g;
    ctx.fillRect(r.x, floorY, r.w, 84);
  }

  // Puddles catching the neon: bright elongated streaks inside each
  // puddle + expanding rain-splash rings on the surface.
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
    // Neon streak: a tall thin smear of the nearest sign's colour.
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = puddleNeon[pi % puddleNeon.length];
    ctx.fillRect(p.x - 3, p.y - p.ry + 2, 6, (p.ry - 2) * 2);
    ctx.globalAlpha = 0.85;
    ctx.fillRect(p.x - 1, p.y - p.ry + 3, 2, (p.ry - 3) * 2);
    ctx.restore();
    // Rain splash rings, cycling deterministically with time.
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
  drawStreetProps(ctx);
  drawCrates(ctx, state);
  drawCrateDebris(ctx, state);
  drawPickups(ctx, state);
  drawPassingCar(ctx, state);

  // Steam rising from the manhole + wall vent — thicker now, two
  // columns of swirling puffs.
  for (const puff of state.steam) {
    ctx.fillStyle = `rgba(200,205,220,${0.16 * (1 - puff.life)})`;
    ctx.beginPath();
    ctx.arc(puff.x, puff.y, puff.r, 0, Math.PI * 2);
    ctx.arc(puff.x + 12, puff.y - 6, puff.r * 0.8, 0, Math.PI * 2);
    ctx.arc(puff.x - 10, puff.y - 10, puff.r * 0.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Drifting litter paper (ground + airborne fluttering sheets)
  ctx.fillStyle = "rgba(220,220,210,0.7)";
  for (const p of state.papers) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.fillRect(-5, -3, 10, 6);
    ctx.restore();
  }

  // Rain in two layers: far = thin, slow, faint; near = thick, fast, bright.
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
