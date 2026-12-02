// Combat resolution: parry deflection, superbolt piercing, close-call graze, damage, and death tracking.

import { ARENA, PALETTE, PLAYER_CFG, SCORE_CFG } from './constants.js';
import { spawnBurst, spawnPopup, spawnRing, spawnShard } from './entities.js';
import { clampToArena } from './waves.js';

function normalizeAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function awardScore(world, basePoints, x, y, label = '', color = PALETTE.gold) {
  const gained = Math.round(basePoints * world.chain);
  world.score += gained;
  if (world.score > world.highScore) world.highScore = world.score;
  if (label) {
    spawnPopup(world, x, y, `${label} +${gained}`, color, world.chain >= 5 ? 1.18 : 1.0);
  }
  return gained;
}

export function addOverdrive(world, amount) {
  if (world.overdriveTimer > 0) return;
  world.overdriveCharge = Math.min(SCORE_CFG.overdriveMax, world.overdriveCharge + amount);
}

export function getStyleRank(world) {
  const score = world.chain * 10 + world.perfectParries * 2 + world.grazes;
  if (world.chain >= 9 || score >= 140) return { grade: 'S+', color: PALETTE.goldBright };
  if (world.chain >= 6 || score >= 95) return { grade: 'S', color: PALETTE.gold };
  if (world.chain >= 4 || score >= 55) return { grade: 'A', color: PALETTE.cyan };
  if (world.chain >= 2 || score >= 20) return { grade: 'B', color: PALETTE.white };
  return { grade: 'C', color: PALETTE.muted };
}

export function bumpChain(world, step = 1) {
  world.chain = Math.min(SCORE_CFG.maxChain, world.chain + step);
  if (world.chain > world.maxChain) world.maxChain = world.chain;
  world.chainTimer = SCORE_CFG.chainDecayTime;
}

export function updatePlayerAndCombat(world, input, dt, audio) {
  const p = world.player;

  if (world.chainTimer > 0) {
    world.chainTimer -= dt;
    if (world.chainTimer <= 0) {
      world.chain = 1;
      world.chainTimer = 0;
    }
  }
  if (world.overdriveTimer > 0) {
    world.overdriveTimer = Math.max(0, world.overdriveTimer - dt);
  }

  // Movement & Dash
  const move = input.getMoveVector();
  if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
  if (p.parryCooldown > 0) p.parryCooldown = Math.max(0, p.parryCooldown - dt);
  if (p.parryTimer > 0) p.parryTimer = Math.max(0, p.parryTimer - dt);
  if (p.dashCooldown > 0) p.dashCooldown = Math.max(0, p.dashCooldown - dt);

  if (move.x !== 0 || move.y !== 0) {
    p.aimAngle = input.getAimAngle(p.x, p.y, Math.atan2(move.y, move.x));
  } else {
    p.aimAngle = input.getAimAngle(p.x, p.y, p.aimAngle);
  }

  if (input.consumeOverdrive() && world.overdriveCharge >= SCORE_CFG.overdriveMax && world.overdriveTimer <= 0) {
    world.overdriveCharge = 0;
    world.overdriveTimer = SCORE_CFG.overdriveDuration;
    world.shake = Math.max(world.shake, 10);
    spawnRing(world, p.x, p.y, 18, 220, PALETTE.cyan, 0.42);
    spawnPopup(world, p.x, p.y - 34, 'OVERDRIVE 360°', PALETTE.cyan, 1.35);
    if (audio) audio.playOverdrive();
  }

  if (p.dashCooldown <= 0 && input.consumeDash()) {
    const dirX = move.x !== 0 || move.y !== 0 ? move.x : Math.cos(p.aimAngle);
    const dirY = move.x !== 0 || move.y !== 0 ? move.y : Math.sin(p.aimAngle);
    p.dashVx = dirX * PLAYER_CFG.dashSpeed;
    p.dashVy = dirY * PLAYER_CFG.dashSpeed;
    p.dashTimer = PLAYER_CFG.dashDuration;
    p.dashCooldown = PLAYER_CFG.dashCooldown;
    p.invulnTimer = Math.max(p.invulnTimer, PLAYER_CFG.dashDuration + 0.05);
    spawnRing(world, p.x, p.y, 10, 48, PALETTE.cyan, 0.2);
    if (audio) audio.playDash();
  }

  if (p.parryCooldown <= 0 && input.consumeParry()) {
    p.parryTimer = PLAYER_CFG.parryDuration;
    p.parryCooldown = PLAYER_CFG.parryCooldown;
    p.parryAngle = p.aimAngle;
    p.parryHitCount = 0;
    if (audio) audio.playSlash();
  }

  if (p.dashTimer > 0) {
    p.dashTimer = Math.max(0, p.dashTimer - dt);
    p.vx = p.dashVx;
    p.vy = p.dashVy;
  } else {
    p.vx = move.x * PLAYER_CFG.speed;
    p.vy = move.y * PLAYER_CFG.speed;
  }

  p.x += p.vx * dt;
  p.y += p.vy * dt;
  clampToArena(p, 4);

  p.trail.push({ x: p.x, y: p.y });
  if (p.trail.length > 10) p.trail.shift();

  // Active parry melee cleave against nearby enemies
  if (p.parryTimer > 0) {
    const isOverdrive = world.overdriveTimer > 0;
    const reach = isOverdrive ? PLAYER_CFG.parryRadius + 24 : PLAYER_CFG.parryRadius;
    const halfArc = isOverdrive ? Math.PI : PLAYER_CFG.parryHalfArc;

    for (const enemy of world.enemies) {
      const dx = enemy.x - p.x;
      const dy = enemy.y - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= reach + enemy.radius) {
        const diff = Math.abs(normalizeAngle(Math.atan2(dy, dx) - p.parryAngle));
        if (diff <= halfArc && enemy.flashTimer <= 0) {
          damageEnemy(world, enemy, 1, false, dx / (dist || 1), dy / (dist || 1), audio);
        }
      }
    }
  }

  updateProjectiles(world, dt, audio);
  updateBeams(world, dt, audio);
  updateShardsAndFx(world, dt);

  // Enemy body contact hazard
  if (p.invulnTimer <= 0 && world.mode === 'playing') {
    for (const enemy of world.enemies) {
      const dist = Math.hypot(enemy.x - p.x, enemy.y - p.y);
      if (dist < enemy.radius + p.radius - 4) {
        hitPlayer(world, enemy.label, 'DIRECT COLLISION', enemy.x, enemy.y, audio);
        break;
      }
    }
  }
}

