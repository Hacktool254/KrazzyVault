import { InputHTMLAttributes, ReactNode, forwardRef } from 'react';

interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'prefix'> {
  label?: string;
  error?: string;
  hint?: string;
  suffix?: ReactNode;
  prefix?: ReactNode;
  mono?: boolean;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, hint, suffix, prefix, mono = false, className = '', id, ...rest }, ref) => {
    const inputId = id ?? label?.toLowerCase().replace(/\s+/g, '-');

    return (
      <div className="flex flex-col gap-1.5">
        {label && (
          <label
            htmlFor={inputId}
            className="text-xs font-medium text-[var(--kv-ink-2)] uppercase tracking-[0.08em]"
          >
            {label}
          </label>
        )}
        <div className="relative flex items-center">
          {prefix && (
            <span className="absolute left-3 text-[var(--kv-ink-3)] pointer-events-none">
              {prefix}
            </span>
          )}
          <input
            ref={ref}
            id={inputId}
            className={[
              'w-full bg-[var(--kv-surface-el)] text-[var(--kv-ink)]',
              'border border-[var(--kv-border)] rounded-[var(--kv-r)]',
              'px-3 py-2.5 text-sm transition-colors duration-100',
              'placeholder:text-[var(--kv-ink-3)]',
              'focus:outline-none focus:border-[var(--kv-accent)]',
              error ? 'border-[var(--kv-danger)]' : '',
              mono ? 'font-mono' : '',
              prefix ? 'pl-9' : '',
              suffix ? 'pr-9' : '',
              className,
            ].join(' ')}
            {...rest}
          />
          {suffix && (
            <span className="absolute right-3 text-[var(--kv-ink-3)]">
              {suffix}
            </span>
          )}
        </div>
        {error && (
          <p className="text-xs text-[var(--kv-danger)]">{error}</p>
        )}
        {hint && !error && (
          <p className="text-xs text-[var(--kv-ink-3)]">{hint}</p>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';
