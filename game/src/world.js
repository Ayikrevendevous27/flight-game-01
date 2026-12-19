// The archipelago: sea, islands, a smoking volcano cone, rice terraces,
// a coastal town, the runway strip, sky rings, mail pads, fuel canisters
// and the amber thermal updraft columns that are this game's signature.
import { seededRandom } from './config.js';

export const VOLCANO = { x: -650, z: -3300, radius: 1150, heightFt: 2350, name: 'Gunung Kawah' };
export const RUNWAY = { x: 620, z: -1250, length: 980, width: 90, headingDeg: 0, name: 'Kawah Strip 36' };
export const ISLANDS = [
  { x: -250, z: -2100, rx: 1500, rz: 1050, heightFt: 420, name: 'Pulau Besar' },
  { x: 1350, z: -2600, rx: 760, rz: 560, heightFt: 300, name: 'Pulau Timur' },
  { x: -1750, z: -1250, rx: 820, rz: 620, heightFt: 340, name: 'Pulau Barat' },
  { x: 250, z: 250, rx: 1150, rz: 760, heightFt: 260, name: 'Pulau Selatan' },
  { x: -900, z: -4300, rx: 900, rz: 640, heightFt: 380, name: 'Pulau Utara' },
];
export const THERMALS = [
  { x: -650, z: -3050, radius: 330, strengthFt: 210, label: 'THERMAL +LIFT' },
  { x: 250, z: -1500, radius: 280, strengthFt: 165, label: 'THERMAL +LIFT' },
  { x: 1250, z: -2450, radius: 260, strengthFt: 150, label: 'THERMAL +LIFT' },
  { x: -1550, z: -1100, radius: 250, strengthFt: 145, label: 'THERMAL +LIFT' },
];
export const RING_COURSE = [
  { x: 0, z: -650, altFt: 950 }, { x: -260, z: -1250, altFt: 1080 },
  { x: -520, z: -1850, altFt: 1250 }, { x: -650, z: -2500, altFt: 1420 },
  { x: -300, z: -3150, altFt: 1280 }, { x: 250, z: -3450, altFt: 1120 },
  { x: 760, z: -3050, altFt: 980 }, { x: 980, z: -2350, altFt: 880 },
];
export const MAIL_PADS = [
  { x: 620, z: -1050, name: 'Strip Village' }, { x: -420, z: -2050, name: 'Terrace Hamlet' },
  { x: 1350, z: -2600, name: 'East Harbour' }, { x: -1750, z: -1250, name: 'West Cove' },
  { x: -150, z: -3900, name: 'North Lighthouse' },
];
export const FUEL_CANISTERS = [
  { x: -650, z: -3050, altFt: 1350 }, { x: 250, z: -1500, altFt: 1150 },
  { x: 1250, z: -2450, altFt: 1050 }, { x: -60, z: -650, altFt: 850 },
];

export function terrainHeightFt(x, z) {
  let h = 0;
  for (const isle of ISLANDS) {
    const d = ((x - isle.x) / isle.rx) ** 2 + ((z - isle.z) / isle.rz) ** 2;
    if (d < 1) h = Math.max(h, isle.heightFt * (1 - d) ** 0.7);
  }
  const vd = Math.hypot(x - VOLCANO.x, z - VOLCANO.z) / VOLCANO.radius;
  if (vd < 1) h = Math.max(h, VOLCANO.heightFt * (1 - vd) ** 1.25);
  if (onRunway(x, z)) h = Math.min(h, 60);
  return h;
}
export function onRunway(x, z) {
  return Math.abs(x - RUNWAY.x) < RUNWAY.width / 2 + 30 &&
    z < RUNWAY.z + RUNWAY.length / 2 && z > RUNWAY.z - RUNWAY.length / 2;
}
export function buildTownDots(seed) {
  const rand = seededRandom(seed * 31 + 7);
  const dots = [];
  for (let i = 0; i < 90; i++) {
    const nearStrip = i < 46;
    dots.push({
      x: nearStrip ? RUNWAY.x + 180 + rand() * 520 : -1050 + rand() * 900,
      z: nearStrip ? RUNWAY.z - 420 + rand() * 900 : -2450 + rand() * 700,
      size: 14 + rand() * 22, roof: ['#c65b3f', '#e0a458', '#9c4a38', '#f2e3c2'][i % 4],
    });
  }
  return dots;
}
export function buildClouds(seed) {
  const rand = seededRandom(seed * 17 + 3);
  return Array.from({ length: 26 }, (_, i) => ({
    x: -3400 + rand() * 6800, z: -5200 + rand() * 6200,
    altFt: 1900 + rand() * 1300, scale: 0.7 + rand() * 1.5, drift: 2 + rand() * 5, id: i,
  }));
}
export function buildTerraces() {
  const bands = [];
  for (let i = 0; i < 7; i++) {
    bands.push({ x: -520 + i * 46, z: -1880 - i * 74, rx: 560 - i * 48, rz: 300 - i * 26, shade: i % 2 });
  }
  return bands;
}
export function distanceTo(x1, z1, x2, z2) { return Math.hypot(x2 - x1, z2 - z1); }
export function bearingDeg(fromX, fromZ, toX, toZ) {
  const deg = Math.atan2(toX - fromX, -(toZ - fromZ)) * 180 / Math.PI;
  return ((deg % 360) + 360) % 360;
}
