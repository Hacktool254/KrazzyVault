import { InputHTMLAttributes } from 'react';

interface ToggleProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: string;
  description?: string;
}

export function Toggle({ label, description, className = '', ...rest }: ToggleProps) {
  return (
    <label className={['flex items-center justify-between gap-4 cursor-pointer py-2.5', className].join(' ')}>
      <span className="flex flex-col gap-0.5">
        <span className="text-sm text-[var(--kv-ink)]">{label}</span>
        {description && (
          <span className="text-xs text-[var(--kv-ink-3)]">{description}</span>
        )}
      </span>
      <input type="checkbox" className="sr-only peer" {...rest} />
      {/* Track */}
      <span
        className={[
          'relative flex-shrink-0 w-10 h-5.5 rounded-full transition-colors duration-200',
          'bg-[var(--kv-surface-el)] border border-[var(--kv-border)]',
          'peer-checked:bg-[var(--kv-accent)] peer-checked:border-[var(--kv-accent)]',
          'peer-focus-visible:outline peer-focus-visible:outline-1 peer-focus-visible:outline-[var(--kv-accent)]',
        ].join(' ')}
        aria-hidden="true"
      >
        {/* Thumb */}
        <span
          className={[
            'absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-[var(--kv-ink-3)]',
            'transition-all duration-200',
            'peer-checked:translate-x-[18px] peer-checked:bg-[var(--kv-bg)]',
          ].join(' ')}
        />
      </span>
    </label>
  );
}
