// ALLEY KINGS — best-of-3 round flow (rounds.js).
// Pure logic: no canvas here. The loop (main.js) owns fighters + fx +
// stats; this module owns the round state machine:
//   intro -> fight -> roundEnd -> (next round intro | matchEnd)
// Timer runs on GAME time (the dt the loop passes in — already scaled by
// slow-mo and frozen by hitstop), never raw wall-clock.
// Super meter is KEPT between rounds (a comeback resource): resetRound
// restores HP + positions only. Per-round combo counters reset; cumulative
// match stats (damage dealt, max combo, blocks, parries...) are preserved
// for the results screen (session 6).

import { CONFIG } from "./config.js";

export const ROUND_INTRO_SECONDS = 1.0; // "ROUND N" banner, fighters frozen
export const ROUND_END_SECONDS = 2.2; // banner + KO pose before the next round
export const ROUND_END_FINAL_SECONDS = 4.5; // match-deciding KO: the banner
// + KO pose + result strip hold longer so the moment can be photographed
// (only the deciding round; every other round still ends after 2.2 s).
export const FIGHT_BANNER_SECONDS = 0.7; // "FIGHT!" flash at round start

export function createRounds() {
  return {
    round: 1,
    p1Wins: 0,
    p2Wins: 0,
    phase: "intro", // intro | fight | roundEnd | matchEnd
    phaseT: 0, // seconds spent in the current phase
    roundEndSeconds: ROUND_END_SECONDS, // hold of the CURRENT roundEnd
    // (ROUND_END_FINAL_SECONDS when this round decides the match)
    timeLeft: CONFIG.roundTime,
    banner: null, // { text, sub, color, life, maxLife } — drawn by render.js
    roundWinner: null, // "p1" | "p2" | "draw"
    reason: null, // "ko" | "time" | "double-ko"
    winner: null, // "p1" | "p2" once the match is decided
  };
}

function showBanner(r, text, sub, color, seconds) {
  r.banner = { text, sub: sub || "", color, life: seconds, maxLife: seconds };
}

// Reset one fighter to its round-start spot: full HP, neutral state, no
// knockback. Meter is deliberately KEPT (see header comment).
function resetFighter(f, x, facing) {
  f.hp = f.maxHp;
  f.x = x;
  f.yOffset = 0;
  f.vy = 0;
  f.kbVx = 0;
  f.grounded = true;
  f.state = "idle";
  f.stateT = 0;
  f.attack = null;
  f.attackHitDone = false;
  f.stunT = 0;
  f.koT = 0;
  f.hitFlashT = 0;
  f.blockFlashT = 0;
  f.facing = facing;
}

// Reset positions + HP for a fresh round. `s1`/`s2` are the combat stats:
// only the live combo counter resets — cumulative match stats stay for the
// results screen (session 6).
export function resetRound(r, p1, p2, s1, s2) {
  resetFighter(p1, 380, 1);
  resetFighter(p2, 900, -1);
  if (s1) { s1.hits = 0; s1.lastHitT = -99; }
  if (s2) { s2.hits = 0; s2.lastHitT = -99; }
  r.timeLeft = CONFIG.roundTime;
  r.roundWinner = null;
  r.reason = null;
}

// Start round `r.round`: intro banner, fighters frozen for 1 s.
export function startRound(r, p1, p2, s1, s2) {
  resetRound(r, p1, p2, s1, s2);
  r.phase = "intro";
  r.phaseT = 0;
  showBanner(r, `ROUND ${r.round}`, "", "#ffd23f", ROUND_INTRO_SECONDS);
}

// Whole-match reset (rematch): pips + round + winner cleared, round 1
// starts. Meter resets on a fresh match (kept only BETWEEN rounds).
export function resetMatch(r, p1, p2, s1, s2) {
  r.round = 1;
  r.p1Wins = 0;
  r.p2Wins = 0;
  r.winner = null;
  if (p1) p1.meter = 0;
  if (p2) p2.meter = 0;
  startRound(r, p1, p2, s1, s2);
}

