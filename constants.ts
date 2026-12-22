import {SpriteConfig} from './utils/helper';

/**
 * EVOSNAKE configuration.
 * All dimensions & aspect ratios are derived directly from read_assets_metadata.
 */
export const CONFIG = {
  // Core Game
  title: {
    value: 'EVOSNAKE',
    type: 'string',
    label: 'Game Title',
    group: 'GAME',
  },
  playerSprite: {
    value: undefined as SpriteConfig | undefined,
    type: 'sprite',
    label: 'Player Sprite',
    group: 'Visuals',
  },
  baseCanvasWidth: {
    value: 1376,
    type: 'number',
    label: 'Base Canvas Width',
    group: 'GAME',
  },
  baseCanvasHeight: {
    value: 768,
    type: 'number',
    label: 'Base Canvas Height',
    group: 'GAME',
  },

  // System Constants
  targetFPS: {
    value: 60,
    type: 'number',
    label: 'Target FPS',
    group: 'SYSTEM',
  },
  stepMs: {
    value: 1000 / 60,
    type: 'number',
    label: 'Step MS',
    group: 'SYSTEM',
  },
  maxSubSteps: {
    value: 5,
    type: 'number',
    label: 'Max Sub Steps',
    group: 'SYSTEM',
  },

  // Theme
  backgroundColor: {
    value: '#142419',
    type: 'color',
    label: 'Background Color',
    group: 'THEME',
  },
  primaryColor: {
    value: '#22c55e',
    type: 'color',
    label: 'Primary Color',
    group: 'THEME',
  },
  secondaryColor: {
    value: '#f59e0b',
    type: 'color',
    label: 'Orange Gold Accent',
    group: 'THEME',
  },
  dangerColor: {
    value: '#dc2626',
    type: 'color',
    label: 'Danger Color',
    group: 'THEME',
  },
  fontFamily: {
    value: "'Fredoka', 'Nunito', system-ui, sans-serif",
    type: 'string',
    label: 'Font Family',
    group: 'THEME',
  },

  // Audio
  defaultMusicVolume: {
    value: 0.35,
    type: 'number',
    label: 'Default Music Volume',
    group: 'AUDIO',
  },
  defaultSfxVolume: {
    value: 0.6,
    type: 'number',
    label: 'Default SFX Volume',
    group: 'AUDIO',
  },

  // Controls
  swipeThresholdPx: {
    value: 20,
    type: 'number',
    label: 'Swipe Threshold PX',
    group: 'CONTROLS',
  },

  // Expanded arena bounds matching the thin outer stone curbs & narrow hedges
  // of the updated arena_background.png (1376x768)
  arenaPadLeft: {
    value: 62,
    type: 'number',
    label: 'Arena Left Padding',
    group: 'World',
  },
  arenaPadRight: {
    value: 62,
    type: 'number',
    label: 'Arena Right Padding',
    group: 'World',
  },
  arenaPadTop: {
    value: 56,
    type: 'number',
    label: 'Arena Top Padding',
    group: 'World',
  },
  arenaPadBottom: {
    value: 56,
    type: 'number',
    label: 'Arena Bottom Padding',
    group: 'World',
  },

  // Gameplay & Progression Rules
  maxHealth: {
    value: 100,
    type: 'number',
    label: 'Starting Max Health',
    group: 'Rules',
  },
  maxShield: {
    value: 100,
    type: 'number',
    label: 'Maximum Shield Bar',
    group: 'Rules',
  },
  healFruitRatio: {
    value: 0.28,
    type: 'number',
    label: 'Heal Fruit Max HP Restore Ratio',
    group: 'Rules',
  },
  shieldFruitGain: {
    value: 40,
    type: 'number',
    label: 'Shield Fruit Charge Gain',
    group: 'Rules',
  },
  healFruitSpawnInterval: {
    value: 12.5,
    type: 'number',
    label: 'Heal Fruit Spawn Interval (s)',
    group: 'Rules',
  },
  shieldFruitSpawnInterval: {
    value: 14.5,
    type: 'number',
    label: 'Shield Fruit Spawn Interval (s)',
    group: 'Rules',
  },
  healthPerUpgrade: {
    value: 50,
    type: 'number',
    label: 'Health Per Upgrade',
    group: 'Rules',
  },
  armorPerUpgrade: {
    value: 0.2,
    type: 'number',
    label: 'Armor Per Upgrade',
    group: 'Rules',
  },
  speedPerUpgrade: {
    value: 0.15,
    type: 'number',
    label: 'Speed Per Upgrade',
    group: 'Rules',
  },
  cooldownPerUpgrade: {
    value: 0.15,
    type: 'number',
    label: 'Cooldown Reduction Per Upgrade',
    group: 'Rules',
  },
  fruitsPerEvolution: {
    value: 20,
    type: 'number',
    label: 'Fruits Per Evolution',
    group: 'Rules',
  },
  maxEvolutionLevel: {
    value: 5,
    type: 'number',
    label: 'Max Evolution Level',
    group: 'Rules',
  },
  initialSnakeLength: {
    value: 7,
    type: 'number',
    label: 'Starting Snake Body Length',
    group: 'Rules',
  },
  baseMoveSpeed: {
    value: 245,
    type: 'number',
    label: 'Base Snake Speed',
    group: 'Rules',
  },
  venomCooldownBase: {
    value: 0.44,
    type: 'number',
    label: 'Venom Bolt Cooldown',
    group: 'Rules',
  },
  venomSpeed: {
    value: 780,
    type: 'number',
    label: 'Venom Bolt Speed',
    group: 'Rules',
  },
  dashSpeedMult: {
    value: 2.75,
    type: 'number',
    label: 'Dash Speed Multiplier',
    group: 'Rules',
  },
  dashDuration: {
    value: 0.3,
    type: 'number',
    label: 'Dash Duration (s)',
    group: 'Rules',
  },
  dashCooldown: {
    value: 2.7,
    type: 'number',
    label: 'Dash Cooldown (s)',
    group: 'Rules',
  },
  dashRamDamage: {
    value: 34,
    type: 'number',
    label: 'Dash Ramming Damage',
    group: 'Rules',
  },
  invulnDuration: {
    value: 1.1,
    type: 'number',
    label: 'Hit Invulnerability (s)',
    group: 'Rules',
  },
  wallDamage: {
    value: 16,
    type: 'number',
    label: 'Wall Hit Damage',
    group: 'Rules',
  },
  selfDamage: {
    value: 14,
    type: 'number',
    label: 'Self Bite Damage',
    group: 'Rules',
  },
  minionDamage: {
    value: 15,
    type: 'number',
    label: 'Minion Contact Damage',
    group: 'Rules',
  },
  bossContactDamage: {
    value: 24,
    type: 'number',
    label: 'Boss Contact Damage',
    group: 'Rules',
  },
  bossOrbDamage: {
    value: 18,
    type: 'number',
    label: 'Boss Orb Damage',
    group: 'Rules',
  },
  postEvoHeal: {
    value: 14,
    type: 'number',
    label: 'Post-Evo 5 Coin Cycle Heal',
    group: 'Rules',
  },
  minionCoinReward: {
    value: 1,
    type: 'number',
    label: 'Coins Per Minion Defeated',
    group: 'Rules',
  },
  bossVictoryCoinBonus: {
    value: 15,
    type: 'number',
    label: 'Coins Bonus For Defeating Boss',
    group: 'Rules',
  },
  fruitSpawnCount: {
    value: 5,
    type: 'number',
    label: 'Active Fruits Target',
    group: 'Rules',
  },
  minionSpawnInterval: {
    value: 4.8,
    type: 'number',
    label: 'Minion Spawn Interval (s)',
    group: 'Rules',
  },
  bossWarningDuration: {
    value: 1.5,
    type: 'number',
    label: 'Boss Warning Duration (s)',
    group: 'Rules',
  },
  bossBaseHp: {
    value: 420,
    type: 'number',
    label: 'Boss Base HP',
    group: 'Rules',
  },

  // Assets (derived from read_assets_metadata, slightly scaled down for spacious arena)
  assetArenaAspectRatio: {
    value: 1.792,
    type: 'number',
    label: 'Arena Background Aspect Ratio',
    group: 'ASSETS',
  },
  assetArenaWidth: {
    value: 1376,
    type: 'number',
    label: 'Arena Background Width',
    group: 'ASSETS',
  },
  assetArenaHeight: {
    value: 768,
    type: 'number',
    label: 'Arena Background Height',
    group: 'ASSETS',
  },
  assetFruitAspectRatio: {
    value: 0.926,
    type: 'number',
    label: 'Fruit Aspect Ratio',
    group: 'ASSETS',
  },
  assetFruitSize: {
    value: 36,
    type: 'number',
    label: 'Fruit Draw Size',
    group: 'ASSETS',
  },
  assetHealFruitAspectRatio: {
    value: 1.065,
    type: 'number',
    label: 'Heal Fruit Aspect Ratio',
    group: 'ASSETS',
  },
  assetShieldFruitAspectRatio: {
    value: 1.057,
    type: 'number',
    label: 'Shield Fruit Aspect Ratio',
    group: 'ASSETS',
  },
  assetSpecialFruitSize: {
    value: 40,
    type: 'number',
    label: 'Special Fruit Draw Size',
    group: 'ASSETS',
  },
  assetCoinAspectRatio: {
    value: 1.024,
    type: 'number',
    label: 'Coin Aspect Ratio',
    group: 'ASSETS',
  },
  assetCoinSize: {
    value: 34,
    type: 'number',
    label: 'Coin Draw Size',
    group: 'ASSETS',
  },
  assetVenomAspectRatio: {
    value: 2.058,
    type: 'number',
    label: 'Venom Bolt Aspect Ratio',
    group: 'ASSETS',
  },
  assetVenomLength: {
    value: 58,
    type: 'number',
    label: 'Venom Bolt Length',
    group: 'ASSETS',
  },
  assetVenomHeight: {
    value: 28,
    type: 'number',
    label: 'Venom Bolt Height',
    group: 'ASSETS',
  },
  assetOrbAspectRatio: {
    value: 1.019,
    type: 'number',
    label: 'Enemy Orb Aspect Ratio',
    group: 'ASSETS',
  },
  assetOrbSize: {
    value: 28,
    type: 'number',
    label: 'Enemy Orb Size',
    group: 'ASSETS',
  },
  assetBeetleAspectRatio: {
    value: 1.118,
    type: 'number',
    label: 'Spore Beetle Aspect Ratio',
    group: 'ASSETS',
  },
  assetWaspAspectRatio: {
    value: 1.497,
    type: 'number',
    label: 'Dart Wasp Aspect Ratio',
    group: 'ASSETS',
  },
  assetBossAspectRatio: {
    value: 1.26,
    type: 'number',
    label: 'Boss Base Aspect Ratio',
    group: 'ASSETS',
  },
};

