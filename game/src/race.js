// Race state machine: countdown, laps, positions, points, credits and the
// upgrade garage, plus the 3-race series standings and the boss rival Vex.
//
// Screens: 'title' (live demo race behind the overlay), 'countdown',
// 'racing', 'results' (after a race), 'garage' (between races),
// 'series' (final standings). The race itself is always simulated live.

import { CARS, LAPS, POINTS_TABLE, CREDIT_PER_POINT, CREDIT_WIN_BONUS, SERIES_RACES, SERIES_NAMES, UPGRADE_TABLE } from './config.js';
import { TRACK } from './track.js';
import { makeCar, stepCar } from './car.js';
import { driveAI, driveDemo } from './rivals.js';
import { makeRng } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_COUNTDOWN = 'countdown';
export const SCREEN_RACING = 'racing';
export const SCREEN_RESULTS = 'results';
export const SCREEN_GARAGE = 'garage';
export const SCREEN_SERIES = 'series';

export function makeRace(seed) {
  const rng = makeRng(seed);
  return {
    seed,
    rng,
    screen: SCREEN_TITLE,
    cars: [],
    raceIndex: 0, // 0-based race inside the series
    seriesPoints: [0, 0, 0, 0],
    credits: 0,
    upgrades: { engine: 0, grip: 0, nitro: 0 },
    time: 0, // race clock (seconds since GO)
    countdown: 0, // seconds left in the 3-2-1-GO
    countdownShown: 3,
    demo: true, // AI drives the player's car until input arrives
    playerControl: false,
    results: null, // [{car, position, time, points, credits}]
    message: '',
    messageTime: 0,
    lap: 1,
    beatVex: false,
    raceLog: [],
  };
}

/** Place the four cars on the grid and reset the clock. */
export function startRace(race, demo) {
  race.cars = CARS.map((def, i) => makeCar(def, i, i === 0 ? race.upgrades : undefined));
  race.time = 0;
  race.countdown = 3.6;
  race.countdownShown = 3;
  race.screen = SCREEN_COUNTDOWN;
  race.demo = demo;
  race.playerControl = false;
  race.results = null;
  race.lap = 1;
  race.message = '';
  for (const car of race.cars) {
    car.lapStart = 0;
    car.progress = -40 - CARS.indexOf(car.def) * 42; // just behind the line
  }
}

export function gridOrder(race) {
  return [...race.cars].sort((a, b) => b.progress - a.progress);
}

/** Position of a car in the field (1 = first). */
export function positionOf(race, car) {
  return gridOrder(race).indexOf(car) + 1;
}

function fmtTime(t) {
  if (t === null || t === undefined) return '--:--.---';
  const m = Math.floor(t / 60);
  const s = t - m * 60;
  return `${m}:${s.toFixed(3).padStart(6, '0')}`;
}

function finishRace(race) {
  // Order by finish time (earlier is better); cars that never crossed the
  // line in time keep the order they hold by progress.
  const order = [...race.cars].sort((a, b) => {
    const ta = a.finishTime ?? Infinity;
    const tb = b.finishTime ?? Infinity;
    if (ta !== tb) return ta - tb;
    return b.progress - a.progress;
  });
  const results = order.map((car, i) => {
    const points = POINTS_TABLE[i] ?? 0;
    let credits = points * CREDIT_PER_POINT;
    if (i === 0) credits += CREDIT_WIN_BONUS;
    return { car, position: i + 1, time: car.finishTime, points, credits };
  });
  const playerResult = results.find((r) => r.car.def.id === 'you');
  race.credits += playerResult.credits;
  for (let i = 0; i < order.length; i += 1) {
    const idx = CARS.indexOf(order[i].def);
    race.seriesPoints[idx] += POINTS_TABLE[i] ?? 0;
  }
  const vexResult = results.find((r) => r.car.def.id === 'vex');
  race.beatVex = playerResult.position < vexResult.position;
  race.results = results;
  race.screen = SCREEN_RESULTS;
  race.raceLog.push({
    race: SERIES_NAMES[race.raceIndex],
    winner: results[0].car.def.id,
    position: playerResult.position,
    time: playerResult.time,
    points: playerResult.points,
    credits: playerResult.credits,
    beatVex: race.beatVex,
  });
}

