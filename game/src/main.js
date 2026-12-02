// Entry point: fixed-timestep simulation loop, instant restart, attract mode, and shot runner.

import { createAudioEngine } from './audio.js';
import { updatePlayerAndCombat } from './combat.js';
import { ARENA, HEIGHT, WIDTH } from './constants.js';
import { createWorld } from './entities.js';
import { createInputController } from './input.js';
import { createRng } from './random.js';
import { renderWorld } from './renderer.js';
import { setupShotScene } from './shots.js';
import { startWave, updateEnemies } from './waves.js';

const STORAGE_KEY = 'parrywell_high_score_v1';

function loadHighScore() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? Math.max(0, parseInt(raw, 10) || 0) : 0;
  } catch {
    return 0;
  }
}

function saveHighScore(score) {
  try {
    window.localStorage.setItem(STORAGE_KEY, String(score));
  } catch {
    // Ignore storage errors in sandboxed iframes
  }
}

const canvas = document.getElementById('arena');
const ctx = canvas.getContext('2d');
canvas.width = WIDTH;
canvas.height = HEIGHT;

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = parseInt(params.get('seed') || '1', 10) || 1;

const input = createInputController(canvas);
const audio = createAudioEngine();
let rng = createRng(seedParam);
let highScore = loadHighScore();
let world = createWorld(highScore);

function startNewRun() {
  rng = createRng(Date.now() & 0xfffffff);
  world = createWorld(highScore);
  world.mode = 'playing';
  input.clearTransient();
  startWave(world, rng, audio);
}

function stepSimulation(dt) {
  world.time += dt;
  input.tickBuffers(dt);

  if (input.consumeMute()) {
    audio.toggleMute();
  }

  if (world.mode === 'title') {
    // Gentle attract-mode orbit behind title card
    for (const e of world.enemies) {
      e.spinAngle += dt * 1.1;
      const a = Math.atan2(e.y - ARENA.cy, e.x - ARENA.cx) + dt * 0.35;
      const dist = Math.hypot(e.x - ARENA.cx, e.y - ARENA.cy);
      e.x = ARENA.cx + Math.cos(a) * dist;
      e.y = ARENA.cy + Math.sin(a) * dist;
      e.angle = Math.atan2(ARENA.cy - e.y, ARENA.cx - e.x);
    }
    if (input.consumeStart()) {
      startNewRun();
    }
    return;
  }

  if (world.mode === 'gameover') {
    if (world.score > highScore) {
      highScore = world.score;
      saveHighScore(highScore);
    }
    if (input.consumeRestart() || input.consumeStart()) {
      startNewRun();
    }
    return;
  }

  if (input.consumeRestart()) {
    startNewRun();
    return;
  }

  if (world.waveBannerTimer > 0) {
    world.waveBannerTimer = Math.max(0, world.waveBannerTimer - dt);
  }
  if (world.shake > 0) {
    world.shake = Math.max(0, world.shake - dt * 38);
  }
  if (world.hitstop > 0) {
    world.hitstop = Math.max(0, world.hitstop - dt);
    return;
  }

  updatePlayerAndCombat(world, input, dt, audio);
  updateEnemies(world, dt, rng);

  if (world.score > highScore) {
    highScore = world.score;
    saveHighScore(highScore);
  }
}

if (shotName) {
  setupShotScene(world, shotName);
  renderWorld(ctx, world, false);
  window.__PARRYWELL_SHOT_READY__ = true;
} else {
  setupShotScene(world, 'title');
  let lastTime = performance.now();
  let accumulator = 0;
  const FIXED_DT = 1 / 60;

  function frame(now) {
    const rawDt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    accumulator += rawDt;
    while (accumulator >= FIXED_DT) {
      stepSimulation(FIXED_DT);
      accumulator -= FIXED_DT;
    }
    renderWorld(ctx, world, audio.isMuted());
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
}
