// High-contrast Solar Astrolabe arcade renderer: brass-and-obsidian observatory arena,
// multi-part procedural silhouettes, telegraphed threats, HUD, and overlays.

import { getStyleRank } from './combat.js';
import { ARENA, HEIGHT, HUD_HEIGHT, PALETTE, PLAYER_CFG, SCORE_CFG, WIDTH } from './constants.js';
import { getEclipsePhase } from './waves.js';

export function renderWorld(ctx, world, audioMuted) {
  ctx.save();

  // Screen shake offset
  if (world.shake > 0.2) {
    const sx = (Math.sin(world.time * 97) * world.shake);
    const sy = (Math.cos(world.time * 83) * world.shake);
    ctx.translate(sx, sy);
  }

  drawBackdrop(ctx, world);
  drawSundialArena(ctx, world);
  drawBeams(ctx, world);
  drawShards(ctx, world);
  drawRings(ctx, world);
  drawEnemies(ctx, world);
  drawPlayer(ctx, world);
  drawProjectiles(ctx, world);
  drawParticles(ctx, world);
  drawPopups(ctx, world);
  drawBossBar(ctx, world);

  ctx.restore();

  // Crisp unshaken top HUD bar
  drawTopHud(ctx, world, audioMuted);

  if (world.mode === 'title') {
    drawTitleOverlay(ctx, world);
  } else if (world.mode === 'gameover') {
    drawGameOverOverlay(ctx, world);
  } else if (world.waveBannerTimer > 0) {
    drawWaveBanner(ctx, world);
  }
}

