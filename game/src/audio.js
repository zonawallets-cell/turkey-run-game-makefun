// Tiny synthesised sound: no audio files, just WebAudio bleeps. Everything is
// guarded, so a headless browser (or a muted tab) never breaks the game.
let ctx = null;
let muted = false;

function audio() {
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

function blip(freq, dur, type, vol, when = 0) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  try {
    const t = ac.currentTime + when;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain).connect(ac.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  } catch {
    // Sound is garnish; a failure here must never stop the game.
  }
}

export const sfx = {
  jump() { blip(320, 0.12, 'square', 0.05); blip(520, 0.1, 'square', 0.04, 0.05); },
  pickup() { blip(660, 0.08, 'sine', 0.07); blip(990, 0.12, 'sine', 0.06, 0.06); },
  gobble() { blip(180, 0.09, 'sawtooth', 0.05); blip(140, 0.09, 'sawtooth', 0.05, 0.09); },
  hit() { blip(120, 0.25, 'sawtooth', 0.1); blip(70, 0.3, 'sawtooth', 0.09, 0.08); },
  caught() { blip(220, 0.2, 'sawtooth', 0.09); blip(165, 0.2, 'sawtooth', 0.09, 0.18); blip(110, 0.45, 'sawtooth', 0.09, 0.36); },
  escaped() { [523, 659, 784, 1047].forEach((f, i) => blip(f, 0.16, 'sine', 0.07, i * 0.11)); },
  toggleMute() { muted = !muted; return muted; },
  isMuted() { return muted; },
};
