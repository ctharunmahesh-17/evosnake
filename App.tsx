// tslint:disable
/* eslint-disable */
import {
  Coins,
  Flame,
  HelpCircle,
  Heart,
  Lock,
  Menu,
  Pause,
  Play,
  RotateCw,
  Settings,
  Shield,
  Skull,
  Sparkles,
  Store,
  Trophy,
  Volume2,
  VolumeX,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  BIOME_LIST,
  BiomeConfig,
  BiomeId,
  getBiomeById,
  makeBossSpriteConfig,
  MinionSpec,
} from './biomes';
import {
  drawEnemyProjectileVector,
  drawHazardZone,
  drawVectorMinion,
  EnemyProjectileStyle,
  ExpandingRing,
  HazardZone,
  SolarBeam,
} from './biomeVectors';
import {
  AUDIO_SETTINGS_KEY,
  DEFAULT_KEYBINDINGS,
  DIFFICULTY_TIERS,
  DifficultyTier,
  EVO_META,
  formatKeyCode,
  getConfig,
  HIDE_HUD_SETTINGS_KEY,
  HIGH_SCORE_KEY,
  KEYBINDING_ALTS,
  KEYBINDING_LABELS,
  KEYBINDINGS_KEY,
  KeybindAction,
  KeybindingsMap,
  LEGACY_HIGH_SCORE_KEY,
  MOBILE_CONTROL_MODE_KEY,
  MobileControlMode,
  TOTAL_COINS_KEY,
  UPGRADE_COSTS,
  WIN_STREAK_KEY,
} from './constants';
import DiceRollOverlay from './DiceRollOverlay';
import {
  SpriteActionConfig,
  SpriteAnimationState,
  SpriteRenderer,
} from './SpriteRenderer';
import {
  createTouchState,
  FloatingStick,
  SwipeDir,
  TapButton,
  useDirectTouchDrag,
  useTouchMode,
  useTouchReset,
} from './TouchControls';
import BackgroundMusic from './utils/BackgroundMusic';
import {
  clamp,
  createFixedStepper,
  drawBackground,
  gameAudio,
  GameState,
  MenuOverlay,
  prepareCanvas,
  useAssets,
  usePageVisibility,
} from './utils/helper';
import {
  usePlayground,
  usePlaygroundGameLifecycle,
  usePlaygroundResume,
  useRpc,
} from './utils/usePlayground';

interface CustomWindow extends Window {
  canHandleBackKey?: boolean;
}

const BGM_SANCTUARY_URL = 'assets/audio/bgm_sanctuary_arcade.mp3';
const BGM_BOSS_URL = 'assets/audio/bgm_boss_clash.mp3';

const ASSETS_MANIFEST: Record<string, string> = {
  arena_background: 'assets/images/arena_background.png',
  bg_honeycomb_meadow: 'assets/images/bg_honeycomb_meadow.png',
  bg_volcanic_pit: 'assets/images/bg_volcanic_pit.png',
  bg_frozen_glacier: 'assets/images/bg_frozen_glacier.png',
  bg_toxic_bayou: 'assets/images/bg_toxic_bayou.png',
  bg_desert_ruins: 'assets/images/bg_desert_ruins.png',
  fruit_ruby_apple_idle: 'assets/images/fruit_ruby_apple_idle.png',
  fruit_ruby_apple_other: 'assets/images/fruit_ruby_apple_other.png',
  fruit_heal_apple_idle: 'assets/images/fruit_heal_apple_idle.png',
  fruit_heal_apple_other: 'assets/images/fruit_heal_apple_other.png',
  fruit_shield_apple_idle: 'assets/images/fruit_shield_apple_idle.png',
  fruit_shield_apple_other: 'assets/images/fruit_shield_apple_other.png',
  coin_gold_token_idle: 'assets/images/coin_gold_token_idle.png',
  coin_gold_token_other: 'assets/images/coin_gold_token_other.png',
  minion_spore_beetle_idle: 'assets/images/minion_spore_beetle_idle.png',
  minion_spore_beetle_walk: 'assets/images/minion_spore_beetle_walk.png',
  minion_dart_wasp_idle: 'assets/images/minion_dart_wasp_idle.png',
  minion_dart_wasp_attack: 'assets/images/minion_dart_wasp_attack.png',
  boss_gilded_scarab_idle: 'assets/images/boss_gilded_scarab_idle.png',
  boss_gilded_scarab_attack: 'assets/images/boss_gilded_scarab_attack.png',
  boss_wasp_queen_idle: 'assets/images/boss_wasp_queen_idle.png',
  boss_wasp_queen_attack: 'assets/images/boss_wasp_queen_attack.png',
  boss_magma_scorpion_idle: 'assets/images/boss_magma_scorpion_idle.png',
  boss_magma_scorpion_attack: 'assets/images/boss_magma_scorpion_attack.png',
  boss_frost_spider_idle: 'assets/images/boss_frost_spider_idle.png',
  boss_frost_spider_attack: 'assets/images/boss_frost_spider_attack.png',
  boss_bog_toad_idle: 'assets/images/boss_bog_toad_idle.png',
  boss_bog_toad_attack: 'assets/images/boss_bog_toad_attack.png',
  boss_pharaoh_scarab_idle: 'assets/images/boss_pharaoh_scarab_idle.png',
  boss_pharaoh_scarab_attack: 'assets/images/boss_pharaoh_scarab_attack.png',
  projectile_venom_bolt_idle: 'assets/images/projectile_venom_bolt_idle.png',
  projectile_venom_bolt_other: 'assets/images/projectile_venom_bolt_other.png',
  projectile_enemy_orb_idle: 'assets/images/projectile_enemy_orb_idle.png',
  projectile_enemy_orb_other: 'assets/images/projectile_enemy_orb_other.png',
};

const DIR_VEC: Record<SwipeDir, {x: number; y: number; angle: number}> = {
  right: {x: 1, y: 0, angle: 0},
  down: {x: 0, y: 1, angle: Math.PI / 2},
  left: {x: -1, y: 0, angle: Math.PI},
  up: {x: 0, y: -1, angle: -Math.PI / 2},
};

const OPPOSITE_DIR: Record<SwipeDir, SwipeDir> = {
  left: 'right',
  right: 'left',
  up: 'down',
  down: 'up',
};

function makeSpriteConfig(
  imageUrl: string,
  fps: number,
  contentBox: {x: number; y: number; width: number; height: number},
  anchor: 'grounded' | 'center' = 'center',
  loop = true,
): SpriteActionConfig {
  return {
    imageUrl,
    totalFrames: 16,
    frameWidth: 512,
    frameHeight: 512,
    fps,
    loop,
    contentBox,
    anchor,
  };
}

function createRenderers() {
  return {
    fruit: new SpriteRenderer({
      idle: makeSpriteConfig(
        'fruit_ruby_apple_idle',
        8,
        {x: 67, y: 40, width: 376, height: 406},
        'center',
      ),
      other: makeSpriteConfig(
        'fruit_ruby_apple_other',
        10,
        {x: 67, y: 40, width: 376, height: 406},
        'center',
      ),
    }),
    healFruit: new SpriteRenderer({
      idle: makeSpriteConfig(
        'fruit_heal_apple_idle',
        8,
        {x: 40, y: 53, width: 426, height: 400},
        'center',
      ),
      other: makeSpriteConfig(
        'fruit_heal_apple_other',
        10,
        {x: 40, y: 53, width: 426, height: 400},
        'center',
      ),
    }),
    shieldFruit: new SpriteRenderer({
      idle: makeSpriteConfig(
        'fruit_shield_apple_idle',
        8,
        {x: 40, y: 62, width: 428, height: 405},
        'grounded',
      ),
      other: makeSpriteConfig(
        'fruit_shield_apple_other',
        10,
        {x: 40, y: 62, width: 428, height: 405},
        'grounded',
      ),
    }),
    coin: new SpriteRenderer({
      idle: makeSpriteConfig(
        'coin_gold_token_idle',
        8,
        {x: 42, y: 48, width: 430, height: 420},
        'center',
      ),
      other: makeSpriteConfig(
        'coin_gold_token_other',
        10,
        {x: 42, y: 48, width: 430, height: 420},
        'center',
      ),
    }),
    beetle: new SpriteRenderer({
      idle: makeSpriteConfig(
        'minion_spore_beetle_idle',
        8,
        {x: 73, y: 80, width: 399, height: 365},
        'center',
      ),
      walk: makeSpriteConfig(
        'minion_spore_beetle_walk',
        10,
        {x: 72, y: 92, width: 400, height: 350},
        'center',
      ),
    }),
    wasp: new SpriteRenderer({
      idle: makeSpriteConfig(
        'minion_dart_wasp_idle',
        10,
        {x: 74, y: 101, width: 398, height: 290},
        'center',
      ),
      attack: makeSpriteConfig(
        'minion_dart_wasp_attack',
        16,
        {x: 47, y: 131, width: 425, height: 262},
        'center',
      ),
    }),
    bosses: Object.fromEntries(
      BIOME_LIST.map((b) => [
        b.boss.id,
        new SpriteRenderer({
          idle: makeBossSpriteConfig(b.boss.idleKey, 8, b.boss.idleBox),
          attack: makeBossSpriteConfig(b.boss.attackKey, 16, b.boss.attackBox),
        }),
      ]),
    ) as Record<string, SpriteRenderer>,
    venomBolt: new SpriteRenderer({
      idle: makeSpriteConfig(
        'projectile_venom_bolt_idle',
        10,
        {x: 40, y: 161, width: 389, height: 189},
        'center',
      ),
      other: makeSpriteConfig(
        'projectile_venom_bolt_other',
        12,
        {x: 40, y: 161, width: 392, height: 193},
        'center',
      ),
    }),
    enemyOrb: new SpriteRenderer({
      idle: makeSpriteConfig(
        'projectile_enemy_orb_idle',
        10,
        {x: 42, y: 47, width: 430, height: 422},
        'center',
      ),
      other: makeSpriteConfig(
        'projectile_enemy_orb_other',
        12,
        {x: 42, y: 47, width: 430, height: 422},
        'center',
      ),
    }),
  };
}

/**
 * Bold green, orange, and gold EVOSNAKE arcade SVG logo with a sleek
 * cartoon-vector snake weaving subtly through the letters.
 */
function MiniDieIcon({className = 'w-4 h-4'}: {className?: string}) {
  return (
    <svg viewBox="0 0 24 24" className={`${className} shrink-0`} aria-hidden="true">
      <rect x="2" y="2" width="20" height="20" rx="5" fill="#fef9ec" stroke="#451a03" strokeWidth="2" />
      <circle cx="7.5" cy="7.5" r="2" fill="#0f172a" />
      <circle cx="16.5" cy="7.5" r="2" fill="#0f172a" />
      <circle cx="12" cy="12" r="2" fill="#dc2626" />
      <circle cx="7.5" cy="16.5" r="2" fill="#0f172a" />
      <circle cx="16.5" cy="16.5" r="2" fill="#0f172a" />
    </svg>
  );
}

