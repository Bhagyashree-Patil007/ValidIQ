const tones = {
  indigo: 'bg-primary/15 text-sky-200 ring-primary/35',
  slate: 'bg-surface-raised text-text-muted ring-border',
  emerald: 'bg-emerald-400/10 text-emerald-200 ring-emerald-400/30',
  amber: 'bg-amber-300/10 text-amber-100 ring-amber-300/30',
  rose: 'bg-secondary/10 text-pink-200 ring-secondary/35',
};

export default function Badge({ children, tone = 'indigo', className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${
        tones[tone] || tones.indigo
      } ${className}`}
    >
      {children}
    </span>
  );
}
