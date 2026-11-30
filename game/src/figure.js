// ALLEY KINGS — figure.js (REDRAW)
// Pose adalah DATA, gambar adalah RENDER. File ini satu-satunya tempat
// figur digambar. render.js hanya memanggil solvePose + drawFigure.
//
// Ruang pose: asal di tengah kaki, +x ke arah hadap, +y KE ATAS, dalam
// satuan fraksi tinggi logis fighter (H). Solver mengembalikan koordinat
// kanvas-lokal (y negatif ke atas) yang sudah diskala H; drawFighter di
// render.js menerapkan skala visual 1,7x di atasnya. Hitbox tidak tersentuh:
// semua jangkauan serangan dalam ruang lokal = jangkauan logis / 1,7.
//
// Aturan yang dijaga file ini:
//  - renderer TIDAK bercabang pada state; ia hanya menerima POSE.
//  - def.visual TIDAK dibaca (proporsi baru tinggal di PROPS di bawah).
//  - tidak ada shadowBlur pada badan; shading = bentuk flat 3 nada.
//  - tidak ada createLinearGradient pada badan.
import { attackPhase } from "./fighter.js";

export const VISUAL_SCALE = 1.7;

// Proporsi baru per fighter (satuan lokal = px logis). shoulderSpan =
// rentang bahu penuh (lokal); headR = H/15 (diameter = H/7,5).
export const PROPS = {
  BIMA: {
    shoulderSpan: 55, torsoHalf: 22, hipY: 0.5, shoulderY: 0.82,
    thighW: 9, calfW: 7, armW: 7, foreW: 5.5, headK: 1.0,
    skin: "#c98d5f", skinShade: "#8a5a34", skinHi: "#e8b98a",
    main: "#0e7a6e", dark: "#07332f", light: "#5ee6d2", accent: "#ffd23f",
    pants: "#10241f", glow: "#2dd4bf", hair: "#1a0f08", extra: "#d4a017",
  },
  RAKA: {
    shoulderSpan: 71, torsoHalf: 28, hipY: 0.5, shoulderY: 0.82,
    thighW: 12, calfW: 10, armW: 9, foreW: 7.5, headK: 1.0,
    skin: "#c98d5f", skinShade: "#8a5a34", skinHi: "#e8b98a",
    main: "#c98d5f", dark: "#8a5a34", light: "#e8b98a", accent: "#ffd23f",
    pants: "#b91c1c", glow: "#ff7a1a", hair: "#1a0f08", extra: "#f5f0e6",
  },
  MIRA: {
    shoulderSpan: 52, torsoHalf: 20, hipY: 0.5, shoulderY: 0.82,
    thighW: 9, calfW: 7, armW: 6.5, foreW: 5, headK: 1.0,
    skin: "#c98d5f", skinShade: "#8a5a34", skinHi: "#e8b98a",
    main: "#7a3fd1", dark: "#3d1a75", light: "#b07fff", accent: "#7dff5e",
    pants: "#1c1426", glow: "#b07fff", hair: "#1c0f2e", extra: "#2f8f3a",
  },
  BRUNO: {
    shoulderSpan: 79, torsoHalf: 34, hipY: 0.5, shoulderY: 0.8,
    thighW: 14, calfW: 12, armW: 11, foreW: 9, headK: 1.0,
    skin: "#b98a5e", skinShade: "#7d5530", skinHi: "#d9b184",
    main: "#8a8f98", dark: "#43484f", light: "#c9ced6", accent: "#ffd23f",
    pants: "#2e2a1e", glow: "#ffd23f", hair: "#241a10", extra: "#f5f0e6",
  },
};

export function figureProps(name) {
  return PROPS[name] || PROPS.RAKA;
}

// ---------------------------------------------------------------- pose data
const J = ["hip", "chest", "head", "shF", "shB", "elF", "elB", "fiF", "fiB",
  "kneeF", "kneeB", "anF", "anB"];
const BASE = {
  hip: [0, 0.5], chest: [0.01, 0.8], head: [0.03, 0.93],
  shF: [0.09, 0.795], shB: [-0.09, 0.785],
  elF: [0.15, 0.67], elB: [-0.13, 0.65],
  fiF: [0.185, 0.71], fiB: [-0.15, 0.685],
  kneeF: [0.09, 0.25], kneeB: [-0.11, 0.235],
  anF: [0.15, 0.015], anB: [-0.17, 0.015],
  lean: 0.05, headTilt: 0.02, fistAngF: 0.3, fistAngB: -0.3,
};
function kf(over) {
  const p = {};
  for (const k of J) p[k] = over[k] ? [...over[k]] : [...BASE[k]];
  p.lean = over.lean ?? BASE.lean;
  p.headTilt = over.headTilt ?? BASE.headTilt;
  p.fistAngF = over.fistAngF ?? BASE.fistAngF;
  p.fistAngB = over.fistAngB ?? BASE.fistAngB;
  return p;
}
function lerpPose(a, b, u) {
  const p = {};
  for (const k of J) {
    p[k] = [a[k][0] + (b[k][0] - a[k][0]) * u, a[k][1] + (b[k][1] - a[k][1]) * u];
  }
  p.lean = a.lean + (b.lean - a.lean) * u;
  p.headTilt = a.headTilt + (b.headTilt - a.headTilt) * u;
  p.fistAngF = a.fistAngF + (b.fistAngF - a.fistAngF) * u;
  p.fistAngB = a.fistAngB + (b.fistAngB - a.fistAngB) * u;
  return p;
}
function segPose(keys, u) {
  // keys: [[u0, pose], [u1, pose], ...] terurut; interpolasi smoothstep.
  if (u <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) {
    const [u0, a] = keys[i];
    const [u1, b] = keys[i + 1];
    if (u <= u1) {
      const q = (u - u0) / (u1 - u0);
      const s = q * q * (3 - 2 * q);
      return lerpPose(a, b, s);
    }
  }
  return keys[keys.length - 1][1];
}
const clamp01 = (v) => Math.max(0, Math.min(1, v));

