// Synthesised WebAudio sound: no audio files, no network.
let ctx = null;
let muted = false;

function ac() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, t0, dur, type = 'sine', vol = 0.16, slideTo = null) {
  const a = ac(); if (!a || muted) return;
  const o = a.createOscillator(), gn = a.createGain();
  const start = a.currentTime + t0;
  o.type = type; o.frequency.setValueAtTime(freq, start);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, start + dur);
  gn.gain.setValueAtTime(0, start);
  gn.gain.linearRampToValueAtTime(vol, start + 0.012);
  gn.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  o.connect(gn).connect(a.destination);
  o.start(start); o.stop(start + dur + 0.05);
}

export const sfx = {
  unlock() { ac(); },
  get muted() { return muted; },
  toggleMute() { muted = !muted; return muted; },
  click() { tone(660, 0, 0.07, 'triangle', 0.08); },
  found(combo = 1) {
    const base = 523 * Math.pow(1.059, Math.min(combo - 1, 8));
    tone(base, 0, 0.22, 'sine', 0.18);
    tone(base * 1.25, 0.07, 0.22, 'sine', 0.16);
    tone(base * 1.5, 0.14, 0.34, 'triangle', 0.18);
  },
  wrong() { tone(196, 0, 0.22, 'sawtooth', 0.07, 147); tone(147, 0.05, 0.2, 'square', 0.04, 110); },
  hint() { tone(1046, 0, 0.3, 'sine', 0.12); tone(1568, 0.1, 0.4, 'sine', 0.1); tone(2093, 0.2, 0.5, 'sine', 0.07); },
  win() {
    [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) =>
      tone(f, i * 0.13, 0.42, 'triangle', 0.17));
    tone(261, 0, 1.1, 'sine', 0.08); tone(392, 0.26, 0.9, 'sine', 0.07);
  },
  tick() { tone(880, 0, 0.05, 'square', 0.03); },
};
