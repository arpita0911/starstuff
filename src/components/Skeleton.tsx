export function Skeleton({ kind = 'card', width }: { kind?: 'card' | 'hero' | 'line'; width?: string }) {
  return <div className={`skeleton ${kind}`} style={width ? { width } : undefined} aria-hidden="true" />;
}

export function LoadingBlock({ label = 'Loading' }: { label?: string }) {
  return (
    <div role="status" aria-live="polite" style={{ display: 'grid', gap: 12 }}>
      <span className="visually-hidden">{label}</span>
      <Skeleton />
      <Skeleton />
      <Skeleton />
    </div>
  );
}
