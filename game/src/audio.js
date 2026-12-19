// Synthesized WebAudio: engine hum, ring chimes, storm thuds. No assets.
let ctx = null;
let master = null;
let engineOsc = null;
let engineGain = null;
let muted = false;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  engineOsc = ctx.createOscillator();
  engineOsc.type = 'sawtooth';
  engineOsc.frequency.value = 72;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass'; filter.frequency.value = 420;
  engineGain = ctx.createGain();
  engineGain.gain.value = 0.0;
  engineOsc.connect(filter).connect(engineGain).connect(master);
  engineOsc.start();
}

export function setEngine(throttle, flying) {
  if (!ctx || !engineOsc) return;
  const t = ctx.currentTime;
  engineOsc.frequency.setTargetAtTime(58 + throttle * 88, t, 0.12);
  engineGain.gain.setTargetAtTime(flying ? 0.045 + throttle * 0.05 : 0.012, t, 0.18);
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}
export function isMuted() { return muted; }

function tone(freq, dur, type = 'sine', vol = 0.22, slideTo = null, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(vol, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(master);
  o.start(t0); o.stop(t0 + dur + 0.05);
}

function noise(dur, vol = 0.3, freq = 700) {
  if (!ctx) return;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq;
  const g = ctx.createGain(); g.gain.value = vol;
  src.connect(f).connect(g).connect(master);
  src.start();
}

export function sfx(name) {
  if (!ctx || muted) return;
  if (name === 'ring') { tone(880, 0.22, 'sine', 0.22); tone(1318, 0.3, 'sine', 0.18, null, 0.07); }
  else if (name === 'perfect') { [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.32, 'triangle', 0.22, null, i * 0.07)); }
  else if (name === 'star') tone(1568, 0.16, 'triangle', 0.16, 2093);
  else if (name === 'miss') tone(330, 0.28, 'sine', 0.14, 220);
  else if (name === 'near') noise(0.22, 0.12, 1800);
  else if (name === 'wind') noise(0.7, 0.1, 500);
  else if (name === 'crash') { noise(0.45, 0.4, 420); tone(96, 0.45, 'sine', 0.34, 48); }
  else if (name === 'win') { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.5, 'triangle', 0.22, null, i * 0.12)); }
  else if (name === 'down' || name === 'timeout') { tone(392, 0.7, 'triangle', 0.2, 196); noise(0.6, 0.18, 300); }
  else if (name === 'click') tone(660, 0.08, 'triangle', 0.14);
}
