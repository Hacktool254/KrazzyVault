import { useEffect, useState } from 'react';
import { useVaultStore } from '../lib/store';
import { ipc } from '../lib/ipc';
import { Badge } from '../components/ui';
import { domainFromUrl, primaryUrl, relativeTime } from '../lib/utils';

export function EntryDetail() {
  const { activeDetail, clearSelection, setScreen, copiedFieldId, copyToClipboard, loadEntries } = useVaultStore();
  const [showPw, setShowPw] = useState(false);
  const [totpCode, setTotpCode] = useState<string | null>(null);
  const [totpSeconds, setTotpSeconds] = useState(30);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const entry = activeDetail;
  const url = primaryUrl(entry?.urls ?? null);
  const domain = url ? domainFromUrl(url) : entry?.title ?? '';

  // Live TOTP refresh every second (devrules §5.5)
  useEffect(() => {
    if (!entry?.id) return;
    let mounted = true;

    async function refreshTotp() {
      if (!entry) return;
      const totpSecret = entry.totpSecret?.trim() ?? null;
      if (totpSecret) {
        try {
          const code = await ipc.getTotpCode(totpSecret);
          if (mounted) setTotpCode(code);
        } catch { if (mounted) setTotpCode(null); }
      } else {
        if (mounted) setTotpCode(null);
      }
      if (mounted) setTotpSeconds(30 - (Math.floor(Date.now() / 1000) % 30));
    }

    refreshTotp();
    const interval = setInterval(refreshTotp, 1000);
    return () => { mounted = false; clearInterval(interval); };
  }, [entry?.id]);

  async function handleDelete() {
    if (!entry) return;
    if (!confirmDelete) { setConfirmDelete(true); return; }
    setDeleting(true);
    await ipc.deleteEntry(entry.id);
    await loadEntries();
    clearSelection();
  }

  if (!entry) return null;

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center gap-3 px-6 py-4 border-b border-[var(--kv-border)]">
        <button
          onClick={clearSelection}
          className="text-[var(--kv-ink-3)] hover:text-[var(--kv-ink)] transition-colors"
          aria-label="Back to vault"
        >
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
            <path d="M11 4L6 9l5 5" />
          </svg>
        </button>
        <div className="flex-1 flex items-center gap-3">
          <span className="w-7 h-7 rounded-[var(--kv-r-sm)] bg-[var(--kv-surface-el)] border border-[var(--kv-border)] flex items-center justify-center overflow-hidden">
            {url ? (
              <img src={`https://www.google.com/s2/favicons?domain=${url}&sz=32`} alt="" className="w-4 h-4" />
            ) : (
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-[var(--kv-ink-3)]">
                <rect x="1" y="1" width="10" height="10" rx="2" />
                <circle cx="6" cy="6" r="2" />
              </svg>
            )}
          </span>
          <h2 className="text-base font-semibold text-[var(--kv-ink)] truncate">{domain}</h2>
        </div>
        <button
          onClick={() => setScreen('edit-entry')}
          className="text-xs text-[var(--kv-ink-2)] hover:text-[var(--kv-accent)] transition-colors px-2 py-1 rounded-[var(--kv-r-sm)] hover:bg-[var(--kv-surface-el)]"
        >
          Edit
        </button>
      </div>

      {/* Fields */}
      <div className="flex-1 overflow-y-auto px-6 py-4 flex flex-col gap-0.5">

        <Field
          label="Username"
          value={entry.username ?? '—'}
          canCopy={!!entry.username}
          copied={copiedFieldId === 'username'}
          onCopy={() => copyToClipboard(entry.username!, 'username')}
        />

        <Field
          label="Password"
          value={showPw ? entry.password : '•'.repeat(Math.min(entry.password.length, 20))}
          mono
          canCopy
          copied={copiedFieldId === 'password'}
          onCopy={() => copyToClipboard(entry.password, 'password')}
          suffix={
            <button onClick={() => setShowPw(!showPw)} className="text-[var(--kv-ink-3)] hover:text-[var(--kv-ink)] transition-colors">
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                {showPw
                  ? <><path d="M1 7s2.3-4.5 6-4.5S13 7 13 7s-2.3 4.5-6 4.5S1 7 1 7z" /><circle cx="7" cy="7" r="1.5" /><line x1="1" y1="1" x2="13" y2="13" /></>
                  : <><path d="M1 7s2.3-4.5 6-4.5S13 7 13 7s-2.3 4.5-6 4.5S1 7 1 7z" /><circle cx="7" cy="7" r="1.5" /></>}
              </svg>
            </button>
          }
        />

        {url && (
          <Field
            label="Website"
            value={url}
            accent
            suffix={
              <a href={url} target="_blank" rel="noreferrer" className="text-[var(--kv-ink-3)] hover:text-[var(--kv-accent)] transition-colors">
                <svg width="13" height="13" viewBox="0 0 13 13" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                  <path d="M5 2H2a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V8" />
                  <path d="M8 1h4v4" />
                  <line x1="12" y1="1" x2="5.5" y2="7.5" />
                </svg>
              </a>
            }
          />
        )}

        {/* TOTP (placeholder — real impl needs secret stored in entry) */}
        <div className="py-3 border-b border-[var(--kv-border)]">
          <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--kv-ink-3)] mb-2">TOTP Code</p>
          <div className="flex items-center gap-4">
            <span className="font-mono text-3xl font-bold text-[var(--kv-ink)] tracking-widest">
              {totpCode ?? '— — —'}
            </span>
            <div className="flex flex-col items-center gap-1">
              <svg width="28" height="28" viewBox="0 0 28 28">
                <circle cx="14" cy="14" r="11" fill="none" stroke="var(--kv-surface-el)" strokeWidth="2.5" />
                <circle
                  cx="14" cy="14" r="11" fill="none"
                  stroke="var(--kv-accent)" strokeWidth="2.5"
                  strokeDasharray={`${(totpSeconds / 30) * 69.1} 69.1`}
                  strokeLinecap="round"
                  transform="rotate(-90 14 14)"
                  style={{ transition: 'stroke-dasharray 1s linear' }}
                />
              </svg>
              <span className="text-[10px] font-mono text-[var(--kv-ink-3)]">{totpSeconds}s</span>
            </div>
            {totpCode && (
              <button onClick={() => copyToClipboard(totpCode, 'totp')} className="text-[var(--kv-ink-3)] hover:text-[var(--kv-accent)] transition-colors ml-auto">
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                  <rect x="4" y="4" width="8" height="8" rx="1.5" />
                  <path d="M2 10V3a1 1 0 0 1 1-1h7" />
                </svg>
              </button>
            )}
          </div>
        </div>

        {entry.notes && (
          <Field label="Notes" value={entry.notes} selectable />
        )}

        {entry.tags && (
          <div className="py-3 border-b border-[var(--kv-border)]">
            <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--kv-ink-3)] mb-2">Tags</p>
            <div className="flex flex-wrap gap-1.5">
              {entry.tags.split(',').map((tag) => (
                <Badge key={tag.trim()} variant="default">{tag.trim()}</Badge>
              ))}
            </div>
          </div>
        )}

        <div className="py-3">
          <p className="text-xs text-[var(--kv-ink-3)]">
            Modified {relativeTime(entry.id)} · Created {relativeTime(entry.id)}
          </p>
        </div>

        {/* Delete */}
        <div className="pt-4 mt-auto">
          <button
            onClick={handleDelete}
            disabled={deleting}
            className="text-sm text-[var(--kv-danger)] hover:underline disabled:opacity-50 transition-colors"
          >
            {confirmDelete ? 'Confirm — delete this entry?' : 'Delete entry'}
          </button>
        </div>
      </div>
    </div>
  );
}

