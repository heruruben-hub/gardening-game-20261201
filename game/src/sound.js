// Kebun Mentari — tiny synthesised sounds (WebAudio, no audio files).
// Every sound is a few oscillators; nothing is loaded from the network.

let context = null;

function audio() {
  if (context === null) {
    const Ctor = window.AudioContext ?? window.webkitAudioContext;
    if (!Ctor) return null;
    context = new Ctor();
  }
  if (context.state === 'suspended') void context.resume();
  return context;
}

function tone(freq, start, duration, type = 'sine', volume = 0.12) {
  const ctx = audio();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime + start);
  gain.gain.setValueAtTime(0, ctx.currentTime + start);
  gain.gain.linearRampToValueAtTime(volume, ctx.currentTime + start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + start + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(ctx.currentTime + start);
  osc.stop(ctx.currentTime + start + duration + 0.05);
}

const SOUNDS = {
  plant: () => { tone(320, 0, 0.12, 'triangle', 0.14); tone(210, 0.07, 0.14, 'triangle', 0.1); },
  water: () => { tone(520, 0, 0.1, 'sine', 0.06); tone(640, 0.09, 0.1, 'sine', 0.06); tone(760, 0.18, 0.14, 'sine', 0.05); },
  harvest: () => { tone(660, 0, 0.1, 'triangle', 0.14); tone(880, 0.08, 0.16, 'triangle', 0.14); },
  buy: () => { tone(980, 0, 0.08, 'square', 0.05); tone(1240, 0.07, 0.12, 'square', 0.05); },
  sell: () => { tone(784, 0, 0.1, 'triangle', 0.12); tone(1046, 0.08, 0.12, 'triangle', 0.12); tone(1318, 0.16, 0.2, 'triangle', 0.1); },
  pest: () => { tone(180, 0, 0.15, 'sawtooth', 0.08); tone(120, 0.1, 0.2, 'sawtooth', 0.08); },
  hoe: () => { tone(140, 0, 0.12, 'square', 0.1); tone(90, 0.08, 0.12, 'square', 0.08); },
  refill: () => { tone(440, 0, 0.08, 'sine', 0.08); tone(550, 0.08, 0.08, 'sine', 0.08); tone(660, 0.16, 0.12, 'sine', 0.08); },
  day: () => { tone(523, 0, 0.12, 'triangle', 0.1); tone(659, 0.1, 0.12, 'triangle', 0.1); tone(784, 0.2, 0.2, 'triangle', 0.1); },
  click: () => { tone(700, 0, 0.05, 'square', 0.05); },
};

export function playSound(name, muted) {
  if (muted) return;
  const fn = SOUNDS[name];
  if (fn) fn();
}
