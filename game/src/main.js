// ALLEY KINGS — game loop (session 6: select + versus + results + shots).
// States: "title" -> "select" (pick / versus) -> "fight" (rounds sub-state:
// intro / fight / roundEnd / matchEnd) -> "results" (grade + stats).
// Rounds own the timer, pips, banners and the rematch flow; combat.js owns
// hit resolution, effects.js owns the KO slow-mo + shake. ?shot=select /
// fight / super / ko plays a deterministic autopilot scene and overrides
// keyboard input (shots.js).

import { CONFIG } from "./config.js";
import { input } from "./input.js";
import { createStageState, updateStage, drawStage, drawStageLight, checkCrateHit, updatePickups, crowdCheer, resetCrates } from "./stage.js";
import { createFighter, updateFighter, getAttackBox } from "./fighter.js";
import { createCombatStats, resolveHit, updateDamageNumbers, drawDamageNumbers, spawnDamageNumber } from "./combat.js";
import { createEffects, updateEffects, drawEffects, drawAfterimages, shakeOffset } from "./effects.js";
import { createRounds, startRound, resetMatch, updateRounds } from "./rounds.js";
import { triggerSuper, updateTaunt } from "./meter.js";
import { initAudio, playPunch, playKick, playBlock, playParry, playKo, playBell, playSuper, playCheer, playPickup } from "./audio.js";
import { drawFighter, drawFighterGhost, drawHUD, drawRoundBanner } from "./render.js";
import { createSelect, resetSelect, attachSelectMouse, selectNames, updateSelect, drawSelect, drawVersus } from "./select.js";
import { computeGrade, updateResults, drawResults } from "./results.js";
import { getShotParam, seedRandom, shotConfig } from "./shots.js";

// First user gesture (click / tap) unlocks WebAudio — initAudio is a safe
// no-op until the browser allows the context.
window.addEventListener("pointerdown", () => initAudio());

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

let p1 = createFighter("RUST", 380, 1);
let p2 = createFighter("VOLT", 900, -1);
const p1Stats = createCombatStats();
const p2Stats = createCombatStats();
const fx = createEffects();
const stage = createStageState();
const rounds = createRounds();
const select = createSelect();
attachSelectMouse(canvas, select);

// HUD state: chip ghost drains slowly toward real hp; meter/combo come
// straight from the live combat stats; timer/pips/round from rounds.js.
const hud = {
  timeLeft: CONFIG.roundTime,
  round: 1,
  p1Rounds: 0,
  p2Rounds: 0,
  p1Combo: 0,
  p2Combo: 0,
  p1Meter: 0,
  p2Meter: 0,
  p1Chip: 1,
  p2Chip: 1,
};

let state = "title";
let gradeInfo = null; // { grade, score } for the results screen
const params = new URLSearchParams(location.search);

// --- deterministic screenshot scenes (?shot=) ---------------------------
// A shot scene seeds Math.random, jumps straight to its state and plays a
// fixed autopilot script; keyboard input is ignored while it runs.
const shotName = getShotParam();
let demoMode = params.get("demo"); // "1" = scripted brawl, "ko" = scripted KO
let shotMode = false;
let shotCfg = null;
if (shotName) {
  shotCfg = shotConfig(shotName);
  if (shotCfg) {
    shotMode = true;
    seedRandom(20261130);
    demoMode = shotCfg.demo;
  }
}

