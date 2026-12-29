// Frostline Curling — game flow: match, ends, hammer, turns, input.
// You skip the red stones; the yellow skip (ai.js) answers. Eight ends,
// four stones each per end, hammer throws last and changes hands on a
// score. Everything runs offline from these static files.

import { W, H, SHEET, HOUSE, STONE_R, MATCH, TEAMS, other, speedForPower } from './config.js';
import { makeStone, stepPhysics, speedOf, isMoving } from './physics.js';
import { planThrow } from './ai.js';
import { GameAudio } from './audio.js';
import { render } from './render.js';
import { setupShot } from './scenes.js';

const canvas = document.getElementById('game');
const g = canvas.getContext('2d');
const status = document.getElementById('status');
const audio = new GameAudio();

const state = {
  mode: 'title', time: 0, paused: false, help: false,
  end: 1, hammer: 'yellow', order: [], throwIndex: 0, currentTeam: 'red',
  scores: { red: 0, yellow: 0 }, endScores: [],
  stones: [], active: null, trail: [], particles: [], measure: null,
  aimAngle: 0, power: 38, chargeDir: 1, curl: 1, sweeping: false,
  message: '', subMessage: '', banner: null, difficulty: 2,
  aiTimer: 0, bannerTimer: 0, shot: null,
};
const keys = new Set();
const mouse = { x: 900, y: 355, down: false, shake: 0, lastX: 0, lastY: 0, lastT: 0 };

function say(message, sub = '') {
  state.message = message;
  state.subMessage = sub;
  status.textContent = sub ? `${message}. ${sub}` : message;
}

function buildOrder() {
  const first = other(state.hammer);
  state.order = Array.from({ length: MATCH.stonesPerTeam * 2 },
    (_, i) => (i % 2 === 0 ? first : state.hammer));
}

function newMatch() {
  state.end = 1;
  state.hammer = 'yellow'; // red throws first, yellow has last stone
  state.scores = { red: 0, yellow: 0 };
  state.endScores = [];
  startEnd();
}

function startEnd() {
  state.stones = []; state.trail = []; state.particles = [];
  state.active = null; state.measure = null; state.banner = null;
  state.throwIndex = 0;
  buildOrder();
  nextTurn();
}

function nextTurn() {
  state.active = null;
  state.sweeping = false;
  if (state.throwIndex >= state.order.length) return scoreEnd();
  state.currentTeam = state.order[state.throwIndex];
  const left = MATCH.stonesPerTeam - Math.floor(state.throwIndex / 2);
  if (state.currentTeam === 'red') {
    state.mode = 'aim';
    state.power = 38;
    say(left === 1 && state.hammer === 'red' ? 'Your hammer stone — make it count' : 'Your stone, skip',
      'Mouse aims · hold & release throws · Q/E curl');
  } else {
    state.mode = 'ai';
    state.aiTimer = 1.15;
    say('Yellow to play', left === 1 && state.hammer === 'yellow' ? 'Yellow has the hammer' : '');
  }
}

function deliver(team, angle, speed, curl) {
  const s = makeStone(team, SHEET.hackX, SHEET.centreY);
  s.vx = Math.cos(angle) * speed;
  s.vy = Math.sin(angle) * speed;
  s.curl = curl;
  s.thrown = true;
  s.angle = angle;
  state.stones.push(s);
  state.active = s;
  state.trail = [];
  state.mode = 'moving';
  audio.release();
}

function resolveThrow() {
  const s = state.active;
  if (s && !s.dead) {
    // Hog-line rule: a stone that stops short without touching another
    // stone is removed from play.
    if (!s.hit && s.x < SHEET.hogX) {
      s.dead = true;
      say('Hogged! Stone removed', 'It stopped before the hog line');
    }
    s.thrown = false;
  }
  state.stones = state.stones.filter((st) => !st.dead);
  state.active = null;
  state.sweeping = false;
  state.throwIndex++;
  if (state.throwIndex >= state.order.length) scoreEnd();
  else nextTurn();
}

const distToButton = (s) => Math.hypot(s.x - HOUSE.x, s.y - HOUSE.y);

