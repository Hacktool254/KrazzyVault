import { useEffect, useState, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ipc, PasswordOptions } from '../lib/ipc';
import { Button } from '../components/ui';
import { passwordScore, scoreLabel } from '../lib/utils';

type Mode = 'password' | 'passphrase';

const defaultOpts: PasswordOptions = {
  length: 18,
  uppercase: true,
  lowercase: true,
  digits: true,
  symbols: true,
  excludeAmbiguous: true,
  customChars: null,
};

interface HistoryEntry { value: string; ts: number }

const MAX_HISTORY = 20;

export function Generator() {
  const [mode, setMode] = useState<Mode>('password');
  const [opts, setOpts] = useState<PasswordOptions>(defaultOpts);
  const [generated, setGenerated] = useState('');
  const [passphraseOpts, setPassphraseOpts] = useState({ wordCount: 4, separator: '-', capitalize: true });
  const [copied, setCopied] = useState(false);
  const [clipboardCountdown, setClipboardCountdown] = useState<number | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const score = passwordScore(generated);
  const { label: strengthLabel, color: strengthColor } = scoreLabel(score);

  const generate = useCallback(async () => {
    let pw = '';
    if (mode === 'password') {
      pw = await ipc.generatePassword(opts);
    } else {
      pw = await ipc.generatePassphrase(passphraseOpts);
    }
    setGenerated(pw);
    setCopied(false);
    // Add to history
    setHistory((h) => [{ value: pw, ts: Date.now() }, ...h].slice(0, MAX_HISTORY));
  }, [mode, opts, passphraseOpts]);

  useEffect(() => { generate(); }, [mode]);

  function copy(value?: string) {
    const target = value ?? generated;
    navigator.clipboard.writeText(target);
    setCopied(true);

    // Auto-clear clipboard after 30s (devrules §3.3)
    if (countdownRef.current) clearInterval(countdownRef.current);
    setClipboardCountdown(30);
    countdownRef.current = setInterval(() => {
      setClipboardCountdown((c) => {
        if (c === null || c <= 1) {
          clearInterval(countdownRef.current!);
          navigator.clipboard.writeText('');
          setCopied(false);
          return null;
        }
        return c - 1;
      });
    }, 1000);
  }

  useEffect(() => () => { if (countdownRef.current) clearInterval(countdownRef.current); }, []);

  function setOpt<K extends keyof PasswordOptions>(k: K, v: PasswordOptions[K]) {
    setOpts((o) => ({ ...o, [k]: v }));
  }

  return (
    <div className="flex h-full">
      <div className="flex-1 flex flex-col px-6 py-6 gap-5 overflow-y-auto">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-[var(--kv-ink)] tracking-tight">Generator</h2>
          <button
            onClick={() => setShowHistory(true)}
            className="text-xs text-[var(--kv-ink-2)] hover:text-[var(--kv-accent)] transition-colors font-mono"
          >
            History ({history.length})
          </button>
        </div>

        {/* Mode toggle */}
        <div className="flex gap-1 bg-[var(--kv-surface)] border border-[var(--kv-border)] rounded-[var(--kv-r)] p-1 w-fit">
          {(['password', 'passphrase'] as Mode[]).map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={[
                'px-4 py-1.5 text-xs font-medium rounded-[var(--kv-r-sm)] transition-colors capitalize',
                mode === m ? 'bg-[var(--kv-accent)] text-[var(--kv-bg)]' : 'text-[var(--kv-ink-2)] hover:text-[var(--kv-ink)]',
              ].join(' ')}
            >
              {m}
            </button>
          ))}
        </div>

        {/* Output card */}
        <div className="bg-[var(--kv-surface)] border border-[var(--kv-border)] rounded-[var(--kv-r-lg)] p-4 flex flex-col gap-3">
          <div className="flex items-start justify-between gap-4">
            <p className="font-mono text-base text-[var(--kv-ink)] break-all leading-relaxed flex-1 kv-selectable">
              {generated || '—'}
            </p>
            <div className="flex gap-2 flex-shrink-0">
              <button onClick={generate} className="p-1.5 rounded-[var(--kv-r-sm)] text-[var(--kv-ink-3)] hover:text-[var(--kv-ink)] hover:bg-[var(--kv-surface-el)] transition-colors" title="Regenerate">
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                  <path d="M12 2v4H8" /><path d="M12 6A6 6 0 1 1 8 2" />
                </svg>
              </button>
              <button
                onClick={() => copy()}
                className="p-1.5 rounded-[var(--kv-r-sm)] text-[var(--kv-ink-3)] hover:text-[var(--kv-accent)] hover:bg-[var(--kv-surface-el)] transition-colors"
                title={clipboardCountdown ? `Clears in ${clipboardCountdown}s` : 'Copy'}
              >
                {copied
                  ? <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="var(--kv-accent)" strokeWidth="1.5" strokeLinecap="round"><path d="M2 7l3.5 3.5L12 3" /></svg>
                  : <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><rect x="4" y="4" width="8" height="8" rx="1.5" /><path d="M2 10V3a1 1 0 0 1 1-1h7" /></svg>}
              </button>
            </div>
          </div>
          {clipboardCountdown !== null && (
            <p className="text-[11px] font-mono" style={{ color: 'var(--kv-warning)' }}>
              Clipboard clears in {clipboardCountdown}s
            </p>
          )}
          {generated && mode === 'password' && (
            <div>
              <div className="w-full h-1 bg-[var(--kv-surface-el)] rounded-full overflow-hidden">
                <div className="h-full rounded-full transition-all duration-500" style={{ width: `${score}%`, backgroundColor: strengthColor }} />
              </div>
              <p className="text-[11px] font-mono mt-1" style={{ color: strengthColor }}>
                {strengthLabel} · {Math.round((score / 100) * 80)} bits entropy
              </p>
            </div>
          )}
        </div>

        {/* Controls */}
        <div className="flex flex-col gap-0 border border-[var(--kv-border)] rounded-[var(--kv-r-lg)] overflow-hidden">
          {mode === 'password' ? (
            <>
              <div className="flex items-center gap-4 px-4 py-3 border-b border-[var(--kv-border)]">
                <span className="text-sm text-[var(--kv-ink)] flex-1">Length</span>
                <span className="font-mono text-sm text-[var(--kv-accent)] w-6 text-right">{opts.length}</span>
                <input type="range" min={8} max={64} value={opts.length} onChange={(e) => setOpt('length', +e.target.value)} className="w-28 accent-[var(--kv-accent)]" />
              </div>
              <ToggleRow label="Uppercase (A–Z)" checked={opts.uppercase} onChange={(v) => setOpt('uppercase', v)} />
              <ToggleRow label="Lowercase (a–z)" checked={opts.lowercase} onChange={(v) => setOpt('lowercase', v)} />
              <ToggleRow label="Numbers (0–9)" checked={opts.digits} onChange={(v) => setOpt('digits', v)} />
              <ToggleRow label="Symbols (!@#$)" checked={opts.symbols} onChange={(v) => setOpt('symbols', v)} />
              <ToggleRow label="Exclude ambiguous (I, l, 0, O)" checked={opts.excludeAmbiguous} onChange={(v) => setOpt('excludeAmbiguous', v)} last />
            </>
          ) : (
            <>
              <div className="flex items-center gap-4 px-4 py-3 border-b border-[var(--kv-border)]">
                <span className="text-sm text-[var(--kv-ink)] flex-1">Word count</span>
                <span className="font-mono text-sm text-[var(--kv-accent)] w-4 text-right">{passphraseOpts.wordCount}</span>
                <input type="range" min={3} max={8} value={passphraseOpts.wordCount} onChange={(e) => setPassphraseOpts((o) => ({ ...o, wordCount: +e.target.value }))} className="w-28 accent-[var(--kv-accent)]" />
              </div>
              <div className="flex items-center gap-4 px-4 py-3 border-b border-[var(--kv-border)]">
                <span className="text-sm text-[var(--kv-ink)] flex-1">Separator</span>
                <select value={passphraseOpts.separator} onChange={(e) => setPassphraseOpts((o) => ({ ...o, separator: e.target.value }))} className="bg-[var(--kv-surface-el)] border border-[var(--kv-border)] rounded-[var(--kv-r-sm)] px-2 py-1 text-sm text-[var(--kv-ink)]">
                  {['-', '.', '_', ' ', '#'].map((s) => <option key={s} value={s}>{s === ' ' ? 'space' : s}</option>)}
                </select>
              </div>
              <ToggleRow label="Capitalize words" checked={passphraseOpts.capitalize} onChange={(v) => setPassphraseOpts((o) => ({ ...o, capitalize: v }))} last />
            </>
          )}
        </div>

        <Button fullWidth size="lg" onClick={generate}>Generate new</Button>
      </div>

      {/* History drawer */}
      <AnimatePresence>
        {showHistory && (
          <>
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-40 bg-black/40"
              onClick={() => setShowHistory(false)}
            />
            <motion.aside
              initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              className="fixed right-0 top-0 h-full w-72 z-50 bg-[var(--kv-surface)] border-l border-[var(--kv-border)] flex flex-col"
            >
              <div className="flex items-center justify-between px-4 py-4 border-b border-[var(--kv-border)]">
                <h3 className="text-sm font-semibold text-[var(--kv-ink)]">Recent passwords</h3>
                <button onClick={() => setShowHistory(false)} className="text-[var(--kv-ink-3)] hover:text-[var(--kv-ink)] transition-colors">
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M12 4L4 12M4 4l8 8" /></svg>
                </button>
              </div>
              <div className="flex-1 overflow-y-auto">
                {history.length === 0 ? (
                  <p className="text-xs text-[var(--kv-ink-3)] text-center mt-8">No history yet</p>
                ) : history.map((h, i) => (
                  <div key={i} className="flex items-center justify-between px-4 py-2.5 border-b border-[var(--kv-border)] gap-2">
                    <span className="font-mono text-xs text-[var(--kv-ink)] truncate flex-1">{h.value}</span>
                    <button onClick={() => copy(h.value)} className="text-[var(--kv-ink-3)] hover:text-[var(--kv-accent)] flex-shrink-0 transition-colors" title="Copy">
                      <svg width="13" height="13" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><rect x="4" y="4" width="8" height="8" rx="1.5" /><path d="M2 10V3a1 1 0 0 1 1-1h7" /></svg>
                    </button>
                  </div>
                ))}
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

function ToggleRow({ label, checked, onChange, last = false }: { label: string; checked: boolean; onChange: (v: boolean) => void; last?: boolean }) {
  return (
    <label className={['flex items-center justify-between px-4 py-3 cursor-pointer hover:bg-[var(--kv-surface-el)] transition-colors', !last ? 'border-b border-[var(--kv-border)]' : ''].join(' ')}>
      <span className="text-sm text-[var(--kv-ink)]">{label}</span>
      <input type="checkbox" className="sr-only peer" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="relative w-9 h-5 rounded-full bg-[var(--kv-surface)] border border-[var(--kv-border)] peer-checked:bg-[var(--kv-accent)] peer-checked:border-[var(--kv-accent)] transition-colors flex items-center">
        <span className={['absolute w-3.5 h-3.5 rounded-full transition-all duration-200', checked ? 'bg-[var(--kv-bg)] translate-x-[18px]' : 'bg-[var(--kv-ink-3)] translate-x-0.5'].join(' ')} />
      </span>
    </label>
  );
}
