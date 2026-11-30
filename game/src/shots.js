// ALLEY KINGS — deterministic screenshot scenes (?shot=versus|fight|super|ko).
// Each scene drives the REAL game (real combat rules, real rounds, real
// supers) with a fixed autopilot script and a fixed random seed, so the
// same URL always renders the same frame. `?shot=` overrides keyboard
// input: the scenes play themselves and never advance past the target
// frame on their own (versus holds, results holds).
//
//   ?shot=select  — character select: all 4 fighter cards + KPI strip
//   ?shot=fight   — mid-fight: HP down, 7-hit combo live, meter >50%,
//                   damage number + impact burst in frame, crate smashed
//                   + pickup visible, passing car mid-arena
//   ?shot=super  — RUST's WRECKING BALL at full meter: flash + aura + callout
//   ?shot=ko     — the KO MOMENT (fix round): a real back-and-forth
//                   brawl in round 2 (P1 one round up) — P2 counter + clean
//                   hits + block + parry + super, P1 block + parry +
//                   counter + super, finishing kick KO -> 2-0. The deciding
//                   round's roundEnd hold is 4.5 s (rounds.js), so the
//                   "K.O.!" banner + result strip + fallen loser + cheering
//                   crowd photograph; the results screen follows after.

export function getShotParam() {
  return new URLSearchParams(location.search).get("shot");
}

// mulberry32 — replaces Math.random while a shot scene runs, so bursts,
// sparks, dust and debris land identically on every capture.
export function seedRandom(seed) {
  let a = seed >>> 0;
  Math.random = function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Static scene setup for each shot. `demo` names the autopilot script in
// main.js (times are seconds into the round's fight phase); `roundsPreset`
// is applied before the round starts; `selectPreset` pre-locks the select.
export function shotConfig(name) {
  switch (name) {
    case "select":
      return {
        state: "select",
        selectPreset: { p1: 0, p2: 1, p1Locked: false, p2Locked: false, phase: "pick", versusT: 0 },
        holdVersus: false,
        demo: null,
        roundsPreset: null,
      };
    case "fight":
      return { state: "fight", selectPreset: null, holdVersus: false, demo: "shot-fight", roundsPreset: null };
    case "super":
      return { state: "fight", selectPreset: null, holdVersus: false, demo: "shot-super", roundsPreset: null };
    case "ko":
      // P1 already one round up, so one real KO in round 2 ends the match
      // 2-0. The demo (main.js "shot-ko") is a back-and-forth brawl that
      // fills BOTH stats columns; the deciding round's roundEnd hold is
      // 4.5 s so the "K.O.!" banner + result strip stay up for the photo.
      return {
        state: "fight",
        selectPreset: null,
        holdVersus: false,
        demo: "shot-ko",
        roundsPreset: { p1Wins: 1, round: 2 },
      };
    default:
      return null;
  }
}
