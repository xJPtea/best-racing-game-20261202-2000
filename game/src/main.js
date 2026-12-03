// Ember Coast Grand Prix — bootstrap and game loop.
//
// On load the race is already running: an AI drives every car (including
// the player's) behind the title overlay. Any key or click hands the wheel
// to the player. With ?shot=start|play|boss|end the page stages one
// deterministic scene, renders it once and freezes, for screenshots.

import { WORLD, STEP } from './config.js';
import { makeRace, startRace, stepRace, advanceAfterResults, startNextRace, buyUpgrade, SCREEN_TITLE, SCREEN_COUNTDOWN, SCREEN_RACING, SCREEN_RESULTS, SCREEN_GARAGE, SCREEN_SERIES } from './race.js';
import { makeInput, attachInput } from './input.js';
import { render, currentButtons } from './render.js';
import { stageShot, stageScreen } from './shots.js';
import { unlockAudio, updateAudio, beep } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = WORLD.width;
canvas.height = WORLD.height;

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const screenName = params.get('screen');
const seed = Number(params.get('seed') ?? 1) || 1;

const input = makeInput();
attachInput(input, canvas);

if (shotName || screenName) {
  // Staged screenshot: one deterministic frame, then freeze.
  const race = shotName ? stageShot(shotName, seed) : stageScreen(screenName, seed);
  render(ctx, race);
  document.title = `Ember Coast Grand Prix — ${shotName ?? screenName}`;
} else {
  let race = makeRace(1);
  startRace(race, true);
  race.screen = SCREEN_TITLE;
  race.demo = true;

  let last = performance.now();
  let accumulator = 0;
  let lastCountdownShown = race.countdownShown;

  function hitButton(x, y) {
    for (const b of currentButtons()) {
      if (b.enabled && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b.id;
    }
    return null;
  }

  function handleInput() {
    const clicked = input.anyClick ? hitButton(input.anyClick.x, input.anyClick.y) : null;
    const hadKey = input.anyKey;
    input.anyKey = false;
    input.anyClick = null;
    if (!hadKey && !clicked && !input.pressedEnter && !input.pressedEscape) return;

    if (race.screen === SCREEN_TITLE) {
      if (hadKey || clicked) {
        unlockAudio();
        startRace(race, false);
      }
      return;
    }
    if (race.screen === SCREEN_RACING || race.screen === SCREEN_COUNTDOWN) {
      if (!race.playerControl && (hadKey || clicked)) {
        race.playerControl = true;
        race.demo = false;
        unlockAudio();
      }
      return;
    }
    if (race.screen === SCREEN_RESULTS) {
      if (input.pressedEnter || clicked === 'continue') {
        advanceAfterResults(race);
      }
      input.pressedEnter = false;
      return;
    }
    if (race.screen === SCREEN_GARAGE) {
      if (clicked && clicked.startsWith('buy-')) {
        buyUpgrade(race, clicked.slice(4));
      } else if (clicked === 'next-race') {
        startNextRace(race);
      }
      return;
    }
    if (race.screen === SCREEN_SERIES) {
      if (input.pressedEnter || clicked === 'again') {
        race = makeRace(1);
        startRace(race, true);
        race.screen = SCREEN_TITLE;
        race.demo = true;
      }
      input.pressedEnter = false;
      return;
    }
    input.pressedEnter = false;
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const elapsed = Math.min(0.1, (now - last) / 1000);
    last = now;
    handleInput();
    accumulator += elapsed;
    let guard = 0;
    while (accumulator >= STEP && guard < 5) {
      stepRace(race, input, STEP);
      accumulator -= STEP;
      guard += 1;
    }
    if (race.screen === SCREEN_COUNTDOWN && race.countdownShown !== lastCountdownShown) {
      lastCountdownShown = race.countdownShown;
      beep(race.countdownShown <= 0);
    }
    updateAudio(race.cars[0], race.screen === SCREEN_RACING);
    render(ctx, race);
  }
  requestAnimationFrame(frame);
}
