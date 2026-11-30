// ALLEY KINGS — super meter, taunts, and the four character supers (meter.js).
// Pure logic + effect triggers: no canvas here, no DOM, no audio (audio.js
// owns sound). The loop (main.js) calls these; combat.js calls the meter
// gain helpers so every source of meter lives in one place.
//   meter gain:  deal a hit +0.06 (heavy +0.10) · take a hit +0.04
//                block +0.02 · parry +0.12 · taunt +0.25 (vulnerable)
//   meter full (1.0) -> SUPER READY: the fighter glows (effects.js aura)
//   and H / ; fires their super, spending the whole meter to 0.

import { CONFIG } from "./config.js";

// Super data per fighter: name, total damage, reach, and the cinematic
// colour of the flash / colour sweep. Damage is applied in hits so the
// combo counter, damage numbers and KO slow-mo all behave like normal hits.
export const SUPERS = {
  RUST: {
    name: "WRECKING BALL",
    color: "#ff5a2e",
    hits: [{ damage: 25 }],
    range: 150,
    blurb: "leaping overhead slam",
  },
  VOLT: {
    name: "LIGHTNING FLURRY",
    color: "#38e1ff",
    hits: [{ damage: 5 }, { damage: 5 }, { damage: 5 }, { damage: 5 }, { damage: 5 }],
    range: 170,
    blurb: "dash, 5-hit lightning combo",
  },
  MIRA: {
    name: "VIPER STORM",
    color: "#b07fff",
    hits: [{ damage: 6 }, { damage: 6 }, { damage: 6 }, { damage: 6 }],
    range: 140,
    blurb: "spinning multi-hit kick",
  },
  BRUNO: {
    name: "DEMOLITION",
    color: "#ffd23f",
    hits: [{ damage: 20 }],
    range: 160,
    blurb: "ground pound shockwave",
  },
};

// --- meter ---------------------------------------------------------------

// Add `amount` to a fighter's meter, clamped to 0..1. Returns the new value.
export function buildMeter(fighter, amount) {
  fighter.meter = Math.min(1, Math.max(0, fighter.meter + amount));
  return fighter.meter;
}

// Spend the whole meter (a super always costs 1.0). Returns false when the
// meter was not full.
export function spendMeter(fighter) {
  if (fighter.meter < 1) return false;
  fighter.meter = 0;
  return true;
}

export function isSuperReady(fighter) {
  return fighter.meter >= 1;
}

// Named gain helpers — one call site per source, so tuning lives in config.
export function gainOnHitDealt(fighter, heavy) {
  return buildMeter(fighter, heavy ? CONFIG.meterOnHitDealtHeavy : CONFIG.meterOnHitDealt);
}
export function gainOnHitTaken(fighter) {
  return buildMeter(fighter, CONFIG.meterOnHitTaken);
}
export function gainOnBlock(fighter) {
  return buildMeter(fighter, CONFIG.meterOnBlock);
}
export function gainOnParry(fighter) {
  return buildMeter(fighter, CONFIG.parryMeterBonus);
}

// --- taunt ---------------------------------------------------------------
// fighter.js sets `tauntCompleted` when the taunt pose finishes (it owns
// the state machine; meter.js owns the reward). Call once per frame per
// fighter; returns true on the frame the taunt pays out. While taunting
// the fighter cannot block — fighter.js returns early from the taunt state
// before the block branch, so a block press during a taunt does nothing.
export function updateTaunt(fighter, stats) {
  if (!fighter.tauntCompleted) return false;
  fighter.tauntCompleted = false;
  buildMeter(fighter, CONFIG.meterOnTaunt);
  if (stats) stats.taunts = (stats.taunts || 0) + 1;
  return true;
}

// --- supers --------------------------------------------------------------

// Apply one super hit to the defender (same shape as combat.applyDamage
// but local, so meter.js never imports combat.js). Returns true on KO.
function applySuperHit(defender, damage, knockback) {
  const kb = knockback / defender.def.weight;
  defender.hp = Math.max(0, defender.hp - damage);
  defender.hitFlashT = 0.25;
  defender.kbVx = defender.facing === 1 ? -kb : kb;
  if (defender.hp <= 0) {
    defender.state = "ko";
    defender.stateT = 0;
    defender.koT = 0;
    defender.attack = null;
    defender.kbVx = defender.facing === 1 ? -kb * 1.6 : kb * 1.6;
    return true;
  }
  defender.state = "hit";
  defender.stateT = 0;
  defender.attack = null;
  defender.stunT = Math.max(defender.stunT, 0.45);
  return false;
}

