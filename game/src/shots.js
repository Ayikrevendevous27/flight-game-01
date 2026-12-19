// Deterministic screenshot states (?shot=title|flight|thermal|win|loss&seed=n):
// frozen, rich scenes that show the complete loop at a glance — chase view,
// ring and thermal ahead, full instruments, warnings, debrief breakdown.
export function applyShotState(state, shot) {
  state.frozen = true;
  state.time = 12.4;
  if (shot === 'title') {
    state.mode = 'title'; state.selectedSortie = 1;
    Object.assign(state.plane, { x: 120, z: 300, altFt: 980, headingDeg: 352, speedKt: 102, throttle: 0.66, roll: -0.18, pitch: 0.1 });
    return;
  }
  if (shot === 'thermal') {
    // Mail Drop sortie, inside the volcano thermal, pad below, gust warning up.
    state.startSortie(2);
    Object.assign(state.plane, { x: 310, z: -1180, altFt: 1150, headingDeg: 342, speedKt: 88, throttle: 0.22, roll: 0.3, pitch: 0.22, fuel: 57, hull: 86, verticalFtPerSec: 240 });
    state.plane.inThermal = { label: 'THERMAL +LIFT' };
    state.mission.pads[0].done = true; state.mission.pads[1].done = true;
    state.mission.score = 1450;
    state.mission.mailSacks.push({ x: -500, z: -2920, altFt: 900, vx: 0, vz: 0, vy: -80 });
    state.objectivesDone = 2; state.objectivesTotal = 5;
    state.gust = { phase: 'warn', timer: 3, dir: 1, strength: 32 };
    state.toast = { text: 'THERMAL +LIFT — gliding, fuel saved', until: 999 };
    state.mode = 'playing';
    return;
  }
  if (shot === 'win' || shot === 'loss') {
    state.startSortie(3);
    Object.assign(state.plane, { x: 430, z: -620, altFt: 760, headingDeg: 356, speedKt: 84, throttle: 0.4, roll: 0.08, pitch: 0.05, fuel: 38, hull: shot === 'win' ? 92 : 0 });
    state.mission.rings.forEach((r) => { r.done = true; });
    state.objectivesDone = 5; state.objectivesTotal = 5;
    state.mission.score = shot === 'win' ? 3410 : 2280;
    state.mission.breakdown = [
      { points: 550, why: 'ring centred' }, { points: 400, why: 'ring threaded' },
      { points: 550, why: 'ring centred' }, { points: 150, why: 'fuel canister' },
      { points: 860, why: 'storm rings bonus' },
      { points: shot === 'win' ? 900 : 0, why: shot === 'win' ? 'gentle landing' : 'landing missed' },
    ];
    state.mode = shot === 'win' ? 'won' : 'lost';
    state.endGrade = shot === 'win' ? 'GENTLE LANDING' : 'HULL GAVE OUT';
    state.endReason = shot === 'win'
      ? 'Gentle landing on Kawah Strip 36, mail dry, volcano astern.'
      : 'The hull gave out over the strait. Ride thermals, respect the gusts.';
    return;
  }
  // Default cover: Ring Run mid-flight, ring + thermal + volcano ahead.
  state.startSortie(1);
  Object.assign(state.plane, { x: -330, z: -1420, altFt: 1175, headingDeg: 348, speedKt: 108, throttle: 0.68, roll: -0.24, pitch: 0.14, fuel: 74, hull: 100, verticalFtPerSec: 185 });
  state.mission.rings[0].done = true; state.mission.rings[1].done = true;
  state.mission.score = 1100;
  state.objectivesDone = 2; state.objectivesTotal = 8;
  state.gust = { phase: 'warn', timer: 3, dir: -1, strength: 23 };
  state.toast = { text: '+550 ring centred', until: 999 };
  state.mode = 'playing';
}
export function parseShotQuery() {
  const params = new URLSearchParams(window.location.search);
  return { shot: params.get('shot'), seed: Number(params.get('seed') || 7) || 7 };
}
