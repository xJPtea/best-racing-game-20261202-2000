# Ember Coast Grand Prix

[![make.fun · best-racing-game-20261202-2000](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/xJPtea/best-racing-game-20261202-2000/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/xJPtea/best-racing-game-20261202-2000/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)

An original top-down racing game for the [Make the best racing game](https://make.fun/c/best-racing-game-20261202-2000) bounty on make.fun.

You race a 3-lap grand prix on the Ember Coast circuit — a coastal loop with
a hairpin, S-curves through the palms, and a wooden bridge over the lagoon —
against three AI rivals. Corners reward braking early: carry too much speed
into the hairpin and you drift wide onto the sand. Nitro pads on the
straight refill your tank; hit SPACE on the straight and you pull away.

Three systems give the game its depth:

- **Upgrade Garage** — race results earn credits; spend them between races
  on Engine (+7% top speed per level), Grip Tires (+12% corner grip) and a
  bigger Nitro Tank. Upgrades change how the car actually handles.
- **3-Race Series** — Coast Opener, Lagoon Sprint, Ember Finale. Points
  10/6/4/2 per race, and the standings decide the series champion.
- **Boss Rival VEX** — a black-and-gold car with rubber-band AI. He leads
  the final lap; beating him is the win condition of the series.

The game plays itself in demo mode the moment the page opens — an AI drives
your car behind the title screen. Press any key or click to take the wheel.
Keyboard (arrows / WASD to drive, Space for nitro) and mouse both work.
No network requests, no build step: static files only, sounds synthesised
with WebAudio.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

## Screenshots

- `1-start.jpg` — the grid, countdown on 3, full HUD
- `2-play.jpg` — lap 2, mid-race, nitro pad ahead
- `3-boss.jpg` — final lap, side by side with VEX
- `4-end.jpg` — results screen with series points

Staged deterministically with `?shot=start|play|boss|end&seed=1` (see
`shots.json`).