if (shotCfg) {
  if (shotCfg.state === "select") {
    state = "select";
    Object.assign(select, shotCfg.selectPreset);
    applySelectChoices(); // fighters for the versus screen
  } else if (shotCfg.state === "fight") {
    state = "fight";
    if (shotCfg.roundsPreset) {
      rounds.round = shotCfg.roundsPreset.round;
      rounds.p1Wins = shotCfg.roundsPreset.p1Wins;
    }
    startRound(rounds, p1, p2, p1Stats, p2Stats);
  }
} else if (params.get("fight")) {
  state = "fight";
  // Debug hook for screenshots: ?startRound=2 starts the match at round 2
  // with P1 already one round up.
  const sr = Number(params.get("startRound") || "1");
  if (sr >= 2 && sr <= 3) {
    rounds.round = sr;
    rounds.p1Wins = sr - 1;
  }
  startRound(rounds, p1, p2, p1Stats, p2Stats);
}
let elapsed = 0;
let demoT = 0; // seconds since the current round's fight phase began
let demoStep = 0;
// Scripted block holds for shot scenes: the demo sets a fighter's block
// state directly (bypassing the keyboard edge), and the hold keeps the
// block branch in fighter.js from dropping it the next frame. Lets a shot
// script stage a real parry (press) and a real block (hold) with the
// live combat rules — no input is faked, the keys just never go down.
let demoHold = { p1Block: false, p2Block: false };
let prevPhase = rounds.phase;
let last = performance.now();

