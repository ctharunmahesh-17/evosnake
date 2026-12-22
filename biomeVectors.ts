import {MinionKind} from './biomes';

export type HazardKind =
  | 'honey'
  | 'ember'
  | 'toxic'
  | 'whirlwind'
  | 'player_fire'
  | 'player_bio';

export interface HazardZone {
  id: number;
  kind: HazardKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  ttl: number;
  maxTtl: number;
  seed: number;
}

export interface ExpandingRing {
  id: number;
  kind: 'shockwave' | 'frost' | 'enrage';
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  speed: number;
  bandWidth: number;
  damage: number;
  hitPlayer: boolean;
}

export interface SolarBeam {
  id: number;
  x: number;
  y: number;
  angle: number;
  angularVel?: number;
  length: number;
  width: number;
  telegraph: number;
  maxTelegraph: number;
  active: number;
  maxActive: number;
  damage: number;
  hitPlayer: boolean;
}

export type EnemyProjectileStyle =
  | 'orb'
  | 'stinger'
  | 'fireball'
  | 'frost_pellet'
  | 'ice_shard'
  | 'poison_blob'
  | 'flame_arc';

/**
 * Draws crisp animated 2D cartoon-vector biome minions (Rolls 2-6).
 * Every entity faces RIGHT (+X, 3 o'clock) in local space, with bold dark ink
 * outlines, cel shading, expressive eyes, and active motion animation.
 */
