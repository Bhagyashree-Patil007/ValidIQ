import { AlertCircle, CheckCircle2, Info, AlertTriangle } from 'lucide-react';

const styles = {
  info: {
    container: 'border-indigo-200 bg-indigo-50/80 text-indigo-900',
    icon: Info,
    iconColor: 'text-indigo-600',
  },
  success: {
    container: 'border-emerald-200 bg-emerald-50 text-emerald-900',
    icon: CheckCircle2,
    iconColor: 'text-emerald-600',
  },
  warning: {
    container: 'border-amber-200 bg-amber-50 text-amber-900',
    icon: AlertTriangle,
    iconColor: 'text-amber-600',
  },
  error: {
    container: 'border-rose-200 bg-rose-50 text-rose-900',
    icon: AlertCircle,
    iconColor: 'text-rose-600',
  },
};

export default function Alert({ type = 'info', title, children, className = '' }) {
  const variant = styles[type] || styles.info;
  const Icon = variant.icon;

  return (
    <div
      role="alert"
      className={`flex gap-3 rounded-xl border p-4 text-sm ${variant.container} ${className}`}
    >
      <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${variant.iconColor}`} />
      <div className="space-y-1">
        {title && <p className="font-semibold">{title}</p>}
        <div className="leading-relaxed opacity-90">{children}</div>
      </div>
    </div>
  );
}
