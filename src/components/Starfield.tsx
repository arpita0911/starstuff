// Sparse, seeded starfield behind everything (aria-hidden, no pointer events, no JS animation).
// Ambient detail: up to 8 stars twinkle slowly, a faint nebula drifts and one delicate orbit turns
// very slowly. Transform/opacity only; reduced motion stops all of it in CSS.
import { useMemo } from 'react';

type Star = { x: number; y: number; size: 's' | 'm' | 'l'; tw: boolean; dur: number; delay: number };

function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const STARS: Star[] = (() => {
  const rand = mulberry32(20261221);
  const out: Star[] = [];
  for (let i = 0; i < 42; i++) {
    const r = rand();
    out.push({
      x: rand() * 100,
      y: rand() * 100,
      size: r < 0.55 ? 's' : r < 0.9 ? 'm' : 'l',
      tw: i % 5 === 0 && out.filter((s) => s.tw).length < 8,
      dur: 4 + rand() * 4,
      delay: -rand() * 8,
    });
  }
  return out;
})();

export function Starfield({ twinkle = false }: { twinkle?: boolean }) {
  const stars = useMemo(() => STARS, []);
  return (
    <div className="starfield" aria-hidden="true">
      <span className="nebula" />
      <svg className="orbit-deco" viewBox="0 0 400 400">
        <ellipse cx="200" cy="200" rx="190" ry="70" />
        <ellipse cx="200" cy="200" rx="140" ry="52" className="inner" />
        <circle cx="390" cy="200" r="2.5" />
      </svg>
      {stars.map((s, i) => (
        <span
          key={i}
          className={`${s.size === 'm' ? '' : s.size}${twinkle && s.tw ? ' tw' : ''}`}
          style={{ left: `${s.x}%`, top: `${s.y}%`, ['--dur' as string]: `${s.dur.toFixed(1)}s`, ['--delay' as string]: `${s.delay.toFixed(1)}s` }}
        />
      ))}
    </div>
  );
}