// Merge customized config values if present (injected by Playground)
const {playgroundConfig} = globalThis as {
  playgroundConfig?: Record<string, unknown>;
};
if (playgroundConfig) {
  for (const [key, value] of Object.entries(playgroundConfig)) {
    if (key in CONFIG) {
      Object.assign(CONFIG[key as keyof typeof CONFIG], {value});
    }
  }
}

export type ConfigKey = keyof typeof CONFIG;

export function getConfig<K extends ConfigKey>(
  key: K,
): (typeof CONFIG)[K]['value'] {
  return CONFIG[key].value;
}

export const THEME = {
  bgDeep: '#0f1c14',
  bgPanel: '#16291d',
  bgCard: '#1e3626',
  borderGold: '#f59e0b',
  borderEmerald: '#22c55e',
  textCream: '#f8f5e8',
  textSage: '#c6dccb',
  ruby: '#ef4444',
  amber: '#f59e0b',
  cyan: '#38bdf8',
  venom: '#4ade80',
};

export const UPGRADE_COSTS = [2, 4, 8] as const;

/**
 * 5 authentic, 100% cohesive 2D cartoon-vector snake evolution stages.
 * All anatomy (head, hood/brow ridges, scales, veins, tongue, tail) is rendered
 * seamlessly from one unified palette & outline style.
 * Stage 1 now has Quick Fang Spit + Dash Strike immediately!
 * Stage 2+ unlock unique Special Evolution Attacks.
 */
