import { Link } from 'react-router-dom';
import { Sparkles } from 'lucide-react';

export default function Logo({ dark = false, to = '/' }) {
  return (
    <Link
      to={to}
      className="inline-flex items-center gap-2.5 group focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded-lg"
    >
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm shadow-indigo-500/30 transition-transform duration-200 group-hover:scale-105">
        <Sparkles className="h-5 w-5" strokeWidth={2.2} />
      </span>
      <div className="flex flex-col leading-none">
        <span
          className={`text-lg font-bold tracking-tight ${
            dark ? 'text-white' : 'text-slate-900'
          }`}
        >
          Valid<span className="text-indigo-500">IQ</span>
        </span>
        <span
          className={`text-[10px] font-medium tracking-wider uppercase ${
            dark ? 'text-slate-400' : 'text-slate-500'
          }`}
        >
          Product Validation
        </span>
      </div>
    </Link>
  );
}