// --- scripted demo fights: times are relative to the round's fight phase
// (demoT), so the 1 s "ROUND N" intro does not eat the script. ---
const demoScripts = {
  "1": [
    { t: 0.2, fn: () => { p1.x = 560; p2.x = 720; } },
    { t: 0.6, fn: () => startAttackSafe(p1, "jab") },
    { t: 1.1, fn: () => startAttackSafe(p2, "jab") },
    { t: 1.6, fn: () => startAttackSafe(p1, "kick") },
    { t: 2.2, fn: () => startAttackSafe(p2, "kick") },
    { t: 2.7, fn: () => startAttackSafe(p1, "jab") },
    { t: 3.1, fn: () => startAttackSafe(p1, "kick") },
    { t: 3.8, fn: () => startAttackSafe(p2, "jab") },
    { t: 4.3, fn: () => startAttackSafe(p1, "kick") },
  ],
  ko: [
    { t: 0.2, fn: () => { p1.x = 560; p2.x = 720; p2.hp = 14; } }, // one kick = KO
    { t: 0.5, fn: () => startAttackSafe(p1, "kick") },
    { t: 1.4, fn: () => startAttackSafe(p1, "kick") }, // backup if the first whiffs
  ],
  // Session 5: RUST super at full meter (aura + flash + callout + slow-mo).
  super: [
    { t: 0.2, fn: () => { p1.x = 560; p2.x = 720; p1.meter = 1; } },
    { t: 0.6, fn: () => trySuper(p1, p2, p1Stats, p2Stats) },
  ],
  // Session 5: RUST kicks the right-edge crate stack -> debris + pickup,
  // then walks onto the pickup to collect it.
  crate: [
    { t: 0.2, fn: () => { p1.x = 1060; p2.x = 1190; } },
    { t: 0.6, fn: () => startAttackSafe(p1, "kick") },
    { t: 1.0, fn: () => { p2.x = 700; } }, // VOLT steps away so the pickup is visible
    { t: 2.0, fn: () => { p1.x = 1180; } },
  ],
  // Session 6 (?shot=fight): mid-fight frame — p1 lands 7 hits (combo x7),
  // p2 answers twice, so at capture: p2 HP 26, p1 meter 0.54, a fresh
  // damage number + impact burst in frame. The defender is re-snapped
  // into range before every swing so knockback drift cannot whiff a hit.
  // Session 7 (cover staging): the duel detours to the right-edge crates
  // at the very end (t=4.3) — a kick smashes the top crate (debris +
  // health pickup fresh in frame) — and the passing car is forced into
  // the left half of the arena (carX 300) so its headlight sweep is in
  // the frame too. The detour is last so the debris is still flying at
  // capture (~0.3 s after the smash, debris lives 1.4–2.0 s).
  "shot-fight": [
    { t: 0.2, fn: () => { p1.x = 560; p2.x = 720; } },
    { t: 0.3, fn: () => { p2.x = p1.x + 155; startAttackSafe(p1, "jab"); } },
    { t: 0.7, fn: () => { p2.x = p1.x + 155; startAttackSafe(p2, "jab"); } },
    { t: 1.1, fn: () => { p2.x = p1.x + 155; startAttackSafe(p1, "kick"); } },
    { t: 1.75, fn: () => { p2.x = p1.x + 155; startAttackSafe(p1, "jab"); } },
    { t: 2.4, fn: () => { p2.x = p1.x + 155; startAttackSafe(p1, "kick"); } },
    { t: 3.05, fn: () => { p2.x = p1.x + 155; startAttackSafe(p1, "jab"); } },
    { t: 3.6, fn: () => { p2.x = p1.x + 155; startAttackSafe(p1, "jab"); } },
    { t: 4.3, fn: () => { p1.x = 1060; p2.x = 1150; startAttackSafe(p1, "kick"); } },
    { t: 4.55, fn: () => { p2.x = 700; stage.carActive = true; stage.carX = 300; stage.carWash = 0.53; } },
  ],
  // Session 6 (?shot=super): RUST's WRECKING BALL at full meter.
  // Fires at fight t=1.0 so the "FIGHT!" round banner (0.7 s) has faded
  // before the super callout lands — the two big texts must not overlap.
  "shot-super": [
    { t: 0.2, fn: () => { p1.x = 560; p2.x = 720; p1.meter = 1; } },
    { t: 1.0, fn: () => trySuper(p1, p2, p1Stats, p2Stats) },
  ],
  // Session 7 (?shot=ko): a real mini-brawl in round 2 (p1 already one
  // round up) that exercises block, parry, counter AND super before the
  // KO, so the results table shows no zeroes: P1 BLOCKS 1 (t=2.3, held
  // block long past the parry window), PARRIES 1 (t=1.5, P2's jab lands
  // inside the 8-frame parry window), COUNTERS 1 (t=2.9, P1's 6f jab
  // lands while P2's 8f kick is still winding up), SUPERS USED 1 (t=3.5,
  // WRECKING BALL), then a kick KO -> match ends 2-0 -> results screen.
  "shot-ko": [
    { t: 0.2, fn: () => { p1.x = 560; p2.x = 720; } },
    { t: 0.3, fn: () => { p2.x = p1.x + 155; startAttackSafe(p1, "jab"); } },
    { t: 0.9, fn: () => { p2.x = p1.x + 155; startAttackSafe(p1, "kick"); } },
    { t: 1.5, fn: () => { p2.x = p1.x + 155; startAttackSafe(p2, "jab"); } },
    { t: 1.53, fn: () => { p1.state = "block"; p1.stateT = 0; p1.blockPressedT = 0; demoHold.p1Block = true; } },
    { t: 2.3, fn: () => { p2.x = p1.x + 155; startAttackSafe(p2, "jab"); } },
    { t: 2.9, fn: () => { p2.x = p1.x + 155; startAttackSafe(p1, "jab"); } },
    { t: 2.95, fn: () => { demoHold.p1Block = false; startAttackSafe(p2, "kick"); } },
    { t: 3.5, fn: () => { p2.x = p1.x + 155; p1.meter = 1; trySuper(p1, p2, p1Stats, p2Stats); } },
    { t: 4.6, fn: () => { p2.hp = 14; } }, // set up the finishing kick
    { t: 4.8, fn: () => { p2.x = p1.x + 155; startAttackSafe(p1, "kick"); } },
  ],
};
function startAttackSafe(f, kind) {
  // Demo calls the fighter directly so the script works even mid-walk.
  if (f.state === "ko" || f.state === "hit" || f.state === "attack") return;
  f.state = "attack";
  f.stateT = 0;
  f.attack = { kind, move: f.def.moves[kind], frame: 0 };
  f.attackHitDone = false;
}

// Fire a super when the key/demo asks: meter.js decides if it may fire
// (full meter + in range); on success play the super sound + crowd cheer.
function trySuper(attacker, defender, attackerStats, defenderStats) {
  const r = triggerSuper(attacker, defender, fx, stage, attackerStats, defenderStats);
  if (!r) return null;
  // The super's total damage as one big floating number (supers land all
  // their hits at once in meter.js, so combat.js never spawns one).
  spawnDamageNumber(defender.x, CONFIG.floorY - defender.height * 0.7, String(r.damage), "#ffd23f", "#ff5a2e", 56, 1.4);
  playSuper();
  playCheer();
  crowdCheer(stage);
  if (r.ko) playKo();
  return r;
}

