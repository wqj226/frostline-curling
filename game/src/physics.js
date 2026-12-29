// Stone physics: sliding friction, curl, sweeping and granite collisions.
// Everything is integrated in small substeps so fast takeouts never tunnel
// through a guard stone.

import { ICE, SHEET, STONE_R } from './config.js';

let nextId = 1;

export function makeStone(team, x, y) {
  return {
    id: nextId++, team, x, y, vx: 0, vy: 0,
    curl: 0,            // handle rotation: -2..2, sign picks the bend
    angle: Math.random() * Math.PI * 2, // handle orientation, spins slowly
    hit: false,         // has touched another stone (hog-line rule)
    dead: false,        // out of play, removed from the sheet
    thrown: false,      // is the stone currently being delivered
  };
}

export const speedOf = (s) => Math.hypot(s.vx, s.vy);
export const isMoving = (s) => !s.dead && speedOf(s) > ICE.stopSpeed;

// Advance every live stone by dt seconds. `sweeping` says whether the brush
// is working on the thrown stone right now. Returns collision events
// ({x, y, impact}) so the caller can play clacks and spray ice chips.
export function stepPhysics(stones, dt, sweeping) {
  const events = [];
  const sub = 4;
  const h = dt / sub;
  for (let i = 0; i < sub; i++) {
    for (const s of stones) {
      if (s.dead) continue;
      const v = speedOf(s);
      if (v <= 0) continue;
      const swept = sweeping && s.thrown;
      const friction = swept ? ICE.sweptFriction : ICE.friction;

      // Curl: lateral acceleration, stronger as the stone slows.
      if (s.curl !== 0) {
        const bite = 0.35 + 0.65 * Math.max(0, 1 - v / 650);
        const a = s.curl * ICE.curlAccel * bite * (swept ? ICE.sweptCurlFactor : 1);
        s.vx += (-s.vy / v) * a * h;   // right of travel for positive curl
        s.vy += (s.vx / v) * a * h;
      }
      // Friction opposes travel and can stop the stone dead.
      const nv = Math.max(0, v - friction * h);
      if (nv === 0) { s.vx = 0; s.vy = 0; }
      else { s.vx *= nv / v; s.vy *= nv / v; }

      s.x += s.vx * h;
      s.y += s.vy * h;
      s.angle += s.curl * 0.55 * h * Math.min(1, v / 200);

      // Out of play: centre over a sideline, or fully past the back line.
      if (s.y < SHEET.sideTop || s.y > SHEET.sideBottom ||
          s.x - STONE_R > SHEET.backX || s.x < SHEET.x0 - 10) {
        s.dead = true; s.vx = 0; s.vy = 0;
      }
    }
    // Pairwise elastic collisions, equal mass.
    for (let a = 0; a < stones.length; a++) {
      for (let b = a + 1; b < stones.length; b++) {
        const p = stones[a], q = stones[b];
        if (p.dead || q.dead) continue;
        const dx = q.x - p.x, dy = q.y - p.y;
        const d2 = dx * dx + dy * dy, min = STONE_R * 2;
        if (d2 >= min * min || d2 === 0) continue;
        const d = Math.sqrt(d2), nx = dx / d, ny = dy / d;
        const overlap = (min - d) / 2;
        p.x -= nx * overlap; p.y -= ny * overlap;
        q.x += nx * overlap; q.y += ny * overlap;
        const rvn = (q.vx - p.vx) * nx + (q.vy - p.vy) * ny;
        if (rvn < 0) {
          const impulse = -(1 + ICE.restitution) / 2 * rvn;
          p.vx -= impulse * nx; p.vy -= impulse * ny;
          q.vx += impulse * nx; q.vy += impulse * ny;
          // A struck stone takes on a little of the striker's rotation.
          q.curl = p.curl * 0.4; p.curl *= 0.6;
          p.hit = true; q.hit = true;
          if (-rvn > 25) events.push({ x: (p.x + q.x) / 2, y: (p.y + q.y) / 2, impact: -rvn });
        }
      }
    }
  }
  return events;
}

// Dry-run a delivery (no collisions) for the dotted aim preview: where the
// stone would travel and stop on empty ice.
export function previewPath(angle, speed, curl) {
  const pts = [];
  let x = SHEET.hackX, y = SHEET.centreY;
  let vx = Math.cos(angle) * speed, vy = Math.sin(angle) * speed;
  const h = 1 / 30;
  for (let t = 0; t < 14; t += h) {
    const v = Math.hypot(vx, vy);
    if (v < ICE.stopSpeed) break;
    const bite = 0.35 + 0.65 * Math.max(0, 1 - v / 650);
    const a = curl * ICE.curlAccel * bite;
    vx += (-vy / v) * a * h;
    vy += (vx / v) * a * h;
    const nv = Math.max(0, v - ICE.friction * h);
    vx *= nv / v; vy *= nv / v;
    x += vx * h; y += vy * h;
    if (pts.length === 0 || Math.hypot(x - pts[pts.length - 1].x, y - pts[pts.length - 1].y) > 26) {
      pts.push({ x, y });
    }
    if (y < SHEET.sideTop || y > SHEET.sideBottom || x - STONE_R > SHEET.backX) break;
  }
  return { pts, rest: { x, y } };
}
