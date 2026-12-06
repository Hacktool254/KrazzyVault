import { FormEvent, useState } from 'react';
import { useVaultStore } from '../lib/store';
import { ipc, CreateEntryRequest } from '../lib/ipc';
import { Button, Input } from '../components/ui';
import { passwordScore, scoreLabel } from '../lib/utils';

export function AddEntry() {
  const { setScreen, loadEntries, activeDetail } = useVaultStore();
  const isEdit = !!activeDetail;

  const [form, setForm] = useState<CreateEntryRequest>({
    title: activeDetail?.title ?? '',
    urls: activeDetail?.urls ?? '',
    username: activeDetail?.username ?? '',
    password: activeDetail?.password ?? '',
    notes: activeDetail?.notes ?? '',
    totpSecret: activeDetail?.totpSecret ?? '',
    folderId: activeDetail?.folderId ?? null,
    tags: activeDetail?.tags ?? '',
  });
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [generatingPw, setGeneratingPw] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<keyof CreateEntryRequest, string>>>({});

  const score = passwordScore(form.password ?? '');
  const { label: strengthLabel, color: strengthColor } = scoreLabel(score);

  function set(field: keyof CreateEntryRequest, val: string) {
    setForm((f) => ({ ...f, [field]: val }));
    setErrors((e) => ({ ...e, [field]: undefined }));
  }

  function validate(): boolean {
    const errs: typeof errors = {};
    if (!form.title.trim()) errs.title = 'Site name is required';
    if (!form.password.trim()) errs.password = 'Password is required';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  async function generatePassword() {
    setGeneratingPw(true);
    try {
      const pw = await ipc.generatePassword({ length: 18, uppercase: true, lowercase: true, digits: true, symbols: true, excludeAmbiguous: true, customChars: null });
      set('password', pw);
    } finally {
      setGeneratingPw(false);
    }
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      const payload = { ...form, totpSecret: form.totpSecret?.trim() || null };
      if (isEdit && activeDetail) {
        await ipc.updateEntry(activeDetail.id, payload);
      } else {
        await ipc.createEntry(payload);
      }
      await loadEntries();
      setScreen('vault-list');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--kv-border)]">
        <div className="flex items-center gap-3">
          <button onClick={() => setScreen(isEdit ? 'entry-detail' : 'vault-list')} className="text-[var(--kv-ink-3)] hover:text-[var(--kv-ink)] transition-colors">
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M11 4L6 9l5 5" /></svg>
          </button>
          <h2 className="text-base font-semibold text-[var(--kv-ink)]">
            {isEdit ? 'Edit entry' : 'New entry'}
          </h2>
        </div>
        <Button size="sm" onClick={handleSave} loading={loading}>Save</Button>
      </div>

      {/* Form */}
      <form onSubmit={handleSave} className="flex-1 overflow-y-auto px-6 py-5 flex flex-col gap-5">
        <Input
          label="Site name"
          value={form.title}
          onChange={(e) => set('title', e.target.value)}
          error={errors.title}
          placeholder="e.g. GitHub"
          autoFocus
        />

        <Input
          label="URL"
          type="url"
          value={form.urls ?? ''}
          onChange={(e) => set('urls', e.target.value)}
          placeholder="https://github.com"
        />

        <Input
          label="Username"
          value={form.username ?? ''}
          onChange={(e) => set('username', e.target.value)}
          placeholder="you@example.com"
          autoComplete="off"
        />

        {/* Password field */}
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-medium text-[var(--kv-ink-2)] uppercase tracking-[0.08em]">Password</label>
          <div className="relative">
            <input
              type={showPw ? 'text' : 'password'}
              value={form.password}
              onChange={(e) => set('password', e.target.value)}
              autoComplete="new-password"
              className={[
                'w-full bg-[var(--kv-surface-el)] text-[var(--kv-ink)] font-mono',
                'border rounded-[var(--kv-r)] px-3 py-2.5 pr-20 text-sm',
                'placeholder:text-[var(--kv-ink-3)]',
                'focus:outline-none focus:border-[var(--kv-accent)] transition-colors',
                errors.password ? 'border-[var(--kv-danger)]' : 'border-[var(--kv-border)]',
              ].join(' ')}
              placeholder="Enter or generate password"
            />
            <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
              <button type="button" onClick={() => setShowPw(!showPw)} className="p-1 text-[var(--kv-ink-3)] hover:text-[var(--kv-ink)] transition-colors">
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                  <path d="M1 7s2.3-4.5 6-4.5S13 7 13 7s-2.3 4.5-6 4.5S1 7 1 7z" />
                  <circle cx="7" cy="7" r="1.5" />
                  {!showPw && <line x1="1" y1="1" x2="13" y2="13" />}
                </svg>
              </button>
              <button type="button" onClick={generatePassword} disabled={generatingPw} className="p-1 text-[var(--kv-ink-3)] hover:text-[var(--kv-accent)] transition-colors disabled:opacity-50">
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                  <path d="M12 2v4H8" />
                  <path d="M12 6A6 6 0 1 1 8 2" />
                </svg>
              </button>
            </div>
          </div>
          {errors.password && <p className="text-xs text-[var(--kv-danger)]">{errors.password}</p>}
          {/* Strength bar */}
          {form.password && (
            <div className="flex items-center gap-2 mt-0.5">
              <div className="flex-1 h-1 bg-[var(--kv-surface-el)] rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{ width: `${score}%`, backgroundColor: strengthColor }}
                />
              </div>
              <span className="text-[11px] font-mono" style={{ color: strengthColor }}>{strengthLabel}</span>
            </div>
          )}
        </div>

        <Input
          label="TOTP secret (optional)"
          value={form.totpSecret ?? ''}
          onChange={(e) => set('totpSecret', e.target.value)}
          placeholder="Base32 secret key (e.g. JBSWY3DP…)"
          hint="Paste the secret key from your authenticator app setup page"
          suffix={
            <button type="button" className="text-[var(--kv-ink-3)] hover:text-[var(--kv-accent)] transition-colors">
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                <rect x="1" y="1" width="5" height="5" rx="1" /><rect x="8" y="1" width="5" height="5" rx="1" />
                <rect x="1" y="8" width="5" height="5" rx="1" /><rect x="9" y="9" width="1.5" height="1.5" />
                <path d="M8 10h2M10 8v2M12 8v2M12 10v2" />
              </svg>
            </button>
          }
        />

        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-medium text-[var(--kv-ink-2)] uppercase tracking-[0.08em]">Notes</label>
          <textarea
            value={form.notes ?? ''}
            onChange={(e) => set('notes', e.target.value)}
            rows={3}
            placeholder="Optional notes…"
            className={[
              'w-full bg-[var(--kv-surface-el)] text-[var(--kv-ink)]',
              'border border-[var(--kv-border)] rounded-[var(--kv-r)]',
              'px-3 py-2.5 text-sm resize-none',
              'placeholder:text-[var(--kv-ink-3)]',
              'focus:outline-none focus:border-[var(--kv-accent)] transition-colors kv-selectable',
            ].join(' ')}
          />
        </div>

        <Input
          label="Tags (comma-separated)"
          value={form.tags ?? ''}
          onChange={(e) => set('tags', e.target.value)}
          placeholder="work, dev-tools, finance"
          hint="Used for filtering in the vault list"
        />
      </form>
    </div>
  );
}
