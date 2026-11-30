
import { CONFIG } from "./config.js";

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


export function buildMeter(fighter, amount) {
  fighter.meter = Math.min(1, Math.max(0, fighter.meter + amount));
  return fighter.meter;
}

export function spendMeter(fighter) {
  if (fighter.meter < 1) return false;
  fighter.meter = 0;
  return true;
}

export function isSuperReady(fighter) {
  return fighter.meter >= 1;
}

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

export function updateTaunt(fighter, stats) {
  if (!fighter.tauntCompleted) return false;
  fighter.tauntCompleted = false;
  buildMeter(fighter, CONFIG.meterOnTaunt);
  if (stats) stats.taunts = (stats.taunts || 0) + 1;
  return true;
}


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

export function triggerSuper(attacker, defender, fx, stage, attackerStats, defenderStats) {
  if (!attacker || !defender) return null;
  if (attacker.state === "ko" || defender.state === "ko") return null;
  if (!isSuperReady(attacker)) return null;

  const def = SUPERS[attacker.name];
  if (!def) return null;

  const gap = Math.abs(defender.x - attacker.x) - (attacker.width + defender.width) / 2;
  if (gap > def.range) return null;

  spendMeter(attacker);
  attacker.superName = def.name;

  attacker.state = "super";
  attacker.stateT = 0;
  attacker.attack = null;
  attacker.superT = 0.6;

  const cx = defender.x;
  const cy = CONFIG.floorY - defender.height * 0.6;
  if (attacker.name === "VOLT") {
    attacker.x = defender.x - attacker.facing * (attacker.width / 2 + defender.width / 2 + 6);
    if (fx) {
      fx.addAfterimage(attacker);
      fx.addAfterimage({ ...attacker, x: attacker.x - attacker.facing * 70 });
      fx.addAfterimage({ ...attacker, x: attacker.x - attacker.facing * 140 });
    }
  } else if (attacker.name === "RUST") {
    attacker.yOffset = -70;
    attacker.vy = 0;
    attacker.grounded = false;
  }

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