function updateProjectiles(world, dt, audio) {
  const p = world.player;
  const isOverdrive = world.overdriveTimer > 0;
  const timeScale = isOverdrive ? 0.5 : 1.0;

  for (let i = world.projectiles.length - 1; i >= 0; i--) {
    const b = world.projectiles[i];
    const step = b.friendly ? dt : dt * timeScale;
    b.age += step;
    b.trail.push({ x: b.x, y: b.y });
    if (b.trail.length > 8) b.trail.shift();

    b.x += b.vx * step;
    b.y += b.vy * step;

    const fromCenter = Math.hypot(b.x - ARENA.cx, b.y - ARENA.cy);
    if (b.age >= b.maxAge || fromCenter > ARENA.radius + 45) {
      world.projectiles.splice(i, 1);
      continue;
    }

    if (b.friendly) {
      // Check enemy hits
      let consumed = false;
      for (let j = world.enemies.length - 1; j >= 0; j--) {
        const e = world.enemies[j];
        const dist = Math.hypot(e.x - b.x, e.y - b.y);
        if (dist <= e.radius + b.radius + 4) {
          const dmg = b.supercharged ? 2 : 1;
          const speed = Math.hypot(b.vx, b.vy) || 1;
          b.pierceHits = (b.pierceHits || 0) + 1;
          damageEnemy(world, e, dmg, b.supercharged, b.vx / speed, b.vy / speed, audio);
          if (b.supercharged && b.pierceHits >= 2) {
            const label = b.pierceHits >= 3 ? `SOLAR SKEWER x${b.pierceHits}!` : `PIERCE x${b.pierceHits}!`;
            awardScore(world, SCORE_CFG.superKillBonus * b.pierceHits, e.x, e.y - 26, label, PALETTE.goldBright);
            addOverdrive(world, 10);
            spawnRing(world, e.x, e.y, 12, 74, PALETTE.goldBright, 0.28);
          }
          if (b.pierce > 0) {
            b.pierce -= 1;
          } else {
            consumed = true;
            break;
          }
        }
      }
      if (consumed) {
        world.projectiles.splice(i, 1);
      }
      continue;
    }

    // Enemy projectile: check Parry deflection first!
    const dx = b.x - p.x;
    const dy = b.y - p.y;
    const dist = Math.hypot(dx, dy);

    if (p.parryTimer > 0 && b.parryable) {
      const reach = isOverdrive ? PLAYER_CFG.parryRadius + 28 : PLAYER_CFG.parryRadius + 10;
      const halfArc = isOverdrive ? Math.PI : PLAYER_CFG.parryHalfArc + 0.14;
      const diff = Math.abs(normalizeAngle(Math.atan2(dy, dx) - p.parryAngle));
      if (dist <= reach + b.radius && diff <= halfArc) {
        const elapsed = PLAYER_CFG.parryDuration - p.parryTimer;
        const perfect = elapsed <= PLAYER_CFG.perfectWindow || isOverdrive;
        const speed = Math.hypot(b.vx, b.vy) * (perfect ? 2.45 : 1.85);
        const reflectAngle = findSnapTargetAngle(world, p.x, p.y, p.parryAngle);

        b.friendly = true;
        b.supercharged = perfect;
        b.pierce = perfect ? 2 : 0;
        b.vx = Math.cos(reflectAngle) * speed;
        b.vy = Math.sin(reflectAngle) * speed;
        b.color = perfect ? PALETTE.goldBright : PALETTE.cyan;
        b.radius = perfect ? 10 : 8.5;
        b.age = 0;

        world.parries += 1;
        if (perfect) world.perfectParries += 1;
        p.parryHitCount += 1;
        bumpChain(world, perfect ? 2 : 1);
        addOverdrive(world, perfect ? 16 : 9);
        world.hitstop = Math.max(world.hitstop, perfect ? 0.045 : 0.024);
        world.shake = Math.max(world.shake, perfect ? 7.5 : 4.2);

        awardScore(
          world,
          perfect ? SCORE_CFG.perfectParryBase : SCORE_CFG.parryBase,
          b.x,
          b.y - 14,
          perfect ? 'PERFECT PARRY!' : 'PARRY',
          perfect ? PALETTE.gold : PALETTE.cyan,
        );
        spawnBurst(world, b.x, b.y, perfect ? PALETTE.gold : PALETTE.cyan, perfect ? 14 : 8, 260);
        spawnRing(world, b.x, b.y, 8, perfect ? 56 : 36, perfect ? PALETTE.gold : PALETTE.cyan, 0.22);
        if (audio) audio.playParry(world.chain, perfect);
        continue;
      }
    }

    // Close-call Graze risk-reward
    if (!b.grazed && dist < PLAYER_CFG.grazeRadius + b.radius && dist >= p.radius + b.radius) {
      b.grazed = true;
      world.grazes += 1;
      addOverdrive(world, 8);
      awardScore(world, SCORE_CFG.grazeValue, p.x, p.y - 24, 'GRAZE', PALETTE.cyan);
      spawnBurst(world, (p.x + b.x) * 0.5, (p.y + b.y) * 0.5, PALETTE.cyan, 5, 130);
      if (audio) audio.playGraze();
    }

    // Fatal/Damage hit
    if (p.invulnTimer <= 0 && dist < p.radius + b.radius - 3) {
      world.projectiles.splice(i, 1);
      hitPlayer(world, b.sourceLabel, 'UNBLOCKED PROJECTILE', b.x, b.y, audio);
    }
  }
}

