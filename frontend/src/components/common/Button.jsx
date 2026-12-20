import { forwardRef } from 'react';
import { Link } from 'react-router-dom';

const variantStyles = {
  primary:
    'bg-indigo-600 text-white shadow-sm shadow-indigo-600/20 hover:bg-indigo-700 focus-visible:ring-indigo-500',
  secondary:
    'bg-white text-slate-800 border border-slate-200 shadow-xs hover:bg-slate-50 hover:border-slate-300 focus-visible:ring-slate-400',
  ghost:
    'text-slate-700 hover:text-indigo-700 hover:bg-indigo-50 focus-visible:ring-indigo-400',
  danger:
    'bg-rose-600 text-white hover:bg-rose-700 focus-visible:ring-rose-500',
};

const sizeStyles = {
  sm: 'px-3.5 py-2 text-xs rounded-lg gap-1.5',
  md: 'px-4.5 py-2.5 text-sm rounded-xl gap-2',
  lg: 'px-6 py-3.5 text-base rounded-xl gap-2.5',
};

const Button = forwardRef(function Button(
  {
    children,
    variant = 'primary',
    size = 'md',
    to,
    className = '',
    disabled = false,
    type = 'button',
    ...props
  },
  ref
) {
  const classes = [
    'inline-flex items-center justify-center font-semibold transition-all duration-150',
    'focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2',
    'disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer',
    variantStyles[variant] || variantStyles.primary,
    sizeStyles[size] || sizeStyles.md,
    className,
  ].join(' ');

  if (to) {
    return (
      <Link ref={ref} to={to} className={classes} {...props}>
        {children}
      </Link>
    );
  }

  return (
    <button ref={ref} type={type} disabled={disabled} className={classes} {...props}>
      {children}
    </button>
  );
});

export default Button;
