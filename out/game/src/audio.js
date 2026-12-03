// Synthesised sound only: a WebAudio engine hum whose pitch follows speed,
// a filtered-noise skid when a car drifts, and a short beep for the
// countdown. No audio files, no network. Created lazily on first input,
// because browsers block audio before a user gesture.

let ctx = null;
let engineOsc = null;
let engineGain = null;
let skidSource = null;
let skidGain = null;
let skidFilter = null;
let enabled = false;

function ensureContext() {
  if (ctx !== null) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  engineOsc = ctx.createOscillator();
  engineOsc.type = 'sawtooth';
  engineOsc.frequency.value = 60;
  engineGain = ctx.createGain();
  engineGain.gain.value = 0;
  const engineFilter = ctx.createBiquadFilter();
  engineFilter.type = 'lowpass';
  engineFilter.frequency.value = 900;
  engineOsc.connect(engineFilter);
  engineFilter.connect(engineGain);
  engineGain.connect(ctx.destination);
  engineOsc.start();

  const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  skidSource = ctx.createBufferSource();
  skidSource.buffer = buffer;
  skidSource.loop = true;
  skidFilter = ctx.createBiquadFilter();
  skidFilter.type = 'bandpass';
  skidFilter.frequency.value = 1100;
  skidGain = ctx.createGain();
  skidGain.gain.value = 0;
  skidSource.connect(skidFilter);
  skidFilter.connect(skidGain);
  skidGain.connect(ctx.destination);
  skidSource.start();
  return ctx;
}

/** Call from a user gesture (keypress / click) to unlock audio. */
export function unlockAudio() {
  const c = ensureContext();
  if (c && c.state === 'suspended') void c.resume();
  enabled = c !== null;
}

/** Per-frame sound update from the player's car. */
export function updateAudio(player, racing) {
  if (!enabled || ctx === null) return;
  const speed = player ? player.speed : 0;
  const targetEngine = racing ? 0.03 + (speed / 320) * 0.06 : 0.012;
  engineOsc.frequency.setTargetAtTime(55 + speed * 0.55, ctx.currentTime, 0.08);
  engineGain.gain.setTargetAtTime(targetEngine, ctx.currentTime, 0.1);
  const skidding = racing && player && player.drifting;
  skidGain.gain.setTargetAtTime(skidding ? 0.05 : 0, ctx.currentTime, 0.06);
}

/** One countdown beep; higher pitch for GO. */
export function beep(final) {
  if (!enabled) return;
  const c = ensureContext();
  if (!c) return;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = 'square';
  osc.frequency.value = final ? 880 : 440;
  gain.gain.setValueAtTime(0.08, c.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.22);
  osc.connect(gain);
  gain.connect(c.destination);
  osc.start();
  osc.stop(c.currentTime + 0.25);
}