export const EVO_META = [
  {
    level: 1,
    name: 'Meadow Viper',
    shortDesc: 'Olive & golden-brown diamond scales',
    attackLabel: 'Quick Fang Spit',
    specialLabel: 'EVO 2 LOCKED',
    specialDesc: 'Unlocks at Stage 2',
    specialCooldown: 0,
    bodyColor: '#6b8e3d',
    bodyDark: '#3f5a20',
    highlightColor: '#98ba5a',
    outlineColor: '#1a2610',
    patternColor: '#c99c4a',
    patternEdge: '#4c3818',
    veinColor: '#d9b566',
    eyeIris: '#facc15',
    eyeGlow: false,
    accentColor: '#a3e635',
    neckHalfWidth: 9.2,
    bodyMaxHalfWidth: 11.8,
    headHalfWidth: 13.8,
    headLen: 26,
    tailTipWidth: 1.8,
    hoodFlare: 0,
    browRidges: false,
    segSpacing: 17,
    boltDamage: 18,
    boltWidth: 0.78,
    boltPierce: 0,
    boltCount: 1,
    boltSpread: 0,
    cooldownMult: 1.05,
    speedBonus: 1.0,
  },
  {
    level: 2,
    name: 'Emerald Python',
    shortDesc: 'Upgraded spit & unlocks Coil Shockwave!',
    attackLabel: 'Upgraded Venom Spit',
    specialLabel: 'Coil Shockwave',
    specialDesc: 'Radial knockback & damage wave',
    specialCooldown: 5.5,
    bodyColor: '#16a34a',
    bodyDark: '#0b5c2b',
    highlightColor: '#4ade80',
    outlineColor: '#092414',
    patternColor: '#fde68a',
    patternEdge: '#15803d',
    veinColor: '#86efac',
    eyeIris: '#fef08a',
    eyeGlow: false,
    accentColor: '#4ade80',
    neckHalfWidth: 10.2,
    bodyMaxHalfWidth: 13.2,
    headHalfWidth: 15.2,
    headLen: 28,
    tailTipWidth: 2.0,
    hoodFlare: 0,
    browRidges: false,
    segSpacing: 18,
    boltDamage: 28,
    boltWidth: 1.0,
    boltPierce: 0,
    boltCount: 1,
    boltSpread: 0,
    cooldownMult: 0.96,
    speedBonus: 1.07,
  },
  {
    level: 3,
    name: 'Obsidian King Cobra',
    shortDesc: 'Piercing bolt & Cobra Triad Spit!',
    attackLabel: 'Venom Bolt',
    specialLabel: 'Cobra Triad Spit',
    specialDesc: '3-way piercing venom fan spread',
    specialCooldown: 5.0,
    bodyColor: '#1f2b30',
    bodyDark: '#0d1417',
    highlightColor: '#2d6a4f',
    outlineColor: '#070a0c',
    patternColor: '#40916c',
    patternEdge: '#d4a359',
    veinColor: '#eab308',
    eyeIris: '#fbbf24',
    eyeGlow: true,
    accentColor: '#fbbf24',
    neckHalfWidth: 11.2,
    bodyMaxHalfWidth: 14.2,
    headHalfWidth: 16.0,
    headLen: 30,
    tailTipWidth: 2.2,
    hoodFlare: 11.5,
    browRidges: false,
    segSpacing: 19,
    boltDamage: 42,
    boltWidth: 1.28,
    boltPierce: 1,
    boltCount: 1,
    boltSpread: 0,
    cooldownMult: 0.88,
    speedBonus: 1.13,
  },
  {
    level: 4,
    name: 'Crimson Horned Viper',
    shortDesc: 'Twin-Fang Barrage, Acid Burst & Scorch Dash!',
    attackLabel: 'Twin-Fang Barrage',
    specialLabel: 'Acid Burst',
    specialDesc: 'Explosive toxic splash orb',
    specialCooldown: 5.2,
    bodyColor: '#b91c1c',
    bodyDark: '#5c0e14',
    highlightColor: '#ef4444',
    outlineColor: '#240709',
    patternColor: '#f59e0b',
    patternEdge: '#fef08a',
    veinColor: '#fbbf24',
    eyeIris: '#fde047',
    eyeGlow: true,
    accentColor: '#f59e0b',
    neckHalfWidth: 12.0,
    bodyMaxHalfWidth: 15.2,
    headHalfWidth: 17.5,
    headLen: 32,
    tailTipWidth: 2.4,
    hoodFlare: 0,
    browRidges: true,
    segSpacing: 19.5,
    boltDamage: 38,
    boltWidth: 1.22,
    boltPierce: 1,
    boltCount: 2,
    boltSpread: 0,
    cooldownMult: 0.72,
    speedBonus: 1.19,
  },
  {
    level: 5,
    name: 'Apex Bio-Serpent',
    shortDesc: 'Plasma-Venom Bolts & Bio-Nova Blast!',
    attackLabel: 'Plasma-Venom Bolt',
    specialLabel: 'Bio-Nova Blast',
    specialDesc: '360° bio shockwave + piercing bolts',
    specialCooldown: 6.2,
    bodyColor: '#0c2a33',
    bodyDark: '#05151a',
    highlightColor: '#0ea5e9',
    outlineColor: '#040d11',
    patternColor: '#22d3ee',
    patternEdge: '#4ade80',
    veinColor: '#39ff7a',
    eyeIris: '#22d3ee',
    eyeGlow: true,
    accentColor: '#22d3ee',
    neckHalfWidth: 12.8,
    bodyMaxHalfWidth: 16.4,
    headHalfWidth: 18.6,
    headLen: 34,
    tailTipWidth: 2.6,
    hoodFlare: 3.5,
    browRidges: true,
    segSpacing: 20,
    boltDamage: 68,
    boltWidth: 1.62,
    boltPierce: 3,
    boltCount: 1,
    boltSpread: 0,
    cooldownMult: 0.62,
    speedBonus: 1.26,
  },
] as const;

