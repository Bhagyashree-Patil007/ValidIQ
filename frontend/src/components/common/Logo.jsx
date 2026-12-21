import { Link } from 'react-router-dom';
import { Sparkles } from 'lucide-react';

export default function Logo({ dark = false, to = '/' }) {
  return (
    <Link
      to={to}
      className="group inline-flex items-center gap-2.5 rounded-lg focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-background"
    >
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-primary/60 text-white shadow-sm shadow-primary/20 transition-transform duration-200 group-hover:scale-105">
        <Sparkles className="h-5 w-5" strokeWidth={2.2} />
      </span>
      <div className="flex flex-col leading-none">
        <span className="text-lg font-bold tracking-tight text-text">
          Valid<span className={dark ? 'text-secondary' : 'text-primary-text'}>IQ</span>
        </span>
        <span className="text-[10px] font-medium tracking-wider text-text-muted uppercase">
          Product Validation
        </span>
      </div>
    </Link>
  );
}
