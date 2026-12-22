// The original Starstuff mark: a four-point star crossed by a tilted orbital ring with one moon
// (same geometry as scripts/generate-pwa-icons.ts).
export function StarMark({ className }: { className?: string }) {
  const star = 'M0 -150 C 9 -42, 42 -9, 150 0 C 42 9, 9 42, 0 150 C -9 42, -42 9, -150 0 C -42 -9, -9 -42, 0 -150 Z';
  return (
    <svg className={className} viewBox="-200 -200 400 400" aria-hidden="true" focusable="false">
      <g transform="rotate(-22)">
        <path d="M -168 0 A 168 56 0 0 1 168 0" fill="none" stroke="#B18B9A" strokeWidth="14" opacity="0.75" />
      </g>
      <path d={star} fill="#FFE0E6" />
      <g transform="rotate(-22)">
        <path d="M -128.7 36 A 168 56 0 0 0 128.7 36" fill="none" stroke="var(--bg, #191724)" strokeWidth="28" strokeLinecap="round" />
        <path d="M -168 0 A 168 56 0 0 0 168 0" fill="none" stroke="#B18B9A" strokeWidth="14" />
        <circle cx="-92" cy="47" r="21" fill="var(--bg, #191724)" />
        <circle cx="-92" cy="47" r="15" fill="#FFE0E6" />
      </g>
    </svg>
  );
}
