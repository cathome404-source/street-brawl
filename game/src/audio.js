// ALLEY KINGS — synthesised sound effects (audio.js).
// WebAudio only, zero audio files, zero network. Every sound is built from
// oscillators + a shared noise buffer. The AudioContext is created and
// resumed ONLY after the first user interaction (Enter / click / keydown),
// so the browser never blocks it — every play* function is a safe no-op
// until then, and a safe no-op forever when AudioContext does not exist
// (headless Node harness, old browsers).

let ctx = null;
let noiseBuf = null;

function hasAudio() {
  return typeof window !== "undefined" && !!window.AudioContext;
}

// Create (or resume) the context. Call from a user gesture. Returns true
// when sound is actually available.
export function initAudio() {
  if (!hasAudio()) return false;
  try {
    if (!ctx) {
      ctx = new window.AudioContext();
      // 1 s of white noise, reused by every percussive sound.
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === "suspended") void ctx.resume();
    return ctx.state === "running";
  } catch (e) {
    return false;
  }
}

export function isAudioReady() {
  return !!ctx && ctx.state === "running";
}

// --- synth helpers -------------------------------------------------------

function tone({ freq, endFreq, dur, type = "sine", gain = 0.3, delay = 0 }) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (endFreq && endFreq !== freq) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, endFreq), t0 + dur);
  }
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(g);
  g.connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise({ dur, gain = 0.3, filterFreq = 1200, type = "lowpass", delay = 0, sweepTo }) {
  if (!ctx || !noiseBuf) return;
  const t0 = ctx.currentTime + delay;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.setValueAtTime(filterFreq, t0);
  if (sweepTo) filter.frequency.exponentialRampToValueAtTime(sweepTo, t0 + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  src.connect(filter);
  filter.connect(g);
  g.connect(ctx.destination);
  src.start(t0);
  src.stop(t0 + dur + 0.02);
}

// --- public sounds (all no-ops until initAudio() succeeds) ---------------

// Jab: short noise burst + low thump.
export function playPunch() {
  if (!ctx) return false;
  noise({ dur: 0.09, gain: 0.35, filterFreq: 1800, type: "bandpass" });
  tone({ freq: 150, endFreq: 55, dur: 0.12, type: "sine", gain: 0.5 });
  return true;
}

// Kick: heavier and longer than a punch — deeper thump + crunch.
export function playKick() {
  if (!ctx) return false;
  noise({ dur: 0.14, gain: 0.4, filterFreq: 900, type: "lowpass" });
  tone({ freq: 110, endFreq: 38, dur: 0.2, type: "sine", gain: 0.65 });
  tone({ freq: 220, endFreq: 90, dur: 0.08, type: "triangle", gain: 0.25 });
  return true;
}

// Block: sharp metallic click (high square blip + short ring).
export function playBlock() {
  if (!ctx) return false;
  tone({ freq: 1250, dur: 0.06, type: "square", gain: 0.14 });
  tone({ freq: 2400, endFreq: 1800, dur: 0.1, type: "triangle", gain: 0.12 });
  noise({ dur: 0.04, gain: 0.12, filterFreq: 4000, type: "highpass" });
  return true;
}

// Parry: bright high ring that hangs a moment (the "ding" of a deflect).
export function playParry() {
  if (!ctx) return false;
  tone({ freq: 1800, endFreq: 2600, dur: 0.35, type: "sine", gain: 0.28 });
  tone({ freq: 2700, dur: 0.28, type: "sine", gain: 0.12 });
  tone({ freq: 900, endFreq: 1400, dur: 0.2, type: "triangle", gain: 0.1 });
  return true;
}

// KO bell: a real bell — fundamental + harmonics, long decay.
export function playKo() {
  if (!ctx) return false;
  tone({ freq: 880, dur: 1.1, type: "sine", gain: 0.35 });
  tone({ freq: 1320, dur: 0.9, type: "sine", gain: 0.18 });
  tone({ freq: 1760, dur: 0.6, type: "sine", gain: 0.1 });
  return true;
}

// Round bell: one short bell strike (round start / round end).
export function playBell() {
  if (!ctx) return false;
  tone({ freq: 1046, dur: 0.5, type: "sine", gain: 0.3 });
  tone({ freq: 1568, dur: 0.35, type: "sine", gain: 0.14 });
  return true;
}

// Super: rising sweep + deep boom.
export function playSuper() {
  if (!ctx) return false;
  tone({ freq: 180, endFreq: 1400, dur: 0.45, type: "sawtooth", gain: 0.2 });
  noise({ dur: 0.5, gain: 0.3, filterFreq: 500, sweepTo: 4000, type: "bandpass" });
  tone({ freq: 90, endFreq: 30, dur: 0.7, type: "sine", gain: 0.7, delay: 0.3 });
  noise({ dur: 0.5, gain: 0.4, filterFreq: 300, delay: 0.3 });
  return true;
}

// Crowd cheer: filtered noise swelling up, like a crowd roaring.
export function playCheer() {
  if (!ctx) return false;
  noise({ dur: 1.4, gain: 0.22, filterFreq: 800, sweepTo: 2400, type: "bandpass" });
  noise({ dur: 1.0, gain: 0.12, filterFreq: 3000, type: "highpass", delay: 0.15 });
  return true;
}

// Pickup: bright two-note blip.
export function playPickup() {
  if (!ctx) return false;
  tone({ freq: 660, dur: 0.09, type: "sine", gain: 0.22 });
  tone({ freq: 990, dur: 0.14, type: "sine", gain: 0.22, delay: 0.08 });
  return true;
}