// Fire a fighter's super. Requires a full meter (spent to 0 on success).
// `fx` = effects state (may be null in headless tests), `stage` = stage
// state (crowd excitement, may be null), `attackerStats`/`defenderStats`
// = combat stats (may be null). Returns null when the super cannot fire
// (meter not full, attacker KO'd, or out of range — the meter is NOT spent
// on a whiffed/out-of-range super), otherwise a result object.
export function triggerSuper(attacker, defender, fx, stage, attackerStats, defenderStats) {
  if (!attacker || !defender) return null;
  if (attacker.state === "ko" || defender.state === "ko") return null;
  if (!isSuperReady(attacker)) return null;

  const def = SUPERS[attacker.name];
  if (!def) return null;

  // Range check first: a whiffed super keeps its meter.
  const gap = Math.abs(defender.x - attacker.x) - (attacker.width + defender.width) / 2;
  if (gap > def.range) return null;

  spendMeter(attacker);
  attacker.superName = def.name;

  // Cinematic lock: the attacker strikes a super pose for ~0.6 s and
  // cannot act (fighter.js freezes the "super" state, render.js draws the
  // extended pose + glow).
  attacker.state = "super";
  attacker.stateT = 0;
  attacker.attack = null;
  attacker.superT = 0.6;

  // Character flavour on the attacker before the hits land.
  const cx = defender.x;
  const cy = CONFIG.floorY - defender.height * 0.6;
  if (attacker.name === "VOLT") {
    // Lightning dash: close the gap in a blink, leave afterimages behind.
    attacker.x = defender.x - attacker.facing * (attacker.width / 2 + defender.width / 2 + 6);
    if (fx) {
      fx.addAfterimage(attacker);
      fx.addAfterimage({ ...attacker, x: attacker.x - attacker.facing * 70 });
      fx.addAfterimage({ ...attacker, x: attacker.x - attacker.facing * 140 });
    }
  } else if (attacker.name === "RUST") {
    // Wrecking Ball: leap up, slam down on the defender.
    attacker.yOffset = -70;
    attacker.vy = 0;
    attacker.grounded = false;
  }

  // The hits land.
  let totalDamage = 0;
  let ko = false;
  for (const hit of def.hits) {
    if (ko) break;
    totalDamage += hit.damage;
    ko = applySuperHit(defender, hit.damage, 420);
    if (attackerStats) {
      attackerStats.damageDealt += hit.damage;
      attackerStats.hitsLanded += 1;
    }
    if (defenderStats) defenderStats.damageTaken += hit.damage;
  }
  if (attackerStats) attackerStats.supersUsed = (attackerStats.supersUsed || 0) + 1;

  // Cinematic: flash + slow-mo + shake + colour sweep + super callout.
  if (fx) {
    fx.showCallout(def.name, def.color, "SUPER!");
    if (fx.triggerFlash) fx.triggerFlash(def.color, CONFIG.superFlashSeconds);
    fx.triggerSlowMo(CONFIG.superSlowMoSeconds, CONFIG.slowMoScale);
    fx.addShake(14, 0.5);
    fx.triggerHitstop(6);
    fx.spawnImpactBurst(cx, cy, 2);
    fx.spawnSpark(cx, cy, def.color);
    if (attacker.name === "BRUNO") fx.spawnDust(defender.x, CONFIG.floorY, 18);
    if (attacker.name === "VOLT") {
      for (let i = 0; i < 4; i++) fx.spawnSpark(cx + (i - 1.5) * 40, cy - i * 12, "#bff6ff");
    }
    if (ko) {
      fx.triggerSlowMo(CONFIG.koSlowMoSeconds, CONFIG.slowMoScale);
      fx.addShake(14, 0.5);
    }
  }
  if (stage) {
    stage.excitement = 1;
    if (stage.crowdCheerT !== undefined) stage.crowdCheerT = 1.2;
  }

  return { kind: "super", name: def.name, damage: totalDamage, ko };
}