function drawBackdrop(ctx, world) {
  const grad = ctx.createRadialGradient(ARENA.cx, ARENA.cy, 40, ARENA.cx, ARENA.cy, WIDTH * 0.68);
  grad.addColorStop(0, world.overdriveTimer > 0 ? '#0c2236' : '#111930');
  grad.addColorStop(0.55, '#090e1c');
  grad.addColorStop(1, PALETTE.bgDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Subtle brass observatory meridian arcs framing the widescreen flanks
  ctx.save();
  const accent = world.overdriveTimer > 0 ? 'rgba(0, 245, 212, 0.10)' : 'rgba(255, 209, 102, 0.09)';
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.2;
  for (const r of [ARENA.radius + 76, ARENA.radius + 168, ARENA.radius + 264]) {
    ctx.beginPath();
    ctx.arc(ARENA.cx, ARENA.cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Diagonal observatory sightlines outside the arena
  ctx.strokeStyle = 'rgba(130, 165, 230, 0.06)';
  for (let i = 0; i < 8; i++) {
    const a = (Math.PI * 2 * i) / 8 + Math.PI / 8;
    ctx.beginPath();
    ctx.moveTo(ARENA.cx + Math.cos(a) * (ARENA.radius + 24), ARENA.cy + Math.sin(a) * (ARENA.radius + 24));
    ctx.lineTo(ARENA.cx + Math.cos(a) * (ARENA.radius + 360), ARENA.cy + Math.sin(a) * (ARENA.radius + 360));
    ctx.stroke();
  }
  ctx.restore();

  // Subtle ambient starfield dust outside the gravity well
  for (let i = 0; i < 52; i++) {
    const sx = ((i * 239 + 97) % WIDTH);
    const sy = HUD_HEIGHT + ((i * 151 + 43) % (HEIGHT - HUD_HEIGHT));
    const d = Math.hypot(sx - ARENA.cx, sy - ARENA.cy);
    if (d > ARENA.radius + 22) {
      ctx.fillStyle = i % 5 === 0 ? 'rgba(255, 209, 102, 0.30)' : 'rgba(180, 205, 255, 0.22)';
      const sz = (i % 4 === 0) ? 2.4 : 1.4;
      ctx.fillRect(sx, sy, sz, sz);
    }
  }

  // Subtle corner telemetry accents
  ctx.fillStyle = 'rgba(162, 184, 220, 0.48)';
  ctx.font = '600 11px ui-monospace, monospace';
  ctx.textAlign = 'left';
  ctx.fillText('WASD / ARROWS  MOVE', 22, HEIGHT - 42);
  ctx.fillText('MOUSE / SPACE  PARRY-SLASH', 22, HEIGHT - 24);
  ctx.textAlign = 'right';
  ctx.fillText('SHIFT / R-CLICK  PHASE DASH', WIDTH - 22, HEIGHT - 42);
  ctx.fillText('E  OVERDRIVE   R  INSTANT RESTART', WIDTH - 22, HEIGHT - 24);
}

function drawSundialArena(ctx, world) {
  const { cx, cy, radius } = ARENA;

  ctx.save();
  // Warm subtle corona halo around the outer astrolabe ring
  const halo = ctx.createRadialGradient(cx, cy, radius - 14, cx, cy, radius + 34);
  halo.addColorStop(0, world.overdriveTimer > 0 ? 'rgba(0, 245, 212, 0.15)' : 'rgba(255, 209, 102, 0.12)');
  halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, radius + 34, 0, Math.PI * 2);
  ctx.fill();

  // Inner well fill with subtle radial depth
  const wellGrad = ctx.createRadialGradient(cx, cy, 18, cx, cy, radius);
  wellGrad.addColorStop(0, world.overdriveTimer > 0 ? '#0d1d2c' : '#10172b');
  wellGrad.addColorStop(1, '#080c18');
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = wellGrad;
  ctx.fill();

  // Concentric range circles + live Chain resonance ring
  ctx.strokeStyle = PALETTE.gridLine;
  ctx.lineWidth = 1.2;
  for (const frac of [0.33, 0.66]) {
    ctx.beginPath();
    ctx.arc(cx, cy, radius * frac, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (world.chain >= 3) {
    ctx.strokeStyle = world.chain >= 6 ? 'rgba(255, 209, 102, 0.16)' : 'rgba(0, 245, 212, 0.14)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([10, 14]);
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 0.84, world.time * 0.18, world.time * 0.18 + Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // 12 sundial spokes
  for (let i = 0; i < 12; i++) {
    const a = (Math.PI * 2 * i) / 12;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (radius * 0.16), cy + Math.sin(a) * (radius * 0.16));
    ctx.lineTo(cx + Math.cos(a) * radius, cy + Math.sin(a) * radius);
    ctx.strokeStyle = i % 3 === 0 ? PALETTE.gridAccent : PALETTE.gridLine;
    ctx.stroke();
  }

  // Astrolabe outer bezel: 72 degree ticks + cardinal degree markers
  const rimColor = world.overdriveTimer > 0 ? PALETTE.cyan : PALETTE.gold;
  for (let i = 0; i < 72; i++) {
    const a = (Math.PI * 2 * i) / 72;
    const major = i % 6 === 0;
    const inner = radius + 4;
    const outer = radius + (major ? 12 : 8);
    ctx.strokeStyle = major ? rimColor : 'rgba(255, 209, 102, 0.28)';
    ctx.lineWidth = major ? 1.8 : 1;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
    ctx.lineTo(cx + Math.cos(a) * outer, cy + Math.sin(a) * outer);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255, 209, 102, 0.42)';
  ctx.font = '700 10px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const cardinals = [['090°', 0], ['270°', Math.PI]];
  for (const [label, a] of cardinals) {
    ctx.fillText(label, cx + Math.cos(a) * (radius + 26), cy + Math.sin(a) * (radius + 26));
  }
  ctx.textBaseline = 'alphabetic';

  // Outer glowing rim (double-bezel observatory ring)
  ctx.shadowColor = rimColor;
  ctx.shadowBlur = 18;
  ctx.strokeStyle = rimColor;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.shadowBlur = 0;

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(cx, cy, radius - 5, 0, Math.PI * 2);
  ctx.stroke();

  // Center astrolabe medallion
  ctx.strokeStyle = 'rgba(255, 209, 102, 0.24)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(cx, cy, 24, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, 8, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawBeams(ctx, world) {
  for (const beam of world.beams) {
    const ex = beam.x + Math.cos(beam.angle) * beam.length;
    const ey = beam.y + Math.sin(beam.angle) * beam.length;
    ctx.save();
    if (!beam.active) {
      const progress = 1 - Math.max(0, beam.warmup / beam.warmupMax);
      ctx.setLineDash([12, 8]);
      ctx.strokeStyle = beam.color;
      ctx.globalAlpha = 0.35 + progress * 0.6;
      ctx.lineWidth = 2 + progress * 3;
      ctx.beginPath();
      ctx.moveTo(beam.x, beam.y);
      ctx.lineTo(ex, ey);
      ctx.stroke();
      ctx.setLineDash([]);
    } else {
      ctx.shadowColor = beam.color;
      ctx.shadowBlur = 22;
      ctx.strokeStyle = beam.color;
      ctx.lineWidth = beam.width + 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(beam.x, beam.y);
      ctx.lineTo(ex, ey);
      ctx.stroke();

      ctx.strokeStyle = PALETTE.white;
      ctx.lineWidth = beam.width * 0.45;
      ctx.beginPath();
      ctx.moveTo(beam.x, beam.y);
      ctx.lineTo(ex, ey);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawPlayer(ctx, world) {
  const p = world.player;

  // Motion trail
  for (let i = 0; i < p.trail.length; i++) {
    const t = p.trail[i];
    const alpha = ((i + 1) / p.trail.length) * (p.dashTimer > 0 ? 0.5 : 0.22);
    ctx.fillStyle = `rgba(0, 245, 212, ${alpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(t.x, t.y, p.radius * (0.4 + 0.5 * (i / p.trail.length)), 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle graze proximity ring
  ctx.save();
  ctx.strokeStyle = 'rgba(0, 245, 212, 0.16)';
  ctx.setLineDash([4, 6]);
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(p.x, p.y, PLAYER_CFG.grazeRadius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Active Parry Crescent!
  if (p.parryTimer > 0) {
    const isOverdrive = world.overdriveTimer > 0;
    const elapsed = PLAYER_CFG.parryDuration - p.parryTimer;
    const perfect = elapsed <= PLAYER_CFG.perfectWindow || isOverdrive;
    const reach = isOverdrive ? PLAYER_CFG.parryRadius + 24 : PLAYER_CFG.parryRadius;
    const halfArc = isOverdrive ? Math.PI : PLAYER_CFG.parryHalfArc;
    const arcColor = perfect ? PALETTE.gold : PALETTE.cyan;

    ctx.shadowColor = arcColor;
    ctx.shadowBlur = 24;
    ctx.strokeStyle = arcColor;
    ctx.lineWidth = perfect ? 10 : 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(p.x, p.y, reach, p.parryAngle - halfArc, p.parryAngle + halfArc);
    ctx.stroke();

    ctx.strokeStyle = PALETTE.white;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, reach, p.parryAngle - halfArc * 0.85, p.parryAngle + halfArc * 0.85);
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Translucent sweep sector
    ctx.fillStyle = perfect ? 'rgba(255, 209, 102, 0.16)' : 'rgba(0, 245, 212, 0.14)';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.arc(p.x, p.y, reach, p.parryAngle - halfArc, p.parryAngle + halfArc);
    ctx.closePath();
    ctx.fill();
  }

  // Invulnerability blink
  const blinking = p.invulnTimer > 0 && Math.floor(world.time * 20) % 2 === 0;
  if (!blinking) {
    ctx.translate(p.x, p.y);
    ctx.rotate(p.aimAngle);
    ctx.shadowColor = PALETTE.cyan;
    ctx.shadowBlur = 16;

    // Bold multi-part Solar Blade-Craft hull
    ctx.fillStyle = PALETTE.cyan;
    ctx.strokeStyle = PALETTE.white;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(p.radius + 7, 0);
    ctx.lineTo(-p.radius * 0.45, -p.radius * 1.02);
    ctx.lineTo(-p.radius * 0.85, -p.radius * 0.56);
    ctx.lineTo(-p.radius * 0.30, 0);
    ctx.lineTo(-p.radius * 0.85, p.radius * 0.56);
    ctx.lineTo(-p.radius * 0.45, p.radius * 1.02);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner obsidian cockpit recess & bright solar core
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#071422';
    ctx.beginPath();
    ctx.moveTo(p.radius * 0.42, 0);
    ctx.lineTo(-p.radius * 0.25, -p.radius * 0.42);
    ctx.lineTo(-p.radius * 0.25, p.radius * 0.42);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = PALETTE.white;
    ctx.beginPath();
    ctx.arc(3, 0, 4.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawEnemies(ctx, world) {
  for (const e of world.enemies) {
    ctx.save();
    ctx.translate(e.x, e.y);

    // Telegraph laser sight during windup
    if (e.windup > 0 && e.type !== 'lancer') {
      const pct = 1 - e.windup / e.windupMax;
      ctx.strokeStyle = e.color;
      ctx.globalAlpha = 0.25 + pct * 0.55;
      ctx.setLineDash([6, 6]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(e.angle) * 120, Math.sin(e.angle) * 120);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
    }

    const fillColor = e.flashTimer > 0 ? PALETTE.white : e.color;
    ctx.shadowColor = e.color;
    ctx.shadowBlur = e.type === 'eclipse' ? 24 : 14;
    ctx.fillStyle = fillColor;
    ctx.strokeStyle = PALETTE.white;
    ctx.lineWidth = 2.2;

    if (e.type === 'orbiter') {
      ctx.rotate(e.angle);
      drawPolygon(ctx, [
        [e.radius + 6, 0],
        [-e.radius * 0.55, -e.radius * 0.95],
        [-e.radius * 0.98, -e.radius * 0.45],
        [-e.radius * 0.45, 0],
        [-e.radius * 0.98, e.radius * 0.45],
        [-e.radius * 0.55, e.radius * 0.95],
      ]);
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#240714';
      drawPolygon(ctx, [[e.radius * 0.4, 0], [-e.radius * 0.35, -e.radius * 0.38], [-e.radius * 0.35, e.radius * 0.38]]);
    } else if (e.type === 'splitter') {
      ctx.rotate(e.spinAngle);
      drawRegularPolygon(ctx, 6, e.radius);
      // 3 twin-barrel sextant fins
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#241404';
      ctx.lineWidth = 3;
      for (let k = 0; k < 3; k++) {
        const a = (Math.PI * 2 * k) / 3;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * (e.radius * 0.45), Math.sin(a) * (e.radius * 0.45));
        ctx.lineTo(Math.cos(a) * (e.radius * 0.96), Math.sin(a) * (e.radius * 0.96));
        ctx.stroke();
      }
      ctx.fillStyle = '#2a1204';
      ctx.beginPath();
      ctx.arc(0, 0, e.radius * 0.44, 0, Math.PI * 2);
      ctx.fill();
    } else if (e.type === 'lancer') {
      ctx.rotate(e.angle);
      drawPolygon(ctx, [
        [e.radius + 14, 0],
        [e.radius * 0.15, -e.radius * 0.42],
        [-e.radius * 0.65, -e.radius * 0.86],
        [-e.radius * 0.92, 0],
        [-e.radius * 0.65, e.radius * 0.86],
        [e.radius * 0.15, e.radius * 0.42],
      ]);
      if (e.windup > 0) {
        ctx.fillStyle = PALETTE.white;
        ctx.beginPath();
        ctx.arc(e.radius + 10, 0, 5.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (e.type === 'warden') {
      ctx.rotate(e.angle);
      drawRegularPolygon(ctx, 4, e.radius + 3);
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#1d0d30';
      drawRegularPolygon(ctx, 4, e.radius * 0.56);
      // Dual-layer golden energy buckler
      ctx.shadowColor = PALETTE.gold;
      ctx.shadowBlur = 12;
      ctx.strokeStyle = PALETTE.gold;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(0, 0, e.radius + 9, -0.82, 0.82);
      ctx.stroke();
      ctx.strokeStyle = PALETTE.white;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, e.radius + 9, -0.68, 0.68);
      ctx.stroke();
    } else if (e.type === 'eclipse') {
      const { phase } = getEclipsePhase(e);
      const petals = phase >= 2 ? 6 : 4;
      // Orbiting solar corona petals
      ctx.save();
      ctx.rotate(-e.spinAngle * 1.25);
      for (let k = 0; k < petals; k++) {
        const pa = (Math.PI * 2 * k) / petals;
        ctx.save();
        ctx.rotate(pa);
        ctx.fillStyle = phase >= 2 ? PALETTE.coral : PALETTE.gold;
        ctx.strokeStyle = PALETTE.goldBright;
        ctx.lineWidth = 1.6;
        drawPolygon(ctx, [
          [e.radius + 20, 0],
          [e.radius + 4, -9],
          [e.radius + 8, 0],
          [e.radius + 4, 9],
        ]);
        ctx.restore();
      }
      ctx.restore();

      // Multi-ring rotating boss sentinel
      ctx.rotate(e.spinAngle);
      drawRegularPolygon(ctx, 8, e.radius);
      ctx.strokeStyle = PALETTE.goldBright;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, e.radius * 0.78, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#150d24';
      ctx.beginPath();
      ctx.arc(0, 0, e.radius * 0.58, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowColor = PALETTE.coral;
      ctx.shadowBlur = 16;
      ctx.fillStyle = e.flashTimer > 0 ? PALETTE.white : PALETTE.coral;
      ctx.beginPath();
      ctx.arc(0, 0, e.radius * 0.34, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.goldBright;
      ctx.beginPath();
      ctx.arc(0, 0, e.radius * 0.14, 0, Math.PI * 2);
      ctx.fill();
    }

    // Center white eye for crisp readability
    if (e.type !== 'eclipse') {
      ctx.shadowBlur = 0;
      ctx.fillStyle = PALETTE.white;
      ctx.beginPath();
      ctx.arc(0, 0, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Multi-HP pip indicator above tougher enemies
    if (e.maxHp > 1 && e.type !== 'eclipse') {
      ctx.shadowBlur = 0;
      ctx.rotate(-ctx.getTransform().a * 0); // already reset via save/restore below
    }
    ctx.restore();

    if (e.maxHp > 1 && e.type !== 'eclipse') {
      const pipW = 8;
      const gap = 3;
      const total = e.maxHp * pipW + (e.maxHp - 1) * gap;
      for (let h = 0; h < e.maxHp; h++) {
        ctx.fillStyle = h < e.hp ? PALETTE.gold : 'rgba(255,255,255,0.18)';
        ctx.fillRect(e.x - total * 0.5 + h * (pipW + gap), e.y - e.radius - 13, pipW, 4);
      }
    }
  }
}

function drawProjectiles(ctx, world) {
  for (const b of world.projectiles) {
    ctx.save();
    // Crisp glowing tail
    if (b.trail.length > 1) {
      ctx.strokeStyle = b.color;
      ctx.lineWidth = b.supercharged ? 6 : 3.5;
      ctx.globalAlpha = 0.45;
      ctx.beginPath();
      ctx.moveTo(b.trail[0].x, b.trail[0].y);
      for (let i = 1; i < b.trail.length; i++) {
        ctx.lineTo(b.trail[i].x, b.trail[i].y);
      }
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    ctx.shadowColor = b.color;
    ctx.shadowBlur = b.supercharged ? 22 : 12;
    ctx.fillStyle = b.color;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    ctx.fill();

    // High-contrast white core
    ctx.fillStyle = PALETTE.white;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius * 0.48, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawShards(ctx, world) {
  ctx.save();
  for (const s of world.shards) {
    ctx.translate(s.x, s.y);
    ctx.rotate(world.time * 4 + s.age * 3);
    ctx.fillStyle = PALETTE.gold;
    ctx.shadowColor = PALETTE.gold;
    ctx.shadowBlur = 10;
    ctx.fillRect(-4.5, -4.5, 9, 9);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }
  ctx.restore();
}

function drawRings(ctx, world) {
  for (const r of world.rings) {
    const t = Math.min(1, r.age / r.duration);
    const rad = r.r0 + (r.r1 - r.r0) * (1 - (1 - t) ** 2);
    ctx.save();
    ctx.strokeStyle = r.color;
    ctx.globalAlpha = (1 - t) * 0.85;
    ctx.lineWidth = 3 * (1 - t) + 1;
    ctx.beginPath();
    ctx.arc(r.x, r.y, rad, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawParticles(ctx, world) {
  for (const pt of world.particles) {
    const a = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.globalAlpha = a;
    ctx.fillRect(pt.x - pt.size * 0.5, pt.y - pt.size * 0.5, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;
}

function drawPopups(ctx, world) {
  ctx.save();
  ctx.textAlign = 'center';
  for (const pop of world.popups) {
    const alpha = Math.max(0, 1 - pop.age / pop.duration);
    ctx.globalAlpha = alpha;
    ctx.font = `800 ${Math.round(15 * pop.scale)}px ui-monospace, monospace`;
    ctx.fillStyle = '#05070e';
    ctx.fillText(pop.text, pop.x + 1.5, pop.y + 1.5);
    ctx.fillStyle = pop.color;
    ctx.fillText(pop.text, pop.x, pop.y);
  }
  ctx.restore();
}

function drawBossBar(ctx, world) {
  const boss = world.enemies.find((e) => e.type === 'eclipse');
  if (!boss) return;
  const { label } = getEclipsePhase(boss);
  const barW = 460;
  const barH = 14;
  const x = (WIDTH - barW) * 0.5;
  const y = HEIGHT - 32;

  ctx.save();
  ctx.fillStyle = 'rgba(6, 9, 18, 0.92)';
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 1.6;
  ctx.fillRect(x - 4, y - 4, barW + 8, barH + 8);
  ctx.strokeRect(x - 4, y - 4, barW + 8, barH + 8);

  const pct = Math.max(0, boss.hp / boss.maxHp);
  const fillGrad = ctx.createLinearGradient(x, y, x + barW, y);
  fillGrad.addColorStop(0, PALETTE.coral);
  fillGrad.addColorStop(1, PALETTE.amber);
  ctx.fillStyle = fillGrad;
  ctx.fillRect(x, y, barW * pct, barH);

  // 3-phase threshold notches (34% and 67%)
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 1.5;
  for (const frac of [0.34, 0.67]) {
    const nx = x + barW * frac;
    ctx.beginPath();
    ctx.moveTo(nx, y - 2);
    ctx.lineTo(nx, y + barH + 2);
    ctx.stroke();
  }

  ctx.fillStyle = PALETTE.gold;
  ctx.font = '800 12px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`ECLIPSE CORE  •  ${label}  (${boss.hp}/${boss.maxHp})`, WIDTH * 0.5, y - 10);
  ctx.restore();
}

function drawTopHud(ctx, world, audioMuted) {
  ctx.save();
  ctx.fillStyle = PALETTE.hudBg;
  ctx.fillRect(0, 0, WIDTH, HUD_HEIGHT);
  ctx.strokeStyle = PALETTE.hudBorder;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, HUD_HEIGHT);
  ctx.lineTo(WIDTH, HUD_HEIGHT);
  ctx.stroke();

  // Left: SCORE & HI-SCORE
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '700 11px ui-monospace, monospace';
  ctx.fillText('SCORE', 26, 20);
  ctx.fillStyle = PALETTE.white;
  ctx.font = '800 24px ui-monospace, monospace';
  ctx.fillText(String(world.score).padStart(7, '0'), 26, 46);

  ctx.fillStyle = PALETTE.muted;
  ctx.font = '700 11px ui-monospace, monospace';
  ctx.fillText('HIGH', 190, 20);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = '800 20px ui-monospace, monospace';
  ctx.fillText(String(world.highScore).padStart(7, '0'), 190, 44);

  // Center: WAVE badge, STYLE RANK, & CHAIN multiplier pill
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '700 11px ui-monospace, monospace';
  ctx.fillText('WAVE', WIDTH * 0.37, 20);
  ctx.fillStyle = PALETTE.cyan;
  ctx.font = '800 24px ui-monospace, monospace';
  ctx.fillText(String(world.wave).padStart(2, '0'), WIDTH * 0.37, 46);

  const rank = getStyleRank(world);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '700 11px ui-monospace, monospace';
  ctx.fillText('RANK', WIDTH * 0.445, 20);
  ctx.fillStyle = rank.color;
  ctx.font = '900 24px ui-monospace, monospace';
  ctx.fillText(rank.grade, WIDTH * 0.445, 46);

  // Chain pill
  const chainColor = world.chain >= 6 ? PALETTE.gold : world.chain >= 3 ? PALETTE.cyan : PALETTE.white;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
  ctx.strokeStyle = chainColor;
  ctx.lineWidth = 1.6;
  roundRect(ctx, WIDTH * 0.50, 10, 130, 38, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = chainColor;
  ctx.font = '800 19px ui-monospace, monospace';
  ctx.fillText(`CHAIN x${world.chain}`, WIDTH * 0.50 + 65, 35);

  if (world.chain > 1) {
    const pct = Math.max(0, world.chainTimer / SCORE_CFG.chainDecayTime);
    ctx.fillStyle = chainColor;
    ctx.fillRect(WIDTH * 0.50 + 6, 43, 118 * pct, 3);
  }

  // Overdrive charge meter
  const odX = WIDTH * 0.65;
  const odW = 165;
  const odReady = world.overdriveCharge >= SCORE_CFG.overdriveMax || world.overdriveTimer > 0;
  ctx.textAlign = 'left';
  ctx.fillStyle = odReady ? PALETTE.cyan : PALETTE.muted;
  ctx.font = '700 11px ui-monospace, monospace';
  ctx.fillText(world.overdriveTimer > 0 ? 'OVERDRIVE ACTIVE!' : odReady ? 'OVERDRIVE READY [E]' : 'OVERDRIVE', odX, 20);
  ctx.fillStyle = 'rgba(255,255,255,0.09)';
  ctx.fillRect(odX, 29, odW, 14);
  const odPct = world.overdriveTimer > 0
    ? world.overdriveTimer / SCORE_CFG.overdriveDuration
    : world.overdriveCharge / SCORE_CFG.overdriveMax;
  ctx.fillStyle = odReady ? PALETTE.cyan : PALETTE.gold;
  ctx.fillRect(odX, 29, odW * Math.min(1, odPct), 14);
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.strokeRect(odX, 29, odW, 14);

  // Right corner: LIVES diamonds + audio indicator
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '700 11px ui-monospace, monospace';
  ctx.fillText('LIVES', WIDTH - 94, 20);

  for (let i = 0; i < PLAYER_CFG.maxLives; i++) {
    const lx = WIDTH - 144 + i * 28;
    const ly = 37;
    const alive = i < world.player.lives;
    ctx.save();
    ctx.translate(lx, ly);
    ctx.fillStyle = alive ? PALETTE.cyan : 'rgba(255,255,255,0.08)';
    ctx.strokeStyle = alive ? PALETTE.white : 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 1.8;
    if (alive) {
      ctx.shadowColor = PALETTE.cyan;
      ctx.shadowBlur = 10;
    }
    drawPolygon(ctx, [[0, -9], [9, 0], [0, 9], [-9, 0]]);
    ctx.restore();
  }

  ctx.textAlign = 'right';
  ctx.fillStyle = audioMuted ? PALETTE.coral : PALETTE.muted;
  ctx.font = '700 11px ui-monospace, monospace';
  ctx.fillText(audioMuted ? '[M] MUTE' : '[M] SFX', WIDTH - 20, 38);
  ctx.restore();
}

function drawWaveBanner(ctx, world) {
  const alpha = Math.min(1, world.waveBannerTimer);
  const isBoss = world.wave % 5 === 0;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.font = '900 32px ui-monospace, monospace';
  ctx.fillStyle = isBoss ? PALETTE.gold : PALETTE.cyan;
  ctx.shadowColor = isBoss ? PALETTE.gold : PALETTE.cyan;
  ctx.shadowBlur = 18;
  ctx.fillText(isBoss ? `WAVE ${String(world.wave).padStart(2, '0')} — ECLIPSE BOSS` : `WAVE ${String(world.wave).padStart(2, '0')}`, ARENA.cx, HUD_HEIGHT + 56);
  ctx.restore();
}

function drawTitleOverlay(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(5, 7, 14, 0.72)';
  ctx.fillRect(0, HUD_HEIGHT, WIDTH, HEIGHT - HUD_HEIGHT);

  const cardW = 680;
  const cardH = 380;
  const cx = WIDTH * 0.5;
  const cy = HUD_HEIGHT + (HEIGHT - HUD_HEIGHT) * 0.5;

  ctx.fillStyle = 'rgba(10, 15, 30, 0.92)';
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 2.5;
  ctx.shadowColor = 'rgba(255, 209, 102, 0.35)';
  ctx.shadowBlur = 30;
  roundRect(ctx, cx - cardW * 0.5, cy - cardH * 0.5, cardW, cardH, 12);
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;

  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = '900 62px ui-monospace, monospace';
  ctx.fillText('PARRYWELL', cx, cy - 92);

  ctx.fillStyle = PALETTE.cyan;
  ctx.font = '700 16px ui-monospace, monospace';
  ctx.fillText('SOLAR DEFLECTION ARCADE — NO GUN. ONLY YOUR BLADE.', cx, cy - 52);

  // 10-second rule strip
  const rules = [
    ['DEFLECT BOLTS', 'Time your Parry Arc to reflect enemy shots as piercing Gold Superbolts.'],
    ['RISK = CHAIN', 'Perfect parries & close-call grazes build x12 Chain & Overdrive 360°.'],
    ['CONTROLS', 'WASD / Arrows Move  •  Mouse / Space Parry  •  Shift / R-Click Dash'],
  ];
  rules.forEach(([head, body], idx) => {
    const ry = cy - 4 + idx * 44;
    ctx.fillStyle = PALETTE.gold;
    ctx.font = '800 13px ui-monospace, monospace';
    ctx.fillText(head, cx, ry);
    ctx.fillStyle = PALETTE.white;
    ctx.font = '500 13px ui-monospace, monospace';
    ctx.fillText(body, cx, ry + 18);
  });

  // Pulsing start CTA
  const pulse = 0.75 + 0.25 * Math.sin(world.time * 5);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = PALETTE.cyan;
  roundRect(ctx, cx - 190, cy + 124, 380, 44, 8);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#05070e';
  ctx.font = '900 18px ui-monospace, monospace';
  ctx.fillText('PRESS SPACE OR CLICK TO PLAY', cx, cy + 152);
  ctx.restore();
}

function drawGameOverOverlay(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(5, 7, 14, 0.68)';
  ctx.fillRect(0, HUD_HEIGHT, WIDTH, HEIGHT - HUD_HEIGHT);

  // Highlight exact fatal hit location on the frozen arena (zero overlap with Game Over card)
  if (world.deathInfo) {
    const { x, y, killer } = world.deathInfo;
    ctx.save();
    ctx.strokeStyle = PALETTE.coral;
    ctx.shadowColor = PALETTE.coral;
    ctx.shadowBlur = 18;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, 26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 36, y);
    ctx.lineTo(x - 16, y);
    ctx.moveTo(x + 16, y);
    ctx.lineTo(x + 36, y);
    ctx.moveTo(x, y - 36);
    ctx.lineTo(x, y - 16);
    ctx.moveTo(x, y + 16);
    ctx.lineTo(x, y + 36);
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Clean leader callout tag to the left-top so it never touches the right-hand summary card
    const tagX = Math.max(125, x - 34);
    const tagY = Math.max(HUD_HEIGHT + 36, y - 56);
    ctx.strokeStyle = PALETTE.coral;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x - 14, y - 22);
    ctx.lineTo(tagX, tagY + 8);
    ctx.stroke();
    ctx.fillStyle = 'rgba(14, 8, 18, 0.92)';
    roundRect(ctx, tagX - 108, tagY - 14, 216, 24, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PALETTE.coral;
    ctx.font = '800 12px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`FATAL HIT: ${killer}`, tagX, tagY + 2);
    ctx.restore();
  }

  const cardW = 490;
  const cardH = 348;
  const cx = WIDTH * 0.5 + 145;
  const cy = HUD_HEIGHT + (HEIGHT - HUD_HEIGHT) * 0.5;

  ctx.fillStyle = 'rgba(10, 14, 26, 0.94)';
  ctx.strokeStyle = PALETTE.coral;
  ctx.lineWidth = 2.5;
  roundRect(ctx, cx - cardW * 0.5, cy - cardH * 0.5, cardW, cardH, 12);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.coral;
  ctx.font = '900 46px ui-monospace, monospace';
  ctx.fillText('GAME OVER', cx, cy - 108);

  if (world.deathInfo) {
    ctx.fillStyle = PALETTE.gold;
    ctx.font = '800 13px ui-monospace, monospace';
    ctx.fillText(`KILLED BY: ${world.deathInfo.killer} (${world.deathInfo.detail})`, cx, cy - 72);
  }

  // Final Score spotlight
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '700 12px ui-monospace, monospace';
  ctx.fillText('FINAL SCORE', cx, cy - 38);
  ctx.fillStyle = PALETTE.white;
  ctx.font = '900 44px ui-monospace, monospace';
  ctx.fillText(world.score.toLocaleString('en-US'), cx, cy + 8);

  // 5-column risk-reward stats breakdown
  const stats = [
    ['HIGH', world.highScore.toLocaleString('en-US')],
    ['WAVE', String(world.wave).padStart(2, '0')],
    ['CHAIN', `x${world.maxChain}`],
    ['PARRIES', String(world.parries)],
    ['GRAZES', String(world.grazes)],
  ];
  stats.forEach(([label, val], idx) => {
    const sx = cx - 196 + idx * 98;
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '700 11px ui-monospace, monospace';
    ctx.fillText(label, sx, cy + 48);
    ctx.fillStyle = idx === 4 ? PALETTE.gold : PALETTE.cyan;
    ctx.font = '800 17px ui-monospace, monospace';
    ctx.fillText(val, sx, cy + 70);
  });

  // Instant restart button
  ctx.fillStyle = PALETTE.gold;
  roundRect(ctx, cx - 205, cy + 104, 410, 44, 8);
  ctx.fill();
  ctx.fillStyle = '#05070e';
  ctx.font = '900 16px ui-monospace, monospace';
  ctx.fillText('PRESS R OR SPACE — INSTANT RESTART', cx, cy + 132);
  ctx.restore();
}

function drawPolygon(ctx, pts) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function drawRegularPolygon(ctx, sides, radius) {
  ctx.beginPath();
  for (let i = 0; i < sides; i++) {
    const a = (Math.PI * 2 * i) / sides;
    const x = Math.cos(a) * radius;
    const y = Math.sin(a) * radius;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}
