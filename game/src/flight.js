// Flight model: throttle/pitch/roll, stall with nose-drop, thermal lift that
// saves fuel, telegraphed wind gusts, fuel burn and hull damage on scrapes.
import { FLIGHT, ECONOMY, clamp } from './config.js';
import { THERMALS, terrainHeightFt, onRunway, distanceTo } from './world.js';

export function createAircraft() {
  return {
    x: 0, z: 620, altFt: 920, headingDeg: 0, speedKt: 96,
    throttle: 0.62, pitch: 0, roll: 0, verticalFtPerSec: 0,
    fuel: ECONOMY.startFuel, hull: ECONOMY.startHull,
    stalled: false, inThermal: null, propAngle: 0, scrapeCooldown: 0,
  };
}
export function headingVector(headingDeg) {
  const r = headingDeg * Math.PI / 180;
  return { x: Math.sin(r), z: -Math.cos(r) };
}
export function applyThermalLift(plane, dt, events) {
  plane.inThermal = null;
  for (const t of THERMALS) {
    if (distanceTo(plane.x, plane.z, t.x, t.z) < t.radius && plane.altFt < 3300) {
      plane.inThermal = t;
      plane.verticalFtPerSec += t.strengthFt * dt * 2.4;
      if (!t.announced) { t.announced = true; events.push({ type: 'thermal', text: 'THERMAL +LIFT — glide, fuel saved' }); }
      return t;
    }
  }
  for (const t of THERMALS) if (distanceTo(plane.x, plane.z, t.x, t.z) > t.radius + 220) t.announced = false;
  return null;
}
export function telegraphWindGust(state, dt, events) {
  // Gusts are announced seconds ahead with a direction banner, then shove the
  // aircraft sideways — readable danger the pilot can bank against, not a jump scare.
  const g = state.gust;
  g.timer -= dt;
  if (g.phase === 'calm' && g.timer <= 0) {
    g.phase = 'warn'; g.timer = 3; g.dir = state.rng() < 0.5 ? -1 : 1;
    g.strength = 14 + state.sortie.wind * 9;
    events.push({ type: 'gustWarn', text: `GUST ${g.dir > 0 ? '→' : '←'} in 3s — bank into it` });
  } else if (g.phase === 'warn' && g.timer <= 0) {
    g.phase = 'blow'; g.timer = 2.6;
    events.push({ type: 'gust', text: 'GUST HITTING — hold your heading' });
  } else if (g.phase === 'blow' && g.timer <= 0) {
    g.phase = 'calm'; g.timer = Math.max(5, 13 - state.sortie.wind * 1.8) + state.rng() * 5;
  }
  return g;
}
export function updateFlightPhysics(state, input, dt, events) {
  const p = state.plane;
  if (input.throttleUp) p.throttle = clamp(p.throttle + FLIGHT.throttleRate * dt, 0, 1);
  if (input.throttleDown) p.throttle = clamp(p.throttle - FLIGHT.throttleRate * dt, 0, 1);
  const pitchTarget = (input.pitchUp ? 1 : 0) - (input.pitchDown ? 1 : 0) + (input.mousePitch || 0);
  const rollTarget = (input.rollRight ? 1 : 0) - (input.rollLeft ? 1 : 0) + (input.mouseRoll || 0);
  p.pitch += (clamp(pitchTarget, -1, 1) - p.pitch) * Math.min(1, dt * 4.2);
  p.roll += (clamp(rollTarget, -1, 1) - p.roll) * Math.min(1, dt * 3.6);

  const targetSpeed = 34 + p.throttle * (FLIGHT.maxSpeedKt - 34) - p.pitch * 26;
  p.speedKt += (targetSpeed - p.speedKt) * Math.min(1, dt * (p.speedKt < targetSpeed ? 0.55 : 0.8));
  p.stalled = p.speedKt < FLIGHT.stallSpeedKt;
  if (p.stalled) p.pitch = Math.max(-1, p.pitch - dt * 1.5); // nose drops until speed returns

  const turnAuthority = clamp(p.speedKt / 90, 0.35, 1.25);
  p.headingDeg = (p.headingDeg + p.roll * FLIGHT.turnRate * turnAuthority * dt * 57.3 * 0.62 + 360) % 360;

  let climb = p.pitch * (p.speedKt - 46) * 1.55 + (p.throttle - 0.42) * 120;
  if (p.stalled) climb -= 260;
  p.verticalFtPerSec += (climb - p.verticalFtPerSec) * Math.min(1, dt * 2.2);
  applyThermalLift(p, dt, events);
  p.altFt = clamp(p.altFt + p.verticalFtPerSec * dt, 0, FLIGHT.ceilingFt);

  const dir = headingVector(p.headingDeg);
  const unitsPerSec = p.speedKt * 2.15;
  p.x += dir.x * unitsPerSec * dt;
  p.z += dir.z * unitsPerSec * dt;
  const gust = telegraphWindGust(state, dt, events);
  if (gust.phase === 'blow') {
    const right = { x: Math.cos(p.headingDeg * Math.PI / 180), z: Math.sin(p.headingDeg * Math.PI / 180) };
    p.x += right.x * gust.dir * gust.strength * dt * 2.4;
    p.z += right.z * gust.dir * gust.strength * dt * 2.4;
    p.roll += gust.dir * dt * 0.55;
  }
  // Fuel: throttle burns, gliding in a thermal is nearly free — the core decision.
  const burn = p.inThermal ? 0.06 : ECONOMY.fuelBurnPerSecondAtFull * p.throttle * p.throttle;
  p.fuel = clamp(p.fuel - burn * dt, 0, 100);
  p.propAngle += dt * (6 + p.throttle * 46);
  p.scrapeCooldown = Math.max(0, p.scrapeCooldown - dt);
  checkTerrainContact(state, dt, events);
}
export function checkTerrainContact(state, dt, events) {
  const p = state.plane;
  const ground = terrainHeightFt(p.x, p.z);
  const clearance = p.altFt - ground;
  state.groundFt = ground;
  if (clearance > 26) return;
  if (onRunway(p.x, p.z) && state.sortie.land && state.objectivesDone >= state.objectivesTotal) {
    state.landing = { sinkFt: -p.verticalFtPerSec, speedKt: p.speedKt, roll: Math.abs(p.roll) };
    return;
  }
  if (p.altFt <= ground + 4) {
    const hard = -p.verticalFtPerSec > 190 || p.speedKt > 132;
    if (p.scrapeCooldown <= 0) {
      p.hull = clamp(p.hull - (hard ? 46 : 17), 0, 100);
      p.scrapeCooldown = 1.1;
      events.push({ type: 'scrape', text: hard ? 'HARD IMPACT — hull badly bent' : 'Terrain scrape — hull damaged, climb!' });
    }
    p.altFt = ground + 30;
    p.verticalFtPerSec = Math.max(p.verticalFtPerSec, 60);
    p.speedKt = Math.max(48, p.speedKt - 22 * dt * 8);
  }
}
export function windReadout(state) {
  const g = state.gust;
  if (g.phase === 'warn') return `WIND ${state.sortie.wind * 6} kt · GUST ${g.dir > 0 ? '→' : '←'} ${Math.ceil(g.timer)}s`;
  if (g.phase === 'blow') return `WIND GUSTING ${state.sortie.wind * 6 + g.strength} kt ${g.dir > 0 ? '→' : '←'}`;
  return `WIND ${state.sortie.wind * 6} kt`;
}
