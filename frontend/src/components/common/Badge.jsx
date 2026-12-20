const tones = {
  indigo: 'bg-indigo-50 text-indigo-700 ring-indigo-200/80',
  slate: 'bg-slate-100 text-slate-700 ring-slate-200/80',
  emerald: 'bg-emerald-50 text-emerald-700 ring-emerald-200/80',
  amber: 'bg-amber-50 text-amber-700 ring-amber-200/80',
  rose: 'bg-rose-50 text-rose-700 ring-rose-200/80',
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
