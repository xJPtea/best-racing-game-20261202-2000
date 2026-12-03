// One racing car: arcade physics shared by the player and the AI rivals.
// Position is free (x, y, angle); the track module keeps it honest about
// laps, off-track slowdown and nitro pads. Drift is a sideways slide that
// leaves skid marks when the driver steers hard at speed.

import { CAR_BASE, NITRO_MAX_BASE, NITRO_PADS } from './config.js';
import { TRACK } from './track.js';

/** Handling stats after garage upgrades (levels: {engine, grip, nitro}). */
export function carStats(def, levels) {
  const engine = levels?.engine ?? 0;
  const grip = levels?.grip ?? 0;
  const nitro = levels?.nitro ?? 0;
  return {
    topSpeed: CAR_BASE.topSpeed * Math.pow(1.07, engine) * def.skill,
    accel: CAR_BASE.accel * (0.95 + 0.05 * def.skill),
    brake: CAR_BASE.brake,
    grip: CAR_BASE.grip * Math.pow(1.12, grip),
    offTrackTop: CAR_BASE.offTrackTop,
    nitroBoost: CAR_BASE.nitroBoost,
    nitroDrain: CAR_BASE.nitroDrain,
    nitroPadGain: CAR_BASE.nitroPadGain,
    nitroMax: NITRO_MAX_BASE + nitro * 40,
  };
}

export function makeCar(def, gridSlot, levels) {
  const start = TRACK.at(-40 - gridSlot * 42);
  const side = gridSlot % 2 === 0 ? -24 : 24;
  const px = start.x + -start.ty * side;
  const py = start.y + start.tx * side;
  return {
    def,
    stats: carStats(def, levels),
    x: px,
    y: py,
    angle: start.angle,
    speed: 0,
    slide: 0, // sideways velocity while drifting
    steer: 0,
    nitro: NITRO_MAX_BASE,
    nitroOn: false,
    drifting: false,
    offTrack: false,
    trackIndex: 0,
    progress: 0, // unwrapped distance along the track (for lap counting)
    lap: 1,
    finished: false,
    finishTime: null,
    bestLap: null,
    lapStart: 0,
    skids: [], // recent skid-mark segments, drawn by render.js
    smoke: [], // drift smoke puffs
  };
}

function angleDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  return d;
}

/**
 * Advance one car one fixed step. `ctl` is {throttle 0..1, brake 0..1,
 * steer -1..1, nitro bool}. Returns nothing; mutates the car.
 */
export function stepCar(car, ctl, dt, time) {
  const s = car.stats;
  const prevIndex = car.trackIndex;

  // Steering: full lock only at low speed, less as speed rises.
  const speedFactor = 1 / (1 + car.speed / 170);
  const steerRate = s.grip * speedFactor;
  car.steer += (ctl.steer - car.steer) * Math.min(1, dt * 10);
  car.angle += car.steer * steerRate * dt * (car.speed >= 0 ? 1 : -1) * (car.speed > 8 ? 1 : car.speed / 8);

  // Nitro: burns charge, raises the top speed while held.
  car.nitroOn = ctl.nitro && car.nitro > 1 && car.speed > 40;
  if (car.nitroOn) car.nitro = Math.max(0, car.nitro - s.nitroDrain * dt);
  // topBoost lets the AI rubber-band past its nominal top speed.
  const top = s.topSpeed * (car.nitroOn ? s.nitroBoost : 1) * (ctl.topBoost ?? 1);

  // Longitudinal: throttle, brake, drag, and the off-track cap.
  if (ctl.throttle > 0) car.speed += s.accel * ctl.throttle * dt * (car.nitroOn ? 1.35 : 1);
  if (ctl.brake > 0) car.speed -= s.brake * ctl.brake * dt;
  car.speed -= car.speed * 0.25 * dt; // rolling drag
  if (!car.offTrack && car.speed > top) car.speed = Math.max(top, car.speed - 500 * dt);
  if (car.offTrack && car.speed > s.offTrackTop) car.speed = Math.max(s.offTrackTop, car.speed - 600 * dt);
  if (car.speed < 0) car.speed = 0;

  // Drift: hard steering at speed builds sideways slide and skid marks.
  const hardTurn = Math.abs(car.steer) > 0.65 && car.speed > 150;
  car.drifting = hardTurn;
  const targetSlide = hardTurn ? car.steer * car.speed * 0.35 : 0;
  car.slide += (targetSlide - car.slide) * Math.min(1, dt * (hardTurn ? 4 : 8));

  const forwardX = Math.cos(car.angle);
  const forwardY = Math.sin(car.angle);
  const sideX = -forwardY;
  const sideY = forwardX;
  car.x += (forwardX * car.speed + sideX * car.slide) * dt;
  car.y += (forwardY * car.speed + sideY * car.slide) * dt;

  if (car.drifting) {
    const bx = car.x - forwardX * car.def.len * 0.45;
    const by = car.y - forwardY * car.def.len * 0.45;
    car.skids.push({ x: bx, y: by, angle: car.angle, life: 1.6 });
    if (car.skids.length > 90) car.skids.shift();
    if (Math.random() < 0.5) car.smoke.push({ x: bx, y: by, life: 0.7, r: 5 + Math.random() * 5 });
  }
  for (const skid of car.skids) skid.life -= dt;
  while (car.skids.length > 0 && car.skids[0].life <= 0) car.skids.shift();
  for (const puff of car.smoke) {
    puff.life -= dt;
    puff.r += dt * 14;
  }
  while (car.smoke.length > 0 && car.smoke[0].life <= 0) car.smoke.shift();

  // Track position: nearest sample, then unwrapped progress for lap counting.
  const expectedStep = Math.round((car.speed * dt) / (TRACK.length / TRACK.count));
  car.trackIndex = TRACK.nearest(car.x, car.y, prevIndex, car.angle, expectedStep);
  car.offTrack = !TRACK.onTrack(car.x, car.y, car.trackIndex);
  let delta = car.trackIndex - prevIndex;
  if (delta > TRACK.count / 2) delta -= TRACK.count;
  if (delta < -TRACK.count / 2) delta += TRACK.count;
  const stepDist = Math.max(-60, Math.min(60, (delta / TRACK.count) * TRACK.length));
  const prevS = ((car.progress % TRACK.length) + TRACK.length) % TRACK.length;
  car.progress += stepDist;

  // Nitro pads: crossing a pad's distance along the track refills the tank.
  const sNow = ((car.progress % TRACK.length) + TRACK.length) % TRACK.length;
  for (let p = 0; p < NITRO_PADS.length; p += 1) {
    const padS = NITRO_PADS[p] * TRACK.length;
    const crossed = prevS <= sNow ? prevS < padS && padS <= sNow : padS > prevS || padS <= sNow;
    if (crossed) car.nitro = Math.min(s.nitroMax, car.nitro + s.nitroPadGain);
  }
  void time;
}

export { angleDiff };
