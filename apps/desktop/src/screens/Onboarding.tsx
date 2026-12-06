import { FormEvent, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '../components/ui';
import { ipc } from '../lib/ipc';
import { useVaultStore } from '../lib/store';

/**
 * First-launch onboarding: no vault file detected → master password setup wizard.
 * Devrules §8.4
 */

type Step = 'welcome' | 'create-password' | 'confirm' | 'done';

interface OnboardingProps {
  vaultPath: string;
  onComplete: () => void;
}

export function Onboarding({ vaultPath, onComplete }: OnboardingProps) {
  const { setLocked, setVaultPath, setMasterPassword } = useVaultStore();
  const [step, setStep] = useState<Step>('welcome');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const passwordStrong = password.length >= 12;

  async function createVault(e: FormEvent) {
    e.preventDefault();
    if (password !== confirm) { setError('Passwords do not match'); return; }
    if (!passwordStrong) { setError('Password must be at least 12 characters'); return; }
    setLoading(true);
    try {
      await ipc.unlockVault(password, vaultPath);
      setVaultPath(vaultPath);
      setMasterPassword(password);
      setLocked(false);
      setStep('done');
    } catch (err) {
      setError(String(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col items-center justify-center h-full bg-[var(--kv-bg)] px-8">
      <AnimatePresence mode="wait">
        {step === 'welcome' && (
          <motion.div key="welcome" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }} className="w-full max-w-sm text-center flex flex-col gap-6">
            <span className="w-16 h-16 rounded-[var(--kv-r-lg)] bg-[var(--kv-accent)] flex items-center justify-center mx-auto">
              <svg width="32" height="32" viewBox="0 0 32 32" fill="none" stroke="#0A0A0F" strokeWidth="2" strokeLinecap="round">
                <rect x="4" y="3" width="24" height="26" rx="4" />
                <circle cx="16" cy="16" r="4" />
              </svg>
            </span>
            <div>
              <h1 className="text-2xl font-bold text-[var(--kv-ink)] tracking-tight mb-2">Welcome to KrazzyVault</h1>
              <p className="text-sm text-[var(--kv-ink-2)] leading-relaxed">
                Your local-first, zero-knowledge password manager. Let's set up your master password to encrypt your vault.
              </p>
            </div>
            <Button fullWidth size="lg" onClick={() => setStep('create-password')}>Get started</Button>
          </motion.div>
        )}

        {(step === 'create-password' || step === 'confirm') && (
          <motion.form key="form" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }} onSubmit={createVault} className="w-full max-w-sm flex flex-col gap-5">
            <h2 className="text-xl font-bold text-[var(--kv-ink)] tracking-tight">Create master password</h2>
            <p className="text-xs text-[var(--kv-ink-2)]">
              This password encrypts your entire vault. It cannot be recovered if lost.
            </p>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium uppercase tracking-[0.08em] text-[var(--kv-ink-2)]">Master password</label>
              <div className="relative">
                <input
                  type={show ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); setError(''); }}
                  className="w-full bg-[var(--kv-surface-el)] border border-[var(--kv-border)] rounded-[var(--kv-r)] px-3 py-2.5 pr-10 text-sm font-mono text-[var(--kv-ink)] focus:outline-none focus:border-[var(--kv-accent)] transition-colors"
                  autoFocus
                  aria-label="Master password"
                />
                <button type="button" onClick={() => setShow(!show)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--kv-ink-3)]" aria-label={show ? 'Hide password' : 'Show password'}>
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                    <path d="M1 7s2.3-4.5 6-4.5S13 7 13 7s-2.3 4.5-6 4.5S1 7 1 7z" />
                    <circle cx="7" cy="7" r="1.5" />
                    {!show && <line x1="1" y1="1" x2="13" y2="13" />}
                  </svg>
                </button>
              </div>
              {password && (
                <div className="flex items-center gap-2">
                  <div className="flex-1 h-1 bg-[var(--kv-surface-el)] rounded-full overflow-hidden">
                    <div className="h-full rounded-full transition-all" style={{ width: `${Math.min((password.length / 20) * 100, 100)}%`, backgroundColor: passwordStrong ? 'var(--kv-accent)' : 'var(--kv-danger)' }} />
                  </div>
                  <span className="text-[11px] font-mono" style={{ color: passwordStrong ? 'var(--kv-accent)' : 'var(--kv-danger)' }}>
                    {passwordStrong ? 'Strong' : 'Too short'}
                  </span>
                </div>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium uppercase tracking-[0.08em] text-[var(--kv-ink-2)]">Confirm password</label>
              <input
                type={show ? 'text' : 'password'}
                value={confirm}
                onChange={(e) => { setConfirm(e.target.value); setError(''); }}
                className={['w-full bg-[var(--kv-surface-el)] border rounded-[var(--kv-r)] px-3 py-2.5 text-sm font-mono text-[var(--kv-ink)] focus:outline-none transition-colors',
                  error ? 'border-[var(--kv-danger)]' : 'border-[var(--kv-border)] focus:border-[var(--kv-accent)]',
                ].join(' ')}
                aria-label="Confirm master password"
              />
              {error && <p className="text-xs text-[var(--kv-danger)]">{error}</p>}
            </div>

            <Button type="submit" fullWidth size="lg" loading={loading} disabled={!password || !confirm || !passwordStrong}>
              Create vault
            </Button>

            <p className="text-[11px] text-[var(--kv-ink-3)] text-center">
              Write this password down and store it safely. There is no recovery option.
            </p>
          </motion.form>
        )}

        {step === 'done' && (
          <motion.div key="done" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="w-full max-w-sm text-center flex flex-col gap-6">
            <svg className="mx-auto" width="48" height="48" viewBox="0 0 48 48" fill="none" stroke="var(--kv-accent)" strokeWidth="2" strokeLinecap="round">
              <circle cx="24" cy="24" r="20" />
              <path d="M14 24l8 8 12-14" />
            </svg>
            <div>
              <h2 className="text-xl font-bold text-[var(--kv-ink)] mb-2">Vault created</h2>
              <p className="text-sm text-[var(--kv-ink-2)]">Your vault is ready. Start adding credentials.</p>
            </div>
            <Button fullWidth size="lg" onClick={onComplete}>Open vault</Button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
