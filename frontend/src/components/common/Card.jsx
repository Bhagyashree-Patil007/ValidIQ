export default function Card({ children, className = '', hover = false }) {
  return (
    <div
      className={`rounded-2xl border border-slate-200/80 bg-white shadow-xs ${
        hover
          ? 'transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md hover:shadow-slate-900/5'
          : ''
      } ${className}`}
    >
      {children}
    </div>
  );
}
