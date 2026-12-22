import {SpriteActionConfig} from './SpriteRenderer';

export type BiomeId = 1 | 2 | 3 | 4 | 5 | 6;

export type MinionKind =
  | 'spore_beetle'
  | 'dart_wasp'
  | 'worker_wasp'
  | 'honey_drone'
  | 'fire_ant'
  | 'ember_beetle'
  | 'frost_mite'
  | 'ice_spider'
  | 'venom_frog'
  | 'acid_fly'
  | 'sand_scarab'
  | 'desert_hornet';

export interface MinionSpec {
  kind: MinionKind;
  name: string;
  hp: number;
  speed: number;
  radius: number;
  score: number;
  burstColor: string;
  usesSprite: boolean;
  behavior:
    | 'chaser'
    | 'dasher'
    | 'honey_dropper'
    | 'swarmer'
    | 'ember_trail'
    | 'frost_shooter'
    | 'leaper'
    | 'erratic_flyer'
    | 'roller'
    | 'swooper';
}

export interface BossSpriteBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface BossSpec {
  id:
    | 'gilded_scarab'
    | 'wasp_queen'
    | 'magma_scorpion'
    | 'frost_spider'
    | 'bog_toad'
    | 'pharaoh_scarab';
  name: string;
  title: string;
  attackDesc: string;
  hpMult: number;
  speed: number;
  chargeSpeed: number;
  radius: number;
  drawHeight: number;
  aspectRatio: number;
  accent: string;
  barGradient: string;
  glow: string;
  rotateMode: 'topdown' | 'flip';
  idleKey: string;
  attackKey: string;
  idleBox: BossSpriteBox;
  attackBox: BossSpriteBox;
}

export interface BiomeConfig {
  id: BiomeId;
  name: string;
  shortName: string;
  bgKey: string;
  fallbackColor: string;
  accentColor: string;
  borderColor: string;
  dashColor: string;
  badgeBg: string;
  minionA: MinionSpec;
  minionB: MinionSpec;
  boss: BossSpec;
}

export function makeBossSpriteConfig(
  imageUrl: string,
  fps: number,
  contentBox: BossSpriteBox,
): SpriteActionConfig {
  return {
    imageUrl,
    totalFrames: 16,
    frameWidth: 512,
    frameHeight: 512,
    fps,
    loop: true,
    contentBox,
    anchor: 'center',
  };
}

