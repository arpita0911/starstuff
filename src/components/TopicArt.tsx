// Original banner illustrations for Cosmic Journal cards, one motif per scientific topic, drawn
// as thin palette line-art (inline SVG, decorative). A seeded scatter of stars varies each card.
import type { ReactNode } from 'react';
import type { Topic } from '@domain/types.ts';

const PINK = '#FFE0E6';
const ROSE = '#B18B9A';
const LAV = '#7C677A';
const line = { fill: 'none', stroke: PINK, strokeWidth: 1.3, strokeLinecap: 'round' as const };

const MOTIFS: Record<Topic, ReactNode> = {
  stellar_physics: (
    <>
      <circle cx="120" cy="50" r="13" fill={PINK} opacity="0.95" />
      <circle cx="120" cy="50" r="21" {...line} stroke={ROSE} opacity="0.6" />
      <circle cx="120" cy="50" r="30" {...line} stroke={LAV} strokeDasharray="2 5" opacity="0.6" />
      <path d="M78 34 L80 40 L86 42 L80 44 L78 50 L76 44 L70 42 L76 40 Z" fill={ROSE} />
    </>
  ),
  compact_objects: (
    <>
      <ellipse cx="120" cy="50" rx="46" ry="11" {...line} stroke={ROSE} opacity="0.7" transform="rotate(-10 120 50)" />
      <circle cx="120" cy="50" r="15" fill="#0c0b14" stroke={PINK} strokeWidth="1.4" />
      <ellipse cx="120" cy="50" rx="30" ry="6" {...line} opacity="0.85" transform="rotate(-10 120 50)" />
    </>
  ),
  galaxies: (
    <>
      <path d="M120 50 C 140 40, 150 60, 135 68 C 115 78, 92 60, 100 42 C 110 22, 148 24, 158 44" {...line} />
      <path d="M120 50 C 100 60, 90 40, 105 32 C 125 22, 148 40, 140 58 C 130 78, 92 76, 82 56" {...line} stroke={ROSE} opacity="0.8" />
      <circle cx="120" cy="50" r="4" fill={PINK} />
    </>
  ),
  cosmology: (
    <>
      {[10, 20, 31, 43].map((r, i) => (
        <circle key={r} cx="120" cy="50" r={r} {...line} stroke={i % 2 ? ROSE : LAV} opacity={0.9 - i * 0.18} strokeDasharray={i > 1 ? '3 5' : undefined} />
      ))}
      <circle cx="120" cy="50" r="2.5" fill={PINK} />
    </>
  ),
  gravity: (
    <>
      {[0, 1, 2, 3].map((i) => (
        <path key={i} d={`M70 ${32 + i * 10} Q 120 ${46 + i * 14} 170 ${32 + i * 10}`} {...line} stroke={LAV} opacity="0.8" />
      ))}
      <circle cx="120" cy="58" r="9" fill={ROSE} />
      <circle cx="148" cy="38" r="3" fill={PINK} />
    </>
  ),
  planetary: (
    <>
      <ellipse cx="120" cy="50" rx="42" ry="11" {...line} opacity="0.4" transform="rotate(-14 120 50)" />
      <circle cx="120" cy="50" r="18" fill={ROSE} />
      <path d="M 78 50 A 42 11 0 0 0 162 50" {...line} transform="rotate(-14 120 50)" />
      <circle cx="160" cy="24" r="3" fill={PINK} opacity="0.85" />
    </>
  ),
  observation: (
    <>
      {[0, 1, 2].map((i) => (
        <path key={i} d={`M${96 - i * 10} ${30 - i * 4} A ${28 + i * 10} ${28 + i * 10} 0 0 1 ${96 - i * 10} ${70 + i * 4}`} {...line} stroke={i ? LAV : ROSE} opacity={0.9 - i * 0.25} />
      ))}
      <path d="M118 62 L146 34" {...line} strokeWidth="5" />
      <path d="M128 66 L120 78 M128 66 L136 78" {...line} />
      <circle cx="150" cy="30" r="3" fill={PINK} />
    </>
  ),
  solar: (
    <>
      <circle cx="120" cy="62" r="22" fill={ROSE} />
      <path d="M104 46 C 100 28, 120 26, 118 42" {...line} />
      <path d="M126 42 C 128 22, 148 28, 138 46" {...line} stroke={PINK} opacity="0.7" />
      {Array.from({ length: 7 }, (_, i) => {
        const a = Math.PI + (i * Math.PI) / 6;
        return <line key={i} x1={120 + Math.cos(a) * 28} y1={62 + Math.sin(a) * 28} x2={120 + Math.cos(a) * 34} y2={62 + Math.sin(a) * 34} {...line} stroke={ROSE} />;
      })}
    </>
  ),
  exploration: (
    <>
      <circle cx="88" cy="62" r="12" fill={LAV} />
      <path d="M98 54 C 120 30, 150 30, 160 44" {...line} strokeDasharray="2 5" />
      <rect x="154" y="40" width="8" height="8" rx="1.5" fill={PINK} transform="rotate(20 158 44)" />
      <path d="M150 36 L146 30 M166 52 L172 56" {...line} stroke={ROSE} />
    </>
  ),
  astrobiology: (
    <>
      <circle cx="120" cy="50" r="20" fill="#2f3a5a" stroke={ROSE} strokeWidth="1.2" />
      <path d="M108 52 C 110 40, 124 36, 132 44 C 126 46, 118 50, 112 58" fill={ROSE} opacity="0.85" />
      <circle cx="120" cy="50" r="28" {...line} stroke={LAV} strokeDasharray="1 4" />
      <circle cx="150" cy="30" r="5" fill={PINK} opacity="0.9" />
    </>
  ),
};

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

export function TopicArt({ topic, seed }: { topic: string; seed: string }) {
  let h = hash(seed);
  const next = () => ((h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0), h / 4294967296);
  const stars = Array.from({ length: 9 }, () => ({ x: next() * 240, y: next() * 100, r: next() < 0.2 ? 1.3 : 0.7 }));
  const motif = MOTIFS[topic as Topic] ?? MOTIFS.stellar_physics;
  return (
    <svg className="topic-art" viewBox="0 0 240 100" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">
      {stars.map((s, i) => (
        <circle key={i} cx={s.x} cy={s.y} r={s.r} fill={PINK} opacity={0.35 + (i % 3) * 0.15} />
      ))}
      {motif}
    </svg>
  );
}
