// Kawah Runner tuning: canvas, flight envelope, scoring and palette in one place.
export const VIEW = { width: 1280, height: 720, horizon: 318, focal: 640 };
export const FLIGHT = {
  maxSpeedKt: 168, stallSpeedKt: 52, cruiseKt: 104,
  maxAltFt: 4200, ceilingFt: 4600,
  throttleRate: 0.55, pitchRate: 0.85, rollRate: 1.7,
  turnRate: 0.62, gravitySinkFt: 26,
};
export const ECONOMY = {
  startFuel: 100, startHull: 100,
  fuelBurnPerSecondAtFull: 1.55, thermalFuelSavedLabel: 'THERMAL +LIFT · fuel saved',
  ringPoints: 400, mailPoints: 650, canisterFuel: 26, canisterPoints: 150,
  gentleLandingPoints: 900, roughLandingPoints: 350,
};
export const PALETTE = {
  skyTop: '#7ec8e8', skyLow: '#dff3f2', sea: '#1d7f9e', seaDeep: '#146a8c',
  sand: '#ecd9a0', grass: '#4da653', grassDark: '#357a3e', terrace: '#8fce62',
  volcano: '#6b5a52', volcanoDark: '#4c3f3a', lava: '#ff7a2f',
  amber: '#ffb02e', cream: '#fff6df', ink: '#12232e', red: '#e5484d', teal: '#19b5a6',
};
export const SORTIES = [
  { id: 1, name: 'Ring Run', goal: 'Thread 8 sky rings over the strait', wind: 1, rings: 8, pads: 0, land: false },
  { id: 2, name: 'Mail Drop', goal: 'Drop mail sacks on 5 island pads', wind: 2, rings: 0, pads: 5, land: false },
  { id: 3, name: 'Storm Landing', goal: '5 rings in gusts, then land on the strip', wind: 4, rings: 5, pads: 0, land: true },
];
export function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
export function lerp(a, b, t) { return a + (b - a) * t; }
export function seededRandom(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
export function headingLabel(deg) {
  const names = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return names[Math.round(((deg % 360) + 360) % 360 / 45) % 8];
}