export const BIOMES: Record<BiomeId, BiomeConfig> = {
  1: {
    id: 1,
    name: 'Sunlit Garden Courtyard',
    shortName: 'Garden',
    bgKey: 'arena_background',
    fallbackColor: '#8fb08c',
    accentColor: '#4ade80',
    borderColor: '#f59e0b',
    dashColor: 'rgba(253, 224, 71, 0.35)',
    badgeBg: 'rgba(20, 83, 45, 0.92)',
    minionA: {
      kind: 'spore_beetle',
      name: 'Purple Horned Beetle',
      hp: 40,
      speed: 96,
      radius: 21,
      score: 65,
      burstColor: '#c084fc',
      usesSprite: true,
      behavior: 'chaser',
    },
    minionB: {
      kind: 'dart_wasp',
      name: 'Striped Bee',
      hp: 32,
      speed: 92,
      radius: 19,
      score: 95,
      burstColor: '#fb923c',
      usesSprite: true,
      behavior: 'dasher',
    },
    boss: {
      id: 'gilded_scarab',
      name: 'Goliath Armored Beetle',
      title: 'Shockwave Charger',
      attackDesc: 'Rapid charges & expanding shockwave slams',
      hpMult: 1.0,
      speed: 148,
      chargeSpeed: 485,
      radius: 54,
      drawHeight: 124,
      aspectRatio: 1.368,
      accent: '#f5b82e',
      barGradient: 'from-amber-600 via-yellow-500 to-lime-300',
      glow: 'rgba(245, 184, 46, 0.42)',
      rotateMode: 'topdown',
      idleKey: 'boss_gilded_scarab_idle',
      attackKey: 'boss_gilded_scarab_attack',
      idleBox: {x: 52, y: 108, width: 420, height: 307},
      attackBox: {x: 91, y: 133, width: 381, height: 238},
    },
  },
  2: {
    id: 2,
    name: 'Golden Honeycomb Meadow',
    shortName: 'Honeycomb',
    bgKey: 'bg_honeycomb_meadow',
    fallbackColor: '#d9a441',
    accentColor: '#fbbf24',
    borderColor: '#fef08a',
    dashColor: 'rgba(255, 247, 205, 0.42)',
    badgeBg: 'rgba(120, 53, 15, 0.92)',
    minionA: {
      kind: 'worker_wasp',
      name: 'Worker Wasp',
      hp: 34,
      speed: 105,
      radius: 19,
      score: 85,
      burstColor: '#fbbf24',
      usesSprite: false,
      behavior: 'dasher',
    },
    minionB: {
      kind: 'honey_drone',
      name: 'Honey Drone',
      hp: 46,
      speed: 82,
      radius: 21,
      score: 75,
      burstColor: '#f59e0b',
      usesSprite: false,
      behavior: 'honey_dropper',
    },
    boss: {
      id: 'wasp_queen',
      name: 'Crimson Wasp Queen',
      title: 'Stinger Sovereign',
      attackDesc: 'Quick lane dashes & fan-spread stingers',
      hpMult: 0.96,
      speed: 175,
      chargeSpeed: 530,
      radius: 52,
      drawHeight: 128,
      aspectRatio: 1.169,
      accent: '#fb7185',
      barGradient: 'from-rose-700 via-red-500 to-amber-300',
      glow: 'rgba(251, 113, 133, 0.42)',
      rotateMode: 'flip',
      idleKey: 'boss_wasp_queen_idle',
      attackKey: 'boss_wasp_queen_attack',
      idleBox: {x: 49, y: 49, width: 423, height: 362},
      attackBox: {x: 55, y: 113, width: 417, height: 286},
    },
  },
  3: {
    id: 3,
    name: 'Volcanic Obsidian Pit',
    shortName: 'Volcanic Pit',
    bgKey: 'bg_volcanic_pit',
    fallbackColor: '#374151',
    accentColor: '#f97316',
    borderColor: '#fb923c',
    dashColor: 'rgba(251, 146, 60, 0.35)',
    badgeBg: 'rgba(124, 45, 18, 0.92)',
    minionA: {
      kind: 'fire_ant',
      name: 'Fire Ant',
      hp: 30,
      speed: 128,
      radius: 17,
      score: 75,
      burstColor: '#ef4444',
      usesSprite: false,
      behavior: 'swarmer',
    },
    minionB: {
      kind: 'ember_beetle',
      name: 'Ember Beetle',
      hp: 48,
      speed: 88,
      radius: 21,
      score: 90,
      burstColor: '#f97316',
      usesSprite: false,
      behavior: 'ember_trail',
    },
    boss: {
      id: 'magma_scorpion',
      name: 'Magma Scorpion King',
      title: 'Inferno Tyrant',
      attackDesc: 'Explosive fireballs & sweeping fiery tail arcs',
      hpMult: 1.08,
      speed: 145,
      chargeSpeed: 465,
      radius: 54,
      drawHeight: 120,
      aspectRatio: 1.656,
      accent: '#f97316',
      barGradient: 'from-red-700 via-orange-500 to-yellow-300',
      glow: 'rgba(249, 115, 22, 0.45)',
      rotateMode: 'topdown',
      idleKey: 'boss_magma_scorpion_idle',
      attackKey: 'boss_magma_scorpion_attack',
      idleBox: {x: 40, y: 130, width: 424, height: 256},
      attackBox: {x: 40, y: 142, width: 385, height: 220},
    },
  },
  4: {
    id: 4,
    name: 'Frozen Glacier Courtyard',
    shortName: 'Glacier',
    bgKey: 'bg_frozen_glacier',
    fallbackColor: '#9cc9de',
    accentColor: '#38bdf8',
    borderColor: '#e0f2fe',
    dashColor: 'rgba(240, 249, 255, 0.5)',
    badgeBg: 'rgba(12, 74, 110, 0.92)',
    minionA: {
      kind: 'frost_mite',
      name: 'Frost Mite',
      hp: 34,
      speed: 122,
      radius: 17,
      score: 75,
      burstColor: '#7dd3fc',
      usesSprite: false,
      behavior: 'swarmer',
    },
    minionB: {
      kind: 'ice_spider',
      name: 'Ice Spider',
      hp: 46,
      speed: 82,
      radius: 21,
      score: 95,
      burstColor: '#38bdf8',
      usesSprite: false,
      behavior: 'frost_shooter',
    },
    boss: {
      id: 'frost_spider',
      name: 'Frostfang Ice Spider',
      title: 'Glacier Matriarch',
      attackDesc: 'Freezing web bursts & expanding frost rings',
      hpMult: 1.04,
      speed: 155,
      chargeSpeed: 460,
      radius: 54,
      drawHeight: 132,
      aspectRatio: 1.041,
      accent: '#38bdf8',
      barGradient: 'from-blue-700 via-sky-400 to-cyan-200',
      glow: 'rgba(56, 189, 248, 0.44)',
      rotateMode: 'flip',
      idleKey: 'boss_frost_spider_idle',
      attackKey: 'boss_frost_spider_attack',
      idleBox: {x: 88, y: 83, width: 384, height: 369},
      attackBox: {x: 40, y: 129, width: 408, height: 275},
    },
  },
  5: {
    id: 5,
    name: 'Toxic Murky Bayou',
    shortName: 'Toxic Bayou',
    bgKey: 'bg_toxic_bayou',
    fallbackColor: '#2f5d50',
    accentColor: '#a3e635',
    borderColor: '#c084fc',
    dashColor: 'rgba(190, 242, 100, 0.35)',
    badgeBg: 'rgba(59, 7, 100, 0.9)',
    minionA: {
      kind: 'venom_frog',
      name: 'Venom Frog',
      hp: 44,
      speed: 74,
      radius: 21,
      score: 85,
      burstColor: '#c084fc',
      usesSprite: false,
      behavior: 'leaper',
    },
    minionB: {
      kind: 'acid_fly',
      name: 'Acid Fly',
      hp: 30,
      speed: 118,
      radius: 17,
      score: 85,
      burstColor: '#a3e635',
      usesSprite: false,
      behavior: 'erratic_flyer',
    },
    boss: {
      id: 'bog_toad',
      name: 'Bog Leviathan Toad',
      title: 'Mire Monarch',
      attackDesc: 'Bouncing poison blobs leaving toxic puddles',
      hpMult: 1.15,
      speed: 128,
      chargeSpeed: 420,
      radius: 58,
      drawHeight: 130,
      aspectRatio: 1.163,
      accent: '#a3e635',
      barGradient: 'from-purple-700 via-lime-500 to-emerald-300',
      glow: 'rgba(163, 230, 53, 0.42)',
      rotateMode: 'flip',
      idleKey: 'boss_bog_toad_idle',
      attackKey: 'boss_bog_toad_attack',
      idleBox: {x: 59, y: 86, width: 413, height: 355},
      attackBox: {x: 94, y: 119, width: 378, height: 281},
    },
  },
  6: {
    id: 6,
    name: 'Ancient Desert Ruins',
    shortName: 'Desert Ruins',
    bgKey: 'bg_desert_ruins',
    fallbackColor: '#d4b483',
    accentColor: '#eab308',
    borderColor: '#fde047',
    dashColor: 'rgba(254, 240, 138, 0.42)',
    badgeBg: 'rgba(113, 63, 18, 0.92)',
    minionA: {
      kind: 'sand_scarab',
      name: 'Sand Scarab',
      hp: 46,
      speed: 90,
      radius: 20,
      score: 85,
      burstColor: '#eab308',
      usesSprite: false,
      behavior: 'roller',
    },
    minionB: {
      kind: 'desert_hornet',
      name: 'Desert Hornet',
      hp: 34,
      speed: 108,
      radius: 19,
      score: 95,
      burstColor: '#d97706',
      usesSprite: false,
      behavior: 'swooper',
    },
    boss: {
      id: 'pharaoh_scarab',
      name: 'Pharaoh Scarab Emperor',
      title: 'Sun Sovereign',
      attackDesc: 'Drifting sand whirlwinds & golden solar beams',
      hpMult: 1.12,
      speed: 152,
      chargeSpeed: 490,
      radius: 54,
      drawHeight: 124,
      aspectRatio: 1.41,
      accent: '#eab308',
      barGradient: 'from-cyan-600 via-amber-500 to-yellow-200',
      glow: 'rgba(234, 179, 8, 0.44)',
      rotateMode: 'topdown',
      idleKey: 'boss_pharaoh_scarab_idle',
      attackKey: 'boss_pharaoh_scarab_attack',
      idleBox: {x: 73, y: 116, width: 399, height: 283},
      attackBox: {x: 87, y: 139, width: 385, height: 228},
    },
  },
};

export const BIOME_LIST: BiomeConfig[] = [
  BIOMES[1],
  BIOMES[2],
  BIOMES[3],
  BIOMES[4],
  BIOMES[5],
  BIOMES[6],
];

export function getBiomeById(id: number): BiomeConfig {
  if (id >= 1 && id <= 6) {
    return BIOMES[id as BiomeId];
  }
  return BIOMES[1];
}
