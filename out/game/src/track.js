// The circuit: a closed Catmull-Rom spline through TRACK_POINTS, sampled into
// evenly spaced points with tangents and cumulative distance. Cars ask for the
// nearest sample (local search around a hint index) to find their track
// position, lateral offset and the curvature ahead.

import { TRACK_POINTS, TRACK_SAMPLES, TRACK_WIDTH } from './config.js';

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return [
    0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

function buildSamples() {
  const pts = TRACK_POINTS;
  const n = pts.length;
  const raw = [];
  const SEGMENTS = 24;
  for (let i = 0; i < n; i += 1) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    for (let k = 0; k < SEGMENTS; k += 1) raw.push(catmullRom(p0, p1, p2, p3, k / SEGMENTS));
  }
  // Resample to even spacing so distance along the track is uniform.
  const cum = [0];
  for (let i = 1; i <= raw.length; i += 1) {
    const a = raw[i - 1];
    const b = raw[i % raw.length];
    cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const total = cum[raw.length];
  const samples = [];
  let j = 0;
  for (let i = 0; i < TRACK_SAMPLES; i += 1) {
    const target = (i / TRACK_SAMPLES) * total;
    while (j < raw.length - 1 && cum[j + 1] < target) j += 1;
    const span = cum[j + 1] - cum[j] || 1;
    const f = (target - cum[j]) / span;
    const a = raw[j];
    const b = raw[(j + 1) % raw.length];
    samples.push({ x: a[0] + (b[0] - a[0]) * f, y: a[1] + (b[1] - a[1]) * f, s: target });
  }
  for (let i = 0; i < TRACK_SAMPLES; i += 1) {
    const a = samples[(i - 1 + TRACK_SAMPLES) % TRACK_SAMPLES];
    const b = samples[(i + 1) % TRACK_SAMPLES];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    samples[i].tx = dx / len;
    samples[i].ty = dy / len;
    samples[i].angle = Math.atan2(dy, dx);
  }
  // Second pass: curvature needs every angle already set.
  for (let i = 0; i < TRACK_SAMPLES; i += 1) {
    const ahead = samples[(i + 12) % TRACK_SAMPLES];
    let turn = ahead.angle - samples[i].angle;
    while (turn > Math.PI) turn -= 2 * Math.PI;
    while (turn < -Math.PI) turn += 2 * Math.PI;
    samples[i].turn12 = turn;
  }
  return { samples, length: total };
}

const { samples, length } = buildSamples();

export const TRACK = {
  samples,
  length,
  count: TRACK_SAMPLES,
  halfWidth: TRACK_WIDTH / 2,
  /** Sample at distance s along the track (wraps). */
  at(s) {
    const wrapped = ((s % length) + length) % length;
    return samples[Math.floor((wrapped / length) * TRACK_SAMPLES) % TRACK_SAMPLES];
  },
  /**
   * Index of the sample nearest (x, y), searching near a hint index. Only
   * samples whose tangent roughly agrees with the car's heading count, so
   * the search can never jump to a parallel leg of the track that runs the
   * other way. When none agrees (a spin), advance the hint by the expected
   * travel instead of teleporting.
   */
  nearest(x, y, hint, angle, expectedStep) {
    const N = TRACK_SAMPLES;
    const WINDOW = 30;
    let best = -1;
    let bestD = Infinity;
    for (let k = -WINDOW; k <= WINDOW; k += 1) {
      const i = (((hint + k) % N) + N) % N;
      if (angle !== undefined) {
        let d = samples[i].angle - angle;
        while (d > Math.PI) d -= 2 * Math.PI;
        while (d < -Math.PI) d += 2 * Math.PI;
        if (Math.abs(d) > 1.3) continue;
      }
      const dx = samples[i].x - x;
      const dy = samples[i].y - y;
      const d = dx * dx + dy * dy;
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
    if (best === -1) return (((hint + (expectedStep ?? 0)) % N) + N) % N;
    return best;
  },
  /** Lateral offset from the centreline (positive = left of travel direction). */
  lateral(x, y, index) {
    const p = samples[index];
    const dx = x - p.x;
    const dy = y - p.y;
    return dx * -p.ty + dy * p.tx;
  },
  /** True when the point is on the asphalt (with a small margin). */
  onTrack(x, y, index) {
    return Math.abs(this.lateral(x, y, index)) <= this.halfWidth + 6;
  },
};

/** Start/finish line: sample 0, drawn across the track. */
export const START_LINE = { x: samples[0].x, y: samples[0].y, angle: samples[0].angle };
