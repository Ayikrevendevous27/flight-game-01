// Sorties and scoring: ring course, mail drops onto pads, storm landing,
// fuel canister pickups, landing grades and the win/loss verdicts.
import { ECONOMY, SORTIES, clamp } from './config.js';
import { RING_COURSE, MAIL_PADS, FUEL_CANISTERS, RUNWAY, distanceTo, bearingDeg } from './world.js';

export function createMission(sortieId) {
  const sortie = SORTIES.find((s) => s.id === sortieId) || SORTIES[0];
  return {
    sortie,
    rings: RING_COURSE.slice(0, sortie.rings).map((r) => ({ ...r, done: false })),
    pads: MAIL_PADS.slice(0, sortie.pads).map((p) => ({ ...p, done: false })),
    canisters: FUEL_CANISTERS.map((c) => ({ ...c, taken: false })),
    mailSacks: [], score: 0, breakdown: [],
  };
}
export function objectiveTotals(mission) {
  return { done: mission.rings.filter((r) => r.done).length + mission.pads.filter((p) => p.done).length,
           total: mission.rings.length + mission.pads.length };
}
export function nextObjective(state) {
  const ring = state.mission.rings.find((r) => !r.done);
  if (ring) return { kind: 'ring', x: ring.x, z: ring.z, altFt: ring.altFt, label: 'NEXT RING' };
  const pad = state.mission.pads.find((p) => !p.done);
  if (pad) return { kind: 'pad', x: pad.x, z: pad.z, altFt: 500, label: `MAIL → ${pad.name}` };
  if (state.sortie.land) return { kind: 'runway', x: RUNWAY.x, z: RUNWAY.z, altFt: 120, label: 'LAND ON STRIP 36' };
  return null;
}
export function objectiveGuidance(state) {
  const next = nextObjective(state);
  if (!next) return null;
  const dist = distanceTo(state.plane.x, state.plane.z, next.x, next.z);
  const bearing = bearingDeg(state.plane.x, state.plane.z, next.x, next.z);
  let rel = ((bearing - state.plane.headingDeg + 540) % 360) - 180;
  return { ...next, dist, relDeg: rel, arrow: rel > 25 ? '→' : rel < -25 ? '←' : '↑' };
}
function addScore(state, points, why, events) {
  state.mission.score += points;
  state.mission.breakdown.push({ points, why });
  events.push({ type: 'score', text: `+${points} ${why}` });
}
export function updateObjectives(state, input, dt, events) {
  const p = state.plane, m = state.mission;
  const ring = m.rings.find((r) => !r.done);
  if (ring && distanceTo(p.x, p.z, ring.x, ring.z) < 190 && Math.abs(p.altFt - ring.altFt) < 260) {
    ring.done = true;
    const centred = Math.abs(p.altFt - ring.altFt) < 90;
    addScore(state, ECONOMY.ringPoints + (centred ? 150 : 0), centred ? 'ring centred' : 'ring threaded', events);
  }
  if (input.dropMail && state.dropCooldown <= 0 && m.pads.some((pad) => !pad.done)) {
    state.dropCooldown = 0.9;
    m.mailSacks.push({ x: p.x, z: p.z, altFt: p.altFt, vx: Math.sin(p.headingDeg * Math.PI / 180) * p.speedKt * 0.9,
                       vz: -Math.cos(p.headingDeg * Math.PI / 180) * p.speedKt * 0.9, vy: -40 });
    events.push({ type: 'drop', text: 'Mail away!' });
  }
  state.dropCooldown = Math.max(0, state.dropCooldown - dt);
  for (const sack of m.mailSacks) {
    sack.vy -= 300 * dt; sack.altFt += sack.vy * dt;
    sack.x += sack.vx * dt * 2; sack.z += sack.vz * dt * 2;
    if (sack.altFt <= 40 && !sack.landed) {
      sack.landed = true;
      const pad = m.pads.find((q) => !q.done && distanceTo(sack.x, sack.z, q.x, q.z) < 340);
      if (pad) { pad.done = true; addScore(state, ECONOMY.mailPoints, `mail delivered · ${pad.name}`, events); }
      else events.push({ type: 'miss', text: 'Mail missed the pad — lead the target' });
    }
  }
  m.mailSacks = m.mailSacks.filter((s) => !s.landed || s.altFt > -400);
  for (const c of m.canisters) {
    if (!c.taken && distanceTo(p.x, p.z, c.x, c.z) < 200 && Math.abs(p.altFt - c.altFt) < 300) {
      c.taken = true; p.fuel = clamp(p.fuel + ECONOMY.canisterFuel, 0, 100);
      addScore(state, ECONOMY.canisterPoints, 'fuel canister', events);
    }
  }
  const totals = objectiveTotals(m);
  state.objectivesDone = totals.done; state.objectivesTotal = totals.total;
}
export function gradeLanding(landing) {
  if (!landing) return null;
  if (landing.sinkFt > 320 || landing.speedKt > 138 || landing.roll > 0.75) return { grade: 'CRASH', points: 0 };
  if (landing.sinkFt < 130 && landing.speedKt < 92 && landing.roll < 0.3) return { grade: 'GENTLE', points: ECONOMY.gentleLandingPoints };
  return { grade: 'ROUGH', points: ECONOMY.roughLandingPoints };
}
export function evaluateSortieEnd(state, events) {
  const p = state.plane;
  if (p.hull <= 0) return { won: false, reason: 'Hull gave out — the mail plane is down in the strait.' };
  if (p.fuel <= 0 && p.altFt < 160) return { won: false, reason: 'Tanks dry and too low to glide home.' };
  if (state.landing) {
    const graded = gradeLanding(state.landing);
    if (graded.grade === 'CRASH') return { won: false, reason: 'The strip landing was a crash. Slower, flatter, wings level.' };
    if (!state.landingScored) { state.landingScored = true; addScore(state, graded.points, `${graded.grade.toLowerCase()} landing`, events); }
    return { won: true, reason: `${graded.grade} landing on Kawah Strip 36.`, grade: graded.grade };
  }
  const totals = objectiveTotals(state.mission);
  if (!state.sortie.land && totals.total > 0 && totals.done >= totals.total) {
    const fuelBonus = Math.round(p.fuel) * 6, hullBonus = Math.round(p.hull) * 4;
    if (!state.bonusScored) {
      state.bonusScored = true;
      addScore(state, fuelBonus, 'fuel remaining', events);
      addScore(state, hullBonus, 'hull intact', events);
    }
    return { won: true, reason: 'Every objective flown, with fuel and hull to spare.', grade: 'SORTIE COMPLETE' };
  }
  return null;
}