// --- keyframe idle: napas + geser berat (2 keyframe, loop sinus) ---
const IDLE_A = kf({});
const IDLE_B = kf({
  hip: [0.016, 0.5], chest: [0.015, 0.815], head: [0.035, 0.94],
  shF: [0.095, 0.81], shB: [-0.085, 0.8],
  fiF: [0.19, 0.73], fiB: [-0.155, 0.665],
  kneeF: [0.095, 0.25], kneeB: [-0.105, 0.235],
  lean: 0.06, headTilt: 0.05,
});
// --- keyframe jalan: 4 keyframe per siklus (kontak depan / lewat /
// kontak belakang / lewat). Kaki terangkat, pinggul counter-rotate. ---
const WALK = [
  kf({ // kontak depan
    hip: [0, 0.5], kneeF: [0.14, 0.27], anF: [0.24, 0.01],
    kneeB: [-0.14, 0.22], anB: [-0.22, 0.06],
    shF: [0.1, 0.79], shB: [-0.1, 0.79], elF: [0.12, 0.66], fiF: [0.15, 0.68],
    elB: [-0.16, 0.66], fiB: [-0.2, 0.7], chest: [0.03, 0.8], lean: 0.08,
  }),
  kf({ // lewat: kaki depan ayun, kaki belakang menolak (tumit naik)
    hip: [0.01, 0.51], kneeF: [0.12, 0.32], anF: [0.1, 0.12],
    kneeB: [-0.08, 0.18], anB: [-0.16, 0.09],
    shF: [0.08, 0.79], shB: [-0.08, 0.79], elF: [0.16, 0.67], fiF: [0.19, 0.7],
    elB: [-0.12, 0.65], fiB: [-0.14, 0.67], chest: [0.0, 0.8], lean: 0.07,
  }),
  kf({ // kontak belakang
    hip: [0, 0.5], kneeF: [-0.1, 0.22], anF: [-0.2, 0.06],
    kneeB: [0.12, 0.27], anB: [0.22, 0.01],
    shF: [0.06, 0.79], shB: [-0.06, 0.79], elF: [0.1, 0.66], fiF: [0.12, 0.68],
    elB: [-0.18, 0.66], fiB: [-0.22, 0.7], chest: [-0.02, 0.8], lean: 0.08,
  }),
  kf({ // lewat (kaki belakang ayun)
    hip: [-0.01, 0.51], kneeF: [-0.06, 0.18], anF: [-0.14, 0.09],
    kneeB: [0.1, 0.32], anB: [0.08, 0.12],
    shF: [0.08, 0.79], shB: [-0.08, 0.79], elF: [0.14, 0.67], fiF: [0.16, 0.7],
    elB: [-0.14, 0.65], fiB: [-0.17, 0.67], chest: [0.0, 0.8], lean: 0.07,
  }),
];
// --- lompat: ancang jongkok / naik tuck / puncak split / turun+land squash ---
const JUMP_CROUCH = kf({
  hip: [0, 0.4], chest: [-0.02, 0.7], head: [0.0, 0.83],
  shF: [0.05, 0.7], shB: [-0.12, 0.69], elF: [-0.02, 0.58], elB: [-0.2, 0.57],
  fiF: [-0.05, 0.55], fiB: [-0.24, 0.55],
  kneeF: [0.16, 0.2], kneeB: [-0.14, 0.19], anF: [0.2, 0.01], anB: [-0.2, 0.01],
  lean: 0.12, headTilt: 0.0,
});
const JUMP_RISE = kf({
  hip: [0, 0.5], chest: [0.02, 0.8], head: [0.04, 0.93],
  kneeF: [0.14, 0.38], kneeB: [-0.1, 0.34], anF: [0.16, 0.2], anB: [-0.12, 0.16],
  shF: [0.1, 0.79], shB: [-0.1, 0.78], elF: [0.16, 0.68], elB: [-0.14, 0.66],
  fiF: [0.19, 0.72], fiB: [-0.16, 0.7], lean: 0.04,
});
const JUMP_PEAK = kf({
  hip: [0, 0.5], chest: [0.02, 0.8], head: [0.04, 0.93],
  kneeF: [0.16, 0.3], kneeB: [-0.14, 0.28], anF: [0.24, 0.14], anB: [-0.22, 0.12],
  shF: [0.14, 0.76], shB: [-0.14, 0.76], elF: [0.22, 0.7], elB: [-0.22, 0.7],
  fiF: [0.26, 0.72], fiB: [-0.26, 0.72], lean: 0.03,
});
const JUMP_FALL = kf({
  hip: [0, 0.5], chest: [0.01, 0.8], head: [0.03, 0.93],
  kneeF: [0.12, 0.26], kneeB: [-0.12, 0.24], anF: [0.18, 0.04], anB: [-0.18, 0.04],
  shF: [0.1, 0.78], shB: [-0.1, 0.78], elF: [0.16, 0.66], elB: [-0.14, 0.65],
  fiF: [0.19, 0.7], fiB: [-0.16, 0.68], lean: 0.05,
});
const JUMP_LAND = kf({
  hip: [0, 0.44], chest: [0.0, 0.74], head: [0.02, 0.87],
  kneeF: [0.15, 0.22], kneeB: [-0.13, 0.21], anF: [0.18, 0.01], anB: [-0.18, 0.01],
  shF: [0.08, 0.74], shB: [-0.08, 0.73], elF: [0.12, 0.6], elB: [-0.12, 0.59],
  fiF: [0.15, 0.62], fiB: [-0.15, 0.61], lean: 0.1,
});
// --- block: jongkok menahan, kedua lengan bawah vertikal di depan wajah ---
const BLOCK = kf({
  hip: [0, 0.44], chest: [-0.01, 0.73], head: [0.0, 0.85],
  shF: [0.1, 0.73], shB: [-0.08, 0.72],
  elF: [0.17, 0.62], elB: [0.11, 0.6],
  fiF: [0.18, 0.83], fiB: [0.12, 0.81],
  kneeF: [0.15, 0.2], kneeB: [-0.13, 0.19], anF: [0.19, 0.01], anB: [-0.19, 0.01],
  lean: 0.1, headTilt: 0.12, fistAngF: -1.4, fistAngB: -1.4,
});
// --- hit: tekuk pinggang, kepala tersentak, lengan terlempar ---
const HIT = kf({
  hip: [0, 0.5], chest: [-0.07, 0.77], head: [-0.12, 0.9],
  shF: [0.02, 0.77], shB: [-0.14, 0.76],
  elF: [0.08, 0.88], elB: [-0.16, 0.7],
  fiF: [0.1, 0.97], fiB: [-0.18, 0.72],
  kneeF: [0.1, 0.24], kneeB: [-0.12, 0.22], anF: [0.16, 0.01], anB: [-0.18, 0.07],
  lean: -0.22, headTilt: -0.2, fistAngF: -1.0,
});
// --- KO: terhuyung / jatuh / terbaring ---
const KO_STAGGER = kf({
  hip: [0, 0.48], chest: [-0.06, 0.76], head: [-0.1, 0.88],
  kneeF: [0.1, 0.22], kneeB: [-0.12, 0.2], anF: [0.16, 0.01], anB: [-0.18, 0.05],
  shF: [0.0, 0.76], shB: [-0.12, 0.75], elF: [0.06, 0.86], elB: [-0.16, 0.7],
  fiF: [0.08, 0.94], fiB: [-0.18, 0.72], lean: -0.2, headTilt: -0.18,
});
const KO_LYING = kf({
  hip: [-0.3, 0.1], chest: [-0.58, 0.12], head: [-0.82, 0.1],
  shF: [-0.6, 0.14], shB: [-0.56, 0.08],
  elF: [-0.5, 0.18], elB: [-0.72, 0.06],
  fiF: [-0.45, 0.17], fiB: [-0.88, 0.03],
  kneeF: [-0.08, 0.17], kneeB: [-0.14, 0.06],
  anF: [0.1, 0.05], anB: [0.02, 0.02],
  lean: 0, headTilt: 0.35, fistAngF: 0.2, fistAngB: 0.2,
}); // bentangan: kepala -0,82H s/d kaki +0,10H = 0,92H (~357px BIMA, ~394px RAKA)
// --- taunt per fighter (2 keyframe osilasi) ---
function tauntPose(name, t) {
  const s = Math.sin(t * 6);
  const s2 = Math.sin(t * 10);
  if (name === "RAKA") {
    return kf({
      shF: [0.12, 0.78], elF: [0.2, 0.72], fiF: [0.14 + s * 0.01, 0.7],
      shB: [-0.08, 0.78], elB: [-0.14, 0.66], fiB: [-0.16, 0.68],
      chest: [0.03, 0.8], head: [0.05, 0.93], lean: 0.08, fistAngF: 0.9,
    });
  }
  if (name === "BIMA") {
    return kf({
      shF: [0.1, 0.78], elF: [0.18, 0.86], fiF: [0.2 + s2 * 0.02, 0.96],
      chest: [0.02, 0.8], head: [0.04, 0.93], headTilt: 0.12,
      lean: 0.04, fistAngF: -0.4,
    });
  }
  if (name === "MIRA") {
    return kf({
      shF: [0.1, 0.78], elF: [0.16, 0.68], fiF: [0.2, 0.7],
      shB: [-0.1, 0.78], elB: [-0.18, 0.86], fiB: [-0.22, 0.95],
      chest: [0.02, 0.8], head: [0.04, 0.93], headTilt: -0.12, lean: 0.02,
    });
  }
  return kf({ // BRUNO: pukul dada
    shF: [0.1, 0.78], elF: [0.14, 0.72], fiF: [0.08, 0.68 + s * 0.015],
    shB: [-0.1, 0.78], elB: [-0.14, 0.72], fiB: [-0.08, 0.68 + s * 0.015],
    chest: [0.03, 0.8], head: [0.04, 0.92], lean: 0.1, fistAngF: 0.9, fistAngB: 0.9,
  });
}

