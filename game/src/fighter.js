// ALLEY KINGS — fighter state machine (fighter.js).
// Data-driven: every fighter's stats, palette refs and moves live here.
// States: idle / walk / jump / attack / block / hit / ko / taunt.
// Attack moves are frame data: startup (frames before the hit lands),
// active (frames the hitbox is live), recovery (frames before acting again).
// All four fighters are defined; RUST + VOLT are playable now, MIRA + BRUNO
// get their select slots in session 5-6 (their data already exists here).

import { CONFIG } from "./config.js";

// Move frame data: [startup, active, recovery] in frames @60fps.
export const FIGHTER_DEFS = {
  RUST: {
    label: "RUST",
    title: "Ex-Bouncer",
    walkSpeed: 260,
    jumpVelocity: 780,
    weight: 1.25, // knockback taken x0.8 (heavy body)
    width: 118,
    height: 252,
    // Visual identity (ART ONLY — no gameplay numbers): silhouette + kit.
    // shoulder/torso/legBulk multiply the drawn widths; hunch adds lean.
    visual: { shoulder: 1.06, torso: 1.06, legBulk: 1.06, head: 1.0, hunch: 0 },
    moves: {
      jab: { startup: 6, active: 3, recovery: 10, range: 100, damage: 8, knockback: 140, hitstop: "light", heavy: false },
      kick: { startup: 11, active: 4, recovery: 16, range: 128, damage: 14, knockback: 320, hitstop: "heavy", heavy: true },
    },
    superName: "WRECKING BALL",
  },
  VOLT: {
    label: "VOLT",
    title: "Street Dancer",
    walkSpeed: 380,
    jumpVelocity: 880,
    weight: 0.85, // knockback taken x1.15 (light body)
    width: 104,
    height: 228,
    visual: { shoulder: 0.82, torso: 0.84, legBulk: 0.84, head: 0.94, hunch: 0.02 },
    moves: {
      jab: { startup: 4, active: 3, recovery: 7, range: 84, damage: 5, knockback: 110, hitstop: "light", heavy: false },
      kick: { startup: 8, active: 4, recovery: 11, range: 110, damage: 9, knockback: 240, hitstop: "heavy", heavy: true },
    },
    superName: "LIGHTNING FLURRY",
  },
  MIRA: {
    label: "MIRA",
    title: "The Viper",
    walkSpeed: 340,
    jumpVelocity: 840,
    weight: 0.95,
    width: 106,
    height: 234,
    visual: { shoulder: 0.9, torso: 0.9, legBulk: 0.9, head: 0.94, hunch: 0 },
    moves: {
      jab: { startup: 5, active: 3, recovery: 8, range: 92, damage: 6, knockback: 130, hitstop: "light", heavy: false },
      kick: { startup: 9, active: 5, recovery: 13, range: 122, damage: 11, knockback: 280, hitstop: "heavy", heavy: true },
    },
    superName: "VIPER STORM",
  },
  BRUNO: {
    label: "BRUNO",
    title: "Brick",
    walkSpeed: 220,
    jumpVelocity: 720,
    weight: 1.5, // knockback taken x0.67 (giant body)
    width: 128,
    height: 264,
    visual: { shoulder: 1.18, torso: 1.16, legBulk: 1.16, head: 1.06, hunch: 0.14 },
    moves: {
      jab: { startup: 8, active: 3, recovery: 14, range: 108, damage: 11, knockback: 200, hitstop: "light", heavy: false },
      kick: { startup: 14, active: 4, recovery: 20, range: 134, damage: 18, knockback: 420, hitstop: "heavy", heavy: true },
    },
    superName: "DEMOLITION",
  },
};

