// Chase-view renderer: sky, sea, islands, volcano with smoke, rice terraces,
// coastal town, runway, rings, thermal columns, clouds and the mail plane
// itself — fuselage, wings, tail, spinning prop, cockpit glass, mail sacks.
import { VIEW, PALETTE, clamp, lerp } from './config.js';
import { ISLANDS, VOLCANO, RUNWAY, THERMALS, buildTownDots, buildClouds, buildTerraces } from './world.js';

export function projectPoint(state, x, z, altFt) {
  const p = state.plane, h = p.headingDeg * Math.PI / 180;
  const dx = x - p.x, dz = z - p.z;
  const forward = dx * Math.sin(h) - dz * Math.cos(h);
  const right = dx * Math.cos(h) + dz * Math.sin(h);
  if (forward < 30) return null;
  const camAlt = p.altFt + 130;
  const pitchShift = p.pitch * 70;
  return {
    x: VIEW.width / 2 + (right / forward) * VIEW.focal - p.roll * 60,
    y: VIEW.horizon + pitchShift - ((altFt - camAlt) * 0.34 / forward) * VIEW.focal,
    scale: VIEW.focal / forward, forward,
  };
}
function poly(ctx, pts, fill) {
  const ok = pts.filter(Boolean);
  if (ok.length < 3) return;
  ctx.fillStyle = fill; ctx.beginPath();
  ctx.moveTo(ok[0].x, ok[0].y);
  for (const q of ok.slice(1)) ctx.lineTo(q.x, q.y);
  ctx.closePath(); ctx.fill();
}
export function drawSkyAndSea(ctx, state) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.horizon + 90);
  sky.addColorStop(0, PALETTE.skyTop); sky.addColorStop(1, PALETTE.skyLow);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // sun + haze band
  ctx.fillStyle = 'rgba(255,244,190,0.95)';
  ctx.beginPath(); ctx.arc(1085, 92, 42, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(0, VIEW.horizon - 26, VIEW.width, 40);
  const sea = ctx.createLinearGradient(0, VIEW.horizon, 0, VIEW.height);
  sea.addColorStop(0, '#3aa3bd'); sea.addColorStop(0.35, PALETTE.sea); sea.addColorStop(1, PALETTE.seaDeep);
  ctx.fillStyle = sea; ctx.fillRect(0, VIEW.horizon + 8, VIEW.width, VIEW.height);
  // sun glitter + wave dashes that scroll with the aircraft for speed feel
  ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 2;
  for (let i = 0; i < 46; i++) {
    const y = VIEW.horizon + 26 + ((i * 67 + state.time * 26) % 360);
    const x = ((i * 293) % 1280) + Math.sin(state.time + i) * 8;
    const w = 14 + (y - VIEW.horizon) * 0.09;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.stroke();
  }
}
function islandPolygon(state, isle, liftFt, shrink) {
  const pts = [];
  for (let i = 0; i <= 22; i++) {
    const a = i / 22 * Math.PI * 2;
    pts.push(projectPoint(state, isle.x + Math.cos(a) * isle.rx * shrink,
      isle.z + Math.sin(a) * isle.rz * shrink, liftFt));
  }
  return pts;
}
function groundEllipse(ctx, state, x, z, altFt, rx, rz, fill) {
  const q = projectPoint(state, x, z, altFt);
  if (!q) return null;
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.ellipse(q.x, q.y, clamp(rx * q.scale, 4, 900), clamp(rz * q.scale * 0.42, 3, 300), 0, 0, Math.PI * 2);
  ctx.fill();
  return q;
}
export function drawIslandsAndTerraces(ctx, state) {
  const sorted = [...ISLANDS].sort((a, b) =>
    Math.hypot(b.x - state.plane.x, b.z - state.plane.z) - Math.hypot(a.x - state.plane.x, a.z - state.plane.z));
  for (const isle of sorted) {
    groundEllipse(ctx, state, isle.x, isle.z, 10, isle.rx * 1.08, isle.rz * 1.08, PALETTE.sand);
    groundEllipse(ctx, state, isle.x, isle.z, isle.heightFt * 0.4, isle.rx * 0.96, isle.rz * 0.96, PALETTE.grassDark);
    groundEllipse(ctx, state, isle.x, isle.z, isle.heightFt * 0.75, isle.rx * 0.72, isle.rz * 0.72, PALETTE.grass);
    groundEllipse(ctx, state, isle.x, isle.z, isle.heightFt, isle.rx * 0.42, isle.rz * 0.42, '#63bd63');
  }
  for (const band of buildTerraces()) {
    groundEllipse(ctx, state, band.x, band.z, 330, band.rx, band.rz, band.shade ? '#79c957' : PALETTE.terrace);
  }
  // palm / tree specks on the big island
  ctx.fillStyle = '#2c6b34';
  for (let i = 0; i < 60; i++) {
    const x = -1250 + (i * 173) % 2100, z = -2750 + (i * 211) % 1300;
    const q = projectPoint(state, x, z, 330);
    if (q && q.scale > 0.06) { ctx.beginPath(); ctx.arc(q.x, q.y, clamp(90 * q.scale, 2, 9), 0, Math.PI * 2); ctx.fill(); }
  }
}
export function drawVolcano(ctx, state) {
  const foot = projectPoint(state, VOLCANO.x, VOLCANO.z, 60);
  const peak = projectPoint(state, VOLCANO.x, VOLCANO.z, VOLCANO.heightFt);
  if (foot && peak) {
    const half = clamp(VOLCANO.radius * foot.scale, 20, 620);
    ctx.fillStyle = PALETTE.volcanoDark;
    ctx.beginPath(); ctx.moveTo(foot.x - half, foot.y); ctx.lineTo(peak.x - half * 0.16, peak.y);
    ctx.lineTo(peak.x + half * 0.16, peak.y); ctx.lineTo(foot.x + half, foot.y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = PALETTE.volcano;
    ctx.beginPath(); ctx.moveTo(foot.x - half * 0.55, foot.y); ctx.lineTo(peak.x - half * 0.16, peak.y);
    ctx.lineTo(peak.x + half * 0.05, peak.y); ctx.lineTo(foot.x + half * 0.2, foot.y); ctx.closePath(); ctx.fill();
    // green skirt where the cone meets the island
    groundEllipse(ctx, state, VOLCANO.x, VOLCANO.z, 90, VOLCANO.radius * 1.05, VOLCANO.radius * 0.8, 'rgba(53,122,62,0.55)');
  }
  const crater = projectPoint(state, VOLCANO.x, VOLCANO.z, VOLCANO.heightFt);
  if (crater) {
    const w = clamp(360 * crater.scale, 8, 190);
    ctx.fillStyle = '#3a2f2b';
    ctx.beginPath(); ctx.ellipse(crater.x, crater.y, w, w * 0.3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.lava;
    ctx.beginPath(); ctx.ellipse(crater.x, crater.y, w * 0.55, w * 0.16, 0, 0, Math.PI * 2); ctx.fill();
    // smoke plume drifting with time
    for (let i = 0; i < 9; i++) {
      const t = (state.time * 0.14 + i / 9) % 1;
      const sx = crater.x + t * 150 + Math.sin(state.time + i * 2) * 12;
      const sy = crater.y - 14 - t * 190;
      const r = (14 + t * 64) * clamp(crater.scale * 2.2, 0.35, 1.15);
      ctx.fillStyle = `rgba(245,242,238,${0.75 - t * 0.5})`;
      ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.fill();
    }
    label(ctx, crater.x, crater.y - clamp(120 * crater.scale, 26, 92), 'GUNUNG KAWAH', '#fff6df');
  }
}
export function drawRunwayAndTown(ctx, state) {
  const hw = RUNWAY.width / 2, hl = RUNWAY.length / 2;
  const corners = [[-hw, -hl], [hw, -hl], [hw, hl], [-hw, hl]].map(([dx, dz]) =>
    projectPoint(state, RUNWAY.x + dx, RUNWAY.z + dz, 66));
  poly(ctx, corners, '#3c454d');
  ctx.strokeStyle = '#f5f2e6'; ctx.lineWidth = 3; ctx.setLineDash([16, 14]);
  const a = projectPoint(state, RUNWAY.x, RUNWAY.z - hl, 68), b = projectPoint(state, RUNWAY.x, RUNWAY.z + hl, 68);
  if (a && b) { ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
  ctx.setLineDash([]);
  const threshold = projectPoint(state, RUNWAY.x, RUNWAY.z + hl - 40, 70);
  if (threshold && threshold.scale > 0.08) label(ctx, threshold.x, threshold.y - 14, '36 · KAWAH STRIP', '#ffffff');
  for (const dot of state.townDots) {
    const q = projectPoint(state, dot.x, dot.z, 150);
    if (!q || q.scale < 0.05) continue;
    const s = clamp(dot.size * q.scale, 2, 20);
    ctx.fillStyle = '#f4ead2'; ctx.fillRect(q.x - s / 2, q.y - s * 0.5, s, s * 0.62);
    ctx.fillStyle = dot.roof;
    ctx.beginPath(); ctx.moveTo(q.x - s * 0.62, q.y - s * 0.5); ctx.lineTo(q.x, q.y - s * 0.95);
    ctx.lineTo(q.x + s * 0.62, q.y - s * 0.5); ctx.closePath(); ctx.fill();
  }
}
export function drawThermalColumns(ctx, state) {
  for (const t of THERMALS) {
    const base = projectPoint(state, t.x, t.z, 120);
    const top = projectPoint(state, t.x, t.z, 3150);
    if (!base || !top) continue;
    const wBase = clamp(t.radius * base.scale * 0.62, 10, 150);
    const wTop = clamp(t.radius * top.scale * 0.5, 8, 120);
    const grad = ctx.createLinearGradient(0, top.y, 0, base.y);
    grad.addColorStop(0, 'rgba(255,176,46,0.05)');
    grad.addColorStop(0.55, 'rgba(255,176,46,0.34)');
    grad.addColorStop(1, 'rgba(255,122,47,0.42)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(base.x - wBase, base.y); ctx.lineTo(top.x - wTop, top.y);
    ctx.lineTo(top.x + wTop, top.y); ctx.lineTo(base.x + wBase, base.y);
    ctx.closePath(); ctx.fill();
    // spiralling lift rings climbing the column
    ctx.strokeStyle = 'rgba(255,214,120,0.95)'; ctx.lineWidth = 3;
    for (let i = 0; i < 6; i++) {
      const f = (state.time * 0.22 + i / 6) % 1;
      const y = lerp(base.y, top.y, f), w = lerp(wBase, wTop, f) * (0.55 + 0.4 * Math.sin(f * 9 + state.time * 3));
      ctx.beginPath(); ctx.ellipse(base.x + Math.sin(f * 12 + state.time * 2) * w * 0.24, y, Math.max(6, w), Math.max(3, w * 0.2), 0, 0, Math.PI * 2); ctx.stroke();
    }
    const midY = lerp(base.y, top.y, 0.52);
    if (base.scale > 0.07) pillLabel(ctx, base.x, midY, 'THERMAL +LIFT', '#7a3c00', '#ffd166');
  }
}
export function drawRingsPadsAndPickups(ctx, state) {
  state.mission.rings.forEach((ring, i) => {
    const q = projectPoint(state, ring.x, ring.z, ring.altFt);
    if (!q) return;
    const r = clamp(165 * q.scale, 7, 118);
    const isNext = !ring.done && state.mission.rings.find((x) => !x.done) === ring;
    ctx.strokeStyle = ring.done ? 'rgba(120,220,150,0.55)' : isNext ? '#ffb02e' : 'rgba(255,246,223,0.85)';
    ctx.lineWidth = isNext ? 9 : 6;
    ctx.beginPath(); ctx.ellipse(q.x, q.y, r, r * 0.92, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = isNext ? '#fff6df' : 'rgba(18,35,46,0.35)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(q.x, q.y, r * 0.86, r * 0.79, 0, 0, Math.PI * 2); ctx.stroke();
    if (q.scale > 0.09) label(ctx, q.x, q.y - r - 12, ring.done ? '✓' : `RING ${i + 1}`, isNext ? '#ffb02e' : '#ffffff');
  });
  for (const pad of state.mission.pads) {
    const q = projectPoint(state, pad.x, pad.z, 130);
    if (!q) continue;
    const r = clamp(300 * q.scale, 8, 170);
    ctx.strokeStyle = pad.done ? '#7ee2a0' : '#ff5d8f'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.ellipse(q.x, q.y, r, r * 0.34, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = pad.done ? '#7ee2a0' : '#ff5d8f';
    ctx.beginPath(); ctx.ellipse(q.x, q.y, r * 0.18, r * 0.07, 0, 0, Math.PI * 2); ctx.fill();
    if (q.scale > 0.08) pillLabel(ctx, q.x, q.y - r * 0.5 - 16, pad.done ? '✓ MAIL IN' : `✉ ${pad.name.toUpperCase()}`, '#ffffff', pad.done ? '#2c7a44' : '#c22e5c');
  }
  for (const c of state.mission.canisters) {
    if (c.taken) continue;
    const q = projectPoint(state, c.x, c.z, c.altFt + Math.sin(state.time * 2 + c.x) * 30);
    if (!q) continue;
    const s = clamp(120 * q.scale, 6, 52);
    ctx.fillStyle = '#e5484d'; roundRect(ctx, q.x - s * 0.32, q.y - s * 0.5, s * 0.64, s, 5); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.font = `900 ${Math.max(9, s * 0.5)}px system-ui`;
    ctx.textAlign = 'center'; ctx.fillText('F', q.x, q.y + s * 0.18);
  }
  for (const sack of state.mission.mailSacks) {
    const q = projectPoint(state, sack.x, sack.z, Math.max(60, sack.altFt));
    if (!q) continue;
    const s = clamp(90 * q.scale, 5, 40);
    ctx.fillStyle = '#f2d492'; roundRect(ctx, q.x - s / 2, q.y - s / 2, s, s * 0.8, 6); ctx.fill();
    ctx.strokeStyle = '#8a6a2f'; ctx.lineWidth = 2; ctx.stroke();
  }
}
export function drawClouds(ctx, state) {
  for (const cloud of state.clouds) {
    const q = projectPoint(state, cloud.x + state.time * cloud.drift, cloud.z, cloud.altFt);
    if (!q || q.scale < 0.04) continue;
    const s = clamp(240 * q.scale * cloud.scale, 10, 150);
    ctx.fillStyle = 'rgba(255,255,255,0.78)';
    for (const [ox, oy, r] of [[-0.5, 0.1, 0.42], [0, -0.14, 0.58], [0.52, 0.08, 0.44], [0.1, 0.18, 0.5]]) {
      ctx.beginPath(); ctx.ellipse(q.x + ox * s, q.y + oy * s, r * s, r * s * 0.52, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
}
export function drawAircraft(ctx, state) {
  // The mail plane, large in the lower centre: striped fuselage, high wing,
  // tail feathers, cockpit glass, mail sacks and a blurred spinning prop.
  const p = state.plane;
  const cx = VIEW.width / 2 + p.roll * 26, cy = 566 + p.pitch * -16 + Math.sin(state.time * 2.1) * 3;
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(p.roll * 0.42);
  // shadow of speed: slipstream streaks
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 3;
  for (const off of [-330, -250, 250, 330]) {
    ctx.beginPath(); ctx.moveTo(off, -30 + Math.abs(off) * 0.08); ctx.lineTo(off * 1.12, 46); ctx.stroke();
  }
  // main wing (behind fuselage, slight dihedral, red tips)
  ctx.fillStyle = '#f4b942';
  ctx.beginPath(); ctx.moveTo(-352, 6); ctx.lineTo(-58, -34); ctx.lineTo(58, -34); ctx.lineTo(352, 6);
  ctx.lineTo(338, 34); ctx.lineTo(58, 2); ctx.lineTo(-58, 2); ctx.lineTo(-338, 34); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#d64541';
  ctx.beginPath(); ctx.moveTo(-352, 6); ctx.lineTo(-292, -4); ctx.lineTo(-288, 26); ctx.lineTo(-338, 34); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(352, 6); ctx.lineTo(292, -4); ctx.lineTo(288, 26); ctx.lineTo(338, 34); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(18,35,46,0.85)'; ctx.font = '900 25px system-ui'; ctx.textAlign = 'center';
  ctx.fillText('✉ POS UDARA', -196, 18); ctx.fillText('KAWAH-1', 196, 18);
  // tailplane + fin
  ctx.fillStyle = '#e89b2e';
  ctx.beginPath(); ctx.moveTo(-128, 92); ctx.lineTo(0, 66); ctx.lineTo(128, 92); ctx.lineTo(112, 112); ctx.lineTo(0, 92); ctx.lineTo(-112, 112); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#d64541';
  ctx.beginPath(); ctx.moveTo(-16, 96); ctx.lineTo(0, 18); ctx.lineTo(20, 96); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff6df'; ctx.font = '900 19px system-ui'; ctx.fillText('K1', 1, 74);
  // fuselage body, tapered nose away from camera
  const body = ctx.createLinearGradient(0, -96, 0, 118);
  body.addColorStop(0, '#fff3d6'); body.addColorStop(0.55, '#f7c65c'); body.addColorStop(1, '#dd8f2b');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -118); ctx.bezierCurveTo(52, -104, 66, -40, 58, 34);
  ctx.bezierCurveTo(50, 92, 30, 118, 0, 122); ctx.bezierCurveTo(-30, 118, -50, 92, -58, 34);
  ctx.bezierCurveTo(-66, -40, -52, -104, 0, -118); ctx.fill();
  ctx.strokeStyle = 'rgba(122,72,20,0.55)'; ctx.lineWidth = 3; ctx.stroke();
  // racing stripes
  ctx.fillStyle = '#d64541'; ctx.fillRect(-57, 18, 114, 13);
  ctx.fillStyle = '#19b5a6'; ctx.fillRect(-55, 36, 110, 9);
  // cockpit glass with pilot silhouette
  ctx.fillStyle = '#bfe9f5';
  ctx.beginPath(); ctx.ellipse(0, -58, 34, 42, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2b4a5e'; ctx.beginPath(); ctx.arc(0, -66, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2c79b'; ctx.beginPath(); ctx.arc(0, -62, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a4b2a'; ctx.fillRect(-13, -78, 26, 8); // flight cap brim
  ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(0, -58, 34, 42, 0, Math.PI * 1.08, Math.PI * 1.62); ctx.stroke();
  // mail sacks strapped either side
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#f2d492';
    roundRect(ctx, side * 62 - 24, 30, 48, 56, 12); ctx.fill();
    ctx.strokeStyle = '#8a6a2f'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#8a6a2f'; ctx.font = '900 22px system-ui'; ctx.fillText('✉', side * 62, 66);
  }
  // engine cowling + spinning prop disc at the nose
  ctx.fillStyle = '#37424c'; ctx.beginPath(); ctx.ellipse(0, -112, 30, 20, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(40,50,60,0.28)';
  ctx.beginPath(); ctx.ellipse(0, -118, 118, 30, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(30,40,50,0.75)'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  const a = p.propAngle;
  ctx.beginPath();
  ctx.moveTo(Math.cos(a) * -112, -118 + Math.sin(a) * -27); ctx.lineTo(Math.cos(a) * 112, -118 + Math.sin(a) * 27);
  ctx.moveTo(Math.cos(a + 1.57) * -112, -118 + Math.sin(a + 1.57) * -27);
  ctx.lineTo(Math.cos(a + 1.57) * 112, -118 + Math.sin(a + 1.57) * 27); ctx.stroke();
  ctx.fillStyle = '#d64541'; ctx.beginPath(); ctx.arc(0, -118, 11, 0, Math.PI * 2); ctx.fill();
  // landing gear
  ctx.strokeStyle = '#37424c'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(-38, 104); ctx.lineTo(-58, 140); ctx.moveTo(38, 104); ctx.lineTo(58, 140); ctx.stroke();
  ctx.fillStyle = '#22282e';
  ctx.beginPath(); ctx.ellipse(-62, 146, 17, 12, 0, 0, Math.PI * 2); ctx.ellipse(62, 146, 17, 12, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
export function label(ctx, x, y, text, color) {
  ctx.font = '800 15px system-ui'; ctx.textAlign = 'center';
  ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(10,30,44,0.75)';
  ctx.strokeText(text, x, y); ctx.fillStyle = color; ctx.fillText(text, x, y);
}
export function pillLabel(ctx, x, y, text, fg, bg) {
  ctx.font = '900 15px system-ui';
  const w = ctx.measureText(text).width + 22;
  ctx.fillStyle = bg; roundRect(ctx, x - w / 2, y - 15, w, 30, 15); ctx.fill();
  ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.fillText(text, x, y + 5);
}
export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
export function renderWorld(ctx, state) {
  drawSkyAndSea(ctx, state);
  drawIslandsAndTerraces(ctx, state);
  drawVolcano(ctx, state);
  drawRunwayAndTown(ctx, state);
  drawThermalColumns(ctx, state);
  drawRingsPadsAndPickups(ctx, state);
  drawClouds(ctx, state);
  drawAircraft(ctx, state);
}
export function seedSceneDecor(state, seed) {
  state.townDots = buildTownDots(seed);
  state.clouds = buildClouds(seed);
}