// ---------------------------------------------------------------- solver
export function solvePose(fighter, t, opts) {
  opts = opts || {};
  const H = fighter.height;
  const name = fighter.name;
  const st = opts.pose || fighter.state || "idle";
  const pr = figureProps(name);
  let p;
  let flags = { kneeFlame: false, spinArc: false, lying: false, rim: true };

  if (st === "walk" || (st === "idle" && fighter.moving)) {
    const ph = (((fighter.walkPhase || 0) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    const u = ph / (Math.PI * 2);
    const seg = Math.floor(u * 4) % 4;
    const q = (u * 4) % 1;
    const s = q * q * (3 - 2 * q);
    p = lerpPose(WALK[seg], WALK[(seg + 1) % 4], s);
  } else if (st === "jump") {
    const vy = fighter.vy || 0;
    if ((fighter.stateT || 0) < 0.05) p = JUMP_CROUCH;
    else if (vy < -150) p = JUMP_RISE;
    else if (vy > 150) p = JUMP_FALL;
    else p = JUMP_PEAK;
    if ((fighter.landT || 0) > 0) {
      const q = clamp01((fighter.landT || 0) / 0.28);
      p = lerpPose(JUMP_LAND, p, q);
    }
  } else if (st === "attack") {
    const phase = attackPhase(fighter);
    const am = fighter.attack && fighter.attack.move;
    const af = fighter.attack ? fighter.attack.frame : 0;
    const kind = fighter.attack ? fighter.attack.kind : "jab";
    const reach = am ? (fighter.width / 2 + am.range / VISUAL_SCALE) / H : 0.4;
    if (kind === "kick") {
      const chamber = kf({
        kneeF: [0.18, 0.44], anF: [0.18, 0.2],
        kneeB: [-0.1, 0.24], anB: [-0.18, 0.01],
        shF: [0.1, 0.79], elF: [0.16, 0.68], fiF: [0.19, 0.71],
        elB: [-0.14, 0.66], fiB: [-0.17, 0.69],
        chest: [0.0, 0.8], hip: [0, 0.48], lean: 0.04,
      });
      const ext = kf({
        kneeF: [0.3, 0.46], anF: [reach, 0.45],
        kneeB: [-0.1, 0.22], anB: [-0.2, 0.05],
        shF: [-0.02, 0.79], elF: [-0.08, 0.7], fiF: [-0.12, 0.72],
        elB: [0.02, 0.7], fiB: [0.06, 0.74],
        chest: [-0.06, 0.78], hip: [0, 0.5], head: [-0.02, 0.92],
        lean: -0.14, headTilt: -0.08,
      });
      const rec = kf({
        kneeF: [0.2, 0.36], anF: [0.24, 0.22],
        kneeB: [-0.1, 0.24], anB: [-0.18, 0.01],
        chest: [0.0, 0.8], lean: 0.05,
      });
      if (phase === "startup") p = segPose([[0, chamber], [1, ext]], clamp01(af / (am ? am.startup : 8)));
      else if (phase === "active") p = ext;
      else p = segPose([[0, ext], [1, rec]], clamp01((af - (am ? am.startup + am.active : 12)) / (am ? am.recovery : 10)));
    } else {
      const chamber = kf({
        shF: [0.02, 0.78], elF: [0.06, 0.64], fiF: [0.02, 0.66],
        shB: [-0.1, 0.78], elB: [-0.16, 0.66], fiB: [-0.18, 0.68],
        chest: [-0.03, 0.8], hip: [0, 0.5], lean: -0.04, headTilt: 0.02,
      });
      const ext = kf({
        shF: [0.15, 0.8], elF: [0.3, 0.79], fiF: [reach, 0.78],
        shB: [-0.12, 0.78], elB: [-0.2, 0.66], fiB: [-0.22, 0.68],
        chest: [0.06, 0.8], hip: [0.01, 0.5], head: [0.08, 0.93],
        kneeB: [-0.12, 0.22], anB: [-0.18, 0.06],
        lean: 0.12, headTilt: -0.04, fistAngF: 1.57,
      });
      const rec = kf({
        shF: [0.1, 0.79], elF: [0.16, 0.68], fiF: [0.19, 0.71],
        chest: [0.01, 0.8], lean: 0.05,
      });
      if (phase === "startup") p = segPose([[0, chamber], [1, ext]], clamp01(af / (am ? am.startup : 6)));
      else if (phase === "active") p = ext;
      else p = segPose([[0, ext], [1, rec]], clamp01((af - (am ? am.startup + am.active : 9)) / (am ? am.recovery : 10)));
    }
  } else if (st === "block") {
    p = BLOCK;
    if ((fighter.blockFlashT || 0) > 0) {
      const d = (fighter.blockFlashT || 0) / 0.25;
      p = lerpPose(kf({ hip: [-0.03, 0.44], chest: [-0.05, 0.73], lean: -0.02 }), p, 1 - d);
    }
  } else if (st === "hit") {
    const d = Math.exp(-(fighter.stateT || 0) * 5);
    p = lerpPose(IDLE_A, HIT, d);
  } else if (st === "ko") {
    const koP = Math.min(1, (fighter.koT || 0) / 0.7);
    if (koP < 0.35) p = segPose([[0, IDLE_A], [1, KO_STAGGER]], koP / 0.35);
    else p = segPose([[0, KO_STAGGER], [1, KO_LYING]], (koP - 0.35) / 0.65);
    if (koP >= 1) {
      // napas terakhir sekali lalu diam
      const br = Math.sin(Math.min(1, ((fighter.koT || 0) - 0.7) / 0.6) * Math.PI) * 0.012;
      p.chest = [p.chest[0], p.chest[1] + br];
      flags.lying = true;
    }
    if (opts.fallFlip) {
      for (const k of J) p[k][0] = -p[k][0];
      p.lean = -p.lean;
      p.headTilt = -p.headTilt;
    }
  } else if (st === "taunt") {
    p = tauntPose(name, t);
  } else if (st === "super") {
    const su = clamp01((fighter.stateT || 0) / 0.6);
    if (name === "BIMA") {
      const hitIdx = Math.min(4, Math.floor((fighter.stateT || 0) / 0.12));
      const reach = (fighter.width / 2 + 84 / VISUAL_SCALE) / H;
      const variants = [
        kf({ shF: [0.15, 0.82], elF: [0.3, 0.8], fiF: [reach, 0.84], chest: [0.06, 0.8], lean: 0.3, fistAngF: 1.57, kneeF: [0.12, 0.26], anF: [0.2, 0.01], kneeB: [-0.12, 0.22], anB: [-0.2, 0.01], hip: [0.02, 0.5] }),
        kf({ hip: [0, 0.42], chest: [0.04, 0.72], shF: [0.14, 0.74], elF: [0.28, 0.68], fiF: [reach * 0.9, 0.58], kneeF: [0.16, 0.2], anF: [0.2, 0.01], kneeB: [-0.14, 0.19], anB: [-0.2, 0.01], lean: 0.3, fistAngF: 1.57 }),
        kf({ shB: [-0.14, 0.8], elB: [-0.3, 0.78], fiB: [-reach, 0.78], shF: [0.1, 0.79], elF: [0.16, 0.68], fiF: [0.19, 0.71], chest: [-0.04, 0.8], lean: 0.3, fistAngB: 1.57, kneeF: [0.12, 0.26], anF: [0.2, 0.01], kneeB: [-0.12, 0.22], anB: [-0.2, 0.01], hip: [0.02, 0.5] }),
        kf({ hip: [0, 0.44], chest: [0.02, 0.74], shF: [0.12, 0.72], elF: [0.2, 0.82], fiF: [reach * 0.8, 0.92], kneeF: [0.15, 0.22], anF: [0.2, 0.01], kneeB: [-0.13, 0.2], anB: [-0.2, 0.01], lean: 0.28, fistAngF: -0.9 }),
        kf({ chest: [-0.05, 0.8], shB: [-0.16, 0.8], elB: [-0.3, 0.82], fiB: [-reach * 0.9, 0.86], shF: [0.1, 0.79], elF: [0.16, 0.68], fiF: [0.19, 0.71], lean: 0.3, fistAngB: 1.2, kneeF: [0.12, 0.26], anF: [0.2, 0.01], kneeB: [-0.12, 0.22], anB: [-0.2, 0.01], hip: [0.02, 0.5] }),
      ];
      p = variants[hitIdx];
    } else if (name === "RAKA") {
      const crouch = kf({ hip: [0, 0.4], chest: [-0.02, 0.7], head: [0, 0.83], kneeF: [0.16, 0.2], kneeB: [-0.14, 0.19], anF: [0.2, 0.01], anB: [-0.2, 0.01], lean: 0.12 });
      const leap = kf({ hip: [0, 0.5], chest: [0.02, 0.8], kneeF: [0.14, 0.38], kneeB: [-0.1, 0.34], anF: [0.16, 0.2], anB: [-0.12, 0.16], shF: [0.1, 0.86], elF: [0.16, 0.92], fiF: [0.18, 0.98], lean: 0.04 });
      const strike = kf({
        hip: [0, 0.5], chest: [-0.05, 0.78], head: [-0.04, 0.9],
        kneeF: [0.2, 0.55], anF: [0.2, 0.28],
        kneeB: [-0.12, 0.3], anB: [-0.2, 0.08],
        shF: [-0.06, 0.76], elF: [-0.14, 0.66], fiF: [-0.2, 0.62],
        elB: [-0.1, 0.7], fiB: [-0.16, 0.64],
        lean: -0.16, headTilt: -0.1,
      });
      const land = kf({ hip: [0, 0.44], chest: [0.02, 0.74], kneeF: [0.18, 0.26], anF: [0.24, 0.02], kneeB: [-0.12, 0.2], anB: [-0.2, 0.01], lean: 0.08 });
      p = segPose([[0, crouch], [0.25, leap], [0.6, strike], [0.85, land], [1, land]], su);
      if (su > 0.45 && su < 0.85) flags.kneeFlame = true;
    } else if (name === "MIRA") {
      const sw = Math.sin((fighter.stateT || 0) * 26);
      p = kf({
        hip: [0, 0.5], chest: [sw * 0.03, 0.8], head: [0.03, 0.93],
        kneeF: [0.28, 0.48], anF: [0.52, 0.55],
        kneeB: [-0.1, 0.22], anB: [-0.18, 0.05],
        shF: [0.16, 0.76], elF: [0.24, 0.7], fiF: [0.3, 0.72],
        elB: [-0.16, 0.76], fiB: [-0.24, 0.7],
        lean: 0.06 + sw * 0.05, headTilt: -0.06,
      });
      flags.spinArc = true;
    } else { // BRUNO ground pound
      const wind = kf({
        hip: [0, 0.42], chest: [0.0, 0.72], head: [0.02, 0.85],
        shF: [0.12, 0.78], elF: [0.16, 0.9], fiF: [0.18, 1.0],
        shB: [-0.1, 0.78], elB: [-0.14, 0.9], fiB: [-0.16, 1.0],
        kneeF: [0.15, 0.2], kneeB: [-0.13, 0.19], anF: [0.19, 0.01], anB: [-0.19, 0.01],
        lean: 0.06, fistAngF: -1.2, fistAngB: -1.2,
      });
      const slam = kf({
        hip: [0, 0.4], chest: [0.08, 0.68], head: [0.1, 0.8],
        shF: [0.14, 0.7], elF: [0.2, 0.5], fiF: [0.24, 0.34],
        shB: [-0.1, 0.7], elB: [-0.16, 0.5], fiB: [-0.2, 0.34],
        kneeF: [0.16, 0.2], kneeB: [-0.14, 0.19], anF: [0.2, 0.01], anB: [-0.2, 0.01],
        lean: 0.3, fistAngF: 1.4, fistAngB: 1.4,
      });
      p = segPose([[0, wind], [0.5, wind], [0.7, slam], [1, slam]], su);
    }
  } else {
    // idle: napas + geser berat, loop sinus (offset per fighter)
    const off = name === "BIMA" ? 0 : name === "RAKA" ? 1.3 : name === "MIRA" ? 2.6 : 3.9;
    const u = (Math.sin(t * 2.2 + off) + 1) / 2;
    p = lerpPose(IDLE_A, IDLE_B, u);
  }

  // --- stance per fighter (idle/walk/jump saja, bukan KO terbaring) ---
  if (st !== "ko") {
    if (name === "BIMA") {
      p.hip[1] -= 0.03; p.kneeF[0] += 0.02; p.kneeB[0] -= 0.02; p.lean += 0.02;
    } else if (name === "BRUNO") {
      p.chest[0] -= 0.02; p.head[1] -= 0.01; p.lean += 0.08; p.shF[1] -= 0.01; p.shB[1] -= 0.01;
    } else if (name === "MIRA") {
      p.lean -= 0.02; p.head[1] += 0.005;
    }
  }

  // konversi ke koordinat kanvas-lokal (y negatif ke atas), skala H
  const out = { H, name, pr, lean: p.lean, headTilt: p.headTilt,
    fistAngF: p.fistAngF, fistAngB: p.fistAngB, flags, t };
  for (const k of J) out[k] = { x: p[k][0] * H, y: -p[k][1] * H };
  // bahu mengikuti dada (2% di atas pusat dada) — JANGAN pakai shoulderY
  // absolut: begitu dada turun (jongkok/terbaring) bahu harus ikut turun.
  const half = pr.shoulderSpan / 2;
  out.shF.x = p.chest[0] * H + half * 0.92;
  out.shB.x = p.chest[0] * H - half * 0.92;
  out.shF.y = -p.chest[1] * H - 0.02 * H;
  out.shB.y = -p.chest[1] * H - 0.02 * H - 2;
  return out;
}

// ---------------------------------------------------------------- renderer
function poly(ctx, pts) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
}
function limbPath(a, b, wA, wB, bulge) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const L = Math.hypot(dx, dy) || 1;
  const nx = -dy / L, ny = dx / L;
  const mx = (a.x + b.x) / 2 + nx * bulge, my = (a.y + b.y) / 2 + ny * bulge;
  const wM = (wA + wB) / 2 + Math.abs(bulge) * 0.35;
  return {
    pts: [
      [a.x + nx * wA / 2, a.y + ny * wA / 2],
      [mx + nx * wM / 2, my + ny * wM / 2],
      [b.x + nx * wB / 2, b.y + ny * wB / 2],
      [b.x - nx * wB / 2, b.y - ny * wB / 2],
      [mx - nx * wM / 2, my - ny * wM / 2],
      [a.x - nx * wA / 2, a.y - ny * wA / 2],
    ],
    n: { x: nx, y: ny }, mid: { x: mx, y: my }, wM,
  };
}
function drawLimb(ctx, a, b, wA, wB, bulge, base, shade, hi, flat) {
  const { pts, n, mid, wM } = limbPath(a, b, wA, wB, bulge);
  poly(ctx, pts);
  ctx.fillStyle = flat || base;
  ctx.fill();
  if (flat) return;
  // cel-shade: pita gelap di sisi jauh (sisi -n), highlight di sisi cahaya
  poly(ctx, [
    [a.x - n.x * wA * 0.08, a.y - n.y * wA * 0.08],
    [mid.x - n.x * wM * 0.42, mid.y - n.y * wM * 0.42],
    [b.x - n.x * wB * 0.4, b.y - n.y * wB * 0.4],
    [b.x - n.x * wB * 0.05, b.y - n.y * wB * 0.05],
    [mid.x - n.x * wM * 0.06, mid.y - n.y * wM * 0.06],
    [a.x - n.x * wA * 0.02, a.y - n.y * wA * 0.02],
  ]);
  ctx.fillStyle = shade;
  ctx.fill();
  poly(ctx, [
    [a.x + n.x * wA * 0.32, a.y + n.y * wA * 0.32],
    [mid.x + n.x * wM * 0.3, mid.y + n.y * wM * 0.3],
    [b.x + n.x * wB * 0.28, b.y + n.y * wB * 0.28],
    [b.x + n.x * wB * 0.08, b.y + n.y * wB * 0.08],
    [mid.x + n.x * wM * 0.06, mid.y + n.y * wM * 0.06],
    [a.x + n.x * wA * 0.06, a.y + n.y * wA * 0.06],
  ]);
  ctx.fillStyle = hi;
  ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,0.55)";
  ctx.lineWidth = 1.4;
  poly(ctx, pts);
  ctx.stroke();
}
function disc(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

export function drawFigure(ctx, pose, pal, drawFace, opts) {
  opts = opts || {};
  const flat = opts.flat || null; // warna flat untuk ghost (afterimage)
  const pr = pose.pr;
  const H = pose.H;
  const name = pose.name;
  const headR = (H / 15) * (pr.headK || 1);
  const skin = pr.skin, shade = pr.skinShade, hi = pr.skinHi;
  const torsoBase = name === "RAKA" ? skin : pr.main;
  const torsoShade = name === "RAKA" ? shade : pr.dark;
  const torsoHi = name === "RAKA" ? hi : pr.light;
  const pants = pr.pants;

  ctx.save();
  ctx.rotate(pose.lean * 0.35);

  const hip = pose.hip, chest = pose.chest;
  const waistY = (chest.y + hip.y) / 2;
  const torsoHalf = pr.torsoHalf;
  const shY = pose.shF.y;

  // ---- kaki belakang (di belakang torso) ----
  drawLimb(ctx, { x: hip.x - 6, y: hip.y }, pose.kneeB, pr.thighW, pr.thighW * 0.8, 3, pants, "rgba(0,0,0,0.45)", "rgba(255,255,255,0.10)", flat);
  drawLimb(ctx, pose.kneeB, pose.anB, pr.calfW, pr.calfW * 0.7, 4, name === "RAKA" ? skin : pants, name === "RAKA" ? shade : "rgba(0,0,0,0.45)", name === "RAKA" ? hi : "rgba(255,255,255,0.10)", flat);
  disc(ctx, pose.kneeB.x, pose.kneeB.y, pr.thighW * 0.42, flat || pants);
  // ---- lengan belakang ----
  drawLimb(ctx, pose.shB, pose.elB, pr.armW, pr.armW * 0.85, 2, torsoBase, torsoShade, torsoHi, flat);
  drawLimb(ctx, pose.elB, pose.fiB, pr.foreW, pr.foreW * 0.8, 1, skin, shade, hi, flat);
  disc(ctx, pose.elB.x, pose.elB.y, pr.armW * 0.4, flat || torsoBase);

  // ---- torso: pelvis, perut, dada (3 massa) ----
  if (pose.flags.lying) {
    // Terbaring: sumbu badan horizontal; torso = pita tebal di sepanjang
    // sumbu tulang belakang (tebal ~0,16H = ketebalan dada), bukan strip tipis.
    const topY = hip.y - 0.17 * H, botY = hip.y + 0.01 * H;
    const x0 = chest.x - torsoHalf * 0.9, x1 = hip.x + torsoHalf * 0.9;
    poly(ctx, [[x0, topY], [x1, topY], [x1, botY], [x0, botY]]);
    ctx.fillStyle = flat || torsoBase;
    ctx.fill();
    if (!flat) {
      ctx.strokeStyle = "rgba(0,0,0,0.55)"; ctx.lineWidth = 1.4; ctx.stroke();
      // belahan dada + garis perut + sabuk
      ctx.strokeStyle = "rgba(0,0,0,0.5)"; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(chest.x, topY + 2); ctx.lineTo(chest.x, botY - 2);
      ctx.moveTo(chest.x + torsoHalf * 0.45, topY + 2); ctx.lineTo(chest.x + torsoHalf * 0.45, botY - 2);
      ctx.stroke();
      ctx.fillStyle = "#111116";
      ctx.fillRect(hip.x - 6, topY, 12, botY - topY);
      ctx.fillStyle = pr.accent;
      ctx.fillRect(hip.x - 6, topY + (botY - topY) / 2 - 3, 12, 6);
    }
  } else {
  // pelvis
  poly(ctx, [
    [hip.x - torsoHalf * 0.92, hip.y - 4], [hip.x + torsoHalf * 0.92, hip.y - 4],
    [hip.x + torsoHalf * 0.8, hip.y + 12], [hip.x - torsoHalf * 0.8, hip.y + 12],
  ]);
  ctx.fillStyle = flat || pants;
  ctx.fill();
  if (!flat) { ctx.strokeStyle = "rgba(0,0,0,0.55)"; ctx.lineWidth = 1.4; ctx.stroke(); }
  // abdomen
  poly(ctx, [
    [hip.x - torsoHalf * 0.78, waistY + 6], [hip.x + torsoHalf * 0.78, waistY + 6],
    [hip.x + torsoHalf * 0.88, hip.y - 2], [hip.x - torsoHalf * 0.88, hip.y - 2],
  ]);
  ctx.fillStyle = flat || torsoBase;
  ctx.fill();
  if (!flat) { ctx.strokeStyle = "rgba(0,0,0,0.55)"; ctx.lineWidth = 1.4; ctx.stroke(); }
  // dada: dua lempeng pectoral terpisah + belahan tengah
  const pecL = [
    [chest.x - torsoHalf * 0.95, shY + 4], [chest.x - 2, shY + 2],
    [chest.x - 2, waistY + 2], [chest.x - torsoHalf * 0.85, waistY + 4],
  ];
  const pecR = [
    [chest.x + 2, shY + 2], [chest.x + torsoHalf * 0.95, shY + 4],
    [chest.x + torsoHalf * 0.85, waistY + 4], [chest.x + 2, waistY + 2],
  ];
  poly(ctx, pecL); ctx.fillStyle = flat || torsoBase; ctx.fill();
  poly(ctx, pecR); ctx.fillStyle = flat || torsoBase; ctx.fill();
  if (!flat) {
    ctx.strokeStyle = "rgba(0,0,0,0.55)"; ctx.lineWidth = 1.4;
    poly(ctx, pecL); ctx.stroke();
    poly(ctx, pecR); ctx.stroke();
    // belahan tengah: bayangan keras
    poly(ctx, [[chest.x - 3, shY + 2], [chest.x + 3, shY + 2], [chest.x + 2, waistY + 2], [chest.x - 2, waistY + 2]]);
    ctx.fillStyle = "rgba(0,0,0,0.5)";
    ctx.fill();
    // bayangan bawah tiap pectoral
    poly(ctx, [[chest.x - torsoHalf * 0.8, waistY - 4], [chest.x - 2, waistY - 4], [chest.x - 2, waistY + 3], [chest.x - torsoHalf * 0.85, waistY + 4]]);
    ctx.fillStyle = torsoShade; ctx.globalAlpha = 0.55; ctx.fill(); ctx.globalAlpha = 1;
    poly(ctx, [[chest.x + 2, waistY - 4], [chest.x + torsoHalf * 0.8, waistY - 4], [chest.x + torsoHalf * 0.85, waistY + 4], [chest.x + 2, waistY + 3]]);
    ctx.fillStyle = torsoShade; ctx.globalAlpha = 0.55; ctx.fill(); ctx.globalAlpha = 1;
    // highlight dada depan (sisi cahaya)
    poly(ctx, [[chest.x + torsoHalf * 0.3, shY + 6], [chest.x + torsoHalf * 0.85, shY + 8], [chest.x + torsoHalf * 0.7, shY + 22], [chest.x + torsoHalf * 0.25, shY + 20]]);
    ctx.fillStyle = torsoHi; ctx.globalAlpha = 0.5; ctx.fill(); ctx.globalAlpha = 1;
    // garis perut (RAKA telanjang + BIMA): 4 blok
    if (name === "RAKA" || name === "BIMA") {
      ctx.strokeStyle = "rgba(0,0,0,0.45)"; ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(chest.x, waistY - 2); ctx.lineTo(chest.x, hip.y - 4);
      for (let k = 0; k < 2; k++) {
        const ay = waistY + 8 + k * 12;
        ctx.moveTo(chest.x - torsoHalf * 0.5, ay);
        ctx.quadraticCurveTo(chest.x, ay + 3, chest.x + torsoHalf * 0.5, ay);
      }
      ctx.stroke();
    }
    // trapezius: lereng leher -> bahu
    poly(ctx, [[chest.x - 8, shY + 6], [chest.x - torsoHalf * 0.7, shY + 2], [chest.x - torsoHalf * 0.5, shY - 8], [chest.x + 2, shY - 2]]);
    ctx.fillStyle = torsoShade; ctx.globalAlpha = 0.6; ctx.fill(); ctx.globalAlpha = 1;
    poly(ctx, [[chest.x + 2, shY - 2], [chest.x + torsoHalf * 0.5, shY - 8], [chest.x + torsoHalf * 0.7, shY + 2], [chest.x + 8, shY + 6]]);
    ctx.fillStyle = torsoHi; ctx.globalAlpha = 0.5; ctx.fill(); ctx.globalAlpha = 1;
  }
  // sabuk
  ctx.fillStyle = flat || "#111116";
  ctx.fillRect(hip.x - torsoHalf * 0.9, hip.y - 6, torsoHalf * 1.8, 9);
  if (!flat) {
    ctx.fillStyle = pr.accent;
    if (name === "BIMA") {
      poly(ctx, [[hip.x, hip.y - 8], [hip.x + 7, hip.y - 1], [hip.x, hip.y + 4], [hip.x - 7, hip.y - 1]]);
      ctx.fill();
    } else if (name === "MIRA") {
      ctx.beginPath(); ctx.ellipse(hip.x, hip.y - 1, 8, 5, 0, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillRect(hip.x - 7, hip.y - 5, 14, 7);
    }
  }
  // kostum dada
  if (!flat) {
    if (name === "BIMA") {
      ctx.fillStyle = "rgba(0,0,0,0.32)";
      ctx.beginPath(); ctx.roundRect(chest.x - torsoHalf * 0.5, shY + 8, torsoHalf, waistY - shY - 4, 5); ctx.fill();
      ctx.fillStyle = pr.accent;
      for (let k = 0; k < 3; k++) {
        const my = shY + 22 + k * 20;
        poly(ctx, [[chest.x, my - 7], [chest.x + 6, my], [chest.x, my + 7], [chest.x - 6, my]]);
        ctx.fill();
      }
    } else if (name === "MIRA") {
      ctx.fillStyle = pr.extra;
      ctx.fillRect(chest.x - torsoHalf * 0.8, shY + 18, torsoHalf * 1.6, 5);
      ctx.fillRect(chest.x - torsoHalf * 0.8, shY + 36, torsoHalf * 1.6, 5);
    } else if (name === "BRUNO") {
      ctx.fillStyle = "#2e2a1e";
      ctx.fillRect(chest.x - torsoHalf * 0.8, shY + 2, torsoHalf * 0.35, 34);
      ctx.fillRect(chest.x + torsoHalf * 0.45, shY + 2, torsoHalf * 0.35, 34);
      ctx.fillStyle = pr.accent;
      poly(ctx, [[chest.x, shY + 26], [chest.x + 7, shY + 36], [chest.x, shY + 46], [chest.x - 7, shY + 36]]);
      ctx.fill();
    } else if (name === "RAKA") {
      ctx.fillStyle = pr.accent;
      ctx.fillRect(hip.x - torsoHalf * 0.85, hip.y - 12, torsoHalf * 1.7, 5);
    }
  }
  } // end else (torso tegak)
  // deltoid (topi bahu) — bentuk terpisah
  disc(ctx, pose.shF.x, pose.shF.y, pr.armW * 0.85, flat || torsoBase);
  disc(ctx, pose.shB.x, pose.shB.y, pr.armW * 0.8, flat || torsoBase);
  if (!flat) {
    disc(ctx, pose.shF.x + 2, pose.shF.y - 2, pr.armW * 0.45, torsoHi);
    ctx.strokeStyle = "rgba(0,0,0,0.55)"; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(pose.shF.x, pose.shF.y, pr.armW * 0.85, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(pose.shB.x, pose.shB.y, pr.armW * 0.8, 0, Math.PI * 2); ctx.stroke();
  }

  // ---- kaki depan ----
  drawLimb(ctx, { x: hip.x + 6, y: hip.y }, pose.kneeF, pr.thighW * 1.08, pr.thighW * 0.85, 4, pants, "rgba(0,0,0,0.45)", "rgba(255,255,255,0.10)", flat);
  drawLimb(ctx, pose.kneeF, pose.anF, pr.calfW * 1.05, pr.calfW * 0.75, 5, name === "RAKA" ? skin : pants, name === "RAKA" ? shade : "rgba(0,0,0,0.45)", name === "RAKA" ? hi : "rgba(255,255,255,0.10)", flat);
  disc(ctx, pose.kneeF.x, pose.kneeF.y, pr.thighW * 0.45, flat || pants);
  // api HANYA di lutut RAKA saat super
  if (!flat && pose.flags.kneeFlame) {
    const kx = pose.kneeF.x, ky = pose.kneeF.y;
    ctx.fillStyle = "#ff7a1a";
    poly(ctx, [[kx - 8, ky + 6], [kx - 4, ky - 18], [kx + 2, ky - 26], [kx + 8, ky - 10], [kx + 6, ky + 6]]);
    ctx.fill();
    ctx.fillStyle = "#ffd23f";
    poly(ctx, [[kx - 4, ky + 4], [kx - 1, ky - 12], [kx + 4, ky - 16], [kx + 5, ky + 4]]);
    ctx.fill();
  }
  // boot depan + belakang
  if (!flat) {
    const boot = (an, fwd) => {
      const bw = name === "BRUNO" ? 30 : name === "MIRA" ? 24 : 27;
      ctx.fillStyle = "#17171c";
      ctx.beginPath(); ctx.roundRect(an.x - bw / 2, an.y - 8, bw + 6, 12, 4); ctx.fill();
      ctx.fillStyle = pr.accent;
      ctx.fillRect(an.x - bw / 2, an.y + 1, bw + 6, 2.5);
    };
    boot(pose.anF, 1);
    boot(pose.anB, -1);
  }

  // ---- lengan depan + tinju ----
  drawLimb(ctx, pose.shF, pose.elF, pr.armW * 1.05, pr.armW * 0.9, 2, torsoBase, torsoShade, torsoHi, flat);
  drawLimb(ctx, pose.elF, pose.fiF, pr.foreW * 1.05, pr.foreW * 0.85, 1, skin, shade, hi, flat);
  disc(ctx, pose.elF.x, pose.elF.y, pr.armW * 0.42, flat || torsoBase);
  const fistR = 0.43 * headR * 2 * 0.5 + headR * 0.18; // ~43% lebar kepala
  if (!flat) drawFist(ctx, pose.fiF, fistR, pose.fistAngF, name, pal);
  else disc(ctx, pose.fiF.x, pose.fiF.y, fistR, flat);
  // tinju belakang (kecil, di belakang torso sebagian)
  if (!flat) drawFist(ctx, pose.fiB, fistR * 0.92, pose.fistAngB, name, pal);
  else disc(ctx, pose.fiB.x, pose.fiB.y, fistR * 0.92, flat);

  // ---- leher + kepala ----
  if (!flat) {
    if (pose.flags.lying) {
      // terbaring: leher = anggota pendek kepala -> dada (bukan rect vertikal)
      drawLimb(ctx, { x: pose.head.x + headR * 0.4, y: pose.head.y }, { x: chest.x - torsoHalf * 0.4, y: chest.y }, 11, 13, 0, skin, shade, hi, flat);
    } else {
      ctx.fillStyle = skin;
      ctx.fillRect(pose.head.x - 7, pose.head.y + headR * 0.4, 14, shY - pose.head.y - headR * 0.4 + 4);
      ctx.fillStyle = "rgba(0,0,0,0.25)";
      ctx.fillRect(pose.head.x - 7, pose.head.y + headR * 0.4, 14, 4);
    }
  }
  // rambut panjang MIRA / ekor ikat kepala BIMA (bergerak)
  if (!flat && name === "MIRA") {
    const sw = Math.sin((pose.t || 0) * 3 + (pose.flags.spinArc ? (pose.t || 0) * 9 : 0)) * 6;
    ctx.fillStyle = pr.hair;
    poly(ctx, [
      [pose.head.x - headR * 0.7, pose.head.y - headR * 0.4],
      [pose.head.x - headR * 1.6, pose.head.y + headR * 0.6 + sw],
      [pose.head.x - headR * 1.3, pose.head.y + headR * 2.2 + sw],
      [pose.head.x - headR * 0.6, pose.head.y + headR * 1.2],
    ]);
    ctx.fill();
  }
  if (!flat && name === "BIMA") {
    const sw = Math.sin((pose.t || 0) * 4) * 5;
    ctx.fillStyle = "#c8102e";
    poly(ctx, [
      [pose.head.x - headR * 0.8, pose.head.y - headR * 0.3],
      [pose.head.x - headR * 1.3, pose.head.y + headR * 0.5 + sw],
      [pose.head.x - headR * 0.9, pose.head.y + headR * 0.7 + sw],
      [pose.head.x - headR * 0.5, pose.head.y - headR * 0.1],
    ]);
    ctx.fill();
  }
  if (!flat && drawFace) {
    ctx.save();
    ctx.translate(pose.head.x, pose.head.y);
    ctx.rotate(pose.headTilt);
    drawFace(ctx, name, pal, 0, -headR * 0.5, headR, opts.mood || (pose.flags.lying ? "ko" : "idle"));
    ctx.restore();
  } else if (flat) {
    disc(ctx, pose.head.x, pose.head.y - headR * 0.5, headR, flat);
  }

  // busur gerak putaran MIRA
  if (!flat && pose.flags.spinArc) {
    ctx.strokeStyle = "rgba(176,127,255,0.5)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(hip.x, hip.y - H * 0.5, H * 0.52, -0.6, 1.1);
    ctx.stroke();
  }
  // rim light tipis di sisi hadap (memisahkan dari background)
  if (!flat && pose.flags.rim) {
    ctx.strokeStyle = pal.glow;
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(pose.head.x + headR * 0.7, pose.head.y - headR * 0.8);
    ctx.quadraticCurveTo(pose.shF.x + pr.armW, pose.shF.y, chest.x + torsoHalf * 0.95, chest.y);
    ctx.quadraticCurveTo(hip.x + torsoHalf * 0.9, hip.y, pose.kneeF.x + pr.thighW * 0.6, pose.kneeF.y);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function drawFist(ctx, f, r, ang, name, pal) {
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.rotate(ang);
  ctx.fillStyle = name === "RAKA" ? pal.extra : pal.skin;
  ctx.beginPath();
  ctx.ellipse(0, 0, r + 2, r - 1, 0, 0, Math.PI * 2);
  ctx.arc(-r * 0.55, -r * 0.92, r * 0.42, 0, Math.PI * 2);
  ctx.arc(r * 0.05, -r * 1.02, r * 0.45, 0, Math.PI * 2);
  ctx.arc(r * 0.6, -r * 0.88, r * 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(60,20,10,0.45)";
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = pal.light;
  ctx.beginPath();
  ctx.ellipse(-r * 0.25, -r * 0.55, r * 0.4, r * 0.2, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