function findSnapTargetAngle(world, px, py, aimAngle) {
  let bestAngle = aimAngle;
  let bestDiff = 0.42;
  for (const e of world.enemies) {
    const a = Math.atan2(e.y - py, e.x - px);
    const diff = Math.abs(normalizeAngle(a - aimAngle));
    if (diff < bestDiff) {
      bestDiff = diff;
      bestAngle = a;
    }
  }
  return bestAngle;
}

function updateBeams(world, dt, audio) {
  const p = world.player;
  const timeScale = world.overdriveTimer > 0 ? 0.5 : 1.0;

  for (let i = world.beams.length - 1; i >= 0; i--) {
    const beam = world.beams[i];
    if (!beam.active) {
      beam.warmup -= dt * timeScale;
      if (beam.warmup <= 0) {
        beam.active = true;
        world.shake = Math.max(world.shake, 5.5);
      }
      continue;
    }

    beam.activeTimer -= dt;
    if (beam.activeTimer <= 0) {
      world.beams.splice(i, 1);
      continue;
    }

    // Point-to-segment distance for active beam collision & graze
    const ex = beam.x + Math.cos(beam.angle) * beam.length;
    const ey = beam.y + Math.sin(beam.angle) * beam.length;
    const dist = pointToSegmentDist(p.x, p.y, beam.x, beam.y, ex, ey);

    if (!beam.grazed && dist < beam.width + PLAYER_CFG.grazeRadius && dist >= beam.width * 0.5 + p.radius) {
      beam.grazed = true;
      world.grazes += 1;
      addOverdrive(world, 12);
      awardScore(world, SCORE_CFG.grazeValue * 2, p.x, p.y - 26, 'RAIL GRAZE', PALETTE.cyan);
      if (audio) audio.playGraze();
    }

    if (p.invulnTimer <= 0 && dist < beam.width * 0.5 + p.radius - 3) {
      hitPlayer(world, beam.sourceLabel, 'UNBLOCKED RAIL BEAM', p.x, p.y, audio);
    }
  }
}