export interface DifficultyTier {
  roll: 1 | 2 | 3 | 4 | 5 | 6;
  label: string;
  color: string;
  badgeBg: string;
  borderColor: string;
  bossHpMult: number;
  speedMult: number;
  attackRateMult: number;
  minionRateMult: number;
  coinBonusMult: number;
  fruitBonusCount: number;
}

export const DIFFICULTY_TIERS: Record<1 | 2 | 3 | 4 | 5 | 6, DifficultyTier> = {
  1: {
    roll: 1,
    label: 'EASY',
    color: '#86efac',
    badgeBg: 'rgba(20, 83, 45, 0.94)',
    borderColor: '#4ade80',
    bossHpMult: 1.0,
    speedMult: 1.0,
    attackRateMult: 0.9,
    minionRateMult: 0.85,
    coinBonusMult: 1.0,
    fruitBonusCount: 2,
  },
  2: {
    roll: 2,
    label: 'NORMAL',
    color: '#fef08a',
    badgeBg: 'rgba(113, 63, 18, 0.94)',
    borderColor: '#facc15',
    bossHpMult: 1.25,
    speedMult: 1.08,
    attackRateMult: 1.0,
    minionRateMult: 1.0,
    coinBonusMult: 1.3,
    fruitBonusCount: 0,
  },
  3: {
    roll: 3,
    label: 'MEDIUM',
    color: '#fdba74',
    badgeBg: 'rgba(124, 45, 18, 0.94)',
    borderColor: '#fb923c',
    bossHpMult: 1.5,
    speedMult: 1.15,
    attackRateMult: 1.15,
    minionRateMult: 1.15,
    coinBonusMult: 1.6,
    fruitBonusCount: 0,
  },
  4: {
    roll: 4,
    label: 'HARD',
    color: '#7dd3fc',
    badgeBg: 'rgba(12, 74, 110, 0.94)',
    borderColor: '#38bdf8',
    bossHpMult: 1.85,
    speedMult: 1.24,
    attackRateMult: 1.3,
    minionRateMult: 1.3,
    coinBonusMult: 2.0,
    fruitBonusCount: 0,
  },
  5: {
    roll: 5,
    label: 'VERY HARD',
    color: '#e879f9',
    badgeBg: 'rgba(88, 28, 135, 0.94)',
    borderColor: '#d946ef',
    bossHpMult: 2.2,
    speedMult: 1.34,
    attackRateMult: 1.48,
    minionRateMult: 1.45,
    coinBonusMult: 2.5,
    fruitBonusCount: 0,
  },
  6: {
    roll: 6,
    label: 'EXTREME',
    color: '#fca5a5',
    badgeBg: 'rgba(127, 29, 29, 0.96)',
    borderColor: '#ef4444',
    bossHpMult: 2.6,
    speedMult: 1.45,
    attackRateMult: 1.65,
    minionRateMult: 1.6,
    coinBonusMult: 3.0,
    fruitBonusCount: 0,
  },
};

