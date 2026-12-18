// Synthesized festival audio: paper rustles, glass chimes and a soft drum,
// all made with WebAudio oscillators and filtered noise. No audio files.

let ctx = null;
let muted = false;

export function setMuted(value) {
  muted = value;
  return muted;
}

export function isMuted() {
  return muted;
}

function ensureContext() {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, { type = 'sine', dur = 0.18, gain = 0.12, slide = 0, delay = 0 } = {}) {
  const ac = ensureContext();
  if (!ac || muted) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t0 + dur);
  amp.gain.setValueAtTime(0, t0);
  amp.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst({ dur = 0.12, gain = 0.08, freq = 1800, delay = 0 } = {}) {
  const ac = ensureContext();
  if (!ac || muted) return;
  const t0 = ac.currentTime + delay;
  const length = Math.floor(ac.sampleRate * dur);
  const buffer = ac.createBuffer(1, length, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  const amp = ac.createGain();
  amp.gain.value = gain;
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(t0);
}

const PENTA = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

export const sfx = {
  draw() { noiseBurst({ freq: 2600, dur: 0.09, gain: 0.05 }); },
  play() {
    noiseBurst({ freq: 1400, dur: 0.14, gain: 0.09 });
    tone(PENTA[Math.floor(Math.random() * 4)], { type: 'triangle', dur: 0.28, gain: 0.1, delay: 0.03 });
  },
  attack() {
    tone(180, { type: 'sine', dur: 0.22, gain: 0.2, slide: -110 });
    noiseBurst({ freq: 700, dur: 0.16, gain: 0.12 });
  },
  hurt() { tone(220, { type: 'sawtooth', dur: 0.16, gain: 0.05, slide: -90 }); },
  shield() { tone(740, { type: 'triangle', dur: 0.3, gain: 0.09 }); tone(1108, { dur: 0.34, gain: 0.06, delay: 0.05 }); },
  resonance() { PENTA.slice(0, 4).forEach((f, i) => tone(f, { type: 'triangle', dur: 0.4, gain: 0.1, delay: i * 0.07 })); },
  freeze() { tone(1568, { dur: 0.35, gain: 0.07, slide: -500 }); noiseBurst({ freq: 4200, dur: 0.2, gain: 0.04 }); },
  turn() { tone(392, { type: 'triangle', dur: 0.2, gain: 0.08 }); tone(587, { type: 'triangle', dur: 0.26, gain: 0.08, delay: 0.09 }); },
  win() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, { type: 'triangle', dur: 0.55, gain: 0.12, delay: i * 0.13 })); },
  lose() { [440, 349, 294, 220].forEach((f, i) => tone(f, { type: 'triangle', dur: 0.5, gain: 0.1, delay: i * 0.16 })); },
  select() { tone(880, { dur: 0.08, gain: 0.04 }); },
  denied() { tone(160, { type: 'square', dur: 0.12, gain: 0.04 }); },
};
