// The yellow skip: reads the house, picks a shot — draw, guard, freeze or
// takeout — then delivers it with human-sized error that shrinks as the
// difficulty rises. It aims off for its own curl, like a real player.

import { HOUSE, SHEET, STONE_R, drawSpeed } from './config.js';

const distToButton = (s) => Math.hypot(s.x - HOUSE.x, s.y - HOUSE.y);
const inHouse = (s) => !s.dead && distToButton(s) <= HOUSE.r12 + STONE_R;

// Standard-normal sample (Box–Muller) for delivery error.
function gauss() {
  let u = 0, v = 0;
  while (!u) u = Math.random();
  while (!v) v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

// Decide the shot and return { angle, speed, curl, call } for delivery
// from the hack. `stonesLeft` counts this stone; `difficulty` is 1..3.
export function planThrow(stones, stonesLeft, difficulty) {
  const live = stones.filter((s) => !s.dead);
  const mine = live.filter((s) => s.team === 'yellow' && inHouse(s))
    .sort((a, b) => distToButton(a) - distToButton(b));
  const theirs = live.filter((s) => s.team === 'red' && inHouse(s))
    .sort((a, b) => distToButton(a) - distToButton(b));
  const guards = live.filter((s) => s.x > SHEET.hogX && s.x < HOUSE.x - HOUSE.r12 &&
    Math.abs(s.y - SHEET.centreY) < 90);

  let target, speed, call;
  const iAmShot = mine.length && (!theirs.length || distToButton(mine[0]) < distToButton(theirs[0]));

  if (theirs.length && !iAmShot && Math.random() < 0.72) {
    // Takeout: hit the red shot stone full enough to roll it out.
    const victim = theirs[0];
    target = { x: victim.x, y: victim.y };
    speed = drawSpeed(target.x - SHEET.hackX) + 150 + Math.random() * 60;
    call = 'Yellow calls the takeout';
  } else if (iAmShot && stonesLeft === 1) {
    // Sitting shot with the last stone: guard the house.
    target = { x: HOUSE.x - HOUSE.r12 - 70 - Math.random() * 40, y: SHEET.centreY + (Math.random() * 60 - 30) };
    speed = drawSpeed(Math.hypot(target.x - SHEET.hackX, target.y - SHEET.centreY));
    call = 'Yellow guards the house';
  } else if (theirs.length && iAmShot) {
    // Already counting: draw a second one in beside it.
    const side = mine[0].y <= SHEET.centreY ? 1 : -1;
    target = { x: HOUSE.x - 18 + Math.random() * 30, y: SHEET.centreY + side * (34 + Math.random() * 26) };
    speed = drawSpeed(Math.hypot(target.x - SHEET.hackX, target.y - SHEET.centreY));
    call = 'Yellow draws for two';
  } else if (guards.length && Math.random() < 0.5) {
    // Curl around the guard into the house.
    const g = guards[0];
    const side = g.y <= SHEET.centreY ? 1 : -1;
    target = { x: HOUSE.x - 26, y: SHEET.centreY + side * 30 };
    speed = drawSpeed(Math.hypot(target.x - SHEET.hackX, target.y - SHEET.centreY)) + 12;
    call = 'Yellow curls around the guard';
  } else {
    // Open house: draw to the button, a touch to one side.
    target = { x: HOUSE.x - 12 + Math.random() * 26, y: SHEET.centreY + (Math.random() * 56 - 28) };
    speed = drawSpeed(Math.hypot(target.x - SHEET.hackX, target.y - SHEET.centreY));
    call = 'Yellow draws to the button';
  }

  // Pick a handle and aim off against the curl it will produce.
  const curl = Math.random() < 0.5 ? -1 : 1;
  const dx = target.x - SHEET.hackX, dy = target.y - SHEET.centreY;
  const dist = Math.hypot(dx, dy);
  const curlDrift = curl * 60 * Math.min(1, dist / 880); // expected sideways bend, px
  const aimY = target.y - curlDrift;

  const err = [0, 0.017, 0.0105, 0.0058][difficulty];       // radians of aim error
  const wErr = [0, 0.045, 0.028, 0.016][difficulty];        // fractional weight error
  const angle = Math.atan2(aimY - SHEET.centreY, dx) + gauss() * err;
  return { angle, speed: speed * (1 + gauss() * wErr), curl, call };
}
