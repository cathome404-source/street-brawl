
import { CONFIG } from "./config.js";

export const ROUND_INTRO_SECONDS = 1.0; 
export const ROUND_END_SECONDS = 2.2; 
export const ROUND_END_FINAL_SECONDS = 4.5; 
export const FIGHT_BANNER_SECONDS = 0.7; 

export function createRounds() {
  return {
    round: 1,
    p1Wins: 0,
    p2Wins: 0,
    phase: "intro", 
    phaseT: 0, 
    roundEndSeconds: ROUND_END_SECONDS, 
    timeLeft: CONFIG.roundTime,
    banner: null, 
    roundWinner: null, 
    reason: null, 
    winner: null, 
  };
}

function showBanner(r, text, sub, color, seconds) {
  r.banner = { text, sub: sub || "", color, life: seconds, maxLife: seconds };
}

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

export function resetRound(r, p1, p2, s1, s2) {
  resetFighter(p1, 380, 1);
  resetFighter(p2, 900, -1);
  if (s1) { s1.hits = 0; s1.lastHitT = -99; }
  if (s2) { s2.hits = 0; s2.lastHitT = -99; }
  r.timeLeft = CONFIG.roundTime;
  r.roundWinner = null;
  r.reason = null;
}

export function startRound(r, p1, p2, s1, s2) {
  resetRound(r, p1, p2, s1, s2);
  r.phase = "intro";
  r.phaseT = 0;
  showBanner(r, `ROUND ${r.round}`, "", "#ffd23f", ROUND_INTRO_SECONDS);
}

export function resetMatch(r, p1, p2, s1, s2) {
  r.round = 1;
  r.p1Wins = 0;
  r.p2Wins = 0;
  r.winner = null;
  if (p1) p1.meter = 0;
  if (p2) p2.meter = 0;
  startRound(r, p1, p2, s1, s2);
}

function clampKoLoser(f) {
  if (!f || typeof f.x !== "number" || typeof f.height !== "number") return;
  const reach = f.height + 24;
  f.x = f.facing === -1 ? Math.min(CONFIG.width - reach, f.x) : Math.max(reach, f.x);
  f.x = Math.max(24, Math.min(CONFIG.width - 24, f.x));
}

function clampKo(r, p1, p2) {
  if (r.reason !== "ko" && r.reason !== "double-ko") return;
  if (r.reason === "double-ko") { clampKoLoser(p1); clampKoLoser(p2); }
  else if (r.roundWinner === "p1") clampKoLoser(p2);
  else if (r.roundWinner === "p2") clampKoLoser(p1);
}

export function endRound(r, winner, reason, fx, p1, p2) {
  if (r.phase !== "fight") return;
  r.phase = "roundEnd";
  r.phaseT = 0;
  r.roundWinner = winner;
  r.reason = reason;
  const decides =
    (winner === "p1" ? r.p1Wins : winner === "p2" ? r.p2Wins : -1) + 1 >= CONFIG.roundsToWin;
  r.roundEndSeconds = decides ? ROUND_END_FINAL_SECONDS : ROUND_END_SECONDS;
  if (reason === "ko") {
    const w = winner === "p1" ? p1 : p2;
    showBanner(r, "K.O.!", `${w.name} WINS THE ROUND`, "#ff2e63", r.roundEndSeconds);
    if (fx) fx.triggerSlowMo(CONFIG.koSlowMoSeconds, CONFIG.slowMoScale);
  } else if (reason === "time") {
    if (winner === "draw") {
      showBanner(r, "TIME UP", "DRAW — ROUND REPLAY", "#ffd23f", r.roundEndSeconds);
    } else {
      const w = winner === "p1" ? p1 : p2;
      showBanner(r, "TIME UP", `${w.name} WINS — MORE HEALTH`, "#ffd23f", r.roundEndSeconds);
    }
  } else { 
    showBanner(r, "DOUBLE K.O.", "DRAW — ROUND REPLAY", "#ff7a3c", r.roundEndSeconds);
  }
  clampKo(r, p1, p2);
}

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
    clampKo(r, p1, p2);
    if (r.phaseT >= r.roundEndSeconds) awardRoundWin(r, p1, p2, s1, s2);
    return;
  }
}
