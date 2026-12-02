// Escalating wave director and enemy attack choreography (Orbiters, Splitters, Lancers, Wardens, Eclipse Boss).

import { ARENA, PALETTE, SCORE_CFG } from './constants.js';
import { spawnBeam, spawnEnemy, spawnPopup, spawnProjectile, spawnRing } from './entities.js';

export function getEclipsePhase(boss) {
  const ratio = boss.hp / Math.max(1, boss.maxHp);
  if (ratio <= 0.34) return { phase: 3, label: 'PHASE III: SUPERNOVA' };
  if (ratio <= 0.67) return { phase: 2, label: 'PHASE II: CORONA' };
  return { phase: 1, label: 'PHASE I: HELIX' };
}

export function startWave(world, rng, audio) {
  world.waveBannerTimer = 1.85;
  const w = world.wave;
  const isBossWave = w % 5 === 0;
  if (audio) audio.playWaveStart(isBossWave);

  if (isBossWave) {
    const boss = spawnEnemy(world, 'eclipse', -Math.PI * 0.5);
    boss.hp = 16 + Math.floor(w / 5) * 6;
    boss.maxHp = boss.hp;
    const escorts = Math.min(4, 2 + Math.floor(w / 5));
    for (let i = 0; i < escorts; i++) {
      const angle = (Math.PI * 2 * i) / escorts + 0.4;
      spawnEnemy(world, i % 2 === 0 ? 'orbiter' : 'lancer', angle, 18);
    }
    return;
  }

  const count = Math.min(11, 3 + w);
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + rng.range(-0.18, 0.18);
    let type = 'orbiter';
    if (w >= 4 && i % 4 === 3) type = 'warden';
    else if (w >= 3 && i % 3 === 2) type = 'lancer';
    else if (w >= 2 && i % 2 === 1) type = 'splitter';
    spawnEnemy(world, type, angle, (i % 2) * 26);
  }
}

export function updateEnemies(world, dt, rng) {
  const player = world.player;
  const timeScale = world.overdriveTimer > 0 ? 0.48 : 1.0;
  const effDt = dt * timeScale;

  for (const enemy of world.enemies) {
    if (enemy.flashTimer > 0) enemy.flashTimer = Math.max(0, enemy.flashTimer - dt);
    if (enemy.stunTimer > 0) {
      enemy.stunTimer = Math.max(0, enemy.stunTimer - dt);
      enemy.x += enemy.vx * effDt;
      enemy.y += enemy.vy * effDt;
      enemy.vx *= Math.pow(0.08, effDt);
      enemy.vy *= Math.pow(0.08, effDt);
      clampToArena(enemy, 18);
      continue;
    }

    const dx = player.x - enemy.x;
    const dy = player.y - enemy.y;
    const dist = Math.hypot(dx, dy) || 1;
    const toPlayer = Math.atan2(dy, dx);
    const spinMult = enemy.type === 'eclipse' ? 0.8 + getEclipsePhase(enemy).phase * 0.35 : 1.8;
    enemy.spinAngle += effDt * spinMult * enemy.orbitDir;

    if (enemy.type === 'eclipse') {
      const targetX = ARENA.cx + Math.cos(world.time * 0.55) * 72;
      const targetY = ARENA.cy + Math.sin(world.time * 0.42) * 54;
      enemy.x += (targetX - enemy.x) * Math.min(1, effDt * 1.4);
      enemy.y += (targetY - enemy.y) * Math.min(1, effDt * 1.4);
      enemy.angle = toPlayer;
    } else {
      const desiredDist = enemy.type === 'lancer' ? 235 : enemy.type === 'warden' ? 150 : 195;
      const radialPush = dist < desiredDist - 24 ? -0.75 : dist > desiredDist + 24 ? 0.85 : 0;
      const tangentX = -dy / dist * enemy.orbitDir;
      const tangentY = dx / dist * enemy.orbitDir;
      const moveX = (dx / dist) * radialPush + tangentX * 0.82;
      const moveY = (dy / dist) * radialPush + tangentY * 0.82;
      const mLen = Math.hypot(moveX, moveY) || 1;
      enemy.x += (moveX / mLen) * enemy.speed * effDt;
      enemy.y += (moveY / mLen) * enemy.speed * effDt;
      clampToArena(enemy, 16);
      if (enemy.windup <= 0) {
        enemy.angle = toPlayer;
      }
    }

    // Telegraph wind-up and firing cadence
    if (enemy.windup > 0) {
      enemy.windup -= effDt;
      if (enemy.windup <= 0) {
        fireEnemyPattern(world, enemy, rng);
        enemy.fireCooldown = Math.max(0.85, enemy.fireRate - world.wave * 0.045);
      }
    } else {
      enemy.fireCooldown -= effDt;
      if (enemy.fireCooldown <= 0) {
        enemy.windup = enemy.windupMax;
        enemy.aimX = player.x;
        enemy.aimY = player.y;
        enemy.angle = toPlayer;
        if (enemy.type === 'lancer') {
          spawnBeam(world, {
            x: enemy.x,
            y: enemy.y,
            angle: toPlayer,
            warmup: enemy.windupMax,
            activeTimer: 0.22,
            width: 15,
            color: PALETTE.magenta,
            sourceLabel: 'LANCER RAIL',
          });
        }
      }
    }
  }

  // Wave progression check
  if (world.mode === 'playing' && world.enemies.length === 0) {
    if (world.waveClearDelay <= 0) {
      const bonus = SCORE_CFG.waveClearBase * world.wave;
      world.score += bonus;
      if (world.score > world.highScore) world.highScore = world.score;
      spawnPopup(world, ARENA.cx, ARENA.cy - 40, `WAVE ${String(world.wave).padStart(2, '0')} CLEAR +${bonus}`, PALETTE.cyan, 1.35);
      spawnRing(world, ARENA.cx, ARENA.cy, 40, ARENA.radius, PALETTE.cyan, 0.55);
      world.waveClearDelay = 1.15;
    } else {
      world.waveClearDelay -= dt;
      if (world.waveClearDelay <= 0) {
        world.wave += 1;
        startWave(world, rng, null);
      }
    }
  }
}

