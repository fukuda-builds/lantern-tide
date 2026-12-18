(() => {
// audio.js — tiny WebAudio chimes, generated in code. No audio files, no network.

let ctx = null;
let soundOn = true;

function toggleSound() {
  soundOn = !soundOn;
  return soundOn;
}

function tone(freq, dur = 0.14, type = "sine", gain = 0.08, delay = 0) {
  if (!soundOn) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    amp.gain.setValueAtTime(gain, t);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur);
  } catch { /* sound is optional */ }
}

const sfx = {
  play: () => tone(520, 0.1, "triangle"),
  damage: () => { tone(160, 0.2, "sawtooth", 0.06); tone(90, 0.25, "square", 0.04, 0.03); },
  shield: () => tone(340, 0.16, "sine", 0.07),
  heal: () => { tone(660, 0.14); tone(880, 0.18, "sine", 0.07, 0.1); },
  draw: () => tone(740, 0.08, "triangle", 0.05),
  resonance: () => { tone(523, 0.2); tone(659, 0.2, "sine", 0.08, 0.12); tone(784, 0.3, "sine", 0.08, 0.24); },
  win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.3, "triangle", 0.09, i * 0.16)),
  loss: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.35, "sine", 0.08, i * 0.2)),
};

Object.assign(window.LT, { sfx, toggleSound });

})();
