// Screenshot scenes (?shot=cover|aim|score|title): real game states with a
// hand-placed end in progress, frozen mid-action, so screenshots show the
// sheet, house, both teams, a brush trail, and end/hammer/score at once.
// They use exactly the same state and renderer as live play.

import { SHEET } from './config.js';
import { makeStone } from './physics.js';

function place(state, team, x, y, angle = 0.6) {
  const s = makeStone(team, x, y);
  s.angle = angle;
  state.stones.push(s);
  return s;
}

// A polished brush trail curving up the sheet behind the active stone.
function layTrail(state, fromX, fromY, toX, toY, bend) {
  for (let i = 0; i <= 42; i++) {
    const t = i / 42;
    const x = fromX + (toX - fromX) * t;
    const y = fromY + (toY - fromY) * t + Math.sin(t * Math.PI) * bend;
    state.trail.push({ x, y, dx: 0.94, dy: 0.34, life: 0.25 + 0.75 * t });
  }
  for (let i = 0; i < 26; i++) {
    const t = Math.random();
    state.particles.push({
      x: toX - t * 150 + (Math.random() * 44 - 22),
      y: toY - t * 40 + (Math.random() * 44 - 22),
      vx: 0, vy: 0, r: 1 + Math.random() * 2.2, life: 0.35 + Math.random() * 0.6,
    });
  }
}

function base(state) {
  state.stones = []; state.trail = []; state.particles = [];
  state.measure = null; state.banner = null; state.active = null;
  state.sweeping = false; state.help = false; state.paused = false;
}

export function setupShot(state, name) {
  base(state);
  if (name === 'cover') {
    // End 5, red sweeping a draw in for shot stone, guards up, house busy.
    state.mode = 'moving';
    state.end = 5; state.hammer = 'red';
    state.scores = { red: 4, yellow: 3 };
    state.endScores = [
      { red: 2, yellow: 0 }, { red: 0, yellow: 1 },
      { red: 1, yellow: 0 }, { red: 1, yellow: 2 },
    ];
    state.throwIndex = 5;
    place(state, 'yellow', 1018, 338, 0.4);   // yellow shot stone, near button
    place(state, 'red', 1072, 392, 2.1);      // red counting second
    place(state, 'yellow', 1108, 316, 1.2);   // yellow back of the house
    place(state, 'red', 968, 418, 2.8);       // red front of the house
    place(state, 'yellow', 884, 296, 0.9);    // yellow centre guard
    place(state, 'red', 912, 428, 1.7);       // red corner guard
    const active = place(state, 'red', 768, 318, 0.5);
    active.vx = 238; active.vy = 26; active.thrown = true; active.curl = 1;
    state.active = active;
    state.sweeping = true;
    state.power = 41; state.curl = 1;
    layTrail(state, 300, 372, 742, 322, -34);
    state.message = 'SWEEP! Red draws in for shot stone';
    state.subMessage = 'End 5 · red has the hammer · yellow counting one';
  } else if (name === 'aim') {
    // Aiming the draw around a guard: dotted preview, weight charged.
    state.mode = 'charge';
    state.end = 2; state.hammer = 'yellow';
    state.scores = { red: 2, yellow: 0 };
    state.endScores = [{ red: 2, yellow: 0 }];
    state.throwIndex = 4;
    place(state, 'yellow', 1024, 366, 0.3);
    place(state, 'red', 968, 404, 1.9);
    place(state, 'yellow', 1102, 398, 0.2);
    place(state, 'red', 1086, 330, 2.4);
    place(state, 'yellow', 872, 338, 1.1);    // centre guard to curl around
    state.aimAngle = Math.atan2(330 - SHEET.centreY, 1036 - SHEET.hackX);
    state.power = 40; state.curl = 1;
    state.message = 'Aim the draw — curl around the guard';
    state.subMessage = 'Hold to charge the weight, release to deliver';
  } else if (name === 'score') {
    // End just scored: measuring lines to the counting stones, banner up.
    state.mode = 'banner';
    state.end = 6; state.hammer = 'yellow';
    state.scores = { red: 6, yellow: 4 };
    state.endScores = [
      { red: 2, yellow: 0 }, { red: 0, yellow: 1 }, { red: 1, yellow: 0 },
      { red: 1, yellow: 2 }, { red: 0, yellow: 1 }, { red: 2, yellow: 0 },
    ];
    state.throwIndex = 8;
    const a = place(state, 'red', 1022, 342, 0.8);
    const b = place(state, 'red', 1068, 384, 2.2);
    place(state, 'yellow', 1106, 322, 1.4);
    place(state, 'yellow', 952, 402, 2.9);
    place(state, 'red', 898, 300, 0.5);
    state.measure = [a, b];
    state.banner = {
      title: 'RED SCORES 2',
      color: '#ff6b74',
      lines: ['End 6 complete — red 6, yellow 4', 'Yellow takes the hammer into end 7'],
    };
    state.message = '';
    state.subMessage = '';
  } else { // title
    state.mode = 'title';
    state.end = 1; state.hammer = 'yellow';
    state.scores = { red: 0, yellow: 0 };
    state.endScores = [];
    state.throwIndex = 0;
    place(state, 'red', 1016, 336, 0.7);
    place(state, 'yellow', 1078, 390, 2.0);
    place(state, 'yellow', 888, 312, 1.3);
    place(state, 'red', 940, 424, 2.6);
    layTrail(state, 420, 388, 820, 330, -26);
    state.message = '';
    state.subMessage = '';
  }
  state.order = state.hammer === 'red'
    ? ['yellow', 'red', 'yellow', 'red', 'yellow', 'red', 'yellow', 'red']
    : ['red', 'yellow', 'red', 'yellow', 'red', 'yellow', 'red', 'yellow'];
  state.currentTeam = state.order[Math.min(state.throwIndex, 7)];
  state.time = 2.4; // a flattering frozen instant for pulses and brooms
}