export function drawVectorMinion(
  ctx: CanvasRenderingContext2D,
  kind: MinionKind,
  x: number,
  y: number,
  angle: number,
  time: number,
  state: 'patrol' | 'telegraph' | 'dash' | 'leap' | 'roll',
  hitFlash: boolean,
  seed: number,
) {
  ctx.save();
  // Soft grounded contact shadow
  ctx.fillStyle = 'rgba(12, 22, 16, 0.28)';
  ctx.beginPath();
  ctx.ellipse(x, y + 15, 16, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(x, y);
  const bob = Math.sin(time * 8 + seed) * (state === 'leap' ? 0 : 1.8);
  const scalePop =
    state === 'telegraph'
      ? 1 + Math.sin(time * 32) * 0.08
      : state === 'leap'
        ? 1.18
        : 1.0;
  ctx.scale(scalePop, scalePop);

  // Flip upright creatures horizontally instead of upside-down when heading left
  const flipForProfile =
    kind === 'venom_frog' ||
    kind === 'ice_spider' ||
    kind === 'worker_wasp' ||
    kind === 'honey_drone' ||
    kind === 'acid_fly' ||
    kind === 'desert_hornet';
  if (flipForProfile) {
    const headingLeft = Math.cos(angle) < 0;
    if (headingLeft) ctx.scale(-1, 1);
    ctx.rotate(Math.sin(time * 6 + seed) * 0.08);
  } else {
    ctx.rotate(angle);
  }

  ctx.translate(0, bob);
  if (hitFlash) ctx.filter = 'brightness(2.0)';

  const legWiggle = Math.sin(time * 18 + seed) * 3.5;
  const wingFlap = Math.sin(time * 48 + seed) * 0.42;

  switch (kind) {
    case 'worker_wasp': {
      // Translucent buzzing wings
      for (const s of [-1, 1]) {
        ctx.save();
        ctx.translate(-2, s * 6);
        ctx.rotate(s * (-0.7 + wingFlap));
        ctx.fillStyle = 'rgba(255, 250, 220, 0.72)';
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(-6, s * 8, 12, 5.5, s * 0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      // Sharp stinger tail
      ctx.fillStyle = '#1f2937';
      ctx.strokeStyle = '#111827';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-16, -3);
      ctx.lineTo(-27, 0);
      ctx.lineTo(-16, 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Amber-black striped abdomen
      ctx.fillStyle = '#f59e0b';
      ctx.strokeStyle = '#1f1606';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(-7, 0, 12, 8.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.fillStyle = '#1c1917';
      ctx.fillRect(-15, -10, 4, 20);
      ctx.fillRect(-7, -10, 4, 20);
      ctx.restore();
      ctx.stroke();
      // Thorax & head
      ctx.fillStyle = '#d97706';
      ctx.beginPath();
      ctx.arc(6, 0, 7.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#1c1917';
      ctx.beginPath();
      ctx.arc(13, -1, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Angry amber eye
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(15, -2.5, 2.3, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'honey_drone': {
      // Plump fluttering golden bee that drops honey zones
      for (const s of [-1, 1]) {
        ctx.save();
        ctx.translate(0, s * 8);
        ctx.rotate(s * (-0.5 + wingFlap * 0.8));
        ctx.fillStyle = 'rgba(255, 255, 240, 0.78)';
        ctx.strokeStyle = '#92400e';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(-4, s * 8, 11, 6.2, s * 0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      // Honey drop gleam beneath rear
      ctx.fillStyle = '#fbbf24';
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(-11, 10 + Math.sin(time * 5 + seed) * 2, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Plump round fuzzy body
      ctx.fillStyle = '#fbbf24';
      ctx.strokeStyle = '#291505';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.ellipse(-1, 0, 17, 13.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.fillStyle = '#451a03';
      ctx.fillRect(-13, -16, 5, 32);
      ctx.fillRect(-2, -16, 5, 32);
      ctx.fillStyle = 'rgba(254, 249, 195, 0.5)';
      ctx.beginPath();
      ctx.ellipse(2, -7, 11, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.stroke();
      // Cute dark head & glossy eyes
      ctx.fillStyle = '#291505';
      ctx.beginPath();
      ctx.arc(13, -1, 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(15.2, -2.8, 2.2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'fire_ant': {
      // Scurrying legs
      ctx.strokeStyle = '#2a0808';
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      for (const lx of [-8, 0, 7]) {
        const w = lx === 0 ? -legWiggle : legWiggle;
        ctx.beginPath();
        ctx.moveTo(lx, -5);
        ctx.lineTo(lx + w * 0.6, -15);
        ctx.moveTo(lx, 5);
        ctx.lineTo(lx - w * 0.6, 15);
        ctx.stroke();
      }
      // Bright-crimson abdomen with glowing ember tip
      ctx.fillStyle = '#dc2626';
      ctx.strokeStyle = '#2a0808';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(-11, 0, 9.5, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fb923c';
      ctx.beginPath();
      ctx.arc(-13, -2, 3, 0, Math.PI * 2);
      ctx.fill();
      // Thorax
      ctx.fillStyle = '#b91c1c';
      ctx.beginPath();
      ctx.ellipse(0, 0, 6.2, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Head + pincer mandibles
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(10, 0, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(15, -3);
      ctx.lineTo(22, -5.5);
      ctx.moveTo(15, 3);
      ctx.lineTo(22, 5.5);
      ctx.stroke();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(12, -3, 1.9, 0, Math.PI * 2);
      ctx.arc(12, 3, 1.9, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'ember_beetle': {
      // Heavy charcoal-orange beetle with glowing lava shell cracks
      ctx.strokeStyle = '#171110';
      ctx.lineWidth = 2.8;
      ctx.lineCap = 'round';
      for (const lx of [-9, 0, 9]) {
        const w = lx === 0 ? -legWiggle : legWiggle;
        ctx.beginPath();
        ctx.moveTo(lx, -10);
        ctx.lineTo(lx + w * 0.4, -19);
        ctx.moveTo(lx, 10);
        ctx.lineTo(lx - w * 0.4, 19);
        ctx.stroke();
      }
      // Horn
      ctx.fillStyle = '#f97316';
      ctx.strokeStyle = '#1c0f0a';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(13, -4);
      ctx.lineTo(25, 0);
      ctx.lineTo(13, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Shell
      ctx.fillStyle = '#292524';
      ctx.beginPath();
      ctx.ellipse(-2, 0, 17, 13.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Glowing molten cracks on shell
      const glow = 0.72 + Math.sin(time * 9 + seed) * 0.28;
      ctx.strokeStyle = `rgba(251, 146, 60, ${glow})`;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-16, 0);
      ctx.lineTo(10, 0);
      ctx.moveTo(-8, 0);
      ctx.lineTo(-12, -8);
      ctx.moveTo(-3, 0);
      ctx.lineTo(-7, 8);
      ctx.moveTo(3, 0);
      ctx.lineTo(-1, -8);
      ctx.stroke();
      // Glowing orange eyes
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(13, -5, 2.5, 0, Math.PI * 2);
      ctx.arc(13, 5, 2.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'frost_mite': {
      // Nimble spiky ice-blue chaser
      ctx.strokeStyle = '#0c4a6e';
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      for (const lx of [-7, 0, 7]) {
        const w = lx === 0 ? -legWiggle : legWiggle;
        ctx.beginPath();
        ctx.moveTo(lx, -7);
        ctx.lineTo(lx + w * 0.5, -16);
        ctx.moveTo(lx, 7);
        ctx.lineTo(lx - w * 0.5, 16);
        ctx.stroke();
      }
      // Back ice spikes
      ctx.fillStyle = '#bae6fd';
      ctx.strokeStyle = '#082f49';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-10, -8);
      ctx.lineTo(-19, -12);
      ctx.lineTo(-13, -2);
      ctx.lineTo(-21, 0);
      ctx.lineTo(-13, 2);
      ctx.lineTo(-19, 12);
      ctx.lineTo(-10, 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Body
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.ellipse(0, 0, 14, 10.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(224, 242, 254, 0.72)';
      ctx.beginPath();
      ctx.ellipse(2, -4, 7, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(8.5, -3.5, 2.3, 0, Math.PI * 2);
      ctx.arc(8.5, 3.5, 2.3, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'ice_spider': {
      // Crystalline pale-blue spider (3/4 profile)
      ctx.strokeStyle = '#082f49';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (const i of [-1, 0, 1, 2]) {
        const bx = -10 + i * 6.5;
        const swing = (i % 2 === 0 ? legWiggle : -legWiggle) * 0.45;
        ctx.beginPath();
        ctx.moveTo(bx, 3);
        ctx.lineTo(bx + (i - 0.5) * 4, 14 - Math.abs(swing) * 0.5);
        ctx.lineTo(bx + (i - 0.5) * 5 + swing, 18);
        ctx.stroke();
      }
      // Crystal abdomen
      ctx.fillStyle = '#7dd3fc';
      ctx.strokeStyle = '#082f49';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-18, 2);
      ctx.lineTo(-14, -12);
      ctx.lineTo(-2, -16);
      ctx.lineTo(6, -6);
      ctx.lineTo(-2, 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Shimmer facet
      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath();
      ctx.moveTo(-12, -9);
      ctx.lineTo(-3, -13);
      ctx.lineTo(-1, -5);
      ctx.closePath();
      ctx.fill();
      // Head & fangs
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(10, -1, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f0f9ff';
      ctx.beginPath();
      ctx.moveTo(15, 3);
      ctx.lineTo(22, 10);
      ctx.lineTo(11, 7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Clustered icy eyes
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(13, -3.5, 2.5, 0, Math.PI * 2);
      ctx.arc(16.5, -1, 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0284c7';
      ctx.beginPath();
      ctx.arc(13.4, -3.5, 1.2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'venom_frog': {
      // Teal/purple swamp frog that leaps toward player
      const crouch = state === 'telegraph' ? 0.78 : state === 'leap' ? 1.15 : 1;
      ctx.scale(1 / Math.sqrt(crouch), crouch);
      // Strong back leaping leg
      ctx.fillStyle = '#0f766e';
      ctx.strokeStyle = '#0d1f1d';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(-9, 7, 10, 6.2, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Round plump body
      ctx.fillStyle = '#14b8a6';
      ctx.beginPath();
      ctx.ellipse(0, 0, 16, 12.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Glowing purple poison spots
      ctx.fillStyle = '#a855f7';
      ctx.beginPath();
      ctx.arc(-8, -5, 4.2, 0, Math.PI * 2);
      ctx.arc(-1, -7, 3.0, 0, Math.PI * 2);
      ctx.arc(-11, 2, 2.8, 0, Math.PI * 2);
      ctx.fill();
      // Puffing throat sac
      ctx.fillStyle = state === 'telegraph' ? '#e879f9' : '#d9f99d';
      ctx.beginPath();
      ctx.ellipse(11, 6, 7.5, 5.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Bulging golden eye
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(9, -8.5, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#09090b';
      ctx.beginPath();
      ctx.ellipse(10.5, -8.5, 1.4, 3.4, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'acid_fly': {
      // Glowing green-winged erratic flyer
      for (const s of [-1, 1]) {
        ctx.save();
        ctx.translate(-1, s * 6);
        ctx.rotate(s * (-0.4 + wingFlap * 1.1));
        ctx.fillStyle = 'rgba(190, 242, 100, 0.72)';
        ctx.strokeStyle = '#365314';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(-6, s * 8, 12, 5.5, s * 0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = '#3b0764';
      ctx.strokeStyle = '#12081e';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(-4, 0, 12.5, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Acid neon belly glow
      ctx.fillStyle = '#a3e635';
      ctx.beginPath();
      ctx.ellipse(-6, 3.5, 7, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      // Huge compound red-lime eye
      ctx.fillStyle = '#84cc16';
      ctx.beginPath();
      ctx.arc(9, -1, 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(11, -3, 1.8, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'sand_scarab': {
      if (state === 'roll') {
        // Curled spinning bronze-gold armored ball!
        ctx.rotate(time * 18);
        ctx.fillStyle = '#d97706';
        ctx.strokeStyle = '#271406';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.arc(0, 0, 15.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, 9.5, 0.2, Math.PI * 1.4);
        ctx.stroke();
      } else {
        ctx.strokeStyle = '#271406';
        ctx.lineWidth = 2.5;
        for (const lx of [-8, 0, 8]) {
          const w = lx === 0 ? -legWiggle : legWiggle;
          ctx.beginPath();
          ctx.moveTo(lx, -10);
          ctx.lineTo(lx + w * 0.4, -18);
          ctx.moveTo(lx, 10);
          ctx.lineTo(lx - w * 0.4, 18);
          ctx.stroke();
        }
        // Polished bronze/gold shell
        ctx.fillStyle = '#b45309';
        ctx.strokeStyle = '#271406';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.ellipse(-2, 0, 16.5, 13, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Turquoise scarab jewel
        ctx.fillStyle = '#06b6d4';
        ctx.beginPath();
        ctx.ellipse(-4, 0, 5.5, 4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Golden head horn
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.moveTo(11, -6);
        ctx.lineTo(23, 0);
        ctx.lineTo(11, 6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      break;
    }

    case 'desert_hornet': {
      // Tan/obsidian swooping hornet
      for (const s of [-1, 1]) {
        ctx.save();
        ctx.translate(-2, s * 6);
        ctx.rotate(s * (-0.65 + wingFlap));
        ctx.fillStyle = 'rgba(254, 243, 199, 0.72)';
        ctx.strokeStyle = '#451a03';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(-6, s * 9, 13, 5, s * 0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = '#1c1917';
      ctx.strokeStyle = '#0c0a09';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-16, -3);
      ctx.lineTo(-27, 0);
      ctx.lineTo(-16, 3);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#d6b47c';
      ctx.strokeStyle = '#1c1917';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(-7, 0, 12.5, 8.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.fillStyle = '#1c1917';
      ctx.fillRect(-14, -10, 4.5, 20);
      ctx.fillRect(-6, -10, 4.5, 20);
      ctx.restore();
      ctx.stroke();
      ctx.fillStyle = '#92400e';
      ctx.beginPath();
      ctx.arc(6.5, 0, 7.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(12, -2, 2.6, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    default:
      break;
  }

  ctx.filter = 'none';
  ctx.restore();
}

export function drawHazardZone(
  ctx: CanvasRenderingContext2D,
  h: HazardZone,
  time: number,
) {
  const fade = Math.min(1, h.ttl / 0.65);
  const pop = Math.min(1, (h.maxTtl - h.ttl) * 5.0);
  const r = Math.max(0, h.radius * pop);

  ctx.save();
  ctx.globalAlpha = fade;
  ctx.translate(h.x, h.y);

  if (h.kind === 'honey') {
    // Sticky translucent amber hex puddle
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 + 0.25;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = 'rgba(245, 158, 11, 0.44)';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(254, 240, 138, 0.78)';
    ctx.stroke();
    // glossy sheen
    ctx.fillStyle = 'rgba(255, 251, 235, 0.35)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.22, -r * 0.25, Math.max(0, r * 0.35), Math.max(0, r * 0.16), -0.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (h.kind === 'ember') {
    const pulse = 0.8 + Math.sin(time * 12 + h.seed) * 0.2;
    ctx.fillStyle = 'rgba(234, 88, 12, 0.38)';
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(0, r * pulse), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(254, 240, 138, 0.65)';
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(0, r * 0.48 * pulse), 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(251, 146, 60, 0.85)';
    ctx.lineWidth = 2;
    ctx.stroke();
  } else if (h.kind === 'toxic') {
    ctx.fillStyle = 'rgba(132, 204, 22, 0.36)';
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(192, 132, 252, 0.78)';
    ctx.stroke();
    // bubbling swamp blisters
    for (let b = 0; b < 3; b++) {
      const ba = h.seed + b * 2.1;
      const br = Math.max(0, 4 + Math.sin(time * 6 + b * 2) * 2.8);
      ctx.fillStyle = 'rgba(217, 249, 157, 0.7)';
      ctx.beginPath();
      ctx.arc(Math.cos(ba) * r * 0.45, Math.sin(ba) * r * 0.4, br, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (h.kind === 'whirlwind') {
    // Rotating drifting sand whirlwind
    ctx.rotate(time * 5.2 + h.seed);
    ctx.fillStyle = 'rgba(217, 119, 6, 0.24)';
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    for (let a = 0; a < 3; a++) {
      const start = (a * Math.PI * 2) / 3;
      ctx.strokeStyle = a % 2 === 0 ? 'rgba(254, 240, 138, 0.82)' : 'rgba(217, 119, 6, 0.78)';
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(0, r * 0.78), start, start + 1.35);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(0, r * 0.46), start + 0.5, start + 1.75);
      ctx.stroke();
    }
  } else if (h.kind === 'player_fire') {
    const pulse = 0.84 + Math.sin(time * 18 + h.seed) * 0.16;
    ctx.fillStyle = 'rgba(239, 68, 68, 0.42)';
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(0, r * pulse), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(251, 191, 36, 0.78)';
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(0, r * 0.55 * pulse), 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(254, 240, 138, 0.9)';
    ctx.lineWidth = 2;
    ctx.stroke();
  } else if (h.kind === 'player_bio') {
    const pulse = 0.84 + Math.sin(time * 18 + h.seed) * 0.16;
    ctx.fillStyle = 'rgba(34, 211, 238, 0.36)';
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(0, r * pulse), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(57, 255, 122, 0.72)';
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(0, r * 0.54 * pulse), 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(165, 243, 252, 0.92)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  ctx.restore();
}

export function drawEnemyProjectileVector(
  ctx: CanvasRenderingContext2D,
  style: EnemyProjectileStyle,
  radius: number,
  time: number,
) {
  ctx.save();
  if (style === 'stinger') {
    ctx.fillStyle = '#fb7185';
    ctx.strokeStyle = '#4c0519';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(radius * 1.45, 0);
    ctx.lineTo(-radius * 0.9, -radius * 0.58);
    ctx.lineTo(-radius * 0.45, 0);
    ctx.lineTo(-radius * 0.9, radius * 0.58);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(radius * 0.35, 0, radius * 0.25, 0, Math.PI * 2);
    ctx.fill();
  } else if (style === 'fireball' || style === 'flame_arc') {
    const p = 0.9 + Math.sin(time * 24) * 0.14;
    ctx.fillStyle = style === 'fireball' ? 'rgba(249, 115, 22, 0.45)' : 'rgba(251, 146, 60, 0.35)';
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(0, radius * 1.45 * p), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ea580c';
    ctx.strokeStyle = '#431407';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(0, radius * p), 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(2, -1, Math.max(0, radius * 0.48 * p), 0, Math.PI * 2);
    ctx.fill();
  } else if (style === 'frost_pellet') {
    ctx.rotate(time * 6);
    ctx.fillStyle = '#38bdf8';
    ctx.strokeStyle = '#082f49';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      const rr = i % 2 === 0 ? radius * 1.15 : radius * 0.65;
      if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(0, radius * 0.35), 0, Math.PI * 2);
    ctx.fill();
  } else if (style === 'poison_blob') {
    const wob = 1 + Math.sin(time * 16) * 0.14;
    ctx.fillStyle = '#a3e635';
    ctx.strokeStyle = '#3b0764';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(0, 0, Math.max(0, radius * 1.15 * wob), Math.max(0, radius * 0.95 / wob), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f0fdf4';
    ctx.beginPath();
    ctx.arc(-radius * 0.25, -radius * 0.28, Math.max(0, radius * 0.28), 0, Math.PI * 2);
    ctx.fill();
  } else if (style === 'ice_shard') {
    ctx.fillStyle = '#7dd3fc';
    ctx.strokeStyle = '#082f49';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(radius * 1.55, 0);
    ctx.lineTo(-radius * 0.6, -radius * 0.62);
    ctx.lineTo(-radius * 1.15, 0);
    ctx.lineTo(-radius * 0.6, radius * 0.62);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f0f9ff';
    ctx.beginPath();
    ctx.moveTo(radius * 1.0, 0);
    ctx.lineTo(-radius * 0.2, -radius * 0.25);
    ctx.lineTo(-radius * 0.2, radius * 0.25);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}
