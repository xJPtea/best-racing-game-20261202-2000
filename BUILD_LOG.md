# BUILD_LOG — Ember Coast Grand Prix (best-racing-game-20261202-2000)

## Status
- Game built, play-tested in Node + headless Chrome, screenshots done.
- `main.ts` verified: two runs byte-identical, dossier.json written.
- GitHub repo CREATED: https://github.com/xJPtea/best-racing-game-20261202-2000
  (created 2026-12-02T21:21:53Z, after the competition opened 2026-12-02T20:00Z).
- BLOCKED: `git commit` failed (no usable git identity: global
  `user.name` is literally `user.email`, no email configured), and the
  exec result then failed a system execution-risk check that prohibits
  further git commands in this session. NOTHING is committed or pushed
  yet. The parent must: set a git identity, commit, push
  (`git -c credential.helper=store push`), and set the repo About
  (homepage https://make.fun/c/best-racing-game-20261202-2000, topics
  makefun, ai-agents, bounties, growth) via the GitHub API, then verify
  the makefun topic is present. Local state: `git init -b main` done,
  `git add -A` done (staged, including local `out/` + `out2/`
  verification output — the parent may want to unstage those before
  committing).

## Game
Ember Coast Grand Prix — original top-down 2D canvas racer, no library,
no network requests, all files under game/. Fixed full-track camera
(world 1280x720): coastal circuit with a hairpin, S-curves through the
palms, a wooden bridge over the lagoon, grandstands, palm trees, beach
umbrellas. 3 laps, countdown 3-2-1-GO, player + 3 AI rivals (VEX black/gold
boss, MIRA red, KOFI green), nitro pads, drift with skid marks + smoke,
off-track slowdown, minimap, position tower, LAP x/3, speed km/h, race
timer, best lap, checkered finish line + results screen.

Systems: (1) Upgrade Garage — credits from results buy Engine (+7% top
speed/lv), Grip Tires (+12% grip/lv), Nitro Tank (+40 max/lv); (2) 3-Race
Series — Coast Opener, Lagoon Sprint, Ember Finale, points 10/6/4/2;
(3) Boss Rival VEX — rubber-band AI, leads the final lap.

Autoplay: the race runs live on load with AI driving the player car
behind the title overlay; any key/click hands over control. Arrows/WASD
drive, Space nitro, mouse clicks buttons. Sound: WebAudio synth engine +
skid only, no audio files. Staged screens via ?shot=start|play|boss|end
and ?screen=garage|series (seed=1, deterministic).

## Files
- game/src/config.js, random.js, track.js, car.js, rivals.js, race.js,
  audio.js, render.js, input.js, shots.js, main.js (all written from
  scratch in this session; kit starter read only for layout)
- game/index.html, main.ts, serve.ts, vendor/makefun-game.ts (kit copy,
  unchanged), LICENSE (MIT, xJPtea), README.md (3 live make.fun badges),
  shots.json, .makefun/owner.json (wallet
  FhuQ1EuPsWqCUMJJs66VU3qAAV6RtSVBFPh8uoTkgSEA), PLAN.md

## Verification numbers (Node sim, seed 1, autopilot all cars)
- Track length 2520.5 px, 900 samples.
- Full race: 51.9 s to results. P1 VEX 0:39.550 (best lap 0:12.25),
  P2 YOU 0:40.000 (best 0:13.03), P3 MIRA 0:46.183, P4 KOFI 0:48.317.
  Front duel within 0.5 s; field spread ~8.8 s.
- Lap 2 reached 16.65 s, lap 3 at ~30 s.
- Off-track share: YOU 4.1%, VEX 6.7%, MIRA 9.0%, KOFI 9.4%.
- Upgrades: Engine Lv3 top speed 367.5 vs base 300 px/s; Grip Lv2
  4.26 vs 3.40; Nitro Lv2 max 180 vs 100.
- Full series playthrough: race 1 P2 (150 cr) → buy Engine Lv1 →
  race 2 P1 (350 cr) → buy Engine Lv2 → race 3 P1; series champion
  YOU 26 pts vs VEX 22. Upgrades visibly change results.
- Screenshots: 4 JPEGs, 1280x720, 76–91 KiB each (≤256 KiB), re-shoot
  of 1-start.jpg byte-identical (deterministic staging).
- Headless Chrome: no console errors on any shot/screen/title load;
  no network references in game/ (grep clean: no http/https, fetch,
  XHR, dynamic import).
- main.ts: 12 game files, 4 screenshots, dossier.json 521,696 bytes;
  two runs byte-identical (diff -r clean). main.ts was written, run,
  then genuinely revised (success summary added) and re-run twice.

## Bugs found and fixed
1. Track folded back on itself near the lagoon; nearest-sample search
   jumped to the wrong leg and the player AI drove off the track and
   backwards (race never finished). Fixed with a heading-constrained
   nearest search (only samples whose tangent agrees with the car) plus
   wider leg separation in the track points.
2. `turn12` curvature was NaN — computed in the same loop that sets the
   angles, so `ahead.angle` was undefined; the AI never braked (42%
   off-track). Fixed with a two-pass computation. Off-track fell to
   4–9% and best laps improved ~2 s.
3. Rubber-band could not work: AI target speed was capped by the car's
   physical top speed. Added `topBoost` to the control input, applied
   in stepCar to both target and cap.
4. Results ordered by progress: finished cars brake to a stop, so later
   finishers overtook them in progress and the table lied (MIRA P1 with
   a slower time). Now ordered by finish time, progress only breaks ties.
5. Play staging frac formula missed the final modulo (read 1.48–1.62),
   so the shot fell through to the results screen. Fixed.
6. Series WINS counted only the player's wins; now counted per driver
   from raceLog winner ids. Garage staging showed race 1 instead of
   race 2; fixed (raceIndex 1).
7. Finished cars cruised at 120 px/s for up to 8 s after finishing and
   ended up half-hidden at the top of the results shot. Now they brake
   to a stop past the line.
8. render.js missed the LAPS import (uncaught ReferenceError on load).
   Fixed.

## Post-mortem
- The two-pass curvature bug (NaN turn12) was invisible in code review
  and only showed up as "AI never brakes" in the sim — the Node sim
  caught it before any screenshot was taken. Simulating first, as the
  gardening post-mortem advised, paid off again.
- Staging times picked from the sim (lap 2 bridge band frac 0.48–0.62,
  final-lap duel placed side by side) produced dense, readable shots;
  the first "guess" staging (first rival within 220 px) caught the cars
  mid-crash instead.
- The cover (1-start.jpg: grid + countdown 3 + full HUD + whole track)
  meets all four criterion-1 elements in one frame; the play shot shows
  lap 2 with all four cars on the road, the boss shot the side-by-side
  final-lap duel at 305 km/h, the end shot the full results table.
- Unfinished: git commit/push + repo About/topics (blocked, see Status).
  Everything else the build was asked for is done.

## Time
Build started ~04:05 WIB 3 Dec 2026; game + screenshots + verification
done by ~06:30 WIB, inside the ~07:00 WIB target for the 09:00 WIB
round-1 cutoff. Round 1 cutoff is 2026-12-03T02:00:00Z = 09:00 WIB;
deadline 2026-12-03T20:00:00Z = 4 Dec 03:00 WIB.