export function createFighter(defName, x, facing) {
  const def = FIGHTER_DEFS[defName];
  return {
    name: def.label,
    def,
    x,
    yOffset: 0, // 0 = on the floor; negative while airborne
    vy: 0,
    kbVx: 0, // knockback velocity, decays fast
    width: def.width,
    height: def.height,
    facing, // 1 = faces right, -1 = faces left
    hp: CONFIG.maxHp,
    maxHp: CONFIG.maxHp,
    meter: 0, // 0..1 super meter (filled by combat; supers in session 5)
    grounded: true,
    moving: false,
    walkPhase: 0,
    // --- state machine ---
    state: "idle", // idle | walk | jump | attack | block | hit | ko | taunt
    stateT: 0, // seconds spent in the current state
    attack: null, // { kind, move, frame } while state === "attack"
    attackHitDone: false, // move already connected once this swing
    blockPressedT: -99, // seconds since the block key went down (parry window)
    blockFlashT: 0, // seconds left of the visible guard flash
    hitFlashT: 0, // seconds left of the white hit flash
    stunT: 0, // seconds left the fighter cannot act (hit/block/parry stun)
    koT: 0, // seconds since KO
    tauntCompleted: false, // set when a taunt pose finishes (meter.js pays it out)
    superT: 0, // seconds left of the super cinematic lock
    superName: "", // name of the super currently firing ("" when none)
  };
}

// True while the fighter can start a new action (not stunned, not KO'd,
// not mid-attack, not mid-taunt, not mid-super).
export function canAct(f) {
  if (f.state === "ko") return false;
  if (f.stunT > 0) return false;
  if (f.state === "attack" || f.state === "taunt" || f.state === "super") return false;
  return true;
}

// Start an attack; returns false when the fighter cannot attack right now.
export function startAttack(f, kind) {
  if (!canAct(f)) return false;
  const move = f.def.moves[kind];
  if (!move) return false;
  f.state = "attack";
  f.stateT = 0;
  f.attack = { kind, move, frame: 0 };
  f.attackHitDone = false;
  return true;
}

// Which phase of the current attack: "startup" | "active" | "recovery" | null.
export function attackPhase(f) {
  if (f.state !== "attack" || !f.attack) return null;
  const { frame } = f.attack;
  const { startup, active } = f.attack.move;
  if (frame < startup) return "startup";
  if (frame < startup + active) return "active";
  return "recovery";
}

// Total frames of the current attack (startup + active + recovery).
export function attackTotalFrames(f) {
  if (!f.attack) return 0;
  const m = f.attack.move;
  return m.startup + m.active + m.recovery;
}

// Attack hitbox in world coords while the move is in its active frames.
// The box starts at the fighter's front edge and reaches `range` forward;
// height covers the torso (jab) or the leg line (kick).
export function getAttackBox(f) {
  if (attackPhase(f) !== "active") return null;
  const move = f.attack.move;
  const front = f.x + (f.facing * f.width) / 2;
  const reach = move.range;
  const x = f.facing === 1 ? front : front - reach;
  const top = CONFIG.floorY + f.yOffset - f.height * (f.attack.kind === "kick" ? 0.62 : 0.82);
  const h = f.attack.kind === "kick" ? f.height * 0.34 : f.height * 0.26;
  return { x, y: top, w: reach, h };
}

// Hurtbox in world coords: the fighter's whole body.
export function getHurtbox(f) {
  return {
    x: f.x - f.width / 2,
    y: CONFIG.floorY + f.yOffset - f.height,
    w: f.width,
    h: f.height,
  };
}