function scoreEnd() {
  const inHouse = state.stones.filter((s) => !s.dead && distToButton(s) <= HOUSE.r12 + STONE_R)
    .sort((a, b) => distToButton(a) - distToButton(b));
  let scorer = null, points = 0;
  if (inHouse.length) {
    scorer = inHouse[0].team;
    const bestOther = inHouse.find((s) => s.team !== scorer);
    const limit = bestOther ? distToButton(bestOther) : Infinity;
    points = inHouse.filter((s) => s.team === scorer && distToButton(s) < limit).length;
    state.measure = inHouse.filter((s) => s.team === scorer && distToButton(s) < limit);
  }
  if (scorer) state.scores[scorer] += points;
  state.endScores[state.end - 1] = {
    red: scorer === 'red' ? points : 0,
    yellow: scorer === 'yellow' ? points : 0,
  };
  const matchOver = state.end >= MATCH.ends && state.scores.red !== state.scores.yellow;
  const nextHammer = scorer ? other(scorer) : state.hammer; // blank end: hammer stays

  if (matchOver) {
    const winner = state.scores.red > state.scores.yellow ? 'red' : 'yellow';
    state.mode = 'over';
    state.banner = {
      title: winner === 'red' ? 'RED WINS THE MATCH' : 'YELLOW WINS THE MATCH',
      color: TEAMS[winner].light,
      lines: [
        `Final score — red ${state.scores.red}, yellow ${state.scores.yellow}`,
        winner === 'red' ? 'The house is yours, skip.' : 'The machine takes this one. Run it back?',
        'Click or press ENTER for a rematch',
      ],
    };
    say(state.banner.title, state.banner.lines[0]);
    if (winner === 'red') audio.winFanfare(); else audio.scoreChime(1);
    return;
  }
  state.mode = 'banner';
  state.bannerTimer = 3.6;
  const extra = state.end >= MATCH.ends;
  state.banner = {
    title: scorer ? `${TEAMS[scorer].name} SCORES ${points}` : 'BLANK END',
    color: scorer ? TEAMS[scorer].light : '#bfe0f7',
    lines: [
      `End ${state.end} complete — red ${state.scores.red}, yellow ${state.scores.yellow}`,
      extra ? 'Tied after 8 — extra end, winner takes the match'
        : `${TEAMS[nextHammer].name} takes the hammer into end ${state.end + 1}`,
    ],
  };
  say(state.banner.title, state.banner.lines[0]);
  if (scorer) audio.scoreChime(points);
  state.pendingHammer = nextHammer;
}

function advanceEnd() {
  state.hammer = state.pendingHammer ?? state.hammer;
  state.end++;
  startEnd();
}

// ---- input ---------------------------------------------------------------

function toWorld(e) {
  const r = canvas.getBoundingClientRect();
  const scale = Math.min(r.width / W, r.height / H);
  const ox = (r.width - W * scale) / 2, oy = (r.height - H * scale) / 2;
  return { x: (e.clientX - r.left - ox) / scale, y: (e.clientY - r.top - oy) / scale };
}

canvas.addEventListener('pointermove', (e) => {
  const p = toWorld(e);
  const now = performance.now();
  const dt = Math.max(1, now - mouse.lastT);
  const shakeSpeed = Math.hypot(p.x - mouse.lastX, p.y - mouse.lastY) / dt * 1000;
  mouse.shake = Math.max(mouse.shake * 0.6, shakeSpeed);
  mouse.lastX = p.x; mouse.lastY = p.y; mouse.lastT = now;
  mouse.x = p.x; mouse.y = p.y;
  if (state.mode === 'aim' || state.mode === 'charge') {
    const dx = p.x - SHEET.hackX, dy = p.y - SHEET.centreY;
    if (dx > 30) state.aimAngle = Math.max(-0.32, Math.min(0.32, Math.atan2(dy, dx)));
  }
});

canvas.addEventListener('pointerdown', (e) => {
  audio.unlock();
  mouse.down = true;
  canvas.setPointerCapture(e.pointerId);
  if (state.mode === 'title') { audio.click(); newMatch(); return; }
  if (state.mode === 'over') { audio.click(); newMatch(); return; }
  if (state.mode === 'banner') { advanceEnd(); return; }
  if (state.mode === 'aim' && state.currentTeam === 'red') {
    state.mode = 'charge';
    state.power = 0; state.chargeDir = 1;
  }
});

canvas.addEventListener('pointerup', () => {
  mouse.down = false;
  if (state.mode === 'charge' && state.currentTeam === 'red') {
    deliver('red', state.aimAngle, speedForPower(state.power), state.curl);
    say('Stone away!', 'Hold S or shake the mouse to sweep');
  }
});

window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if ([' ', 'arrowleft', 'arrowright', 'arrowup', 'arrowdown'].includes(k)) e.preventDefault();
  if (e.repeat) return;
  keys.add(k);
  audio.unlock();
  if (k === 'm') { audio.muted = !audio.muted; say(audio.muted ? 'Sound off' : 'Sound on'); }
  if (k === 'h') state.help = !state.help;
  if (k === 'p' && state.mode !== 'title') state.paused = !state.paused;
  if (k === 't' && state.mode === 'title') {
    state.difficulty = state.difficulty % 3 + 1;
    audio.click();
  }
  if (k === 'r' && state.mode !== 'title') { newMatch(); say('New match', 'Red throws first, yellow has the hammer'); }
  if (k === 'q') state.curl = Math.max(-2, state.curl - 1);
  if (k === 'e') state.curl = Math.min(2, state.curl + 1);
  if (k === 'arrowleft') state.aimAngle = Math.max(-0.32, state.aimAngle - 0.004);
  if (k === 'arrowright') state.aimAngle = Math.min(0.32, state.aimAngle + 0.004);
  if (k === 'enter') {
    if (state.mode === 'title' || state.mode === 'over') newMatch();
    else if (state.mode === 'banner') advanceEnd();
  }
  if (k === ' ' && state.mode === 'aim' && state.currentTeam === 'red') {
    state.mode = 'charge'; state.power = 0; state.chargeDir = 1;
  }
});