function EvosnakeLogo({compact = false}: {compact?: boolean}) {
  const idPrefix = compact ? 'es-hud' : 'es-title';
  return (
    <svg
      viewBox="0 0 380 86"
      className={
        compact
          ? 'h-6 sm:h-7 w-auto block select-none shrink-0 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]'
          : 'h-16 sm:h-20 [@media(max-height:450px)]:h-11 w-auto block select-none drop-shadow-[0_4px_10px_rgba(0,0,0,0.65)]'
      }
      role="img"
      aria-label="EVOSNAKE">
      <defs>
        <linearGradient id={`${idPrefix}-evo`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#a3ff57" />
          <stop offset="52%" stopColor="#22c55e" />
          <stop offset="100%" stopColor="#14532d" />
        </linearGradient>
        <linearGradient id={`${idPrefix}-snake`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="45%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#c2410c" />
        </linearGradient>
        <linearGradient id={`${idPrefix}-serpent`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#16a34a" />
          <stop offset="55%" stopColor="#4ade80" />
          <stop offset="100%" stopColor="#facc15" />
        </linearGradient>
      </defs>

      {/* Weaving snake back loop behind the letters */}
      <path
        d="M 10 54 C 48 16, 112 80, 168 46 C 218 16, 266 78, 336 42"
        fill="none"
        stroke="#0a1f10"
        strokeWidth="18"
        strokeLinecap="round"
      />
      <path
        d="M 10 54 C 48 16, 112 80, 168 46 C 218 16, 266 78, 336 42"
        fill="none"
        stroke={`url(#${idPrefix}-serpent)`}
        strokeWidth="11"
        strokeLinecap="round"
      />
      {/* Subtle diamond markings on weaving snake */}
      <path
        d="M 28 42 L 36 40 M 94 60 L 104 61 M 196 36 L 206 38 M 290 56 L 300 54"
        fill="none"
        stroke="#fde68a"
        strokeWidth="4"
        strokeLinecap="round"
      />

      {/* EVO letters (vibrant green) */}
      <text
        x="16"
        y="61"
        fontFamily="'Fredoka', 'Nunito', sans-serif"
        fontWeight="900"
        fontSize="58"
        letterSpacing="-1.5"
        fill={`url(#${idPrefix}-evo)`}
        stroke="#0b1f10"
        strokeWidth="9"
        paintOrder="stroke fill"
        strokeLinejoin="round">
        EVO
      </text>

      {/* SNAKE letters (vibrant orange-gold) */}
      <text
        x="132"
        y="61"
        fontFamily="'Fredoka', 'Nunito', sans-serif"
        fontWeight="900"
        fontSize="58"
        letterSpacing="-1.5"
        fill={`url(#${idPrefix}-snake)`}
        stroke="#271204"
        strokeWidth="9"
        paintOrder="stroke fill"
        strokeLinejoin="round">
        SNAKE
      </text>

      {/* Sleek front snake tail tip & head emerging cleanly at right end */}
      <path
        d="M 326 45 C 337 39, 344 33, 353 31"
        fill="none"
        stroke="#0a1f10"
        strokeWidth="14"
        strokeLinecap="round"
      />
      <path
        d="M 326 45 C 337 39, 344 33, 353 31"
        fill="none"
        stroke="#4ade80"
        strokeWidth="8"
        strokeLinecap="round"
      />
      {/* Flicking crimson forked tongue */}
      <path
        d="M 366 28 L 376 26 M 372 27 L 377 22 M 372 27 L 377 31"
        fill="none"
        stroke="#ef4444"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      {/* Cute sleek vector head */}
      <g transform="translate(356, 30) rotate(-14)">
        <ellipse
          cx="0"
          cy="0"
          rx="12"
          ry="8.5"
          fill="#22c55e"
          stroke="#0a1f10"
          strokeWidth="3.5"
        />
        <ellipse
          cx="-2"
          cy="-2.5"
          rx="6"
          ry="2.5"
          fill="#86efac"
          opacity="0.7"
        />
        <circle cx="3" cy="-3.5" r="2.7" fill="#fef08a" stroke="#0a1f10" strokeWidth="1.2" />
        <ellipse cx="3.4" cy="-3.5" rx="0.9" ry="2" fill="#0a1f10" />
        <circle cx="3" cy="3.5" r="2.7" fill="#fef08a" stroke="#0a1f10" strokeWidth="1.2" />
        <ellipse cx="3.4" cy="3.5" rx="0.9" ry="2" fill="#0a1f10" />
      </g>
    </svg>
  );
}

interface TrailPoint {
  x: number;
  y: number;
  angle: number;
}

interface SpineSample {
  x: number;
  y: number;
  tx: number;
  ty: number;
  nx: number;
  ny: number;
  s: number;
  t: number;
  hw: number;
}

type EvoMetaEntry = (typeof EVO_META)[number];

function clearShake(sim: SimState) {
  sim.shakeTimer = 0;
  sim.shakeMag = 0;
  sim.hitStopTimer = 0;
}

function getBodyHalfWidth(t: number, meta: EvoMetaEntry): number {
  const clampedT = clamp(t, 0, 1);
  let w: number;
  if (clampedT < 0.2) {
    const u = clampedT / 0.2;
    const ease = Math.sin(u * Math.PI * 0.5);
    w = meta.neckHalfWidth + (meta.bodyMaxHalfWidth - meta.neckHalfWidth) * ease;
  } else {
    const u = (clampedT - 0.2) / 0.8;
    const power = meta.level === 1 ? 1.15 : 1.25;
    w =
      meta.tailTipWidth +
      (meta.bodyMaxHalfWidth - meta.tailTipWidth) * Math.pow(1 - u, power);
  }
  // Subtle flared cobra hood seamlessly integrated right behind head (Stage 3 Obsidian King Cobra)
  if (meta.hoodFlare > 0 && clampedT < 0.28) {
    const hoodU = clampedT / 0.28;
    // Skewed bell curve peaks just behind the skull and tapers gracefully back into the neck
    const bell = Math.pow(Math.sin(hoodU * Math.PI), 0.78);
    w += bell * meta.hoodFlare;
  }
  return Math.max(1.5, w);
}

function buildSmoothSpine(
  sim: SimState,
  meta: EvoMetaEntry,
  enableSway = true,
): SpineSample[] {
  const cosA = Math.cos(sim.angle);
  const sinA = Math.sin(sim.angle);
  // Start directly at the head neck center so head + body share a continuous centerline
  const rawPts: Array<{x: number; y: number}> = [
    {x: sim.headX, y: sim.headY},
  ];
  const targetLen = Math.max(88, sim.bodyCount * meta.segSpacing);
  let accLen = 0;

  if (sim.trail.length > 0) {
    for (let i = 0; i < sim.trail.length; i++) {
      const pt = sim.trail[i];
      const prev = rawPts[rawPts.length - 1];
      const segD = Math.hypot(pt.x - prev.x, pt.y - prev.y);
      if (segD < 1.5) continue;
      if (accLen + segD >= targetLen) {
        const remain = targetLen - accLen;
        const frac = segD > 0 ? remain / segD : 0;
        rawPts.push({
          x: prev.x + (pt.x - prev.x) * frac,
          y: prev.y + (pt.y - prev.y) * frac,
        });
        accLen = targetLen;
        break;
      }
      rawPts.push({x: pt.x, y: pt.y});
      accLen += segD;
    }
  }

  if (accLen < targetLen && rawPts.length >= 2) {
    const tail = rawPts[rawPts.length - 1];
    const prev = rawPts[rawPts.length - 2];
    const d = Math.hypot(tail.x - prev.x, tail.y - prev.y);
    const bx = d > 0.5 ? (tail.x - prev.x) / d : -cosA;
    const by = d > 0.5 ? (tail.y - prev.y) / d : -sinA;
    rawPts.push({
      x: tail.x + bx * (targetLen - accLen),
      y: tail.y + by * (targetLen - accLen),
    });
  } else if (rawPts.length === 1) {
    rawPts.push({x: sim.headX - cosA * targetLen, y: sim.headY - sinA * targetLen});
  }

  // Smooth corner rounding (3 gentle passes turn 90° turns into fluid serpent S-curves!)
  for (let pass = 0; pass < 3; pass++) {
    for (let i = 1; i < rawPts.length - 1; i++) {
      const keep = i === 1 ? 0.65 : 0.48;
      const nb = (1 - keep) * 0.5;
      rawPts[i].x = rawPts[i].x * keep + (rawPts[i - 1].x + rawPts[i + 1].x) * nb;
      rawPts[i].y = rawPts[i].y * keep + (rawPts[i - 1].y + rawPts[i + 1].y) * nb;
    }
  }

  // Resample at uniform arc length
  const cumLen: number[] = [0];
  for (let i = 1; i < rawPts.length; i++) {
    cumLen.push(
      cumLen[i - 1] +
        Math.hypot(rawPts[i].x - rawPts[i - 1].x, rawPts[i].y - rawPts[i - 1].y),
    );
  }
  const totalLen = Math.max(1, cumLen[cumLen.length - 1]);
  const step = 6;
  const count = Math.max(8, Math.ceil(totalLen / step));
  const samples: Array<{x: number; y: number; s: number; t: number}> = [];
  let segIdx = 0;

  for (let k = 0; k <= count; k++) {
    const s = Math.min(totalLen, (k / count) * totalLen);
    while (segIdx < cumLen.length - 2 && cumLen[segIdx + 1] < s) segIdx++;
    const l0 = cumLen[segIdx];
    const l1 = cumLen[segIdx + 1];
    const f = l1 > l0 ? clamp((s - l0) / (l1 - l0), 0, 1) : 0;
    const p0 = rawPts[segIdx];
    const p1 = rawPts[segIdx + 1];
    samples.push({
      x: p0.x + (p1.x - p0.x) * f,
      y: p0.y + (p1.y - p0.y) * f,
      s,
      t: s / totalLen,
    });
  }

  // Organic lateral S-curve slither wave trailing naturally behind neck
  if (enableSway) {
    for (let i = 1; i < samples.length; i++) {
      const curr = samples[i];
      if (curr.t < 0.18) continue;
      const prev = samples[i - 1];
      const next = samples[Math.min(samples.length - 1, i + 1)];
      const dx = next.x - prev.x;
      const dy = next.y - prev.y;
      const len = Math.max(0.001, Math.hypot(dx, dy));
      const nx = -dy / len;
      const ny = dx / len;
      const swayFade = Math.sin(((curr.t - 0.18) / 0.82) * Math.PI * 0.85);
      const amp =
        Math.sin(curr.s * 0.06 - sim.ambientTime * 7.2) * swayFade * 3.4;
      curr.x += nx * amp;
      curr.y += ny * amp;
    }
  }

  const spine: SpineSample[] = [];
  for (let i = 0; i < samples.length; i++) {
    let dx: number;
    let dy: number;
    if (i === 0) {
      // Lock neck root tangent to live head angle so rapid 90°/180° turns never notch
      dx = cosA;
      dy = sinA;
    } else {
      const prev = samples[Math.max(0, i - 1)];
      const next = samples[Math.min(samples.length - 1, i + 1)];
      dx = prev.x - next.x; // Forward tangent toward head
      dy = prev.y - next.y;
      const d = Math.hypot(dx, dy);
      if (d < 0.001) {
        dx = cosA;
        dy = sinA;
      } else {
        dx /= d;
        dy /= d;
      }
    }
    spine.push({
      x: samples[i].x,
      y: samples[i].y,
      tx: dx,
      ty: dy,
      nx: -dy,
      ny: dx,
      s: samples[i].s,
      t: samples[i].t,
      hw: getBodyHalfWidth(samples[i].t, meta),
    });
  }
  return spine;
}

function traceBodyRibbonPath(
  ctx: CanvasRenderingContext2D,
  spine: SpineSample[],
  extraHalfW = 0,
  offsetX = 0,
  offsetY = 0,
) {
  if (spine.length < 2) return;
  const n = spine.length;
  ctx.beginPath();

  const s0 = spine[0];
  const hw0 = Math.max(0.5, s0.hw + extraHalfW);
  ctx.moveTo(s0.x + offsetX + s0.nx * hw0, s0.y + offsetY + s0.ny * hw0);

  for (let i = 1; i < n; i++) {
    const sp = spine[i];
    const hw = Math.max(0.5, sp.hw + extraHalfW);
    ctx.lineTo(sp.x + offsetX + sp.nx * hw, sp.y + offsetY + sp.ny * hw);
  }

  // Smooth pointed snake tail tip
  const st = spine[n - 1];
  const hwt = Math.max(0.5, st.hw + extraHalfW);
  const tipExtend = hwt * 2.1 + 4;
  ctx.quadraticCurveTo(
    st.x + offsetX - st.tx * tipExtend,
    st.y + offsetY - st.ty * tipExtend,
    st.x + offsetX - st.nx * hwt,
    st.y + offsetY - st.ny * hwt,
  );

  for (let i = n - 2; i >= 0; i--) {
    const sp = spine[i];
    const hw = Math.max(0.5, sp.hw + extraHalfW);
    ctx.lineTo(sp.x + offsetX - sp.nx * hw, sp.y + offsetY - sp.ny * hw);
  }

  // Rounded cap nested deep inside the head silhouette so zero seam ever shows
  ctx.quadraticCurveTo(
    s0.x + offsetX + s0.tx * hw0 * 0.9,
    s0.y + offsetY + s0.ty * hw0 * 0.9,
    s0.x + offsetX + s0.nx * hw0,
    s0.y + offsetY + s0.ny * hw0,
  );
  ctx.closePath();
}

/**
 * Traces an authentic sleek top-down reptilian snake head contour in local space
 * (+X forward toward snout tip, origin = seamless neck/skull joint).
 */
function traceSnakeHeadPath(
  ctx: CanvasRenderingContext2D,
  meta: EvoMetaEntry,
  puffScale = 1.0,
  extra = 0,
) {
  const hw = (meta.headHalfWidth * puffScale) + extra;
  const len = meta.headLen + extra * 1.15;
  const rear = -meta.neckHalfWidth * 0.72 - extra * 0.4;
  const neckW = (meta.neckHalfWidth * 0.98) + extra;
  const cheekX = len * 0.16;
  const eyeX = len * 0.46;
  const snoutW = Math.max(3.5, hw * 0.34);

  ctx.beginPath();
  // Start at back-left neck edge
  ctx.moveTo(rear, -neckW);
  // Flare softly into authentic triangular viper/python cheekbones behind the eyes
  ctx.bezierCurveTo(
    rear + 4, -hw * 1.04,
    cheekX + 3, -hw * 1.04,
    eyeX, -hw * 0.72,
  );
  // Smooth sleek taper forward to narrow rounded reptilian snout tip
  ctx.bezierCurveTo(
    len * 0.74, -snoutW * 1.15,
    len * 0.96, -snoutW * 0.56,
    len, 0,
  );
  ctx.bezierCurveTo(
    len * 0.96, snoutW * 0.56,
    len * 0.74, snoutW * 1.15,
    eyeX, hw * 0.72,
  );
  ctx.bezierCurveTo(
    cheekX + 3, hw * 1.04,
    rear + 4, hw * 1.04,
    rear, neckW,
  );
  ctx.closePath();
}

/**
 * UNIFIED 2D CARTOON-VECTOR SERPENT RENDERER
 * Guarantees 100% seamless head + hood/neck + overlapping scales + veins + tongue + tapered tail.
 * Zero mismatched sprites, zero dividing neck seam, zero lizard/monster snout!
 */
function drawVectorSnake(
  ctx: CanvasRenderingContext2D,
  sim: SimState,
  meta: EvoMetaEntry,
) {
  const spine = buildSmoothSpine(sim, meta, true);
  if (spine.length < 2) return;

  const flashWhite = sim.hitFlashTimer > 0 || sim.evoFlashTimer > 0.48;
  const puff = 1 + (sim.eatPuffTimer / 0.22) * 0.14;
  const evoPop =
    sim.evoFlashTimer > 0.42
      ? 1 + Math.sin(clamp((0.85 - sim.evoFlashTimer) / 0.43, 0, 1) * Math.PI) * 0.22
      : 1;
  const headScale = puff * evoPop;
  const recoilX = -Math.cos(sim.angle) * sim.muzzleRecoil;
  const recoilY = -Math.sin(sim.angle) * sim.muzzleRecoil;
  const hx = sim.headX + recoilX;
  const hy = sim.headY + recoilY;
  const outlineW = 3.2;
  const veinPulse = 0.65 + Math.sin(sim.ambientTime * 5.2) * 0.35;

  // --- PASS 0: Soft Grounded Contact Shadow (continuous body + head) ---
  ctx.save();
  ctx.fillStyle = 'rgba(14, 32, 20, 0.27)';
  traceBodyRibbonPath(ctx, spine, 1.5, 0, 7);
  ctx.fill();
  ctx.translate(hx, hy + 7);
  ctx.rotate(sim.angle);
  ctx.scale(headScale, headScale);
  traceSnakeHeadPath(ctx, meta, 1, 1.2);
  ctx.fill();
  ctx.restore();

  // --- PASS 0.5: Stage 5 Bioluminescent Aura Trail ---
  if (meta.level === 5) {
    ctx.save();
    ctx.strokeStyle = `rgba(34, 211, 238, ${0.18 + Math.sin(sim.ambientTime * 5) * 0.06})`;
    ctx.lineWidth = meta.bodyMaxHalfWidth * 2.75;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(spine[0].x, spine[0].y);
    for (let i = 1; i < spine.length; i++) ctx.lineTo(spine[i].x, spine[i].y);
    ctx.stroke();

    ctx.strokeStyle = `rgba(57, 255, 122, ${0.15 + Math.sin(sim.ambientTime * 6.5) * 0.06})`;
    ctx.lineWidth = meta.bodyMaxHalfWidth * 2.0;
    ctx.stroke();
    ctx.restore();
  }

  // --- PASS 0.6: Heal Fruit Emerald Glow Pulse (full head+body+tail silhouette) ---
  if (sim.healGlowTimer > 0) {
    const gRatio = clamp(sim.healGlowTimer / 1.1, 0, 1);
    const pulse = 0.72 + Math.sin(sim.ambientTime * 18) * 0.28;
    ctx.save();
    ctx.globalAlpha = gRatio * 0.72 * pulse;
    ctx.fillStyle = '#4ade80';
    traceBodyRibbonPath(ctx, spine, 8.5);
    ctx.fill();
    ctx.translate(hx, hy);
    ctx.rotate(sim.angle);
    ctx.scale(headScale, headScale);
    traceSnakeHeadPath(ctx, meta, 1, 8.5);
    ctx.fill();
    ctx.restore();
  }

  // --- PASS 0.65: Chill (Frost) or Sticky Honey Slow Tint Aura ---
  if (sim.chillTimer > 0 || sim.honeySlowTimer > 0) {
    ctx.save();
    ctx.globalAlpha = 0.42 + Math.sin(sim.ambientTime * 12) * 0.12;
    ctx.fillStyle = sim.chillTimer > 0 ? '#7dd3fc' : '#f59e0b';
    traceBodyRibbonPath(ctx, spine, 5.5);
    ctx.fill();
    ctx.translate(hx, hy);
    ctx.rotate(sim.angle);
    ctx.scale(headScale, headScale);
    traceSnakeHeadPath(ctx, meta, 1, 5.5);
    ctx.fill();
    ctx.restore();
  }

  // --- PASS 0.7: Active Shield Protective Sapphire-Cyan Energy Wrap ---
  if (sim.shield > 0) {
    const sPulse = 0.6 + Math.sin(sim.ambientTime * 6.2) * 0.22;
    const shieldPad = 6.5 + Math.sin(sim.ambientTime * 5.2) * 1.1;
    ctx.save();
    // Outer translucent glowing cyan halo
    ctx.strokeStyle = `rgba(56, 189, 248, ${0.34 * sPulse})`;
    ctx.lineWidth = 7.5;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    traceBodyRibbonPath(ctx, spine, shieldPad);
    ctx.stroke();
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(sim.angle);
    ctx.scale(headScale, headScale);
    traceSnakeHeadPath(ctx, meta, 1, shieldPad);
    ctx.stroke();
    ctx.restore();

    // Crisp translucent blue inner shield rim wrapping silhouette
    ctx.strokeStyle = `rgba(125, 211, 252, ${0.78 * sPulse})`;
    ctx.lineWidth = 2.6;
    traceBodyRibbonPath(ctx, spine, shieldPad - 1.4);
    ctx.stroke();
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(sim.angle);
    ctx.scale(headScale, headScale);
    traceSnakeHeadPath(ctx, meta, 1, shieldPad - 1.4);
    ctx.stroke();
    ctx.restore();
    ctx.restore();
  }

  // --- PASS 0.8: Animated Flicking Crimson-Red Forked Tongue (UNDER snout tip) ---
  const tongueCycle = (sim.ambientTime * 0.78) % 1.0;
  const activeTongueBoost =
    sim.attackAnimTimer > 0 || sim.eatPuffTimer > 0 ? 1.0 : 0.0;
  const flickAmt =
    activeTongueBoost > 0
      ? 0.95
      : tongueCycle < 0.22
        ? Math.sin((tongueCycle / 0.22) * Math.PI)
        : 0;
  if (flickAmt > 0.05) {
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(sim.angle);
    ctx.scale(headScale, headScale);
    const tStart = meta.headLen - 3;
    const tLen = (11 + activeTongueBoost * 5) * flickAmt;
    const wiggle = Math.sin(sim.ambientTime * 42) * 2.2 * flickAmt;
    const fork = 4.6 * flickAmt + activeTongueBoost * 1.4;
    ctx.strokeStyle = '#7f1d1d';
    ctx.lineWidth = 4.0;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(tStart, 0);
    ctx.lineTo(tStart + tLen, wiggle);
    ctx.lineTo(tStart + tLen + 5.5, wiggle - fork);
    ctx.moveTo(tStart + tLen, wiggle);
    ctx.lineTo(tStart + tLen + 5.5, wiggle + fork);
    ctx.stroke();

    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 2.0;
    ctx.stroke();
    ctx.restore();
  }

  // --- PASS 1: UNIFIED OUTER INK OUTLINE (Body + Neck Joint Cap + Head -> ZERO SEAM!) ---
  ctx.save();
  ctx.fillStyle = meta.outlineColor;
  traceBodyRibbonPath(ctx, spine, outlineW);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(
    spine[0].x,
    spine[0].y,
    Math.max(0, meta.neckHalfWidth + outlineW),
    0,
    Math.PI * 2,
  );
  ctx.fill();
  ctx.translate(hx, hy);
  ctx.rotate(sim.angle);
  ctx.scale(headScale, headScale);
  traceSnakeHeadPath(ctx, meta, 1, outlineW);
  ctx.fill();
  ctx.restore();

  // --- PASS 2: CONTINUOUS BODY BASE FILL + SEAMLESS NECK CAP ---
  ctx.save();
  traceBodyRibbonPath(ctx, spine, 0);
  ctx.fillStyle = flashWhite ? '#f5fff8' : meta.bodyColor;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(
    spine[0].x,
    spine[0].y,
    Math.max(0, meta.neckHalfWidth + 0.6),
    0,
    Math.PI * 2,
  );
  ctx.fill();

  // --- PASS 3: CLIPPED BODY SHADING, OVERLAPPING SCALES, PATTERNS, HOOD RIBS & VEINS ---
  if (!flashWhite) {
    ctx.save();
    traceBodyRibbonPath(ctx, spine, 0);
    ctx.clip();

    // 3a. Soft shaded underside / lower-right flank for lush cartoon 3D roundness
    ctx.save();
    ctx.beginPath();
    for (let i = 0; i < spine.length; i++) {
      const sp = spine[i];
      const px = sp.x + sp.nx * sp.hw * 0.62;
      const py = sp.y + sp.ny * sp.hw * 0.62;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = meta.bodyDark;
    ctx.globalAlpha = 0.72;
    ctx.lineWidth = meta.bodyMaxHalfWidth * 1.15;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.restore();

    // 3b. Subtle cobra hood inner ribbed markings (Stage 3 Obsidian King Cobra)
    if (meta.level === 3) {
      for (let i = 2; i < spine.length - 1; i++) {
        const sp = spine[i];
        if (sp.t > 0.27) break;
        const hoodU = sp.t / 0.27;
        const alpha = Math.sin(hoodU * Math.PI) * 0.62;
        if (alpha < 0.08) continue;
        ctx.save();
        ctx.translate(sp.x, sp.y);
        ctx.rotate(Math.atan2(sp.ty, sp.tx));
        // Subtle dark-emerald ribbed hood scales + pale gold outer rim arcs
        ctx.strokeStyle = `rgba(64, 145, 108, ${alpha})`;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(0, -sp.hw * 0.88);
        ctx.quadraticCurveTo(5, -sp.hw * 0.5, 2, -sp.hw * 0.12);
        ctx.moveTo(0, sp.hw * 0.88);
        ctx.quadraticCurveTo(5, sp.hw * 0.5, 2, sp.hw * 0.12);
        ctx.stroke();
        if (i === 4 || i === 5) {
          // Subtle iconic pale-gold cobra spectacle accent
          ctx.fillStyle = 'rgba(212, 163, 89, 0.72)';
          ctx.beginPath();
          ctx.arc(-1, -sp.hw * 0.58, 3.0, 0, Math.PI * 2);
          ctx.arc(-1, sp.hw * 0.58, 3.0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }

    // 3c. Stage-specific overlapping scale crescents & dorsal markings along the spine
    for (let i = 1; i < spine.length - 1; i += 2) {
      const sp = spine[i];
      const ang = Math.atan2(sp.ty, sp.tx);
      const r = sp.hw;
      ctx.save();
      ctx.translate(sp.x, sp.y);
      ctx.rotate(ang);

      if (meta.level === 1) {
        // Meadow Viper: mottled olive & golden-brown diamond pattern + scale crescents
        if (i % 4 === 1 && sp.t < 0.92) {
          ctx.fillStyle = meta.patternColor;
          ctx.strokeStyle = meta.patternEdge;
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(r * 0.62, 0);
          ctx.lineTo(0, -r * 0.58);
          ctx.lineTo(-r * 0.62, 0);
          ctx.lineTo(0, r * 0.58);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        // Overlapping crisp crescent scale edges
        ctx.strokeStyle = 'rgba(26, 38, 16, 0.34)';
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        ctx.arc(-2, -r * 0.36, Math.max(0, 4.2), -0.9, 0.9);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(-2, r * 0.36, Math.max(0, 4.2), -0.9, 0.9);
        ctx.stroke();
      } else if (meta.level === 2) {
        // Emerald Python: lime sheen & pale gold diamond markings down spine
        if (i % 4 === 1 && sp.t < 0.93) {
          ctx.fillStyle = meta.patternColor;
          ctx.strokeStyle = meta.bodyDark;
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(r * 0.58, 0);
          ctx.lineTo(0, -r * 0.52);
          ctx.lineTo(-r * 0.58, 0);
          ctx.lineTo(0, r * 0.52);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        ctx.strokeStyle = 'rgba(9, 36, 20, 0.32)';
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        ctx.arc(-2, 0, Math.max(0, r * 0.66), -1.05, 1.05);
        ctx.stroke();
      } else if (meta.level === 3) {
        // Obsidian King Cobra: charcoal-emerald overlapping chevron bands & pale-gold accents
        ctx.strokeStyle = 'rgba(13, 20, 23, 0.65)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(-r * 0.3, -r * 0.85);
        ctx.lineTo(r * 0.36, 0);
        ctx.lineTo(-r * 0.3, r * 0.85);
        ctx.stroke();
        if (sp.t > 0.25 && i % 4 === 1 && sp.t < 0.92) {
          ctx.strokeStyle = 'rgba(212, 163, 89, 0.58)';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(-r * 0.24, -r * 0.54);
          ctx.lineTo(r * 0.32, 0);
          ctx.lineTo(-r * 0.24, r * 0.54);
          ctx.stroke();
        }
      } else if (meta.level === 4) {
        // Crimson Horned Viper: glowing amber dorsal stripes across rich crimson-burgundy scales
        ctx.strokeStyle = 'rgba(36, 7, 9, 0.45)';
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.arc(-2, 0, Math.max(0, r * 0.72), -1.05, 1.05);
        ctx.stroke();
        if (i % 4 === 1 && sp.t < 0.94) {
          ctx.fillStyle = meta.patternColor;
          ctx.beginPath();
          ctx.moveTo(r * 0.44, 0);
          ctx.lineTo(-r * 0.14, -r * 0.76);
          ctx.lineTo(-r * 0.46, -r * 0.56);
          ctx.lineTo(r * 0.04, 0);
          ctx.lineTo(-r * 0.46, r * 0.56);
          ctx.lineTo(-r * 0.14, r * 0.76);
          ctx.closePath();
          ctx.fill();
        }
      } else if (meta.level === 5) {
        // Apex Bio-Serpent: glowing neon-green & cyan energy veins inside midnight-teal scales
        ctx.strokeStyle = 'rgba(4, 13, 17, 0.55)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(-2, 0, Math.max(0, r * 0.74), -1.05, 1.05);
        ctx.stroke();

        const p = 0.5 + Math.sin(sim.ambientTime * 5.8 - i * 0.42) * 0.45;
        ctx.strokeStyle =
          i % 4 === 1
            ? `rgba(57, 255, 122, ${0.55 + p * 0.4})`
            : `rgba(34, 211, 238, ${0.45 + p * 0.4})`;
        ctx.lineWidth = i % 4 === 1 ? 2.2 : 1.6;
        ctx.beginPath();
        ctx.moveTo(-r * 0.36, -r * 0.76);
        ctx.lineTo(r * 0.32, 0);
        ctx.lineTo(-r * 0.36, r * 0.76);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 3d. Continuous bioluminescent spine vein for Stage 5 (seamless head-to-tail energy line!)
    if (meta.level === 5) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(spine[0].x, spine[0].y);
      for (let i = 1; i < spine.length - 1; i++) ctx.lineTo(spine[i].x, spine[i].y);
      ctx.strokeStyle = `rgba(57, 255, 122, ${0.45 + veinPulse * 0.45})`;
      ctx.lineWidth = 3.0;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();
      ctx.restore();
    }

    // 3e. Top-left cel-shaded specular sheen ribbon
    ctx.save();
    ctx.beginPath();
    for (let i = 0; i < spine.length - 2; i++) {
      const sp = spine[i];
      const px = sp.x - sp.nx * sp.hw * 0.42;
      const py = sp.y - sp.ny * sp.hw * 0.42;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = meta.highlightColor;
    ctx.globalAlpha = meta.level === 3 ? 0.32 : 0.46;
    ctx.lineWidth = Math.max(2.0, meta.neckHalfWidth * 0.32);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.restore();

    // 3f. Subtle metallic Armor upgrade sheen ticks if Armor > 0
    if (sim.armorLevel > 0) {
      ctx.save();
      ctx.strokeStyle = `rgba(226, 232, 240, ${0.22 + sim.armorLevel * 0.12})`;
      ctx.lineWidth = 2.0;
      for (let i = 3; i < spine.length - 2; i += 6) {
        const sp = spine[i];
        ctx.beginPath();
        ctx.moveTo(sp.x - sp.nx * sp.hw * 0.85, sp.y - sp.ny * sp.hw * 0.85);
        ctx.lineTo(sp.x - sp.nx * sp.hw * 0.15 + sp.tx * 4, sp.y - sp.ny * sp.hw * 0.15 + sp.ty * 4);
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.restore(); // End body clip
  }
  ctx.restore();

  // --- PASS 4: SEAMLESS AUTHENTIC TOP-DOWN SNAKE HEAD (exact same palette & fill, NO neck seam!) ---
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(sim.angle);
  ctx.scale(headScale, headScale);

  // Fill head seamlessly directly onto the continuous neck fill (zero internal outline!)
  traceSnakeHeadPath(ctx, meta, 1, 0);
  ctx.fillStyle = flashWhite ? '#f5fff8' : meta.bodyColor;
  ctx.fill();

  if (!flashWhite) {
    ctx.save();
    traceSnakeHeadPath(ctx, meta, 1, 0);
    ctx.clip();

    // Subtle shading on lower side of head matching the body
    ctx.fillStyle = meta.bodyDark;
    ctx.globalAlpha = 0.45;
    ctx.fillRect(-meta.headLen, meta.headHalfWidth * 0.12, meta.headLen * 2.2, meta.headHalfWidth * 1.4);

    // Top-left cel-shaded specular sheen on crown of head
    ctx.globalAlpha = 0.42;
    ctx.fillStyle = meta.highlightColor;
    ctx.beginPath();
    ctx.ellipse(meta.headLen * 0.34, -meta.headHalfWidth * 0.3, Math.max(0, meta.headLen * 0.36), Math.max(0, meta.headHalfWidth * 0.24), -0.16, 0, Math.PI * 2);
    ctx.fill();

    // Authentic stage-matched dorsal crown marking on the head!
    ctx.globalAlpha = 0.92;
    if (meta.level === 1 || meta.level === 2) {
      // Classic diamond/chevron crown patch matching torso markings
      ctx.fillStyle = meta.patternColor;
      ctx.strokeStyle = meta.patternEdge;
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(meta.headLen * 0.42, 0);
      ctx.lineTo(meta.headLen * 0.08, -meta.headHalfWidth * 0.44);
      ctx.lineTo(-meta.headLen * 0.16, 0);
      ctx.lineTo(meta.headLen * 0.08, meta.headHalfWidth * 0.44);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (meta.level === 3) {
      // Subtle dark-emerald & gold cobra crown scales
      ctx.strokeStyle = meta.patternEdge;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-2, -meta.headHalfWidth * 0.42);
      ctx.lineTo(meta.headLen * 0.38, 0);
      ctx.lineTo(-2, meta.headHalfWidth * 0.42);
      ctx.stroke();
    } else if (meta.level === 4) {
      // Glowing amber chevron stripe matching Crimson Horned Viper body
      ctx.fillStyle = meta.patternColor;
      ctx.beginPath();
      ctx.moveTo(meta.headLen * 0.56, 0);
      ctx.lineTo(meta.headLen * 0.08, -meta.headHalfWidth * 0.5);
      ctx.lineTo(-meta.headLen * 0.08, -meta.headHalfWidth * 0.28);
      ctx.lineTo(meta.headLen * 0.26, 0);
      ctx.lineTo(-meta.headLen * 0.08, meta.headHalfWidth * 0.28);
      ctx.lineTo(meta.headLen * 0.08, meta.headHalfWidth * 0.5);
      ctx.closePath();
      ctx.fill();
    } else if (meta.level === 5) {
      // Bioluminescent neon-green & cyan crown energy veins flowing seamlessly from neck to snout
      ctx.strokeStyle = `rgba(57, 255, 122, ${0.65 + veinPulse * 0.35})`;
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-meta.neckHalfWidth * 0.72, 0);
      ctx.lineTo(meta.headLen * 0.76, 0);
      ctx.stroke();
      ctx.strokeStyle = `rgba(34, 211, 238, ${0.55 + veinPulse * 0.4})`;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(meta.headLen * 0.06, -meta.headHalfWidth * 0.55);
      ctx.lineTo(meta.headLen * 0.44, 0);
      ctx.lineTo(meta.headLen * 0.06, meta.headHalfWidth * 0.55);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Subtle sleek viper brow ridges (Stage 4 & Stage 5 — true authentic horned viper anatomy!)
  if (meta.browRidges) {
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.fillStyle = meta.level === 5 ? '#0ea5e9' : '#7f1d1d';
      ctx.strokeStyle = meta.outlineColor;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(meta.headLen * 0.48, side * meta.headHalfWidth * 0.58);
      ctx.lineTo(meta.headLen * 0.16, side * (meta.headHalfWidth * 0.94 + 3.2));
      ctx.lineTo(meta.headLen * 0.14, side * meta.headHalfWidth * 0.52);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  // Expressive slit eyes placed realistically toward the upper sides of the head
  const eyeX = meta.headLen * 0.44;
  const eyeY = meta.headHalfWidth * 0.56;
  const eyeRx = 4.2 + meta.level * 0.22;
  const eyeRy = 3.2 + meta.level * 0.16;
  for (const side of [-1, 1]) {
    ctx.save();
    if (meta.eyeGlow) {
      ctx.fillStyle = meta.level === 5 ? 'rgba(34,211,238,0.4)' : 'rgba(251,191,36,0.38)';
      ctx.beginPath();
      ctx.arc(eyeX, side * eyeY, eyeRx + 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
    // Iris
    ctx.fillStyle = meta.eyeIris;
    ctx.strokeStyle = meta.outlineColor;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(eyeX, side * eyeY, Math.max(0, eyeRx), Math.max(0, eyeRy), side * 0.24, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Crisp vertical reptilian slit pupil
    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.ellipse(eyeX + 0.8, side * eyeY, Math.max(0, 1.05), Math.max(0, eyeRy * 0.85), side * 0.24, 0, Math.PI * 2);
    ctx.fill();
    // Tiny crisp white specular catchlight dot
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(eyeX - 1.1, side * (eyeY - 0.9), 1.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Subtle nostril pits near snout tip
  ctx.fillStyle = meta.outlineColor;
  ctx.beginPath();
  ctx.arc(meta.headLen * 0.83, -meta.headHalfWidth * 0.18, 1.3, 0, Math.PI * 2);
  ctx.arc(meta.headLen * 0.83, meta.headHalfWidth * 0.18, 1.3, 0, Math.PI * 2);
  ctx.fill();

  // Jaw-open / venom muzzle flash right at snout when firing Venom Bolt
  if (sim.attackAnimTimer > 0.24 && meta.level >= 2) {
    const fAlpha = clamp((sim.attackAnimTimer - 0.24) / 0.22, 0, 1);
    ctx.save();
    ctx.globalAlpha = fAlpha;
    ctx.fillStyle = meta.level === 5 ? '#22d3ee' : '#4ade80';
    ctx.beginPath();
    ctx.ellipse(meta.headLen + 5, 0, Math.max(0, 10 * fAlpha), Math.max(0, 7 * fAlpha), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(meta.headLen + 3, 0, Math.max(0, 5 * fAlpha), Math.max(0, 3.5 * fAlpha), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

type FruitKind = 'red' | 'heal' | 'shield';

interface FruitItem {
  id: number;
  kind: FruitKind;
  x: number;
  y: number;
  age: number;
  bonus: boolean;
  anim: SpriteAnimationState;
}

interface CoinPopup {
  x: number;
  y: number;
  vy: number;
  ttl: number;
  maxTtl: number;
  anim: SpriteAnimationState;
}

interface SpawnTelegraph {
  x: number;
  y: number;
  timer: number;
  duration: number;
  spec: MinionSpec;
}

interface Minion {
  id: number;
  spec: MinionSpec;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  radius: number;
  facingLeft: boolean;
  angle: number;
  anim: SpriteAnimationState;
  state: 'patrol' | 'telegraph' | 'dash' | 'leap' | 'roll';
  stateTimer: number;
  abilityTimer: number;
  dashDirX: number;
  dashDirY: number;
  hitFlash: number;
  seed: number;
}

interface Projectile {
  id: number;
  fromPlayer: boolean;
  style: EnemyProjectileStyle;
  playerKind?: 'normal' | 'acid_burst' | 'bio_bolt' | 'fang_spit' | 'plasma';
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  radius: number;
  damage: number;
  pierceLeft: number;
  hitIds: Set<number>;
  ttl: number;
  bouncesLeft: number;
  explosive: boolean;
  applyChill: boolean;
  spawnToxicOnEnd: boolean;
  homing?: boolean;
  anim: SpriteAnimationState;
}

interface DashGhost {
  x: number;
  y: number;
  angle: number;
  ttl: number;
  maxTtl: number;
  color: string;
}

interface BossEntity {
  biomeId: BiomeId;
  lifePhase: 1 | 2;
  livesLeft: 2 | 1;
  transitionTimer: number;
  chargeBurstLeft: number;
  trailDropTimer: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  radius: number;
  angle: number;
  facingLeft: boolean;
  anim: SpriteAnimationState;
  phase:
    | 'chase'
    | 'enraged_transition'
    | 'telegraph_charge'
    | 'charge'
    | 'telegraph_volley'
    | 'volley'
    | 'summon'
    | 'slam'
    | 'beam';
  phaseTimer: number;
  chargeDirX: number;
  chargeDirY: number;
  volleyCount: number;
  attackCounter: number;
  hitFlash: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  ttl: number;
  maxTtl: number;
  shape: 'circle' | 'spark' | 'ring';
}

interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  size: number;
  ttl: number;
  maxTtl: number;
}

interface HudSnapshot {
  biomeId: BiomeId;
  biomeName: string;
  biomeShort: string;
  biomeAccent: string;
  diffLabel: string;
  diffColor: string;
  diffBorder: string;
  diffBadgeBg: string;
  diffCoinMult: number;
  bossBarGradient: string;
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  armorLevel: number;
  healthLevel: number;
  speedLevel: number;
  cooldownLevel: number;
  evoLevel: number;
  fruitsInCycle: number;
  totalFruits: number;
  coins: number;
  coinsEarned: number;
  score: number;
  highScore: number;
  winStreak: number;
  bossActive: boolean;
  bossWarning: boolean;
  bossName: string;
  bossTitle: string;
  bossHp: number;
  bossMaxHp: number;
  bossLifePhase: 1 | 2;
  bossLivesLeft: 2 | 1;
  bossTransitioning: boolean;
  bossDefeatedName: string;
  attackReadyPct: number;
  specialReadyPct: number;
  dashReadyPct: number;
  attackCdSec: number;
  specialCdSec: number;
  dashCdSec: number;
  unlockFlash: boolean;
  canAffordAny: boolean;
}

interface SimState {
  idSeq: number;
  biomeId: BiomeId;
  difficulty: DifficultyTier;
  // Snake
  headX: number;
  headY: number;
  dir: SwipeDir;
  dirBuffer: SwipeDir[];
  angle: number;
  trail: TrailPoint[];
  bodyCount: number;
  attackAnimTimer: number;
  eatPuffTimer: number;
  evoFlashTimer: number;
  healGlowTimer: number;
  chillTimer: number;
  honeySlowTimer: number;
  hazardTickTimer: number;
  playerHazardTickTimer: number;
  muzzleRecoil: number;
  fireCooldown: number;
  specialCooldown: number;
  dashTimer: number;
  dashCooldown: number;
  dashDirX: number;
  dashDirY: number;
  dashTrailTimer: number;
  dashHitIds: Set<number>;
  dashGhosts: DashGhost[];
  invulnTimer: number;
  hitFlashTimer: number;
  // Stats & progression
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  healthLevel: number;
  armorLevel: number;
  speedLevel: number;
  cooldownLevel: number;
  evoLevel: number;
  fruitsInCycle: number;
  totalFruits: number;
  totalCoins: number;
  coinsEarned: number;
  score: number;
  // Entities
  fruits: FruitItem[];
  coinsVfx: CoinPopup[];
  telegraphs: SpawnTelegraph[];
  minions: Minion[];
  projectiles: Projectile[];
  hazards: HazardZone[];
  rings: ExpandingRing[];
  beams: SolarBeam[];
  boss: BossEntity | null;
  bossWarningTimer: number;
  bossDefeatedName: string;
  // Timers & Juice
  minionTimer: number;
  healFruitTimer: number;
  shieldFruitTimer: number;
  hitStopTimer: number;
  shakeTimer: number;
  shakeMag: number;
  particles: Particle[];
  texts: FloatingText[];
  unlockBannerTimer: number;
  unlockBannerText: string;
  phase2BannerTimer: number;
  ambientTime: number;
  titleAngle: number;
  // HUD throttle
  hudDirty: boolean;
  hudSyncTimer: number;
}

function loadTotalCoins(): number {
  try {
    const raw = localStorage.getItem(TOTAL_COINS_KEY);
    if (!raw) return 0;
    const n = parseInt(raw, 10);
    return Number.isFinite(n) && n > 0 ? n : 0;
  } catch {
    return 0;
  }
}

function saveTotalCoins(total: number) {
  try {
    const safe = Math.max(0, Math.floor(Number.isFinite(total) ? total : 0));
    localStorage.setItem(TOTAL_COINS_KEY, String(safe));
  } catch {
    // Ignore storage quota errors
  }
}

function loadHighScore(): number {
  try {
    const raw =
      localStorage.getItem(HIGH_SCORE_KEY) ??
      localStorage.getItem(LEGACY_HIGH_SCORE_KEY);
    const n = raw ? parseInt(raw, 10) : 0;
    return Number.isFinite(n) && n > 0 ? n : 0;
  } catch {
    return 0;
  }
}

function saveHighScore(score: number) {
  try {
    const prev = loadHighScore();
    if (score > prev) {
      localStorage.setItem(HIGH_SCORE_KEY, String(Math.floor(score)));
    }
  } catch {
    // Ignore storage quota errors
  }
}

function loadWinStreak(): number {
  try {
    const n = parseInt(localStorage.getItem(WIN_STREAK_KEY) ?? '0', 10);
    return Number.isFinite(n) && n >= 0 ? n : 0;
  } catch {
    return 0;
  }
}

function saveWinStreak(streak: number) {
  try {
    localStorage.setItem(WIN_STREAK_KEY, String(Math.max(0, Math.floor(streak))));
  } catch {
    // Ignore storage quota errors
  }
}

function loadKeybindings(): KeybindingsMap {
  try {
    const raw = localStorage.getItem(KEYBINDINGS_KEY);
    if (!raw) return {...DEFAULT_KEYBINDINGS};
    const parsed = JSON.parse(raw) as Partial<KeybindingsMap>;
    const merged: KeybindingsMap = {...DEFAULT_KEYBINDINGS};
    (Object.keys(DEFAULT_KEYBINDINGS) as KeybindAction[]).forEach((k) => {
      if (typeof parsed[k] === 'string' && parsed[k]!.length > 0) {
        merged[k] = parsed[k]!;
      }
    });
    return merged;
  } catch {
    return {...DEFAULT_KEYBINDINGS};
  }
}

function saveKeybindings(kb: KeybindingsMap) {
  try {
    localStorage.setItem(KEYBINDINGS_KEY, JSON.stringify(kb));
  } catch {
    // Ignore storage quota errors
  }
}

function loadMobileControlMode(): MobileControlMode {
  try {
    const raw = localStorage.getItem(MOBILE_CONTROL_MODE_KEY);
    return raw === 'direct' ? 'direct' : 'joystick';
  } catch {
    return 'joystick';
  }
}

function saveMobileControlMode(mode: MobileControlMode) {
  try {
    localStorage.setItem(MOBILE_CONTROL_MODE_KEY, mode);
  } catch {
    // Ignore storage quota errors
  }
}

interface AudioPrefs {
  musicMuted: boolean;
  musicVolume: number;
  sfxMuted: boolean;
  sfxVolume: number;
}

function loadAudioPrefs(): AudioPrefs {
  try {
    const raw = localStorage.getItem(AUDIO_SETTINGS_KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<AudioPrefs>;
      return {
        musicMuted: Boolean(p.musicMuted),
        musicVolume:
          typeof p.musicVolume === 'number' && Number.isFinite(p.musicVolume)
            ? clamp(p.musicVolume, 0, 1)
            : getConfig('defaultMusicVolume'),
        sfxMuted: Boolean(p.sfxMuted),
        sfxVolume:
          typeof p.sfxVolume === 'number' && Number.isFinite(p.sfxVolume)
            ? clamp(p.sfxVolume, 0, 1)
            : getConfig('defaultSfxVolume'),
      };
    }
  } catch {
    // ignore
  }
  return {
    musicMuted: false,
    musicVolume: getConfig('defaultMusicVolume'),
    sfxMuted: false,
    sfxVolume: getConfig('defaultSfxVolume'),
  };
}

function saveAudioPrefs(prefs: AudioPrefs) {
  try {
    localStorage.setItem(AUDIO_SETTINGS_KEY, JSON.stringify(prefs));
  } catch {
    // ignore
  }
}

function loadHideHudSettings(): boolean {
  try {
    return localStorage.getItem(HIDE_HUD_SETTINGS_KEY) === 'true';
  } catch {
    return false;
  }
}

function saveHideHudSettings(hidden: boolean) {
  try {
    localStorage.setItem(HIDE_HUD_SETTINGS_KEY, String(hidden));
  } catch {
    // ignore
  }
}

/**
 * TRUE UNIFORM RANDOM 1-6 DICE ROLL.
 * Never hardcoded or seeded. During consecutive ROLL AGAIN rounds,
 * excludes lastBiomeId so players always get a fresh biome across the other 5.
 */
function rollFreshBiomeId(excludeId: BiomeId | null): BiomeId {
  let rolled = (Math.floor(Math.random() * 6) + 1) as BiomeId;
  if (excludeId !== null && rolled === excludeId) {
    for (let i = 0; i < 20; i++) {
      const retry = (Math.floor(Math.random() * 6) + 1) as BiomeId;
      if (retry !== excludeId) {
        rolled = retry;
        break;
      }
    }
    if (rolled === excludeId) {
      rolled = ((rolled % 6) + 1) as BiomeId;
    }
  }
  return rolled;
}

function isLikelyMobileDevice(): boolean {
  if (typeof window === 'undefined') return false;
  const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  const ua = /Android|iPhone|iPad|iPod|webOS|BlackBerry|IEMobile|Opera Mini/i.test(
    navigator.userAgent,
  );
  return coarse || ua;
}

function tryLockLandscape() {
  if (!isLikelyMobileDevice()) return;
  try {
    const orient = screen.orientation as unknown as {
      lock?: (mode: string) => Promise<void>;
    };
    if (orient && typeof orient.lock === 'function') {
      orient.lock('landscape').catch(() => {});
    }
  } catch {
    // Ignore unsupported orientation lock errors
  }
}

function canAffordAnyUpgrade(
  coins: number,
  h: number,
  a: number,
  s: number,
  c: number,
): boolean {
  const levels = [h, a, s, c];
  return levels.some((lv) => lv < 3 && coins >= UPGRADE_COSTS[lv]);
}

function createInitialSim(
  canvasWidth: number,
  canvasHeight: number,
  startEvoLevel: number,
  startScore: number,
  biomeId: BiomeId = 1,
  savedTotalCoins?: number,
): SimState {
  const cx = canvasWidth / 2;
  const cy = canvasHeight / 2;
  const clampedEvo = clamp(
    Math.round(startEvoLevel),
    1,
    getConfig('maxEvolutionLevel'),
  );
  const maxHp = getConfig('maxHealth');
  const maxShield = getConfig('maxShield');
  const fruitsPerEvo = getConfig('fruitsPerEvolution');
  const initialTotalFruits = (clampedEvo - 1) * fruitsPerEvo;
  const initialBodyCount = getConfig('initialSnakeLength');
  const trail: TrailPoint[] = [];
  for (let i = 0; i < initialBodyCount * 16 + 32; i++) {
    trail.push({x: cx - i * 3.5, y: cy, angle: 0});
  }
  const initialCoins = savedTotalCoins ?? loadTotalCoins();

  return {
    idSeq: 1,
    biomeId,
    difficulty: DIFFICULTY_TIERS[biomeId],
    headX: cx,
    headY: cy,
    dir: 'right',
    dirBuffer: [],
    angle: 0,
    trail,
    bodyCount: initialBodyCount,
    attackAnimTimer: 0,
    eatPuffTimer: 0,
    evoFlashTimer: 0,
    healGlowTimer: 0,
    chillTimer: 0,
    honeySlowTimer: 0,
    hazardTickTimer: 0,
    playerHazardTickTimer: 0,
    muzzleRecoil: 0,
    fireCooldown: 0,
    specialCooldown: 0,
    dashTimer: 0,
    dashCooldown: 0,
    dashDirX: 1,
    dashDirY: 0,
    dashTrailTimer: 0,
    dashHitIds: new Set(),
    dashGhosts: [],
    invulnTimer: 0.8,
    hitFlashTimer: 0,
    hp: maxHp,
    maxHp,
    shield: 0,
    maxShield,
    healthLevel: 0,
    armorLevel: 0,
    speedLevel: 0,
    cooldownLevel: 0,
    evoLevel: clampedEvo,
    fruitsInCycle: 0,
    totalFruits: initialTotalFruits,
    totalCoins: initialCoins,
    coinsEarned: 0,
    score: startScore,
    fruits: [],
    coinsVfx: [],
    telegraphs: [],
    minions: [],
    projectiles: [],
    hazards: [],
    rings: [],
    beams: [],
    boss: null,
    bossWarningTimer:
      clampedEvo >= getConfig('maxEvolutionLevel')
        ? getConfig('bossWarningDuration')
        : 0,
    bossDefeatedName: '',
    minionTimer: 2.2,
    healFruitTimer: 6.5,
    shieldFruitTimer: 8.5,
    hitStopTimer: 0,
    shakeTimer: 0,
    shakeMag: 0,
    particles: [],
    texts: [],
    unlockBannerTimer: 0,
    unlockBannerText: '',
    phase2BannerTimer: 0,
    ambientTime: 0,
    titleAngle: 0,
    hudDirty: true,
    hudSyncTimer: 0,
  };
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stepperRef = useRef<ReturnType<typeof createFixedStepper>>();
  const renderersRef = useRef<ReturnType<typeof createRenderers> | null>(null);
  if (!renderersRef.current) {
    renderersRef.current = createRenderers();
  }

  // Update browser tab title & load crisp cartoon arcade Google Fonts
  useEffect(() => {
    document.title = 'EVOSNAKE';
    const id = 'evosnake-fonts';
    if (!document.getElementById(id)) {
      const link = document.createElement('link');
      link.id = id;
      link.rel = 'stylesheet';
      link.href =
        'https://fonts.googleapis.com/css2?family=Fredoka:wght@600;700&family=Nunito:wght@600;700;800;900&display=swap';
      document.head.appendChild(link);
    }
  }, []);

  // --- PLAYGROUND SDK INTEGRATION ---
  const {sdk, isReady} = usePlayground();
  const [exitChat] = useRpc<Record<string, unknown>, void>('ExitChat');

  // --- ASSETS ---
  const {assets, isReady: assetsReady} = useAssets(ASSETS_MANIFEST);
  const isPageVisible = usePageVisibility();

  const canvasWidth = getConfig('baseCanvasWidth') as number;
  const canvasHeight = getConfig('baseCanvasHeight') as number;
  const maxEvoLevel = getConfig('maxEvolutionLevel');
  const fruitsPerEvo = getConfig('fruitsPerEvolution');

  const arena = useMemo(
    () => ({
      left: getConfig('arenaPadLeft'),
      right: canvasWidth - getConfig('arenaPadRight'),
      top: getConfig('arenaPadTop'),
      bottom: canvasHeight - getConfig('arenaPadBottom'),
      width:
        canvasWidth - getConfig('arenaPadLeft') - getConfig('arenaPadRight'),
      height:
        canvasHeight - getConfig('arenaPadTop') - getConfig('arenaPadBottom'),
    }),
    [canvasWidth, canvasHeight],
  );

  // Do not remove: Playground save/resume
  const {initialLevel, initialScore, persistenceEnabled, autoStartPending} =
    usePlaygroundResume({
      isReady,
      assetsReady,
      onAutoStart: () => {
        if (gameStateRef.current.status === 'START') {
          initGame();
        }
      },
    });

  const startLevel = Math.min(Math.max(1, initialLevel), maxEvoLevel);
  const startScore = initialScore;

  const levelStartScoreRef = useRef(startScore);
  const prevLevelRef = useRef(startLevel);
  const runWonRef = useRef(false);

  const [gameState, setGameState] = useState<GameState>({
    status: 'START',
    score: startScore,
    level: startLevel,
  });

  const gameStateRef = useRef(gameState);
  gameStateRef.current = gameState;

  // Overlay, Settings, Keybindings & Audio States
  const initialAudio = useMemo(loadAudioPrefs, []);
  const [isGameMenuOpen, setIsGameMenuOpen] = useState(false);
  const [isStoreOpen, setIsStoreOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isHowToPlayOpen, setIsHowToPlayOpen] = useState(false);
  const [sfxMuted, setSfxMuted] = useState(initialAudio.sfxMuted);
  const [sfxVolume, setSfxVolume] = useState(initialAudio.sfxVolume);
  const [musicMuted, setMusicMuted] = useState(initialAudio.musicMuted);
  const [musicVolume, setMusicVolume] = useState(initialAudio.musicVolume);
  const [assistOn, setAssistOn] = useState(false);
  const [highScore, setHighScore] = useState<number>(loadHighScore);
  const [totalCoins, setTotalCoins] = useState<number>(loadTotalCoins);
  const [winStreak, setWinStreak] = useState<number>(loadWinStreak);
  const [keybindings, setKeybindings] = useState<KeybindingsMap>(loadKeybindings);
  const [rebindingAction, setRebindingAction] = useState<KeybindAction | null>(null);
  const [mobileControlMode, setMobileControlMode] = useState<MobileControlMode>(
    loadMobileControlMode,
  );
  const [hideHudSettings, setHideHudSettings] =
    useState<boolean>(loadHideHudSettings);
  const [settingsFeedback, setSettingsFeedback] = useState<string | null>(null);
  const settingsFeedbackTimerRef = useRef<number | null>(null);
  const [pendingBiomeId, setPendingBiomeId] = useState<BiomeId | null>(null);
  const [isPortraitMobile, setIsPortraitMobile] = useState(false);

  const closeSettings = useCallback(() => {
    setRebindingAction(null);
    setSettingsFeedback(null);
    if (settingsFeedbackTimerRef.current) {
      window.clearTimeout(settingsFeedbackTimerRef.current);
      settingsFeedbackTimerRef.current = null;
    }
    setIsSettingsOpen(false);
    gameAudio.playCrispClick();
  }, []);

  const toggleSettings = useCallback(() => {
    setRebindingAction(null);
    setSettingsFeedback(null);
    if (settingsFeedbackTimerRef.current) {
      window.clearTimeout(settingsFeedbackTimerRef.current);
      settingsFeedbackTimerRef.current = null;
    }
    setIsSettingsOpen((prev) => !prev);
    gameAudio.playCrispClick();
  }, []);

  const resetAllSettings = useCallback(() => {
    setRebindingAction(null);
    const defMusicVol = getConfig('defaultMusicVolume');
    const defSfxVol = getConfig('defaultSfxVolume');
    setMusicMuted(false);
    setMusicVolume(defMusicVol);
    setSfxMuted(false);
    setSfxVolume(defSfxVol);
    saveAudioPrefs({
      musicMuted: false,
      musicVolume: defMusicVol,
      sfxMuted: false,
      sfxVolume: defSfxVol,
    });
    const defKb = {...DEFAULT_KEYBINDINGS};
    setKeybindings(defKb);
    saveKeybindings(defKb);
    setMobileControlMode('joystick');
    saveMobileControlMode('joystick');
    setHideHudSettings(false);
    saveHideHudSettings(false);
    setAssistOn(false);
    gameAudio.setMuted(false);
    gameAudio.setVolume(defSfxVol);
    gameAudio.playConfirmSelect();
    setSettingsFeedback('All settings reset to defaults!');
    if (settingsFeedbackTimerRef.current) {
      window.clearTimeout(settingsFeedbackTimerRef.current);
    }
    settingsFeedbackTimerRef.current = window.setTimeout(() => {
      setSettingsFeedback(null);
      settingsFeedbackTimerRef.current = null;
    }, 1800);
  }, []);

  useEffect(() => {
    return () => {
      if (settingsFeedbackTimerRef.current) {
        window.clearTimeout(settingsFeedbackTimerRef.current);
      }
    };
  }, []);

  const isGameMenuOpenRef = useRef(isGameMenuOpen);
  const isStoreOpenRef = useRef(isStoreOpen);
  const isSettingsOpenRef = useRef(isSettingsOpen);
  const isHowToPlayOpenRef = useRef(isHowToPlayOpen);
  const assistOnRef = useRef(assistOn);
  const pendingBiomeIdRef = useRef<BiomeId | null>(pendingBiomeId);
  const isPortraitMobileRef = useRef(isPortraitMobile);
  const keybindingsRef = useRef(keybindings);
  const rebindingActionRef = useRef(rebindingAction);
  const mobileControlModeRef = useRef(mobileControlMode);
  const winStreakRef = useRef(winStreak);
  const lastBiomeIdRef = useRef<BiomeId | null>(null);
  const pendingRunArgsRef = useRef<{level: number; score: number}>({
    level: startLevel,
    score: startScore,
  });

  isGameMenuOpenRef.current = isGameMenuOpen;
  isStoreOpenRef.current = isStoreOpen;
  isSettingsOpenRef.current = isSettingsOpen;
  isHowToPlayOpenRef.current = isHowToPlayOpen;
  assistOnRef.current = assistOn;
  pendingBiomeIdRef.current = pendingBiomeId;
  isPortraitMobileRef.current = isPortraitMobile;
  keybindingsRef.current = keybindings;
  rebindingActionRef.current = rebindingAction;
  mobileControlModeRef.current = mobileControlMode;
  winStreakRef.current = winStreak;

  // Request landscape lock safely on mobile & auto-pause if held vertically
  useEffect(() => {
    tryLockLandscape();
    const check = () => {
      const mobile = isLikelyMobileDevice();
      setIsPortraitMobile(mobile && window.innerHeight > window.innerWidth);
    };
    check();
    window.addEventListener('resize', check);
    window.addEventListener('orientationchange', check);
    return () => {
      window.removeEventListener('resize', check);
      window.removeEventListener('orientationchange', check);
    };
  }, []);

  // Touch Controls
  const touchRef = useRef(createTouchState());
  const showTouchControls = useTouchMode(touchRef);
  useTouchReset(
    touchRef,
    gameState.status,
    showTouchControls,
    isGameMenuOpen ||
      isStoreOpen ||
      isSettingsOpen ||
      pendingBiomeId !== null ||
      isPortraitMobile,
  );
  useDirectTouchDrag(
    touchRef,
    showTouchControls &&
      mobileControlMode === 'direct' &&
      gameState.status === 'PLAYING' &&
      !isGameMenuOpen &&
      !isStoreOpen &&
      !isSettingsOpen &&
      pendingBiomeId === null &&
      !isPortraitMobile,
  );

  // Simulation Ref
  const simRef = useRef<SimState>(
    createInitialSim(
      canvasWidth,
      canvasHeight,
      startLevel,
      startScore,
      1,
      loadTotalCoins(),
    ),
  );

  const [hud, setHud] = useState<HudSnapshot>(() => {
    const initCoins = loadTotalCoins();
    const b1 = getBiomeById(1);
    const d1 = DIFFICULTY_TIERS[1];
    return {
      biomeId: 1,
      biomeName: b1.name,
      biomeShort: b1.shortName,
      biomeAccent: b1.accentColor,
      diffLabel: d1.label,
      diffColor: d1.color,
      diffBorder: d1.borderColor,
      diffBadgeBg: d1.badgeBg,
      diffCoinMult: d1.coinBonusMult,
      bossBarGradient: b1.boss.barGradient,
      hp: getConfig('maxHealth'),
      maxHp: getConfig('maxHealth'),
      shield: 0,
      maxShield: getConfig('maxShield'),
      armorLevel: 0,
      healthLevel: 0,
      speedLevel: 0,
      cooldownLevel: 0,
      evoLevel: startLevel,
      fruitsInCycle: 0,
      totalFruits: 0,
      coins: initCoins,
      coinsEarned: 0,
      score: startScore,
      highScore: loadHighScore(),
      winStreak: loadWinStreak(),
      bossActive: false,
      bossWarning: false,
      bossName: b1.boss.name,
      bossTitle: b1.boss.title,
      bossHp: 0,
      bossMaxHp: 1,
      bossLifePhase: 1,
      bossLivesLeft: 2,
      bossTransitioning: false,
      bossDefeatedName: '',
      attackReadyPct: 1,
      specialReadyPct: 1,
      dashReadyPct: 1,
      attackCdSec: 0,
      specialCdSec: 0,
      dashCdSec: 0,
      unlockFlash: false,
      canAffordAny: canAffordAnyUpgrade(initCoins, 0, 0, 0, 0),
    };
  });

  useEffect(() => {
    gameAudio.setVolume(sfxVolume);
    gameAudio.setMuted(sfxMuted);
    saveAudioPrefs({musicMuted, musicVolume, sfxMuted, sfxVolume});
  }, [sfxMuted, sfxVolume, musicMuted, musicVolume]);

  useEffect(() => {
    if (gameState.level !== prevLevelRef.current) {
      prevLevelRef.current = gameState.level;
      levelStartScoreRef.current = gameStateRef.current.score;
    }
  }, [gameState.level]);

  useEffect(() => {
    if (gameState.status === 'VICTORY') {
      clearShake(simRef.current);
      runWonRef.current = true;
      gameAudio.playVictoryFanfare();
      saveHighScore(simRef.current.score);
      setHighScore(loadHighScore());
      const nextStreak = winStreakRef.current + 1;
      winStreakRef.current = nextStreak;
      setWinStreak(nextStreak);
      saveWinStreak(nextStreak);
    } else if (gameState.status === 'GAME_OVER') {
      clearShake(simRef.current);
      gameAudio.playDefeatMotif();
      saveHighScore(simRef.current.score);
      setHighScore(loadHighScore());
      winStreakRef.current = 0;
      setWinStreak(0);
      saveWinStreak(0);
    } else if (gameState.status !== 'PLAYING') {
      clearShake(simRef.current);
    }
  }, [gameState.status]);

  useEffect(() => {
    if (isGameMenuOpen || isStoreOpen || isSettingsOpen || isPortraitMobile) {
      clearShake(simRef.current);
    }
  }, [isGameMenuOpen, isStoreOpen, isSettingsOpen, isPortraitMobile]);

  useEffect(() => {
    const canHandleBackKey = gameState.status !== 'START';
    (window as CustomWindow).canHandleBackKey = canHandleBackKey;
    if (window.parent && window.parent !== window) {
      window.parent.postMessage(
        {
          type: 'PLAYGROUND_CAN_HANDLE_BACK_KEY',
          value: canHandleBackKey,
        },
        '*',
      );
    }
  }, [gameState.status]);

  // --- Helpers for spawning inside spacious arena ---
  const spawnFruit = useCallback(
    (
      sim: SimState,
      customX?: number,
      customY?: number,
      bonus = false,
      kind: FruitKind = 'red',
    ) => {
      const margin = 46;
      let fx =
        customX ??
        arena.left + margin + Math.random() * (arena.width - margin * 2);
      let fy =
        customY ??
        arena.top + margin + Math.random() * (arena.height - margin * 2);
      if (customX === undefined || customY === undefined) {
        const minHeadClear = kind === 'red' ? 115 : 155;
        for (let attempt = 0; attempt < 30; attempt++) {
          const cx =
            arena.left + margin + Math.random() * (arena.width - margin * 2);
          const cy =
            arena.top + margin + Math.random() * (arena.height - margin * 2);
          const dHead = Math.hypot(cx - sim.headX, cy - sim.headY);
          const tooCloseFruit = sim.fruits.some(
            (f) => Math.hypot(f.x - cx, f.y - cy) < 62,
          );
          const tooCloseEnemy =
            kind !== 'red' &&
            sim.minions.some((m) => Math.hypot(m.x - cx, m.y - cy) < 75);
          if (dHead > minHeadClear && !tooCloseFruit && !tooCloseEnemy) {
            fx = cx;
            fy = cy;
            break;
          }
        }
      } else {
        fx = clamp(fx, arena.left + margin, arena.right - margin);
        fy = clamp(fy, arena.top + margin, arena.bottom - margin);
      }
      sim.fruits.push({
        id: sim.idSeq++,
        kind,
        x: fx,
        y: fy,
        age: 0,
        bonus,
        anim: {
          currentAction: bonus ? 'other' : 'idle',
          currentFrame: Math.floor(Math.random() * 16),
          timer: 0,
        },
      });
    },
    [arena],
  );

  const spawnParticles = (
    sim: SimState,
    x: number,
    y: number,
    color: string,
    count: number,
    speed = 190,
    size = 6.5,
  ) => {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = (0.35 + Math.random() * 0.85) * speed;
      sim.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: size * (0.6 + Math.random() * 0.7),
        color,
        ttl: 0.35 + Math.random() * 0.35,
        maxTtl: 0.7,
        shape: i % 3 === 0 ? 'spark' : 'circle',
      });
    }
  };

  const spawnRing = (
    sim: SimState,
    x: number,
    y: number,
    color: string,
    size = 24,
    ttl = 0.5,
  ) => {
    sim.particles.push({
      x,
      y,
      vx: 0,
      vy: 0,
      size,
      color,
      ttl,
      maxTtl: ttl,
      shape: 'ring',
    });
  };

  const spawnText = (
    sim: SimState,
    x: number,
    y: number,
    text: string,
    color: string,
    size = 22,
  ) => {
    sim.texts.push({
      x,
      y,
      vy: -65,
      text,
      color,
      size,
      ttl: 1.05,
      maxTtl: 1.05,
    });
  };

  const addShake = (sim: SimState, mag: number, dur = 0.16) => {
    sim.shakeMag = Math.max(sim.shakeMag, mag);
    sim.shakeTimer = Math.max(sim.shakeTimer, dur);
  };

  const queueDirection = useCallback((dir: SwipeDir) => {
    const sim = simRef.current;
    const lastPlanned =
      sim.dirBuffer.length > 0
        ? sim.dirBuffer[sim.dirBuffer.length - 1]
        : sim.dir;
    if (dir === lastPlanned || dir === OPPOSITE_DIR[lastPlanned]) return;
    if (sim.dirBuffer.length < 2) {
      sim.dirBuffer.push(dir);
    } else {
      sim.dirBuffer[1] = dir;
    }
  }, []);

  const getCooldownMultiplier = (cooldownLevel: number): number =>
    Math.max(0.5, 1 - cooldownLevel * getConfig('cooldownPerUpgrade'));

  const getEffectiveCooldown = (sim: SimState): number => {
    const meta = EVO_META[sim.evoLevel - 1];
    const speedFactor = 1 + sim.speedLevel * getConfig('speedPerUpgrade') * 0.5;
    return (
      ((getConfig('venomCooldownBase') * meta.cooldownMult) / speedFactor) *
      getCooldownMultiplier(sim.cooldownLevel)
    );
  };

  const getEffectiveSpecialCooldown = (sim: SimState): number => {
    const meta = EVO_META[sim.evoLevel - 1];
    return meta.specialCooldown > 0
      ? meta.specialCooldown * getCooldownMultiplier(sim.cooldownLevel)
      : 0;
  };

  const getEffectiveDashCooldown = (sim: SimState): number =>
    getConfig('dashCooldown') * getCooldownMultiplier(sim.cooldownLevel);

  const isGameplayActive = () =>
    gameStateRef.current.status === 'PLAYING' &&
    !isGameMenuOpenRef.current &&
    !isStoreOpenRef.current &&
    !isSettingsOpenRef.current &&
    !isPortraitMobileRef.current &&
    pendingBiomeIdRef.current === null;

  const computeAimAngle = (sim: SimState, muzzleX: number, muzzleY: number) => {
    const dv = DIR_VEC[sim.dir];
    let fireAngle = dv.angle;
    if (touchRef.current.usingTouch) {
      let bestDist = 440;
      let bestAngle = dv.angle;
      const targets: Array<{x: number; y: number}> = sim.minions.map((m) => ({
        x: m.x,
        y: m.y,
      }));
      if (sim.boss) targets.push({x: sim.boss.x, y: sim.boss.y});
      for (const t of targets) {
        const dx = t.x - muzzleX;
        const dy = t.y - muzzleY;
        const d = Math.hypot(dx, dy);
        if (d < bestDist) {
          const toTarget = Math.atan2(dy, dx);
          let diff = toTarget - dv.angle;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          if (Math.abs(diff) < 0.22) {
            bestDist = d;
            bestAngle = toTarget;
          }
        }
      }
      fireAngle = bestAngle;
    }
    return fireAngle;
  };

  /** PRIMARY ATTACK — available immediately at Stage 1 (Quick Fang Spit) through Stage 5! */
  const fireVenomBolt = useCallback(() => {
    if (!isGameplayActive()) return;
    const sim = simRef.current;
    if (sim.fireCooldown > 0) return;

    const meta = EVO_META[sim.evoLevel - 1];
    sim.fireCooldown = getEffectiveCooldown(sim);
    sim.attackAnimTimer = 0.42;
    sim.muzzleRecoil = 7.5;

    const dv = DIR_VEC[sim.dir];
    const muzzleX = sim.headX + dv.x * (meta.headLen + 6);
    const muzzleY = sim.headY + dv.y * (meta.headLen + 6);
    const fireAngle = computeAimAngle(sim, muzzleX, muzzleY);
    const speed =
      getConfig('venomSpeed') *
      (sim.evoLevel === 1
        ? 0.94
        : sim.evoLevel >= 5
          ? 1.18
          : sim.evoLevel >= 4
            ? 1.1
            : 1.02);

    if (sim.evoLevel === 4) {
      // Stage 4 Crimson Horned Viper: TWIN-FANG BARRAGE (rapid dual parallel bolts!)
      const perpX = -Math.sin(fireAngle) * 10;
      const perpY = Math.cos(fireAngle) * 10;
      for (const s of [-1, 1]) {
        sim.projectiles.push({
          id: sim.idSeq++,
          fromPlayer: true,
          style: 'orb',
          playerKind: 'normal',
          x: muzzleX + perpX * s,
          y: muzzleY + perpY * s,
          vx: Math.cos(fireAngle) * speed,
          vy: Math.sin(fireAngle) * speed,
          angle: fireAngle,
          radius: 11 * meta.boltWidth,
          damage: meta.boltDamage,
          pierceLeft: meta.boltPierce,
          hitIds: new Set(),
          ttl: 1.55,
          bouncesLeft: 0,
          explosive: false,
          applyChill: false,
          spawnToxicOnEnd: false,
          anim: {currentAction: 'other', currentFrame: s > 0 ? 3 : 0, timer: 0},
        });
      }
    } else {
      const pKind =
        sim.evoLevel === 1
          ? 'fang_spit'
          : sim.evoLevel === 5
            ? 'plasma'
            : 'normal';
      sim.projectiles.push({
        id: sim.idSeq++,
        fromPlayer: true,
        style: 'orb',
        playerKind: pKind,
        x: muzzleX,
        y: muzzleY,
        vx: Math.cos(fireAngle) * speed,
        vy: Math.sin(fireAngle) * speed,
        angle: fireAngle,
        radius: 13 * meta.boltWidth,
        damage: meta.boltDamage,
        pierceLeft: meta.boltPierce,
        hitIds: new Set(),
        ttl: sim.evoLevel === 1 ? 1.15 : 1.7,
        bouncesLeft: 0,
        explosive: false,
        applyChill: false,
        spawnToxicOnEnd: false,
        anim: {
          currentAction: sim.evoLevel >= 3 ? 'other' : 'idle',
          currentFrame: 0,
          timer: 0,
        },
      });
    }

    spawnRing(
      sim,
      muzzleX,
      muzzleY,
      sim.evoLevel >= 5 ? '#22d3ee' : sim.evoLevel === 4 ? '#f59e0b' : '#4ade80',
      12 + sim.evoLevel * 2,
      0.2,
    );
    for (let k = 0; k < 6; k++) {
      const spA = fireAngle + (Math.random() - 0.5) * 0.65;
      const spSpd = 100 + Math.random() * 170;
      sim.particles.push({
        x: muzzleX,
        y: muzzleY,
        vx: Math.cos(spA) * spSpd,
        vy: Math.sin(spA) * spSpd,
        size: 3 + Math.random() * 3.5,
        color:
          sim.evoLevel >= 5
            ? k % 2 === 0
              ? '#22d3ee'
              : '#39ff7a'
            : sim.evoLevel === 4
              ? '#fbbf24'
              : '#4ade80',
        ttl: 0.18 + Math.random() * 0.18,
        maxTtl: 0.36,
        shape: 'circle',
      });
    }
    sim.hudDirty = true;
    gameAudio.playArcadeLaser();
  }, []);

  /** SPECIAL EVOLUTION ATTACK — Unlocked at Stage 2+ */
  const awardCoinsRef = useRef<
    | ((
        sim: SimState,
        amount: number,
        x: number,
        y: number,
        label?: string,
      ) => void)
    | null
  >(null);

  const damageBossRef = useRef<
    | ((
        sim: SimState,
        dmg: number,
        hitX: number,
        hitY: number,
        dmgColor: string,
      ) => void)
    | null
  >(null);

  const fireSpecialAttack = useCallback(() => {
    if (!isGameplayActive()) return;
    const sim = simRef.current;
    if (sim.evoLevel < 2) {
      gameAudio.playErrorBuzz();
      spawnText(sim, sim.headX, sim.headY - 36, 'SPECIAL: EVO 2', '#fde68a', 17);
      return;
    }
    if (sim.specialCooldown > 0) return;

    const meta = EVO_META[sim.evoLevel - 1];
    sim.specialCooldown = getEffectiveSpecialCooldown(sim);
    sim.attackAnimTimer = 0.52;
    const dv = DIR_VEC[sim.dir];
    const muzzleX = sim.headX + dv.x * (meta.headLen + 8);
    const muzzleY = sim.headY + dv.y * (meta.headLen + 8);
    const fireAngle = computeAimAngle(sim, muzzleX, muzzleY);

    if (sim.evoLevel === 2) {
      // Coil Shockwave: radial close-range knockback & damage wave!
      const rad = 165;
      spawnRing(sim, sim.headX, sim.headY, '#4ade80', rad * 0.45, 0.48);
      spawnParticles(sim, sim.headX, sim.headY, '#86efac', 22, 260, 7);
      addShake(sim, 7.5, 0.2);
      gameAudio.playJumpLandingThud();
      spawnText(sim, sim.headX, sim.headY - 48, 'COIL SHOCKWAVE!', '#4ade80', 22);
      for (let i = sim.minions.length - 1; i >= 0; i--) {
        const m = sim.minions[i];
        const dx = m.x - sim.headX;
        const dy = m.y - sim.headY;
        const d = Math.hypot(dx, dy);
        if (d <= rad + m.radius) {
          m.hp -= 46;
          m.hitFlash = 0.22;
          const nd = Math.max(1, d);
          m.x = clamp(m.x + (dx / nd) * 65, arena.left + 26, arena.right - 26);
          m.y = clamp(m.y + (dy / nd) * 65, arena.top + 26, arena.bottom - 26);
          spawnText(sim, m.x, m.y - 24, '-46', '#4ade80', 20);
          if (m.hp <= 0) {
            sim.minions.splice(i, 1);
            sim.score += m.spec.score;
            spawnFruit(sim, m.x, m.y, true, 'red');
            awardCoinsRef.current?.(sim, getConfig('minionCoinReward'), m.x, m.y, '+1 COIN');
            spawnParticles(sim, m.x, m.y, m.spec.burstColor, 14, 210, 6.5);
          }
        }
      }
      if (sim.boss && sim.boss.transitionTimer <= 0) {
        const bd = Math.hypot(sim.boss.x - sim.headX, sim.boss.y - sim.headY);
        if (bd <= rad + sim.boss.radius) {
          damageBossRef.current?.(sim, 52, sim.boss.x, sim.boss.y, '#4ade80');
        }
      }
    } else if (sim.evoLevel === 3) {
      // Cobra Triad Spit: 3-way piercing venom fan spread!
      spawnText(sim, sim.headX, sim.headY - 48, 'COBRA TRIAD!', '#fbbf24', 22);
      const speed = getConfig('venomSpeed') * 1.06;
      for (const off of [-0.26, 0, 0.26]) {
        const a = fireAngle + off;
        sim.projectiles.push({
          id: sim.idSeq++,
          fromPlayer: true,
          style: 'orb',
          playerKind: 'normal',
          x: muzzleX,
          y: muzzleY,
          vx: Math.cos(a) * speed,
          vy: Math.sin(a) * speed,
          angle: a,
          radius: 15,
          damage: 58,
          pierceLeft: 2,
          hitIds: new Set(),
          ttl: 1.55,
          bouncesLeft: 0,
          explosive: false,
          applyChill: false,
          spawnToxicOnEnd: false,
          anim: {currentAction: 'other', currentFrame: 0, timer: 0},
        });
      }
      gameAudio.playArcadeLaser();
      gameAudio.playPowerupChime();
    } else if (sim.evoLevel === 4) {
      // Acid Burst: explosive splash orb detonating in toxic blast!
      spawnText(sim, sim.headX, sim.headY - 48, 'ACID BURST!', '#f59e0b', 22);
      const speed = getConfig('venomSpeed') * 0.72;
      sim.projectiles.push({
        id: sim.idSeq++,
        fromPlayer: true,
        style: 'orb',
        playerKind: 'acid_burst',
        x: muzzleX,
        y: muzzleY,
        vx: Math.cos(fireAngle) * speed,
        vy: Math.sin(fireAngle) * speed,
        angle: fireAngle,
        radius: 22,
        damage: 88,
        pierceLeft: 0,
        hitIds: new Set(),
        ttl: 1.35,
        bouncesLeft: 0,
        explosive: true,
        applyChill: false,
        spawnToxicOnEnd: true,
        anim: {currentAction: 'other', currentFrame: 0, timer: 0},
      });
      gameAudio.playPotionGulp();
      gameAudio.playArcadeLaser();
    } else {
      // Stage 5 Apex Bio-Serpent: BIO-NOVA BLAST (massive 360° shockwave + 12 radial piercing bolts!)
      spawnText(sim, sim.headX, sim.headY - 52, 'BIO-NOVA BLAST!', '#22d3ee', 25);
      spawnRing(sim, sim.headX, sim.headY, '#22d3ee', 95, 0.58);
      spawnRing(sim, sim.headX, sim.headY, '#39ff7a', 60, 0.44);
      spawnParticles(sim, sim.headX, sim.headY, '#22d3ee', 30, 320, 8);
      addShake(sim, 10, 0.25);
      gameAudio.playChiptuneExplosion();
      gameAudio.playLevelUpStinger();
      const speed = getConfig('venomSpeed') * 1.12;
      for (let k = 0; k < 12; k++) {
        const a = (k * Math.PI * 2) / 12;
        sim.projectiles.push({
          id: sim.idSeq++,
          fromPlayer: true,
          style: 'orb',
          playerKind: 'bio_bolt',
          x: sim.headX + Math.cos(a) * 24,
          y: sim.headY + Math.sin(a) * 24,
          vx: Math.cos(a) * speed,
          vy: Math.sin(a) * speed,
          angle: a,
          radius: 15,
          damage: 64,
          pierceLeft: 3,
          hitIds: new Set(),
          ttl: 1.25,
          bouncesLeft: 0,
          explosive: false,
          applyChill: false,
          spawnToxicOnEnd: false,
          anim: {currentAction: 'other', currentFrame: k % 16, timer: 0},
        });
      }
    }
    sim.hudDirty = true;
  }, [arena]);

  /** DASH STRIKE — available from Stage 1! 2.75x speed burst, i-frames vs minions, ramming damage, Stage 4+ trail! */
  const triggerDash = useCallback(() => {
    if (!isGameplayActive()) return;
    const sim = simRef.current;
    if (sim.dashCooldown > 0 || sim.dashTimer > 0) return;
    const dv = DIR_VEC[sim.dir];
    sim.dashTimer = getConfig('dashDuration');
    sim.dashCooldown = getEffectiveDashCooldown(sim);
    sim.dashDirX = dv.x;
    sim.dashDirY = dv.y;
    sim.dashTrailTimer = 0;
    sim.dashHitIds.clear();
    sim.invulnTimer = Math.max(sim.invulnTimer, getConfig('dashDuration') + 0.08);
    spawnRing(
      sim,
      sim.headX,
      sim.headY,
      sim.evoLevel >= 5 ? '#22d3ee' : sim.evoLevel >= 4 ? '#f59e0b' : '#ffffff',
      28,
      0.26,
    );
    // Synthesized crisp whoosh SFX
    gameAudio.playTone({type: 'triangle', freq: 520, freqTo: 180, dur: 0.16, gain: 0.13});
    gameAudio.playHoverMicroTone();
    sim.hudDirty = true;
  }, []);

  const syncHudSnapshot = useCallback((sim: SimState) => {
    const biome = getBiomeById(sim.biomeId);
    const bv = biome.boss;
    const diff = sim.difficulty;
    const cooldownMax = Math.max(0.05, getEffectiveCooldown(sim));
    const specialMax = Math.max(0.1, getEffectiveSpecialCooldown(sim) || 1);
    const dashMax = Math.max(0.1, getEffectiveDashCooldown(sim));
    setTotalCoins(sim.totalCoins);
    setHud({
      biomeId: biome.id,
      biomeName: biome.name,
      biomeShort: biome.shortName,
      biomeAccent: biome.accentColor,
      diffLabel: diff.label,
      diffColor: diff.color,
      diffBorder: diff.borderColor,
      diffBadgeBg: diff.badgeBg,
      diffCoinMult: diff.coinBonusMult,
      bossBarGradient:
        sim.boss?.lifePhase === 2
          ? 'from-red-900 via-red-600 to-rose-400'
          : 'from-amber-600 via-orange-500 to-yellow-300',
      hp: Math.max(0, Math.ceil(sim.hp)),
      maxHp: sim.maxHp,
      shield: Math.max(0, Math.ceil(sim.shield)),
      maxShield: sim.maxShield,
      armorLevel: sim.armorLevel,
      healthLevel: sim.healthLevel,
      speedLevel: sim.speedLevel,
      cooldownLevel: sim.cooldownLevel,
      evoLevel: sim.evoLevel,
      fruitsInCycle: sim.fruitsInCycle,
      totalFruits: sim.totalFruits,
      coins: sim.totalCoins,
      coinsEarned: sim.coinsEarned,
      score: Math.floor(sim.score),
      highScore: Math.max(loadHighScore(), Math.floor(sim.score)),
      winStreak: winStreakRef.current,
      bossActive: Boolean(sim.boss),
      bossWarning: sim.bossWarningTimer > 0 && !sim.boss,
      bossName: bv.name,
      bossTitle: bv.title,
      bossHp: Math.max(0, Math.ceil(sim.boss?.hp ?? 0)),
      bossMaxHp: Math.max(1, Math.ceil(sim.boss?.maxHp ?? 1)),
      bossLifePhase: sim.boss?.lifePhase ?? 1,
      bossLivesLeft: sim.boss?.livesLeft ?? 2,
      bossTransitioning: (sim.boss?.transitionTimer ?? 0) > 0,
      bossDefeatedName: sim.bossDefeatedName,
      attackReadyPct: clamp(1 - sim.fireCooldown / cooldownMax, 0, 1),
      specialReadyPct:
        sim.evoLevel >= 2
          ? clamp(1 - sim.specialCooldown / specialMax, 0, 1)
          : 0,
      dashReadyPct: clamp(1 - sim.dashCooldown / dashMax, 0, 1),
      attackCdSec: Math.max(0, sim.fireCooldown),
      specialCdSec: Math.max(0, sim.specialCooldown),
      dashCdSec: Math.max(0, sim.dashCooldown),
      unlockFlash: sim.unlockBannerTimer > 0,
      canAffordAny: canAffordAnyUpgrade(
        sim.totalCoins,
        sim.healthLevel,
        sim.armorLevel,
        sim.speedLevel,
        sim.cooldownLevel,
      ),
    });
  }, []);

  const awardCoins = useCallback(
    (sim: SimState, amount: number, x: number, y: number, label?: string) => {
      if (amount <= 0) return;
      sim.totalCoins += amount;
      sim.coinsEarned += amount;
      saveTotalCoins(sim.totalCoins);
      setTotalCoins(sim.totalCoins);
      sim.coinsVfx.push({
        x,
        y: y - 16,
        vy: -78,
        ttl: 1.25,
        maxTtl: 1.25,
        anim: {currentAction: 'other', currentFrame: 0, timer: 0},
      });
      spawnText(
        sim,
        x,
        y - 44,
        label ?? `+${amount} ${amount === 1 ? 'COIN' : 'COINS'}!`,
        '#fbbf24',
        amount >= 10 ? 28 : 22,
      );
      spawnRing(sim, x, y, '#fbbf24', amount >= 10 ? 52 : 28, 0.5);
      spawnParticles(sim, x, y, '#fde047', amount >= 10 ? 24 : 10, 220, 6.5);
      sim.hudDirty = true;
    },
    [],
  );

  // --- Core Run Lifecycle (Preserving Playground Save/Resume & Persistent Coins) ---
  awardCoinsRef.current = awardCoins;

  const startRun = useCallback(
    (level: number, score: number, biomeIdOverride?: BiomeId) => {
      const clampedLevel = Math.min(Math.max(1, level), maxEvoLevel);
      const rolledId: BiomeId =
        biomeIdOverride ?? rollFreshBiomeId(lastBiomeIdRef.current);
      lastBiomeIdRef.current = rolledId;
      levelStartScoreRef.current = score;
      prevLevelRef.current = clampedLevel;
      runWonRef.current = false;

      const fresh = createInitialSim(
        canvasWidth,
        canvasHeight,
        clampedLevel,
        score,
        rolledId,
        loadTotalCoins(),
      );
      const targetFruits =
        getConfig('fruitSpawnCount') + fresh.difficulty.fruitBonusCount;
      for (let i = 0; i < targetFruits; i++) {
        spawnFruit(fresh, undefined, undefined, false, 'red');
      }
      simRef.current = fresh;
      syncHudSnapshot(fresh);

      setPendingBiomeId(null);
      setIsGameMenuOpen(false);
      setIsStoreOpen(false);
      setIsSettingsOpen(false);
      setIsHowToPlayOpen(false);
      setGameState((prev) => ({
        ...prev,
        status: 'PLAYING',
        level: clampedLevel,
        score,
      }));

      if (sdk) {
        sdk.startGame();
      }
    },
    [sdk, canvasWidth, canvasHeight, maxEvoLevel, spawnFruit, syncHudSnapshot],
  );

  const openDiceRoll = useCallback(
    (level: number, score: number, avoidPrevious = true) => {
      tryLockLandscape();
      clearShake(simRef.current);
      setIsGameMenuOpen(false);
      setIsStoreOpen(false);
      setIsSettingsOpen(false);
      setIsHowToPlayOpen(false);
      pendingRunArgsRef.current = {level, score};
      const rolled = rollFreshBiomeId(
        avoidPrevious ? lastBiomeIdRef.current : null,
      );
      setPendingBiomeId(rolled);
    },
    [],
  );

  const initGame = useCallback(() => {
    gameAudio.playCrispClick();
    if (persistenceEnabled && !runWonRef.current) {
      openDiceRoll(gameStateRef.current.level, levelStartScoreRef.current, true);
    } else {
      openDiceRoll(1, 0, true);
    }
  }, [openDiceRoll, persistenceEnabled]);

  /** VICTORY -> ROLL AGAIN: keeps coins, cumulative score, winStreak & settings; resets snake to Stage 1 & rolls fresh biome! */
  const rollAgainAfterVictory = useCallback(() => {
    gameAudio.playCrispClick();
    openDiceRoll(1, Math.floor(simRef.current.score), true);
  }, [openDiceRoll]);

  const resetGame = useCallback(() => {
    gameAudio.playCrispClick();
    openDiceRoll(1, 0, true);
  }, [openDiceRoll]);

  const quitToMenu = useCallback(() => {
    gameAudio.playCrispClick();
    clearShake(simRef.current);
    setPendingBiomeId(null);
    setIsGameMenuOpen(false);
    setIsStoreOpen(false);
    setIsSettingsOpen(false);
    setIsHowToPlayOpen(false);
    setTotalCoins(loadTotalCoins());
    setGameState((prev) => ({...prev, status: 'START'}));
  }, []);

  const buyUpgrade = useCallback(
    (kind: 'health' | 'armor' | 'speed' | 'cooldown') => {
      const sim = simRef.current;
      const curLv =
        kind === 'health'
          ? sim.healthLevel
          : kind === 'armor'
            ? sim.armorLevel
            : kind === 'speed'
              ? sim.speedLevel
              : sim.cooldownLevel;
      if (curLv >= 3) {
        gameAudio.playErrorBuzz();
        return;
      }
      const cost = UPGRADE_COSTS[curLv];
      if (sim.totalCoins < cost) {
        gameAudio.playErrorBuzz();
        return;
      }
      sim.totalCoins = Math.max(0, sim.totalCoins - cost);
      saveTotalCoins(sim.totalCoins);
      setTotalCoins(sim.totalCoins);
      if (kind === 'health') {
        const gain = getConfig('healthPerUpgrade');
        sim.healthLevel += 1;
        sim.maxHp += gain;
        sim.hp = Math.min(sim.maxHp, sim.hp + gain);
        spawnText(
          sim,
          sim.headX,
          sim.headY - 38,
          `+${gain} MAX HP`,
          '#4ade80',
          22,
        );
      } else if (kind === 'armor') {
        sim.armorLevel += 1;
        spawnText(
          sim,
          sim.headX,
          sim.headY - 38,
          `ARMOR ${sim.armorLevel * 20}%`,
          '#38bdf8',
          22,
        );
      } else if (kind === 'speed') {
        sim.speedLevel += 1;
        spawnText(sim, sim.headX, sim.headY - 38, 'SPEED +15%', '#fbbf24', 22);
      } else {
        const prevMult = getCooldownMultiplier(sim.cooldownLevel);
        sim.cooldownLevel += 1;
        const nextMult = getCooldownMultiplier(sim.cooldownLevel);
        const scale = prevMult > 0 ? nextMult / prevMult : 1;
        sim.fireCooldown = Math.min(
          sim.fireCooldown * scale,
          getEffectiveCooldown(sim),
        );
        sim.specialCooldown = Math.min(
          sim.specialCooldown * scale,
          getEffectiveSpecialCooldown(sim),
        );
        sim.dashCooldown = Math.min(
          sim.dashCooldown * scale,
          getEffectiveDashCooldown(sim),
        );
        const redPct = Math.round((1 - nextMult) * 100);
        spawnText(
          sim,
          sim.headX,
          sim.headY - 38,
          `COOLDOWN -${redPct}%`,
          '#c084fc',
          22,
        );
      }
      spawnRing(
        sim,
        sim.headX,
        sim.headY,
        kind === 'cooldown' ? '#c084fc' : '#fbbf24',
        28,
        0.45,
      );
      gameAudio.playConfirmSelect();
      sim.hudDirty = true;
      syncHudSnapshot(sim);
    },
    [syncHudSnapshot],
  );

  // --- PLAYGROUND SDK LIFECYCLE ---
  usePlaygroundGameLifecycle(gameState, sdk);

  // Auto-start when ?autoplay is in URL
  const hasAutoplayed = useRef(false);
  useEffect(() => {
    if (
      !hasAutoplayed.current &&
      new URLSearchParams(window.location.search).has('autoplay')
    ) {
      hasAutoplayed.current = true;
      startRun(1, 0);
    }
  }, [startRun]);

  // --- Keyboard Controls (Custom Keybindings + Rebinding Capture Mode, active on every device!) ---
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      // Handle Settings keybinding capture mode first
      if (rebindingActionRef.current) {
        e.preventDefault();
        e.stopPropagation();
        if (e.code === 'Escape') {
          setRebindingAction(null);
          return;
        }
        const targetAction = rebindingActionRef.current;
        const newCode = e.code;
        setKeybindings((prev) => {
          const next = {...prev};
          // Swap cleanly if duplicate binding exists
          const conflict = (Object.keys(next) as KeybindAction[]).find(
            (k) => k !== targetAction && next[k] === newCode,
          );
          if (conflict) {
            next[conflict] = prev[targetAction];
          }
          next[targetAction] = newCode;
          saveKeybindings(next);
          return next;
        });
        setRebindingAction(null);
        gameAudio.playConfirmSelect();
        return;
      }

      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const key = e.key;
      const code = e.code;

      if (key === 'Escape' || code === 'Escape') {
        if (isSettingsOpenRef.current) {
          e.preventDefault();
          closeSettings();
          return;
        }
        if (isHowToPlayOpenRef.current) {
          e.preventDefault();
          setIsHowToPlayOpen(false);
          return;
        }
        if (isStoreOpenRef.current) {
          e.preventDefault();
          setIsStoreOpen(false);
          return;
        }
        if (gameStateRef.current.status === 'PLAYING') {
          e.preventDefault();
          setIsGameMenuOpen((prev) => !prev);
          gameAudio.playCrispClick();
          return;
        }
        if (gameStateRef.current.status === 'START') {
          exitChat({}).catch(() => {});
        }
        return;
      }

      if (
        gameStateRef.current.status !== 'PLAYING' ||
        pendingBiomeIdRef.current !== null ||
        isPortraitMobileRef.current
      ) {
        return;
      }

      if ((key === 'p' || key === 'P') && !e.repeat) {
        if (
          !isStoreOpenRef.current &&
          !isSettingsOpenRef.current &&
          !isHowToPlayOpenRef.current
        ) {
          setIsGameMenuOpen((prev) => !prev);
          gameAudio.playCrispClick();
        }
        return;
      }

      if ((key === 'b' || key === 'B' || key === 'Tab') && !e.repeat) {
        e.preventDefault();
        if (
          !isGameMenuOpenRef.current &&
          !isSettingsOpenRef.current &&
          !isHowToPlayOpenRef.current
        ) {
          setIsStoreOpen((prev) => !prev);
          gameAudio.playCrispClick();
        }
        return;
      }

      if (
        isGameMenuOpenRef.current ||
        isStoreOpenRef.current ||
        isSettingsOpenRef.current
      ) {
        return;
      }

      const kb = keybindingsRef.current;
      // Check user-bound primary keys BEFORE alternate fallbacks so any rebind wins cleanly
      if (code === kb.moveUp) {
        e.preventDefault();
        queueDirection('up');
      } else if (code === kb.moveDown) {
        e.preventDefault();
        queueDirection('down');
      } else if (code === kb.moveLeft) {
        e.preventDefault();
        queueDirection('left');
      } else if (code === kb.moveRight) {
        e.preventDefault();
        queueDirection('right');
      } else if (code === kb.primary) {
        e.preventDefault();
        if (!e.repeat) fireVenomBolt();
      } else if (code === kb.special) {
        e.preventDefault();
        if (!e.repeat) fireSpecialAttack();
      } else if (code === kb.dash) {
        e.preventDefault();
        if (!e.repeat) triggerDash();
      } else if (code === 'ArrowUp') {
        e.preventDefault();
        queueDirection('up');
      } else if (code === 'ArrowDown') {
        e.preventDefault();
        queueDirection('down');
      } else if (code === 'ArrowLeft') {
        e.preventDefault();
        queueDirection('left');
      } else if (code === 'ArrowRight') {
        e.preventDefault();
        queueDirection('right');
      } else if (code === 'KeyK' && !e.repeat) {
        e.preventDefault();
        fireSpecialAttack();
      } else if ((code === 'ShiftRight' || code === 'KeyJ') && !e.repeat) {
        e.preventDefault();
        triggerDash();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    exitChat,
    closeSettings,
    fireVenomBolt,
    fireSpecialAttack,
    triggerDash,
    queueDirection,
  ]);

  // --- Damage Application Helper (SHIELD absorbs FIRST, overflow hits Red HP!) ---
  const applyDamage = (
    sim: SimState,
    rawDmg: number,
    sourceLabel: string,
    knockX = 0,
    knockY = 0,
  ) => {
    if (sim.invulnTimer > 0) return;
    const armorReduction = sim.armorLevel * getConfig('armorPerUpgrade');
    const assistMult = assistOnRef.current ? 0.8 : 1.0;
    const finalDmg = Math.max(
      1,
      Math.round(rawDmg * (1 - armorReduction) * assistMult),
    );

    let absorbed = 0;
    let overflow = finalDmg;
    let brokeShield = false;
    if (sim.shield > 0) {
      absorbed = Math.min(sim.shield, finalDmg);
      sim.shield = Math.max(0, sim.shield - absorbed);
      overflow = finalDmg - absorbed;
      brokeShield = sim.shield <= 0;
    }

    sim.invulnTimer = getConfig('invulnDuration');
    sim.hitFlashTimer = overflow > 0 ? 0.25 : 0.14;
    sim.hitStopTimer = 0.036;
    addShake(sim, overflow > 0 ? 9.5 : 5.5, overflow > 0 ? 0.21 : 0.14);

    if (absorbed > 0 && overflow === 0) {
      // Fully absorbed by blue Shield!
      gameAudio.playShieldBlock();
      spawnParticles(sim, sim.headX, sim.headY, '#38bdf8', 14, 220, 6);
      spawnRing(sim, sim.headX, sim.headY, '#7dd3fc', 30, 0.35);
      spawnText(
        sim,
        sim.headX,
        sim.headY - 34,
        brokeShield ? 'SHIELD BROKEN!' : `-${absorbed} SHIELD`,
        '#7dd3fc',
        brokeShield ? 21 : 19,
      );
      if (brokeShield) {
        spawnParticles(sim, sim.headX, sim.headY, '#bae6fd', 18, 260, 7);
      }
    } else {
      if (absorbed > 0) {
        spawnParticles(sim, sim.headX, sim.headY, '#38bdf8', 10, 210, 6);
        if (brokeShield) {
          spawnRing(sim, sim.headX, sim.headY, '#7dd3fc', 34, 0.38);
        }
      }
      sim.hp = Math.max(0, sim.hp - overflow);
      if (sim.armorLevel > 0) {
        gameAudio.playShieldBlock();
      } else {
        gameAudio.playMeleePunch();
      }
      spawnParticles(sim, sim.headX, sim.headY, '#ef4444', 12, 220, 6.5);
      spawnText(
        sim,
        sim.headX,
        sim.headY - 36,
        `-${overflow}${sourceLabel ? ' ' + sourceLabel : ''}`,
        '#fca5a5',
        22,
      );
    }

    if (knockX !== 0 || knockY !== 0) {
      sim.headX = clamp(sim.headX + knockX, arena.left + 26, arena.right - 26);
      sim.headY = clamp(sim.headY + knockY, arena.top + 26, arena.bottom - 26);
    }

    sim.hudDirty = true;

    if (sim.hp <= 0) {
      clearShake(sim);
      sim.projectiles = [];
      sim.hazards = [];
      sim.rings = [];
      sim.beams = [];
      sim.telegraphs = [];
      saveHighScore(sim.score);
      setHighScore(loadHighScore());
      syncHudSnapshot(sim);
      setGameState((prev) => ({
        ...prev,
        score: Math.floor(sim.score),
        level: sim.evoLevel,
        status: 'GAME_OVER',
      }));
    }
  };

  // --- Damage Boss (handles TWO-LIFE Phase 1 -> 1.5s ENRAGED Transition -> Phase 2!) ---
  const damageBoss = (
    sim: SimState,
    dmg: number,
    hitX: number,
    hitY: number,
    dmgColor: string,
  ) => {
    const b = sim.boss;
    if (!b || b.transitionTimer > 0) return;
    b.hp -= dmg;
    b.hitFlash = 0.16;
    sim.score += 12;
    spawnParticles(sim, hitX, hitY, '#f59e0b', 8, 185, 5.5);
    spawnText(
      sim,
      hitX + (Math.random() - 0.5) * 18,
      hitY - 24,
      `-${dmg}`,
      dmgColor,
      22,
    );
    sim.hudDirty = true;

    if (b.hp <= 0) {
      if (b.lifePhase === 1) {
        // TWO-LIFE BOSS: Trigger 1.5s invulnerable ENRAGED Phase 2 transition!
        b.lifePhase = 2;
        b.livesLeft = 1;
        b.transitionTimer = 1.5;
        b.hp = b.maxHp;
        b.phase = 'enraged_transition';
        b.phaseTimer = 1.5;
        b.chargeBurstLeft = 0;
        // Clear lingering enemy beams/projectiles during the 1.5s invulnerable roar
        sim.beams = [];
        sim.projectiles = sim.projectiles.filter((p) => p.fromPlayer);
        sim.phase2BannerTimer = 2.2;
        // Dramatic knockback shockwave
        sim.rings.push({
          id: sim.idSeq++,
          kind: 'enrage',
          x: b.x,
          y: b.y,
          radius: 40,
          maxRadius: 420,
          speed: 380,
          bandWidth: 28,
          damage: 0,
          hitPlayer: true, // pure dramatic knockback!
        });
        const pdx = sim.headX - b.x;
        const pdy = sim.headY - b.y;
        const pd = Math.max(1, Math.hypot(pdx, pdy));
        sim.headX = clamp(sim.headX + (pdx / pd) * 95, arena.left + 30, arena.right - 30);
        sim.headY = clamp(sim.headY + (pdy / pd) * 95, arena.top + 30, arena.bottom - 30);
        spawnParticles(sim, b.x, b.y, '#ef4444', 32, 310, 9);
        spawnParticles(sim, b.x, b.y, '#fde047', 18, 250, 7);
        spawnRing(sim, b.x, b.y, '#ef4444', 78, 0.78);
        addShake(sim, 14, 0.42);
        gameAudio.playChiptuneExplosion();
        gameAudio.playLevelUpStinger();
        sim.hudDirty = true;
      } else {
        // Final Defeat -> VICTORY with Difficulty-scaled Coin Bonus!
        const bv = getBiomeById(b.biomeId).boss;
        const bonusCoins = Math.round(
          getConfig('bossVictoryCoinBonus') * sim.difficulty.coinBonusMult,
        );
        sim.bossDefeatedName = bv.name;
        sim.score += Math.round(650 * sim.difficulty.coinBonusMult);
        awardCoins(
          sim,
          bonusCoins,
          b.x,
          b.y,
          `+${bonusCoins} BOSS BONUS!`,
        );
        spawnParticles(sim, b.x, b.y, bv.accent, 38, 320, 10);
        spawnParticles(sim, b.x, b.y, '#fde047', 28, 290, 8.5);
        spawnRing(sim, b.x, b.y, '#fef08a', 84, 0.85);
        clearShake(sim);
        sim.boss = null;
        sim.hazards = [];
        sim.projectiles = [];
        sim.rings = [];
        sim.beams = [];
        sim.telegraphs = [];
        saveHighScore(sim.score);
        setHighScore(loadHighScore());
        syncHudSnapshot(sim);
        setGameState((prev) => ({
          ...prev,
          score: Math.floor(sim.score),
          level: sim.evoLevel,
          status: 'VICTORY',
        }));
      }
    }
  };

  damageBossRef.current = damageBoss;

  // --- Spawn Biome Boss (scaled by rolled Difficulty Tier, 2 full lives!) ---
  const spawnBoss = (sim: SimState) => {
    const biome = getBiomeById(sim.biomeId);
    const bv = biome.boss;
    const maxHp = Math.round(
      getConfig('bossBaseHp') * bv.hpMult * sim.difficulty.bossHpMult,
    );
    const spawnX =
      sim.headX < canvasWidth / 2 ? arena.right - 135 : arena.left + 135;
    const spawnY = arena.top + arena.height * 0.5;
    sim.boss = {
      biomeId: biome.id,
      lifePhase: 1,
      livesLeft: 2,
      transitionTimer: 0,
      chargeBurstLeft: 0,
      trailDropTimer: 0,
      x: spawnX,
      y: spawnY,
      vx: 0,
      vy: 0,
      hp: maxHp,
      maxHp,
      radius: bv.radius,
      angle: Math.atan2(sim.headY - spawnY, sim.headX - spawnX),
      facingLeft: sim.headX < spawnX,
      anim: {currentAction: 'idle', currentFrame: 0, timer: 0},
      phase: 'chase',
      phaseTimer: 2.0 / sim.difficulty.attackRateMult,
      chargeDirX: 1,
      chargeDirY: 0,
      volleyCount: 0,
      attackCounter: 0,
      hitFlash: 0,
    };
    spawnRing(sim, spawnX, spawnY, bv.accent, 60, 0.72);
    spawnParticles(sim, spawnX, spawnY, bv.accent, 24, 260, 8.5);
    spawnText(
      sim,
      spawnX,
      spawnY - 76,
      `${bv.name.toUpperCase()} (x2)!`,
      bv.accent,
      26,
    );
    addShake(sim, 12, 0.32);
    gameAudio.playChiptuneExplosion();
    sim.hudDirty = true;
  };

  // Generous minimum safe spawn distance (>= 280px away from snake head!)
  const spawnTelegraphedMinion = (
    sim: SimState,
    forceSlot?: 'A' | 'B',
  ) => {
    const biome = getBiomeById(sim.biomeId);
    const spec =
      forceSlot === 'A'
        ? biome.minionA
        : forceSlot === 'B'
          ? biome.minionB
          : Math.random() < 0.52
            ? biome.minionA
            : biome.minionB;
    const pad = 64;
    const minSafeDist = Math.max(
      280,
      Math.min(arena.width, arena.height) * 0.42,
    );
    let mx = arena.left + pad;
    let my = arena.top + pad;
    let bestDist = -1;
    let foundSafe = false;

    for (let attempt = 0; attempt < 40; attempt++) {
      const cx = arena.left + pad + Math.random() * (arena.width - pad * 2);
      const cy = arena.top + pad + Math.random() * (arena.height - pad * 2);
      const dHead = Math.hypot(cx - sim.headX, cy - sim.headY);
      if (dHead > bestDist) {
        bestDist = dHead;
        mx = cx;
        my = cy;
      }
      if (dHead >= minSafeDist) {
        mx = cx;
        my = cy;
        foundSafe = true;
        break;
      }
    }

    if (!foundSafe) {
      const corners = [
        {x: arena.left + pad + 24, y: arena.top + pad + 24},
        {x: arena.right - pad - 24, y: arena.top + pad + 24},
        {x: arena.left + pad + 24, y: arena.bottom - pad - 24},
        {x: arena.right - pad - 24, y: arena.bottom - pad - 24},
      ];
      corners.sort(
        (a, b) =>
          Math.hypot(b.x - sim.headX, b.y - sim.headY) -
          Math.hypot(a.x - sim.headX, a.y - sim.headY),
      );
      mx = corners[0].x;
      my = corners[0].y;
    }

    sim.telegraphs.push({x: mx, y: my, timer: 0.85, duration: 0.85, spec});
  };

  // --- Main Simulation Update ---
  const update = (dt: number) => {
    const sim = simRef.current;
    const renderers = renderersRef.current!;
    sim.ambientTime += dt;

    // Living slither showcase on the Title screen
    if (gameStateRef.current.status === 'START') {
      sim.titleAngle += dt * 0.72;
      const cx = canvasWidth / 2;
      const cy = canvasHeight / 2 + 24;
      const nx = cx + Math.cos(sim.titleAngle) * 330;
      const ny = cy + Math.sin(sim.titleAngle * 2) * 145;
      sim.angle = Math.atan2(ny - sim.headY, nx - sim.headX);
      sim.headX = nx;
      sim.headY = ny;
      sim.trail.unshift({x: nx, y: ny, angle: sim.angle});
      if (sim.trail.length > 200) sim.trail.length = 200;
      return;
    }

    if (
      gameStateRef.current.status !== 'PLAYING' ||
      isGameMenuOpenRef.current ||
      isStoreOpenRef.current ||
      isSettingsOpenRef.current ||
      isPortraitMobileRef.current ||
      pendingBiomeIdRef.current !== null
    ) {
      clearShake(sim);
      return;
    }

    if (sim.hp <= 0) {
      clearShake(sim);
      return;
    }

    // Always decay shake even during hit-stop frames
    if (sim.shakeTimer > 0) {
      sim.shakeTimer = Math.max(0, sim.shakeTimer - dt);
      if (sim.shakeTimer <= 0) sim.shakeMag = 0;
    }

    if (sim.hitStopTimer > 0) {
      sim.hitStopTimer = Math.max(0, sim.hitStopTimer - dt);
      return;
    }

    sim.invulnTimer = Math.max(0, sim.invulnTimer - dt);
    sim.hitFlashTimer = Math.max(0, sim.hitFlashTimer - dt);
    sim.attackAnimTimer = Math.max(0, sim.attackAnimTimer - dt);
    sim.eatPuffTimer = Math.max(0, sim.eatPuffTimer - dt);
    sim.evoFlashTimer = Math.max(0, sim.evoFlashTimer - dt);
    sim.healGlowTimer = Math.max(0, sim.healGlowTimer - dt);
    sim.chillTimer = Math.max(0, sim.chillTimer - dt);
    sim.honeySlowTimer = Math.max(0, sim.honeySlowTimer - dt);
    sim.hazardTickTimer = Math.max(0, sim.hazardTickTimer - dt);
    sim.playerHazardTickTimer = Math.max(0, sim.playerHazardTickTimer - dt);
    sim.muzzleRecoil = Math.max(0, sim.muzzleRecoil - dt * 38);
    sim.fireCooldown = Math.max(0, sim.fireCooldown - dt);
    sim.specialCooldown = Math.max(0, sim.specialCooldown - dt);
    sim.dashCooldown = Math.max(0, sim.dashCooldown - dt);
    sim.unlockBannerTimer = Math.max(0, sim.unlockBannerTimer - dt);
    sim.phase2BannerTimer = Math.max(0, sim.phase2BannerTimer - dt);

    // Mobile Steering Integration (Virtual Joystick OR Direct Touch Drag)
    const t = touchRef.current;
    if (t.stickActive && Math.hypot(t.stickX, t.stickY) > 0.25) {
      const sd: SwipeDir =
        Math.abs(t.stickX) > Math.abs(t.stickY)
          ? t.stickX > 0
            ? 'right'
            : 'left'
          : t.stickY > 0
            ? 'down'
            : 'up';
      if (sd !== sim.dir && sd !== OPPOSITE_DIR[sim.dir]) {
        sim.dirBuffer = [sd];
      }
    } else if (t.directActive && canvasRef.current) {
      const rect = canvasRef.current.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const targetX =
          ((t.directClientX - rect.left) / rect.width) * canvasWidth;
        const targetY =
          ((t.directClientY - rect.top) / rect.height) * canvasHeight;
        const dx = targetX - sim.headX;
        const dy = targetY - sim.headY;
        if (Math.hypot(dx, dy) > 26) {
          const dd: SwipeDir =
            Math.abs(dx) > Math.abs(dy)
              ? dx > 0
                ? 'right'
                : 'left'
              : dy > 0
                ? 'down'
                : 'up';
          if (dd !== sim.dir && dd !== OPPOSITE_DIR[sim.dir]) {
            sim.dirBuffer = [dd];
          }
        }
      }
    }

    // Buffered direction turns (ignore turn overrides mid-dash)
    if (sim.dashTimer <= 0 && sim.dirBuffer.length > 0) {
      const next = sim.dirBuffer.shift()!;
      if (next !== OPPOSITE_DIR[sim.dir]) {
        sim.dir = next;
      }
    }

    const evoMeta = EVO_META[sim.evoLevel - 1];
    const speedUpgradeMult = 1 + sim.speedLevel * getConfig('speedPerUpgrade');
    const slowMult =
      sim.chillTimer > 0 && sim.honeySlowTimer > 0
        ? 0.52
        : sim.chillTimer > 0
          ? 0.62
          : sim.honeySlowTimer > 0
            ? 0.64
            : 1.0;
    const isDashing = sim.dashTimer > 0;
    const baseMove =
      getConfig('baseMoveSpeed') *
      evoMeta.speedBonus *
      speedUpgradeMult *
      (isDashing ? getConfig('dashSpeedMult') : slowMult);

    const dv = DIR_VEC[sim.dir];
    if (isDashing) {
      sim.dashTimer = Math.max(0, sim.dashTimer - dt);
      sim.headX += sim.dashDirX * baseMove * dt;
      sim.headY += sim.dashDirY * baseMove * dt;
      // Afterimage ghost trail
      if (Math.random() < 0.85) {
        sim.dashGhosts.push({
          x: sim.headX,
          y: sim.headY,
          angle: sim.angle,
          ttl: 0.24,
          maxTtl: 0.24,
          color:
            sim.evoLevel >= 5
              ? '#22d3ee'
              : sim.evoLevel >= 4
                ? '#f59e0b'
                : evoMeta.highlightColor,
        });
      }
      // Stage 4+ Scorching / Bio Dash Trail!
      if (sim.evoLevel >= 4) {
        sim.dashTrailTimer -= dt;
        if (sim.dashTrailTimer <= 0 && sim.hazards.length < 28) {
          sim.dashTrailTimer = 0.055;
          sim.hazards.push({
            id: sim.idSeq++,
            kind: sim.evoLevel >= 5 ? 'player_bio' : 'player_fire',
            x: sim.headX,
            y: sim.headY,
            vx: 0,
            vy: 0,
            radius: 26,
            ttl: 2.2,
            maxTtl: 2.2,
            seed: Math.random() * 10,
          });
        }
      }
    } else {
      sim.headX += dv.x * baseMove * dt;
      sim.headY += dv.y * baseMove * dt;
    }

    // Update dash ghosts fade
    for (let i = sim.dashGhosts.length - 1; i >= 0; i--) {
      sim.dashGhosts[i].ttl -= dt;
      if (sim.dashGhosts[i].ttl <= 0) sim.dashGhosts.splice(i, 1);
    }

    // Smooth angle rotation
    let angDiff = dv.angle - sim.angle;
    while (angDiff > Math.PI) angDiff -= Math.PI * 2;
    while (angDiff < -Math.PI) angDiff += Math.PI * 2;
    sim.angle += angDiff * Math.min(1, dt * 24);

    // Wall collision with safe bounce & turn assist
    const wallPad = evoMeta.bodyMaxHalfWidth + 6;
    let hitWall = false;
    let bounceX = 0;
    let bounceY = 0;
    if (sim.headX < arena.left + wallPad) {
      sim.headX = arena.left + wallPad;
      hitWall = true;
      bounceX = 16;
      sim.dir = sim.headY < canvasHeight / 2 ? 'down' : 'up';
      sim.dirBuffer = [];
    } else if (sim.headX > arena.right - wallPad) {
      sim.headX = arena.right - wallPad;
      hitWall = true;
      bounceX = -16;
      sim.dir = sim.headY < canvasHeight / 2 ? 'down' : 'up';
      sim.dirBuffer = [];
    }
    if (sim.headY < arena.top + wallPad) {
      sim.headY = arena.top + wallPad;
      hitWall = true;
      bounceY = 16;
      sim.dir = sim.headX < canvasWidth / 2 ? 'right' : 'left';
      sim.dirBuffer = [];
    } else if (sim.headY > arena.bottom - wallPad) {
      sim.headY = arena.bottom - wallPad;
      hitWall = true;
      bounceY = -16;
      sim.dir = sim.headX < canvasWidth / 2 ? 'right' : 'left';
      sim.dirBuffer = [];
    }
    if (hitWall) {
      applyDamage(sim, getConfig('wallDamage'), 'WALL', bounceX, bounceY);
    }

    // Record smooth path trail for body spine (interpolate midpoint on high-speed Dash bursts)
    const lastPt = sim.trail[0];
    if (!lastPt) {
      sim.trail.unshift({x: sim.headX, y: sim.headY, angle: sim.angle});
    } else {
      const stepD = Math.hypot(sim.headX - lastPt.x, sim.headY - lastPt.y);
      if (stepD >= 3) {
        if (stepD > 10) {
          sim.trail.unshift({
            x: (lastPt.x + sim.headX) * 0.5,
            y: (lastPt.y + sim.headY) * 0.5,
            angle: sim.angle,
          });
        }
        sim.trail.unshift({x: sim.headX, y: sim.headY, angle: sim.angle});
        const maxTrail = Math.max(220, sim.bodyCount * 14 + 48);
        if (sim.trail.length > maxTrail) sim.trail.length = maxTrail;
      }
    }

    // Self-body collision (skip neck & brief evolution flash)
    const segSpacing = evoMeta.segSpacing;
    const minSelfIdx = 5;
    if (sim.invulnTimer <= 0 && sim.evoFlashTimer <= 0 && sim.trail.length > 35) {
      let distAcc = 0;
      let segIdx = 0;
      for (let i = 1; i < sim.trail.length && segIdx < sim.bodyCount; i++) {
        distAcc += Math.hypot(
          sim.trail[i].x - sim.trail[i - 1].x,
          sim.trail[i].y - sim.trail[i - 1].y,
        );
        if (distAcc >= segSpacing) {
          distAcc = 0;
          segIdx += 1;
          if (segIdx >= minSelfIdx) {
            const pt = sim.trail[i];
            if (
              Math.hypot(sim.headX - pt.x, sim.headY - pt.y) <
              evoMeta.bodyMaxHalfWidth * 0.92
            ) {
              applyDamage(sim, getConfig('selfDamage'), 'OUCH');
              break;
            }
          }
        }
      }
    }

    // Keep target Red Apple count populated (Roll 1 EASY gets generous bonus fruits!)
    const targetFruits =
      getConfig('fruitSpawnCount') + sim.difficulty.fruitBonusCount;
    const redCount = sim.fruits.filter((f) => f.kind === 'red').length;
    if (redCount < targetFruits) {
      spawnFruit(sim, undefined, undefined, false, 'red');
    }

    // Periodic Heal Fruit spawn (at most 1 active)
    const hasHeal = sim.fruits.some((f) => f.kind === 'heal');
    if (!hasHeal) {
      sim.healFruitTimer -= dt;
      if (sim.healFruitTimer <= 0) {
        spawnFruit(sim, undefined, undefined, false, 'heal');
        const hpRatio = sim.hp / Math.max(1, sim.maxHp);
        const baseInt = getConfig('healFruitSpawnInterval');
        sim.healFruitTimer = hpRatio < 0.65 ? baseInt * 0.72 : baseInt;
      }
    }

    // Periodic Shield Fruit spawn (at most 1 active)
    const hasShield = sim.fruits.some((f) => f.kind === 'shield');
    if (!hasShield) {
      sim.shieldFruitTimer -= dt;
      if (sim.shieldFruitTimer <= 0) {
        spawnFruit(sim, undefined, undefined, false, 'shield');
        sim.shieldFruitTimer = getConfig('shieldFruitSpawnInterval');
      }
    }

    // Fruit pickups (Red Apple + Heal Fruit + Shield Fruit)
    const pickupRadius =
      evoMeta.headHalfWidth + 20 + (assistOnRef.current ? 10 : 0);
    for (let i = sim.fruits.length - 1; i >= 0; i--) {
      const f = sim.fruits[i];
      f.age += dt;
      const fRenderer =
        f.kind === 'heal'
          ? renderers.healFruit
          : f.kind === 'shield'
            ? renderers.shieldFruit
            : renderers.fruit;
      f.anim = fRenderer.getNextState(f.anim, dt);

      if (Math.hypot(sim.headX - f.x, sim.headY - f.y) <= pickupRadius) {
        sim.fruits.splice(i, 1);
        sim.eatPuffTimer = 0.22;

        if (f.kind === 'heal') {
          const healAmt = Math.round(sim.maxHp * getConfig('healFruitRatio'));
          const prevHp = sim.hp;
          sim.hp = Math.min(sim.maxHp, sim.hp + healAmt);
          const actual = Math.max(0, Math.round(sim.hp - prevHp));
          sim.healGlowTimer = 1.15;
          sim.score += 35;
          spawnParticles(sim, f.x, f.y, '#4ade80', 16, 210, 6.5);
          spawnRing(sim, f.x, f.y, '#86efac', 32, 0.5);
          spawnText(
            sim,
            f.x,
            f.y - 26,
            actual > 0 ? `+${actual} HP` : 'HP FULL!',
            '#4ade80',
            22,
          );
          gameAudio.playPotionGulp();
          gameAudio.playPowerupChime();
          sim.hudDirty = true;
          continue;
        }

        if (f.kind === 'shield') {
          const gain = getConfig('shieldFruitGain');
          const prevSh = sim.shield;
          sim.shield = Math.min(sim.maxShield, sim.shield + gain);
          const actual = Math.max(0, Math.round(sim.shield - prevSh));
          sim.score += 40;
          spawnParticles(sim, f.x, f.y, '#38bdf8', 18, 220, 6.5);
          spawnRing(sim, f.x, f.y, '#7dd3fc', 36, 0.52);
          spawnText(
            sim,
            f.x,
            f.y - 26,
            actual > 0 ? `+${actual} SHIELD` : 'SHIELD FULL!',
            '#7dd3fc',
            21,
          );
          gameAudio.playGeneralShieldPickup();
          sim.hudDirty = true;
          continue;
        }

        // Standard Red Apple -> growth, score, 20-apple coin & evolution cycle
        sim.totalFruits += 1;
        sim.fruitsInCycle += 1;
        sim.bodyCount = Math.min(34, sim.bodyCount + 1);
        sim.score += f.bonus ? 25 : 15;
        spawnParticles(sim, f.x, f.y, '#f87171', 9, 170, 5.5);
        gameAudio.playCoinPickup();

        const needed = getConfig('fruitsPerEvolution');
        if (sim.fruitsInCycle >= needed) {
          sim.fruitsInCycle = 0;
          sim.score += 120;
          awardCoins(sim, 1, sim.headX, sim.headY - 6, '+1 COIN!');

          if (sim.evoLevel < maxEvoLevel) {
            const startLen = getConfig('initialSnakeLength');
            sim.evoLevel += 1;
            sim.evoFlashTimer = 0.85;
            sim.fireCooldown = 0; // Immediate Venom Bolt strike ready upon evolving!
            const nextMeta = EVO_META[sim.evoLevel - 1];

            // Preserve Turn 2 fix: reset length compactly on evolve with shed-tail burst
            const keepDist = startLen * nextMeta.segSpacing + 48;
            let trailDist = 0;
            let cutIdx = sim.trail.length;
            let burstAcc = 0;
            for (let ti = 1; ti < sim.trail.length; ti++) {
              const dStep = Math.hypot(
                sim.trail[ti].x - sim.trail[ti - 1].x,
                sim.trail[ti].y - sim.trail[ti - 1].y,
              );
              trailDist += dStep;
              if (trailDist > keepDist) {
                if (cutIdx === sim.trail.length) cutIdx = ti;
                burstAcc += dStep;
                if (burstAcc >= 24) {
                  burstAcc = 0;
                  spawnParticles(
                    sim,
                    sim.trail[ti].x,
                    sim.trail[ti].y,
                    nextMeta.accentColor,
                    4,
                    140,
                    5.5,
                  );
                }
              }
            }
            if (cutIdx < sim.trail.length) {
              sim.trail.length = Math.max(2, cutIdx);
            }
            sim.bodyCount = startLen;

            spawnRing(sim, sim.headX, sim.headY, nextMeta.accentColor, 56, 0.68);
            spawnText(
              sim,
              sim.headX,
              sim.headY - 82,
              `EVO ${sim.evoLevel}: ${nextMeta.name.toUpperCase()}!`,
              nextMeta.accentColor,
              27,
            );
            gameAudio.playLevelUpStinger();
            addShake(sim, 8, 0.24);

            if (sim.evoLevel === 2) {
              sim.unlockBannerTimer = 3.2;
              sim.unlockBannerText = 'STAGE 2: COIL SHOCKWAVE UNLOCKED!';
              gameAudio.playPowerupChime();
            } else if (sim.evoLevel === 3) {
              sim.unlockBannerTimer = 3.0;
              sim.unlockBannerText = 'STAGE 3: COBRA TRIAD SPIT UNLOCKED!';
              gameAudio.playPowerupChime();
            } else if (sim.evoLevel === 4) {
              sim.unlockBannerTimer = 3.2;
              sim.unlockBannerText = 'STAGE 4: TWIN-FANG, ACID BURST & SCORCH DASH!';
              gameAudio.playPowerupChime();
            } else if (sim.evoLevel === maxEvoLevel) {
              sim.unlockBannerTimer = 3.0;
              sim.unlockBannerText = 'STAGE 5: BIO-NOVA BLAST UNLOCKED!';
              sim.bossWarningTimer = getConfig('bossWarningDuration');
              spawnText(
                sim,
                canvasWidth / 2,
                arena.top + 80,
                '2-LIFE BOSS INCOMING!',
                '#f59e0b',
                34,
              );
            }
            setGameState((prev) => ({
              ...prev,
              level: sim.evoLevel,
              score: Math.floor(sim.score),
            }));
          } else {
            const heal = getConfig('postEvoHeal');
            sim.hp = Math.min(sim.maxHp, sim.hp + heal);
            sim.healGlowTimer = 0.85;
            spawnText(sim, sim.headX, sim.headY - 78, `+${heal} HP`, '#4ade80', 22);
            gameAudio.playPowerupChime();
          }
        }
        sim.hudDirty = true;
      }
    }

    // Coin popups VFX
    for (let i = sim.coinsVfx.length - 1; i >= 0; i--) {
      const c = sim.coinsVfx[i];
      c.y += c.vy * dt;
      c.vy *= 0.94;
      c.ttl -= dt;
      c.anim = renderers.coin.getNextState(c.anim, dt);
      if (c.ttl <= 0) sim.coinsVfx.splice(i, 1);
    }

    // Boss warning countdown
    if (sim.bossWarningTimer > 0 && !sim.boss) {
      sim.bossWarningTimer -= dt;
      if (sim.bossWarningTimer <= 0) {
        sim.bossWarningTimer = 0;
        spawnBoss(sim);
      }
      sim.hudDirty = true;
    }

    // Minion spawning (scaled by Difficulty Tier minionRateMult!)
    const maxMinions = sim.boss ? 2 : sim.difficulty.roll >= 5 ? 5 : 4;
    sim.minionTimer -= dt;
    if (
      sim.minionTimer <= 0 &&
      sim.minions.length + sim.telegraphs.length < maxMinions
    ) {
      spawnTelegraphedMinion(sim);
      sim.minionTimer =
        (getConfig('minionSpawnInterval') * (sim.boss ? 1.45 : 1.0)) /
        sim.difficulty.minionRateMult;
    }

    // Update spawn telegraphs
    for (let i = sim.telegraphs.length - 1; i >= 0; i--) {
      const t = sim.telegraphs[i];
      t.timer -= dt;
      if (t.timer <= 0) {
        sim.telegraphs.splice(i, 1);
        const spec = t.spec;
        const ang = Math.random() * Math.PI * 2;
        sim.minions.push({
          id: sim.idSeq++,
          spec,
          x: t.x,
          y: t.y,
          vx: Math.cos(ang) * spec.speed,
          vy: Math.sin(ang) * spec.speed,
          hp: spec.hp,
          maxHp: spec.hp,
          radius: spec.radius,
          facingLeft: Math.cos(ang) < 0,
          angle: ang,
          anim: {
            currentAction: spec.kind === 'spore_beetle' ? 'walk' : 'idle',
            currentFrame: 0,
            timer: 0,
          },
          state: 'patrol',
          stateTimer: 1.5 + Math.random() * 1.4,
          abilityTimer: 2.2 + Math.random() * 1.5,
          dashDirX: 1,
          dashDirY: 0,
          hitFlash: 0,
          seed: Math.random() * 100,
        });
        spawnRing(sim, t.x, t.y, spec.burstColor, 22, 0.35);
      }
    }

    // Update minions (12 unique biome behaviors, scaled by Difficulty Tier speedMult!)
    const enemySpeedAssist =
      (assistOnRef.current ? 0.85 : 1.0) * sim.difficulty.speedMult;
    for (let i = sim.minions.length - 1; i >= 0; i--) {
      const m = sim.minions[i];
      const spec = m.spec;
      m.hitFlash = Math.max(0, m.hitFlash - dt);
      const dx = sim.headX - m.x;
      const dy = sim.headY - m.y;
      const d = Math.max(1, Math.hypot(dx, dy));
      const dirX = dx / d;
      const dirY = dy / d;

      if (spec.behavior === 'chaser') {
        m.x += m.vx * enemySpeedAssist * dt;
        m.y += m.vy * enemySpeedAssist * dt;
        if (m.x < arena.left + 28 || m.x > arena.right - 28) {
          m.vx *= -1;
          m.x = clamp(m.x, arena.left + 28, arena.right - 28);
        }
        if (m.y < arena.top + 28 || m.y > arena.bottom - 28) {
          m.vy *= -1;
          m.y = clamp(m.y, arena.top + 28, arena.bottom - 28);
        }
        m.facingLeft = m.vx < 0;
        m.angle = Math.atan2(m.vy, m.vx);
      } else if (spec.behavior === 'swarmer') {
        m.vx = dirX * spec.speed;
        m.vy = dirY * spec.speed;
        m.x = clamp(
          m.x + m.vx * enemySpeedAssist * dt,
          arena.left + 28,
          arena.right - 28,
        );
        m.y = clamp(
          m.y + m.vy * enemySpeedAssist * dt,
          arena.top + 28,
          arena.bottom - 28,
        );
        m.facingLeft = m.vx < 0;
        m.angle = Math.atan2(m.vy, m.vx);
      } else if (spec.behavior === 'erratic_flyer') {
        const wobble = Math.sin(sim.ambientTime * 5.2 + m.seed) * 1.1;
        const baseAng = Math.atan2(dy, dx) + wobble;
        m.vx = Math.cos(baseAng) * spec.speed;
        m.vy = Math.sin(baseAng) * spec.speed;
        m.x = clamp(
          m.x + m.vx * enemySpeedAssist * dt,
          arena.left + 28,
          arena.right - 28,
        );
        m.y = clamp(
          m.y + m.vy * enemySpeedAssist * dt,
          arena.top + 28,
          arena.bottom - 28,
        );
        m.facingLeft = m.vx < 0;
        m.angle = baseAng;
      } else if (spec.behavior === 'honey_dropper') {
        m.x += m.vx * enemySpeedAssist * dt;
        m.y += m.vy * enemySpeedAssist * dt;
        if (m.x < arena.left + 40 || m.x > arena.right - 40) {
          m.vx *= -1;
          m.x = clamp(m.x, arena.left + 40, arena.right - 40);
        }
        if (m.y < arena.top + 40 || m.y > arena.bottom - 40) {
          m.vy *= -1;
          m.y = clamp(m.y, arena.top + 40, arena.bottom - 40);
        }
        m.facingLeft = m.vx < 0;
        m.angle = Math.atan2(m.vy, m.vx);
        m.abilityTimer -= dt;
        if (m.abilityTimer <= 0 && sim.hazards.length < 14) {
          m.abilityTimer = 3.6 + Math.random() * 1.2;
          sim.hazards.push({
            id: sim.idSeq++,
            kind: 'honey',
            x: m.x,
            y: m.y,
            vx: 0,
            vy: 0,
            radius: 36,
            ttl: 6.2,
            maxTtl: 6.2,
            seed: Math.random() * 10,
          });
        }
      } else if (spec.behavior === 'ember_trail') {
        m.x += m.vx * enemySpeedAssist * dt;
        m.y += m.vy * enemySpeedAssist * dt;
        if (m.x < arena.left + 32 || m.x > arena.right - 32) {
          m.vx *= -1;
          m.x = clamp(m.x, arena.left + 32, arena.right - 32);
        }
        if (m.y < arena.top + 32 || m.y > arena.bottom - 32) {
          m.vy *= -1;
          m.y = clamp(m.y, arena.top + 32, arena.bottom - 32);
        }
        m.facingLeft = m.vx < 0;
        m.angle = Math.atan2(m.vy, m.vx);
        m.abilityTimer -= dt;
        if (m.abilityTimer <= 0 && sim.hazards.length < 18) {
          m.abilityTimer = 0.85;
          sim.hazards.push({
            id: sim.idSeq++,
            kind: 'ember',
            x: m.x,
            y: m.y,
            vx: 0,
            vy: 0,
            radius: 22,
            ttl: 3.1,
            maxTtl: 3.1,
            seed: Math.random() * 10,
          });
        }
      } else if (spec.behavior === 'frost_shooter') {
        m.vx = dirX * (spec.speed * 0.65);
        m.vy = dirY * (spec.speed * 0.65);
        if (d > 170) {
          m.x = clamp(
            m.x + m.vx * enemySpeedAssist * dt,
            arena.left + 32,
            arena.right - 32,
          );
          m.y = clamp(
            m.y + m.vy * enemySpeedAssist * dt,
            arena.top + 32,
            arena.bottom - 32,
          );
        }
        m.facingLeft = dx < 0;
        m.angle = Math.atan2(dy, dx);
        m.abilityTimer -= dt;
        if (m.abilityTimer <= 0) {
          m.abilityTimer = 3.0 + Math.random() * 1.1;
          const a = Math.atan2(dy, dx);
          sim.projectiles.push({
            id: sim.idSeq++,
            fromPlayer: false,
            style: 'frost_pellet',
            x: m.x + Math.cos(a) * 18,
            y: m.y + Math.sin(a) * 18,
            vx: Math.cos(a) * 260 * enemySpeedAssist,
            vy: Math.sin(a) * 260 * enemySpeedAssist,
            angle: a,
            radius: 10,
            damage: 10,
            pierceLeft: 0,
            hitIds: new Set(),
            ttl: 3.0,
            bouncesLeft: 0,
            explosive: false,
            applyChill: true,
            spawnToxicOnEnd: false,
            anim: {currentAction: 'idle', currentFrame: 0, timer: 0},
          });
          gameAudio.playHoverMicroTone();
        }
      } else if (spec.behavior === 'leaper') {
        m.stateTimer -= dt;
        if (m.state === 'patrol') {
          m.vx = dirX * 36;
          m.vy = dirY * 36;
          m.x = clamp(m.x + m.vx * dt, arena.left + 30, arena.right - 30);
          m.y = clamp(m.y + m.vy * dt, arena.top + 30, arena.bottom - 30);
          m.facingLeft = dx < 0;
          m.angle = Math.atan2(dy, dx);
          if (m.stateTimer <= 0) {
            m.state = 'telegraph';
            m.stateTimer = 0.55;
            m.dashDirX = dirX;
            m.dashDirY = dirY;
          }
        } else if (m.state === 'telegraph') {
          if (m.stateTimer <= 0) {
            m.state = 'leap';
            m.stateTimer = 0.42;
            gameAudio.playRetroJump();
          }
        } else if (m.state === 'leap') {
          m.x = clamp(
            m.x + m.dashDirX * 315 * enemySpeedAssist * dt,
            arena.left + 26,
            arena.right - 26,
          );
          m.y = clamp(
            m.y + m.dashDirY * 315 * enemySpeedAssist * dt,
            arena.top + 26,
            arena.bottom - 26,
          );
          if (m.stateTimer <= 0) {
            m.state = 'patrol';
            m.stateTimer = 1.6 + Math.random() * 0.9;
            spawnRing(sim, m.x, m.y, '#a3e635', 16, 0.25);
          }
        }
      } else if (spec.behavior === 'roller') {
        m.stateTimer -= dt;
        if (m.state === 'patrol') {
          m.x += m.vx * enemySpeedAssist * dt;
          m.y += m.vy * enemySpeedAssist * dt;
          if (m.x < arena.left + 28 || m.x > arena.right - 28) m.vx *= -1;
          if (m.y < arena.top + 28 || m.y > arena.bottom - 28) m.vy *= -1;
          m.angle = Math.atan2(m.vy, m.vx);
          if (m.stateTimer <= 0) {
            m.state = 'telegraph';
            m.stateTimer = 0.55;
            m.dashDirX = dirX;
            m.dashDirY = dirY;
            m.angle = Math.atan2(dy, dx);
          }
        } else if (m.state === 'telegraph') {
          if (m.stateTimer <= 0) {
            m.state = 'roll';
            m.stateTimer = 0.9;
          }
        } else if (m.state === 'roll') {
          const nx = m.x + m.dashDirX * 320 * enemySpeedAssist * dt;
          const ny = m.y + m.dashDirY * 320 * enemySpeedAssist * dt;
          if (nx < arena.left + 24 || nx > arena.right - 24) m.dashDirX *= -1;
          if (ny < arena.top + 24 || ny > arena.bottom - 24) m.dashDirY *= -1;
          m.x = clamp(nx, arena.left + 24, arena.right - 24);
          m.y = clamp(ny, arena.top + 24, arena.bottom - 24);
          if (m.stateTimer <= 0) {
            m.state = 'patrol';
            m.stateTimer = 2.0 + Math.random() * 1.0;
          }
        }
      } else {
        // dasher / swooper (dart_wasp, worker_wasp, desert_hornet)
        m.stateTimer -= dt;
        const dashSpd = spec.behavior === 'swooper' ? 375 : 345;
        if (m.state === 'patrol') {
          const strafe = spec.behavior === 'swooper' ? Math.sin(sim.ambientTime * 4 + m.seed) * 0.65 : 0;
          const a = Math.atan2(dy, dx) + strafe;
          m.vx = Math.cos(a) * spec.speed;
          m.vy = Math.sin(a) * spec.speed;
          m.x = clamp(
            m.x + m.vx * enemySpeedAssist * dt,
            arena.left + 28,
            arena.right - 28,
          );
          m.y = clamp(
            m.y + m.vy * enemySpeedAssist * dt,
            arena.top + 28,
            arena.bottom - 28,
          );
          m.facingLeft = m.vx < 0;
          m.angle = a;
          if (m.stateTimer <= 0) {
            m.state = 'telegraph';
            m.stateTimer = 0.68;
            m.dashDirX = dirX;
            m.dashDirY = dirY;
            m.facingLeft = m.dashDirX < 0;
            m.anim = {currentAction: 'attack', currentFrame: 0, timer: 0};
          }
        } else if (m.state === 'telegraph') {
          if (m.stateTimer <= 0) {
            m.state = 'dash';
            m.stateTimer = 0.52;
          }
        } else if (m.state === 'dash') {
          m.x = clamp(
            m.x + m.dashDirX * dashSpd * enemySpeedAssist * dt,
            arena.left + 24,
            arena.right - 24,
          );
          m.y = clamp(
            m.y + m.dashDirY * dashSpd * enemySpeedAssist * dt,
            arena.top + 24,
            arena.bottom - 24,
          );
          if (m.stateTimer <= 0) {
            m.state = 'patrol';
            m.stateTimer = 1.9 + Math.random() * 1.1;
            m.anim = {currentAction: 'idle', currentFrame: 0, timer: 0};
          }
        }
      }

      if (spec.usesSprite) {
        const renderer =
          spec.kind === 'spore_beetle' ? renderers.beetle : renderers.wasp;
        m.anim = renderer.getNextState(m.anim, dt);
      }

      // Contact with player head (DASH RAMMING deals damage + knockback + i-frames!)
      if (
        Math.hypot(m.x - sim.headX, m.y - sim.headY) <
        m.radius + evoMeta.headHalfWidth * (sim.dashTimer > 0 ? 1.15 : 0.78)
      ) {
        if (sim.dashTimer > 0) {
          if (!sim.dashHitIds.has(m.id)) {
            sim.dashHitIds.add(m.id);
            const ramDmg =
              getConfig('dashRamDamage') + (sim.evoLevel - 1) * 10;
            m.hp -= ramDmg;
            m.hitFlash = 0.22;
            const kx = m.x - sim.headX;
            const ky = m.y - sim.headY;
            const kd = Math.max(1, Math.hypot(kx, ky));
            m.x = clamp(m.x + (kx / kd) * 52, arena.left + 26, arena.right - 26);
            m.y = clamp(m.y + (ky / kd) * 52, arena.top + 26, arena.bottom - 26);
            spawnParticles(sim, m.x, m.y, '#fef08a', 12, 220, 6);
            spawnText(sim, m.x, m.y - 24, `RAM -${ramDmg}!`, '#fef08a', 20);
            addShake(sim, 4.5, 0.1);
            gameAudio.playMeleePunch();
            if (m.hp <= 0) {
              sim.minions.splice(i, 1);
              sim.score += m.spec.score;
              spawnFruit(sim, m.x, m.y, true, 'red');
              awardCoins(sim, getConfig('minionCoinReward'), m.x, m.y, '+1 COIN');
              spawnParticles(sim, m.x, m.y, m.spec.burstColor, 16, 230, 7);
              gameAudio.playChiptuneExplosion();
              sim.hudDirty = true;
            }
          }
        } else {
          const pdx = sim.headX - m.x;
          const pdy = sim.headY - m.y;
          const pd = Math.max(1, Math.hypot(pdx, pdy));
          applyDamage(
            sim,
            getConfig('minionDamage'),
            '',
            (pdx / pd) * 18,
            (pdy / pd) * 18,
          );
        }
      }
    }

    // Update Biome Hazard Zones (honey slow, ember damage, toxic puddles, drifting whirlwinds)
    for (let i = sim.hazards.length - 1; i >= 0; i--) {
      const h = sim.hazards[i];
      h.ttl -= dt;
      if (h.ttl <= 0) {
        sim.hazards.splice(i, 1);
        continue;
      }
      if (h.kind === 'whirlwind') {
        h.x += h.vx * dt;
        h.y += h.vy * dt;
        if (h.x < arena.left + h.radius + 10 || h.x > arena.right - h.radius - 10) {
          h.vx *= -1;
          h.x = clamp(h.x, arena.left + h.radius + 10, arena.right - h.radius - 10);
        }
        if (h.y < arena.top + h.radius + 10 || h.y > arena.bottom - h.radius - 10) {
          h.vy *= -1;
          h.y = clamp(h.y, arena.top + h.radius + 10, arena.bottom - h.radius - 10);
        }
      }
      if (h.kind === 'player_fire' || h.kind === 'player_bio') {
        // Player's Stage 4+ Scorching / Bio Dash trail damages enemies, NEVER player!
        if (sim.playerHazardTickTimer <= 0) {
          for (let j = sim.minions.length - 1; j >= 0; j--) {
            const m = sim.minions[j];
            if (Math.hypot(m.x - h.x, m.y - h.y) < h.radius + m.radius) {
              const dmg = h.kind === 'player_bio' ? 16 : 12;
              m.hp -= dmg;
              m.hitFlash = 0.12;
              spawnText(
                sim,
                m.x,
                m.y - 18,
                `-${dmg}`,
                h.kind === 'player_bio' ? '#22d3ee' : '#fb923c',
                16,
              );
              if (m.hp <= 0) {
                sim.minions.splice(j, 1);
                sim.score += m.spec.score;
                spawnFruit(sim, m.x, m.y, true, 'red');
                awardCoins(sim, getConfig('minionCoinReward'), m.x, m.y, '+1 COIN');
                spawnParticles(sim, m.x, m.y, m.spec.burstColor, 14, 210, 6);
                gameAudio.playChiptuneExplosion();
              }
            }
          }
          if (sim.boss && sim.boss.transitionTimer <= 0) {
            if (Math.hypot(sim.boss.x - h.x, sim.boss.y - h.y) < h.radius + sim.boss.radius * 0.85) {
              damageBoss(
                sim,
                h.kind === 'player_bio' ? 14 : 10,
                sim.boss.x,
                sim.boss.y,
                h.kind === 'player_bio' ? '#22d3ee' : '#fb923c',
              );
              if (sim.hazards.length === 0) break;
            }
          }
        }
        continue;
      }
      if (Math.hypot(sim.headX - h.x, sim.headY - h.y) < h.radius + 8) {
        if (h.kind === 'honey') {
          if (sim.honeySlowTimer <= 0.05) {
            spawnText(sim, sim.headX, sim.headY - 30, 'STICKY!', '#fde047', 16);
          }
          sim.honeySlowTimer = 0.45;
        } else if (sim.hazardTickTimer <= 0) {
          sim.hazardTickTimer = 0.55;
          applyDamage(
            sim,
            h.kind === 'ember' ? 9 : h.kind === 'toxic' ? 11 : 12,
            h.kind === 'ember' ? 'BURN' : h.kind === 'toxic' ? 'TOXIC' : 'SAND',
          );
        }
      }
    }
    if (sim.playerHazardTickTimer <= 0) {
      sim.playerHazardTickTimer = 0.28;
    }

    // Update Expanding Shockwave & Frost Rings
    for (let i = sim.rings.length - 1; i >= 0; i--) {
      const r = sim.rings[i];
      r.radius += r.speed * dt;
      if (!r.hitPlayer) {
        const dHead = Math.hypot(sim.headX - r.x, sim.headY - r.y);
        if (Math.abs(dHead - r.radius) <= r.bandWidth) {
          r.hitPlayer = true;
          if (r.kind === 'frost') {
            sim.chillTimer = 2.0;
            spawnText(sim, sim.headX, sim.headY - 32, 'CHILLED!', '#7dd3fc', 18);
          }
          applyDamage(sim, r.damage, r.kind === 'frost' ? 'FROST' : 'SLAM');
        }
      }
      if (r.radius >= r.maxRadius) {
        sim.rings.splice(i, 1);
      }
    }

    // Update Pharaoh Solar Beams (telegraph laser -> glowing beam burst!)
    for (let i = sim.beams.length - 1; i >= 0; i--) {
      const bm = sim.beams[i];
      if (bm.telegraph > 0) {
        bm.telegraph -= dt;
        if (bm.telegraph <= 0) {
          gameAudio.playArcadeLaser();
          addShake(sim, 6.5, 0.16);
        }
      } else {
        bm.active -= dt;
        if (bm.angularVel) {
          bm.angle += bm.angularVel * dt;
        }
        if (!bm.hitPlayer) {
          const ex = bm.x + Math.cos(bm.angle) * bm.length;
          const ey = bm.y + Math.sin(bm.angle) * bm.length;
          const vx = ex - bm.x;
          const vy = ey - bm.y;
          const lenSq = Math.max(1, vx * vx + vy * vy);
          const proj = clamp(
            ((sim.headX - bm.x) * vx + (sim.headY - bm.y) * vy) / lenSq,
            0,
            1,
          );
          const px = bm.x + vx * proj;
          const py = bm.y + vy * proj;
          if (Math.hypot(sim.headX - px, sim.headY - py) < bm.width * 0.52 + 12) {
            bm.hitPlayer = true;
            applyDamage(sim, bm.damage, 'SOLAR');
          }
        }
        if (bm.active <= 0) {
          sim.beams.splice(i, 1);
        }
      }
    }

    // Update Boss AI (TWO-LIFE Phase 1 & Phase 2 ENRAGED across ALL 6 Biome Bosses!)
    if (sim.boss) {
      const b = sim.boss;
      const bv = getBiomeById(b.biomeId).boss;
      const bRenderer = renderers.bosses[bv.id];
      const isP2 = b.lifePhase === 2;
      const p2SpeedBoost = isP2 ? 1.25 : 1.0;
      const cdMult = (isP2 ? 0.72 : 1.0) / sim.difficulty.attackRateMult;
      b.hitFlash = Math.max(0, b.hitFlash - dt);
      b.phaseTimer -= dt;

      if (b.transitionTimer > 0) {
        b.transitionTimer = Math.max(0, b.transitionTimer - dt);
        if (Math.random() < 0.65) {
          spawnParticles(sim, b.x, b.y, '#ef4444', 2, 190, 6);
        }
        b.anim = bRenderer.getNextState(b.anim, dt);
        if (b.transitionTimer <= 0) {
          b.phase = 'chase';
          b.phaseTimer = 0.7;
          spawnRing(sim, b.x, b.y, '#ef4444', 65, 0.48);
        }
      } else {
        const dx = sim.headX - b.x;
        const dy = sim.headY - b.y;
        const dist = Math.max(1, Math.hypot(dx, dy));
        const toPlayerAngle = Math.atan2(dy, dx);
        b.facingLeft = dx < 0;

        // Magma Scorpion King Phase 2 leaves burning fiery ground trails!
        if (isP2 && bv.id === 'magma_scorpion') {
          b.trailDropTimer -= dt;
          if (b.trailDropTimer <= 0 && sim.hazards.length < 22) {
            b.trailDropTimer = 0.42;
            sim.hazards.push({
              id: sim.idSeq++,
              kind: 'ember',
              x: b.x,
              y: b.y,
              vx: 0,
              vy: 0,
              radius: 26,
              ttl: 3.4,
              maxTtl: 3.4,
              seed: Math.random() * 10,
            });
          }
        }

        const fireEnemyProj = (
          angle: number,
          speed: number,
          style: EnemyProjectileStyle,
          radius: number,
          damage: number,
          opts?: {
            explosive?: boolean;
            applyChill?: boolean;
            bouncesLeft?: number;
            spawnToxicOnEnd?: boolean;
            homing?: boolean;
            ttl?: number;
          },
        ) => {
          sim.projectiles.push({
            id: sim.idSeq++,
            fromPlayer: false,
            style,
            x: b.x + Math.cos(angle) * (b.radius * 0.72),
            y: b.y + Math.sin(angle) * (b.radius * 0.72),
            vx: Math.cos(angle) * speed * enemySpeedAssist,
            vy: Math.sin(angle) * speed * enemySpeedAssist,
            angle,
            radius,
            damage,
            pierceLeft: 0,
            hitIds: new Set(),
            ttl: opts?.ttl ?? 3.6,
            bouncesLeft: opts?.bouncesLeft ?? 0,
            explosive: opts?.explosive ?? false,
            applyChill: opts?.applyChill ?? false,
            spawnToxicOnEnd: opts?.spawnToxicOnEnd ?? false,
            homing: opts?.homing ?? false,
            anim: {currentAction: 'idle', currentFrame: 0, timer: 0},
          });
        };

        if (b.phase === 'chase') {
          b.angle = toPlayerAngle;
          b.x = clamp(
            b.x + (dx / dist) * bv.speed * p2SpeedBoost * enemySpeedAssist * dt,
            arena.left + b.radius + 10,
            arena.right - b.radius - 10,
          );
          b.y = clamp(
            b.y + (dy / dist) * bv.speed * p2SpeedBoost * enemySpeedAssist * dt,
            arena.top + b.radius + 10,
            arena.bottom - b.radius - 10,
          );
          if (b.anim.currentAction !== 'idle') {
            b.anim = {currentAction: 'idle', currentFrame: 0, timer: 0};
          }
          if (b.phaseTimer <= 0) {
            b.attackCounter += 1;
            const mod = b.attackCounter % 3;
            if (mod === 1) {
              b.phase = 'telegraph_charge';
              b.phaseTimer = 0.62 * (isP2 ? 0.8 : 1.0);
              b.chargeDirX = dx / dist;
              b.chargeDirY = dy / dist;
              b.angle = Math.atan2(b.chargeDirY, b.chargeDirX);
              b.facingLeft = b.chargeDirX < 0;
              b.chargeBurstLeft =
                bv.id === 'gilded_scarab' && isP2 ? 2 : 0; // P2 Goliath = triple consecutive charges!
            } else if (mod === 2) {
              b.phase = 'telegraph_volley';
              b.phaseTimer = 0.54 * (isP2 ? 0.82 : 1.0);
              b.volleyCount = 0;
            } else if (bv.id === 'pharaoh_scarab') {
              b.phase = 'beam';
              b.phaseTimer = isP2 ? 1.55 : 1.3;
              if (isP2) {
                // Phase 2 Pharaoh Scarab Emperor: DUAL SWEEPING SOLAR BEAMS!
                for (const side of [-1, 1]) {
                  sim.beams.push({
                    id: sim.idSeq++,
                    x: b.x,
                    y: b.y,
                    angle: toPlayerAngle + side * 0.42,
                    angularVel: -side * 0.62,
                    length: 1200,
                    width: 34,
                    telegraph: 0.62,
                    maxTelegraph: 0.62,
                    active: 0.85,
                    maxActive: 0.85,
                    damage: 20,
                    hitPlayer: false,
                  });
                }
              } else {
                sim.beams.push({
                  id: sim.idSeq++,
                  x: b.x,
                  y: b.y,
                  angle: toPlayerAngle,
                  length: 1200,
                  width: 34,
                  telegraph: 0.72,
                  maxTelegraph: 0.72,
                  active: 0.45,
                  maxActive: 0.45,
                  damage: 20,
                  hitPlayer: false,
                });
              }
            } else if (bv.id === 'wasp_queen' && isP2) {
              // Phase 2 Wasp Queen summons fast wasp squads!
              b.phase = 'summon';
              b.phaseTimer = 0.75;
              spawnTelegraphedMinion(sim, 'A');
              spawnTelegraphedMinion(sim, 'A');
              spawnRing(sim, b.x, b.y, '#ef4444', 48, 0.5);
            } else if (bv.id === 'bog_toad' && isP2) {
              // Phase 2 Bog Toad: HEAVY LEAP SLAM + 360° poison spray!
              b.phase = 'slam';
              b.phaseTimer = 0.55;
              b.chargeDirX = dx / dist;
              b.chargeDirY = dy / dist;
            } else if (sim.minions.length + sim.telegraphs.length < 2) {
              b.phase = 'summon';
              b.phaseTimer = 0.7;
              spawnTelegraphedMinion(sim);
              spawnRing(sim, b.x, b.y, bv.accent, 42, 0.52);
            } else {
              b.phase = 'telegraph_volley';
              b.phaseTimer = 0.52;
              b.volleyCount = 0;
            }
            b.anim = {currentAction: 'attack', currentFrame: 0, timer: 0};
          }
        } else if (b.phase === 'telegraph_charge') {
          if (b.phaseTimer <= 0) {
            b.phase = 'charge';
            b.phaseTimer = 0.68;
            addShake(sim, 6, 0.16);
          }
        } else if (b.phase === 'charge') {
          const nx =
            b.x + b.chargeDirX * bv.chargeSpeed * p2SpeedBoost * enemySpeedAssist * dt;
          const ny =
            b.y + b.chargeDirY * bv.chargeSpeed * p2SpeedBoost * enemySpeedAssist * dt;
          const hitWall =
            nx < arena.left + b.radius + 8 ||
            nx > arena.right - b.radius - 8 ||
            ny < arena.top + b.radius + 8 ||
            ny > arena.bottom - b.radius - 8;
          b.x = clamp(nx, arena.left + b.radius + 8, arena.right - b.radius - 8);
          b.y = clamp(ny, arena.top + b.radius + 8, arena.bottom - b.radius - 8);
          if (hitWall || b.phaseTimer <= 0) {
            if (bv.id === 'gilded_scarab') {
              sim.rings.push({
                id: sim.idSeq++,
                kind: 'shockwave',
                x: b.x,
                y: b.y,
                radius: 36,
                maxRadius: isP2 ? 390 : 340,
                speed: isP2 ? 290 : 250,
                bandWidth: 20,
                damage: 16,
                hitPlayer: false,
              });
              gameAudio.playJumpLandingThud();
              addShake(sim, 10, 0.24);
            } else if (hitWall) {
              addShake(sim, 8, 0.2);
            }
            spawnParticles(sim, b.x, b.y, bv.accent, 14, 240, 7);
            if (b.chargeBurstLeft > 0) {
              b.chargeBurstLeft -= 1;
              const cdx = sim.headX - b.x;
              const cdy = sim.headY - b.y;
              const cd = Math.max(1, Math.hypot(cdx, cdy));
              b.chargeDirX = cdx / cd;
              b.chargeDirY = cdy / cd;
              b.angle = Math.atan2(b.chargeDirY, b.chargeDirX);
              b.phase = 'telegraph_charge';
              b.phaseTimer = 0.38;
            } else {
              b.phase = 'chase';
              b.phaseTimer = 1.4 * cdMult;
            }
          }
        } else if (b.phase === 'telegraph_volley') {
          b.angle = toPlayerAngle;
          if (b.phaseTimer <= 0) {
            b.phase = 'volley';
            b.phaseTimer = 0.08;
          }
        } else if (b.phase === 'volley') {
          if (b.phaseTimer <= 0) {
            if (bv.id === 'wasp_queen') {
              // P1 = 3-way stinger fan, P2 = 5-way stinger barrages!
              const spreads = isP2
                ? [-0.4, -0.2, 0, 0.2, 0.4]
                : [-0.24, 0, 0.24];
              for (const spread of spreads) {
                fireEnemyProj(toPlayerAngle + spread, isP2 ? 360 : 320, 'stinger', 12, 16, {ttl: 3.1});
              }
              b.volleyCount += 1;
              b.phaseTimer = isP2 ? 0.36 : 0.48;
              if (b.volleyCount >= (isP2 ? 3 : 2)) {
                b.phase = 'chase';
                b.phaseTimer = 1.55 * cdMult;
              }
            } else if (bv.id === 'magma_scorpion') {
              // P1 = explosive fireball + sweep; P2 = rapid meteor fireballs!
              const meteoAngles = isP2 ? [-0.32, 0, 0.32] : [0];
              for (const ma of meteoAngles) {
                fireEnemyProj(toPlayerAngle + ma, isP2 ? 305 : 285, 'fireball', 15, 18, {
                  explosive: true,
                  ttl: 2.1,
                });
              }
              if (!isP2) {
                for (const spread of [-0.45, -0.22, 0.22, 0.45]) {
                  fireEnemyProj(toPlayerAngle + spread, 270, 'flame_arc', 11, 14, {ttl: 3.0});
                }
              }
              b.phase = 'chase';
              b.phaseTimer = 1.8 * cdMult;
            } else if (bv.id === 'frost_spider') {
              if (isP2) {
                // Phase 2: DOUBLE frost rings + rapid HOMING ice shards!
                for (const spread of [-0.35, 0, 0.35]) {
                  fireEnemyProj(toPlayerAngle + spread, 250, 'ice_shard', 12, 15, {
                    applyChill: true,
                    homing: true,
                    ttl: 3.1,
                  });
                }
                sim.rings.push({
                  id: sim.idSeq++,
                  kind: 'frost',
                  x: b.x,
                  y: b.y,
                  radius: 36,
                  maxRadius: 340,
                  speed: 225,
                  bandWidth: 20,
                  damage: 14,
                  hitPlayer: false,
                });
                sim.rings.push({
                  id: sim.idSeq++,
                  kind: 'frost',
                  x: b.x,
                  y: b.y,
                  radius: 10,
                  maxRadius: 340,
                  speed: 175,
                  bandWidth: 18,
                  damage: 12,
                  hitPlayer: false,
                });
              } else {
                for (const spread of [-0.42, -0.21, 0, 0.21, 0.42]) {
                  fireEnemyProj(toPlayerAngle + spread, 275, 'frost_pellet', 11, 14, {
                    applyChill: true,
                    ttl: 3.2,
                  });
                }
                sim.rings.push({
                  id: sim.idSeq++,
                  kind: 'frost',
                  x: b.x,
                  y: b.y,
                  radius: 40,
                  maxRadius: 320,
                  speed: 210,
                  bandWidth: 20,
                  damage: 14,
                  hitPlayer: false,
                });
              }
              b.phase = 'chase';
              b.phaseTimer = 1.9 * cdMult;
            } else if (bv.id === 'bog_toad') {
              if (isP2) {
                // Phase 2: 360° poison spray!
                for (let k = 0; k < 10; k++) {
                  const a = (k * Math.PI * 2) / 10 + b.attackCounter * 0.25;
                  fireEnemyProj(a, 270, 'poison_blob', 13, 15, {
                    bouncesLeft: 1,
                    spawnToxicOnEnd: k % 2 === 0,
                    ttl: 2.7,
                  });
                }
              } else {
                for (const spread of [-0.34, 0, 0.34]) {
                  fireEnemyProj(toPlayerAngle + spread, 265, 'poison_blob', 14, 15, {
                    bouncesLeft: 1,
                    spawnToxicOnEnd: true,
                    ttl: 2.9,
                  });
                }
              }
              b.phase = 'chase';
              b.phaseTimer = 1.85 * cdMult;
            } else if (bv.id === 'pharaoh_scarab') {
              // Phase 2 spawns faster sandstorm vortices!
              const maxVort = isP2 ? 4 : 3;
              for (const side of [-1, 1]) {
                const a = toPlayerAngle + side * 0.65;
                if (sim.hazards.filter((h) => h.kind === 'whirlwind').length < maxVort) {
                  sim.hazards.push({
                    id: sim.idSeq++,
                    kind: 'whirlwind',
                    x: clamp(b.x + Math.cos(a) * 65, arena.left + 60, arena.right - 60),
                    y: clamp(b.y + Math.sin(a) * 65, arena.top + 60, arena.bottom - 60),
                    vx: Math.cos(a) * (isP2 ? 158 : 115),
                    vy: Math.sin(a) * (isP2 ? 158 : 115),
                    radius: 42,
                    ttl: 6.5,
                    maxTtl: 6.5,
                    seed: Math.random() * 10,
                  });
                }
              }
              b.phase = 'chase';
              b.phaseTimer = 1.7 * cdMult;
            } else {
              // Goliath Armored Beetle radial orbs + shockwave ring
              const count = isP2 ? 12 : 8;
              const offset = b.attackCounter * 0.35;
              for (let k = 0; k < count; k++) {
                fireEnemyProj(
                  offset + (k * Math.PI * 2) / count,
                  isP2 ? 305 : 270,
                  'orb',
                  12,
                  getConfig('bossOrbDamage'),
                );
              }
              if (isP2) {
                sim.rings.push({
                  id: sim.idSeq++,
                  kind: 'shockwave',
                  x: b.x,
                  y: b.y,
                  radius: 30,
                  maxRadius: 360,
                  speed: 265,
                  bandWidth: 20,
                  damage: 16,
                  hitPlayer: false,
                });
              }
              spawnRing(sim, b.x, b.y, bv.accent, 38, 0.45);
              b.phase = 'chase';
              b.phaseTimer = 1.85 * cdMult;
            }
            gameAudio.playMeleePunch();
          }
        } else if (b.phase === 'slam') {
          // Bog Toad Phase 2 heavy leap slam!
          b.x = clamp(
            b.x + b.chargeDirX * 360 * dt,
            arena.left + b.radius + 10,
            arena.right - b.radius - 10,
          );
          b.y = clamp(
            b.y + b.chargeDirY * 360 * dt,
            arena.top + b.radius + 10,
            arena.bottom - b.radius - 10,
          );
          if (b.phaseTimer <= 0) {
            sim.rings.push({
              id: sim.idSeq++,
              kind: 'shockwave',
              x: b.x,
              y: b.y,
              radius: 38,
              maxRadius: 300,
              speed: 280,
              bandWidth: 22,
              damage: 18,
              hitPlayer: false,
            });
            sim.hazards.push({
              id: sim.idSeq++,
              kind: 'toxic',
              x: b.x,
              y: b.y,
              vx: 0,
              vy: 0,
              radius: 54,
              ttl: 5.5,
              maxTtl: 5.5,
              seed: Math.random() * 10,
            });
            addShake(sim, 11, 0.25);
            gameAudio.playJumpLandingThud();
            b.phase = 'chase';
            b.phaseTimer = 1.45 * cdMult;
          }
        } else if (b.phase === 'beam' || b.phase === 'summon') {
          if (b.phaseTimer <= 0) {
            b.phase = 'chase';
            b.phaseTimer = 1.5 * cdMult;
          }
        }

        b.anim = bRenderer.getNextState(b.anim, dt);

        if (
          Math.hypot(b.x - sim.headX, b.y - sim.headY) <
          b.radius * 0.78 + evoMeta.headHalfWidth * 0.75
        ) {
          const pdx = sim.headX - b.x;
          const pdy = sim.headY - b.y;
          const pd = Math.max(1, Math.hypot(pdx, pdy));
          applyDamage(
            sim,
            getConfig('bossContactDamage'),
            '',
            (pdx / pd) * 24,
            (pdy / pd) * 24,
          );
        }
      }
    }

    // Update projectiles
    for (let i = sim.projectiles.length - 1; i >= 0; i--) {
      const p = sim.projectiles[i];
      // Homing ice shards gently steer toward player!
      if (!p.fromPlayer && p.homing && p.ttl > 0.6) {
        const targetAng = Math.atan2(sim.headY - p.y, sim.headX - p.x);
        const curAng = Math.atan2(p.vy, p.vx);
        let diff = targetAng - curAng;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        const spd = Math.hypot(p.vx, p.vy);
        const nextAng = curAng + clamp(diff, -2.0 * dt, 2.0 * dt);
        p.vx = Math.cos(nextAng) * spd;
        p.vy = Math.sin(nextAng) * spd;
        p.angle = nextAng;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.ttl -= dt;
      const pRenderer = p.fromPlayer ? renderers.venomBolt : renderers.enemyOrb;
      p.anim = pRenderer.getNextState(p.anim, dt);

      if (p.fromPlayer && Math.random() < 0.72) {
        sim.particles.push({
          x: p.x - Math.cos(p.angle) * 14 + (Math.random() - 0.5) * 6,
          y: p.y - Math.sin(p.angle) * 14 + (Math.random() - 0.5) * 6,
          vx: (Math.random() - 0.5) * 35,
          vy: (Math.random() - 0.5) * 35,
          size: 3 + Math.random() * 3.5,
          color:
            sim.evoLevel >= 5
              ? Math.random() < 0.5
                ? '#22d3ee'
                : '#4ade80'
              : '#4ade80',
          ttl: 0.18 + Math.random() * 0.14,
          maxTtl: 0.32,
          shape: 'circle',
        });
      }

      const outX = p.x < arena.left - 10 || p.x > arena.right + 10;
      const outY = p.y < arena.top - 10 || p.y > arena.bottom + 10;
      if (!p.fromPlayer && p.bouncesLeft > 0 && (outX || outY)) {
        p.bouncesLeft -= 1;
        if (outX) p.vx *= -1;
        if (outY) p.vy *= -1;
        p.x = clamp(p.x, arena.left + 8, arena.right - 8);
        p.y = clamp(p.y, arena.top + 8, arena.bottom - 8);
        p.angle = Math.atan2(p.vy, p.vx);
        continue;
      }

      if (p.ttl <= 0 || outX || outY) {
        const cx = clamp(p.x, arena.left + 16, arena.right - 16);
        const cy = clamp(p.y, arena.top + 16, arena.bottom - 16);
        if (p.fromPlayer && p.playerKind === 'acid_burst') {
          // Stage 4 Acid Burst ALWAYS detonates on wall impact or max range!
          spawnRing(sim, cx, cy, '#a3e635', 56, 0.45);
          spawnParticles(sim, cx, cy, '#f59e0b', 20, 260, 7);
          addShake(sim, 6.5, 0.16);
          gameAudio.playChiptuneExplosion();
          if (sim.hazards.length < 28) {
            sim.hazards.push({
              id: sim.idSeq++,
              kind: 'player_bio',
              x: cx,
              y: cy,
              vx: 0,
              vy: 0,
              radius: 64,
              ttl: 3.4,
              maxTtl: 3.4,
              seed: Math.random() * 10,
            });
          }
          for (let j = sim.minions.length - 1; j >= 0; j--) {
            const m = sim.minions[j];
            if (Math.hypot(m.x - cx, m.y - cy) < 110 + m.radius) {
              m.hp -= 54;
              m.hitFlash = 0.2;
              spawnText(sim, m.x, m.y - 22, '-54', '#f59e0b', 19);
              if (m.hp <= 0) {
                sim.minions.splice(j, 1);
                sim.score += m.spec.score;
                spawnFruit(sim, m.x, m.y, true, 'red');
                awardCoins(sim, getConfig('minionCoinReward'), m.x, m.y, '+1 COIN');
                spawnParticles(sim, m.x, m.y, m.spec.burstColor, 14, 210, 6);
              }
            }
          }
          if (sim.boss && sim.boss.transitionTimer <= 0) {
            if (Math.hypot(sim.boss.x - cx, sim.boss.y - cy) < 110 + sim.boss.radius * 0.85) {
              damageBoss(sim, 48, cx, cy, '#f59e0b');
              if (sim.projectiles.length === 0) break;
            }
          }
        } else if (!p.fromPlayer && p.explosive) {
          // Explosive fireball bursts into spark ring on detonation/wall!
          spawnRing(sim, cx, cy, '#f97316', 38, 0.4);
          spawnParticles(sim, cx, cy, '#fb923c', 12, 220, 6);
          if (sim.boss?.lifePhase === 2 && sim.hazards.length < 22) {
            sim.hazards.push({
              id: sim.idSeq++,
              kind: 'ember',
              x: clamp(cx, arena.left + 32, arena.right - 32),
              y: clamp(cy, arena.top + 32, arena.bottom - 32),
              vx: 0,
              vy: 0,
              radius: 28,
              ttl: 3.2,
              maxTtl: 3.2,
              seed: Math.random() * 10,
            });
          }
          for (let k = 0; k < 6; k++) {
            const a = (k * Math.PI * 2) / 6;
            sim.projectiles.push({
              id: sim.idSeq++,
              fromPlayer: false,
              style: 'flame_arc',
              x: cx,
              y: cy,
              vx: Math.cos(a) * 215,
              vy: Math.sin(a) * 215,
              angle: a,
              radius: 8,
              damage: 10,
              pierceLeft: 0,
              hitIds: new Set(),
              ttl: 0.9,
              bouncesLeft: 0,
              explosive: false,
              applyChill: false,
              spawnToxicOnEnd: false,
              anim: {currentAction: 'idle', currentFrame: 0, timer: 0},
            });
          }
          gameAudio.playChiptuneExplosion();
        } else if (!p.fromPlayer && p.spawnToxicOnEnd && sim.hazards.length < 16) {
          sim.hazards.push({
            id: sim.idSeq++,
            kind: 'toxic',
            x: clamp(p.x, arena.left + 40, arena.right - 40),
            y: clamp(p.y, arena.top + 40, arena.bottom - 40),
            vx: 0,
            vy: 0,
            radius: 44,
            ttl: 5.5,
            maxTtl: 5.5,
            seed: Math.random() * 10,
          });
        }
        sim.projectiles.splice(i, 1);
        continue;
      }

      if (p.fromPlayer) {
        let consumed = false;
        for (let j = sim.minions.length - 1; j >= 0; j--) {
          const m = sim.minions[j];
          if (p.hitIds.has(m.id)) continue;
          if (Math.hypot(p.x - m.x, p.y - m.y) < p.radius + m.radius) {
            m.hp -= p.damage;
            m.hitFlash = 0.16;
            p.hitIds.add(m.id);
            spawnParticles(sim, p.x, p.y, '#4ade80', 8, 165, 5);
            spawnText(
              sim,
              m.x + (Math.random() - 0.5) * 14,
              m.y - 22,
              `-${p.damage}`,
              sim.evoLevel >= 4 ? '#fde047' : '#86efac',
              19,
            );
            if (m.hp <= 0) {
              const spec = m.spec;
              sim.minions.splice(j, 1);
              sim.score += spec.score;
              spawnFruit(sim, m.x, m.y, true, 'red');
              // Reliably reward persistent Coin on every minion defeat!
              awardCoins(
                sim,
                getConfig('minionCoinReward'),
                m.x,
                m.y,
                '+1 COIN',
              );
              spawnParticles(sim, m.x, m.y, spec.burstColor, 16, 230, 7);
              addShake(sim, 4.5, 0.11);
              gameAudio.playChiptuneExplosion();
              gameAudio.playCoinPickup();
              sim.hudDirty = true;
            }
            if (p.pierceLeft > 0) {
              p.pierceLeft -= 1;
            } else {
              consumed = true;
              break;
            }
          }
        }
        if (!consumed && sim.boss && !p.hitIds.has(999999)) {
          const b = sim.boss;
          if (Math.hypot(p.x - b.x, p.y - b.y) < p.radius + b.radius * 0.85) {
            p.hitIds.add(999999);
            if (b.transitionTimer <= 0) {
              damageBoss(
                sim,
                p.damage,
                p.x,
                p.y,
                sim.evoLevel >= 5 ? '#22d3ee' : p.playerKind === 'acid_burst' ? '#f59e0b' : '#86efac',
              );
            } else {
              spawnText(sim, p.x, p.y - 22, 'INVULNERABLE!', '#fca5a5', 16);
            }
            consumed = true;
          }
        }
        // Acid Burst explosive splash detonation on impact!
        if (consumed && p.playerKind === 'acid_burst' && sim.projectiles.length > 0) {
          spawnRing(sim, p.x, p.y, '#a3e635', 56, 0.45);
          spawnParticles(sim, p.x, p.y, '#f59e0b', 20, 260, 7);
          addShake(sim, 7, 0.18);
          gameAudio.playChiptuneExplosion();
          if (sim.hazards.length < 28) {
            sim.hazards.push({
              id: sim.idSeq++,
              kind: 'player_bio',
              x: p.x,
              y: p.y,
              vx: 0,
              vy: 0,
              radius: 64,
              ttl: 3.4,
              maxTtl: 3.4,
              seed: Math.random() * 10,
            });
          }
          for (let j = sim.minions.length - 1; j >= 0; j--) {
            const m = sim.minions[j];
            if (p.hitIds.has(m.id)) continue;
            if (Math.hypot(m.x - p.x, m.y - p.y) < 110 + m.radius) {
              m.hp -= 54;
              m.hitFlash = 0.2;
              spawnText(sim, m.x, m.y - 22, '-54', '#f59e0b', 19);
              if (m.hp <= 0) {
                sim.minions.splice(j, 1);
                sim.score += m.spec.score;
                spawnFruit(sim, m.x, m.y, true, 'red');
                awardCoins(sim, getConfig('minionCoinReward'), m.x, m.y, '+1 COIN');
                spawnParticles(sim, m.x, m.y, m.spec.burstColor, 14, 210, 6);
              }
            }
          }
          if (sim.boss && sim.boss.transitionTimer <= 0 && !p.hitIds.has(999999)) {
            if (Math.hypot(sim.boss.x - p.x, sim.boss.y - p.y) < 110 + sim.boss.radius * 0.85) {
              damageBoss(sim, 48, p.x, p.y, '#f59e0b');
            }
          }
        }
        if (consumed) {
          if (sim.projectiles.length === 0) break;
          sim.projectiles.splice(i, 1);
        }
      } else {
        if (
          Math.hypot(p.x - sim.headX, p.y - sim.headY) <
          p.radius + evoMeta.headHalfWidth * 0.72
        ) {
          if (p.applyChill) {
            sim.chillTimer = 1.8;
            spawnText(sim, sim.headX, sim.headY - 30, 'CHILLED!', '#7dd3fc', 17);
          }
          if (p.spawnToxicOnEnd && sim.hazards.length < 16) {
            sim.hazards.push({
              id: sim.idSeq++,
              kind: 'toxic',
              x: p.x,
              y: p.y,
              vx: 0,
              vy: 0,
              radius: 40,
              ttl: 5.0,
              maxTtl: 5.0,
              seed: Math.random() * 10,
            });
          }
          sim.projectiles.splice(i, 1);
          applyDamage(sim, p.damage, '');
        }
      }
    }

    // Update particles & floating texts
    for (let i = sim.particles.length - 1; i >= 0; i--) {
      const pt = sim.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.94;
      pt.vy *= 0.94;
      pt.ttl -= dt;
      if (pt.ttl <= 0) sim.particles.splice(i, 1);
    }

    for (let i = sim.texts.length - 1; i >= 0; i--) {
      const tx = sim.texts[i];
      tx.y += tx.vy * dt;
      tx.vy *= 0.96;
      tx.ttl -= dt;
      if (tx.ttl <= 0) sim.texts.splice(i, 1);
    }

    sim.hudSyncTimer += dt;
    const syncRate = sim.fireCooldown > 0 ? 0.05 : 0.1;
    if (sim.hudDirty || sim.hudSyncTimer >= syncRate) {
      sim.hudDirty = false;
      sim.hudSyncTimer = 0;
      syncHudSnapshot(sim);
      if (Math.floor(sim.score) !== gameStateRef.current.score) {
        setGameState((prev) => ({
          ...prev,
          score: Math.floor(sim.score),
          level: sim.evoLevel,
        }));
      }
    }
  };

  // --- Main Render Function ---
  const draw = (ctx: CanvasRenderingContext2D) => {
    prepareCanvas(ctx, canvasWidth, canvasHeight);
    ctx.imageSmoothingEnabled = true;

    const sim = simRef.current;
    const renderers = renderersRef.current!;

    ctx.save();
    const canShake =
      gameStateRef.current.status === 'PLAYING' &&
      !isGameMenuOpenRef.current &&
      !isStoreOpenRef.current &&
      !isSettingsOpenRef.current &&
      !isPortraitMobileRef.current &&
      pendingBiomeIdRef.current === null &&
      sim.hp > 0 &&
      sim.shakeTimer > 0 &&
      sim.shakeMag > 0;
    if (canShake) {
      const sx = (Math.random() * 2 - 1) * sim.shakeMag;
      const sy = (Math.random() * 2 - 1) * sim.shakeMag;
      ctx.translate(sx, sy);
    }

    // 1. Rolled Biome Arena Background (16:9 edge-to-edge with thin borders & 4 open pathways!)
    const activeBiome = getBiomeById(sim.biomeId);
    drawBackground(
      ctx,
      assets[activeBiome.bgKey] ?? assets['arena_background'],
      canvasWidth,
      canvasHeight,
      activeBiome.fallbackColor,
      0,
      0,
    );

    // Subtle crisp biome-matched outer edge accent lines
    ctx.save();
    ctx.strokeStyle = activeBiome.dashColor;
    ctx.lineWidth = 2;
    ctx.setLineDash([14, 10]);
    ctx.strokeRect(
      arena.left,
      arena.top,
      arena.width,
      arena.height,
    );
    ctx.restore();

    // 1.5 Biome Hazard Zones (sticky honey, burning embers, toxic puddles, sand whirlwinds)
    for (const h of sim.hazards) {
      drawHazardZone(ctx, h, sim.ambientTime);
    }

    // 1.6 Expanding Shockwave & Frost Rings
    for (const r of sim.rings) {
      const alpha = clamp(1 - r.radius / Math.max(1, r.maxRadius), 0.12, 0.92);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(r.x, r.y, Math.max(0, r.radius), 0, Math.PI * 2);
      ctx.lineWidth = r.bandWidth * 1.1;
      ctx.strokeStyle =
        r.kind === 'frost'
          ? 'rgba(56, 189, 248, 0.55)'
          : r.kind === 'enrage'
            ? 'rgba(239, 68, 68, 0.72)'
            : 'rgba(245, 158, 11, 0.55)';
      ctx.stroke();
      ctx.lineWidth = 4;
      ctx.strokeStyle =
        r.kind === 'frost'
          ? '#e0f2fe'
          : r.kind === 'enrage'
            ? '#fca5a5'
            : '#fef08a';
      ctx.stroke();
      ctx.restore();
    }

    // 1.7 Golden Solar Beams (telegraph laser -> blazing beam burst)
    for (const bm of sim.beams) {
      ctx.save();
      ctx.translate(bm.x, bm.y);
      ctx.rotate(bm.angle);
      if (bm.telegraph > 0) {
        const p = 1 - bm.telegraph / Math.max(0.01, bm.maxTelegraph);
        ctx.strokeStyle = `rgba(254, 240, 138, ${0.45 + p * 0.45})`;
        ctx.lineWidth = 4 + p * 5;
        ctx.setLineDash([18, 10]);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(bm.length, 0);
        ctx.stroke();
      } else {
        const fade = clamp(bm.active / Math.max(0.01, bm.maxActive), 0, 1);
        ctx.strokeStyle = `rgba(245, 158, 11, ${0.72 * fade})`;
        ctx.lineWidth = bm.width * 1.45;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(bm.length, 0);
        ctx.stroke();
        ctx.strokeStyle = `rgba(254, 249, 195, ${0.95 * fade})`;
        ctx.lineWidth = bm.width * 0.62;
        ctx.stroke();
      }
      ctx.restore();
    }

    // 2. Spawn Telegraphs (crisp ground ripples)
    for (const t of sim.telegraphs) {
      const progress = 1 - t.timer / Math.max(0.01, t.duration);
      const r = Math.max(0, 10 + progress * 30);
      ctx.save();
      ctx.beginPath();
      ctx.arc(t.x, t.y, r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
      ctx.fill();
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = t.spec.burstColor;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(t.x, t.y, Math.max(0, 34 * (1 - progress * 0.45)), 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }

    // 3. Dash / Leap / Roll Telegraph Lines
    for (const m of sim.minions) {
      if (m.state === 'telegraph') {
        ctx.save();
        ctx.strokeStyle = 'rgba(239, 68, 68, 0.78)';
        ctx.lineWidth = 4;
        ctx.setLineDash([12, 8]);
        ctx.beginPath();
        ctx.moveTo(m.x, m.y);
        ctx.lineTo(m.x + m.dashDirX * 190, m.y + m.dashDirY * 190);
        ctx.stroke();
        ctx.restore();
      }
    }
    if (sim.boss && sim.boss.phase === 'telegraph_charge') {
      const b = sim.boss;
      ctx.save();
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.65)';
      ctx.lineWidth = 20;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(b.x, b.y);
      ctx.lineTo(b.x + b.chargeDirX * 520, b.y + b.chargeDirY * 520);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(254, 226, 226, 0.85)';
      ctx.lineWidth = 5;
      ctx.setLineDash([18, 12]);
      ctx.beginPath();
      ctx.moveTo(b.x, b.y);
      ctx.lineTo(b.x + b.chargeDirX * 520, b.y + b.chargeDirY * 520);
      ctx.stroke();
      ctx.restore();
    }
    if (sim.boss && sim.boss.phase === 'slam') {
      const b = sim.boss;
      const slamProg = clamp(1 - b.phaseTimer / 0.55, 0, 1);
      const landX = clamp(
        b.x + b.chargeDirX * 360 * Math.max(0, b.phaseTimer),
        arena.left + b.radius + 10,
        arena.right - b.radius - 10,
      );
      const landY = clamp(
        b.y + b.chargeDirY * 360 * Math.max(0, b.phaseTimer),
        arena.top + b.radius + 10,
        arena.bottom - b.radius - 10,
      );
      ctx.save();
      ctx.strokeStyle = 'rgba(163, 230, 53, 0.85)';
      ctx.fillStyle = 'rgba(163, 230, 53, 0.16)';
      ctx.lineWidth = 4;
      ctx.setLineDash([10, 8]);
      ctx.beginPath();
      ctx.arc(landX, landY, Math.max(0, 62 * (0.65 + slamProg * 0.35)), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 4. Fruits (Red Apple, Heal Fruit, Shield Fruit)
    const fruitSize = getConfig('assetFruitSize');
    const specialSize = getConfig('assetSpecialFruitSize');
    for (const f of sim.fruits) {
      const bob = Math.sin(sim.ambientTime * 4.5 + f.id) * 3.5;
      const pop = Math.min(1, f.age * 5.2);
      const isSpecial = f.kind !== 'red';
      const baseSz = isSpecial ? specialSize : fruitSize;
      const aspect =
        f.kind === 'heal'
          ? 1.065
          : f.kind === 'shield'
            ? 1.057
            : 0.926;
      const drawW = baseSz * aspect * pop * (f.bonus ? 1.12 : 1.0);
      const drawH = baseSz * pop * (f.bonus ? 1.12 : 1.0);

      ctx.save();
      ctx.fillStyle = 'rgba(18, 38, 26, 0.24)';
      ctx.beginPath();
      ctx.ellipse(
        f.x,
        f.y + 15,
        Math.max(0, 12 * pop),
        Math.max(0, 5 * pop),
        0,
        0,
        Math.PI * 2,
      );
      ctx.fill();

      if (f.kind === 'heal') {
        // Pulsing emerald healing aura
        const pulse = 0.72 + Math.sin(sim.ambientTime * 6.5 + f.id) * 0.28;
        ctx.beginPath();
        ctx.arc(f.x, f.y + bob, Math.max(0, 24 * pop * pulse), 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(74, 222, 128, 0.28)';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = 'rgba(134, 239, 172, 0.75)';
        ctx.stroke();
        // Tiny floating emerald sparkles
        for (let s = 0; s < 3; s++) {
          const sa = sim.ambientTime * 2.5 + f.id + (s * Math.PI * 2) / 3;
          ctx.fillStyle = '#dcfce7';
          ctx.beginPath();
          ctx.arc(
            f.x + Math.cos(sa) * 23,
            f.y + bob + Math.sin(sa) * 18,
            2.1,
            0,
            Math.PI * 2,
          );
          ctx.fill();
        }
      } else if (f.kind === 'shield') {
        // Translucent hexagonal cyan aura
        const pulse = 0.76 + Math.sin(sim.ambientTime * 5.8 + f.id) * 0.24;
        ctx.save();
        ctx.translate(f.x, f.y + bob);
        ctx.rotate(sim.ambientTime * 0.55 + f.id);
        const hr = 24 * pop * pulse;
        ctx.beginPath();
        for (let h = 0; h < 6; h++) {
          const ha = (h * Math.PI) / 3;
          const hx = Math.cos(ha) * hr;
          const hy = Math.sin(ha) * hr;
          if (h === 0) ctx.moveTo(hx, hy);
          else ctx.lineTo(hx, hy);
        }
        ctx.closePath();
        ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = 'rgba(125, 211, 252, 0.8)';
        ctx.stroke();
        ctx.restore();
      } else if (f.bonus) {
        ctx.beginPath();
        ctx.arc(f.x, f.y + bob, Math.max(0, 22), 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(253, 224, 71, 0.34)';
        ctx.fill();
      }

      const fRenderer =
        f.kind === 'heal'
          ? renderers.healFruit
          : f.kind === 'shield'
            ? renderers.shieldFruit
            : renderers.fruit;
      fRenderer.draw(
        ctx,
        f.anim,
        f.x - drawW / 2,
        f.y + bob - drawH / 2,
        drawW,
        drawH,
        assets,
      );
      ctx.restore();
    }

    // 4.8 Dash translucent afterimage ghosts + subtle speed lines
    if (sim.dashGhosts.length > 0) {
      for (const g of sim.dashGhosts) {
        const a = clamp(g.ttl / g.maxTtl, 0, 1) * 0.45;
        ctx.save();
        ctx.globalAlpha = a;
        ctx.translate(g.x, g.y);
        ctx.rotate(g.angle);
        ctx.fillStyle = g.color;
        ctx.beginPath();
        ctx.ellipse(-6, 0, 22, 13, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
    if (sim.dashTimer > 0) {
      ctx.save();
      ctx.strokeStyle =
        sim.evoLevel >= 5
          ? 'rgba(34, 211, 238, 0.55)'
          : 'rgba(254, 240, 138, 0.55)';
      ctx.lineWidth = 2.5;
      for (let s = 0; s < 5; s++) {
        const off = (s - 2) * 14;
        const px = -sim.dashDirY * off;
        const py = sim.dashDirX * off;
        ctx.beginPath();
        ctx.moveTo(sim.headX + px - sim.dashDirX * 18, sim.headY + py - sim.dashDirY * 18);
        ctx.lineTo(sim.headX + px - sim.dashDirX * 72, sim.headY + py - sim.dashDirY * 72);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 5. UNIFIED SEAMLESS 2D CARTOON-VECTOR SNAKE (head + hood + scales + veins + tongue + tail!)
    const evoMeta = EVO_META[sim.evoLevel - 1];
    const blinkSkip =
      sim.invulnTimer > 0 &&
      sim.dashTimer <= 0 &&
      gameStateRef.current.status === 'PLAYING' &&
      Math.floor(sim.invulnTimer * 18) % 2 === 0;
    if (!blinkSkip) {
      drawVectorSnake(ctx, sim, evoMeta);
    }

    // 6. Minions (Roll 1 spritesheets + Rolls 2-6 animated cartoon-vector minions!)
    for (const m of sim.minions) {
      const spec = m.spec;
      if (spec.usesSprite) {
        const isBeetle = spec.kind === 'spore_beetle';
        const baseH = isBeetle ? 44 : 40;
        const ratio = isBeetle ? 1.118 : 1.497;
        const drawW = baseH * ratio;
        const renderer = isBeetle ? renderers.beetle : renderers.wasp;
        ctx.save();
        ctx.fillStyle = 'rgba(15, 38, 28, 0.25)';
        ctx.beginPath();
        ctx.ellipse(m.x, m.y + 16, 16, 6.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.translate(m.x, m.y);
        if (m.hitFlash > 0) ctx.filter = 'brightness(2.1)';
        renderer.draw(
          ctx,
          m.anim,
          -drawW / 2,
          -baseH / 2,
          drawW,
          baseH,
          assets,
          m.facingLeft,
        );
        ctx.filter = 'none';
        ctx.restore();
      } else {
        drawVectorMinion(
          ctx,
          spec.kind,
          m.x,
          m.y,
          m.angle,
          sim.ambientTime,
          m.state,
          m.hitFlash > 0,
          m.seed,
        );
      }

      if (m.hp < m.maxHp) {
        const bw = 36;
        const pct = clamp(m.hp / m.maxHp, 0, 1);
        ctx.fillStyle = 'rgba(0,0,0,0.65)';
        ctx.fillRect(m.x - bw / 2, m.y - 28, bw, 5);
        ctx.fillStyle = '#f87171';
        ctx.fillRect(m.x - bw / 2 + 1, m.y - 27, (bw - 2) * pct, 3);
      }
    }

    // 7. Boss Entity (top-down rotate vs upright horizontal flip per asset inspection!)
    if (sim.boss) {
      const b = sim.boss;
      const bv = getBiomeById(b.biomeId).boss;
      const bRenderer = renderers.bosses[bv.id];
      const drawH = bv.drawHeight;
      const drawW = drawH * bv.aspectRatio;
      ctx.save();
      if (b.lifePhase === 2) {
        // Enraged Phase 2 glowing crimson aura!
        const pulse = Math.sin(sim.ambientTime * 11) * 7;
        ctx.fillStyle = 'rgba(239, 68, 68, 0.34)';
        ctx.beginPath();
        ctx.arc(b.x, b.y, Math.max(0, b.radius + 24 + pulse), 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(252, 165, 165, 0.72)';
        ctx.lineWidth = 3.5;
        ctx.stroke();
      } else {
        ctx.fillStyle = bv.glow;
        ctx.beginPath();
        ctx.arc(
          b.x,
          b.y,
          Math.max(0, b.radius + 12 + Math.sin(sim.ambientTime * 6) * 5),
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }
      const slamArc =
        b.phase === 'slam'
          ? Math.sin(clamp(1 - b.phaseTimer / 0.55, 0, 1) * Math.PI)
          : 0;
      const slamScale = 1 + slamArc * 0.28;
      ctx.translate(b.x, b.y - slamArc * 44);
      ctx.scale(slamScale, slamScale);
      if (b.hitFlash > 0) ctx.filter = 'brightness(2.2)';
      if (bv.rotateMode === 'topdown') {
        ctx.rotate(b.angle);
        bRenderer.draw(ctx, b.anim, -drawW / 2, -drawH / 2, drawW, drawH, assets);
      } else {
        // Upright side/3-4 bosses flip horizontally instead of rotating upside down
        ctx.rotate(Math.sin(sim.ambientTime * 5) * 0.045);
        bRenderer.draw(
          ctx,
          b.anim,
          -drawW / 2,
          -drawH / 2,
          drawW,
          drawH,
          assets,
          b.facingLeft,
        );
      }
      ctx.filter = 'none';
      ctx.restore();
    }

    // 8. Projectiles (Venom Bolt + Enemy Orbs / Stingers / Fireballs / Frost / Poison Blobs)
    const venomL = getConfig('assetVenomLength');
    const venomH = getConfig('assetVenomHeight');
    const orbSize = getConfig('assetOrbSize');
    for (const p of sim.projectiles) {
      ctx.save();
      ctx.translate(p.x, p.y);
      if (p.fromPlayer) {
        ctx.rotate(p.angle);
        if (p.playerKind === 'acid_burst') {
          const wob = 1 + Math.sin(sim.ambientTime * 18) * 0.12;
          ctx.fillStyle = 'rgba(163, 230, 53, 0.35)';
          ctx.beginPath();
          ctx.arc(0, 0, Math.max(0, p.radius * 1.45 * wob), 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#f59e0b';
          ctx.strokeStyle = '#451a03';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, 0, Math.max(0, p.radius * 0.9), 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#bef264';
          ctx.beginPath();
          ctx.arc(3, -3, Math.max(0, p.radius * 0.42), 0, Math.PI * 2);
          ctx.fill();
        } else {
          const s = Math.max(0.76, p.radius / 13);
          ctx.save();
          ctx.globalAlpha = p.playerKind === 'plasma' || p.playerKind === 'bio_bolt' ? 0.45 : 0.28;
          ctx.fillStyle =
            p.playerKind === 'plasma' || p.playerKind === 'bio_bolt'
              ? '#22d3ee'
              : sim.evoLevel === 4
                ? '#f59e0b'
                : '#4ade80';
          ctx.beginPath();
          ctx.ellipse(
            0,
            0,
            Math.max(0, venomL * s * 0.46),
            Math.max(0, venomH * s * 0.48),
            0,
            0,
            Math.PI * 2,
          );
          ctx.fill();
          ctx.restore();
          renderers.venomBolt.draw(
            ctx,
            p.anim,
            (-venomL * s) / 2,
            (-venomH * s) / 2,
            venomL * s,
            venomH * s,
            assets,
          );
        }
      } else if (p.style === 'orb') {
        renderers.enemyOrb.draw(
          ctx,
          p.anim,
          -orbSize / 2,
          -orbSize / 2,
          orbSize,
          orbSize,
          assets,
        );
      } else {
        ctx.rotate(p.angle);
        drawEnemyProjectileVector(ctx, p.style, p.radius, sim.ambientTime);
      }
      ctx.restore();
    }

    // 9. Coin conversion popups
    const coinSz = getConfig('assetCoinSize');
    for (const c of sim.coinsVfx) {
      const alpha = clamp(c.ttl / c.maxTtl, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha;
      renderers.coin.draw(
        ctx,
        c.anim,
        c.x - coinSz / 2,
        c.y - coinSz / 2,
        coinSz,
        coinSz,
        assets,
      );
      ctx.restore();
    }

    // 10. Particles
    for (const pt of sim.particles) {
      const alpha = clamp(pt.ttl / pt.maxTtl, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha;
      if (pt.shape === 'ring') {
        const radius = Math.max(0, pt.size * (1 + (1 - alpha) * 1.9));
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, radius, 0, Math.PI * 2);
        ctx.strokeStyle = pt.color;
        ctx.lineWidth = Math.max(1, 5.5 * alpha);
        ctx.stroke();
      } else {
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, Math.max(0, pt.size * alpha), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 11. Floating Combat, Heal, Shield & Coin Texts
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const tx of sim.texts) {
      const alpha = clamp(tx.ttl / tx.maxTtl, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `700 ${tx.size}px Fredoka, Nunito, system-ui, sans-serif`;
      ctx.lineWidth = 4.5;
      ctx.strokeStyle = '#0b1810';
      ctx.strokeText(tx.text, tx.x, tx.y);
      ctx.fillStyle = tx.color;
      ctx.fillText(tx.text, tx.x, tx.y);
      ctx.restore();
    }

    // 12. Celebratory Evolution Unlock Banner (Stages 2-5)
    if (sim.unlockBannerTimer > 0 && sim.unlockBannerText) {
      const alpha = Math.min(1, sim.unlockBannerTimer * 1.5);
      const pulse = 1 + Math.sin(sim.ambientTime * 10) * 0.025;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(canvasWidth / 2, arena.top + 52);
      ctx.scale(pulse, pulse);
      const bw = 620;
      const bh = 54;
      ctx.fillStyle = 'rgba(13, 30, 20, 0.95)';
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') {
        ctx.roundRect(-bw / 2, -bh / 2, bw, bh, 14);
      } else {
        ctx.rect(-bw / 2, -bh / 2, bw, bh);
      }
      ctx.fill();
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#4ade80';
      ctx.stroke();
      ctx.font = '700 21px Fredoka, Nunito, sans-serif';
      ctx.fillStyle = '#fef08a';
      ctx.fillText(sim.unlockBannerText, 0, 1, bw - 28);
      ctx.restore();
    }

    // 12.5 Dramatic PHASE 2: ENRAGED! Alert Banner
    if (sim.phase2BannerTimer > 0) {
      const alpha = Math.min(1, sim.phase2BannerTimer * 1.6);
      const pulse = 1 + Math.sin(sim.ambientTime * 16) * 0.04;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(canvasWidth / 2, arena.top + 118);
      ctx.scale(pulse, pulse);
      const bw = 460;
      const bh = 62;
      ctx.fillStyle = 'rgba(69, 10, 10, 0.96)';
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') {
        ctx.roundRect(-bw / 2, -bh / 2, bw, bh, 16);
      } else {
        ctx.rect(-bw / 2, -bh / 2, bw, bh);
      }
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#ef4444';
      ctx.stroke();
      ctx.font = '900 28px Fredoka, Nunito, sans-serif';
      ctx.fillStyle = '#fef08a';
      ctx.fillText('PHASE 2: ENRAGED!', 0, 2, bw - 28);
      ctx.restore();
    }

    // 13. Low HP Edge Vignette
    if (gameStateRef.current.status === 'PLAYING' && sim.hp / sim.maxHp < 0.35) {
      const pulse = 0.16 + Math.sin(sim.ambientTime * 7) * 0.1;
      const grad = ctx.createRadialGradient(
        canvasWidth / 2,
        canvasHeight / 2,
        canvasHeight * 0.3,
        canvasWidth / 2,
        canvasHeight / 2,
        canvasWidth * 0.6,
      );
      grad.addColorStop(0, 'rgba(220, 38, 38, 0)');
      grad.addColorStop(1, `rgba(220, 38, 38, ${pulse})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, canvasWidth, canvasHeight);
    }

    ctx.restore();
  };

  // --- Ref-cached Game Loop ---
  const updateRef = useRef(update);
  const drawRef = useRef(draw);
  updateRef.current = update;
  drawRef.current = draw;

  useEffect(() => {
    if (!isPageVisible) return;
    stepperRef.current = createFixedStepper(
      getConfig('stepMs'),
      getConfig('maxSubSteps'),
    );
    let raf = 0;
    const loop = (time: number) => {
      stepperRef.current?.(time, (dt) => updateRef.current(dt));
      const ctx = canvasRef.current?.getContext('2d');
      if (ctx) drawRef.current(ctx);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [assetsReady, isPageVisible]);

  // --- Audio Track Selection ---
  const isBossPhase =
    hud.bossActive || hud.bossWarning || hud.evoLevel >= maxEvoLevel;
  const activeBgmUrl = isBossPhase ? BGM_BOSS_URL : BGM_SANCTUARY_URL;
  const isMusicPlaying =
    gameState.status === 'PLAYING' &&
    !isGameMenuOpen &&
    !isStoreOpen &&
    !isSettingsOpen &&
    !isPortraitMobile &&
    pendingBiomeId === null;

  const hpPct = clamp((hud.hp / Math.max(1, hud.maxHp)) * 100, 0, 100);
  const shieldPct = clamp((hud.shield / Math.max(1, hud.maxShield)) * 100, 0, 100);
  const fruitPct = clamp(
    (hud.fruitsInCycle / Math.max(1, fruitsPerEvo)) * 100,
    0,
    100,
  );
  const bossHpPct = clamp(
    (hud.bossHp / Math.max(1, hud.bossMaxHp)) * 100,
    0,
    100,
  );
  const currentEvoMeta = EVO_META[hud.evoLevel - 1];
  const specialUnlocked = hud.evoLevel >= 2;
  const ringCircumference = 2 * Math.PI * 27;
  const ringOffset = ringCircumference * (1 - hud.attackReadyPct);
  const specialRingOffset = ringCircumference * (1 - hud.specialReadyPct);
  const dashRingOffset = ringCircumference * (1 - hud.dashReadyPct);
  const shieldRingOffset = ringCircumference * (1 - shieldPct / 100);
  const keyPrimary = formatKeyCode(keybindings.primary);
  const keySpecial = formatKeyCode(keybindings.special);
  const keyDash = formatKeyCode(keybindings.dash);
  const showActiveControls =
    gameState.status === 'PLAYING' &&
    !isGameMenuOpen &&
    !isStoreOpen &&
    !isSettingsOpen &&
    !isPortraitMobile &&
    pendingBiomeId === null;

  return (
    <div
      className="fixed inset-0 overflow-hidden touch-none flex flex-col bg-[#0e1b13] text-[#f8f5e8]"
      style={{fontFamily: "'Nunito', system-ui, sans-serif"}}>
      {!assetsReady && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#0e1b13] gap-3">
          <EvosnakeLogo />
          <div className="w-10 h-10 rounded-full border-4 border-[#f59e0b] border-t-transparent animate-spin" />
          <div
            className="text-base font-bold tracking-wider text-[#bbf7d0]"
            style={{fontFamily: "'Fredoka', 'Nunito', sans-serif"}}>
            Loading EVOSNAKE...
          </div>
        </div>
      )}

      <BackgroundMusic
        url={activeBgmUrl}
        isPlaying={isMusicPlaying}
        isMuted={musicMuted}
        volume={musicVolume}
      />

      {/* COMPACT EDGE-ALIGNED EVOSNAKE HUD HEADER (<=1 row landscape, <=2 rows portrait, 0px overflow at 360px) */}
      <header className="w-full max-w-full overflow-x-hidden flex flex-wrap items-center justify-between gap-x-1.5 gap-y-1 px-2 sm:px-3 py-1 bg-[#102117]/95 border-b-2 border-[#f59e0b]/55 z-20 shrink-0 shadow-md">
        {/* TOP LEFT: SCORE, COINS, STREAK + Settings, Store, Pause */}
        <div className="flex flex-wrap items-center gap-x-1 gap-y-1 min-w-0">
          <div className="flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-[#173021] border border-[#f59e0b]/60 whitespace-nowrap">
            <Trophy size={11} className="text-[#fbbf24] shrink-0" />
            <span className="text-[10px] font-bold text-[#fde68a] max-[520px]:hidden">
              SCORE
            </span>
            <span className="text-[10px] sm:text-xs font-black tabular-nums text-[#f8f5e8]">
              {hud.score}
            </span>
          </div>

          <div className="flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-[#173021] border border-[#fbbf24]/70 whitespace-nowrap shadow-sm">
            <Coins size={11} className="text-[#fbbf24] shrink-0" />
            <span className="text-[10px] sm:text-xs font-black tabular-nums text-[#fef08a]">
              {totalCoins}
            </span>
          </div>

          <div className="flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-[#2a1508] border border-orange-400/70 whitespace-nowrap max-[400px]:hidden">
            <Flame size={11} className="text-orange-400 shrink-0" />
            <span className="text-[10px] font-black tabular-nums text-orange-200">
              {winStreak}
            </span>
          </div>

          {!hideHudSettings && (
            <button
              type="button"
              onClick={(e) => {
                (e.currentTarget as HTMLButtonElement).blur();
                setIsStoreOpen(false);
                toggleSettings();
              }}
              aria-label="Settings"
              aria-pressed={isSettingsOpen}
              title="Settings"
              className={`flex items-center justify-center p-1 rounded-md border transition-colors shrink-0 cursor-pointer ${
                isSettingsOpen
                  ? 'bg-[#f59e0b] border-[#fef08a] text-[#170e04]'
                  : 'bg-[#173021] border-[#f59e0b]/55 text-[#fde68a] hover:bg-[#224430]'
              }`}>
              <Settings size={12} />
            </button>
          )}

          {gameState.status === 'PLAYING' && (
            <button
              type="button"
              onClick={(e) => {
                (e.currentTarget as HTMLButtonElement).blur();
                setIsSettingsOpen(false);
                setIsStoreOpen((prev) => !prev);
                gameAudio.playCrispClick();
              }}
              className="relative flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-gradient-to-b from-[#fbbf24] to-[#ea580c] text-[#170e04] font-black text-[10px] sm:text-xs hover:brightness-110 border border-[#fef08a] transition-all shrink-0 shadow cursor-pointer">
              <Store size={11} />
              <span className="max-[480px]:hidden">Shop</span>
              {hud.canAffordAny && (
                <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-emerald-400 border border-[#0e1b13] animate-pulse" />
              )}
            </button>
          )}

          {gameState.status === 'PLAYING' && (
            <button
              type="button"
              onClick={(e) => {
                (e.currentTarget as HTMLButtonElement).blur();
                setIsStoreOpen(false);
                setIsSettingsOpen(false);
                setIsGameMenuOpen((prev) => !prev);
                gameAudio.playCrispClick();
              }}
              aria-label="Pause Menu"
              className="flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-[#173021] border border-[#f59e0b]/60 text-[#f8f5e8] font-bold text-[10px] sm:text-xs hover:bg-[#224430] transition-colors shrink-0 cursor-pointer">
              <Pause size={11} />
              <span className="max-[560px]:hidden">Menu</span>
            </button>
          )}
        </div>

        {/* TOP CENTER: EVOSNAKE Logo + Compact EVO STAGE X / 5 Progress Bar */}
        <div className="flex flex-col items-center justify-center min-w-0 shrink-0 mx-auto max-[580px]:order-3 max-[580px]:w-full">
          <EvosnakeLogo compact />
          <div className="flex flex-wrap items-center justify-center gap-1.5 mt-0.5 whitespace-nowrap min-w-0">
            <span
              className="text-[9px] sm:text-[10px] font-bold tracking-wide text-[#fef08a]"
              style={{fontFamily: "'Fredoka', 'Nunito', sans-serif"}}>
              EVO STAGE {hud.evoLevel}/5
            </span>
            <span className="text-[9px] font-bold text-[#86efac] max-[780px]:hidden">
              · {currentEvoMeta.name}
            </span>
            <div className="w-16 sm:w-24 h-2 bg-[#0a160f] rounded-full overflow-hidden border border-[#22c55e]/60">
              <div
                className="h-full bg-gradient-to-r from-[#22c55e] via-[#84cc16] to-[#f59e0b] transition-all duration-150"
                style={{width: `${fruitPct}%`}}
              />
            </div>
            <span className="text-[9px] sm:text-[10px] font-extrabold tabular-nums text-[#dcfce7]">
              {hud.fruitsInCycle}/{fruitsPerEvo}
            </span>
          </div>
        </div>

        {/* TOP RIGHT: Red Health Bar, Blue Shield Bar & Mute Toggle */}
        <div className="flex flex-wrap items-center justify-end gap-x-1 gap-y-1 min-w-0 shrink-0">
          <div className="flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-[#261215] border border-red-500/70 whitespace-nowrap">
            <Heart size={11} className="text-red-500 shrink-0 fill-red-500" />
            <div className="w-12 sm:w-16 h-2.5 bg-[#12080a] rounded-full overflow-hidden border border-red-900">
              <div
                className="h-full bg-gradient-to-r from-red-600 to-rose-400 transition-all duration-150"
                style={{width: `${hpPct}%`}}
              />
            </div>
            <span className="text-[10px] sm:text-xs font-extrabold tabular-nums text-[#fee2e2]">
              {hud.hp}/{hud.maxHp}
            </span>
          </div>

          <div
            className={`flex items-center gap-1 px-1.5 py-0.5 rounded-md border whitespace-nowrap transition-colors ${
              hud.shield > 0
                ? 'bg-[#0e2638] border-sky-400/80'
                : 'bg-[#132029] border-sky-800/60 opacity-80'
            }`}>
            <Shield
              size={11}
              className={`shrink-0 ${
                hud.shield > 0
                  ? 'text-sky-300 fill-sky-400/40'
                  : 'text-sky-600'
              }`}
            />
            <div className="w-10 sm:w-14 h-2.5 bg-[#08131c] rounded-full overflow-hidden border border-sky-900">
              <div
                className="h-full bg-gradient-to-r from-sky-500 to-cyan-300 transition-all duration-150"
                style={{width: `${shieldPct}%`}}
              />
            </div>
            <span className="text-[10px] sm:text-xs font-extrabold tabular-nums text-sky-200 max-[400px]:hidden">
              {hud.shield}
            </span>
          </div>

          <button
            type="button"
            onClick={(e) => {
              (e.currentTarget as HTMLButtonElement).blur();
              const next = !sfxMuted;
              setSfxMuted(next);
              setMusicMuted(next);
            }}
            aria-label={sfxMuted ? 'Unmute Audio' : 'Mute Audio'}
            className="flex items-center justify-center p-1 rounded-md bg-[#173021] border border-[#22c55e]/50 text-[#dcfce7] hover:bg-[#1f422d] transition-colors shrink-0 cursor-pointer max-[400px]:hidden">
            {sfxMuted ? <VolumeX size={12} /> : <Volume2 size={12} />}
          </button>

          {gameState.status !== 'PLAYING' && !hideHudSettings && (
            <button
              type="button"
              onClick={() => toggleSettings()}
              aria-label="Settings Menu"
              aria-pressed={isSettingsOpen}
              className="flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-[#173021] border border-[#f59e0b]/60 text-[#f8f5e8] font-bold text-[10px] sm:text-xs hover:bg-[#224430] transition-colors shrink-0 cursor-pointer">
              <Menu size={12} />
            </button>
          )}
        </div>
      </header>

      {/* Canvas Container */}
      <div className="flex-1 w-full min-h-0 relative flex items-center justify-center bg-[#0d1911]">
        {/* Boss Warning / Boss HP Bar */}
        {gameState.status === 'PLAYING' && hud.bossWarning && (
          <div className="pointer-events-none absolute top-2 inset-x-0 flex justify-center z-10 px-4">
            <div
              className="bg-[#2a1206]/95 border-2 border-[#f59e0b] text-[#fef08a] px-4 py-1 rounded-full font-bold text-sm sm:text-base tracking-wide shadow-xl animate-pulse"
              style={{fontFamily: "'Fredoka', 'Nunito', sans-serif"}}>
              BOSS INCOMING: {hud.bossName.toUpperCase()}!
            </div>
          </div>
        )}

        {/* TWO-LIFE BOSS HEALTH BAR UI (Top Center beneath EVOSNAKE/Evo Bar!) */}
        {gameState.status === 'PLAYING' && hud.bossActive && (
          <div className="pointer-events-none absolute top-2 inset-x-0 flex justify-center z-10 px-3">
            <div
              className={`w-full max-w-lg rounded-xl px-3 py-1.5 shadow-2xl border-2 transition-colors ${
                hud.bossLifePhase === 2
                  ? 'bg-[#2a0a0d]/95 border-red-500'
                  : 'bg-[#0f1d16]/95 border-[#f59e0b]'
              }`}>
              <div className="flex justify-between items-center text-[11px] sm:text-xs font-bold mb-1 gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    className="text-[#fef08a] tracking-wide truncate"
                    style={{fontFamily: "'Fredoka', 'Nunito', sans-serif"}}>
                    {hud.bossName}
                  </span>
                  <span
                    className="px-1.5 py-0.5 rounded-full text-[9px] font-black border shrink-0"
                    style={{
                      backgroundColor: hud.diffBadgeBg,
                      borderColor: hud.diffBorder,
                      color: hud.diffColor,
                    }}>
                    {hud.diffLabel}
                  </span>
                  {hud.bossLifePhase === 2 && (
                    <span className="px-1.5 py-0.5 rounded-full text-[9px] font-black bg-red-600 text-yellow-200 border border-red-300 animate-pulse shrink-0">
                      ENRAGED!
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {/* Two crisp skull icons + x2/x1 badge */}
                  <span className="flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-black/50 border border-white/15 text-[10px] font-black text-white">
                    <Skull
                      size={11}
                      className={
                        hud.bossLivesLeft >= 2
                          ? 'text-amber-300'
                          : 'text-slate-600'
                      }
                    />
                    <Skull
                      size={11}
                      className={
                        hud.bossLivesLeft >= 1
                          ? hud.bossLifePhase === 2
                            ? 'text-red-400 animate-pulse'
                            : 'text-amber-300'
                          : 'text-slate-600'
                      }
                    />
                    <span className="ml-0.5 text-[#fef08a]">
                      x{hud.bossLivesLeft}
                    </span>
                  </span>
                  <span className="text-white/90 tabular-nums">
                    {hud.bossHp}/{hud.bossMaxHp}
                  </span>
                </div>
              </div>
              <div className="w-full h-3 bg-[#1a1113] rounded-full overflow-hidden border border-white/20">
                <div
                  className={`h-full bg-gradient-to-r ${hud.bossBarGradient} transition-all duration-100`}
                  style={{width: `${bossHpPct}%`}}
                />
              </div>
            </div>
          </div>
        )}

        <canvas
          ref={canvasRef}
          width={canvasWidth}
          height={canvasHeight}
          onPointerDown={(e) => {
            if (e.pointerType === 'mouse' && e.button === 0 && showActiveControls) {
              fireVenomBolt();
            }
          }}
          style={{
            aspectRatio: `${canvasWidth} / ${canvasHeight}`,
            width: `min(100%, calc(100vh * ${canvasWidth} / ${canvasHeight}))`,
          }}
          className="h-auto max-w-full max-h-full block select-none"
        />

        {/* MOBILE TOUCH CONTROLS (Virtual Joystick OR Direct Touch + 3 compact right-thumb TapButtons!) */}
        {showTouchControls && showActiveControls && (
          <div className="absolute inset-0 z-30 pointer-events-none">
            {mobileControlMode === 'joystick' && (
              <FloatingStick
                touch={touchRef}
                radius={56}
                axis="xy"
                className="left-8 w-[calc(50%-40px)] max-w-[200px] h-[45%] max-h-[190px] min-h-[120px]"
                style={{
                  bottom: 'calc(28px + env(safe-area-inset-bottom, 0px))',
                }}
              />
            )}
            <div
              className="absolute right-8 flex flex-wrap justify-end items-end gap-2.5 max-w-[calc(50%-40px)]"
              style={{
                bottom: 'calc(28px + env(safe-area-inset-bottom, 0px))',
              }}>
              <TapButton
                touch={touchRef}
                name="dash"
                onPress={triggerDash}
                className="relative w-14 h-14 min-w-[48px] min-h-[48px] rounded-full bg-[#13293d]/88 border-2 border-cyan-300 text-cyan-100 flex flex-col items-center justify-center shadow-xl">
                <svg
                  viewBox="0 0 64 64"
                  className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none">
                  <circle
                    cx="32"
                    cy="32"
                    r="27"
                    fill="none"
                    stroke="rgba(34,211,238,0.22)"
                    strokeWidth="4.5"
                  />
                  <circle
                    cx="32"
                    cy="32"
                    r="27"
                    fill="none"
                    stroke={hud.dashReadyPct >= 0.99 ? '#22d3ee' : '#64748b'}
                    strokeWidth="4.5"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={dashRingOffset}
                    strokeLinecap="round"
                  />
                </svg>
                <Wind size={18} className="text-cyan-200" />
                <span className="text-[8px] font-black leading-none mt-0.5 tabular-nums">
                  {hud.dashCdSec > 0.05 ? `${hud.dashCdSec.toFixed(1)}s` : 'DASH'}
                </span>
              </TapButton>

              <TapButton
                touch={touchRef}
                name="special"
                onPress={fireSpecialAttack}
                className={`relative w-14 h-14 min-w-[48px] min-h-[48px] rounded-full border-2 flex flex-col items-center justify-center shadow-xl ${
                  specialUnlocked
                    ? 'bg-[#2a1d06]/90 border-amber-400 text-amber-100'
                    : 'bg-[#1a1c1a]/80 border-slate-500 text-slate-300'
                }`}>
                {specialUnlocked && (
                  <svg
                    viewBox="0 0 64 64"
                    className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none">
                    <circle
                      cx="32"
                      cy="32"
                      r="27"
                      fill="none"
                      stroke="rgba(251,191,36,0.22)"
                      strokeWidth="4.5"
                    />
                    <circle
                      cx="32"
                      cy="32"
                      r="27"
                      fill="none"
                      stroke={hud.specialReadyPct >= 0.99 ? '#fbbf24' : '#64748b'}
                      strokeWidth="4.5"
                      strokeDasharray={ringCircumference}
                      strokeDashoffset={specialRingOffset}
                      strokeLinecap="round"
                    />
                  </svg>
                )}
                {specialUnlocked ? (
                  <>
                    <Sparkles size={17} className="text-amber-300" />
                    <span className="text-[8px] font-black leading-none mt-0.5 tabular-nums">
                      {hud.specialCdSec > 0.05 ? `${hud.specialCdSec.toFixed(1)}s` : 'SPEC'}
                    </span>
                  </>
                ) : (
                  <>
                    <Lock size={15} className="text-amber-300" />
                    <span className="text-[8px] font-black leading-none mt-0.5">
                      EVO2
                    </span>
                  </>
                )}
              </TapButton>

              <TapButton
                touch={touchRef}
                name="primary"
                onPress={fireVenomBolt}
                className="relative w-16 h-16 min-w-[48px] min-h-[48px] rounded-full bg-[#0f2c1b]/92 border-2 border-[#4ade80] text-[#bbf7d0] flex flex-col items-center justify-center shadow-xl">
                <svg
                  viewBox="0 0 64 64"
                  className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none">
                  <circle
                    cx="32"
                    cy="32"
                    r="27"
                    fill="none"
                    stroke="rgba(74,222,128,0.22)"
                    strokeWidth="4.5"
                  />
                  <circle
                    cx="32"
                    cy="32"
                    r="27"
                    fill="none"
                    stroke={hud.attackReadyPct >= 0.99 ? '#4ade80' : '#f59e0b'}
                    strokeWidth="4.5"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringOffset}
                    strokeLinecap="round"
                  />
                </svg>
                <Zap size={20} className="text-[#4ade80] fill-[#4ade80]/30" />
                <span className="leading-none mt-0.5 text-[9px] font-black">
                  ATK
                </span>
              </TapButton>
            </div>
          </div>
        )}

        {/* DESKTOP BOTTOM LEFT: Primary, Special & Dash icons with live custom bound keys & radial cooldowns */}
        {!showTouchControls && showActiveControls && (
          <div
            className="pointer-events-none absolute left-8 z-20 flex items-end gap-2.5"
            style={{
              bottom: 'calc(28px + env(safe-area-inset-bottom, 0px))',
            }}>
            {/* PRIMARY */}
            <button
              type="button"
              onClick={(e) => {
                (e.currentTarget as HTMLButtonElement).blur();
                fireVenomBolt();
              }}
              className="pointer-events-auto flex flex-col items-center gap-1 cursor-pointer group">
              <div className="relative w-12 h-12 rounded-full bg-[#0f2c1b]/92 border-2 border-[#4ade80] flex flex-col items-center justify-center shadow-xl group-hover:scale-105 transition-transform">
                <svg
                  viewBox="0 0 64 64"
                  className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none">
                  <circle cx="32" cy="32" r="27" fill="none" stroke="rgba(74,222,128,0.22)" strokeWidth="5" />
                  <circle
                    cx="32"
                    cy="32"
                    r="27"
                    fill="none"
                    stroke={hud.attackReadyPct >= 0.99 ? '#4ade80' : '#f59e0b'}
                    strokeWidth="5"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringOffset}
                    strokeLinecap="round"
                  />
                </svg>
                <Zap size={17} className="text-[#4ade80] fill-[#4ade80]/30" />
              </div>
              <span className="px-1.5 py-0.5 rounded bg-[#0a1810]/90 border border-[#4ade80]/50 text-[9px] font-black text-[#bbf7d0] whitespace-nowrap">
                {keyPrimary}
              </span>
            </button>

            {/* SPECIAL */}
            <button
              type="button"
              onClick={(e) => {
                (e.currentTarget as HTMLButtonElement).blur();
                fireSpecialAttack();
              }}
              className="pointer-events-auto flex flex-col items-center gap-1 cursor-pointer group">
              <div
                className={`relative w-12 h-12 rounded-full border-2 flex flex-col items-center justify-center shadow-xl group-hover:scale-105 transition-transform ${
                  specialUnlocked
                    ? 'bg-[#2a1d06]/92 border-amber-400'
                    : 'bg-[#132018]/85 border-amber-500/45'
                }`}>
                {specialUnlocked && (
                  <svg
                    viewBox="0 0 64 64"
                    className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none">
                    <circle cx="32" cy="32" r="27" fill="none" stroke="rgba(251,191,36,0.22)" strokeWidth="5" />
                    <circle
                      cx="32"
                      cy="32"
                      r="27"
                      fill="none"
                      stroke={hud.specialReadyPct >= 0.99 ? '#fbbf24' : '#64748b'}
                      strokeWidth="5"
                      strokeDasharray={ringCircumference}
                      strokeDashoffset={specialRingOffset}
                      strokeLinecap="round"
                    />
                  </svg>
                )}
                {specialUnlocked ? (
                  hud.specialCdSec > 0.05 ? (
                    <span className="text-[11px] font-black text-amber-200 tabular-nums">
                      {hud.specialCdSec.toFixed(1)}s
                    </span>
                  ) : (
                    <Sparkles size={16} className="text-amber-300" />
                  )
                ) : (
                  <Lock size={14} className="text-amber-300" />
                )}
              </div>
              <span className="px-1.5 py-0.5 rounded bg-[#0a1810]/90 border border-amber-400/50 text-[9px] font-black text-amber-200 whitespace-nowrap">
                {specialUnlocked ? keySpecial : 'EVO 2'}
              </span>
            </button>

            {/* DASH */}
            <button
              type="button"
              onClick={(e) => {
                (e.currentTarget as HTMLButtonElement).blur();
                triggerDash();
              }}
              className="pointer-events-auto flex flex-col items-center gap-1 cursor-pointer group">
              <div className="relative w-12 h-12 rounded-full bg-[#0e2638]/92 border-2 border-cyan-300 flex flex-col items-center justify-center shadow-xl group-hover:scale-105 transition-transform">
                <svg
                  viewBox="0 0 64 64"
                  className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none">
                  <circle cx="32" cy="32" r="27" fill="none" stroke="rgba(34,211,238,0.22)" strokeWidth="5" />
                  <circle
                    cx="32"
                    cy="32"
                    r="27"
                    fill="none"
                    stroke={hud.dashReadyPct >= 0.99 ? '#22d3ee' : '#64748b'}
                    strokeWidth="5"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={dashRingOffset}
                    strokeLinecap="round"
                  />
                </svg>
                {hud.dashCdSec > 0.05 ? (
                  <span className="text-[11px] font-black text-cyan-200 tabular-nums">
                    {hud.dashCdSec.toFixed(1)}s
                  </span>
                ) : (
                  <Wind size={16} className="text-cyan-200" />
                )}
              </div>
              <span className="px-1.5 py-0.5 rounded bg-[#0a1810]/90 border border-cyan-400/50 text-[9px] font-black text-cyan-200 whitespace-nowrap">
                {keyDash}
              </span>
            </button>

            {hud.cooldownLevel > 0 && (
              <div className="mb-5 px-1.5 py-0.5 rounded-md bg-[#1f1030]/92 border border-purple-400/70 text-[9px] font-black text-purple-200 whitespace-nowrap shadow">
                CD -{Math.round((1 - getCooldownMultiplier(hud.cooldownLevel)) * 100)}%
              </div>
            )}
          </div>
        )}

        {/* DESKTOP BOTTOM RIGHT: Shield Dial + Biome / Difficulty Badge */}
        {!showTouchControls && showActiveControls && (
          <div
            className="pointer-events-none absolute right-8 z-20 flex items-center gap-2.5"
            style={{
              bottom: 'calc(28px + env(safe-area-inset-bottom, 0px))',
            }}>
            <div className="flex flex-col items-end gap-1">
              <div
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border shadow-lg"
                style={{
                  backgroundColor: hud.diffBadgeBg,
                  borderColor: hud.diffBorder,
                }}>
                <MiniDieIcon className="w-3.5 h-3.5" />
                <span
                  className="text-[10px] font-black tracking-wide"
                  style={{color: hud.diffColor}}>
                  {hud.biomeShort} · {hud.diffLabel}
                </span>
              </div>
              <span className="px-2 py-0.5 rounded bg-[#0c1f2e]/90 border border-sky-400/45 text-[9px] font-bold text-sky-200">
                SHIELD {hud.shield}/{hud.maxShield}
              </span>
            </div>
            <div
              className={`relative w-12 h-12 rounded-full flex flex-col items-center justify-center shadow-xl border-2 transition-all ${
                hud.shield > 0
                  ? 'bg-[#0b273d]/92 border-sky-400 text-sky-200'
                  : 'bg-[#101c24]/82 border-slate-600/70 text-slate-400'
              }`}>
              <svg
                viewBox="0 0 64 64"
                className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none">
                <circle cx="32" cy="32" r="27" fill="none" stroke="rgba(56,189,248,0.18)" strokeWidth="5" />
                <circle
                  cx="32"
                  cy="32"
                  r="27"
                  fill="none"
                  stroke={hud.shield > 0 ? '#38bdf8' : '#475569'}
                  strokeWidth="5"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={shieldRingOffset}
                  strokeLinecap="round"
                />
              </svg>
              <Shield
                size={16}
                className={
                  hud.shield > 0
                    ? 'text-sky-300 fill-sky-400/35'
                    : 'text-slate-500'
                }
              />
            </div>
          </div>
        )}
      </div>

      {/* DICE ROLL BIOME & BOSS SELECTOR */}
      {pendingBiomeId !== null && (
        <DiceRollOverlay
          targetBiomeId={pendingBiomeId}
          onComplete={(biome: BiomeConfig) => {
            const {level, score} = pendingRunArgsRef.current;
            startRun(level, score, biome.id);
          }}
        />
      )}

      {/* PORTRAIT ROTATE OVERLAY (Mobile / Touch devices held vertically) */}
      {isPortraitMobile && (
        <MenuOverlay
          tone="neutral"
          zIndex={90}
          autoFocus={false}
          backdropClassName="bg-[#09150d]/95 backdrop-blur-md">
          <div className="w-full max-w-sm flex flex-col items-center bg-[#102418] border-2 border-[#f59e0b] rounded-2xl p-6 gap-4 text-center shadow-2xl">
            <div className="w-16 h-16 rounded-2xl bg-[#173624] border-2 border-[#4ade80] flex items-center justify-center animate-bounce">
              <RotateCw size={34} className="text-[#fef08a]" />
            </div>
            <h2
              className="text-2xl font-black text-[#fef08a]"
              style={{fontFamily: "'Fredoka', 'Nunito', sans-serif"}}>
              Rotate Your Phone to Landscape to Play
            </h2>
            <p className="text-xs text-[#c6dccb] font-semibold">
              EVOSNAKE is paused automatically until your screen is turned horizontally for the best arcade view!
            </p>
          </div>
        </MenuOverlay>
      )}

      {/* START SCREEN (Vibrant green, orange, gold EVOSNAKE Arcade Theme) */}
      {gameState.status === 'START' &&
        pendingBiomeId === null &&
        !isSettingsOpen &&
        !isHowToPlayOpen &&
        !isPortraitMobile &&
        !autoStartPending &&
        assetsReady && (
          <MenuOverlay
            tone="neutral"
            zIndex={40}
            backdropClassName="bg-[#0b1910]/68 backdrop-blur-[2px]">
            <div className="w-full max-w-md max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col items-center bg-[#102418]/95 border-2 border-[#f59e0b] rounded-2xl p-5 [@media(max-height:450px)]:p-3 gap-3 [@media(max-height:450px)]:gap-1.5 shadow-2xl">
              <EvosnakeLogo />

              {/* Prominent Saved Coins + Win Streak + 6 Biomes Badges */}
              <div className="flex flex-wrap items-center justify-center gap-1.5 [@media(max-height:450px)]:hidden">
                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#2b1e06] border-2 border-[#fbbf24] text-[#fef08a] text-xs font-black shadow">
                  <Coins size={14} className="text-[#fbbf24]" />
                  <span>Saved Coins: {totalCoins}</span>
                </div>
                <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#2e1508] border border-orange-400 text-orange-200 text-xs font-black shadow">
                  <Flame size={14} className="text-orange-400" />
                  <span>Streak: {winStreak}</span>
                </div>
                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#173624] border border-[#4ade80]/70 text-[#bbf7d0] text-[11px] font-bold">
                  <MiniDieIcon className="w-3.5 h-3.5" />
                  <span>1 EASY → 6 EXTREME · 2-LIFE BOSSES</span>
                </div>
              </div>

              <div className="w-full grid grid-cols-1 [@media(max-height:450px)]:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={initGame}
                  autoFocus
                  data-testid="start-button"
                  className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-gradient-to-b from-[#4ade80] via-[#22c55e] to-[#15803d] text-[#052e16] font-black text-base sm:text-lg [@media(max-height:450px)]:text-sm border-2 border-[#fef08a] shadow-lg hover:brightness-110 transition-all flex items-center justify-center gap-2 cursor-pointer"
                  style={{fontFamily: "'Fredoka', 'Nunito', sans-serif"}}>
                  <Play size={18} className="fill-[#052e16]" />
                  START
                </button>
                <div className="w-full grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => toggleSettings()}
                    className="min-h-[48px] px-3 py-2 rounded-xl bg-[#193524] text-[#fef08a] font-bold text-sm border-2 border-[#f59e0b]/60 hover:bg-[#224731] transition-colors flex items-center justify-center gap-1.5 cursor-pointer">
                    <Settings size={17} />
                    Settings
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      setIsHowToPlayOpen(true);
                    }}
                    className="min-h-[48px] px-3 py-2 rounded-xl bg-[#193524] text-[#f8f5e8] font-bold text-sm border-2 border-[#f59e0b]/60 hover:bg-[#224731] transition-colors flex items-center justify-center gap-1.5 cursor-pointer">
                    <HelpCircle size={17} />
                    Guide
                  </button>
                </div>
              </div>

              {highScore > 0 && (
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#fde047] [@media(max-height:450px)]:hidden">
                  <Trophy size={14} />
                  <span>Best Score: {highScore}</span>
                </div>
              )}
            </div>
          </MenuOverlay>
        )}

      {/* SETTINGS & CUSTOM KEYBINDINGS MODAL */}
      {isSettingsOpen && (
        <MenuOverlay
          tone="neutral"
          zIndex={65}
          layout="fill"
          backdropClassName="bg-black/82 backdrop-blur-[2px]">
          <div
            data-testid="settings-backdrop"
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                closeSettings();
              }
            }}
            className="min-h-full w-full flex flex-col items-center p-2 sm:p-4">
            <div
              onClick={(e) => e.stopPropagation()}
              className="m-auto w-full max-w-lg max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col bg-[#102418] border-2 border-[#f59e0b] rounded-2xl p-4 [@media(max-height:450px)]:p-2.5 gap-2.5 [@media(max-height:450px)]:gap-1.5 shadow-2xl">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <h2
                    className="text-2xl [@media(max-height:450px)]:text-lg font-bold text-[#fef08a] flex items-center gap-2 leading-tight"
                    style={{fontFamily: "'Fredoka', 'Nunito', sans-serif"}}>
                    <Settings size={20} className="text-[#f59e0b] shrink-0" />
                    EVOSNAKE Settings
                  </h2>
                  {settingsFeedback && (
                    <div className="text-[11px] font-extrabold text-[#4ade80] mt-0.5">
                      {settingsFeedback}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={closeSettings}
                  aria-label="Close Settings"
                  title="Close Settings (Esc)"
                  className="min-w-[48px] min-h-[48px] [@media(max-height:450px)]:min-w-[44px] [@media(max-height:450px)]:min-h-[44px] rounded-xl bg-[#183322] border-2 border-[#f59e0b]/60 flex items-center justify-center text-[#fef08a] hover:bg-[#224731] cursor-pointer shrink-0">
                  <X size={20} />
                </button>
              </div>

              {/* Audio Controls (Clear ON / OFF Toggles + Volume Sliders) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 [@media(max-height:450px)]:grid-cols-2 gap-2">
                <div className="bg-[#183322] rounded-xl p-2.5 [@media(max-height:450px)]:p-2 border border-emerald-500/35 flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs font-bold">
                    <span className="flex items-center gap-1.5 text-[#f8f5e8]">
                      {musicMuted ? (
                        <VolumeX size={14} className="text-red-300" />
                      ) : (
                        <Volume2 size={14} className="text-[#4ade80]" />
                      )}
                      Music
                      <span className="text-[10px] font-semibold text-[#c6dccb] tabular-nums">
                        {musicMuted ? '0%' : `${Math.round(musicVolume * 100)}%`}
                      </span>
                    </span>
                    <button
                      type="button"
                      aria-pressed={!musicMuted}
                      onClick={() => {
                        setMusicMuted((m) => !m);
                        gameAudio.playCrispClick();
                      }}
                      className={`min-w-[56px] px-2.5 py-1 rounded-lg text-[10px] font-black border cursor-pointer transition-colors ${
                        musicMuted
                          ? 'bg-red-950/90 text-red-200 border-red-400/60 hover:bg-red-900'
                          : 'bg-emerald-600 text-[#052e16] border-emerald-200 hover:brightness-110'
                      }`}>
                      {musicMuted ? 'OFF' : 'ON'}
                    </button>
                  </div>
                  <input
                    type="range"
                    aria-label="Music Volume"
                    min={0}
                    max={1}
                    step={0.05}
                    value={musicVolume}
                    onChange={(e) => setMusicVolume(parseFloat(e.target.value))}
                    className={`w-full accent-[#f59e0b] cursor-pointer ${
                      musicMuted ? 'opacity-45' : ''
                    }`}
                  />
                </div>

                <div className="bg-[#183322] rounded-xl p-2.5 [@media(max-height:450px)]:p-2 border border-emerald-500/35 flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs font-bold">
                    <span className="flex items-center gap-1.5 text-[#f8f5e8]">
                      {sfxMuted ? (
                        <VolumeX size={14} className="text-red-300" />
                      ) : (
                        <Volume2 size={14} className="text-[#4ade80]" />
                      )}
                      SFX
                      <span className="text-[10px] font-semibold text-[#c6dccb] tabular-nums">
                        {sfxMuted ? '0%' : `${Math.round(sfxVolume * 100)}%`}
                      </span>
                    </span>
                    <button
                      type="button"
                      aria-pressed={!sfxMuted}
                      onClick={() => {
                        setSfxMuted((m) => !m);
                        if (sfxMuted) gameAudio.playCrispClick();
                      }}
                      className={`min-w-[56px] px-2.5 py-1 rounded-lg text-[10px] font-black border cursor-pointer transition-colors ${
                        sfxMuted
                          ? 'bg-red-950/90 text-red-200 border-red-400/60 hover:bg-red-900'
                          : 'bg-emerald-600 text-[#052e16] border-emerald-200 hover:brightness-110'
                      }`}>
                      {sfxMuted ? 'OFF' : 'ON'}
                    </button>
                  </div>
                  <input
                    type="range"
                    aria-label="SFX Volume"
                    min={0}
                    max={1}
                    step={0.05}
                    value={sfxVolume}
                    onChange={(e) => setSfxVolume(parseFloat(e.target.value))}
                    className={`w-full accent-[#4ade80] cursor-pointer ${
                      sfxMuted ? 'opacity-45' : ''
                    }`}
                  />
                </div>
              </div>

              {/* Hide Settings Icon in HUD Toggle */}
              <div className="bg-[#183322] rounded-xl px-2.5 py-2 [@media(max-height:450px)]:py-1.5 border border-[#f59e0b]/40 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#fef08a] leading-tight">
                    Hide Settings Icon in HUD
                  </div>
                  <div className="text-[10px] text-[#c6dccb] leading-tight [@media(max-height:450px)]:hidden">
                    {hideHudSettings
                      ? 'Hidden in HUD · Still in Title & Pause (P / Esc)'
                      : 'Show gear shortcut button in the top-left HUD'}
                  </div>
                </div>
                <button
                  type="button"
                  aria-pressed={hideHudSettings}
                  onClick={() => {
                    setHideHudSettings((prev) => {
                      const next = !prev;
                      saveHideHudSettings(next);
                      return next;
                    });
                    gameAudio.playCrispClick();
                  }}
                  className={`min-w-[56px] px-2.5 py-1.5 rounded-lg text-[10px] font-black border shrink-0 cursor-pointer transition-colors ${
                    hideHudSettings
                      ? 'bg-[#f59e0b] text-[#170e04] border-[#fef08a] hover:brightness-110'
                      : 'bg-[#0e2015] text-slate-200 border-white/25 hover:bg-[#173624]'
                  }`}>
                  {hideHudSettings ? 'ON' : 'OFF'}
                </button>
              </div>

              {/* Mobile Control Mode Toggle */}
              <div className="bg-[#183322] rounded-xl px-2.5 py-2 [@media(max-height:450px)]:py-1.5 border border-sky-400/40 flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-bold text-sky-200">
                  Mobile Control Mode
                </div>
                <div className="flex gap-1.5">
                  {(
                    [
                      {id: 'joystick', label: 'Virtual Joystick'},
                      {id: 'direct', label: 'Direct Touch'},
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={mobileControlMode === opt.id}
                      onClick={() => {
                        setMobileControlMode(opt.id);
                        saveMobileControlMode(opt.id);
                        gameAudio.playCrispClick();
                      }}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-black border cursor-pointer transition-colors ${
                        mobileControlMode === opt.id
                          ? 'bg-sky-400 text-[#041b2e] border-sky-100'
                          : 'bg-[#0e2015] text-slate-200 border-white/20 hover:bg-[#173624]'
                      }`}>
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Custom Keybindings (PC / Keyboard) */}
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-black uppercase tracking-wider text-[#fde68a]">
                    Custom Keybindings
                    <span className="ml-1.5 text-[9px] font-semibold normal-case text-[#c6dccb] max-[440px]:hidden">
                      (Esc cancels capture)
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setRebindingAction(null);
                      const def = {...DEFAULT_KEYBINDINGS};
                      setKeybindings(def);
                      saveKeybindings(def);
                      gameAudio.playConfirmSelect();
                    }}
                    className="px-2 py-1 rounded-lg bg-[#2a1d06] border border-[#f59e0b]/65 text-[10px] font-bold text-[#fef08a] hover:brightness-110 cursor-pointer shrink-0">
                    Reset to Defaults
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 [@media(max-height:450px)]:grid-cols-2 gap-1.5">
                  {(Object.keys(DEFAULT_KEYBINDINGS) as KeybindAction[]).map(
                    (act) => {
                      const active = rebindingAction === act;
                      return (
                        <button
                          key={act}
                          type="button"
                          onClick={() => {
                            setRebindingAction(active ? null : act);
                            gameAudio.playCrispClick();
                          }}
                          className={`flex items-center justify-between gap-2 px-2.5 py-2 [@media(max-height:450px)]:py-1.5 rounded-lg border text-xs cursor-pointer transition-colors ${
                            active
                              ? 'bg-amber-500/25 border-[#fef08a] text-[#fef08a]'
                              : 'bg-[#183322] border-white/15 text-[#f8f5e8] hover:border-[#f59e0b]/60'
                          }`}>
                          <span className="font-bold truncate">
                            {KEYBINDING_LABELS[act]}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-black/55 border border-white/20 text-[10px] font-black text-[#4ade80] whitespace-nowrap">
                            {active
                              ? 'Press any key...'
                              : keybindings[act] === KEYBINDING_ALTS[act]
                                ? formatKeyCode(keybindings[act])
                                : `${formatKeyCode(keybindings[act])} (${KEYBINDING_ALTS[act]})`}
                          </span>
                        </button>
                      );
                    },
                  )}
                </div>
              </div>

              {/* Bottom Action Bar: Reset All Settings + Prominent Done / Close Settings */}
              <div className="w-full grid grid-cols-1 sm:grid-cols-2 [@media(max-height:450px)]:grid-cols-2 gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={resetAllSettings}
                  className="w-full min-h-[48px] px-3 rounded-xl bg-[#2a1d06] border-2 border-[#f59e0b]/70 text-[#fef08a] font-bold text-sm hover:brightness-110 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                  style={{fontFamily: "'Fredoka', 'Nunito', sans-serif"}}>
                  <RotateCw size={15} />
                  Reset All Settings
                </button>
                <button
                  type="button"
                  onClick={closeSettings}
                  className="w-full min-h-[48px] px-3 rounded-xl bg-gradient-to-b from-[#4ade80] to-[#16a34a] text-[#052e16] font-black text-base border-2 border-[#fef08a] hover:brightness-110 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                  style={{fontFamily: "'Fredoka', 'Nunito', sans-serif"}}>
                  <X size={17} />
                  Close Settings
                </button>
              </div>
            </div>
          </div>
        </MenuOverlay>
      )}

      {/* UPGRADE STORE OVERLAY (Pause-Safe, EVOSNAKE Arcade Theme) */}
      {isStoreOpen && gameState.status === 'PLAYING' && (
        <MenuOverlay
          tone="neutral"
          zIndex={45}
          layout="fill"
          backdropClassName="bg-black/75">
          <div className="min-h-full w-full flex flex-col items-center p-2 sm:p-4">
            <div className="m-auto w-full max-w-xl [@media(max-height:450px)]:max-w-3xl lg:max-w-3xl max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col items-center bg-[#102418] border-2 border-[#f59e0b] rounded-2xl p-5 [@media(max-height:450px)]:p-3 gap-3 [@media(max-height:450px)]:gap-2 shadow-2xl">
              <div className="w-full flex items-center justify-between gap-2">
                <h2
                  className="text-2xl [@media(max-height:450px)]:text-lg font-bold text-[#fef08a] flex items-center gap-2"
                  style={{fontFamily: "'Fredoka', 'Nunito', sans-serif"}}>
                  <Store size={20} className="text-[#f59e0b] shrink-0" />
                  EVOSNAKE Store
                </h2>
                <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0a1810] border border-[#f59e0b] text-[#fef08a] font-black text-sm shrink-0">
                  <Coins size={16} className="text-[#fbbf24]" />
                  {totalCoins}
                </div>
              </div>

              <p className="text-[11px] sm:text-xs text-[#c7e6ce] text-center [@media(max-height:450px)]:hidden">
                Paused safely. Spend saved coins across runs! (+1 per 20 apples, +1 per minion KO, +15–45 per Boss by difficulty)
              </p>

              <div className="w-full grid grid-cols-2 [@media(max-height:450px)]:grid-cols-4 lg:grid-cols-4 gap-2 [@media(max-height:450px)]:gap-1.5">
                {[
                  {
                    key: 'health' as const,
                    label: 'Health',
                    desc: '+50 Max HP & heal',
                    level: hud.healthLevel,
                    icon: (
                      <Heart size={18} className="text-red-500 fill-red-500" />
                    ),
                    stat: `${hud.maxHp} HP`,
                    statClass: 'text-[#4ade80]',
                    borderClass: 'border-[#22c55e]/35',
                  },
                  {
                    key: 'armor' as const,
                    label: 'Armor',
                    desc: '-20% damage taken',
                    level: hud.armorLevel,
                    icon: <Shield size={18} className="text-sky-300" />,
                    stat: `${hud.armorLevel * 20}%`,
                    statClass: 'text-sky-300',
                    borderClass: 'border-sky-400/35',
                  },
                  {
                    key: 'speed' as const,
                    label: 'Speed',
                    desc: '+15% pace & fire rate',
                    level: hud.speedLevel,
                    icon: <Zap size={18} className="text-[#fbbf24]" />,
                    stat: `+${hud.speedLevel * 15}%`,
                    statClass: 'text-[#fbbf24]',
                    borderClass: 'border-amber-400/35',
                  },
                  {
                    key: 'cooldown' as const,
                    label: 'Cooldown',
                    desc: '-15% ATK, Spec & Dash',
                    level: hud.cooldownLevel,
                    icon: (
                      <svg
                        viewBox="0 0 24 24"
                        className="w-[18px] h-[18px]"
                        fill="none"
                        aria-hidden="true">
                        <path
                          d="M6 3h12M6 21h12M7.5 3v3.2c0 1.4.7 2.7 1.9 3.5L12 11.4l2.6-1.7c1.2-.8 1.9-2.1 1.9-3.5V3M7.5 21v-3.2c0-1.4.7-2.7 1.9-3.5l2.6-1.7 2.6 1.7c1.2.8 1.9 2.1 1.9 3.5V21"
                          stroke="#c084fc"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        <path
                          d="M12.6 7.5 10.2 12h2.4l-1.2 4.2 3.1-4.8h-2.3l.4-3.9Z"
                          fill="#fef08a"
                          stroke="#7e22ce"
                          strokeWidth="0.6"
                          strokeLinejoin="round"
                        />
                      </svg>
                    ),
                    stat:
                      hud.cooldownLevel === 0
                        ? '0%'
                        : `-${Math.round((1 - getCooldownMultiplier(hud.cooldownLevel)) * 100)}%`,
                    statClass: 'text-purple-300',
                    borderClass: 'border-purple-400/40',
                  },
                ].map((u) => {
                  const isMax = u.level >= 3;
                  const cost = isMax ? 0 : UPGRADE_COSTS[u.level];
                  const canBuy = !isMax && hud.coins >= cost;
                  return (
                    <div
                      key={u.key}
                      className={`w-full flex flex-col justify-between gap-2 [@media(max-height:450px)]:gap-1.5 p-2.5 [@media(max-height:450px)]:p-2 rounded-xl bg-[#183322] border ${u.borderClass}`}>
                      <div className="flex items-start justify-between gap-1.5 min-w-0">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <div className="p-1.5 rounded-lg bg-[#0a1810] border border-white/10 shrink-0">
                            {u.icon}
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs sm:text-sm font-bold text-[#f8f5e8] leading-tight truncate">
                              {u.label}
                            </div>
                            <span
                              className={`inline-block text-[10px] font-black px-1.5 py-0.5 rounded bg-[#0a1810] ${u.statClass} mt-0.5 tabular-nums`}>
                              {u.stat}
                            </span>
                          </div>
                        </div>
                        <span className="text-[9px] font-black text-[#b9dec1] whitespace-nowrap shrink-0">
                          Lv {u.level}/3
                        </span>
                      </div>
                      <div className="flex flex-col gap-1 min-w-0">
                        <div className="text-[10px] leading-tight text-[#b9dec1] truncate">
                          {u.desc}
                        </div>
                        <div className="flex items-center gap-1">
                          {[0, 1, 2].map((pip) => (
                            <span
                              key={pip}
                              className={`h-1.5 flex-1 rounded-full ${
                                pip < u.level
                                  ? 'bg-[#4ade80]'
                                  : 'bg-[#0a1810] border border-white/15'
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={isMax || !canBuy}
                        onClick={() => buyUpgrade(u.key)}
                        className={`w-full min-h-[48px] px-2 rounded-xl font-black text-xs sm:text-sm flex items-center justify-center gap-1 transition-all shrink-0 ${
                          isMax
                            ? 'bg-[#0a1810] text-[#4ade80] border border-emerald-500/60 cursor-default'
                            : canBuy
                              ? 'bg-gradient-to-b from-[#fbbf24] to-[#ea580c] text-[#1a0d02] hover:brightness-110 border border-[#fef08a] shadow cursor-pointer'
                              : 'bg-[#0c1a12] text-slate-400 border border-white/10 cursor-not-allowed'
                        }`}>
                        {isMax ? (
                          'MAX'
                        ) : (
                          <>
                            <Coins size={14} />
                            {cost}
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                autoFocus
                onClick={() => {
                  gameAudio.playCrispClick();
                  setIsStoreOpen(false);
                }}
                className="w-full min-h-[48px] px-4 py-2 rounded-xl bg-gradient-to-b from-[#4ade80] to-[#16a34a] text-[#052e16] font-black text-base border-2 border-[#fef08a] hover:brightness-110 transition-all cursor-pointer"
                style={{fontFamily: "'Fredoka', 'Nunito', sans-serif"}}>
                Resume Arena
              </button>
            </div>
          </div>
        </MenuOverlay>
      )}

      {/* GAME MENU / PAUSE OVERLAY */}
      {isGameMenuOpen && gameState.status === 'PLAYING' && (
        <MenuOverlay tone="neutral" zIndex={50} backdropClassName="bg-black/82">
          <div className="w-full max-w-md max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col items-center bg-[#102418] border-2 border-[#f59e0b] rounded-2xl p-5 [@media(max-height:450px)]:p-3 gap-3 [@media(max-height:450px)]:gap-1.5 shadow-2xl">
            <h2
              className="text-3xl sm:text-4xl [@media(max-height:450px)]:text-2xl font-bold text-[#fef08a] leading-tight"
              style={{fontFamily: "'Fredoka', 'Nunito', sans-serif"}}>
              EVOSNAKE Paused
            </h2>

            <button
              type="button"
              autoFocus
              onClick={() => {
                gameAudio.playCrispClick();
                setIsGameMenuOpen(false);
              }}
              className="w-full min-h-[48px] px-4 py-2.5 [@media(max-height:450px)]:py-2 rounded-xl bg-gradient-to-b from-[#4ade80] to-[#16a34a] text-[#052e16] font-black text-base sm:text-lg [@media(max-height:450px)]:text-sm border-2 border-[#fef08a] hover:brightness-110 flex items-center justify-center gap-2 cursor-pointer"
              style={{fontFamily: "'Fredoka', 'Nunito', sans-serif"}}>
              <Play size={18} className="fill-[#052e16]" />
              Resume
            </button>

            <div className="w-full grid grid-cols-2 gap-2 [@media(max-height:450px)]:gap-1.5">
              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setIsGameMenuOpen(false);
                  startRun(
                    gameStateRef.current.level,
                    levelStartScoreRef.current,
                    simRef.current.biomeId,
                  );
                }}
                className="min-h-[48px] px-3 py-2 rounded-xl bg-[#183322] text-[#f8f5e8] font-bold text-sm border border-[#f59e0b]/45 hover:bg-[#224731] flex items-center justify-center gap-1.5 cursor-pointer">
                <RotateCw size={16} />
                Try Level Again
              </button>
              <button
                type="button"
                onClick={quitToMenu}
                className="min-h-[48px] px-3 py-2 rounded-xl bg-[#183322] text-[#f8f5e8] font-bold text-sm border border-[#f59e0b]/45 hover:bg-[#224731] flex items-center justify-center gap-1.5 cursor-pointer">
                Quit to Menu
              </button>
              <button
                type="button"
                onClick={() => {
                  const next = gameAudio.toggleMute();
                  setSfxMuted(next);
                }}
                className="min-h-[48px] px-3 py-2 rounded-xl bg-[#183322] text-[#f8f5e8] font-bold text-sm border border-emerald-500/35 hover:bg-[#224731] flex items-center justify-center gap-1.5 cursor-pointer">
                {sfxMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
                SFX: {sfxMuted ? 'Off' : 'On'}
              </button>
              <button
                type="button"
                onClick={() => setMusicMuted((m) => !m)}
                className="min-h-[48px] px-3 py-2 rounded-xl bg-[#183322] text-[#f8f5e8] font-bold text-sm border border-emerald-500/35 hover:bg-[#224731] flex items-center justify-center gap-1.5 cursor-pointer">
                {musicMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
                Music: {musicMuted ? 'Off' : 'On'}
              </button>
              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setAssistOn((a) => !a);
                }}
                className={`min-h-[48px] px-3 py-2 rounded-xl font-bold text-sm border flex items-center justify-center gap-1.5 cursor-pointer ${
                  assistOn
                    ? 'bg-sky-700 text-[#f8f5e8] border-sky-300'
                    : 'bg-[#183322] text-[#f8f5e8] border-emerald-500/35 hover:bg-[#224731]'
                }`}>
                <Shield size={16} />
                Assist: {assistOn ? 'On' : 'Off'}
              </button>
              <button
                type="button"
                onClick={() => toggleSettings()}
                className="min-h-[48px] px-3 py-2 rounded-xl bg-[#183322] text-[#fef08a] font-bold text-sm border border-[#f59e0b]/45 hover:bg-[#224731] flex items-center justify-center gap-1.5 cursor-pointer">
                <Settings size={16} />
                Settings
              </button>
              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setIsHowToPlayOpen(true);
                }}
                className="col-span-2 min-h-[48px] px-3 py-2 rounded-xl bg-[#183322] text-[#f8f5e8] font-bold text-sm border border-[#f59e0b]/45 hover:bg-[#224731] flex items-center justify-center gap-1.5 cursor-pointer">
                <HelpCircle size={16} />
                How to Play
              </button>
            </div>
          </div>
        </MenuOverlay>
      )}

      {/* HOW TO PLAY OVERLAY */}
      {isHowToPlayOpen && (
        <MenuOverlay tone="neutral" zIndex={60} backdropClassName="bg-black/85">
          <div className="w-full max-w-md max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col bg-[#102418] border-2 border-[#f59e0b] rounded-2xl p-5 [@media(max-height:450px)]:p-3 gap-3 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2
                className="text-2xl font-bold text-[#fef08a]"
                style={{fontFamily: "'Fredoka', 'Nunito', sans-serif"}}>
                How to Play
              </h2>
              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setIsHowToPlayOpen(false);
                }}
                aria-label="Close How to Play"
                className="min-w-[48px] min-h-[48px] rounded-xl bg-[#183322] border border-[#f59e0b]/50 flex items-center justify-center text-[#f8f5e8] hover:bg-[#224731] cursor-pointer">
                <X size={20} />
              </button>
            </div>
            <div className="text-xs sm:text-sm text-[#e1f5e5] space-y-2 leading-relaxed">
              <p>
                <strong className="text-[#fde047]">Steer:</strong> Customizable
                WASD / Arrows on PC, or Virtual Joystick / Direct Touch Drag on
                mobile (selectable in Settings).
              </p>
              <p>
                <strong className="text-[#4ade80]">Stage 1–5 Attacks:</strong>{' '}
                Primary ({keyPrimary} / Left Click) works immediately at Stage 1
                (Quick Fang Spit → Upgraded Venom Spit → Piercing Bolt →
                Twin-Fang Barrage → Plasma-Venom Bolt). Special ({keySpecial})
                unlocks at Stage 2+ (Coil Shockwave, Cobra Triad Spit, Acid
                Burst, Bio-Nova Blast)!
              </p>
              <p>
                <strong className="text-cyan-300">Dash Strike ({keyDash}):</strong>{' '}
                Burst forward at 2.75x speed from Stage 1 with minion i-frames
                and ramming damage. Leaves a scorching/bio trail at Stage 4+!
              </p>
              <p>
                <strong className="text-[#38bdf8]">Heal &amp; Shield Fruits:</strong>{' '}
                Emerald Heal Apples restore 28% Max HP. Sapphire Shield Apples
                fill your blue Shield Bar to absorb hits before HP.
              </p>
              <p>
                <strong className="text-red-300">Dice Difficulty &amp; Two-Life Bosses:</strong>{' '}
                Roll 1 (EASY) to 6 (EXTREME) scales Boss HP, speed, attack rate,
                and Victory Coin Bonus (up to 3.0x!). Every boss has TWO full
                lives with an enraged crimson Phase 2!
              </p>
              <p>
                <strong className="text-[#fde047]">Win Streak &amp; Roll Again:</strong>{' '}
                Coins, cumulative Score, Win Streak, and custom Settings carry
                into the next biome roll on Victory!
              </p>
            </div>
            <button
              type="button"
              autoFocus
              onClick={() => {
                gameAudio.playCrispClick();
                setIsHowToPlayOpen(false);
              }}
              className="w-full min-h-[48px] rounded-xl bg-gradient-to-b from-[#fbbf24] to-[#ea580c] text-[#1a0d02] font-black text-base hover:brightness-110 transition-all cursor-pointer"
              style={{fontFamily: "'Fredoka', 'Nunito', sans-serif"}}>
              Got It!
            </button>
          </div>
        </MenuOverlay>
      )}

      {/* GAME OVER OVERLAY */}
      {gameState.status === 'GAME_OVER' && pendingBiomeId === null && (
        <MenuOverlay
          tone="danger"
          zIndex={50}
          backdropClassName="bg-[#1b0b0d]/85">
          <div className="w-full max-w-md max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col items-center bg-[#1c1013] border-2 border-red-500 rounded-2xl p-5 [@media(max-height:450px)]:p-3 gap-3 [@media(max-height:450px)]:gap-2 shadow-2xl">
            <h2
              className="text-3xl sm:text-4xl [@media(max-height:450px)]:text-2xl font-bold text-red-300 leading-tight"
              style={{fontFamily: "'Fredoka', 'Nunito', sans-serif"}}>
              EVOSNAKE Fallen
            </h2>
            <div className="text-[11px] font-bold text-[#fde68a] [@media(max-height:450px)]:hidden">
              {hud.biomeName} · {hud.diffLabel} · Stage {hud.evoLevel}/5
            </div>
            <div className="w-full grid grid-cols-2 gap-2 text-xs sm:text-sm">
              <div className="bg-black/45 rounded-xl p-2 border border-white/10 text-center">
                <div className="text-red-200/80 text-[10px] font-bold">SCORE</div>
                <div className="font-black text-lg text-[#f8f5e8]">
                  {hud.score}
                </div>
              </div>
              <div className="bg-black/45 rounded-xl p-2 border border-white/10 text-center">
                <div className="text-amber-200/80 text-[10px] font-bold">BEST</div>
                <div className="font-black text-lg text-[#fde047]">
                  {hud.highScore}
                </div>
              </div>
              <div className="bg-black/45 rounded-xl p-2 border border-amber-500/40 text-center">
                <div className="text-amber-200/90 text-[10px] font-bold">
                  COINS EARNED
                </div>
                <div className="font-black text-base text-[#fde047] flex items-center justify-center gap-1">
                  <Coins size={14} />+{hud.coinsEarned}
                </div>
              </div>
              <div className="bg-black/45 rounded-xl p-2 border border-amber-400/60 text-center">
                <div className="text-amber-100 text-[10px] font-bold">
                  TOTAL SAVED
                </div>
                <div className="font-black text-base text-[#fef08a] flex items-center justify-center gap-1">
                  <Coins size={14} />
                  {totalCoins}
                </div>
              </div>
            </div>
            <div className="w-full grid grid-cols-1 [@media(max-height:450px)]:grid-cols-2 gap-2">
              <button
                type="button"
                autoFocus
                data-testid="start-button"
                onClick={resetGame}
                className="w-full min-h-[48px] rounded-xl bg-gradient-to-b from-red-500 to-red-700 text-[#fff5f5] font-black text-base hover:brightness-110 border border-red-300/70 flex items-center justify-center gap-2 cursor-pointer"
                style={{fontFamily: "'Fredoka', 'Nunito', sans-serif"}}>
                <RotateCw size={18} />
                ROLL AGAIN
              </button>
              <button
                type="button"
                onClick={quitToMenu}
                className="w-full min-h-[48px] rounded-xl bg-[#2a181c] border border-[#f59e0b]/45 text-[#f8f5e8] font-bold text-base hover:bg-[#382126] cursor-pointer">
                Main Menu
              </button>
            </div>
          </div>
        </MenuOverlay>
      )}

      {/* VICTORY OVERLAY (Boss Defeated, Difficulty, Coins, Win Streak + Prominent ROLL AGAIN Loop!) */}
      {gameState.status === 'VICTORY' && pendingBiomeId === null && (
        <MenuOverlay
          tone="victory"
          zIndex={50}
          backdropClassName="bg-[#0b1f14]/85">
          <div className="w-full max-w-md max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col items-center bg-[#102418] border-2 border-[#f59e0b] rounded-2xl p-5 [@media(max-height:450px)]:p-3 gap-3 [@media(max-height:450px)]:gap-2 shadow-2xl">
            <div className="text-xs font-bold uppercase tracking-widest text-[#fde047] flex items-center gap-1.5">
              <Trophy size={16} />
              Boss Defeated!
            </div>
            <h2
              className="text-3xl sm:text-4xl [@media(max-height:450px)]:text-2xl font-bold text-[#4ade80] leading-tight"
              style={{fontFamily: "'Fredoka', 'Nunito', sans-serif"}}>
              EVOSNAKE Victory!
            </h2>
            <div className="flex flex-wrap items-center justify-center gap-1.5 text-xs font-bold">
              {hud.bossDefeatedName && (
                <span className="px-2 py-0.5 rounded-full bg-black/45 border border-amber-400/60 text-[#fef08a]">
                  {hud.bossDefeatedName}
                </span>
              )}
              <span
                className="px-2 py-0.5 rounded-full border font-black"
                style={{
                  backgroundColor: hud.diffBadgeBg,
                  borderColor: hud.diffBorder,
                  color: hud.diffColor,
                }}>
                {hud.diffLabel} · {hud.diffCoinMult.toFixed(1)}x COINS
              </span>
            </div>
            <div className="w-full grid grid-cols-2 gap-2 text-xs sm:text-sm">
              <div className="bg-black/40 rounded-xl p-2 border border-white/10 text-center">
                <div className="text-emerald-200/80 text-[10px] font-bold">
                  SCORE
                </div>
                <div className="font-black text-lg text-[#f8f5e8]">
                  {hud.score}
                </div>
              </div>
              <div className="bg-black/40 rounded-xl p-2 border border-orange-400/60 text-center">
                <div className="text-orange-200 text-[10px] font-bold">
                  WIN STREAK
                </div>
                <div className="font-black text-lg text-orange-300 flex items-center justify-center gap-1">
                  <Flame size={15} className="text-orange-400" />
                  {winStreak}
                </div>
              </div>
              <div className="bg-black/40 rounded-xl p-2 border border-amber-500/40 text-center">
                <div className="text-amber-200/90 text-[10px] font-bold">
                  COINS EARNED
                </div>
                <div className="font-black text-base text-[#fde047] flex items-center justify-center gap-1">
                  <Coins size={14} />+{hud.coinsEarned}
                </div>
              </div>
              <div className="bg-black/40 rounded-xl p-2 border border-amber-400/60 text-center">
                <div className="text-amber-100 text-[10px] font-bold">
                  TOTAL SAVED COINS
                </div>
                <div className="font-black text-base text-[#fef08a] flex items-center justify-center gap-1">
                  <Coins size={14} />
                  {totalCoins}
                </div>
              </div>
            </div>
            <div className="w-full grid grid-cols-1 [@media(max-height:450px)]:grid-cols-2 gap-2">
              <button
                type="button"
                autoFocus
                data-testid="start-button"
                onClick={rollAgainAfterVictory}
                className="w-full min-h-[48px] rounded-xl bg-gradient-to-b from-[#4ade80] to-[#16a34a] text-[#052e16] font-black text-base border-2 border-[#fef08a] hover:brightness-110 flex items-center justify-center gap-2 cursor-pointer"
                style={{fontFamily: "'Fredoka', 'Nunito', sans-serif"}}>
                <RotateCw size={18} />
                ROLL AGAIN
              </button>
              <button
                type="button"
                onClick={quitToMenu}
                className="w-full min-h-[48px] rounded-xl bg-[#183322] border border-[#f59e0b]/45 text-[#f8f5e8] font-bold text-base hover:bg-[#224731] cursor-pointer">
                Main Menu
              </button>
            </div>
          </div>
        </MenuOverlay>
      )}
    </div>
  );
}
