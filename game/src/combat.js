// ALLEY KINGS — hit resolution, combos, counter hits, parry (combat.js).
// Pure logic: no canvas here except the damage-number drawing at the end.
// The game loop calls resolveHit(attacker, defender, ...) every frame while
// either fighter is in an attack's active frames; a move connects once.

import { CONFIG } from "./config.js";
import { attackPhase, getAttackBox, getHurtbox, startAttack } from "./fighter.js";
import { buildMeter, gainOnBlock, gainOnHitDealt, gainOnHitTaken, gainOnParry } from "./meter.js";

// Per-fighter combat stats, kept by main.js and passed in as `stats`:
// { hits (current combo), maxCombo, lastHitT, damageDealt, damageTaken,
//   blocks, parries, counters, koBy, supersUsed, taunts }.
export function createCombatStats() {
  return {
    hits: 0,
    maxCombo: 0,
    lastHitT: -99,
    damageDealt: 0,
    damageTaken: 0,
    blocks: 0,
    parries: 0,
    counters: 0,
    hitsLanded: 0,
    supersUsed: 0,
    taunts: 0,
  };
}

// Floating damage numbers (combat.js owns the list; render draws them).
const damageNumbers = [];

export function updateDamageNumbers(dt) {
  for (let i = damageNumbers.length - 1; i >= 0; i--) {
    const n = damageNumbers[i];
    n.life -= dt;
    n.y -= 55 * dt; // float upward
    if (n.life <= 0) damageNumbers.splice(i, 1);
  }
}

export function drawDamageNumbers(ctx) {
  for (const n of damageNumbers) {
    const a = Math.min(1, n.life / 0.35);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.textAlign = "center";
    ctx.font = `bold ${n.size}px sans-serif`;
    ctx.shadowColor = n.glow;
    ctx.shadowBlur = 14;
    ctx.fillStyle = n.color;
    ctx.fillText(n.text, n.x, n.y);
    ctx.lineWidth = 5;
    ctx.strokeStyle = "rgba(0,0,0,0.85)";
    ctx.strokeText(n.text, n.x, n.y);
    ctx.shadowBlur = 0;
    ctx.restore();
  }
}

export function spawnDamageNumber(x, y, text, color, glow, size, life = 0.9) {
  damageNumbers.push({ x, y, text, color, glow, size, life });
}

// True when the defender is in the startup frames of their own attack —
// hitting them now is a COUNTER HIT.
export function checkCounter(defender) {
  return defender.state === "attack" && attackPhase(defender) === "startup";
}

// True when the defender just pressed block (inside the parry window).
export function tryParry(defender) {
  return defender.state === "block" && defender.inParryWindow;
}

// Apply raw damage + knockback + hitstun to a fighter. Returns true when
// the hit KO'd them. `opts` = { knockback, hitstun, fromCounter }.
export function applyDamage(defender, damage, opts, fx, attackerStats) {
  const kb = (opts.knockback || 0) / defender.def.weight;
  defender.hp = Math.max(0, defender.hp - damage);
  defender.hitFlashT = 0.22;
  defender.kbVx = defender.facing === 1 ? -kb : kb; // knocked away from attacker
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
  defender.stunT = Math.max(defender.stunT, opts.hitstun || CONFIG.hitstunLight);
  return false;
}

// Start an attack for a fighter (thin wrapper so main.js only imports combat).
export function tryAttack(attacker, kind) {
  return startAttack(attacker, kind);
}

