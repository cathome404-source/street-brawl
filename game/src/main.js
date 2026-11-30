
import { CONFIG } from "./config.js";
import { input } from "./input.js";
import { createStageState, updateStage, drawStage, drawStageLight, checkCrateHit, updatePickups, crowdCheer, resetCrates } from "./stage.js";
import { createFighter, updateFighter, getAttackBox } from "./fighter.js";
import { createCombatStats, resolveHit, updateDamageNumbers, drawDamageNumbers, spawnDamageNumber } from "./combat.js";
import { createEffects, updateEffects, drawEffects, drawAfterimages, drawKoResultStrip, shakeOffset } from "./effects.js";
import { createRounds, startRound, resetMatch, updateRounds } from "./rounds.js";
import { triggerSuper, updateTaunt } from "./meter.js";
import { initAudio, playPunch, playKick, playBlock, playParry, playKo, playBell, playSuper, playCheer, playPickup } from "./audio.js";
import { drawFighter, drawFighterGhost, drawHUD, drawRoundBanner } from "./render.js";
import { createSelect, resetSelect, attachSelectMouse, selectNames, updateSelect, drawSelect, drawVersus } from "./select.js";
import { computeGrade, updateResults, drawResults } from "./results.js";
import { getShotParam, seedRandom, shotConfig } from "./shots.js";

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
let gradeInfo = null; 
const params = new URLSearchParams(location.search);

const shotName = getShotParam();
let demoMode = params.get("demo"); 
let shotMode = false;
let shotCfg = null;
if (shotName) {
  shotCfg = shotConfig(shotName);
  if (shotCfg) {
    shotMode = true;
    seedRandom(20261130);
    demoMode = shotCfg.demo;
    fx.shotHold = true;
  }
}

if (shotCfg) {
  if (shotCfg.state === "select") {
    state = "select";
    Object.assign(select, shotCfg.selectPreset);
    applySelectChoices(); 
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
  const sr = Number(params.get("startRound") || "1");
  if (sr >= 2 && sr <= 3) {
    rounds.round = sr;
    rounds.p1Wins = sr - 1;
  }
  startRound(rounds, p1, p2, p1Stats, p2Stats);
}
let elapsed = 0;
let demoT = 0; 
let demoStep = 0;
let shotFreeze = false;
let koDustT = 0; 
let demoHold = { p1Block: false, p2Block: false };
let prevPhase = rounds.phase;
let last = performance.now();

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
    { t: 0.2, fn: () => { p1.x = 560; p2.x = 720; p2.hp = 14; } }, 
    { t: 0.5, fn: () => startAttackSafe(p1, "kick") },
    { t: 1.4, fn: () => startAttackSafe(p1, "kick") }, 
  ],
  super: [
    { t: 0.2, fn: () => { p1.x = 560; p2.x = 720; p1.meter = 1; } },
    { t: 0.6, fn: () => trySuper(p1, p2, p1Stats, p2Stats) },
  ],
  crate: [
    { t: 0.2, fn: () => { p1.x = 1060; p2.x = 1190; } },
    { t: 0.6, fn: () => startAttackSafe(p1, "kick") },
    { t: 1.0, fn: () => { p2.x = 700; } }, 
    { t: 2.0, fn: () => { p1.x = 1180; } },
  ],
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
    { t: 4.42, fn: () => { startAttackSafe(p2, "kick"); } },
    { t: 4.55, fn: () => { p2.x = 700; stage.carActive = true; stage.carX = 300; stage.carWash = 0.53; } },
  ],
  "shot-super": [
    { t: 0.2, fn: () => { p1.x = 560; p2.x = 720; p1.meter = 1; } },
    { t: 1.0, fn: () => trySuper(p1, p2, p1Stats, p2Stats) },
  ],
  "shot-ko": [
    { t: 0.2, fn: () => { p1.x = 560; p2.x = 720; } },
    { t: 0.3, fn: () => { p2.x = p1.x + 155; startAttackSafe(p1, "kick"); } },
    { t: 0.35, fn: () => { startAttackSafe(p2, "jab"); } },
    { t: 0.9, fn: () => { p2.x = p1.x + 155; startAttackSafe(p2, "jab"); } },
    { t: 1.5, fn: () => { p2.x = p1.x + 155; startAttackSafe(p2, "kick"); } },
    { t: 2.1, fn: () => { p2.x = p1.x + 155; startAttackSafe(p1, "jab"); } },
    { t: 2.55, fn: () => { p1.state = "block"; p1.stateT = 0; p1.blockPressedT = 0; demoHold.p1Block = true; } },
    { t: 2.7, fn: () => { p2.x = p1.x + 155; startAttackSafe(p2, "jab"); } },
    { t: 3.2, fn: () => { demoHold.p1Block = false; } },
    { t: 3.4, fn: () => { p2.x = p1.x + 155; startAttackSafe(p2, "jab"); } },
    { t: 3.43, fn: () => { p1.state = "block"; p1.stateT = 0; p1.blockPressedT = 0; demoHold.p1Block = true; } },
    { t: 4.0, fn: () => { demoHold.p1Block = false; } },
    { t: 4.1, fn: () => { p2.x = p1.x + 155; startAttackSafe(p1, "jab"); } },
    { t: 4.15, fn: () => { startAttackSafe(p2, "kick"); } },
    { t: 4.8, fn: () => { p2.x = p1.x + 155; startAttackSafe(p1, "jab"); } },
    { t: 4.83, fn: () => { p2.state = "block"; p2.stateT = 0; p2.blockPressedT = 0; demoHold.p2Block = true; } },
    { t: 5.3, fn: () => { demoHold.p2Block = false; } },
    { t: 5.35, fn: () => { p2.state = "block"; p2.stateT = 0; p2.blockPressedT = 0; demoHold.p2Block = true; } },
    { t: 5.5, fn: () => { p2.x = p1.x + 155; startAttackSafe(p1, "kick"); } },
    { t: 6.1, fn: () => { demoHold.p2Block = false; } },
    { t: 6.2, fn: () => { p2.meter = 1; trySuper(p2, p1, p2Stats, p1Stats); } },
    { t: 7.0, fn: () => { p1.meter = 1; trySuper(p1, p2, p1Stats, p2Stats); } },
    { t: 7.9, fn: () => { p2.hp = 14; } },
    { t: 8.0, fn: () => { p2.x = p1.x + 155; startAttackSafe(p1, "kick"); } },
  ],
};
function startAttackSafe(f, kind) {
  if (f.state === "ko" || f.state === "hit" || f.state === "attack") return;
  f.state = "attack";
  f.stateT = 0;
  f.attack = { kind, move: f.def.moves[kind], frame: 0 };
  f.attackHitDone = false;
}