// Play the right sound for a resolved hit (combat.js returns the kind).
function playHitSound(result, attacker) {
  if (!result) return;
  const heavy = attacker.attack && attacker.attack.move && attacker.attack.move.heavy;
  if (result.kind === "hit" || result.kind === "counter") {
    if (heavy) playKick();
    else playPunch();
  } else if (result.kind === "block") playBlock();
  else if (result.kind === "parry") playParry();
  else if (result.kind === "ko") playKo();
}
function runDemo() {
  const script = demoScripts[demoMode];
  if (!script) return;
  while (demoStep < script.length && demoT >= script[demoStep].t) {
    script[demoStep].fn();
    demoStep++;
  }
}

function controlsFor(player) {
  let move = 0;
  if (input.held(player, "left")) move -= 1;
  if (input.held(player, "right")) move += 1;
  return {
    move,
    jumpPressed: input.pressed(player, "jump"),
    // Scripted shot scenes hold block via demoHold (see demoScripts);
    // a real key hold works exactly as before.
    blockHeld: input.held(player, "block") || demoHold[`${player}Block`],
    blockPressed: input.pressed(player, "block"),
    jabPressed: input.pressed(player, "jab"),
    kickPressed: input.pressed(player, "kick"),
    superPressed: input.pressed(player, "super"),
    tauntPressed: input.pressed(player, "taunt"),
  };
}

// Fresh match stats (rematch): cumulative counters reset too.
function resetMatchStats() {
  Object.assign(p1Stats, createCombatStats());
  Object.assign(p2Stats, createCombatStats());
  hud.p1Chip = 1;
  hud.p2Chip = 1;
}

// (Re)create the fighters from the select screen's choices.
function applySelectChoices() {
  const names = selectNames(select);
  p1 = createFighter(names.p1, 380, 1);
  p2 = createFighter(names.p2, 900, -1);
}

// Start a fresh match with the current fighters (select or rematch).
function startFreshMatch() {
  resetMatch(rounds, p1, p2, p1Stats, p2Stats);
  resetMatchStats();
  resetCrates(stage);
  gradeInfo = null;
  state = "fight";
}

// Match just ended (rounds.phase === "matchEnd"): grade the winner,
// erupt the crowd, pose the fighters for the results screen.
function enterResults() {
  if (state === "results") return;
  const winnerIsP1 = rounds.winner === "p1";
  const winner = winnerIsP1 ? p1 : p2;
  const loser = winnerIsP1 ? p2 : p1;
  const wStats = winnerIsP1 ? p1Stats : p2Stats;
  gradeInfo = computeGrade(wStats, winnerIsP1 ? rounds.p1Wins : rounds.p2Wins, winner.hp);
  // Results layout: winner standing left (clear of the grade badge at
  // x=330), loser lying right, table centre.
  winner.x = 200;
  winner.facing = 1;
  loser.x = 980;
  loser.facing = -1;
  crowdCheer(stage);
  stage.excitement = 1;
  stage.cheerT = 3; // crowd keeps jumping while the results are on screen
  state = "results";
}

function syncHud(dt) {
  hud.timeLeft = rounds.timeLeft;
  hud.round = rounds.round;
  hud.p1Rounds = rounds.p1Wins;
  hud.p2Rounds = rounds.p2Wins;
  hud.p1Combo = p1Stats.hits;
  hud.p2Combo = p2Stats.hits;
  hud.p1Meter = p1.meter;
  hud.p2Meter = p2.meter;
  // Chip ghost drains slowly toward the real hp.
  hud.p1Chip += (p1.hp / p1.maxHp - hud.p1Chip) * Math.min(1, dt * 2);
  hud.p2Chip += (p2.hp / p2.maxHp - hud.p2Chip) * Math.min(1, dt * 2);
}