function fireEnemyPattern(world, enemy, rng) {
  const baseSpeed = 275 + Math.min(130, world.wave * 14);
  const a = enemy.angle;

  if (enemy.type === 'orbiter') {
    spawnProjectile(world, {
      x: enemy.x + Math.cos(a) * (enemy.radius + 6),
      y: enemy.y + Math.sin(a) * (enemy.radius + 6),
      vx: Math.cos(a) * baseSpeed,
      vy: Math.sin(a) * baseSpeed,
      radius: 7.5,
      color: PALETTE.coral,
      sourceLabel: 'ORBITER BOLT',
    });
  } else if (enemy.type === 'splitter') {
    for (const offset of [-0.21, 0.21]) {
      const dir = a + offset;
      spawnProjectile(world, {
        x: enemy.x + Math.cos(dir) * (enemy.radius + 6),
        y: enemy.y + Math.sin(dir) * (enemy.radius + 6),
        vx: Math.cos(dir) * (baseSpeed * 0.94),
        vy: Math.sin(dir) * (baseSpeed * 0.94),
        radius: 7.5,
        color: PALETTE.amber,
        sourceLabel: 'SPLITTER TWIN BOLT',
      });
    }
  } else if (enemy.type === 'warden') {
    for (const offset of [-0.28, 0, 0.28]) {
      const dir = a + offset;
      spawnProjectile(world, {
        x: enemy.x + Math.cos(dir) * (enemy.radius + 8),
        y: enemy.y + Math.sin(dir) * (enemy.radius + 8),
        vx: Math.cos(dir) * (baseSpeed * 0.88),
        vy: Math.sin(dir) * (baseSpeed * 0.88),
        radius: 8,
        color: PALETTE.violet,
        sourceLabel: 'WARDEN TRIDENT',
      });
    }
  } else if (enemy.type === 'eclipse') {
    const { phase } = getEclipsePhase(enemy);
    enemy.bossPhase = (enemy.bossPhase + 1) % 3;
    const spokes = phase === 3 ? 14 : phase === 2 ? 12 : 10;
    const rot = enemy.spinAngle + rng.range(0, 0.2);
    for (let i = 0; i < spokes; i++) {
      const dir = rot + (Math.PI * 2 * i) / spokes;
      const isGold = i % 2 === 0;
      spawnProjectile(world, {
        x: enemy.x + Math.cos(dir) * (enemy.radius + 8),
        y: enemy.y + Math.sin(dir) * (enemy.radius + 8),
        vx: Math.cos(dir) * (baseSpeed * (isGold ? 0.98 : 0.82)),
        vy: Math.sin(dir) * (baseSpeed * (isGold ? 0.98 : 0.82)),
        radius: isGold ? 8.5 : 7,
        color: isGold ? PALETTE.gold : PALETTE.coral,
        sourceLabel: 'ECLIPSE RING VOLLEY',
      });
    }
    if (enemy.bossPhase === 2 || phase >= 2) {
      const beamOffsets = phase === 3 ? [-0.62, 0, 0.62] : [-0.52, 0.52];
      for (const offset of beamOffsets) {
        spawnBeam(world, {
          x: enemy.x,
          y: enemy.y,
          angle: a + offset,
          warmup: phase === 3 ? 0.8 : 0.95,
          activeTimer: 0.26,
          width: 18,
          color: PALETTE.coral,
          sourceLabel: 'ECLIPSE SOLAR BEAM',
        });
      }
    }
  }
}

export function clampToArena(entity, margin = 0) {
  const dx = entity.x - ARENA.cx;
  const dy = entity.y - ARENA.cy;
  const maxR = ARENA.radius - entity.radius - margin;
  const dist = Math.hypot(dx, dy);
  if (dist > maxR && dist > 0) {
    entity.x = ARENA.cx + (dx / dist) * maxR;
    entity.y = ARENA.cy + (dy / dist) * maxR;
  }
}
