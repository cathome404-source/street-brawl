// ALLEY KINGS — all tuning numbers in one place.
export const CONFIG = {
  // Arena
  width: 1280,
  height: 720,
  floorY: 620, // y of the street surface

  // Movement
  walkSpeed: 320, // px per second
  jumpVelocity: 820, // px per second upward
  gravity: 2400, // px per second squared

  // Fighter
  fighterWidth: 110,
  fighterHeight: 240,
  maxHp: 100,

  // Combat tuning (frames @ 60fps unless noted)
  parryWindowFrames: 8, // block pressed this many frames before a hit = parry
  parryStunSeconds: 0.5, // attacker stunned after being parried
  parryMeterBonus: 0.12, // meter gained by the parrying fighter (0..1)
  counterMultiplier: 1.5, // damage x1.5 on counter hit
  chipFraction: 0.1, // blocked hit deals 10% damage
  comboResetSeconds: 1.2, // combo drops if no hit lands within this long
  hitstopLight: 3, // frames frozen on a light hit
  hitstopHeavy: 6, // frames frozen on a heavy hit / KO
  slowMoScale: 0.3, // timeScale during heavy-hit slow-mo
  slowMoSeconds: 0.25, // slow-mo length on a heavy hit
  koSlowMoSeconds: 0.8, // slow-mo length on KO
  hitstunLight: 0.22, // seconds defender cannot act after a light hit
  hitstunHeavy: 0.38, // seconds after a heavy hit
  blockstunSeconds: 0.18, // seconds defender cannot act after a blocked hit
  meterOnHitDealt: 0.06, // meter gained by the attacker per landed hit
  meterOnHitDealtHeavy: 0.1, // ... +0.10 when the landed hit was heavy
  meterOnHitTaken: 0.04, // meter gained by the defender per hit taken
  meterOnBlock: 0.02, // meter gained by the blocker per blocked hit
  meterOnTaunt: 0.25, // meter gained by a completed taunt
  tauntSeconds: 0.9, // taunt pose length (vulnerable the whole time)
  superSlowMoSeconds: 0.5, // cinematic slow-mo on every super
  superFlashSeconds: 0.45, // full-screen flash on every super

  // Stage pickups (stage.js)
  pickupHealth: 10, // HP restored by a health pickup
  pickupMeter: 0.5, // meter restored by a meter pickup
  pickupLifeSeconds: 8, // pickup vanishes after this long if not collected

  // Rounds / timer
  roundTime: 60, // seconds
  roundsToWin: 2,
};
