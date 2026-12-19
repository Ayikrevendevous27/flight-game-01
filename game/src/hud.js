// Instruments that look flown: ALT / SPD / HDG readouts, compass strip,
// fuel and hull bars, objective tracker, minimap, stall and gust warnings.
import { VIEW, clamp, headingLabel } from './config.js';
import { windReadout } from './flight.js';
import { objectiveGuidance } from './missions.js';
import { roundRect } from './render.js';
import { VOLCANO, RUNWAY, THERMALS } from './world.js';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(10,28,40,0.78)';
  roundRect(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,246,223,0.35)'; ctx.lineWidth = 1.5; ctx.stroke();
}
export function drawCompassStrip(ctx, state) {
  const cx = VIEW.width / 2, y = 30;
  panel(ctx, cx - 250, 12, 500, 44);
  ctx.textAlign = 'center';
  for (let d = -60; d <= 60; d += 15) {
    const heading = ((Math.round(state.plane.headingDeg) + d) % 360 + 360) % 360;
    const x = cx + d * 3.6;
    ctx.fillStyle = heading % 90 === 0 ? '#ffb02e' : 'rgba(255,246,223,0.8)';
    ctx.font = heading % 45 === 0 ? '900 17px system-ui' : '700 12px system-ui';
    ctx.fillText(heading % 45 === 0 ? headingLabel(heading) : String(heading).padStart(3, '0'), x, y + 8);
    ctx.fillRect(x - 1, y + 14, 2, 7);
  }
  ctx.fillStyle = '#ff5d5d';
  ctx.beginPath(); ctx.moveTo(cx - 8, 14); ctx.lineTo(cx + 8, 14); ctx.lineTo(cx, 26); ctx.closePath(); ctx.fill();
}
export function drawInstrumentPanel(ctx, state) {
  const p = state.plane;
  panel(ctx, 18, 74, 218, 196);
  ctx.textAlign = 'left';
  const rows = [
    ['ALT', `${Math.round(p.altFt).toLocaleString('en-US')} ft`, '#9be7ff'],
    ['SPD', `${Math.round(p.speedKt)} kt`, p.stalled ? '#ff6b6b' : '#b8f2c0'],
    ['HDG', `${String(Math.round(p.headingDeg)).padStart(3, '0')}° ${headingLabel(p.headingDeg)}`, '#ffe1a8'],
    ['V/S', `${p.verticalFtPerSec >= 0 ? '+' : ''}${Math.round(p.verticalFtPerSec)} fpm`, '#d8c9ff'],
  ];
  rows.forEach(([name, value, color], i) => {
    const y = 108 + i * 38;
    ctx.fillStyle = 'rgba(255,246,223,0.65)'; ctx.font = '800 14px system-ui'; ctx.fillText(name, 36, y);
    ctx.fillStyle = color; ctx.font = '900 27px system-ui'; ctx.fillText(value, 92, y + 2);
  });
  // artificial horizon dot
  ctx.save(); ctx.translate(196, 238); ctx.rotate(-p.roll * 0.5);
  ctx.fillStyle = '#7ec8e8'; ctx.fillRect(-26, -14 + p.pitch * 8, 52, 14);
  ctx.fillStyle = '#8a6a45'; ctx.fillRect(-26, 0 + p.pitch * 8, 52, 14);
  ctx.restore();
  ctx.strokeStyle = '#ffb02e'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(178, 238); ctx.lineTo(190, 238); ctx.moveTo(202, 238); ctx.lineTo(214, 238); ctx.stroke();
}
export function drawFuelHullBars(ctx, state) {
  const p = state.plane;
  panel(ctx, 18, 286, 218, 108);
  bar(ctx, 36, 316, 182, 'FUEL', p.fuel, p.fuel < 24 ? '#e5484d' : '#ffb02e',
    p.inThermal ? 'THERMAL · saving' : `THR ${Math.round(p.throttle * 100)}%`);
  bar(ctx, 36, 362, 182, 'HULL', p.hull, p.hull < 34 ? '#e5484d' : '#3ecf8e', p.hull < 34 ? 'LAND SOON' : 'sound');
}
function bar(ctx, x, y, w, name, value, color, note) {
  ctx.textAlign = 'left'; ctx.fillStyle = '#fff6df'; ctx.font = '900 15px system-ui';
  ctx.fillText(name, x, y - 6);
  ctx.font = '700 13px system-ui'; ctx.fillStyle = 'rgba(255,246,223,0.75)';
  ctx.fillText(note, x + 58, y - 6);
  ctx.fillStyle = 'rgba(255,255,255,0.18)'; roundRect(ctx, x, y, w, 15, 7); ctx.fill();
  ctx.fillStyle = color; roundRect(ctx, x, y, Math.max(4, w * clamp(value, 0, 100) / 100), 15, 7); ctx.fill();
  ctx.fillStyle = '#12232e'; ctx.font = '900 12px system-ui';
  ctx.fillText(`${Math.round(value)}`, x + 8, y + 12);
}
export function drawObjectiveTracker(ctx, state) {
  const guide = objectiveGuidance(state);
  panel(ctx, 1002, 74, 260, 158);
  ctx.textAlign = 'left'; ctx.fillStyle = '#ffb02e'; ctx.font = '900 16px system-ui';
  ctx.fillText(`SORTIE ${state.sortie.id} · ${state.sortie.name.toUpperCase()}`, 1020, 102);
  ctx.fillStyle = '#fff6df'; ctx.font = '900 30px system-ui';
  ctx.fillText(`OBJECTIVE ${state.objectivesDone}/${state.objectivesTotal}`, 1020, 140);
  ctx.font = '800 17px system-ui'; ctx.fillStyle = '#9be7ff';
  ctx.fillText(guide ? `${guide.arrow} ${guide.label}` : 'RETURN HOME', 1020, 170);
  ctx.font = '700 15px system-ui'; ctx.fillStyle = 'rgba(255,246,223,0.85)';
  ctx.fillText(guide ? `${Math.round(guide.dist)} m · alt ${guide.altFt} ft` : '', 1020, 194);
  ctx.fillText(windReadout(state), 1020, 218);
  panel(ctx, 1002, 246, 260, 66);
  ctx.fillStyle = 'rgba(255,246,223,0.7)'; ctx.font = '800 14px system-ui'; ctx.fillText('SCORE', 1020, 272);
  ctx.fillStyle = '#ffe1a8'; ctx.font = '900 34px system-ui';
  ctx.fillText(state.mission.score.toLocaleString('en-US'), 1020, 304);
}
export function drawMinimap(ctx, state) {
  const x = 1072, y = 492, w = 190, h = 190;
  panel(ctx, x - 8, y - 8, w + 16, h + 16);
  ctx.fillStyle = '#1d7f9e'; roundRect(ctx, x, y, w, h, 10); ctx.fill();
  const map = (wx, wz) => [x + (wx + 2600) / 5200 * w, y + (wz + 4700) / 5600 * h];
  ctx.fillStyle = '#4da653';
  for (const [wx, wz, r] of [[-250, -2100, 46], [1350, -2600, 26], [-1750, -1250, 28], [250, 250, 38]]) {
    const [mx, my] = map(wx, wz); ctx.beginPath(); ctx.ellipse(mx, my, r, r * 0.7, 0, 0, Math.PI * 2); ctx.fill();
  }
  const [vx, vy] = map(VOLCANO.x, VOLCANO.z);
  ctx.fillStyle = '#6b5a52'; ctx.beginPath(); ctx.moveTo(vx - 20, vy + 14); ctx.lineTo(vx, vy - 20); ctx.lineTo(vx + 20, vy + 14); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ff7a2f'; ctx.beginPath(); ctx.arc(vx, vy - 16, 4, 0, Math.PI * 2); ctx.fill();
  for (const t of THERMALS) {
    const [tx, ty] = map(t.x, t.z);
    ctx.strokeStyle = '#ffb02e'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(tx, ty, 9, 0, Math.PI * 2); ctx.stroke();
  }
  const [rx, ry] = map(RUNWAY.x, RUNWAY.z);
  ctx.fillStyle = '#fff6df'; ctx.fillRect(rx - 3, ry - 16, 6, 32);
  const guide = objectiveGuidance(state);
  if (guide) {
    const [gx, gy] = map(guide.x, guide.z);
    ctx.fillStyle = '#ff5d8f'; ctx.beginPath(); ctx.arc(gx, gy, 7, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.stroke();
  }
  const [px, py] = map(state.plane.x, state.plane.z);
  ctx.save(); ctx.translate(px, py); ctx.rotate(state.plane.headingDeg * Math.PI / 180);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.moveTo(0, -11); ctx.lineTo(7, 8); ctx.lineTo(0, 4); ctx.lineTo(-7, 8); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#fff6df'; ctx.font = '800 12px system-ui'; ctx.textAlign = 'left';
  ctx.fillText('MAP · ○ thermal', x + 4, y + h - 6);
}
export function drawWarningBanners(ctx, state) {
  const p = state.plane;
  let y = 84;
  const banner = (text, bg) => {
    ctx.font = '900 21px system-ui';
    const w = ctx.measureText(text).width + 44;
    ctx.fillStyle = bg; roundRect(ctx, VIEW.width / 2 - w / 2, y, w, 40, 20); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.fillText(text, VIEW.width / 2, y + 28);
    y += 50;
  };
  if (state.gust.phase === 'warn') banner(`⚠ GUST ${state.gust.dir > 0 ? '→' : '←'} in ${Math.ceil(state.gust.timer)}s — bank into it`, 'rgba(194,46,92,0.92)');
  if (state.gust.phase === 'blow') banner('⚠ GUST HITTING — hold heading', 'rgba(194,46,92,0.92)');
  if (p.stalled) banner('⚠ STALL — nose down, add throttle', 'rgba(229,72,77,0.95)');
  else if (p.inThermal) banner('THERMAL +LIFT — gliding, fuel saved', 'rgba(176,102,0,0.92)');
  else if (p.fuel < 24) banner('⚠ LOW FUEL — find a thermal or canister', 'rgba(176,102,0,0.92)');
  if (state.toast && state.toast.until > state.time) {
    ctx.font = '900 22px system-ui'; ctx.textAlign = 'center';
    const w = ctx.measureText(state.toast.text).width + 44;
    ctx.fillStyle = 'rgba(10,28,40,0.85)'; roundRect(ctx, VIEW.width / 2 - w / 2, 632, w, 42, 21); ctx.fill();
    ctx.fillStyle = '#ffe1a8'; ctx.fillText(state.toast.text, VIEW.width / 2, 660);
  }
}
export function drawHud(ctx, state) {
  drawCompassStrip(ctx, state);
  drawInstrumentPanel(ctx, state);
  drawFuelHullBars(ctx, state);
  drawObjectiveTracker(ctx, state);
  drawMinimap(ctx, state);
  drawWarningBanners(ctx, state);
  ctx.fillStyle = 'rgba(255,246,223,0.85)'; ctx.font = '700 14px system-ui'; ctx.textAlign = 'left';
  ctx.fillText('W/S throttle · ↑↓ pitch · ←→ roll · SPACE mail · P pause · H help · M mute', 18, 706);
}
