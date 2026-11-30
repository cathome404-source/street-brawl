
export function getShotParam() {
  return new URLSearchParams(location.search).get("shot");
}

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