window.addEventListener('keyup', (e) => {
  const k = e.key.toLowerCase();
  keys.delete(k);
  if (k === ' ' && state.mode === 'charge' && state.currentTeam === 'red') {
    deliver('red', state.aimAngle, speedForPower(state.power), state.curl);
    say('Stone away!', 'Hold S or shake the mouse to sweep');
  }
});

// ---- update --------------------------------------------------------------

let swishTimer = 0;

function update(dt) {
  state.time += dt;
  mouse.shake *= Math.pow(0.02, dt); // shake decays fast, must keep brushing
  for (const p of state.trail) p.life -= dt * 0.22;
  state.trail = state.trail.filter((p) => p.life > 0);
  for (const p of state.particles) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt * 1.4;
  }
  state.particles = state.particles.filter((p) => p.life > 0);

  if (state.mode === 'charge') {
    state.power += state.chargeDir * dt * 62;
    if (state.power >= 100) { state.power = 100; state.chargeDir = -1; }
    if (state.power <= 0) { state.power = 0; state.chargeDir = 1; }
  }

  if (state.mode === 'ai') {
    state.aiTimer -= dt;
    if (state.aiTimer <= 0) {
      const left = MATCH.stonesPerTeam - Math.floor(state.throwIndex / 2);
      const plan = planThrow(state.stones, left, state.difficulty);
      state.curl = plan.curl;
      deliver('yellow', plan.angle, plan.speed, plan.curl);
      say(plan.call, 'Yellow stone sliding…');
    }
  }

  if (state.mode === 'banner') {
    state.bannerTimer -= dt;
    if (state.bannerTimer <= 0) advanceEnd();
  }

  if (state.mode === 'moving') {
    const active = state.active;
    const playerSweep = active && active.team === 'red' &&
      (keys.has('s') || keys.has('shift') || mouse.shake > 900);
    // The yellow sweepers work when their stone is dying short of the house.
    const aiSweep = active && active.team === 'yellow' && !active.hit &&
      speedOf(active) > 30 && speedOf(active) < 190 && active.x < HOUSE.x - 60;
    state.sweeping = Boolean(playerSweep || aiSweep) && active && !active.dead && speedOf(active) > 5;

    const events = stepPhysics(state.stones, dt, state.sweeping);
    for (const ev of events) {
      audio.clack(ev.impact);
      for (let i = 0; i < 8; i++) {
        const a = Math.random() * Math.PI * 2, v = 30 + Math.random() * 90;
        state.particles.push({ x: ev.x, y: ev.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 1.4, life: 0.7 });
      }
    }
    if (state.sweeping && active && !active.dead) {
      const v = speedOf(active);
      const ux = active.vx / v, uy = active.vy / v;
      state.trail.push({
        x: active.x + ux * 30, y: active.y + uy * 30,
        dx: -uy, dy: ux, life: 1,
      });
      if (state.trail.length > 220) state.trail.shift();
      swishTimer -= dt;
      if (swishTimer <= 0) { audio.sweepSwish(); swishTimer = 0.22; }
      if (Math.random() < 0.7) {
        state.particles.push({
          x: active.x + ux * 34 + (Math.random() * 36 - 18),
          y: active.y + uy * 34 + (Math.random() * 36 - 18),
          vx: ux * 40, vy: uy * 40, r: 1 + Math.random() * 1.8, life: 0.55,
        });
      }
    }
    audio.setRumble(active && !active.dead ? speedOf(active) : 0, state.sweeping);
    if (!state.stones.some(isMoving)) {
      audio.setRumble(0, false);
      resolveThrow();
    }
  } else {
    audio.setRumble(0, false);
  }
}

// ---- boot / main loop ------------------------------------------------------

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
}
window.addEventListener('resize', resize);
resize();

const shot = new URLSearchParams(location.search).get('shot');
if (shot) {
  state.shot = shot;
  setupShot(state, shot);
} else {
  buildOrder();
  say('', '');
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!state.paused && !state.shot) update(dt);
  const scale = Math.min(canvas.width / W, canvas.height / H);
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = '#081627';
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.setTransform(scale, 0, 0, scale,
    (canvas.width - W * scale) / 2, (canvas.height - H * scale) / 2);
  render(g, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
