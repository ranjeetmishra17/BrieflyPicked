export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="logo" aria-label="BrieflyPicked">
      <span className="logo-mark" aria-hidden="true">
        <span>B</span>
        <i />
      </span>
      {!compact && <span className="logo-word">brieflypicked</span>}
    </div>
  );
}