function update(dt) {
  elapsed += dt;
  updateStage(stage, dt);

  if (state === "title") {
    if (!shotMode && input.enterPressed()) {
      initAudio(); // user gesture: unlock WebAudio
      resetSelect(select);
      state = "select";
    }
    return;
  }

  // --- character select + versus screen ---
  if (state === "select") {
    const wasPick = select.phase === "pick";
    const result = updateSelect(select, dt, input, { holdVersus: shotMode });
    // Both locked just now: build the fighters for the versus screen.
    if (wasPick && select.phase === "versus") applySelectChoices();
    if (result === "start") {
      applySelectChoices();
      startFreshMatch();
    }
    updateEffects(fx, dt);
    return;
  }

  // --- results screen: rematch (Enter) or change fighter (C) ---
  if (state === "results") {
    updateEffects(fx, dt);
    if (!shotMode) {
      const action = updateResults(input);
      if (action === "rematch") startFreshMatch();
      else if (action === "change") {
        resetSelect(select);
        state = "select";
      }
    }
    return;
  }

  // --- hitstop: freeze fighters + combat for N frames, render continues ---
  if (fx.hitstopFrames > 0) {
    fx.hitstopFrames -= 1;
    updateEffects(fx, dt);
    return;
  }

  // --- slow-mo scales the whole update (and the round timer with it) ---
  const sdt = dt * fx.timeScale;

  // A new round just started its intro: reset the demo clock/script.
  if (rounds.phase === "intro" && prevPhase !== "intro") {
    demoT = 0;
    demoStep = 0;
  }

  // --- intro: fighters frozen, banner shows, timer does not run ---
  if (rounds.phase === "intro") {
    updateEffects(fx, sdt);
    updateRounds(rounds, sdt, p1, p2, fx, p1Stats, p2Stats);
    prevPhase = rounds.phase;
    syncHud(dt);
    return;
  }

  // --- matchEnd: freeze the frame, then show the results screen ---
  if (rounds.phase === "matchEnd") {
    updateEffects(fx, sdt);
    enterResults();
    prevPhase = rounds.phase;
    syncHud(dt);
    return;
  }

  // --- fight + roundEnd: fighters live; hits only resolve during "fight" ---
  if (rounds.phase === "fight") {
    demoT += sdt;
    if (demoMode) runDemo();
  }
  const c1 = controlsFor("p1");
  const c2 = controlsFor("p2");
  if (rounds.phase === "fight") {
    updateFighter(p1, sdt, c1);
    updateFighter(p2, sdt, c2);
  } else {
    // roundEnd: the winner may still walk, but no new attacks land.
    updateFighter(p1, sdt, { ...c1, jabPressed: false, kickPressed: false });
    updateFighter(p2, sdt, { ...c2, jabPressed: false, kickPressed: false });
  }

  // Face the opponent (unless KO'd).
  if (p1.state !== "ko") p1.facing = p2.x >= p1.x ? 1 : -1;
  if (p2.state !== "ko") p2.facing = p1.x >= p2.x ? 1 : -1;

  // Push fighters apart so they cannot overlap.
  const minGap = (p1.width + p2.width) / 2;
  const gap = p2.x - p1.x;
  if (Math.abs(gap) < minGap) {
    const push = (minGap - Math.abs(gap)) / 2;
    const dir = gap >= 0 ? 1 : -1;
    p1.x -= push * dir;
    p2.x += push * dir;
  }

  // Resolve hits both ways (a move connects once per swing).
  if (rounds.phase === "fight") {
    playHitSound(resolveHit(p1, p2, fx, elapsed, p1Stats, p2Stats, stage), p1);
    playHitSound(resolveHit(p2, p1, fx, elapsed, p2Stats, p1Stats, stage), p2);

    // Super input: H (P1) / ; (P2) — only fires on a full meter, in range.
    if (c1.superPressed) trySuper(p1, p2, p1Stats, p2Stats);
    if (c2.superPressed) trySuper(p2, p1, p2Stats, p1Stats);

    // Crate smash: an active attack hitbox overlapping a live crate.
    for (const f of [p1, p2]) {
      const box = getAttackBox(f);
      if (box && checkCrateHit(stage, box)) {
        playPunch();
        fx.spawnDust((box.x + box.w / 2), CONFIG.floorY, 6);
      }
    }
  }

  // Taunt payout: meter +0.25 when the pose completes (meter.js).
  updateTaunt(p1, p1Stats);
  updateTaunt(p2, p2Stats);

  // Pickups: walk over one to collect it (health +10 / meter +50%).
  const collected = updatePickups(stage, p1, p2, sdt);
  if (collected) playPickup();

  // Combo counters decay when the chain goes quiet for >1.2 s.
  if (elapsed - p1Stats.lastHitT > CONFIG.comboResetSeconds) p1Stats.hits = 0;
  if (elapsed - p2Stats.lastHitT > CONFIG.comboResetSeconds) p2Stats.hits = 0;

  // Landing dust when a jump ends.
  if (p1.grounded && p1._wasAirborne) fx.spawnDust(p1.x, CONFIG.floorY, 4);
  if (p2.grounded && p2._wasAirborne) fx.spawnDust(p2.x, CONFIG.floorY, 4);
  p1._wasAirborne = !p1.grounded;
  p2._wasAirborne = !p2.grounded;

  updateEffects(fx, sdt);
  updateDamageNumbers(sdt);
  updateRounds(rounds, sdt, p1, p2, fx, p1Stats, p2Stats);

  // Round transitions, detected once: FIGHT! bell, KO crowd eruption.
  if (rounds.phase === "fight" && prevPhase === "intro") playBell();
  if (rounds.phase === "roundEnd" && prevPhase === "fight") {
    if (rounds.reason === "ko") {
      crowdCheer(stage);
      playCheer();
    } else {
      playBell();
    }
  }

  prevPhase = rounds.phase;
  syncHud(dt);
}

