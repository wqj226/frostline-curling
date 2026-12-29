// Frostline Curling — shared constants for the sheet, physics and teams.
// The whole game is drawn on one 1280x720 canvas, scaled to the window.
// World units are canvas pixels; the sheet is seen from directly above,
// hack on the left, house on the right.

export const W = 1280;
export const H = 720;

// Playing surface (the painted lines, not the boards around them).
export const SHEET = {
  x0: 46, x1: 1234, y0: 104, y1: 606, // ice area including aprons
  sideTop: 152, sideBottom: 558,      // sidelines: centre crossing = out
  centreY: 355,
  hackX: 152,                         // where every stone is delivered from
  hogX: 648,                          // hog line in front of the house
  teeX: 1036,                         // tee line through the button
  backX: 1172,                        // back line behind the house
};

export const HOUSE = { x: 1036, y: 355, r12: 118, r8: 79, r4: 40, button: 13 };
export const STONE_R = 15;

// Ice physics, tuned so a "draw weight" throw feels like the real thing:
// friction is a constant deceleration, curl bends the stone sideways and
// bites harder as the stone slows down, sweeping melts a film of water
// that cuts friction and straightens the line.
export const ICE = {
  friction: 64,          // px/s^2, unswept
  sweptFriction: 49,     // px/s^2 while the brush is working
  curlAccel: 12.5,       // px/s^2 per unit of handle rotation at low speed
  sweptCurlFactor: 0.45, // sweeping mostly kills the curl
  restitution: 0.94,     // granite on granite is lively
  stopSpeed: 5,          // below this a stone is at rest
};

export const MATCH = {
  ends: 8,               // a full match, extra end if tied
  stonesPerTeam: 4,      // per end, so 8 stones an end
};

export const TEAMS = {
  red:    { name: 'RED',    handle: '#d92632', dark: '#8f1420', light: '#ff6b74' },
  yellow: { name: 'YELLOW', handle: '#f2b705', dark: '#9a7200', light: '#ffd94d' },
};

export const other = (team) => (team === 'red' ? 'yellow' : 'red');

// Power meter 0..100 maps to delivery speed. Draw weight to the button
// lands near 38, a firm takeout near 62, full power is a peel.
export const speedForPower = (power) => 150 + 5 * power;
export const powerForSpeed = (speed) => (speed - 150) / 5;

// Speed a stone needs at delivery to stop exactly `dist` px away.
export const drawSpeed = (dist) => Math.sqrt(2 * ICE.friction * Math.max(0, dist));
