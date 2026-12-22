// Original, lightweight line illustrations, one per game, drawn in the app palette (inline SVG,
// decorative only). Gentle motion lives in CSS and stops under prefers-reduced-motion.
import { useId } from 'react';
import type { GameId } from '@domain/types.ts';

const ROSE = '#B18B9A';
const PINK = '#FFE0E6';
const LAV = '#7C677A';

function Mystery() {
  // A constellation leading to an unidentified object inside a dashed ring.
  const pts: [number, number][] = [
    [9, 44],
    [20, 30],
    [33, 36],
    [44, 18],
  ];
  return (
    <>
      <polyline points={pts.map((p) => p.join(',')).join(' ')} fill="none" stroke={ROSE} strokeWidth="1" opacity="0.7" />
      <line x1="44" y1="18" x2="51" y2="41" stroke={ROSE} strokeWidth="1" strokeDasharray="2 3" opacity="0.6" />
      {pts.map(([x, y], i) => (
        <circle key={i} className={i % 2 ? 'art-twinkle' : undefined} cx={x} cy={y} r={i === 3 ? 2.4 : 1.7} fill={PINK} />
      ))}
      <circle cx="51" cy="44" r="7.5" fill="none" stroke={PINK} strokeWidth="1" strokeDasharray="2.5 2.5" opacity="0.85" />
      <circle className="art-pulse" cx="51" cy="44" r="2.6" fill={PINK} />
    </>
  );
}

function Planet({ gid }: { gid: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${gid}p`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={PINK} stopOpacity="0.9" />
          <stop offset="0.55" stopColor={ROSE} />
          <stop offset="1" stopColor="#3b3352" />
        </linearGradient>
      </defs>
      <ellipse cx="32" cy="34" rx="26" ry="7.5" fill="none" stroke={PINK} strokeWidth="1.3" opacity="0.4" transform="rotate(-18 32 34)" />
      <circle cx="32" cy="34" r="14" fill={`url(#${gid}p)`} />
      {/* front half of the ring passes over the planet */}
      <path d="M 6 34 A 26 7.5 0 0 0 58 34" fill="none" stroke={PINK} strokeWidth="1.3" opacity="0.9" transform="rotate(-18 32 34)" />
      <circle cx="53" cy="14" r="2.4" fill={PINK} opacity="0.85" />
    </>
  );
}

function FactFiction() {
  // A full sun and a hollow crescent: two contrasting celestial symbols.
  const rays = Array.from({ length: 8 }, (_, i) => {
    const a = (i * Math.PI) / 4;
    return <line key={i} x1={20 + Math.cos(a) * 10} y1={32 + Math.sin(a) * 10} x2={20 + Math.cos(a) * 13.5} y2={32 + Math.sin(a) * 13.5} stroke={PINK} strokeWidth="1.4" strokeLinecap="round" />;
  });
  return (
    <>
      <circle cx="20" cy="32" r="7" fill={PINK} />
      {rays}
      <line x1="34" y1="16" x2="34" y2="48" stroke={LAV} strokeWidth="1" opacity="0.8" />
      <path d="M 50 21 A 11 11 0 1 0 50 43 A 8.5 8.5 0 1 1 50 21 Z" fill="none" stroke={ROSE} strokeWidth="1.5" strokeLinejoin="round" />
    </>
  );
}

function Horizon({ gid }: { gid: string }) {
  return (
    <>
      <defs>
        <radialGradient id={`${gid}h`}>
          <stop offset="0.55" stopColor="#0c0b14" />
          <stop offset="0.78" stopColor={ROSE} stopOpacity="0.55" />
          <stop offset="1" stopColor={ROSE} stopOpacity="0" />
        </radialGradient>
      </defs>
      <g className="art-spin">
        <ellipse cx="32" cy="32" rx="27" ry="9" fill="none" stroke={LAV} strokeWidth="1" opacity="0.8" transform="rotate(20 32 32)" />
        <circle cx="57" cy="41" r="1.8" fill={PINK} transform="rotate(20 32 32)" />
      </g>
      <circle cx="32" cy="32" r="14" fill={`url(#${gid}h)`} />
      <circle cx="32" cy="32" r="8.2" fill="#0c0b14" stroke={PINK} strokeWidth="1.2" />
      <ellipse cx="32" cy="32" rx="19" ry="4.2" fill="none" stroke={PINK} strokeWidth="1.2" opacity="0.75" transform="rotate(-12 32 32)" />
    </>
  );
}

function Tiles() {
  const tile = (x: number, y: number, ch: string, on: boolean, rot: number) => (
    <g transform={`rotate(${rot} ${x + 8} ${y + 8})`}>
      <rect x={x} y={y} width="16" height="16" rx="3.5" fill={on ? ROSE : '#2a2538'} stroke={on ? ROSE : LAV} strokeWidth="1" />
      <text x={x + 8} y={y + 11.6} textAnchor="middle" fontSize="10" fontWeight="700" fill={on ? '#242E49' : PINK} fontFamily="inherit">
        {ch}
      </text>
    </g>
  );
  return (
    <>
      {tile(6, 28, 'S', false, -6)}
      {tile(24, 24, 'T', true, 0)}
      {tile(42, 28, 'A', false, 6)}
      <path className="art-twinkle" d="M50 9 L51.3 14.7 L57 16 L51.3 17.3 L50 23 L48.7 17.3 L43 16 L48.7 14.7 Z" fill={PINK} />
      <circle cx="13" cy="15" r="1.3" fill={PINK} opacity="0.7" />
    </>
  );
}

export function GameArt({ gameId, className }: { gameId: GameId; className?: string }) {
  const gid = useId().replace(/:/g, '');
  return (
    <svg className={`game-art ${className ?? ''}`} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      {gameId === 'cosmic_mystery' ? <Mystery /> : null}
      {gameId === 'name_that_space' ? <Planet gid={gid} /> : null}
      {gameId === 'fact_or_fiction' ? <FactFiction /> : null}
      {gameId === 'space_trivia' ? <Horizon gid={gid} /> : null}
      {gameId === 'starspell' ? <Tiles /> : null}
    </svg>
  );
}
