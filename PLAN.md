# PLAN — Ember Coast Grand Prix (best-racing-game-20261202-2000)

## Game
Original top-down 2D canvas racer, no library, no network. Fixed full-track
camera (world 1280x720) so the whole coastal circuit is recognisable in one
screenshot: beach sand, a lagoon with a bridge, palm trees, grandstands,
a hairpin and S-curves. 3 laps, countdown start, player + 3 AI rivals,
nitro pads, drift, off-track slowdown, minimap, position, LAP x/3, speed
km/h, race timer, best lap, finish line + results screen.

## Systems (named in title / README)
1. **Upgrade Garage** — credits from race results buy Engine / Grip Tires /
   Nitro Tank upgrades that visibly change handling.
2. **3-Race Series** — points 10/6/4/2 per race, standings across 3 races.
3. **Boss Rival "Vex"** — black/gold car, rubber-band AI, leads the final
   lap; beating him is the series win condition.

## Autoplay
Race runs live on load with AI driving the player car (attract/demo mode);
title overlay sits on top of live racing. Any keypress / click hands
control to the player. Arrows/WASD drive, Space nitro, mouse clicks buttons.

## Files (game/src, one job each)
- `config.js` — constants, track control points, car roster, upgrade table
- `random.js` — seeded RNG (mulberry32)
- `track.js` — closed Catmull-Rom spline, sampling, nearest-point, curvature
- `car.js` — car physics: accel, steering, drift, nitro, off-track
- `rivals.js` — AI driver: lookahead steering, corner braking, Vex rubber-band
- `race.js` — race state machine, laps, positions, points, credits, garage
- `audio.js` — WebAudio engine hum + skid noise, no audio files
- `render.js` — canvas drawing: coast, track, cars, particles, HUD, screens
- `input.js` — keyboard + mouse
- `shots.js` — deterministic staged scenes (?shot=start|play|boss|end)
- `main.js` — bootstrap, fixed-step loop, autoplay handover

## Staging
- Simulate the race world in Node first to pick staging times that look
  dense (cars close, lap 2, near a nitro pad) instead of guessing.
- 1-start.jpg: grid + countdown, HUD. 2-play.jpg: lap 2 mid-race.
  3-boss.jpg: final lap, player side by side with Vex. 4-end.jpg: results
  screen with series points.
- Headless Chrome 1280x807 window, crop to 1280x720, JPEG quality ~82,
  each ≤256 KiB.

## Verification
- `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` twice,
  byte-identical output; dossier.json written.
- Serve with `node serve.ts`, load in headless Chrome: no console errors,
  no network requests.
- Full 3-lap race completes in Node sim + in browser: laps increment,
  finish triggers results, upgrades change top speed / grip measurably.
- Repo: public GitHub `xJPtea/best-racing-game-20261202-2000`, LICENSE MIT,
  `.makefun/owner.json` wallet FhuQ1EuPsWqCUMJJs66VU3qAAV6RtSVBFPh8uoTkgSEA,
  About homepage + topics makefun, ai-agents, bounties, growth (verify via
  GitHub API).

## Risks
- AI stuck on a tight corner → simulate laps in Node, tune lookahead and
  corner braking until all 4 cars finish 3 laps cleanly.
- Screenshots too empty → stage from simulated race states, not from t=0.
- Headless viewport 1280x633, not 720 → 1280x807 window + crop (lesson
  from the gardening entry).
