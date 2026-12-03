// All canvas drawing: the coast, the circuit, the cars, the HUD and every
// screen. The world is a fixed 1280x720; the camera never moves, so the
// whole track is recognisable in a single screenshot.

import { WORLD, TRACK_WIDTH, NITRO_PADS, KMH_PER_PXS, SERIES_NAMES, UPGRADE_TABLE, SERIES_RACES, LAPS } from './config.js';
import { TRACK, START_LINE } from './track.js';
import { positionOf, fmtTime, seriesLeader, SCREEN_TITLE, SCREEN_COUNTDOWN, SCREEN_RACING, SCREEN_RESULTS, SCREEN_GARAGE, SCREEN_SERIES } from './race.js';
import { CARS } from './config.js';

const LAGOON = { x: 1010, y: 185, rx: 200, ry: 115 };
const PALMS = [
  [120, 130], [210, 90], [330, 120], [90, 260], [180, 620], [90, 480],
  [1230, 90], [700, 90], [560, 120], [1240, 620], [80, 660], [1180, 560],
  [420, 650], [640, 660], [300, 60], [860, 80],
];
const UMBRELLAS = [[150, 560, '#e5484d'], [1050, 620, '#2f9e6e'], [1150, 120, '#ffcf3f']];

let trackPath = null;
let bridgePath = null;

function buildPaths() {
  if (trackPath) return;
  trackPath = new Path2D();
  const s = TRACK.samples;
  trackPath.moveTo(s[0].x, s[0].y);
  for (let i = 1; i < s.length; i += 1) trackPath.lineTo(s[i].x, s[i].y);
  trackPath.closePath();
  bridgePath = new Path2D();
  let started = false;
  for (let i = 0; i < s.length; i += 1) {
    const inside = inLagoon(s[i].x, s[i].y);
    if (inside && !started) {
      bridgePath.moveTo(s[i].x, s[i].y);
      started = true;
    } else if (inside) {
      bridgePath.lineTo(s[i].x, s[i].y);
    } else if (started) {
      started = false;
    }
  }
}

function inLagoon(x, y) {
  const dx = (x - LAGOON.x) / LAGOON.rx;
  const dy = (y - LAGOON.y) / LAGOON.ry;
  return dx * dx + dy * dy <= 1;
}

