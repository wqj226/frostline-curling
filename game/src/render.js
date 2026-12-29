// Rendering: a top-down sheet with pebbled ice, painted house, granite
// stones with coloured handles, brush trails, and a broadcast-style HUD
// (end, hammer, score, per-end table, power meter). All drawn in code.

import { W, H, SHEET, HOUSE, STONE_R, TEAMS, MATCH, other } from './config.js';
import { previewPath, speedOf } from './physics.js';

const FONT = '"Segoe UI", "Helvetica Neue", Arial, sans-serif';
let icePattern = null;

// Deterministic pseudo-random so the pebble texture is stable frame to frame.
function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

function makeIce(doc) {
  const c = doc.createElement('canvas');
  c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  const rand = rng(20261228);
  g.fillStyle = '#dceef7'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) {           // pebble: thousands of frozen droplets
    const x = rand() * 256, y = rand() * 256, r = 0.6 + rand() * 1.7;
    g.fillStyle = rand() < 0.5 ? 'rgba(255,255,255,0.55)' : 'rgba(150,190,220,0.35)';
    g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  for (let i = 0; i < 46; i++) {             // faint skate scratches
    g.strokeStyle = `rgba(255,255,255,${0.10 + rand() * 0.16})`;
    g.lineWidth = 1;
    const x = rand() * 256, y = rand() * 256, a = rand() * Math.PI, l = 18 + rand() * 60;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  return c;
}

function rr(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

function text(g, str, x, y, size, color, align = 'left', weight = 700) {
  g.font = `${weight} ${size}px ${FONT}`;
  g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle';
  g.fillText(str, x, y);
}

function drawSheet(g) {
  // Arena surround and boards.
  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#0d2138'); bg.addColorStop(1, '#081627');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.fillStyle = '#123a5e'; rr(g, 30, 88, 1220, 534, 18); g.fill();
  g.fillStyle = '#f4f8fb'; rr(g, 38, 96, 1204, 518, 14); g.fill(); // board face

  // Ice with a soft lengthwise sheen.
  if (!icePattern) icePattern = g.createPattern(makeIce(g.canvas.ownerDocument), 'repeat');
  g.save();
  rr(g, SHEET.x0, SHEET.y0, SHEET.x1 - SHEET.x0, SHEET.y1 - SHEET.y0, 10); g.clip();
  g.fillStyle = icePattern;
  g.fillRect(SHEET.x0, SHEET.y0, SHEET.x1 - SHEET.x0, SHEET.y1 - SHEET.y0);
  const sheen = g.createLinearGradient(0, SHEET.y0, 0, SHEET.y1);
  sheen.addColorStop(0, 'rgba(255,255,255,0.30)');
  sheen.addColorStop(0.5, 'rgba(255,255,255,0)');
  sheen.addColorStop(1, 'rgba(90,140,190,0.20)');
  g.fillStyle = sheen;
  g.fillRect(SHEET.x0, SHEET.y0, SHEET.x1 - SHEET.x0, SHEET.y1 - SHEET.y0);

  // House: blue 12-foot, white 8, red 4, white button.
  const ring = (r, color) => { g.fillStyle = color; g.beginPath(); g.arc(HOUSE.x, HOUSE.y, r, 0, 7); g.fill(); };
  ring(HOUSE.r12, '#1f5fa8'); ring(HOUSE.r8, '#f7fbfd'); ring(HOUSE.r4, '#c1272d'); ring(HOUSE.button, '#f7fbfd');
  g.strokeStyle = 'rgba(20,50,80,0.35)'; g.lineWidth = 1.5;
  for (const r of [HOUSE.r12, HOUSE.r8, HOUSE.r4, HOUSE.button]) {
    g.beginPath(); g.arc(HOUSE.x, HOUSE.y, r, 0, 7); g.stroke();
  }

  // Painted lines.
  g.strokeStyle = 'rgba(31,95,168,0.75)'; g.lineWidth = 3;
  const vline = (x, y0 = SHEET.sideTop, y1 = SHEET.sideBottom) => {
    g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y1); g.stroke();
  };
  vline(SHEET.hogX); vline(SHEET.teeX); vline(SHEET.backX);
  g.strokeStyle = 'rgba(31,95,168,0.45)'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(SHEET.x0 + 8, SHEET.centreY); g.lineTo(SHEET.x1 - 8, SHEET.centreY); g.stroke();
  g.strokeStyle = 'rgba(193,39,45,0.8)'; g.lineWidth = 3;
  g.beginPath(); g.moveTo(SHEET.x0 + 8, SHEET.sideTop); g.lineTo(SHEET.x1 - 8, SHEET.sideTop); g.stroke();
  g.beginPath(); g.moveTo(SHEET.x0 + 8, SHEET.sideBottom); g.lineTo(SHEET.x1 - 8, SHEET.sideBottom); g.stroke();

  // Hack: the foothold the stone is delivered from.
  g.fillStyle = '#28455f'; rr(g, SHEET.hackX - 34, SHEET.centreY - 26, 14, 52, 4); g.fill();
  g.fillStyle = '#f7fbfd'; rr(g, SHEET.hackX - 31, SHEET.centreY - 22, 8, 44, 3); g.fill();

  // Line labels, small and rink-like.
  text(g, 'HOG LINE', SHEET.hogX, SHEET.sideTop - 16, 12, 'rgba(31,95,168,0.8)', 'center');
  text(g, 'TEE LINE', SHEET.teeX, SHEET.sideTop - 16, 12, 'rgba(31,95,168,0.8)', 'center');
  text(g, 'BACK LINE', SHEET.backX, SHEET.sideTop - 16, 12, 'rgba(31,95,168,0.8)', 'center');
  text(g, 'HACK', SHEET.hackX - 6, SHEET.centreY + 48, 12, 'rgba(31,95,168,0.8)', 'center');
  g.restore();
}

function drawTrail(g, state) {
  // Brush trail: two polished streaks where the brooms have worked,
  // fading with age, plus a sparkle of melted ice.
  for (const p of state.trail) {
    const a = Math.max(0, p.life) * 0.85;
    if (a <= 0.01) continue;
    g.strokeStyle = `rgba(255,255,255,${a})`;
    g.lineWidth = 13; g.lineCap = 'round';
    g.beginPath(); g.moveTo(p.x - p.dx * 14, p.y - p.dy * 14); g.lineTo(p.x + p.dx * 14, p.y + p.dy * 14); g.stroke();
    g.strokeStyle = `rgba(90,165,225,${a * 0.85})`;
    g.lineWidth = 6;
    g.beginPath(); g.moveTo(p.x - p.dx * 14, p.y - p.dy * 14); g.lineTo(p.x + p.dx * 14, p.y + p.dy * 14); g.stroke();
  }
  for (const p of state.particles) {
    g.fillStyle = `rgba(255,255,255,${Math.max(0, p.life)})`;
    g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill();
  }
}

function drawStone(g, s, isActive) {
  const team = TEAMS[s.team];
  // Soft shadow, offset like arena light from above-left.
  g.fillStyle = 'rgba(15,45,75,0.30)';
  g.beginPath(); g.ellipse(s.x + 4, s.y + 6, STONE_R, STONE_R * 0.92, 0, 0, 7); g.fill();
  // Granite body.
  const body = g.createRadialGradient(s.x - 6, s.y - 7, 3, s.x, s.y, STONE_R + 2);
  body.addColorStop(0, '#c9d2d9'); body.addColorStop(0.55, '#8d99a3'); body.addColorStop(1, '#5b6771');
  g.fillStyle = body;
  g.beginPath(); g.arc(s.x, s.y, STONE_R, 0, 7); g.fill();
  g.strokeStyle = 'rgba(30,45,60,0.55)'; g.lineWidth = 1.4; g.stroke();
  // Running band highlight.
  g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 2;
  g.beginPath(); g.arc(s.x, s.y, STONE_R - 3.5, Math.PI * 0.9, Math.PI * 1.65); g.stroke();
  // Coloured top and handle, rotating with the stone's spin.
  g.fillStyle = team.handle;
  g.beginPath(); g.arc(s.x, s.y, 9.5, 0, 7); g.fill();
  g.strokeStyle = team.dark; g.lineWidth = 1.2; g.stroke();
  g.save();
  g.translate(s.x, s.y); g.rotate(s.angle);
  g.fillStyle = team.dark; rr(g, -8.5, -2.6, 17, 5.2, 2.6); g.fill();
  g.fillStyle = team.light; rr(g, -8.5, -2.6, 17, 2.2, 1.1); g.fill();
  g.restore();
  if (isActive && speedOf(s) > 5) {
    g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 2; g.setLineDash([5, 5]);
    g.beginPath(); g.arc(s.x, s.y, STONE_R + 5, 0, 7); g.stroke(); g.setLineDash([]);
  }
}

function drawBroom(g, x, y, angle, flip) {
  // A curling brush working just ahead of the stone.
  g.save();
  g.translate(x, y); g.rotate(angle); g.scale(1, flip);
  g.strokeStyle = '#7a4a21'; g.lineWidth = 4; g.lineCap = 'round';
  g.beginPath(); g.moveTo(6, -8); g.lineTo(52, -34); g.stroke();       // handle
  g.fillStyle = '#1f5fa8'; rr(g, -20, -11, 40, 16, 5); g.fill();       // brush head
  g.fillStyle = '#f2b705'; rr(g, -20, 2, 40, 3.5, 1.5); g.fill();      // pad edge
  g.restore();
}

function drawAim(g, state) {
  const speed = 150 + 5 * state.power;
  const { pts, rest } = previewPath(state.aimAngle, speed, state.curl);
  g.fillStyle = '#14406e';
  pts.forEach((p, i) => {
    g.globalAlpha = 0.35 + 0.6 * (i / Math.max(1, pts.length));
    g.beginPath(); g.arc(p.x, p.y, 4.2, 0, 7); g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 1.4; g.stroke();
  });
  g.globalAlpha = 1;
  // Where it would stop on empty ice.
  g.strokeStyle = '#14406e'; g.lineWidth = 3;
  g.beginPath(); g.arc(rest.x, rest.y, STONE_R, 0, 7); g.stroke();
  g.strokeStyle = TEAMS.red.handle;
  g.beginPath(); g.arc(rest.x, rest.y, STONE_R - 5, 0, 7); g.stroke();
  // Delivery stone waiting at the hack.
  drawStone(g, { x: SHEET.hackX, y: SHEET.centreY, team: 'red', angle: state.time * 0.4, vx: 0, vy: 0 }, false);
}

function hammerIcon(g, x, y, color) {
  g.save(); g.translate(x, y); g.rotate(-0.6);
  g.fillStyle = '#a9743a'; rr(g, -2.5, -2, 5, 17, 2); g.fill();
  g.fillStyle = color; rr(g, -10, -11, 20, 10, 3); g.fill();
  g.restore();
}

function drawHud(g, state) {
  // Top broadcast bar: match title, end, hammer, score, stones in hand.
  g.fillStyle = 'rgba(6,20,36,0.92)'; rr(g, 30, 14, 1220, 62, 12); g.fill();
  g.strokeStyle = 'rgba(120,180,230,0.35)'; g.lineWidth = 1.5; g.stroke();
  text(g, 'FROSTLINE CURLING', 52, 45, 25, '#ffffff');
  text(g, state.end > MATCH.ends ? `EXTRA END ${state.end - MATCH.ends}` : `END ${state.end} / ${MATCH.ends}`,
    430, 45, 24, '#bfe0f7', 'center');
  hammerIcon(g, 560, 45, TEAMS[state.hammer].handle);
  text(g, `HAMMER ${TEAMS[state.hammer].name}`, 578, 45, 19, TEAMS[state.hammer].light);
  // Score, big.
  text(g, 'RED', 812, 45, 21, TEAMS.red.light, 'right');
  text(g, `${state.scores.red} — ${state.scores.yellow}`, 898, 45, 34, '#ffffff', 'center');
  text(g, 'YELLOW', 984, 45, 21, TEAMS.yellow.light);
  // Stones still to throw this end, as handle-coloured dots.
  const left = { red: 0, yellow: 0 };
  for (let i = state.throwIndex; i < state.order.length; i++) left[state.order[i]]++;
  if (state.active && !state.active.dead) left[state.active.team] = Math.max(0, left[state.active.team] - 0);
  for (let i = 0; i < MATCH.stonesPerTeam; i++) {
    g.fillStyle = i < left.red ? TEAMS.red.handle : 'rgba(255,255,255,0.16)';
    g.beginPath(); g.arc(1128 + i * 17, 33, 6.5, 0, 7); g.fill();
    g.fillStyle = i < left.yellow ? TEAMS.yellow.handle : 'rgba(255,255,255,0.16)';
    g.beginPath(); g.arc(1128 + i * 17, 57, 6.5, 0, 7); g.fill();
  }
}

function drawBottom(g, state) {
  g.fillStyle = 'rgba(6,20,36,0.92)'; rr(g, 30, 622, 1220, 86, 12); g.fill();
  g.strokeStyle = 'rgba(120,180,230,0.35)'; g.lineWidth = 1.5; g.stroke();

  // Controls reminder.
  text(g, 'Mouse aim · hold & release to throw', 52, 646, 16, '#d7ecfa');
  text(g, 'Q / E curl · hold S or shake mouse to sweep · H help · M mute', 52, 674, 14, '#8fb8d8', 'left', 500);

  // Power meter with curling weight zones.
  const mx = 448, mw = 296, my = 652;
  text(g, 'WEIGHT', mx, 634, 12, '#7fa8c9');
  const zones = [[0, 30, '#3d7ea6', 'GUARD'], [30, 48, '#2e9e6b', 'DRAW'], [48, 72, '#e0a100', 'TAKEOUT'], [72, 100, '#c1272d', 'PEEL']];
  for (const [a, b, color, label] of zones) {
    g.fillStyle = color; g.globalAlpha = 0.35;
    g.fillRect(mx + mw * a / 100, my, mw * (b - a) / 100, 16);
    g.globalAlpha = 1;
    text(g, label, mx + mw * (a + b) / 200, my + 30, 11, '#a9cde8', 'center');
  }
  g.fillStyle = state.mode === 'charge' ? '#ffffff' : 'rgba(255,255,255,0.75)';
  g.fillRect(mx, my, mw * state.power / 100, 16);
  g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 1.5; g.strokeRect(mx, my, mw, 16);
  text(g, `${Math.round(state.power)}`, mx + mw + 14, my + 8, 20, '#ffffff');

  // Curl selector: handle rotation -2..2.
  const cx = 902;
  text(g, 'CURL', cx - 66, 660, 12, '#7fa8c9', 'right');
  for (let i = -2; i <= 2; i++) {
    const x = cx + i * 26;
    g.fillStyle = i === state.curl ? TEAMS.red.handle : 'rgba(255,255,255,0.16)';
    g.beginPath(); g.arc(x, 660, 10, 0, 7); g.fill();
    text(g, i === 0 ? '0' : (i < 0 ? '◀'.repeat(-i) : '▶'.repeat(i)), x, 660, i === 0 ? 12 : 9, '#ffffff', 'center');
  }
  text(g, state.curl === 0 ? 'straight' : state.curl < 0 ? 'bends left' : 'bends right', cx, 688, 12, '#a9cde8', 'center', 500);

  // Per-end score table.
  const tx = 1010, tw = 228, cell = tw / (MATCH.ends + 1);
  text(g, 'END', tx + cell / 2, 638, 11, '#7fa8c9', 'center');
  for (let e = 1; e <= MATCH.ends; e++) text(g, `${e}`, tx + cell * (e + 0.5), 638, 11, '#7fa8c9', 'center');
  const row = (team, y) => {
    g.fillStyle = TEAMS[team].handle;
    g.beginPath(); g.arc(tx + cell / 2, y, 6, 0, 7); g.fill();
    for (let e = 0; e < MATCH.ends; e++) {
      const v = state.endScores[e] ? state.endScores[e][team] : null;
      const current = e === state.end - 1 && state.mode !== 'over';
      if (current) { g.fillStyle = 'rgba(255,255,255,0.14)'; rr(g, tx + cell * (e + 1) + 1, y - 11, cell - 2, 22, 4); g.fill(); }
      text(g, v === null ? '·' : `${v}`, tx + cell * (e + 1.5), y, 15, '#ffffff', 'center');
    }
  };
  row('red', 662); row('yellow', 688);
}

function drawMessage(g, state) {
  if (!state.message) return;
  g.font = `700 21px ${FONT}`;
  const w = g.measureText(state.message).width + 44;
  g.fillStyle = 'rgba(6,20,36,0.85)'; rr(g, W / 2 - w / 2, 116, w, 40, 20); g.fill();
  g.strokeStyle = 'rgba(120,180,230,0.5)'; g.lineWidth = 1.5; g.stroke();
  text(g, state.message, W / 2, 137, 21, '#ffffff', 'center');
  if (state.subMessage) {
    g.font = `600 15px ${FONT}`;
    const sw = g.measureText(state.subMessage).width + 30;
    g.fillStyle = 'rgba(6,20,36,0.72)'; rr(g, W / 2 - sw / 2, 160, sw, 26, 13); g.fill();
    text(g, state.subMessage, W / 2, 174, 15, '#eaf6ff', 'center', 600);
  }
}

function panel(g, x, y, w, h) {
  g.fillStyle = 'rgba(6,20,36,0.90)'; rr(g, x, y, w, h, 18); g.fill();
  g.strokeStyle = 'rgba(120,180,230,0.55)'; g.lineWidth = 2; g.stroke();
}

function drawTitle(g, state) {
  panel(g, 70, 142, 560, 424);
  text(g, 'FROSTLINE', 350, 212, 58, '#ffffff', 'center');
  text(g, 'C U R L I N G', 350, 262, 34, '#7fc4f0', 'center');
  text(g, 'You skip RED against the yellow machine.', 350, 308, 19, '#d7ecfa', 'center', 500);
  const lines = [
    '8 ends · 4 stones each · hammer throws last',
    'Mouse aims, hold & release sets the weight',
    'Q / E turn the handle — the stone curls',
    'Hold S (or shake the mouse) to sweep:',
    'brushing melts the ice, the stone runs farther',
    'Closest to the button scores, one per stone',
  ];
  lines.forEach((l, i) => text(g, l, 350, 348 + i * 27, 17, '#a9cde8', 'center', 500));
  const diff = ['CLUB', 'LEAGUE', 'CHAMPIONSHIP'][state.difficulty - 1];
  text(g, `Difficulty: ${diff}   (T to change)`, 350, 510, 16, TEAMS.yellow.light, 'center');
  const pulse = 0.75 + 0.25 * Math.sin(state.time * 3.2);
  g.globalAlpha = pulse;
  text(g, 'CLICK OR PRESS ENTER TO PLAY', 350, 542, 20, '#ffffff', 'center');
  g.globalAlpha = 1;
}

function drawBanner(g, state) {
  if (!state.banner) return;
  const { title, lines, color } = state.banner;
  const h = 92 + lines.length * 30;
  const cx = W / 2 - 110;
  panel(g, cx - 320, 250, 640, h);
  text(g, title, cx, 250 + 46, 40, color, 'center');
  lines.forEach((l, i) => text(g, l, cx, 250 + 92 + i * 30, 19, '#d7ecfa', 'center', 500));
}

function drawHelp(g) {
  panel(g, 340, 150, 600, 410);
  text(g, 'HOW TO PLAY', W / 2, 196, 34, '#ffffff', 'center');
  const lines = [
    'Aim with the mouse (← → for fine aim).',
    'Hold mouse or SPACE to charge the weight, release to deliver.',
    'Q / E set handle rotation: the stone curls that way,',
    'more as it slows. The dotted line previews the path.',
    'While your stone slides, hold S / SHIFT or shake the mouse',
    'to sweep: less friction, straighter line, brush trail on the ice.',
    'Stones stopping before the hog line are removed.',
    'After 8 stones the closest team scores one point for each',
    'of its stones nearer the button than the best opposing stone.',
    'The team that scores gives up the hammer (last stone).',
    'R restart match · M mute · H close help',
  ];
  lines.forEach((l, i) => text(g, l, W / 2, 240 + i * 28, 17, '#cfe8fa', 'center', 500));
}

export function render(g, state) {
  drawSheet(g);
  // Measuring lines on the scoring screen: button to each counting stone.
  if (state.measure) {
    for (const s of state.measure) {
      g.strokeStyle = TEAMS[s.team].handle; g.lineWidth = 2.5; g.setLineDash([7, 6]);
      g.beginPath(); g.moveTo(HOUSE.x, HOUSE.y); g.lineTo(s.x, s.y); g.stroke(); g.setLineDash([]);
      g.fillStyle = TEAMS[s.team].handle;
      g.beginPath(); g.arc(s.x, s.y, STONE_R + 6, 0, 7); g.globalAlpha = 0.25; g.fill(); g.globalAlpha = 1;
    }
  }
  drawTrail(g, state);
  if ((state.mode === 'aim' || state.mode === 'charge') && state.currentTeam === 'red') drawAim(g, state);
  for (const s of state.stones) if (!s.dead) drawStone(g, s, s === state.active);
  // Sweepers at work ahead of the moving stone.
  if (state.sweeping && state.active && !state.active.dead && speedOf(state.active) > 5) {
    const s = state.active, v = speedOf(s);
    const ux = s.vx / v, uy = s.vy / v, px = -uy, py = ux;
    const wob = Math.sin(state.time * 26) * 7;
    const ang = Math.atan2(uy, ux);
    drawBroom(g, s.x + ux * 34 + px * (20 + wob), s.y + uy * 34 + py * (20 + wob), ang, 1);
    drawBroom(g, s.x + ux * 34 - px * (20 - wob), s.y + uy * 34 - py * (20 - wob), ang, -1);
  }
  drawHud(g, state);
  drawBottom(g, state);
  drawMessage(g, state);
  if (state.mode === 'title') drawTitle(g, state);
  if (state.banner && (state.mode === 'banner' || state.mode === 'over')) drawBanner(g, state);
  if (state.help) drawHelp(g);
  if (state.paused) {
    panel(g, W / 2 - 170, 300, 340, 110);
    text(g, 'PAUSED', W / 2, 342, 36, '#ffffff', 'center');
    text(g, 'P to resume', W / 2, 380, 17, '#a9cde8', 'center', 500);
  }
}
