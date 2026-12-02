// Arena dimensions, physics constants, scoring tiers, and high-contrast palette.

export const WIDTH = 1280;
export const HEIGHT = 720;
export const HUD_HEIGHT = 58;

export const ARENA = {
  cx: WIDTH * 0.5,
  cy: HUD_HEIGHT + (HEIGHT - HUD_HEIGHT) * 0.5,
  radius: 306,
};

export const PLAYER_CFG = {
  radius: 15,
  speed: 350,
  dashSpeed: 880,
  dashDuration: 0.13,
  dashCooldown: 0.95,
  parryDuration: 0.19,
  perfectWindow: 0.095,
  parryCooldown: 0.27,
  parryRadius: 68,
  parryHalfArc: 1.08,
  grazeRadius: 42,
  invulnDuration: 1.15,
  maxLives: 3,
  inputBuffer: 0.09,
};

export const SCORE_CFG = {
  parryBase: 150,
  perfectParryBase: 320,
  killBase: 250,
  superKillBonus: 200,
  bossKillBase: 2500,
  shardValue: 120,
  grazeValue: 65,
  waveClearBase: 500,
  maxChain: 12,
  chainDecayTime: 4.6,
  overdriveMax: 100,
  overdriveDuration: 3.6,
};

export const PALETTE = {
  bgDeep: '#070a13',
  bgWell: '#0b1020',
  gridLine: 'rgba(130, 165, 230, 0.09)',
  gridAccent: 'rgba(255, 209, 102, 0.18)',
  hudBg: 'rgba(6, 9, 18, 0.92)',
  hudBorder: 'rgba(255, 209, 102, 0.25)',
  cyan: '#00f5d4',
  cyanSoft: 'rgba(0, 245, 212, 0.24)',
  gold: '#ffd166',
  goldBright: '#fff4c2',
  coral: '#ff3b6b',
  coralGlow: 'rgba(255, 59, 107, 0.35)',
  amber: '#ff9f1c',
  magenta: '#f72585',
  violet: '#9d4edd',
  white: '#f8fafc',
  muted: '#8ea0c2',
};

export const ENEMY_SPECS = {
  orbiter: {
    label: 'ORBITER DRONE',
    color: PALETTE.coral,
    radius: 17,
    hp: 1,
    speed: 112,
    fireRate: 2.05,
    windup: 0.48,
    score: 250,
  },
  splitter: {
    label: 'SPLITTER HEX',
    color: PALETTE.amber,
    radius: 20,
    hp: 2,
    speed: 86,
    fireRate: 2.45,
    windup: 0.56,
    score: 360,
  },
  lancer: {
    label: 'LANCER NEEDLE',
    color: PALETTE.magenta,
    radius: 16,
    hp: 1,
    speed: 132,
    fireRate: 3.0,
    windup: 0.85,
    score: 480,
  },
  warden: {
    label: 'WARDEN AEGIS',
    color: PALETTE.violet,
    radius: 22,
    hp: 3,
    speed: 74,
    fireRate: 2.35,
    windup: 0.52,
    score: 560,
  },
  eclipse: {
    label: 'ECLIPSE CORE',
    color: PALETTE.gold,
    radius: 44,
    hp: 18,
    speed: 48,
    fireRate: 1.55,
    windup: 0.65,
    score: 2500,
  },
};
