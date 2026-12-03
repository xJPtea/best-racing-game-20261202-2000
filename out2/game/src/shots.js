// Deterministic staged scenes behind ?shot=start|play|boss|end. Each scene
// plays the real rules forward from a fresh world at a fixed step, with the
// autopilot driving every car, so the frame is what a short game really
// looks like — the same seed always gives the same frame.

import { STEP, LAPS, SERIES_RACES } from './config.js';
import { TRACK } from './track.js';
import { makeRace, startRace, stepRace, SCREEN_TITLE, SCREEN_RACING, SCREEN_RESULTS } from './race.js';

const SAMPLE = STEP;

/** Run the race forward with the autopilot until `stopAt(race)` is true. */
function simulate(race, stopAt, maxSeconds) {
  const input = { up: false, down: false, left: false, right: false, nitro: false };
  const steps = Math.floor(maxSeconds / SAMPLE);
  for (let i = 0; i < steps; i += 1) {
    stepRace(race, input, SAMPLE);
    if (stopAt(race)) return true;
  }
  return false;
}

function distanceBetween(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/** Place two cars side by side at a distance along the track, at speed. */
function placeSideBySide(race, carA, carB, progress, speed) {
  const p = TRACK.at(progress);
  const nx = -p.ty;
  const ny = p.tx;
  carA.x = p.x + nx * -16;
  carA.y = p.y + ny * -16;
  carB.x = p.x + nx * 16;
  carB.y = p.y + ny * 16;
  carA.angle = p.angle;
  carB.angle = p.angle;
  carA.speed = speed;
  carB.speed = speed;
  carA.progress = progress;
  carB.progress = progress;
  carA.trackIndex = TRACK.nearest(carA.x, carA.y, 0);
  carB.trackIndex = TRACK.nearest(carB.x, carB.y, 0);
}

/**
 * Set `race` to the named scene and return it. Unknown names fall back to start.
 * The caller renders one frame and freezes; nothing here touches the DOM.
 */
export function stageShot(name, seed) {
  const race = makeRace(seed);
  if (name === 'play') {
    startRace(race, false);
    // Race into lap 2 until the player is on the bridge / S-curves stretch,
    // the most photogenic part of the circuit, with the field around.
    simulate(race, (r) => {
      if (r.screen !== SCREEN_RACING || r.cars[0].lap < 2) return false;
      const frac = (((r.cars[0].progress % TRACK.length) + TRACK.length) % TRACK.length) / TRACK.length;
      return frac >= 0.48 && frac <= 0.62;
    }, 90);
    race.message = 'LAP 2/3 — NITRO PAD AHEAD';
    race.messageTime = 99;
    return race;
  }
  if (name === 'boss') {
    startRace(race, false);
    simulate(race, (r) => r.screen === SCREEN_RACING && r.cars[0].lap >= LAPS, 150);
    const player = race.cars[0];
    const vex = race.cars.find((c) => c.def.id === 'vex');
    const duelAt = (LAPS - 1) * TRACK.length + TRACK.length * 0.42;
    placeSideBySide(race, player, vex, duelAt, 265);
    race.lap = LAPS;
    race.message = 'FINAL LAP — DUEL WITH VEX';
    race.messageTime = 99;
    return race;
  }
  if (name === 'end') {
    startRace(race, false);
    simulate(race, (r) => r.screen === SCREEN_RESULTS, 400);
    return race;
  }
  // start: the grid, countdown on 3, HUD up.
  startRace(race, false);
  race.countdown = 3.0;
  race.countdownShown = 3;
  race.message = '';
  return race;
}

/**
 * Stage a non-race screen (garage / series standings) for visual checks:
 * finish one race with the autopilot, then move to the requested screen.
 */
export function stageScreen(name, seed) {
  const race = makeRace(seed);
  startRace(race, false);
  simulate(race, (r) => r.screen === SCREEN_RESULTS, 400);
  if (name === 'garage') {
    race.raceIndex = 1; // the garage opens after race 1, before race 2
    race.screen = 'garage';
    return race;
  }
  if (name === 'series') {
    race.raceIndex = SERIES_RACES - 1;
    race.screen = 'series';
    return race;
  }
  return race;
}

export { SCREEN_TITLE, SCREEN_RACING, SCREEN_RESULTS };
