// Tiny synthesized sound: no audio files, everything is oscillators and
// filtered noise made on the spot. The context only starts after the first
// click or key press, as browsers require.

let ctx = null;
let master = null;

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtor) return;
  ctx = new AudioCtor();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
}

function tone(freqFrom, freqTo, seconds, type, volume, delay = 0) {
  if (!ctx) return;
  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqFrom, start);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), start + seconds);
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
  osc.connect(gain).connect(master);
  osc.start(start);
  osc.stop(start + seconds + 0.02);
}

function noiseBurst(seconds, filterFreq, volume, delay = 0) {
  if (!ctx) return;
  const start = ctx.currentTime + delay;
  const frames = Math.max(1, Math.floor(ctx.sampleRate * seconds));
  const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < frames; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const gain = ctx.createGain();
  gain.gain.value = volume;
  source.connect(filter).connect(gain).connect(master);
  source.start(start);
}

export const sfx = {
  castWhoosh() { noiseBurst(0.28, 1400, 0.16); },
  plip() { tone(620, 210, 0.14, 'sine', 0.22); noiseBurst(0.08, 900, 0.05); },
  nibble() { tone(880, 660, 0.07, 'sine', 0.07); },
  biteAlarm() { tone(1180, 1180, 0.09, 'square', 0.05); tone(1560, 1560, 0.12, 'square', 0.05, 0.09); },
  hookSet() { tone(300, 720, 0.12, 'triangle', 0.2); noiseBurst(0.16, 1800, 0.14); },
  reelClick() { tone(1900, 1500, 0.03, 'square', 0.025); },
  splash() { noiseBurst(0.4, 1100, 0.24); tone(240, 90, 0.3, 'sine', 0.1); },
  lineSnap() { tone(1400, 180, 0.22, 'sawtooth', 0.14); },
  coinChime() { tone(1320, 1320, 0.1, 'sine', 0.12); tone(1760, 1760, 0.16, 'sine', 0.12, 0.09); },
  shopBell() { tone(1046, 1046, 0.18, 'triangle', 0.14); },
  denied() { tone(220, 180, 0.16, 'triangle', 0.12); },
};