// End the current round. Called once, by checkRoundEnd; `fx` may be null in
// headless tests (slow-mo then only fires from combat.js).
export function endRound(r, winner, reason, fx, p1, p2) {
  if (r.phase !== "fight") return;
  r.phase = "roundEnd";
  r.phaseT = 0;
  r.roundWinner = winner;
  r.reason = reason;
  // A round win that decides the match holds the banner + KO pose longer
  // (ROUND_END_FINAL_SECONDS); every other round keeps the 2.2 s hold.
  const decides =
    (winner === "p1" ? r.p1Wins : winner === "p2" ? r.p2Wins : -1) + 1 >= CONFIG.roundsToWin;
  r.roundEndSeconds = decides ? ROUND_END_FINAL_SECONDS : ROUND_END_SECONDS;
  if (reason === "ko") {
    const w = winner === "p1" ? p1 : p2;
    showBanner(r, "K.O.!", `${w.name} WINS THE ROUND`, "#ff2e63", r.roundEndSeconds);
    // combat.js already fired the KO slow-mo on the hit; re-trigger here so
    // a KO by any path (chip, timeout edge) still gets the 0.8 s slow-mo.
    if (fx) fx.triggerSlowMo(CONFIG.koSlowMoSeconds, CONFIG.slowMoScale);
  } else if (reason === "time") {
    if (winner === "draw") {
      showBanner(r, "TIME UP", "DRAW — ROUND REPLAY", "#ffd23f", r.roundEndSeconds);
    } else {
      const w = winner === "p1" ? p1 : p2;
      showBanner(r, "TIME UP", `${w.name} WINS — MORE HEALTH`, "#ffd23f", r.roundEndSeconds);
    }
  } else { // double-ko
    showBanner(r, "DOUBLE K.O.", "DRAW — ROUND REPLAY", "#ff7a3c", r.roundEndSeconds);
  }
}

// Award the finished round: a pip to the winner (none on a draw), then
// either the match ends (2 wins) or the next round starts. A draw replays
// the SAME round number.
export function awardRoundWin(r, p1, p2, s1, s2) {
  if (r.roundWinner === "p1") r.p1Wins += 1;
  else if (r.roundWinner === "p2") r.p2Wins += 1;
  if (r.p1Wins >= CONFIG.roundsToWin || r.p2Wins >= CONFIG.roundsToWin) {
    r.winner = r.p1Wins >= CONFIG.roundsToWin ? "p1" : "p2";
    r.phase = "matchEnd";
    r.phaseT = 0;
    r.banner = null;
    return;
  }
  if (r.roundWinner !== "draw") r.round += 1;
  startRound(r, p1, p2, s1, s2);
}

// Per-frame check during "fight": KO / double KO / time up. TIME UP with
// equal HP is a draw (round replays, no pip).
export function checkRoundEnd(r, p1, p2, fx) {
  if (r.phase !== "fight") return;
  const p1Dead = p1.hp <= 0;
  const p2Dead = p2.hp <= 0;
  if (p1Dead && p2Dead) { endRound(r, "draw", "double-ko", fx, p1, p2); return; }
  if (p1Dead) { endRound(r, "p2", "ko", fx, p1, p2); return; }
  if (p2Dead) { endRound(r, "p1", "ko", fx, p1, p2); return; }
  if (r.timeLeft <= 0) {
    if (p1.hp === p2.hp) endRound(r, "draw", "time", fx, p1, p2);
    else endRound(r, p1.hp > p2.hp ? "p1" : "p2", "time", fx, p1, p2);
  }
}

// Per-frame update: timer (fight phase only, game time), phase transitions,
// banner decay. `s1`/`s2` are the combat stats passed through to startRound.
export function updateRounds(r, dt, p1, p2, fx, s1, s2) {
  r.phaseT += dt;
  if (r.banner) {
    r.banner.life -= dt;
    if (r.banner.life <= 0) r.banner = null;
  }
  if (r.phase === "intro") {
    if (r.phaseT >= ROUND_INTRO_SECONDS) {
      r.phase = "fight";
      r.phaseT = 0;
      showBanner(r, "FIGHT!", "", "#ffd23f", FIGHT_BANNER_SECONDS);
    }
    return;
  }
  if (r.phase === "fight") {
    r.timeLeft = Math.max(0, r.timeLeft - dt);
    checkRoundEnd(r, p1, p2, fx);
    return;
  }
  if (r.phase === "roundEnd") {
    if (r.phaseT >= r.roundEndSeconds) awardRoundWin(r, p1, p2, s1, s2);
    return;
  }
  // matchEnd: frozen until main.js rematches (Enter).
}
