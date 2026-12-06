import { FormEvent, useState } from 'react';
import { Button } from '../components/ui';
import { ipc } from '../lib/ipc';
import { useVaultStore } from '../lib/store';

interface UnlockProps {
  onUnlocked?: () => void;
}

export function Unlock({ onUnlocked }: UnlockProps) {
  const { setScreen, setLocked, setVaultPath, vaultPath, setMasterPassword } = useVaultStore();
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [attempts, setAttempts] = useState(5);

  async function handleUnlock(e: FormEvent) {
    e.preventDefault();
    if (!password) return;
    setLoading(true);
    setError('');
    try {
      const path = vaultPath || `${await defaultVaultPath()}`;
      await ipc.unlockVault(password, path);
      setVaultPath(path);
      setMasterPassword(password);   // held in memory for sync
      setLocked(false);
      setScreen('vault-list');
      onUnlocked?.();
    } catch {
      const remaining = attempts - 1;
      setAttempts(remaining);
      setError(remaining > 0 ? 'Incorrect password.' : 'Vault locked — too many attempts.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col items-center justify-center h-full px-8 bg-[var(--kv-bg)]">
      <div className="w-full max-w-sm flex flex-col gap-8">

        {/* Wordmark */}
        <div>
          <div className="flex items-center gap-2.5 mb-1.5">
            <span className="w-8 h-8 rounded-[var(--kv-r-sm)] bg-[var(--kv-accent)] flex items-center justify-center flex-shrink-0">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#0A0A0F" strokeWidth="2" strokeLinecap="round">
                <rect x="2" y="1.5" width="12" height="13" rx="2.5" />
                <circle cx="8" cy="8" r="2" />
              </svg>
            </span>
            <h1 className="text-2xl font-bold text-[var(--kv-ink)] tracking-tight">KrazzyVault</h1>
          </div>
          <p className="text-sm text-[var(--kv-ink-2)] pl-[42px]">Your vault is locked</p>
        </div>

        {/* Lock icon */}
        <svg
          className="mx-auto text-[var(--kv-ink-3)]"
          width="56" height="56" viewBox="0 0 56 56" fill="none"
          stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"
        >
          <rect x="10" y="24" width="36" height="28" rx="6" />
          <path d="M18 24V18a10 10 0 0 1 20 0v6" />
          <circle cx="28" cy="38" r="3" />
          <path d="M28 41v4" />
        </svg>

        {/* Form */}
        <form onSubmit={handleUnlock} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="master-pw" className="text-xs font-medium text-[var(--kv-ink-2)] uppercase tracking-[0.08em]">
              Master password
            </label>
            <div className="relative">
              <input
                id="master-pw"
                type={show ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoFocus
                className={[
                  'w-full bg-[var(--kv-surface-el)] text-[var(--kv-ink)] font-mono',
                  'border rounded-[var(--kv-r)] px-3 py-2.5 pr-10 text-sm',
                  'placeholder:text-[var(--kv-ink-3)]',
                  'focus:outline-none focus:border-[var(--kv-accent)]',
                  'transition-colors duration-100',
                  error ? 'border-[var(--kv-danger)]' : 'border-[var(--kv-border)]',
                ].join(' ')}
                placeholder="Enter master password"
              />
              <button
                type="button"
                onClick={() => setShow(!show)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--kv-ink-3)] hover:text-[var(--kv-ink)] transition-colors"
                aria-label={show ? 'Hide password' : 'Show password'}
              >
                {show ? (
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                    <path d="M2 8s2.5-5 6-5 6 5 6 5-2.5 5-6 5-6-5-6-5z" />
                    <circle cx="8" cy="8" r="1.5" />
                    <line x1="2" y1="2" x2="14" y2="14" />
                  </svg>
                ) : (
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                    <path d="M2 8s2.5-5 6-5 6 5 6 5-2.5 5-6 5-6-5-6-5z" />
                    <circle cx="8" cy="8" r="1.5" />
                  </svg>
                )}
              </button>
            </div>
            {error && <p className="text-xs text-[var(--kv-danger)]">{error}</p>}
            <p className="text-xs text-[var(--kv-ink-3)]">
              Forgot password? You will need to reset your vault.
            </p>
          </div>

          <Button type="submit" fullWidth size="lg" loading={loading}>
            Unlock Vault
          </Button>
        </form>

        {/* Attempts */}
        {attempts < 5 && (
          <p className="text-center text-[11px] text-[var(--kv-ink-3)]">
            {attempts} attempt{attempts !== 1 ? 's' : ''} remaining before lockout
          </p>
        )}
      </div>
    </div>
  );
}

async function defaultVaultPath(): Promise<string> {
  // Returns the OS-appropriate default vault path at runtime
  const { appDataDir } = await import('@tauri-apps/api/path');
  return `${await appDataDir()}vault.kvdb`;
}
