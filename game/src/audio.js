// Tiny WebAudio synth bleeps: no audio files, everything is an oscillator.
// The context is created on the first user gesture, so browsers allow it.
let context = null;
let muted = false;

function ensureContext() {
  if (context === null) {
    const AudioContext = window.AudioContext ?? window.webkitAudioContext;
    if (!AudioContext) return null;
    context = new AudioContext();
  }
  if (context.state === 'suspended') void context.resume();
  return context;
}

export function unlockAudio() {
  ensureContext();
}

export function setMuted(value) {
  muted = value;
}

function blip(freqStart, freqEnd, duration, type, gainValue, delay = 0) {
  if (muted) return;
  const ctx = ensureContext();
  if (ctx === null) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), now + duration);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainValue, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.05);
}

export const SOUNDS = {
  plant() { blip(320, 180, 0.12, 'triangle', 0.16); },
  water() { blip(700, 240, 0.28, 'sine', 0.12); blip(900, 300, 0.22, 'sine', 0.07, 0.08); },
  harvest() { blip(523, 523, 0.09, 'triangle', 0.16); blip(659, 659, 0.09, 'triangle', 0.16, 0.08); blip(784, 784, 0.16, 'triangle', 0.18, 0.16); },
  coin() { blip(988, 1319, 0.12, 'square', 0.06); },
  weed() { blip(220, 90, 0.14, 'sawtooth', 0.08); },
  pest() { blip(180, 420, 0.12, 'square', 0.07); },
  day() { blip(392, 392, 0.12, 'triangle', 0.14); blip(523, 523, 0.2, 'triangle', 0.14, 0.12); },
  click() { blip(600, 500, 0.05, 'sine', 0.08); },
  error() { blip(160, 110, 0.15, 'sawtooth', 0.07); },
};

export function playSound(name) {
  const fn = SOUNDS[name];
  if (fn) fn();
}
