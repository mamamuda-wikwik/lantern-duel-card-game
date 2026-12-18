// Tiny WebAudio synth: soft blips, chimes and thuds, no audio files.
// The context is created lazily on the first user gesture so browsers
// do not block it, and everything is wrapped so a silent or locked
// audio stack can never break the game.

let ctx = null;
let muted = false;

export function setMuted(value) {
  muted = Boolean(value);
}

export function isMuted() {
  return muted;
}

function ensureContext() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  } catch {
    ctx = null;
  }
  return ctx;
}

function tone(freq, dur, { type = 'sine', gain = 0.12, delay = 0, slideTo = null } = {}) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  try {
    if (ac.state === 'suspended') ac.resume();
    const t0 = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const amp = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    amp.gain.setValueAtTime(0.0001, t0);
    amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.015);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(amp).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  } catch {
    // Audio is decoration; ignore failures.
  }
}

export const sfx = {
  click() { tone(660, 0.08, { type: 'triangle', gain: 0.08 }); },
  draw() { tone(520, 0.1, { type: 'triangle', gain: 0.07, slideTo: 780 }); },
  play() { tone(440, 0.12, { type: 'triangle', gain: 0.1 }); tone(880, 0.14, { delay: 0.05, gain: 0.07 }); },
  hit(big = false) {
    tone(big ? 160 : 220, big ? 0.32 : 0.2, { type: 'sawtooth', gain: big ? 0.16 : 0.1, slideTo: 60 });
    if (big) tone(90, 0.4, { type: 'sine', gain: 0.2, slideTo: 45 });
  },
  shield() { tone(392, 0.18, { type: 'sine', gain: 0.1 }); tone(587, 0.22, { delay: 0.07, gain: 0.09 }); },
  heal() { [523, 659, 784].forEach((f, i) => tone(f, 0.2, { delay: i * 0.08, gain: 0.09 })); },
  combo() { [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.22, { delay: i * 0.06, type: 'triangle', gain: 0.1 })); },
  turn() { tone(587, 0.12, { type: 'triangle', gain: 0.08 }); tone(880, 0.16, { delay: 0.09, type: 'triangle', gain: 0.08 }); },
  win() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.34, { delay: i * 0.13, type: 'triangle', gain: 0.12 })); },
  loss() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.36, { delay: i * 0.16, type: 'triangle', gain: 0.11 })); },
};