function trySuper(attacker, defender, attackerStats, defenderStats) {
  const r = triggerSuper(attacker, defender, fx, stage, attackerStats, defenderStats);
  if (!r) return null;
  fx.addAfterimage(attacker);
  spawnDamageNumber(defender.x, CONFIG.floorY - defender.height * 0.7, String(r.damage), "#ffd23f", "#ff5a2e", 64, 1.4);
  playSuper();
  playCheer();
  crowdCheer(stage);
  if (r.ko) playKo();
  return r;
}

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
    blockHeld: input.held(player, "block") || demoHold[`${player}Block`],
    blockPressed: input.pressed(player, "block"),
    jabPressed: input.pressed(player, "jab"),
    kickPressed: input.pressed(player, "kick"),
    superPressed: input.pressed(player, "super"),
    tauntPressed: input.pressed(player, "taunt"),
  };
}

function resetMatchStats() {
  Object.assign(p1Stats, createCombatStats());
  Object.assign(p2Stats, createCombatStats());
  hud.p1Chip = 1;
  hud.p2Chip = 1;
}

function applySelectChoices() {
  const names = selectNames(select);
  p1 = createFighter(names.p1, 380, 1);
  p2 = createFighter(names.p2, 900, -1);
}

function startFreshMatch() {
  resetMatch(rounds, p1, p2, p1Stats, p2Stats);
  resetMatchStats();
  resetCrates(stage);
  gradeInfo = null;
  state = "fight";
}

function enterResults() {
  if (state === "results") return;
  const winnerIsP1 = rounds.winner === "p1";
  const winner = winnerIsP1 ? p1 : p2;
  const loser = winnerIsP1 ? p2 : p1;
  const wStats = winnerIsP1 ? p1Stats : p2Stats;
  gradeInfo = computeGrade(wStats, winnerIsP1 ? rounds.p1Wins : rounds.p2Wins, winner.hp);
  winner.x = 200;
  winner.facing = 1;
  loser.x = 980;
  loser.facing = -1;
  crowdCheer(stage);
  stage.excitement = 1;
  stage.cheerT = 3; 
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
  hud.p1Chip += (p1.hp / p1.maxHp - hud.p1Chip) * Math.min(1, dt * 2);
  hud.p2Chip += (p2.hp / p2.maxHp - hud.p2Chip) * Math.min(1, dt * 2);
}

