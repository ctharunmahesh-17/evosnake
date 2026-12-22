import React, {useEffect, useRef, useState} from 'react';
import {BiomeConfig, BiomeId, getBiomeById} from './biomes';
import {DIFFICULTY_TIERS} from './constants';
import {gameAudio, MenuOverlay} from './utils/helper';

const PIP_LAYOUTS: Record<number, Array<[number, number]>> = {
  1: [[50, 50]],
  2: [
    [28, 28],
    [72, 72],
  ],
  3: [
    [28, 28],
    [50, 50],
    [72, 72],
  ],
  4: [
    [28, 28],
    [72, 28],
    [28, 72],
    [72, 72],
  ],
  5: [
    [28, 28],
    [72, 28],
    [50, 50],
    [28, 72],
    [72, 72],
  ],
  6: [
    [28, 24],
    [72, 24],
    [28, 50],
    [72, 50],
    [28, 76],
    [72, 76],
  ],
};

function DieFaceSvg({
  value,
  accent,
}: {
  value: number;
  accent: string;
}) {
  const pips = PIP_LAYOUTS[value] ?? PIP_LAYOUTS[1];
  return (
    <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-xl">
      <defs>
        <linearGradient id="evosnake-die-top" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="60%" stopColor="#fef9ec" />
          <stop offset="100%" stopColor="#e7dcc2" />
        </linearGradient>
        <radialGradient id="evosnake-pip" cx="35%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#334155" />
          <stop offset="100%" stopColor="#0f172a" />
        </radialGradient>
      </defs>
      {/* 3D bevel underside */}
      <rect
        x="8"
        y="12"
        width="84"
        height="84"
        rx="18"
        fill="#a69572"
        stroke="#271c0a"
        strokeWidth="4"
      />
      {/* Ivory main face */}
      <rect
        x="8"
        y="5"
        width="84"
        height="84"
        rx="18"
        fill="url(#evosnake-die-top)"
        stroke="#271c0a"
        strokeWidth="4"
      />
      {/* Subtle biome-accent inner gleam border */}
      <rect
        x="14"
        y="11"
        width="72"
        height="72"
        rx="13"
        fill="none"
        stroke={accent}
        strokeWidth="2.4"
        opacity="0.65"
      />
      {/* Glossy top-left sheen */}
      <path
        d="M 24 14 L 58 14 C 46 22, 30 28, 17 44 L 17 24 C 17 18, 20 14, 24 14 Z"
        fill="#ffffff"
        opacity="0.6"
      />
      {/* Pips */}
      {pips.map(([cx, cy], idx) => (
        <circle
          key={idx}
          cx={cx}
          cy={cy - 3}
          r={value === 1 ? 11 : 8.2}
          fill={value === 1 ? '#dc2626' : 'url(#evosnake-pip)'}
        />
      ))}
    </svg>
  );
}

interface DiceRollOverlayProps {
  targetBiomeId: BiomeId;
  onComplete: (biome: BiomeConfig) => void;
}

/**
 * Tactile animated 6-sided dice roll overlay (~1.75s total):
 * Rapid 3D-shaded tumble (1.05s) with woody clatter SFX -> bouncy landing + spark burst ->
 * brief biome & boss announcement banner before launching into the rolled arena.
 */