function damageEnemy(world, enemy, dmg, isSuper, dirX, dirY, audio) {
  enemy.hp -= dmg;
  enemy.flashTimer = 0.12;
  enemy.stunTimer = Math.max(enemy.stunTimer, isSuper ? 0.25 : 0.12);
  enemy.vx = dirX * (isSuper ? 220 : 120);
  enemy.vy = dirY * (isSuper ? 220 : 120);

  if (enemy.hp <= 0) {
    const idx = world.enemies.indexOf(enemy);
    if (idx !== -1) world.enemies.splice(idx, 1);
    world.kills += 1;
    bumpChain(world, 1);
    addOverdrive(world, enemy.type === 'eclipse' ? 40 : 10);
    const pts = enemy.score + (isSuper ? SCORE_CFG.superKillBonus : 0);
    awardScore(world, pts, enemy.x, enemy.y, isSuper ? 'SHATTER!' : '', PALETTE.gold);
    spawnBurst(world, enemy.x, enemy.y, enemy.color, enemy.type === 'eclipse' ? 36 : 16, enemy.type === 'eclipse' ? 340 : 230);
    spawnRing(world, enemy.x, enemy.y, enemy.radius * 0.5, enemy.radius * 3.4, enemy.color, 0.36);

    const shardCount = enemy.type === 'eclipse' ? 8 : isSuper ? 3 : 2;
    for (let s = 0; s < shardCount; s++) {
      const a = (Math.PI * 2 * s) / shardCount + 0.3;
      spawnShard(world, enemy.x, enemy.y, Math.cos(a) * 145, Math.sin(a) * 145, SCORE_CFG.shardValue);
    }
    world.hitstop = Math.max(world.hitstop, enemy.type === 'eclipse' ? 0.09 : 0.032);
    world.shake = Math.max(world.shake, enemy.type === 'eclipse' ? 14 : 6);
    if (audio) audio.playKill(enemy.type === 'eclipse');
  } else {
    spawnBurst(world, enemy.x, enemy.y, PALETTE.white, 7, 160);
    world.shake = Math.max(world.shake, 3.5);
  }
}

function hitPlayer(world, killer, detail, hx, hy, audio) {
  const p = world.player;
  p.lives -= 1;
  p.invulnTimer = PLAYER_CFG.invulnDuration;
  world.chain = 1;
  world.chainTimer = 0;
  world.hitstop = 0.085;
  world.shake = 15;
  spawnBurst(world, p.x, p.y, PALETTE.coral, 26, 290);
  spawnRing(world, p.x, p.y, 12, 95, PALETTE.coral, 0.4);
  if (audio) audio.playHit();

  if (p.lives <= 0) {
    world.mode = 'gameover';
    world.deathInfo = {
      killer,
      detail,
      x: hx,
      y: hy,
      wave: world.wave,
    };
  } else {
    spawnPopup(world, p.x, p.y - 26, `HIT BY ${killer}`, PALETTE.coral, 1.15);
  }
}

function updateShardsAndFx(world, dt) {
  const p = world.player;
  for (let i = world.shards.length - 1; i >= 0; i--) {
    const s = world.shards[i];
    s.age += dt;
    if (s.age >= s.maxAge) {
      world.shards.splice(i, 1);
      continue;
    }
    const dx = p.x - s.x;
    const dy = p.y - s.y;
    const dist = Math.hypot(dx, dy) || 1;
    if (dist < 175) {
      const pull = (1 - dist / 175) * 920;
      s.vx += (dx / dist) * pull * dt;
      s.vy += (dy / dist) * pull * dt;
    }
    s.vx *= Math.pow(0.24, dt);
    s.vy *= Math.pow(0.24, dt);
    s.x += s.vx * dt;
    s.y += s.vy * dt;

    if (dist < p.radius + 14) {
      world.shards.splice(i, 1);
      addOverdrive(world, 4);
      awardScore(world, s.value, p.x, p.y - 18, '', PALETTE.gold);
    }
  }

  for (let i = world.particles.length - 1; i >= 0; i--) {
    const pt = world.particles[i];
    pt.life -= dt;
    if (pt.life <= 0) {
      world.particles.splice(i, 1);
      continue;
    }
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vx *= Math.pow(0.15, dt);
    pt.vy *= Math.pow(0.15, dt);
  }

  for (let i = world.rings.length - 1; i >= 0; i--) {
    const r = world.rings[i];
    r.age += dt;
    if (r.age >= r.duration) world.rings.splice(i, 1);
  }

  for (let i = world.popups.length - 1; i >= 0; i--) {
    const pop = world.popups[i];
    pop.age += dt;
    pop.y -= 36 * dt;
    if (pop.age >= pop.duration) world.popups.splice(i, 1);
  }
}

function pointToSegmentDist(px, py, x1, y1, x2, y2) {
  const l2 = (x2 - x1) ** 2 + (y2 - y1) ** 2;
  if (l2 === 0) return Math.hypot(px - x1, py - y1);
  let t = ((px - x1) * (x2 - x1) + (py - y1) * (y2 - y1)) / l2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (x1 + t * (x2 - x1)), py - (y1 + t * (y2 - y1)));
}
