// World state factory and entity constructors for player, enemies, bolts, rails, shards, and FX.

import { ARENA, ENEMY_SPECS, PALETTE, PLAYER_CFG } from './constants.js';

export function createWorld(highScore = 0) {
  return {
    mode: 'title', // 'title' | 'playing' | 'gameover'
    time: 0,
    wave: 1,
    waveBannerTimer: 0,
    waveClearDelay: 0,
    score: 0,
    highScore,
    chain: 1,
    chainTimer: 0,
    maxChain: 1,
    parries: 0,
    perfectParries: 0,
    grazes: 0,
    kills: 0,
    hitstop: 0,
    shake: 0,
    overdriveCharge: 0,
    overdriveTimer: 0,
    deathInfo: null,
    player: createPlayer(),
    enemies: [],
    projectiles: [],
    beams: [],
    shards: [],
    particles: [],
    rings: [],
    popups: [],
  };
}

export function createPlayer() {
  return {
    x: ARENA.cx,
    y: ARENA.cy + 40,
    vx: 0,
    vy: 0,
    aimAngle: -Math.PI * 0.5,
    radius: PLAYER_CFG.radius,
    lives: PLAYER_CFG.maxLives,
    invulnTimer: 0,
    parryTimer: 0,
    parryCooldown: 0,
    parryAngle: -Math.PI * 0.5,
    parryHitCount: 0,
    dashTimer: 0,
    dashCooldown: 0,
    dashVx: 0,
    dashVy: 0,
    trail: [],
  };
}

export function spawnEnemy(world, type, angle, distOffset = 0) {
  const spec = ENEMY_SPECS[type];
  const spawnDist = type === 'eclipse' ? 0 : ARENA.radius - 28 - distOffset;
  const x = ARENA.cx + Math.cos(angle) * spawnDist;
  const y = ARENA.cy + Math.sin(angle) * spawnDist;
  const enemy = {
    id: Math.floor(world.time * 1000) + world.enemies.length * 17,
    type,
    label: spec.label,
    color: spec.color,
    x,
    y,
    vx: 0,
    vy: 0,
    angle: Math.atan2(world.player.y - y, world.player.x - x),
    orbitDir: world.enemies.length % 2 === 0 ? 1 : -1,
    radius: spec.radius,
    hp: spec.hp,
    maxHp: spec.hp,
    speed: spec.speed,
    fireCooldown: spec.fireRate * (0.45 + (world.enemies.length % 4) * 0.16),
    fireRate: spec.fireRate,
    windup: 0,
    windupMax: spec.windup,
    aimX: world.player.x,
    aimY: world.player.y,
    stunTimer: 0,
    flashTimer: 0,
    bossPhase: 0,
    spinAngle: angle,
    score: spec.score,
  };
  world.enemies.push(enemy);
  spawnRing(world, x, y, spec.radius * 0.6, spec.radius * 2.4, spec.color, 0.32);
  return enemy;
}

export function spawnProjectile(world, opts) {
  const bolt = {
    x: opts.x,
    y: opts.y,
    vx: opts.vx,
    vy: opts.vy,
    radius: opts.radius ?? 7,
    color: opts.color ?? PALETTE.coral,
    friendly: Boolean(opts.friendly),
    supercharged: Boolean(opts.supercharged),
    parryable: opts.parryable !== false,
    pierce: opts.pierce ?? 0,
    grazed: false,
    age: 0,
    maxAge: opts.maxAge ?? 5.5,
    sourceLabel: opts.sourceLabel ?? 'PLASMA BOLT',
    trail: [],
  };
  world.projectiles.push(bolt);
  return bolt;
}

export function spawnBeam(world, opts) {
  const beam = {
    x: opts.x,
    y: opts.y,
    angle: opts.angle,
    length: opts.length ?? ARENA.radius * 2.15,
    width: opts.width ?? 14,
    warmup: opts.warmup ?? 0.85,
    warmupMax: opts.warmup ?? 0.85,
    activeTimer: opts.activeTimer ?? 0.24,
    active: false,
    color: opts.color ?? PALETTE.magenta,
    sourceLabel: opts.sourceLabel ?? 'LANCER RAIL',
    grazed: false,
  };
  world.beams.push(beam);
  return beam;
}

export function spawnShard(world, x, y, vx, vy, value = 120) {
  world.shards.push({
    x,
    y,
    vx,
    vy,
    value,
    age: 0,
    maxAge: 8.0,
  });
}

export function spawnBurst(world, x, y, color, count = 12, speed = 220) {
  for (let i = 0; i < count; i++) {
    const a = (Math.PI * 2 * i) / count + (i % 3) * 0.14;
    const s = speed * (0.45 + ((i * 37) % 100) / 115);
    world.particles.push({
      x,
      y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      size: 2.5 + (i % 3) * 1.4,
      color,
      life: 0.24 + (i % 4) * 0.08,
      maxLife: 0.24 + (i % 4) * 0.08,
    });
  }
}

export function spawnRing(world, x, y, r0, r1, color, duration = 0.28) {
  world.rings.push({
    x,
    y,
    r0,
    r1,
    color,
    age: 0,
    duration,
  });
}

export function spawnPopup(world, x, y, text, color = PALETTE.gold, scale = 1) {
  world.popups.push({
    x,
    y,
    text,
    color,
    scale,
    age: 0,
    duration: 0.82,
  });
}