function render() {
  const shake = shakeOffset(fx);
  ctx.save();
  ctx.translate(shake.x, shake.y);
  drawStage(ctx, elapsed, stage);
  // Fighters stand in the arena on versus / fight / results — but NOT on
  // the pick screen, where the cards carry the portraits instead.
  const showFighters = state !== "select" || select.phase === "versus";
  if (showFighters) {
    drawAfterimages(ctx, fx, drawFighterGhost);
    drawFighter(ctx, p1, elapsed);
    drawFighter(ctx, p2, elapsed);
  }
  drawStageLight(ctx, stage);
  drawEffects(ctx, fx);
  drawDamageNumbers(ctx);
  if (state === "fight") {
    drawHUD(ctx, p1, p2, hud);
    drawRoundBanner(ctx, rounds);
  }
  ctx.restore();

  if (state === "select") {
    if (select.phase === "versus") drawVersus(ctx, select, elapsed);
    else drawSelect(ctx, select, elapsed);
  }

  if (state === "results" && gradeInfo) {
    drawResults(ctx, p1, p2, p1Stats, p2Stats, rounds, gradeInfo);
  }

  if (state === "title") {
    ctx.fillStyle = "rgba(5,5,12,0.66)";
    ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffd23f";
    ctx.font = "bold 96px sans-serif";
    ctx.shadowColor = "#ff2e63";
    ctx.shadowBlur = 30;
    ctx.fillText("ALLEY KINGS", CONFIG.width / 2, 280);
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 30px sans-serif";
    ctx.fillText("TWO-PLAYER FIGHTING GAME", CONFIG.width / 2, 340);
    ctx.font = "24px sans-serif";
    ctx.fillStyle = "#c8c8d8";
    ctx.fillText("P1: A/D move · W jump · F jab · G kick · H super · T taunt", CONFIG.width / 2, 430);
    ctx.fillText("P2: ←/→ move · ↑ jump · K jab · L kick · ; super · P taunt", CONFIG.width / 2, 466);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 32px sans-serif";
    ctx.fillText("PRESS ENTER TO FIGHT", CONFIG.width / 2, 540);
  }
}

function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  render();
  input.endFrame();
  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
