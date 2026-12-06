import { useState } from 'react';
import { Button } from './Button';

interface ConflictModalProps {
  serverVersion: number;
  onKeepLocal: () => void;
  onUseServer: () => void;
}

/**
 * Shown when a push returns conflict: true.
 * Lets the user choose local or server version.
 * Both choices are destructive — we clearly label this.
 */
export function ConflictModal({ serverVersion, onKeepLocal, onUseServer }: ConflictModalProps) {
  const [choice, setChoice] = useState<'local' | 'server' | null>(null);

  return (
    /* Backdrop */
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="w-full max-w-sm mx-4 bg-[var(--kv-surface)] border border-[var(--kv-border-active)] rounded-[var(--kv-r-xl)] p-6 flex flex-col gap-5">

        {/* Icon + title */}
        <div className="flex items-start gap-3">
          <span className="w-8 h-8 rounded-[var(--kv-r-sm)] bg-[color:var(--kv-warning)]/15 flex items-center justify-center flex-shrink-0">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="var(--kv-warning)" strokeWidth="1.5" strokeLinecap="round">
              <path d="M8 2L1.5 14h13L8 2z" />
              <path d="M8 7v3.5M8 12v.5" />
            </svg>
          </span>
          <div>
            <h2 className="text-sm font-semibold text-[var(--kv-ink)]">Sync conflict</h2>
            <p className="text-xs text-[var(--kv-ink-2)] mt-0.5">
              The server has version {serverVersion} which differs from your local vault. Choose which to keep.
            </p>
          </div>
        </div>

        {/* Options */}
        <div className="flex flex-col gap-2">
          <button
            onClick={() => setChoice('local')}
            className={[
              'flex flex-col gap-0.5 px-4 py-3 rounded-[var(--kv-r)] border text-left transition-colors',
              choice === 'local'
                ? 'border-[var(--kv-accent)] bg-[var(--kv-accent-ghost)]'
                : 'border-[var(--kv-border)] bg-[var(--kv-surface-el)] hover:border-[var(--kv-border-active)]',
            ].join(' ')}
          >
            <span className="text-sm font-medium text-[var(--kv-ink)]">Keep my local vault</span>
            <span className="text-xs text-[var(--kv-ink-2)]">Overwrites the server with your current device's data</span>
          </button>

          <button
            onClick={() => setChoice('server')}
            className={[
              'flex flex-col gap-0.5 px-4 py-3 rounded-[var(--kv-r)] border text-left transition-colors',
              choice === 'server'
                ? 'border-[var(--kv-accent)] bg-[var(--kv-accent-ghost)]'
                : 'border-[var(--kv-border)] bg-[var(--kv-surface-el)] hover:border-[var(--kv-border-active)]',
            ].join(' ')}
          >
            <span className="text-sm font-medium text-[var(--kv-ink)]">Use server vault</span>
            <span className="text-xs text-[var(--kv-ink-2)]">Overwrites your local vault with the server's version {serverVersion}</span>
          </button>
        </div>

        <p className="text-xs text-[var(--kv-ink-3)]">
          Both options discard the other version. A local backup is made automatically before overwriting.
        </p>

        {/* Actions */}
        <div className="flex gap-2">
          <Button
            variant="ghost"
            size="sm"
            fullWidth
            disabled={!choice}
            onClick={() => {
              if (choice === 'local') onKeepLocal();
              else if (choice === 'server') onUseServer();
            }}
          >
            Confirm
          </Button>
        </div>
      </div>
    </div>
  );
}