function update(dt) {
  elapsed += dt;
  updateStage(stage, dt);
  if (shotFreeze) return;

  if (state === "title") {
    if (!shotMode && input.enterPressed()) {
      initAudio(); 
      resetSelect(select);
      state = "select";
    }
    return;
  }

  if (state === "select") {
    const wasPick = select.phase === "pick";
    const result = updateSelect(select, dt, input, { holdVersus: shotMode });
    if (wasPick && select.phase === "versus") applySelectChoices();
    if (result === "start") {
      applySelectChoices();
      startFreshMatch();
    }
    updateEffects(fx, dt);
    return;
  }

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

  if (fx.hitstopFrames > 0) {
    fx.hitstopFrames -= 1;
    updateEffects(fx, dt);
    return;
  }

  const sdt = dt * fx.timeScale;

  if (rounds.phase === "intro" && prevPhase !== "intro") {
    demoT = 0;
    demoStep = 0;
  }

  if (rounds.phase === "intro") {
    updateEffects(fx, sdt);
    updateRounds(rounds, sdt, p1, p2, fx, p1Stats, p2Stats);
    prevPhase = rounds.phase;
    syncHud(dt);
    return;
  }

  if (rounds.phase === "matchEnd") {
    updateEffects(fx, sdt);
    enterResults();
    prevPhase = rounds.phase;
    syncHud(dt);
    return;
  }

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
    updateFighter(p1, sdt, { ...c1, jabPressed: false, kickPressed: false });
    updateFighter(p2, sdt, { ...c2, jabPressed: false, kickPressed: false });
  }

  if (p1.state !== "ko") p1.facing = p2.x >= p1.x ? 1 : -1;
  if (p2.state !== "ko") p2.facing = p1.x >= p2.x ? 1 : -1;

  const minGap = (p1.width + p2.width) / 2;
  const gap = p2.x - p1.x;
  if (Math.abs(gap) < minGap) {
    const push = (minGap - Math.abs(gap)) / 2;
    const dir = gap >= 0 ? 1 : -1;
    p1.x -= push * dir;
    p2.x += push * dir;
  }

  if (rounds.phase === "fight") {
    const hit1 = resolveHit(p1, p2, fx, elapsed, p1Stats, p2Stats, stage);
    playHitSound(hit1, p1);
    if (hit1 && hit1.kind === "parry") fx.spawnParryBurst(p2.x, CONFIG.floorY - p2.height * 0.6);
    const hit2 = resolveHit(p2, p1, fx, elapsed, p2Stats, p1Stats, stage);
    playHitSound(hit2, p2);
    if (hit2 && hit2.kind === "parry") fx.spawnParryBurst(p1.x, CONFIG.floorY - p1.height * 0.6);

    if (c1.superPressed) trySuper(p1, p2, p1Stats, p2Stats);
    if (c2.superPressed) trySuper(p2, p1, p2Stats, p1Stats);

    for (const f of [p1, p2]) {
      const box = getAttackBox(f);
      if (box && checkCrateHit(stage, box)) {
        playPunch();
        fx.spawnDust((box.x + box.w / 2), CONFIG.floorY, 6);
      }
    }
  }

  updateTaunt(p1, p1Stats);
  updateTaunt(p2, p2Stats);

  const collected = updatePickups(stage, p1, p2, sdt);
  if (collected) playPickup();

  if (elapsed - p1Stats.lastHitT > CONFIG.comboResetSeconds) p1Stats.hits = 0;
  if (elapsed - p2Stats.lastHitT > CONFIG.comboResetSeconds) p2Stats.hits = 0;

  if (p1.grounded && p1._wasAirborne) fx.spawnDust(p1.x, CONFIG.floorY, 4);
  if (p2.grounded && p2._wasAirborne) fx.spawnDust(p2.x, CONFIG.floorY, 4);
  p1._wasAirborne = !p1.grounded;
  p2._wasAirborne = !p2.grounded;

  updateEffects(fx, sdt);
  updateDamageNumbers(sdt);
  if (shotMode && shotName === "fight" && !shotFreeze && demoT >= 5.1 && fx.bursts.length) shotFreeze = true;
  updateRounds(rounds, sdt, p1, p2, fx, p1Stats, p2Stats);

  if (shotMode && shotName === "ko" && rounds.phase === "roundEnd" && rounds.reason === "ko") {
    stage.cheerT = Math.max(stage.cheerT, 1.2);
    stage.excitement = 1;
    koDustT -= dt;
    if (koDustT <= 0) {
      const loser = rounds.roundWinner === "p1" ? p2 : p1;
      fx.spawnDust(loser.x, CONFIG.floorY, 8);
      koDustT = 0.35;
    }
  }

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

function drawKoStripIfNeeded(ctx) {
  if (rounds.phase !== "roundEnd" || rounds.reason !== "ko" || !rounds.roundWinner) return;
  const wIsP1 = rounds.roundWinner === "p1";
  const cur = wIsP1 ? rounds.p1Wins : rounds.p2Wins;
  if (cur + 1 < CONFIG.roundsToWin) return;
  const winner = wIsP1 ? p1 : p2;
  const wStats = wIsP1 ? p1Stats : p2Stats;
  const g = computeGrade(wStats, cur + 1, winner.hp);
  drawKoResultStrip(ctx, {
    winnerName: winner.name,
    p1Wins: wIsP1 ? cur + 1 : rounds.p1Wins,
    p2Wins: wIsP1 ? rounds.p2Wins : cur + 1,
    grade: g.grade,
    score: g.score,
    p1Dmg: p1Stats.damageDealt,
    p2Dmg: p2Stats.damageDealt,
    p1Hits: p1Stats.hitsLanded,
    p2Hits: p2Stats.hitsLanded,
    p1Parries: p1Stats.parries,
    p2Parries: p2Stats.parries,
    p1Supers: p1Stats.supersUsed || 0,
    p2Supers: p2Stats.supersUsed || 0,
    alpha: Math.min(1, rounds.phaseT * 2),
  });
}

function render() {
  const shake = shakeOffset(fx);
  ctx.save();
  ctx.translate(shake.x, shake.y);
  drawStage(ctx, elapsed, stage);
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
    drawKoStripIfNeeded(ctx);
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
