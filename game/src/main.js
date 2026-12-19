// Kawah Runner game loop: modes (title / playing / paused / help / won / lost),
// sortie lifecycle, event toasts and sound, fixed-step flight updates.
import { SORTIES, seededRandom } from './config.js';
import { createAircraft, updateFlightPhysics } from './flight.js';
import { createMission, updateObjectives, evaluateSortieEnd } from './missions.js';
import { renderWorld, seedSceneDecor } from './render.js';
import { drawHud } from './hud.js';
import { drawTitleScreen, drawPauseScreen, drawHelpScreen, drawEndScreen } from './screens.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { applyShotState, parseShotQuery } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);
const audio = createAudio();
const { shot, seed } = parseShotQuery();

const state = {
  mode: 'title', time: 0, frozen: false, seed,
  rng: seededRandom(seed * 101 + 5),
  selectedSortie: 1, sortie: SORTIES[0],
  plane: createAircraft(), mission: createMission(1),
  gust: { phase: 'calm', timer: 9, dir: 1, strength: 20 },
  objectivesDone: 0, objectivesTotal: 8, dropCooldown: 0,
  landing: null, landingScored: false, bonusScored: false,
  toast: null, endReason: '', endGrade: '', groundFt: 0,
  townDots: [], clouds: [],
  startSortie(id) {
    this.selectedSortie = id;
    this.mission = createMission(id);
    this.sortie = this.mission.sortie;
    this.plane = createAircraft();
    this.gust = { phase: 'calm', timer: Math.max(6, 13 - this.sortie.wind * 1.6), dir: 1, strength: 20 };
    this.objectivesDone = 0;
    this.objectivesTotal = this.mission.rings.length + this.mission.pads.length;
    this.landing = null; this.landingScored = false; this.bonusScored = false;
    this.dropCooldown = 0; this.toast = null; this.endReason = ''; this.endGrade = '';
    this.mode = 'playing';
  },
};
seedSceneDecor(state, seed);
if (shot) applyShotState(state, shot);
window.__kawahRunner = state;

function showToast(text) { state.toast = { text, until: state.time + 3.2 }; }
function handleEvents(events) {
  for (const e of events) {
    showToast(e.text);
    if (e.type === 'score') audio.ring();
    else if (e.type === 'drop') audio.mail();
    else if (e.type === 'gustWarn' || e.type === 'miss') audio.warn();
    else if (e.type === 'scrape') audio.scrape();
  }
}
function handleMenuKeys() {
  for (const code of input.takePressed()) {
    audio.unlock();
    if (code === 'KeyM') { showToast(audio.toggleMute() ? 'Sound off' : 'Sound on'); continue; }
    if (state.mode === 'title') {
      if (code === 'Digit1' || code === 'Digit2' || code === 'Digit3') state.selectedSortie = Number(code.slice(-1));
      else if (code === 'ArrowLeft') state.selectedSortie = Math.max(1, state.selectedSortie - 1);
      else if (code === 'ArrowRight') state.selectedSortie = Math.min(3, state.selectedSortie + 1);
      else if (code === 'Enter' || code === 'Space') state.startSortie(state.selectedSortie);
      else if (code === 'KeyH') state.mode = 'help';
    } else if (state.mode === 'playing') {
      if (code === 'KeyP' || code === 'Escape') state.mode = 'paused';
      else if (code === 'KeyH') state.mode = 'help';
      else if (code === 'KeyR') state.startSortie(state.selectedSortie);
    } else if (state.mode === 'paused') {
      if (code === 'KeyP' || code === 'Escape' || code === 'Enter') state.mode = 'playing';
      else if (code === 'KeyH') state.mode = 'help';
      else if (code === 'KeyR') state.startSortie(state.selectedSortie);
      else if (code === 'KeyQ') state.mode = 'title';
    } else if (state.mode === 'help') {
      if (code === 'KeyH' || code === 'Escape' || code === 'Enter') state.mode = state.helpReturn || 'title';
    } else if (state.mode === 'won' || state.mode === 'lost') {
      if (code === 'Enter') state.startSortie(state.mode === 'won' ? Math.min(3, state.selectedSortie + 1) : state.selectedSortie);
      else if (code === 'KeyR') state.startSortie(state.selectedSortie);
      else if (code === 'KeyQ') state.mode = 'title';
    }
    if (code === 'KeyH' && state.mode === 'help') state.helpReturn = state.helpReturn || 'title';
  }
  const click = input.takeClick();
  if (click) {
    audio.unlock();
    if (state.mode === 'title') {
      SORTIES.forEach((sortie, i) => {
        const x = 196 + i * 306;
        if (click.x >= x && click.x <= x + 282 && click.y >= 432 && click.y <= 582) {
          if (state.selectedSortie === sortie.id) state.startSortie(sortie.id);
          else state.selectedSortie = sortie.id;
        }
      });
    } else if (state.mode === 'won' || state.mode === 'lost') state.startSortie(state.selectedSortie);
  }
}
function stepFlight(dt) {
  const events = [];
  updateFlightPhysics(state, input, dt, events);
  updateObjectives(state, input, dt, events);
  const end = evaluateSortieEnd(state, events);
  handleEvents(events);
  if (end && state.mode === 'playing') {
    state.mode = end.won ? 'won' : 'lost';
    state.endReason = end.reason;
    state.endGrade = end.grade || (end.won ? 'SORTIE COMPLETE' : 'MAIL PLANE DOWN');
    if (end.won) audio.fanfare(); else audio.down();
  }
}
function draw() {
  renderWorld(ctx, state);
  if (state.mode === 'title') drawTitleScreen(ctx, state);
  else if (state.mode === 'help') { drawHud(ctx, state); drawHelpScreen(ctx); }
  else if (state.mode === 'paused') { drawHud(ctx, state); drawPauseScreen(ctx); }
  else if (state.mode === 'won') { drawHud(ctx, state); drawEndScreen(ctx, state, true); }
  else if (state.mode === 'lost') { drawHud(ctx, state); drawEndScreen(ctx, state, false); }
  else drawHud(ctx, state);
}
let last = performance.now(), accumulator = 0;
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (!state.frozen) {
    state.time += dt;
    const before = state.mode;
    handleMenuKeys();
    if (state.mode === 'help' && before !== 'help') state.helpReturn = before === 'playing' || before === 'paused' ? 'paused' : 'title';
    if (state.mode === 'playing') {
      accumulator += dt;
      while (accumulator >= 1 / 60) { stepFlight(1 / 60); accumulator -= 1 / 60; }
    }
    audio.updateEngine(state.plane.throttle, state.mode === 'playing');
  }
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