export default function DiceRollOverlay({
  targetBiomeId,
  onComplete,
}: DiceRollOverlayProps) {
  const [displayFace, setDisplayFace] = useState<number>(1);
  const [phase, setPhase] = useState<'rolling' | 'landed'>('rolling');
  const [tiltDeg, setTiltDeg] = useState<number>(0);
  const [bounceScale, setBounceScale] = useState<string>('scale(1, 1)');
  const doneRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const targetBiome = getBiomeById(targetBiomeId);

  const finishNow = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    onCompleteRef.current(targetBiome);
  };

  useEffect(() => {
    doneRef.current = false;
    const startMs = performance.now();
    const rollMs = 1050;
    const totalMs = 1950;
    let lastTick = 0;
    let landedFired = false;
    let raf = 0;
    const timeouts: number[] = [];

    const tick = (now: number) => {
      const elapsed = now - startMs;
      if (elapsed < rollMs) {
        const progress = elapsed / rollMs;
        // Slow down tick rate naturally as die settles
        const tickInterval = 55 + progress * progress * 125;
        if (now - lastTick >= tickInterval) {
          lastTick = now;
          setDisplayFace((prev) => {
            let next = 1 + Math.floor(Math.random() * 6);
            if (next === prev) next = (next % 6) + 1;
            return next;
          });
          gameAudio.playFootstepWood();
        }
        const spin = (elapsed * 0.72) % 360;
        const wobble = Math.sin(elapsed * 0.025) * 14 * (1 - progress * 0.4);
        setTiltDeg(spin * (1 - progress * 0.15) + wobble);
        const squash = 1 + Math.sin(elapsed * 0.035) * 0.08;
        setBounceScale(`scale(${squash.toFixed(3)}, ${(2 - squash).toFixed(3)})`);
      } else if (!landedFired) {
        landedFired = true;
        setDisplayFace(targetBiomeId);
        setTiltDeg(0);
        setPhase('landed');
        setBounceScale('scale(1.22, 0.8)');
        gameAudio.playJumpLandingThud();
        gameAudio.playPowerupChime();
        const t1 = window.setTimeout(() => {
          setBounceScale('scale(0.95, 1.07)');
          const t2 = window.setTimeout(() => setBounceScale('scale(1, 1)'), 110);
          timeouts.push(t2);
        }, 90);
        timeouts.push(t1);
      }

      if (elapsed >= totalMs) {
        finishNow();
        return;
      }
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      for (const id of timeouts) window.clearTimeout(id);
    };
  }, [targetBiomeId]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        phase === 'landed' &&
        (e.key === 'Enter' || e.key === ' ' || e.code === 'Space')
      ) {
        e.preventDefault();
        finishNow();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase]);

  const sparkAngles = [0, 45, 90, 135, 180, 225, 270, 315];
  const diff = DIFFICULTY_TIERS[targetBiomeId];

  return (
    <MenuOverlay
      tone="neutral"
      zIndex={55}
      autoFocus={false}
      backdropClassName="bg-[#09140e]/82 backdrop-blur-[3px]">
      <div
        onClick={() => {
          if (phase === 'landed') finishNow();
        }}
        className={`w-full max-w-xl max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col items-center rounded-2xl p-5 [@media(max-height:450px)]:p-3 gap-3 [@media(max-height:450px)]:gap-2 shadow-2xl border-2 transition-colors ${
          phase === 'landed' ? 'cursor-pointer' : ''
        }`}
        style={{
          backgroundColor: 'rgba(13, 28, 20, 0.96)',
          borderColor:
            phase === 'landed' ? diff.borderColor : '#f59e0b',
        }}>
        <div
          className="text-xs sm:text-sm font-bold uppercase tracking-widest text-[#fde68a]"
          style={{fontFamily: "'Fredoka', 'Nunito', sans-serif"}}>
          {phase === 'rolling'
            ? 'Rolling Biome & Difficulty Die...'
            : `Rolled ${targetBiomeId}!`}
        </div>

        {/* 3D-Shaded Tumbling 6-Sided Die + Spark Burst */}
        <div className="relative w-28 h-28 sm:w-32 sm:h-32 [@media(max-height:450px)]:w-20 [@media(max-height:450px)]:h-20 flex items-center justify-center my-1">
          {phase === 'landed' && (
            <>
              <div
                className="absolute inset-0 rounded-full animate-ping pointer-events-none"
                style={{
                  backgroundColor: `${targetBiome.accentColor}38`,
                  animationDuration: '0.75s',
                }}
              />
              {sparkAngles.map((deg) => (
                <div
                  key={deg}
                  className="absolute w-2.5 h-2.5 rounded-full pointer-events-none"
                  style={{
                    backgroundColor:
                      deg % 90 === 0 ? '#fde047' : diff.borderColor,
                    transform: `rotate(${deg}deg) translateY(-62px)`,
                    boxShadow: '0 0 8px rgba(254, 240, 138, 0.9)',
                  }}
                />
              ))}
            </>
          )}
          <div
            className="w-24 h-24 sm:w-28 sm:h-28 [@media(max-height:450px)]:w-[72px] [@media(max-height:450px)]:h-[72px] transition-transform duration-75"
            style={{
              transform: `rotate(${tiltDeg}deg) ${bounceScale}`,
            }}>
            <DieFaceSvg
              value={displayFace}
              accent={phase === 'landed' ? targetBiome.accentColor : '#f59e0b'}
            />
          </div>
        </div>

        {/* Bold Announcement Banner right as die lands */}
        {phase === 'landed' ? (
          <div
            className="w-full flex flex-col items-center gap-1.5 rounded-xl px-4 py-2.5 border-2 text-center shadow-lg"
            style={{
              backgroundColor: targetBiome.badgeBg,
              borderColor: targetBiome.accentColor,
            }}>
            <div
              className="text-sm sm:text-lg [@media(max-height:450px)]:text-xs font-black tracking-wide leading-snug"
              style={{
                fontFamily: "'Fredoka', 'Nunito', sans-serif",
                color: '#fef08a',
              }}>
              ROLLED {targetBiomeId}! ARENA: {targetBiome.name.toUpperCase()} | BOSS: {targetBiome.boss.name.toUpperCase()} | DIFFICULTY: {diff.label}
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2 mt-0.5">
              <span
                className="px-2.5 py-0.5 rounded-full border text-[11px] font-black tracking-wide shadow"
                style={{
                  backgroundColor: diff.badgeBg,
                  borderColor: diff.borderColor,
                  color: diff.color,
                }}>
                {diff.label} · {diff.bossHpMult.toFixed(2).replace(/\.00$/, '.0')}x HP · {diff.coinBonusMult.toFixed(1)}x COINS
              </span>
              <span className="px-2 py-0.5 rounded-full bg-black/45 border border-amber-400/60 text-[10px] font-bold text-[#fef08a]">
                2-LIFE BOSS
              </span>
            </div>
            <div className="text-[11px] text-[#f1f5f9]/90 font-semibold [@media(max-height:450px)]:hidden">
              Minions: {targetBiome.minionA.name} &amp; {targetBiome.minionB.name}
            </div>
            <div className="text-[10px] font-bold text-[#fde68a]/80 mt-0.5">
              Entering arena... (tap or Space to start now)
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#c6dccb] [@media(max-height:450px)]:hidden">
            <span>1 EASY</span>
            <span>→</span>
            <span>6 EXTREME</span>
            <span>·</span>
            <span>2-Life Bosses</span>
          </div>
        )}
      </div>
    </MenuOverlay>
  );
}