export type KeybindAction =
  | 'moveUp'
  | 'moveDown'
  | 'moveLeft'
  | 'moveRight'
  | 'primary'
  | 'special'
  | 'dash';

export type KeybindingsMap = Record<KeybindAction, string>;

export const DEFAULT_KEYBINDINGS: KeybindingsMap = {
  moveUp: 'KeyW',
  moveDown: 'KeyS',
  moveLeft: 'KeyA',
  moveRight: 'KeyD',
  primary: 'Space',
  special: 'KeyE',
  dash: 'ShiftLeft',
};

export const KEYBINDING_LABELS: Record<KeybindAction, string> = {
  moveUp: 'Move Up',
  moveDown: 'Move Down',
  moveLeft: 'Move Left',
  moveRight: 'Move Right',
  primary: 'Primary Attack',
  special: 'Special Attack',
  dash: 'Dash Strike',
};

export const KEYBINDING_ALTS: Record<KeybindAction, string> = {
  moveUp: 'ArrowUp',
  moveDown: 'ArrowDown',
  moveLeft: 'ArrowLeft',
  moveRight: 'ArrowRight',
  primary: 'Left Click',
  special: 'K',
  dash: 'J / R-Shift',
};

export function formatKeyCode(code: string): string {
  if (!code) return '?';
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  switch (code) {
    case 'Space':
      return 'SPACE';
    case 'ShiftLeft':
    case 'ShiftRight':
      return 'SHIFT';
    case 'ControlLeft':
    case 'ControlRight':
      return 'CTRL';
    case 'AltLeft':
    case 'AltRight':
      return 'ALT';
    case 'ArrowUp':
      return '↑';
    case 'ArrowDown':
      return '↓';
    case 'ArrowLeft':
      return '←';
    case 'ArrowRight':
      return '→';
    case 'Enter':
      return 'ENTER';
    case 'Tab':
      return 'TAB';
    default:
      return code.toUpperCase().slice(0, 6);
  }
}

