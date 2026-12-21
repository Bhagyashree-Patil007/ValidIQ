export default function Input({
  label,
  id,
  error,
  hint,
  icon: Icon,
  className = '',
  ...props
}) {
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={id} className="block text-sm font-medium text-text">
          {label}
        </label>
      )}
      <div className="relative">
        {Icon && (
          <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-text-muted">
            <Icon className="h-4 w-4" />
          </span>
        )}
        <input
          id={id}
          className={`ui-input block w-full text-sm shadow-xs ${
            Icon ? 'pl-10 pr-3.5' : 'px-3.5'
          } ${error ? 'border-secondary/70 focus-visible:border-secondary' : ''} ${className}`}
          {...props}
          aria-invalid={error ? 'true' : props['aria-invalid']}
          aria-describedby={
            error && id
              ? `${id}-error`
              : hint && id
                ? `${id}-hint`
                : props['aria-describedby']
          }
        />
      </div>
      {error && (
        <p id={id ? `${id}-error` : undefined} className="text-xs font-medium text-secondary">
          {error}
        </p>
      )}
      {!error && hint && (
        <p id={id ? `${id}-hint` : undefined} className="text-xs text-text-muted">
          {hint}
        </p>
      )}
    </div>
  );
}
