// Title with sortie select, pause, help, win and loss screens — all drawn
// over the live archipelago so every screen still shows the flight world.
import { VIEW, SORTIES } from './config.js';
import { roundRect } from './render.js';

function dim(ctx, alpha) { ctx.fillStyle = `rgba(8,24,38,${alpha})`; ctx.fillRect(0, 0, VIEW.width, VIEW.height); }
function card(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(10,28,40,0.88)'; roundRect(ctx, x, y, w, h, 22); ctx.fill();
  ctx.strokeStyle = 'rgba(255,176,46,0.65)'; ctx.lineWidth = 2; ctx.stroke();
}
export function drawTitleScreen(ctx, state) {
  dim(ctx, 0.22);
  ctx.textAlign = 'center';
  ctx.font = '900 76px system-ui'; ctx.lineWidth = 10; ctx.strokeStyle = 'rgba(10,30,44,0.8)';
  ctx.strokeText('KAWAH RUNNER', 640, 112); ctx.fillStyle = '#fff6df'; ctx.fillText('KAWAH RUNNER', 640, 112);
  ctx.font = '900 27px system-ui'; ctx.fillStyle = '#ffb02e';
  ctx.fillText('✉ VOLCANO MAIL FLIGHT ✉', 640, 150);
  ctx.font = '700 19px system-ui'; ctx.fillStyle = '#eaf7ff';
  ctx.fillText('Ride amber thermals to save fuel. Thread rings, drop mail, land in the storm.', 640, 182);
  SORTIES.forEach((sortie, i) => {
    const x = 196 + i * 306, y = 432, selected = state.selectedSortie === sortie.id;
    ctx.fillStyle = selected ? 'rgba(255,176,46,0.96)' : 'rgba(10,28,40,0.86)';
    roundRect(ctx, x, y, 282, 150, 18); ctx.fill();
    ctx.strokeStyle = selected ? '#fff6df' : 'rgba(255,246,223,0.4)'; ctx.lineWidth = selected ? 4 : 2; ctx.stroke();
    ctx.textAlign = 'left';
    ctx.fillStyle = selected ? '#5c3400' : '#ffb02e'; ctx.font = '900 17px system-ui';
    ctx.fillText(`SORTIE ${sortie.id} · WIND ${'●'.repeat(sortie.wind)}${'○'.repeat(4 - sortie.wind)}`, x + 20, y + 34);
    ctx.fillStyle = selected ? '#12232e' : '#fff6df'; ctx.font = '900 31px system-ui';
    ctx.fillText(sortie.name, x + 20, y + 72);
    ctx.font = '700 16px system-ui'; ctx.fillStyle = selected ? '#4a3820' : 'rgba(255,246,223,0.85)';
    wrapText(ctx, sortie.goal, x + 20, y + 100, 244, 21);
    ctx.font = '900 15px system-ui'; ctx.fillText(selected ? '▶ ENTER / CLICK TO FLY' : `press ${sortie.id}`, x + 20, y + 136);
  });
  card(ctx, 286, 600, 708, 92);
  ctx.textAlign = 'center'; ctx.fillStyle = '#fff6df'; ctx.font = '800 18px system-ui';
  ctx.fillText('W/S or Shift/Ctrl throttle · ↑↓ pitch · ←→ / A D roll · mouse steers', 640, 634);
  ctx.font = '700 16px system-ui'; ctx.fillStyle = '#9be7ff';
  ctx.fillText('SPACE drop mail · P pause · H help · M mute · amber THERMAL columns = free lift', 640, 664);
}
export function drawPauseScreen(ctx) {
  dim(ctx, 0.55); card(ctx, 440, 232, 400, 240); ctx.textAlign = 'center';
  ctx.fillStyle = '#fff6df'; ctx.font = '900 52px system-ui'; ctx.fillText('PAUSED', 640, 312);
  ctx.font = '700 20px system-ui'; ctx.fillStyle = '#9be7ff';
  ctx.fillText('P / Esc resume', 640, 362); ctx.fillText('H help · R restart sortie', 640, 396);
  ctx.fillText('Q back to title', 640, 430);
}
export function drawHelpScreen(ctx) {
  dim(ctx, 0.62); card(ctx, 300, 96, 680, 528); ctx.textAlign = 'left';
  ctx.fillStyle = '#ffb02e'; ctx.font = '900 40px system-ui'; ctx.fillText('HOW TO FLY', 348, 158);
  const lines = [
    ['Throttle', 'W / S or Shift / Ctrl — speed is life; below 52 kt you stall'],
    ['Pitch & roll', '↑ climb · ↓ descend · ← → bank and turn (or move the mouse)'],
    ['Thermals', 'Amber spiralling columns give free lift and save fuel'],
    ['Gusts', 'A banner warns 3 s ahead — bank into the arrow'],
    ['Rings', 'Fly through the amber next-ring; centred passes pay extra'],
    ['Mail', 'SPACE drops a sack — lead the pink pad, it falls forward'],
    ['Fuel & hull', 'Red F canisters refuel; scrapes bend the hull'],
    ['Landing', 'Slow, flat, wings level on strip 36 for a GENTLE grade'],
  ];
  lines.forEach(([name, text], i) => {
    const y = 204 + i * 48;
    ctx.fillStyle = '#fff6df'; ctx.font = '900 19px system-ui'; ctx.fillText(name, 348, y);
    ctx.fillStyle = 'rgba(255,246,223,0.85)'; ctx.font = '700 17px system-ui'; ctx.fillText(text, 348, y + 24);
  });
  ctx.textAlign = 'center'; ctx.fillStyle = '#9be7ff'; ctx.font = '800 18px system-ui';
  ctx.fillText('H / Esc close', 640, 600);
}
export function drawEndScreen(ctx, state, won) {
  dim(ctx, won ? 0.34 : 0.58);
  card(ctx, 340, 108, 600, 504); ctx.textAlign = 'center';
  ctx.fillStyle = won ? '#7ee2a0' : '#ff8a8a'; ctx.font = '900 58px system-ui';
  ctx.fillText(won ? 'SORTIE COMPLETE' : 'MAIL PLANE DOWN', 640, 188);
  ctx.fillStyle = '#ffb02e'; ctx.font = '900 30px system-ui';
  ctx.fillText(state.endGrade || (won ? 'WELL FLOWN' : 'TRY AGAIN, PILOT'), 640, 232);
  ctx.fillStyle = '#eaf7ff'; ctx.font = '700 19px system-ui';
  wrapText(ctx, state.endReason || '', 430, 272, 420, 26, true);
  // score breakdown, the debrief a pilot reads after landing
  ctx.textAlign = 'left'; let y = 336;
  for (const row of state.mission.breakdown.slice(-6)) {
    ctx.fillStyle = 'rgba(255,246,223,0.85)'; ctx.font = '700 18px system-ui'; ctx.fillText(row.why, 430, y);
    ctx.fillStyle = '#ffe1a8'; ctx.font = '900 18px system-ui'; ctx.textAlign = 'right';
    ctx.fillText(`+${row.points}`, 850, y); ctx.textAlign = 'left'; y += 30;
  }
  ctx.strokeStyle = 'rgba(255,246,223,0.4)'; ctx.beginPath(); ctx.moveTo(430, y + 2); ctx.lineTo(850, y + 2); ctx.stroke();
  ctx.fillStyle = '#fff6df'; ctx.font = '900 24px system-ui'; ctx.fillText('TOTAL', 430, y + 38);
  ctx.textAlign = 'right'; ctx.fillStyle = '#ffb02e'; ctx.font = '900 36px system-ui';
  ctx.fillText(state.mission.score.toLocaleString('en-US'), 850, y + 40);
  ctx.textAlign = 'center'; ctx.fillStyle = '#9be7ff'; ctx.font = '800 19px system-ui';
  ctx.fillText(won ? 'ENTER next sortie · R refly · Q title' : 'ENTER / R refly · Q title', 640, 594);
}
function wrapText(ctx, text, x, y, maxWidth, lineHeight, centre = false) {
  const words = text.split(' '); let line = '', yy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, centre ? 640 : x, yy); line = word; yy += lineHeight;
    } else line = test;
  }
  if (line) ctx.fillText(line, centre ? 640 : x, yy);
}