export type MobileControlMode = 'joystick' | 'direct';

export const BOSS_VARIANTS = [
  {
    id: 'gilded_scarab',
    name: 'Gilded Scarab',
    title: 'Solar Carapace',
    hpMult: 1.0,
    speed: 145,
    chargeSpeed: 470,
    radius: 54,
    accent: '#f5b82e',
    glow: 'rgba(245, 184, 46, 0.42)',
    aspectRatio: 1.368,
  },
  {
    id: 'ember_mantis',
    name: 'Ember Mantis',
    title: 'Crimson Scythe',
    hpMult: 0.92,
    speed: 185,
    chargeSpeed: 540,
    radius: 50,
    accent: '#f97316',
    glow: 'rgba(249, 115, 22, 0.42)',
    aspectRatio: 1.143,
  },
  {
    id: 'moss_titan',
    name: 'Moss Titan',
    title: 'Stone Colossus',
    hpMult: 1.18,
    speed: 120,
    chargeSpeed: 410,
    radius: 58,
    accent: '#22d3ee',
    glow: 'rgba(34, 211, 238, 0.40)',
    aspectRatio: 1.26,
  },
] as const;

export const TOTAL_COINS_KEY = 'evosnake_total_coins';
export const HIGH_SCORE_KEY = 'evosnake_high_score_v1';
export const LEGACY_HIGH_SCORE_KEY = 'scale_ascent_high_score_v1';
export const WIN_STREAK_KEY = 'evosnake_win_streak';
export const KEYBINDINGS_KEY = 'evosnake_keybindings';
export const MOBILE_CONTROL_MODE_KEY = 'evosnake_mobile_control_mode';
export const AUDIO_SETTINGS_KEY = 'evosnake_audio_settings';
export const HIDE_HUD_SETTINGS_KEY = 'evosnake_hide_hud_settings';
