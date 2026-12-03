// AI drivers: steer toward a lookahead point on the racing line, brake for
// corners by reading the track's curvature ahead, and (for Vex, the boss)
// rubber-band to the player on the final lap so the duel stays close.

import { TRACK } from './track.js';
import { angleDiff } from './car.js';

/**
 * Build the control input for one AI car this step.
 * `race` gives the boss context: the player's progress and the current lap.
 */
export function driveAI(car, race, dt) {
  const stats = car.stats;
  // Lookahead grows with speed so the car aims further down fast straights.
  const look = 90 + car.speed * 0.55;
  const target = TRACK.at(car.progress + look);
  const wantAngle = Math.atan2(target.y - car.y, target.x - car.x);
  const steer = clamp(angleDiff(wantAngle, car.angle) * 2.2, -1, 1);

  // Rubber-band first: it scales both the target speed and the physical
  // top speed, so a car far behind can actually catch up.
  let topBoost = 1;
  if (car.def.boss && race && race.lap >= 3) {
    const player = race.cars[0];
    const gap = player.progress - car.progress;
    if (gap > 0) topBoost = 1.1; // behind: push harder
    else if (gap < -350) topBoost = 0.94; // far ahead: let the player catch up
  }
  // The field stays close: a car far behind gets a push, one far ahead eases off.
  if (race) {
    const leader = Math.max(...race.cars.map((c) => c.progress));
    const gap = leader - car.progress;
    if (gap > 1500) topBoost = Math.max(topBoost, 1.12);
    else if (gap > 700) topBoost = Math.max(topBoost, 1.06);
    else if (gap < -700) topBoost = Math.min(topBoost, 0.96);
  }

  // Corner speed: the sharper the turn ahead, the slower the target speed.
  // Read far ahead so braking starts before the corner, not inside it.
  let corner = 0;
  for (let d = 40; d <= 420; d += 40) {
    corner = Math.max(corner, Math.abs(TRACK.at(car.progress + d).turn12));
  }
  let targetSpeed = stats.topSpeed * topBoost;
  if (corner > 0.55) targetSpeed *= 0.45;
  else if (corner > 0.35) targetSpeed *= 0.62;
  else if (corner > 0.2) targetSpeed *= 0.8;

  const throttle = car.speed < targetSpeed ? 1 : 0;
  const brake = car.speed > targetSpeed + 10 ? 1 : 0;
  // Nitro on long straights when the tank is nearly full.
  const nitro = corner < 0.12 && car.nitro > 70 && car.speed > 180;
  void dt;
  return { throttle, brake, steer, nitro, topBoost };
}

/** The demo autopilot: same AI, but it also drives the player's car on the title screen. */
export function driveDemo(car, race) {
  return driveAI(car, race, 0);
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}
