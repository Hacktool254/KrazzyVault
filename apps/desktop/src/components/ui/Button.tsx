import { ButtonHTMLAttributes, forwardRef } from 'react';

type Variant = 'primary' | 'ghost' | 'danger' | 'text';
type Size = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  fullWidth?: boolean;
}

const variants: Record<Variant, string> = {
  primary: [
    'bg-[var(--kv-accent)] text-[var(--kv-bg)] font-semibold',
    'hover:bg-[var(--kv-accent-dim)]',
    'active:translate-y-px',
    'disabled:opacity-35 disabled:cursor-not-allowed disabled:active:translate-y-0',
  ].join(' '),
  ghost: [
    'bg-transparent text-[var(--kv-ink)] border border-[var(--kv-border-active)]',
    'hover:bg-[var(--kv-surface-el)]',
    'active:translate-y-px',
    'disabled:opacity-35 disabled:cursor-not-allowed',
  ].join(' '),
  danger: [
    'bg-transparent text-[var(--kv-danger)] border border-[color:var(--kv-danger)]/30',
    'hover:bg-[color:var(--kv-danger)]/10',
    'active:translate-y-px',
    'disabled:opacity-35 disabled:cursor-not-allowed',
  ].join(' '),
  text: [
    'bg-transparent text-[var(--kv-accent)]',
    'hover:underline',
    'disabled:opacity-35 disabled:cursor-not-allowed',
  ].join(' '),
};

const sizes: Record<Size, string> = {
  sm: 'px-3 py-1.5 text-xs rounded-[var(--kv-r-sm)]',
  md: 'px-4 py-2.5 text-sm rounded-[var(--kv-r)]',
  lg: 'px-5 py-3 text-sm rounded-[var(--kv-r)]',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'primary', size = 'md', loading = false, fullWidth = false, className = '', children, disabled, ...rest }, ref) => (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={[
        'inline-flex items-center justify-center gap-2 font-medium',
        'transition-all duration-100 select-none cursor-pointer',
        'focus-visible:outline focus-visible:outline-1 focus-visible:outline-[var(--kv-accent)]',
        variants[variant],
        sizes[size],
        fullWidth ? 'w-full' : '',
        className,
      ].join(' ')}
      {...rest}
    >
      {loading ? <Spinner /> : children}
    </button>
  )
);

Button.displayName = 'Button';

function Spinner() {
  return (
    <span
      className="block w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin"
      aria-label="Loading"
    />
  );
}