/** Buy one upgrade level with credits. Returns true when it worked. */
export function buyUpgrade(race, key) {
  const table = UPGRADE_TABLE[key];
  const level = race.upgrades[key];
  if (level >= table.max) return false;
  const cost = table.costs[level];
  if (race.credits < cost) return false;
  race.credits -= cost;
  race.upgrades[key] = level + 1;
  return true;
}

export function seriesLeader(race) {
  let best = 0;
  for (let i = 1; i < race.seriesPoints.length; i += 1) {
    if (race.seriesPoints[i] > race.seriesPoints[best]) best = i;
  }
  return best;
}

/** Advance the whole race one fixed step. `input` is the player's control state. */
export function stepRace(race, input, dt) {
  if (race.screen === SCREEN_COUNTDOWN) {
    race.countdown -= dt;
    const shown = Math.ceil(race.countdown);
    if (shown !== race.countdownShown) race.countdownShown = shown;
    if (race.countdown <= 0) {
      race.screen = SCREEN_RACING;
      race.time = 0;
      for (const car of race.cars) car.lapStart = 0;
    }
    return;
  }
  if (race.screen !== SCREEN_RACING && race.screen !== SCREEN_TITLE) return;

  const racing = race.screen === SCREEN_RACING;
  if (racing) race.time += dt;

  for (const car of race.cars) {
    const isPlayer = car.def.id === 'you';
    let ctl;
    if (car.finished) {
      // A finished car coasts to a stop just past the line instead of cruising on.
      ctl = { throttle: 0, brake: 0.35, steer: 0, nitro: false };
    } else if (isPlayer && race.playerControl && racing) {
      ctl = {
        throttle: input.up ? 1 : 0,
        brake: input.down ? 1 : 0,
        steer: (input.left ? -1 : 0) + (input.right ? 1 : 0),
        nitro: input.nitro,
      };
    } else if (racing) {
      ctl = driveAI(car, race, dt);
    } else {
      ctl = driveDemo(car, race);
    }
    stepCar(car, ctl, dt, race.time);

    // Lap counting: every full track length past the line is a lap.
    if (racing && !car.finished) {
      const lap = Math.floor(car.progress / TRACK.length) + 1;
      if (lap > car.lap) {
        const lapTime = race.time - car.lapStart;
        if (race.time > 0.5 && (car.bestLap === null || lapTime < car.bestLap)) car.bestLap = lapTime;
        car.lapStart = race.time;
        car.lap = lap;
        if (car.def.id === 'you') {
          race.lap = Math.min(lap, LAPS);
          if (lap === LAPS) race.message = 'FINAL LAP — catch VEX!';
          else race.message = `LAP ${lap}/${LAPS}`;
          race.messageTime = 2.5;
        }
        if (lap > LAPS) {
          car.finished = true;
          car.finishTime = race.time;
        }
      }
    }
  }
  if (race.messageTime > 0) race.messageTime -= dt;

  // The race ends when the player finishes and the rest have crossed the
  // line too (or 12 s later, so the results table always has real times).
  const player = race.cars[0];
  if (racing && player.finished) {
    if (race.cars.every((c) => c.finished) || race.time > player.finishTime + 12) {
      for (const car of race.cars) {
        if (!car.finished) {
          car.finished = true;
          car.finishTime = race.time;
        }
      }
      finishRace(race);
    }
  }
}

/** Move on after a results screen: garage, next race, or the series table. */
export function advanceAfterResults(race) {
  if (race.raceIndex + 1 >= SERIES_RACES) {
    race.screen = SCREEN_SERIES;
    return;
  }
  race.raceIndex += 1;
  race.screen = SCREEN_GARAGE;
}

/** Start the next race from the garage. */
export function startNextRace(race) {
  startRace(race, false);
}

export { fmtTime };
