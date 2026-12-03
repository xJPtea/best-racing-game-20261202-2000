// Ember Coast Grand Prix — all tuning numbers and track data in one place.
// World is 1280x720, fixed full-track camera: the whole circuit is always visible.

export const WORLD = { width: 1280, height: 720 };
export const STEP = 1 / 60;
export const LAPS = 3;

// The coastal circuit, clockwise. Control points of a closed Catmull-Rom spline.
// Shape, in order: long bottom straight (start/finish) -> right hairpin ->
// S-curves through the palms -> bridge over the lagoon (top right) -> fast
// left sweeper back down the beach side.
export const TRACK_POINTS = [
  [230, 585], [550, 595], [850, 580], [1030, 555],
  [1130, 480], [1140, 380], [1070, 305], [950, 320],
  [880, 240], [960, 160], [800, 140], [580, 160],
  [410, 215], [300, 320], [225, 430], [205, 510],
];
export const TRACK_WIDTH = 96;
export const TRACK_SAMPLES = 900;

// Nitro pads: distances along the track (fractions of total length).
export const NITRO_PADS = [0.08, 0.38, 0.62, 0.86];
export const NITRO_PAD_RADIUS = 34;

// Car roster: name, colour, silhouette (body length/width), skill.
export const CARS = [
  { id: 'you', name: 'YOU', color: '#ffcf3f', trim: '#c78d00', len: 34, wid: 18, skill: 1.0, ai: false },
  { id: 'vex', name: 'VEX', color: '#1c1c22', trim: '#f5b301', len: 36, wid: 17, skill: 1.02, ai: true, boss: true },
  { id: 'mira', name: 'MIRA', color: '#e5484d', trim: '#ffffff', len: 33, wid: 18, skill: 0.98, ai: true },
  { id: 'kofi', name: 'KOFI', color: '#2f9e6e', trim: '#d8f3dc', len: 35, wid: 19, skill: 0.96, ai: true },
];

// Base handling; upgrades add to these (see race.js UPGRADE_TABLE).
export const CAR_BASE = {
  topSpeed: 300,        // px/s, flat out on tarmac
  accel: 210,           // px/s^2
  brake: 420,
  grip: 3.4,            // steering responsiveness (rad/s at full lock, scaled by speed)
  offTrackTop: 110,     // px/s cap when off the asphalt
  nitroBoost: 1.45,     // top-speed multiplier while nitro burns
  nitroDrain: 55,       // charge per second while burning
  nitroPadGain: 45,     // charge gained by crossing a pad
};

// Points per finishing position, and credits earned per race.
export const POINTS_TABLE = [10, 6, 4, 2];
export const CREDIT_PER_POINT = 25;
export const CREDIT_WIN_BONUS = 50;

export const UPGRADE_TABLE = {
  engine: { name: 'Engine', desc: '+7% top speed per level', max: 3, costs: [100, 200, 300], topSpeed: 1.07 },
  grip: { name: 'Grip Tires', desc: '+12% corner grip per level', max: 2, costs: [100, 200], grip: 1.12 },
  nitro: { name: 'Nitro Tank', desc: '+40 max nitro per level', max: 2, costs: [100, 200], nitroMax: 40 },
};
export const NITRO_MAX_BASE = 100;

// Speed shown on the HUD: px/s -> km/h.
export const KMH_PER_PXS = 1.15;

export const SERIES_RACES = 3;
export const SERIES_NAMES = ['Coast Opener', 'Lagoon Sprint', 'Ember Finale'];
