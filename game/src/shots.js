// Deterministic live-engine screenshot presets (?shot=play|boss|title|gameover) for authentic captures.

import { ARENA, PALETTE, PLAYER_CFG } from './constants.js';
import { spawnBeam, spawnBurst, spawnEnemy, spawnPopup, spawnProjectile, spawnRing, spawnShard } from './entities.js';

export function setupShotScene(world, shotName) {
  const { cx, cy } = ARENA;
  world.time = 18.4;

  if (shotName === 'title') {
    world.mode = 'title';
    world.wave = 1;
    world.score = 0;
    world.highScore = 48250;
    world.player.x = cx;
    world.player.y = cy + 68;
    world.player.aimAngle = -Math.PI * 0.5;
    spawnEnemy(world, 'orbiter', -2.3, 25);
    spawnEnemy(world, 'splitter', -0.8, 20);
    spawnEnemy(world, 'lancer', 0.55, 30);
    spawnEnemy(world, 'warden', 2.45, 22);
    return;
  }

  if (shotName === 'play') {
    // COVER SHOT: Peak mid-wave action showing full HUD, perfect parry deflection, Lancer rail telegraph, and shards!
    world.mode = 'playing';
    world.wave = 4;
    world.score = 34680;
    world.highScore = 48250;
    world.chain = 7;
    world.maxChain = 7;
    world.chainTimer = 3.6;
    world.parries = 24;
    world.perfectParries = 18;
    world.grazes = 19;
    world.overdriveCharge = 84;
    world.player.lives = 3;
    world.player.x = cx - 34;
    world.player.y = cy + 28;
    world.player.aimAngle = -0.58;
    world.player.parryTimer = 0.14;
    world.player.parryAngle = -0.58;
    world.player.trail = [
      { x: cx - 78, y: cy + 54 },
      { x: cx - 64, y: cy + 46 },
      { x: cx - 50, y: cy + 38 },
      { x: cx - 34, y: cy + 28 },
    ];

    const e1 = spawnEnemy(world, 'orbiter', -0.62, 48);
    e1.windup = 0.22;
    const e2 = spawnEnemy(world, 'splitter', -2.35, 42);
    e2.hp = 1;
    const e3 = spawnEnemy(world, 'lancer', 0.48, 20);
    e3.angle = Math.atan2(world.player.y - e3.y, world.player.x - e3.x);
    const e4 = spawnEnemy(world, 'warden', 2.42, 46);
    e4.hp = 2;
    spawnEnemy(world, 'orbiter', -1.52, 34);

    // Telegraphed Lancer rail
    spawnBeam(world, {
      x: e3.x,
      y: e3.y,
      angle: e3.angle,
      warmup: 0.28,
      warmupMax: 0.85,
      color: PALETTE.magenta,
      sourceLabel: 'LANCER RAIL',
    });

    // Deflected golden Superbolt streaking into Orbiter
    const sb = spawnProjectile(world, {
      x: cx + 72,
      y: cy - 38,
      vx: 520,
      vy: -340,
      radius: 10,
      color: PALETTE.goldBright,
      friendly: true,
      supercharged: true,
    });
    sb.trail = [
      { x: cx + 12, y: cy + 2 },
      { x: cx + 34, y: cy - 12 },
      { x: cx + 54, y: cy - 26 },
      { x: cx + 72, y: cy - 38 },
    ];

    // Incoming enemy bolts for clear risk-reward readability
    spawnProjectile(world, { x: cx - 140, y: cy - 95, vx: 220, vy: 190, color: PALETTE.amber, radius: 8 });
    spawnProjectile(world, { x: cx - 108, y: cy - 118, vx: 185, vy: 215, color: PALETTE.amber, radius: 8 });
    spawnProjectile(world, { x: cx + 10, y: cy - 148, vx: -40, vy: 270, color: PALETTE.coral, radius: 8 });
    spawnProjectile(world, { x: cx - 145, y: cy + 122, vx: 210, vy: -140, color: PALETTE.violet, radius: 8.5 });

    spawnBurst(world, cx + 16, cy - 4, PALETTE.gold, 18, 220);
    spawnRing(world, cx + 16, cy - 4, 12, 62, PALETTE.gold, 0.24);
    // Pierce starburst at the Orbiter ahead of the Superbolt
    spawnBurst(world, e1.x - 10, e1.y + 8, PALETTE.goldBright, 16, 200);
    spawnRing(world, e1.x, e1.y, 10, 52, PALETTE.goldBright, 0.26);
    spawnShard(world, cx - 125, cy + 44, 0, 0, 120);
    spawnShard(world, cx + 110, cy + 90, 0, 0, 120);
    spawnPopup(world, cx + 28, cy - 70, 'PERFECT PARRY! +2240', PALETTE.gold, 1.2);
    spawnPopup(world, e1.x + 8, e1.y - 34, 'PIERCE x2! +1750', PALETTE.goldBright, 1.08);
    spawnPopup(world, cx - 82, cy + 4, 'GRAZE +455', PALETTE.cyan, 1.0);
    return;
  }

  if (shotName === 'boss') {
    world.mode = 'playing';
    world.wave = 5;
    world.score = 52490;
    world.highScore = 52490;
    world.chain = 9;
    world.maxChain = 9;
    world.chainTimer = 4.1;
    world.parries = 41;
    world.perfectParries = 31;
    world.grazes = 28;
    world.overdriveTimer = 2.4;
    world.player.lives = 2;
    world.player.x = cx - 156;
    world.player.y = cy + 92;
    world.player.aimAngle = -0.52;
    world.player.parryTimer = 0.16;
    world.player.parryAngle = -0.52;

    const boss = spawnEnemy(world, 'eclipse', 0);
    boss.x = cx + 24;
    boss.y = cy - 22;
    boss.hp = 11;
    boss.maxHp = 22;
    spawnEnemy(world, 'orbiter', -2.6, 25);
    spawnEnemy(world, 'lancer', 0.85, 25);

    // Deflected Gold Superbolt slamming directly into the Eclipse Core!
    const critBolt = spawnProjectile(world, {
      x: boss.x - 24,
      y: boss.y + 14,
      vx: 560,
      vy: -320,
      radius: 10.5,
      color: PALETTE.goldBright,
      friendly: true,
      supercharged: true,
    });
    critBolt.trail = [
      { x: world.player.x + 62, y: world.player.y - 34 },
      { x: cx - 54, y: cy + 32 },
      { x: cx - 22, y: cy + 12 },
      { x: boss.x - 24, y: boss.y + 14 },
    ];
    spawnBurst(world, boss.x - 16, boss.y + 10, PALETTE.goldBright, 22, 260);
    spawnRing(world, boss.x, boss.y, 18, 92, PALETTE.gold, 0.28);

    // Radial Eclipse ring volley (12 spokes in Phase II: Corona)
    for (let i = 0; i < 12; i++) {
      const a = (Math.PI * 2 * i) / 12 + 0.14;
      const isGold = i % 2 === 0;
      spawnProjectile(world, {
        x: boss.x + Math.cos(a) * 124,
        y: boss.y + Math.sin(a) * 124,
        vx: Math.cos(a) * 240,
        vy: Math.sin(a) * 240,
        radius: isGold ? 9 : 7.5,
        color: isGold ? PALETTE.gold : PALETTE.coral,
      });
    }
    spawnBeam(world, {
      x: boss.x,
      y: boss.y,
      angle: 0.45,
      warmup: 0.3,
      warmupMax: 0.95,
      width: 18,
      color: PALETTE.coral,
      sourceLabel: 'ECLIPSE SOLAR BEAM',
    });
    spawnBeam(world, {
      x: boss.x,
      y: boss.y,
      angle: -0.62,
      warmup: 0.38,
      warmupMax: 0.95,
      width: 18,
      color: PALETTE.coral,
      sourceLabel: 'ECLIPSE SOLAR BEAM',
    });
    spawnRing(world, world.player.x, world.player.y, 20, 145, PALETTE.cyan, 0.4);
    spawnPopup(world, world.player.x, world.player.y - 46, 'OVERDRIVE 360°', PALETTE.cyan, 1.3);
    spawnPopup(world, boss.x + 12, boss.y - 78, 'SUPERBOLT CRIT! +3600', PALETTE.goldBright, 1.22);
    return;
  }

  if (shotName === 'gameover') {
    world.mode = 'gameover';
    world.wave = 7;
    world.score = 68420;
    world.highScore = 68420;
    world.chain = 1;
    world.maxChain = 10;
    world.parries = 58;
    world.perfectParries = 42;
    world.grazes = 34;
    world.player.lives = 0;
    world.player.x = cx - 255;
    world.player.y = cy - 42;
    const killer = spawnEnemy(world, 'lancer', 2.45, 18);
    spawnBeam(world, {
      x: killer.x,
      y: killer.y,
      angle: Math.atan2(world.player.y - killer.y, world.player.x - killer.x),
      warmup: 0,
      activeTimer: 0.18,
      width: 16,
      color: PALETTE.magenta,
      sourceLabel: 'LANCER RAIL',
    });
    world.beams[0].active = true;
    spawnBurst(world, world.player.x, world.player.y, PALETTE.coral, 28, 250);
    world.deathInfo = {
      killer: 'LANCER RAIL',
      detail: 'UNBLOCKED RAIL BEAM',
      x: world.player.x,
      y: world.player.y,
      wave: 7,
    };
  }
}
