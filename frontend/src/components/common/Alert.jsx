import { AlertCircle, CheckCircle2, Info, AlertTriangle } from 'lucide-react';

const styles = {
  info: {
    container: 'border-primary/30 bg-primary/10 text-text',
    icon: Info,
    iconColor: 'text-primary',
  },
  success: {
    container: 'border-emerald-400/30 bg-emerald-400/10 text-text',
    icon: CheckCircle2,
    iconColor: 'text-emerald-300',
  },
  warning: {
    container: 'border-amber-300/35 bg-amber-300/10 text-text',
    icon: AlertTriangle,
    iconColor: 'text-amber-200',
  },
  error: {
    container: 'border-secondary/35 bg-secondary/10 text-text',
    icon: AlertCircle,
    iconColor: 'text-secondary',
  },
};

export default function Alert({ type = 'info', title, children, className = '' }) {
  const variant = styles[type] || styles.info;
  const Icon = variant.icon;

  return (
    <div
      role="alert"
      className={`flex gap-3 rounded-xl border p-4 text-sm shadow-sm shadow-black/10 ${variant.container} ${className}`}
    >
      <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${variant.iconColor}`} />
      <div className="space-y-1">
        {title && <p className="font-semibold">{title}</p>}
        <div className="leading-relaxed opacity-90">{children}</div>
      </div>
    </div>
  );
}
