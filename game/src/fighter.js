
import { CONFIG } from "./config.js";

export const FIGHTER_DEFS = {
  RAKA: {
    label: "RAKA",
    title: "Muay Thai",
    walkSpeed: 260,
    jumpVelocity: 780,
    weight: 1.25, 
    width: 118,
    height: 252,
    visual: { shoulder: 1.06, torso: 1.06, legBulk: 1.10, head: 1.0, hunch: 0, muscle: 1.15 },
    moves: {
      jab: { startup: 6, active: 3, recovery: 10, range: 100, damage: 8, knockback: 140, hitstop: "light", heavy: false },
      kick: { startup: 11, active: 4, recovery: 16, range: 128, damage: 14, knockback: 320, hitstop: "heavy", heavy: true },
    },
    superName: "LUTUT API",
  },
  BIMA: {
    label: "BIMA",
    title: "Pencak Silat",
    walkSpeed: 380,
    jumpVelocity: 880,
    weight: 0.85, 
    width: 104,
    height: 228,
    visual: { shoulder: 0.82, torso: 0.84, legBulk: 0.84, head: 0.94, hunch: 0.10, muscle: 1.0 },
    moves: {
      jab: { startup: 4, active: 3, recovery: 7, range: 84, damage: 5, knockback: 110, hitstop: "light", heavy: false },
      kick: { startup: 8, active: 4, recovery: 11, range: 110, damage: 9, knockback: 240, hitstop: "heavy", heavy: true },
    },
    superName: "ANGIN SAKTI",
  },
  MIRA: {
    label: "MIRA",
    title: "The Viper",
    walkSpeed: 340,
    jumpVelocity: 840,
    weight: 0.95,
    width: 106,
    height: 234,
    visual: { shoulder: 0.9, torso: 0.9, legBulk: 0.92, head: 0.94, hunch: 0, muscle: 1.05 },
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
    weight: 1.5, 
    width: 128,
    height: 264,
    visual: { shoulder: 1.18, torso: 1.16, legBulk: 1.22, head: 1.06, hunch: 0.14, muscle: 1.3 },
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
    yOffset: 0, 
    vy: 0,
    kbVx: 0, 
    width: def.width,
    height: def.height,
    facing, 
    hp: CONFIG.maxHp,
    maxHp: CONFIG.maxHp,
    meter: 0, 
    grounded: true,
    moving: false,
    walkPhase: 0,
    walkAmp: 0,
    landT: 0,
    state: "idle", 
    stateT: 0, 
    attack: null, 
    attackHitDone: false, 
    blockPressedT: -99, 
    blockFlashT: 0, 
    hitFlashT: 0, 
    stunT: 0, 
    koT: 0, 
    tauntCompleted: false, 
    superT: 0, 
    superLunge: 0, 
    superName: "", 
  };
}

export function canAct(f) {
  if (f.state === "ko") return false;
  if (f.stunT > 0) return false;
  if (f.state === "attack" || f.state === "taunt" || f.state === "super") return false;
  return true;
}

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

export function attackPhase(f) {
  if (f.state !== "attack" || !f.attack) return null;
  const { frame } = f.attack;
  const { startup, active } = f.attack.move;
  if (frame < startup) return "startup";
  if (frame < startup + active) return "active";
  return "recovery";
}

export function attackTotalFrames(f) {
  if (!f.attack) return 0;
  const m = f.attack.move;
  return m.startup + m.active + m.recovery;
}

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

export function getHurtbox(f) {
  return {
    x: f.x - f.width / 2,
    y: CONFIG.floorY + f.yOffset - f.height,
    w: f.width,
    h: f.height,
  };
}

