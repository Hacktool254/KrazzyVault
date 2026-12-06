import { ReactNode } from 'react';

type BadgeVariant = 'default' | 'teal' | 'danger' | 'warning' | 'success';

const styles: Record<BadgeVariant, string> = {
  default:  'bg-[var(--kv-surface-el)] text-[var(--kv-ink-2)] border border-[var(--kv-border)]',
  teal:     'bg-[var(--kv-accent-ghost)] text-[var(--kv-accent)]',
  danger:   'bg-[color:var(--kv-danger)]/15 text-[var(--kv-danger)]',
  warning:  'bg-[color:var(--kv-warning)]/15 text-[var(--kv-warning)]',
  success:  'bg-[color:var(--kv-success)]/15 text-[var(--kv-success)]',
};

interface BadgeProps {
  variant?: BadgeVariant;
  children: ReactNode;
  dot?: boolean;
  className?: string;
}

export function Badge({ variant = 'default', children, dot = false, className = '' }: BadgeProps) {
  return (
    <span
      className={[
        'inline-flex items-center gap-1.5 px-2 py-0.5',
        'text-[11px] font-mono uppercase tracking-[0.06em]',
        'rounded-[var(--kv-r-full)] whitespace-nowrap',
        styles[variant],
        className,
      ].join(' ')}
    >
      {dot && (
        <span
          className="w-1.5 h-1.5 rounded-full bg-current flex-shrink-0"
          aria-hidden="true"
        />
      )}
      {children}
    </span>
  );
}