// Per-frame update: timers, movement, gravity, attack frame advance.
// `c` = controls for this fighter: { move (-1/0/1), jumpPressed, blockHeld,
// blockPressed, jabPressed, kickPressed, tauntPressed }.
export function updateFighter(f, dt, c) {
  f.stateT += dt;
  if (f.blockFlashT > 0) f.blockFlashT -= dt;
  if (f.hitFlashT > 0) f.hitFlashT -= dt;
  if (f.stunT > 0) f.stunT -= dt;

  // Knockback slides the fighter and decays.
  if (f.kbVx !== 0) {
    f.x += f.kbVx * dt;
    f.kbVx *= Math.pow(0.0001, dt); // fast exponential decay
    if (Math.abs(f.kbVx) < 8) f.kbVx = 0;
  }

  // Parry window: block pressed within the last N frames (combat.js reads
  // this on the frame a hit lands). Computed before any early return so a
  // fighter holding block still reports it.
  f.blockPressedT += dt;
  const parryWindow = CONFIG.parryWindowFrames / 60;
  f.inParryWindow = f.state === "block" && f.blockPressedT <= parryWindow;

  if (f.state === "ko") {
    f.koT += dt;
    return;
  }

  // --- attack: advance frames, end at recovery ---
  if (f.state === "attack") {
    f.attack.frame += dt * 60;
    if (f.attack.frame >= attackTotalFrames(f)) {
      f.state = "idle";
      f.stateT = 0;
      f.attack = null;
    }
    // No walking / jumping mid-attack (air attacks keep their momentum).
    if (!f.grounded) applyGravity(f, dt);
    return;
  }

  // --- super: cinematic lock, frozen pose; RUST's leap lands via gravity.
  // The meter was already spent by meter.js; this only runs the pose out.
  if (f.state === "super") {
    f.superT -= dt;
    if (!f.grounded) applyGravity(f, dt);
    if (f.superT <= 0 && f.grounded) {
      f.state = "idle";
      f.stateT = 0;
      f.superName = "";
    }
    return;
  }

  // --- taunt: locked pose, CANNOT block (the block branch below is never
  // reached while taunting). On completion the meter payout is owned by
  // meter.js (updateTaunt reads f.tauntCompleted).
  if (f.state === "taunt") {
    if (f.stateT >= CONFIG.tauntSeconds) {
      f.state = "idle";
      f.stateT = 0;
      f.tauntCompleted = true;
    }
    if (!f.grounded) applyGravity(f, dt);
    return;
  }

  // --- hit stun: frozen, then back to idle ---
  if (f.state === "hit") {
    if (f.stunT <= 0) {
      f.state = "idle";
      f.stateT = 0;
    }
    if (!f.grounded) applyGravity(f, dt);
    return;
  }

  // --- block: hold to guard; fresh press opens the parry window ---
  if (c.blockPressed) {
    f.blockPressedT = 0;
    if (canAct(f) && f.grounded) {
      f.state = "block";
      f.stateT = 0;
    }
  }
  // Recompute now that the state may have just changed to "block", so the
  // parry window opens on the very frame the key goes down.
  f.inParryWindow = f.state === "block" && f.blockPressedT <= parryWindow;
  if (f.state === "block") {
    if (!c.blockHeld || !f.grounded) {
      f.state = "idle";
      f.stateT = 0;
    }
    return;
  }

  // --- taunt start ---
  if (c.tauntPressed && canAct(f) && f.grounded) {
    f.state = "taunt";
    f.stateT = 0;
    return;
  }

  // --- jump ---
  if (c.jumpPressed && f.grounded && canAct(f)) {
    f.vy = -f.def.jumpVelocity;
    f.grounded = false;
    f.state = "jump";
    f.stateT = 0;
  }

  // --- walk ---
  f.moving = c.move !== 0 && f.grounded;
  if (f.moving) {
    f.x += c.move * f.def.walkSpeed * dt;
    f.walkPhase += dt * 11;
    if (f.state !== "jump") {
      f.state = "walk";
    }
  } else if (f.state === "walk") {
    f.state = "idle";
    f.stateT = 0;
  }
  if (f.grounded && f.state !== "jump" && !f.moving && f.state !== "idle") {
    f.state = "idle";
  }

  // --- gravity ---
  if (!f.grounded) {
    applyGravity(f, dt);
    if (f.grounded && f.state === "jump") {
      f.state = "idle";
      f.stateT = 0;
    }
  }

  // --- attacks (ground or air) ---
  if (c.jabPressed) startAttack(f, "jab");
  else if (c.kickPressed) startAttack(f, "kick");

  // Keep inside the arena.
  const half = f.width / 2;
  f.x = Math.max(half + 20, Math.min(CONFIG.width - half - 20, f.x));
}

function applyGravity(f, dt) {
  f.vy += CONFIG.gravity * dt;
  f.yOffset += f.vy * dt;
  if (f.yOffset >= 0) {
    f.yOffset = 0;
    f.vy = 0;
    f.grounded = true;
  }
}