export function updateFighter(f, dt, c) {
  f.stateT += dt;
  if (f.state !== "super" && f.superLunge) f.superLunge = 0; // reset if super was interrupted
  f.walkAmp += (((f.moving && f.state === "walk") ? 1 : 0) - (f.walkAmp || 0)) * Math.min(1, dt * 10);
  if (f.blockFlashT > 0) f.blockFlashT -= dt;
  if (f.hitFlashT > 0) f.hitFlashT -= dt;
  if (f.landT > 0) f.landT -= dt;
  if (f.stunT > 0) f.stunT -= dt;

  if (f.kbVx !== 0) {
    f.x += f.kbVx * dt;
    f.kbVx *= Math.pow(0.0001, dt); 
    if (Math.abs(f.kbVx) < 8) f.kbVx = 0;
  }

  f.blockPressedT += dt;
  const parryWindow = CONFIG.parryWindowFrames / 60;
  f.inParryWindow = f.state === "block" && f.blockPressedT <= parryWindow;

  if (f.state === "ko") {
    f.koT += dt;
    return;
  }

  if (f.state === "attack") {
    f.attack.frame += dt * 60;
    if (f.attack.frame >= attackTotalFrames(f)) {
      f.state = "idle";
      f.stateT = 0;
      f.attack = null;
    }
    if (!f.grounded) applyGravity(f, dt);
    return;
  }

  if (f.state === "super") {
    f.superT -= dt;
    // FIX5b: BIMA super dashes — one 12px lunge per hit (hitIdx 0..4), tracking
    // the defender's knockback recoil (~36px over the super) so BIMA stays
    // glued without passing through. Damage/hits/meter untouched (meter.js).
    if (f.name === "BIMA") {
      const idx = Math.min(4, Math.floor((f.stateT || 0) / 0.12));
      const done = f.superLunge || 0;
      if (idx > done) { f.x += f.facing * 12 * (idx - done); f.superLunge = idx; }
    }
    if (!f.grounded) applyGravity(f, dt);
    if (f.superT <= 0 && f.grounded) {
      f.state = "idle";
      f.stateT = 0;
      f.superName = "";
      f.superLunge = 0;
    }
    return;
  }

  if (f.state === "taunt") {
    if (f.stateT >= CONFIG.tauntSeconds) {
      f.state = "idle";
      f.stateT = 0;
      f.tauntCompleted = true;
    }
    if (!f.grounded) applyGravity(f, dt);
    return;
  }

  if (f.state === "hit") {
    if (f.stunT <= 0) {
      f.state = "idle";
      f.stateT = 0;
    }
    if (!f.grounded) applyGravity(f, dt);
    return;
  }

  if (c.blockPressed) {
    f.blockPressedT = 0;
    if (canAct(f) && f.grounded) {
      f.state = "block";
      f.stateT = 0;
    }
  }
  f.inParryWindow = f.state === "block" && f.blockPressedT <= parryWindow;
  if (f.state === "block") {
    if (!c.blockHeld || !f.grounded) {
      f.state = "idle";
      f.stateT = 0;
    }
    return;
  }

  if (c.tauntPressed && canAct(f) && f.grounded) {
    f.state = "taunt";
    f.stateT = 0;
    return;
  }

  if (c.jumpPressed && f.grounded && canAct(f)) {
    f.vy = -f.def.jumpVelocity;
    f.grounded = false;
    f.state = "jump";
    f.stateT = 0;
  }

  f.moving = c.move !== 0 && f.grounded;
  if (f.moving) {
    const dx = c.move * f.def.walkSpeed * dt;
    f.x += dx;
    f.walkPhase += dx / 28;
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

  if (!f.grounded) {
    applyGravity(f, dt);
    if (f.grounded && f.state === "jump") {
      f.state = "idle";
      f.stateT = 0;
    }
  }

  if (c.jabPressed) startAttack(f, "jab");
  else if (c.kickPressed) startAttack(f, "kick");

  if (!f.moving && (f.walkAmp || 0) < 0.15) {
    const near = Math.round(f.walkPhase / Math.PI) * Math.PI;
    f.walkPhase += (near - f.walkPhase) * Math.min(1, dt * 8);
  }

  const half = f.width / 2;
  f.x = Math.max(half + 20, Math.min(CONFIG.width - half - 20, f.x));
}

function applyGravity(f, dt) {
  f.vy += CONFIG.gravity * dt;
  f.yOffset += f.vy * dt;
  if (f.yOffset >= 0) {
    if (!f.grounded && f.vy > 100) f.landT = 0.28;
    f.yOffset = 0;
    f.vy = 0;
    f.grounded = true;
  }
}
