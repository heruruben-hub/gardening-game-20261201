// Kebun Mentari — the shell: canvas setup, the game loop, input wiring,
// screenshot staging, and the self-test hook (?selftest=1).

import { BEST_KEY, FIELD } from './config.js';
import { handleClick, handleKey } from './input.js';
import { render } from './render.js';
import { stageShot } from './shots.js';
import { playSound } from './sound.js';
import { createWorld, grade, resetWorld } from './world.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') ?? '1') || 1;
const shot = params.get('shot');
const selftest = params.get('selftest') === '1';

const world = createWorld(seed);
try {
  world.best = Number(window.localStorage.getItem(BEST_KEY) ?? '0') || 0;
} catch {
  world.best = 0;
}

/** Mouse position in logical coordinates, or null when off the canvas. */
let mouse = null;
/** Fixed mouse for staged screenshots. */
let stagedMouse = null;

function fitCanvas() {
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  canvas.width = FIELD.width;
  canvas.height = FIELD.height;
  canvas.style.width = `${Math.floor(FIELD.width * scale)}px`;
  canvas.style.height = `${Math.floor(FIELD.height * scale)}px`;
}

function toLogical(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * FIELD.width,
    y: ((event.clientY - rect.top) / rect.height) * FIELD.height,
  };
}

const hooks = {
  start() {
    world.screen = 'play';
    world.message = 'Selamat berkebun! Tanam benih, siram, dan panen sebelum musim berakhir.';
    world.messageUntil = performance.now() + 4000;
  },
  restart() {
    resetWorld(world, seed);
    world.best = Number(window.localStorage.getItem(BEST_KEY) ?? '0') || 0;
    world.screen = 'play';
  },
  toggleMute() {
    world.muted = !world.muted;
  },
};

function saveBest() {
  const score = world.coins + world.earned;
  if (score > world.best) {
    world.best = score;
    try {
      window.localStorage.setItem(BEST_KEY, String(score));
    } catch {
      // Private mode: the score just does not persist.
    }
  }
}

canvas.addEventListener('mousemove', (event) => {
  mouse = toLogical(event);
});
canvas.addEventListener('mouseleave', () => {
  mouse = null;
});
canvas.addEventListener('click', (event) => {
  const at = toLogical(event);
  const sound = handleClick(world, at.x, at.y, performance.now(), hooks);
  if (sound) playSound(sound, world.muted);
  if (world.screen === 'over') {
    world.grade = grade(world);
    saveBest();
  }
});
window.addEventListener('keydown', (event) => {
  if (event.repeat) return;
  const before = world.screen;
  const sound = handleKey(world, event.key, performance.now(), hooks);
  if (sound) playSound(sound, world.muted);
  if (event.key === ' ' || event.key === 'Enter') event.preventDefault();
  if (world.screen === 'over' && before !== 'over') {
    world.grade = grade(world);
    saveBest();
  }
});
window.addEventListener('resize', fitCanvas);
fitCanvas();

// Staged screenshots: a real game state, rendered by the game's own code.
if (shot) {
  const staged = stageShot(shot, world, performance.now());
  stagedMouse = staged.mouse;
  if (world.screen === 'over') world.grade = grade(world);
}

// The self-test plays a short scripted game (plant, water, end days, harvest,
// sell) and reports PASS/FAIL in the document title for headless checking.
function runSelfTest() {
  const results = [];
  const check = (name, ok) => results.push(`${name}:${ok ? 'ok' : 'FAIL'}`);
  try {
    hooks.start();
    check('start', world.screen === 'play');
    const before = world.seeds.wortel;
    world.tool = 'plant';
    world.selectedSeed = 'wortel';
    handleClick(world, 300, 200, performance.now(), hooks);
    check('plant', world.plots[0].crop === 'wortel' && world.seeds.wortel === before - 1);
    world.tool = 'water';
    const waterBefore = world.water;
    handleClick(world, 300, 200, performance.now(), hooks);
    check('water', world.water === waterBefore - 20 && world.plots[0].moisture > 40);
    const dayBefore = world.day;
    handleKey(world, ' ', performance.now(), hooks);
    check('endday', world.day === dayBefore + 1);
    world.plots[0].growth = 2;
    world.tool = 'harvest';
    handleClick(world, 300, 200, performance.now(), hooks);
    check('harvest', world.harvest.wortel === 1 && world.plots[0].crop === null);
    const coinsBefore = world.coins;
    handleClick(world, 1178, 419, performance.now(), hooks); // Jual Panen button
    check('sell', world.coins === coinsBefore + 8 && world.harvest.wortel === 0);
    for (let i = 0; i < 27; i += 1) handleKey(world, ' ', performance.now(), hooks);
    check('gameover', world.screen === 'over');
    world.grade = grade(world);
    check('grade', typeof world.grade.letter === 'string');
  } catch (err) {
    results.push(`error:${String(err.message)}`);
  }
  document.title = `SELFTEST ${results.every((r) => !r.includes('FAIL') && !r.startsWith('error')) ? 'PASS' : 'FAIL'} | ${results.join(' ')}`;
  const node = document.createElement('p');
  node.id = 'selftest';
  node.textContent = document.title;
  document.body.appendChild(node);
}

let last = performance.now();
function frame(now) {
  const t = now / 1000;
  if (world.message && now > world.messageUntil) world.message = '';
  render(ctx, world, t, stagedMouse ?? mouse);
  if (world.screen === 'play') {
    const ready = world.plots.filter((p) => p.crop && p.growth >= 2).length;
    status.textContent = `Hari ${world.day} dari 28. ${ready} tanaman hampir siap. Koin: ${world.coins}.`;
  }
  requestAnimationFrame(frame);
  last = now;
}
void last;

if (selftest) runSelfTest();
requestAnimationFrame(frame);