function Field({
  label, value, mono = false, accent = false, selectable = false,
  canCopy = false, copied = false, onCopy, suffix,
}: {
  label: string;
  value: string;
  mono?: boolean;
  accent?: boolean;
  selectable?: boolean;
  canCopy?: boolean;
  copied?: boolean;
  onCopy?: () => void;
  suffix?: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between py-3 border-b border-[var(--kv-border)] gap-4">
      <div className="flex flex-col gap-1 min-w-0">
        <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--kv-ink-3)]">{label}</p>
        <p className={[
          'text-sm truncate',
          mono ? 'font-mono' : '',
          accent ? 'text-[var(--kv-accent)]' : 'text-[var(--kv-ink)]',
          selectable ? 'kv-selectable' : '',
        ].join(' ')}>
          {value}
        </p>
      </div>
      <div className="flex items-center gap-2 flex-shrink-0">
        {suffix}
        {canCopy && (
          <button
            onClick={onCopy}
            className="text-[var(--kv-ink-3)] hover:text-[var(--kv-accent)] transition-colors"
            title="Copy"
          >
            {copied ? (
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="var(--kv-accent)" strokeWidth="1.5" strokeLinecap="round">
                <path d="M2 7l3.5 3.5L12 3" />
              </svg>
            ) : (
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                <rect x="4" y="4" width="8" height="8" rx="1.5" />
                <path d="M2 10V3a1 1 0 0 1 1-1h7" />
              </svg>
            )}
          </button>
        )}
      </div>
    </div>
  );
}