// Resolve one frame of combat between attacker and defender.
// `fx` = effects state (effects.js) — may be null in headless tests.
// `now` = match clock in seconds (combo timing). `stage` = stage state
// (crowd excitement) — may be null. Returns a result object describing
// what happened this frame, or null when nothing connected.
export function resolveHit(attacker, defender, fx, now, attackerStats, defenderStats, stage) {
  if (attacker.state !== "attack" || attacker.attackHitDone) return null;
  if (attackPhase(attacker) !== "active") return null;
  if (defender.state === "ko") return null;

  const box = getAttackBox(attacker);
  const hurt = getHurtbox(defender);
  if (!box) return null;
  const overlap =
    box.x < hurt.x + hurt.w && box.x + box.w > hurt.x &&
    box.y < hurt.y + hurt.h && box.y + box.h > hurt.y;
  if (!overlap) return null;

  attacker.attackHitDone = true;
  const move = attacker.attack.move;
  const cx = defender.facing === 1 ? hurt.x + hurt.w : hurt.x; // contact point, attacker side
  const cy = box.y + box.h / 2;

  // --- PARRY: defender pressed block within 8 frames of the hit ---
  if (tryParry(defender)) {
    defenderStats.parries += 1;
    gainOnParry(defender); // +0.12, owned by meter.js
    attacker.state = "hit";
    attacker.stateT = 0;
    attacker.attack = null;
    attacker.stunT = CONFIG.parryStunSeconds; // punish window for the defender
    attacker.hitFlashT = 0.15;
    if (fx) {
      fx.showCallout("PARRY!", "#38e1ff", "PUNISH WINDOW");
      fx.spawnSpark(cx, cy, "#38e1ff");
      fx.addShake(4, 0.18);
      fx.triggerHitstop(4);
    }
    if (stage) stage.excitement = Math.min(1, stage.excitement + 0.35);
    return { kind: "parry", damage: 0, counter: false };
  }

  // --- COUNTER HIT: defender was starting their own attack ---
  const isCounter = checkCounter(defender);
  let damage = move.damage;
  if (isCounter) {
    damage = Math.round(damage * CONFIG.counterMultiplier);
    attackerStats.counters += 1;
  }

  // --- BLOCK: chip damage only, guard spark, blockstun ---
  if (defender.state === "block") {
    const chip = Math.max(1, Math.round(damage * CONFIG.chipFraction));
    defender.hp = Math.max(0, defender.hp - chip);
    defender.blockFlashT = 0.25;
    defender.stunT = Math.max(defender.stunT, CONFIG.blockstunSeconds);
    defenderStats.blocks += 1;
    defenderStats.damageTaken += chip;
    attackerStats.damageDealt += chip;
    buildMeter(attacker, CONFIG.meterOnHitDealt * 0.5);
    gainOnBlock(defender); // +0.02 to the blocker, owned by meter.js
    spawnDamageNumber(cx, cy - 30, `${chip}`, "#9fb2c8", "#38e1ff", 26);
    if (fx) {
      fx.spawnSpark(cx, cy, "#38e1ff");
      fx.addShake(2, 0.12);
      fx.triggerHitstop(2);
    }
    // Chip damage can still finish a fighter. (The "K.O.!" banner is owned
    // by rounds.js — combat only fires the slow-mo + shake here.)
    if (defender.hp <= 0) {
      defender.state = "ko";
      defender.stateT = 0;
      defender.koT = 0;
      defender.attack = null;
      if (fx) {
        fx.triggerSlowMo(CONFIG.koSlowMoSeconds, CONFIG.slowMoScale);
        fx.addShake(14, 0.5);
      }
      if (stage) stage.excitement = 1;
      return { kind: "ko", damage: chip, counter: false };
    }
    return { kind: "block", damage: chip, counter: false };
  }

  // --- CLEAN HIT ---
  const hitstun = move.heavy ? CONFIG.hitstunHeavy : CONFIG.hitstunLight;
  const ko = applyDamage(defender, damage, { knockback: move.knockback, hitstun }, fx, attackerStats);
  attackerStats.damageDealt += damage;
  attackerStats.hitsLanded += 1;
  defenderStats.damageTaken += damage;
  gainOnHitDealt(attacker, move.heavy); // +0.06, heavy +0.10
  gainOnHitTaken(defender); // +0.04

  // Combo: chain continues while hits land within 1.2 s of the last one.
  if (now - attackerStats.lastHitT <= CONFIG.comboResetSeconds) attackerStats.hits += 1;
  else attackerStats.hits = 1;
  attackerStats.lastHitT = now;
  attackerStats.maxCombo = Math.max(attackerStats.maxCombo, attackerStats.hits);

  // Damage number: gold for counter, white for normal, bigger for heavy.
  const numColor = isCounter ? "#ffd23f" : "#ffffff";
  const numGlow = isCounter ? "#ff5a2e" : "#ff2e63";
  const numSize = move.heavy ? 52 : 40;
  spawnDamageNumber(cx, cy - 34, `${damage}`, numColor, numGlow, numSize);

  if (fx) {
    fx.spawnImpactBurst(cx, cy, move.heavy ? 2 : 1);
    fx.spawnSpark(cx, cy, isCounter ? "#ffd23f" : "#ffffff");
    fx.spawnDust(defender.x, CONFIG.floorY, move.heavy ? 10 : 5);
    fx.addShake(move.heavy ? 9 : 4, move.heavy ? 0.28 : 0.15);
    fx.triggerHitstop(move.hitstop === "heavy" ? CONFIG.hitstopHeavy : CONFIG.hitstopLight);
    if (move.heavy) fx.triggerSlowMo(CONFIG.slowMoSeconds, CONFIG.slowMoScale);
    if (isCounter) fx.showCallout("COUNTER!", "#ffd23f", "x1.5 DAMAGE");
    if (ko) {
      // "K.O.!" banner is owned by rounds.js; combat fires slow-mo + shake.
      fx.triggerSlowMo(CONFIG.koSlowMoSeconds, CONFIG.slowMoScale);
      fx.addShake(14, 0.5);
      if (stage) stage.excitement = 1;
    }
    if (move.heavy) fx.addAfterimage(attacker);
  }
  if (stage) stage.excitement = Math.min(1, stage.excitement + (move.heavy ? 0.25 : 0.1));

  return { kind: ko ? "ko" : isCounter ? "counter" : "hit", damage, counter: isCounter };
}