function drawCoast(ctx) {
  // Sand everywhere, then the lagoon, then the track on top.
  ctx.fillStyle = '#e8cf9a';
  ctx.fillRect(0, 0, WORLD.width, WORLD.height);
  // Sand texture: faint speckles.
  ctx.fillStyle = 'rgba(180, 150, 90, 0.25)';
  for (let i = 0; i < 260; i += 1) {
    const x = (i * 173) % WORLD.width;
    const y = (i * 311) % WORLD.height;
    ctx.fillRect(x, y, 3, 2);
  }
  // Lagoon.
  ctx.fillStyle = '#3fa7c9';
  ctx.beginPath();
  ctx.ellipse(LAGOON.x, LAGOON.y, LAGOON.rx, LAGOON.ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.ellipse(LAGOON.x - 40, LAGOON.y - 30, 90, 26, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(LAGOON.x + 60, LAGOON.y + 35, 70, 20, 0.2, 0, Math.PI * 2);
  ctx.fill();
  // Beach umbrellas.
  for (const [x, y, color] of UMBRELLAS) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, 16, Math.PI, 0);
    ctx.fill();
    ctx.strokeStyle = '#5a4632';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y + 16);
    ctx.stroke();
  }
  // Palm trees.
  for (const [x, y] of PALMS) {
    ctx.strokeStyle = '#7a5a33';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 5, y - 18);
    ctx.stroke();
    ctx.fillStyle = '#2f9e6e';
    for (let f = 0; f < 5; f += 1) {
      const a = (f / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(x + 5 + Math.cos(a) * 10, y - 20 + Math.sin(a) * 6, 11, 4, a, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Grandstands beside the start straight.
  ctx.fillStyle = '#8d99ae';
  ctx.fillRect(340, 500, 420, 34);
  ctx.fillStyle = '#6c7a89';
  ctx.fillRect(340, 500, 420, 10);
  ctx.fillStyle = '#2b2d42';
  for (let i = 0; i < 40; i += 1) {
    ctx.fillRect(350 + (i % 20) * 20, 514 + Math.floor(i / 20) * 10, 6, 6);
  }
  ctx.fillStyle = '#2b2d42';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('GRANDSTAND', 480, 495);
}

function drawTrack(ctx) {
  buildPaths();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  // Bridge deck under the asphalt where the track crosses the lagoon.
  ctx.strokeStyle = '#8a6b45';
  ctx.lineWidth = TRACK_WIDTH + 16;
  ctx.stroke(bridgePath);
  ctx.strokeStyle = '#f5b301';
  ctx.lineWidth = 2;
  ctx.stroke(bridgePath);
  // Kerb edge, then asphalt, then centre dashes.
  ctx.strokeStyle = '#f4f1e8';
  ctx.lineWidth = TRACK_WIDTH + 10;
  ctx.stroke(trackPath);
  ctx.strokeStyle = '#3a3f4a';
  ctx.lineWidth = TRACK_WIDTH;
  ctx.stroke(trackPath);
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 3;
  ctx.setLineDash([26, 30]);
  ctx.stroke(trackPath);
  ctx.setLineDash([]);
  // Red/white kerbs on the two tightest corners (hairpin + S-curve entry).
  drawKerb(ctx, 0.30, 0.36);
  drawKerb(ctx, 0.52, 0.57);
  // Nitro pads: glowing chevrons on the asphalt.
  for (const frac of NITRO_PADS) {
    const p = TRACK.at(frac * TRACK.length);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);
    ctx.fillStyle = '#22d3ee';
    ctx.globalAlpha = 0.9;
    for (const off of [-14, 0, 14]) {
      ctx.beginPath();
      ctx.moveTo(off - 10, -16);
      ctx.lineTo(off + 10, 0);
      ctx.lineTo(off - 10, 16);
      ctx.lineTo(off - 2, 0);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
  // Start/finish checker line.
  ctx.save();
  ctx.translate(START_LINE.x, START_LINE.y);
  ctx.rotate(START_LINE.angle + Math.PI / 2);
  for (let r = -2; r < 2; r += 1) {
    for (let c = 0; c < 8; c += 1) {
      ctx.fillStyle = (r + c) % 2 === 0 ? '#111111' : '#ffffff';
      ctx.fillRect(c * 12 - 48, r * 8, 12, 8);
    }
  }
  ctx.restore();
}

function drawKerb(ctx, fromFrac, toFrac) {
  const steps = 24;
  for (let i = 0; i < steps; i += 1) {
    const f = fromFrac + ((toFrac - fromFrac) * i) / steps;
    const p = TRACK.at(f * TRACK.length);
    ctx.fillStyle = i % 2 === 0 ? '#e5484d' : '#ffffff';
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);
    ctx.fillRect(-4, -TRACK_WIDTH / 2 - 5, 8, 10);
    ctx.fillRect(-4, TRACK_WIDTH / 2 - 5, 8, 10);
    ctx.restore();
  }
}

function drawCar(ctx, car) {
  const def = car.def;
  // Skid marks first (under the car).
  ctx.strokeStyle = 'rgba(20,20,20,0.5)';
  ctx.lineWidth = 4;
  for (const skid of car.skids) {
    ctx.globalAlpha = Math.max(0, skid.life / 1.6) * 0.6;
    ctx.beginPath();
    ctx.moveTo(skid.x, skid.y);
    ctx.lineTo(skid.x - Math.cos(skid.angle) * 12, skid.y - Math.sin(skid.angle) * 12);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // Drift smoke.
  for (const puff of car.smoke) {
    ctx.fillStyle = `rgba(220,220,220,${Math.max(0, puff.life / 0.7) * 0.5})`;
    ctx.beginPath();
    ctx.arc(puff.x, puff.y, puff.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.save();
  ctx.translate(car.x, car.y);
  ctx.rotate(car.angle);
  const L = def.len;
  const W = def.wid;
  // Wheels.
  ctx.fillStyle = '#141414';
  const wheelW = 9;
  const wheelH = 5;
  ctx.fillRect(-L / 2 + 3, -W / 2 - 2, wheelW, wheelH);
  ctx.fillRect(L / 2 - 11, -W / 2 - 2, wheelW, wheelH);
  ctx.fillRect(-L / 2 + 3, W / 2 - 3, wheelW, wheelH);
  ctx.fillRect(L / 2 - 11, W / 2 - 3, wheelW, wheelH);
  // Body: nose, cabin, rear wing — silhouette differs per driver.
  ctx.fillStyle = def.color;
  ctx.beginPath();
  if (def.id === 'vex') {
    // Long nose, wide rear wing (the boss).
    ctx.moveTo(L / 2, 0);
    ctx.lineTo(L / 2 - 8, -W / 2);
    ctx.lineTo(-L / 2 + 4, -W / 2);
    ctx.lineTo(-L / 2, -W / 2 - 3);
    ctx.lineTo(-L / 2, W / 2 + 3);
    ctx.lineTo(-L / 2 + 4, W / 2);
    ctx.lineTo(L / 2 - 8, W / 2);
  } else if (def.id === 'kofi') {
    // Rounded bubble body.
    ctx.ellipse(0, 0, L / 2, W / 2, 0, 0, Math.PI * 2);
  } else {
    ctx.moveTo(L / 2, 0);
    ctx.lineTo(L / 2 - 6, -W / 2);
    ctx.lineTo(-L / 2, -W / 2);
    ctx.lineTo(-L / 2, W / 2);
    ctx.lineTo(L / 2 - 6, W / 2);
  }
  ctx.closePath();
  ctx.fill();
  // Trim stripe.
  ctx.fillStyle = def.trim;
  ctx.fillRect(-L / 2 + 2, -2, L - 10, 4);
  // Windshield + driver helmet.
  ctx.fillStyle = '#1b2a4a';
  ctx.fillRect(2, -W / 2 + 4, 9, W - 8);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(-2, 0, 3.5, 0, Math.PI * 2);
  ctx.fill();
  // Rear wing for the boss and the player.
  if (def.id === 'vex' || def.id === 'you') {
    ctx.fillStyle = def.trim;
    ctx.fillRect(-L / 2 - 2, -W / 2 - 2, 4, W + 4);
  }
  // Nitro flame.
  if (car.nitroOn) {
    ctx.fillStyle = '#ff9f1c';
    ctx.beginPath();
    ctx.moveTo(-L / 2 - 2, -5);
    ctx.lineTo(-L / 2 - 14 - Math.random() * 8, 0);
    ctx.lineTo(-L / 2 - 2, 5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  // Name tag.
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(0,0,0,0.65)';
  ctx.fillText(def.name, car.x + 1, car.y - def.wid / 2 - 7);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(def.name, car.x, car.y - def.wid / 2 - 8);
}

function drawHud(ctx, race) {
  const player = race.cars[0];
  const pos = positionOf(race, player);
  // Top bar.
  ctx.fillStyle = 'rgba(15,18,28,0.88)';
  ctx.fillRect(0, 0, WORLD.width, 56);
  ctx.fillStyle = '#f5b301';
  ctx.fillRect(0, 56, WORLD.width, 3);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 17px sans-serif';
  ctx.fillText('EMBER COAST GRAND PRIX', 16, 24);
  ctx.fillStyle = '#9aa5b1';
  ctx.font = '13px sans-serif';
  ctx.fillText(`${SERIES_NAMES[race.raceIndex]}  ·  Race ${race.raceIndex + 1}/${SERIES_RACES}`, 16, 44);
  // Lap + position, centred.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText(`LAP ${Math.min(race.lap, LAPS)}/${LAPS}`, 640, 28);
  ctx.font = 'bold 15px sans-serif';
  ctx.fillStyle = pos === 1 ? '#f5b301' : '#ffffff';
  ctx.fillText(`${pos}${ordinal(pos)}  ·  ${CARS.length} cars`, 640, 48);
  // Speed + timer, right.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px sans-serif';
  const kmh = Math.round(player.speed * KMH_PER_PXS);
  ctx.fillText(`${kmh} km/h`, 1264, 28);
  ctx.font = '13px sans-serif';
  ctx.fillStyle = '#9aa5b1';
  ctx.fillText(`TIME ${fmtTime(race.time)}   BEST ${fmtTime(player.bestLap)}`, 1264, 47);
  // Position tower, top-left under the bar.
  ctx.textAlign = 'left';
  const order = [...race.cars].sort((a, b) => b.progress - a.progress);
  order.forEach((car, i) => {
    const y = 76 + i * 22;
    ctx.fillStyle = 'rgba(15,18,28,0.75)';
    ctx.fillRect(12, y - 15, 108, 19);
    ctx.fillStyle = car.def.color;
    ctx.fillRect(14, y - 13, 12, 12);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText(`${i + 1}  ${car.def.name}`, 32, y - 2);
    if (car.def.id === 'you') {
      ctx.strokeStyle = '#f5b301';
      ctx.lineWidth = 2;
      ctx.strokeRect(12, y - 15, 108, 19);
    }
  });
  // Nitro meter, bottom-left.
  ctx.fillStyle = 'rgba(15,18,28,0.75)';
  ctx.fillRect(12, 668, 220, 40);
  ctx.fillStyle = '#9aa5b1';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText('NITRO  [SPACE]', 20, 682);
  ctx.fillStyle = '#1c2733';
  ctx.fillRect(20, 690, 150, 10);
  ctx.fillStyle = player.nitroOn ? '#ff9f1c' : '#22d3ee';
  ctx.fillRect(20, 690, 150 * (player.nitro / player.stats.nitroMax), 10);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${Math.round(player.nitro)}`, 178, 699);
  // Off-track warning.
  if (player.offTrack && race.screen === SCREEN_RACING) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e5484d';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText('OFF TRACK — SLOW!', 640, 660);
  }
  // Lap / boss message banner.
  if (race.messageTime > 0 && race.message) {
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(15,18,28,0.85)';
    const w = ctx.measureText(race.message).width + 40;
    ctx.fillRect(640 - w / 2, 84, w, 34);
    ctx.fillStyle = '#f5b301';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText(race.message, 640, 107);
  }
  drawMinimap(ctx, race);
}

function drawMinimap(ctx, race) {
  const x0 = 1060;
  const y0 = 588;
  const w = 200;
  const h = 116;
  ctx.fillStyle = 'rgba(15,18,28,0.8)';
  ctx.fillRect(x0, y0, w, h);
  ctx.strokeStyle = '#f5b301';
  ctx.lineWidth = 1;
  ctx.strokeRect(x0, y0, w, h);
  const sx = w / WORLD.width;
  const sy = h / WORLD.height;
  ctx.strokeStyle = '#9aa5b1';
  ctx.lineWidth = 3;
  ctx.beginPath();
  const s = TRACK.samples;
  ctx.moveTo(x0 + s[0].x * sx, y0 + s[0].y * sy);
  for (let i = 1; i < s.length; i += 1) ctx.lineTo(x0 + s[i].x * sx, y0 + s[i].y * sy);
  ctx.closePath();
  ctx.stroke();
  for (const car of race.cars) {
    ctx.fillStyle = car.def.color;
    ctx.beginPath();
    ctx.arc(x0 + car.x * sx, y0 + car.y * sy, car.def.id === 'you' ? 5 : 4, 0, Math.PI * 2);
    ctx.fill();
    if (car.def.id === 'you') {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }
  ctx.fillStyle = '#9aa5b1';
  ctx.font = '11px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('TRACK MAP', x0 + 6, y0 + 14);
}

function ordinal(n) {
  if (n === 1) return 'st';
  if (n === 2) return 'nd';
  if (n === 3) return 'rd';
  return 'th';
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(12,16,26,0.92)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#f5b301';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
}

function button(ctx, id, x, y, w, h, label, enabled) {
  ctx.fillStyle = enabled === false ? '#4a5568' : '#f5b301';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = enabled === false ? '#cbd5e0' : '#141414';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, x + w / 2, y + h / 2 + 6);
  return { id, x, y, w, h, enabled: enabled !== false };
}

/** Buttons drawn on the current screen, for click handling. */
let buttons = [];
export function currentButtons() {
  return buttons;
}

function drawTitle(ctx, race) {
  ctx.fillStyle = 'rgba(10,12,20,0.55)';
  ctx.fillRect(0, 0, WORLD.width, WORLD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f5b301';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText('EMBER COAST', 640, 190);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText('GRAND PRIX', 640, 258);
  ctx.fillStyle = '#e8cf9a';
  ctx.font = '20px sans-serif';
  ctx.fillText('3-lap coastal circuit  ·  nitro pads  ·  drift the hairpin  ·  beat VEX', 640, 300);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 17px sans-serif';
  ctx.fillText('Upgrade Garage  ·  3-Race Series  ·  Boss Rival VEX (black & gold)', 640, 332);
  ctx.fillStyle = '#9aa5b1';
  ctx.font = '15px sans-serif';
  ctx.fillText('Arrows / WASD to drive  ·  SPACE nitro  ·  any key takes the wheel', 640, 366);
  buttons = [button(ctx, 'race', 520, 400, 240, 48, 'START RACE', true)];
  ctx.fillStyle = '#ffffff';
  ctx.font = '15px sans-serif';
  ctx.fillText('The race behind this title is live — an AI is driving your car right now.', 640, 480);
}

function drawCountdown(ctx, race) {
  ctx.textAlign = 'center';
  const shown = race.countdownShown;
  const label = shown > 0 ? String(shown) : 'GO!';
  ctx.fillStyle = 'rgba(10,12,20,0.35)';
  ctx.fillRect(0, 0, WORLD.width, WORLD.height);
  ctx.fillStyle = shown > 0 ? '#ffffff' : '#22c55e';
  ctx.font = 'bold 150px sans-serif';
  ctx.fillText(label, 640, 380);
  ctx.fillStyle = '#e8cf9a';
  ctx.font = '22px sans-serif';
  ctx.fillText('Get ready — lights out on GO', 640, 430);
}

function drawResults(ctx, race) {
  buttons = [];
  panel(ctx, 290, 90, 700, 480);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText(`${SERIES_NAMES[race.raceIndex]} — RESULTS`, 640, 140);
  const playerResult = race.results.find((r) => r.car.def.id === 'you');
  ctx.fillStyle = race.beatVex ? '#22c55e' : '#f5b301';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(
    race.beatVex ? `YOU BEAT VEX!  P${playerResult.position}  ·  +${playerResult.points} pts  ·  +${playerResult.credits} credits` : `P${playerResult.position}  ·  +${playerResult.points} pts  ·  +${playerResult.credits} credits`,
    640, 176,
  );
  ctx.textAlign = 'left';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillStyle = '#9aa5b1';
  ctx.fillText('POS', 330, 210);
  ctx.fillText('DRIVER', 400, 210);
  ctx.fillText('TIME', 560, 210);
  ctx.fillText('PTS', 700, 210);
  ctx.fillText('CREDITS', 790, 210);
  ctx.fillStyle = '#f5b301';
  ctx.fillRect(320, 218, 640, 2);
  race.results.forEach((r, i) => {
    const y = 248 + i * 34;
    ctx.fillStyle = r.car.def.id === 'you' ? '#f5b301' : '#ffffff';
    ctx.font = 'bold 17px sans-serif';
    ctx.fillText(`P${r.position}`, 330, y);
    ctx.fillStyle = r.car.def.color;
    ctx.fillRect(398, y - 13, 14, 14);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(r.car.def.name, 420, y);
    ctx.fillText(fmtTime(r.time), 560, y);
    ctx.fillText(String(r.points), 700, y);
    ctx.fillText(`+${r.credits}`, 790, y);
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e8cf9a';
  ctx.font = '16px sans-serif';
  ctx.fillText(`Series standings: YOU ${race.seriesPoints[0]} pts  ·  VEX ${race.seriesPoints[1]}  ·  MIRA ${race.seriesPoints[2]}  ·  KOFI ${race.seriesPoints[3]}`, 640, 420);
  ctx.fillText(`Garage credits: ${race.credits}  ·  Engine Lv${race.upgrades.engine}  ·  Grip Lv${race.upgrades.grip}  ·  Nitro Lv${race.upgrades.nitro}`, 640, 448);
  const last = race.raceIndex + 1 >= SERIES_RACES;
  buttons.push(button(ctx, 'continue', 520, 490, 240, 48, last ? 'SEE STANDINGS' : 'CONTINUE', true));
  ctx.fillStyle = '#9aa5b1';
  ctx.font = '14px sans-serif';
  ctx.fillText('Press Enter or click to continue', 640, 558);
}

function drawGarage(ctx, race) {
  buttons = [];
  panel(ctx, 240, 90, 800, 500);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 32px sans-serif';
  ctx.fillText('UPGRADE GARAGE', 640, 140);
  ctx.fillStyle = '#f5b301';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(`Credits: ${race.credits}`, 640, 172);
  ctx.fillStyle = '#e8cf9a';
  ctx.font = '15px sans-serif';
  ctx.fillText(`Next race: ${SERIES_NAMES[race.raceIndex]} — upgrades change how your car handles`, 640, 198);
  const keys = ['engine', 'grip', 'nitro'];
  keys.forEach((key, i) => {
    const table = UPGRADE_TABLE[key];
    const level = race.upgrades[key];
    const y = 230 + i * 82;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 19px sans-serif';
    ctx.fillText(table.name, 280, y);
    ctx.fillStyle = '#9aa5b1';
    ctx.font = '14px sans-serif';
    ctx.fillText(table.desc, 280, y + 22);
    ctx.fillStyle = '#f5b301';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText('●'.repeat(level) + '○'.repeat(table.max - level), 280, y + 46);
    if (level < table.max) {
      buttons.push(button(ctx, `buy-${key}`, 830, y - 16, 150, 40, `BUY ${table.costs[level]} cr`, race.credits >= table.costs[level]));
    } else {
      ctx.fillStyle = '#22c55e';
      ctx.font = 'bold 15px sans-serif';
      ctx.fillText('MAXED', 860, y + 8);
    }
  });
  ctx.textAlign = 'center';
  buttons.push(button(ctx, 'next-race', 520, 500, 240, 48, `START RACE ${race.raceIndex + 1}`, true));
  ctx.fillStyle = '#9aa5b1';
  ctx.font = '14px sans-serif';
  ctx.fillText('Click a BUY button, then start the next race', 640, 572);
}

function drawSeries(ctx, race) {
  buttons = [];
  panel(ctx, 290, 90, 700, 480);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f5b301';
  ctx.font = 'bold 36px sans-serif';
  const leader = seriesLeader(race);
  const youWon = leader === 0;
  ctx.fillText(youWon ? 'SERIES CHAMPION — YOU!' : `SERIES CHAMPION — ${CARS[leader].name}`, 640, 150);
  ctx.fillStyle = '#ffffff';
  ctx.font = '18px sans-serif';
  ctx.fillText(
    youWon ? 'You out-drove VEX across all three races. The Ember Coast is yours.' : 'VEX keeps the crown this time. Upgrade the car and run it back.',
    640, 186,
  );
  const order = [0, 1, 2, 3].sort((a, b) => race.seriesPoints[b] - race.seriesPoints[a]);
  ctx.textAlign = 'left';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillStyle = '#9aa5b1';
  ctx.fillText('POS', 330, 230);
  ctx.fillText('DRIVER', 400, 230);
  ctx.fillText('POINTS', 620, 230);
  ctx.fillText('WINS', 740, 230);
  ctx.fillStyle = '#f5b301';
  ctx.fillRect(320, 238, 640, 2);
  order.forEach((idx, i) => {
    const y = 268 + i * 36;
    const wins = race.raceLog.filter((r) => r.winner === CARS[idx].id).length;
    ctx.fillStyle = idx === 0 ? '#f5b301' : '#ffffff';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText(`P${i + 1}`, 330, y);
    ctx.fillStyle = CARS[idx].color;
    ctx.fillRect(398, y - 14, 14, 14);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(CARS[idx].name, 420, y);
    ctx.fillText(String(race.seriesPoints[idx]), 620, y);
    ctx.fillText(String(wins), 740, y);
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e8cf9a';
  ctx.font = '16px sans-serif';
  race.raceLog.forEach((r, i) => {
    ctx.fillText(`${r.race}: P${r.position} — ${fmtTime(r.time)} — ${r.points} pts${r.beatVex ? ' — beat VEX' : ''}`, 640, 440 + i * 24);
  });
  buttons.push(button(ctx, 'again', 520, 520, 240, 44, 'RACE AGAIN', true));
}

/** Draw one frame of the game. */
export function render(ctx, race) {
  ctx.clearRect(0, 0, WORLD.width, WORLD.height);
  drawCoast(ctx);
  drawTrack(ctx);
  for (const car of race.cars) drawCar(ctx, car);
  if (race.screen === SCREEN_RACING || race.screen === SCREEN_COUNTDOWN || race.screen === SCREEN_TITLE) {
    drawHud(ctx, race);
  }
  if (race.screen === SCREEN_TITLE) drawTitle(ctx, race);
  else if (race.screen === SCREEN_COUNTDOWN) drawCountdown(ctx, race);
  else if (race.screen === SCREEN_RESULTS) drawResults(ctx, race);
  else if (race.screen === SCREEN_GARAGE) drawGarage(ctx, race);
  else if (race.screen === SCREEN_SERIES) drawSeries(ctx, race);
}
