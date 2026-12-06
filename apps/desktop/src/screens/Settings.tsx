import { useState, useEffect } from 'react';
import { Toggle } from '../components/ui';
import { useVaultStore } from '../lib/store';
import { relativeTime } from '../lib/utils';
import { KVTheme, PRESET_THEMES, applyTheme, exportThemeJson, importThemeJson } from '../lib/theme';
import { ipc } from '../lib/ipc';

interface SettingsProps {
  onSyncNow?: () => void;
  onPull?: () => void;
}

type Tab = 'security' | 'themes' | 'backup' | 'about';

export function Settings({ onSyncNow, onPull }: SettingsProps) {
  const { syncEnabled, setSyncEnabled, sync } = useVaultStore();
  const [tab, setTab] = useState<Tab>('security');
  const [biometric, setBiometric] = useState(true);
  const [animations, setAnimations] = useState(true);
  const [autoBackup, setAutoBackup] = useState(true);
  const [autoLockMins] = useState(5);
  const [activeThemeKey, setActiveThemeKey] = useState('midnight');
  const [customTheme, setCustomTheme] = useState<KVTheme>({ ...PRESET_THEMES.midnight });
  const [extensionId, setExtensionId] = useState('');
  const [registeringHost, setRegisteringHost] = useState(false);
  const [registerMsg, setRegisterMsg] = useState<string | null>(null);

  // Load persisted extension ID on mount
  useEffect(() => {
    ipc.getSetting('extensionId').then((v) => {
      if (v) setExtensionId(v);
    }).catch(() => {});
  }, []);

  async function handleRegisterHost() {
    if (!extensionId.trim()) return;
    setRegisteringHost(true);
    setRegisterMsg(null);
    try {
      await ipc.registerNativeHost(extensionId.trim());
      setRegisterMsg('Native host registered successfully.');
    } catch (e: unknown) {
      setRegisterMsg(`Error: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setRegisteringHost(false);
    }
  }

  // Load persisted theme on mount
  useEffect(() => {
    ipc.getSetting('activeTheme').then((v) => {
      if (v && PRESET_THEMES[v]) {
        setActiveThemeKey(v);
        applyTheme(PRESET_THEMES[v]);
      }
    }).catch(() => {});
  }, []);

  function selectPreset(key: string) {
    setActiveThemeKey(key);
    const t = PRESET_THEMES[key];
    setCustomTheme({ ...t });
    applyTheme(t);
    ipc.setSetting('activeTheme', key).catch(() => {});
  }

  function applyCustom() {
    applyTheme(customTheme);
    ipc.setSetting('activeTheme', 'custom').catch(() => {});
    ipc.setSetting('customTheme', JSON.stringify(customTheme)).catch(() => {});
  }

  function exportTheme() {
    const blob = new Blob([exportThemeJson(customTheme)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'krazzyvault-theme.kvtheme'; a.click();
    URL.revokeObjectURL(url);
  }

  async function importTheme() {
    const input = document.createElement('input');
    input.type = 'file'; input.accept = '.kvtheme,.json';
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      file.text().then((txt) => {
        const t = importThemeJson(txt);
        if (t) { setCustomTheme(t); applyTheme(t); }
      });
    };
    input.click();
  }

  const tabs: { id: Tab; label: string }[] = [
    { id: 'security', label: 'Security' },
    { id: 'themes', label: 'Themes' },
    { id: 'backup', label: 'Backup & Sync' },
    { id: 'about', label: 'About' },
  ];

  return (
    <div className="flex h-full">
      {/* Settings sidebar nav */}
      <div className="w-44 flex-shrink-0 border-r border-[var(--kv-border)] py-6 flex flex-col gap-1 px-2">
        <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--kv-ink-3)] px-2 mb-2">Settings</p>
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={['text-left px-3 py-2 text-sm rounded-[var(--kv-r-sm)] transition-colors',
              tab === t.id
                ? 'bg-[var(--kv-accent-ghost)] text-[var(--kv-accent)]'
                : 'text-[var(--kv-ink-2)] hover:bg-[var(--kv-surface-el)]',
            ].join(' ')}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-6 py-6 flex flex-col gap-6">

        {tab === 'security' && (
          <>
            <h2 className="text-lg font-bold text-[var(--kv-ink)] tracking-tight">Security</h2>
            <Section label="Vault">
              <RowSelect label="Auto-lock timeout" value={`${autoLockMins} minutes`} onClick={() => {}} />
              <Toggle
                label="Biometric unlock"
                description="Windows Hello or fingerprint"
                checked={biometric}
                onChange={(e) => setBiometric(e.target.checked)}
                className="border-t border-[var(--kv-border)]"
              />
              <RowSelect label="Failed attempts lockout" value="5 attempts" onClick={() => {}} className="border-t border-[var(--kv-border)]" />
              <RowAction label="Change master password" onClick={() => {}} className="border-t border-[var(--kv-border)]" />
            </Section>
            <Section label="Clipboard">
              <RowSelect label="Auto-clear clipboard after" value="30 seconds" onClick={() => {}} />
              <RowSelect label="Breach check" value="Ask each time" onClick={() => {}} className="border-t border-[var(--kv-border)]" />
            </Section>
            <Section label="Browser extension">
              <div className="px-4 py-3 flex flex-col gap-2">
                <p className="text-xs text-[var(--kv-ink-2)] leading-relaxed">
                  Paste the Chrome extension ID to register the native messaging host.
                  Find it at <span className="font-mono">chrome://extensions</span> with Developer mode on.
                </p>
                <div className="flex gap-2">
                  <input
                    value={extensionId}
                    onChange={(e) => setExtensionId(e.target.value)}
                    placeholder="abcdefghijklmnopqrstuvwxyzabcdef"
                    className="flex-1 bg-[var(--kv-surface-el)] border border-[var(--kv-border)] rounded-[var(--kv-r)] px-3 py-2 text-sm font-mono text-[var(--kv-ink)] placeholder:text-[var(--kv-ink-3)] focus:outline-none focus:border-[var(--kv-accent)] transition-colors"
                  />
                  <button
                    onClick={handleRegisterHost}
                    disabled={registeringHost || !extensionId.trim()}
                    className="px-3 py-2 text-xs bg-[var(--kv-accent)] text-[var(--kv-bg)] rounded-[var(--kv-r)] font-semibold disabled:opacity-50 transition-opacity"
                  >
                    {registeringHost ? 'Registering…' : 'Register'}
                  </button>
                </div>
                {registerMsg && (
                  <p className={`text-xs ${registerMsg.startsWith('Error') ? 'text-[var(--kv-danger)]' : 'text-[var(--kv-success,#27a644)]'}`}>
                    {registerMsg}
                  </p>
                )}
              </div>
            </Section>
          </>
        )}

        {tab === 'themes' && (
          <>
            <h2 className="text-lg font-bold text-[var(--kv-ink)] tracking-tight">Themes</h2>

            {/* Preset cards */}
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--kv-ink-3)] mb-3">Presets</p>
              <div className="grid grid-cols-2 gap-3">
                {Object.entries(PRESET_THEMES).map(([key, t]) => (
                  <button
                    key={key}
                    onClick={() => selectPreset(key)}
                    className={['p-3 rounded-[var(--kv-r-lg)] border text-left transition-all',
                      activeThemeKey === key
                        ? 'border-[var(--kv-accent)] shadow-[0_0_0_1px_var(--kv-accent)]'
                        : 'border-[var(--kv-border)] hover:border-[var(--kv-border-active)]',
                    ].join(' ')}
                    style={{ backgroundColor: t.bg }}
                  >
                    <div className="flex gap-1.5 mb-2">
                      {[t.accent, t.surface, t.ink2].map((c, i) => (
                        <span key={i} className="w-4 h-4 rounded-full" style={{ backgroundColor: c }} />
                      ))}
                    </div>
                    <p className="text-xs font-medium" style={{ color: t.ink }}>{t.name}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Custom theme editor */}
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--kv-ink-3)] mb-3">Customise</p>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { key: 'bg', label: 'Background' },
                  { key: 'surface', label: 'Surface' },
                  { key: 'accent', label: 'Accent' },
                  { key: 'ink', label: 'Primary text' },
                  { key: 'ink2', label: 'Secondary text' },
                  { key: 'danger', label: 'Danger' },
                ].map(({ key, label }) => (
                  <label key={key} className="flex items-center gap-3 text-sm text-[var(--kv-ink)]">
                    <input
                      type="color"
                      value={(customTheme as any)[key]}
                      onChange={(e) => setCustomTheme((t) => ({ ...t, [key]: e.target.value }))}
                      className="w-8 h-8 rounded-[var(--kv-r-sm)] border border-[var(--kv-border)] cursor-pointer bg-transparent"
                    />
                    {label}
                  </label>
                ))}
              </div>

              {/* Font selector */}
              <div className="mt-4 flex flex-col gap-2">
                <label className="text-xs font-medium uppercase tracking-[0.08em] text-[var(--kv-ink-3)]">Display font</label>
                <select
                  value={customTheme.fontSans}
                  onChange={(e) => setCustomTheme((t) => ({ ...t, fontSans: e.target.value }))}
                  className="bg-[var(--kv-surface-el)] border border-[var(--kv-border)] rounded-[var(--kv-r)] px-3 py-2 text-sm text-[var(--kv-ink)]"
                >
                  <option value="'Geist', 'IBM Plex Sans', system-ui, sans-serif">Geist</option>
                  <option value="'IBM Plex Sans', system-ui, sans-serif">IBM Plex Sans</option>
                  <option value="'Outfit', system-ui, sans-serif">Outfit</option>
                  <option value="'Space Grotesk', system-ui, sans-serif">Space Grotesk</option>
                  <option value="system-ui, sans-serif">System UI</option>
                </select>
              </div>

              {/* Density */}
              <div className="mt-3 flex flex-col gap-2">
                <label className="text-xs font-medium uppercase tracking-[0.08em] text-[var(--kv-ink-3)]">Density</label>
                <div className="flex gap-2">
                  {(['compact', 'comfortable', 'spacious'] as const).map((d) => (
                    <button
                      key={d}
                      onClick={() => setCustomTheme((t) => ({ ...t, density: d }))}
                      className={['px-3 py-1.5 text-xs rounded-[var(--kv-r)] transition-colors capitalize',
                        customTheme.density === d
                          ? 'bg-[var(--kv-accent)] text-[var(--kv-bg)]'
                          : 'bg-[var(--kv-surface-el)] text-[var(--kv-ink-2)] hover:text-[var(--kv-ink)]',
                      ].join(' ')}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>

              {/* Animation speed */}
              <Toggle
                label="Animations"
                checked={animations}
                onChange={(e) => {
                  setAnimations(e.target.checked);
                  setCustomTheme((t) => ({ ...t, animSpeed: e.target.checked ? 1 : 0 }));
                }}
                className="mt-3"
              />

              {/* Actions */}
              <div className="flex gap-2 mt-4">
                <button onClick={applyCustom} className="px-4 py-2 text-xs bg-[var(--kv-accent)] text-[var(--kv-bg)] rounded-[var(--kv-r)] font-semibold">Apply</button>
                <button onClick={exportTheme} className="px-3 py-2 text-xs text-[var(--kv-ink-2)] border border-[var(--kv-border)] rounded-[var(--kv-r)] hover:border-[var(--kv-border-active)]">Export .kvtheme</button>
                <button onClick={importTheme} className="px-3 py-2 text-xs text-[var(--kv-ink-2)] border border-[var(--kv-border)] rounded-[var(--kv-r)] hover:border-[var(--kv-border-active)]">Import</button>
              </div>
            </div>
          </>
        )}

        {tab === 'backup' && (
          <>
            <h2 className="text-lg font-bold text-[var(--kv-ink)] tracking-tight">Backup & Sync</h2>
            <Section label="Cloud sync">
              <Toggle
                label="Convex cloud sync"
                description={
                  syncEnabled && sync.lastSyncedAt
                    ? `Zero-knowledge encrypted · synced ${relativeTime(new Date(sync.lastSyncedAt).toISOString())}`
                    : 'Vault encrypted before upload — server never sees plaintext'
                }
                checked={syncEnabled}
                onChange={(e) => setSyncEnabled(e.target.checked)}
              />
              {syncEnabled && (
                <div className="flex items-center gap-4 px-4 py-2.5 border-t border-[var(--kv-border)]">
                  <button onClick={onSyncNow} className="text-xs text-[var(--kv-accent)] hover:underline">Push local → server</button>
                  <span className="text-[var(--kv-ink-3)] text-xs">·</span>
                  <button onClick={onPull} className="text-xs text-[var(--kv-ink-2)] hover:text-[var(--kv-accent)] hover:underline">Pull server → local</button>
                </div>
              )}
            </Section>
            <Section label="Local backup">
              <Toggle label="Auto-backup on write" description="Encrypted backup before any destructive operation" checked={autoBackup} onChange={(e) => setAutoBackup(e.target.checked)} />
              <RowSelect label="Backup location" value="~/Documents/KrazzyVault/" onClick={() => {}} className="border-t border-[var(--kv-border)]" />
              <RowAction label="Export vault…" onClick={() => {}} className="border-t border-[var(--kv-border)]" />
              <RowAction label="Import vault…" onClick={() => {}} className="border-t border-[var(--kv-border)]" />
            </Section>
            <Section label="Danger zone">
              <RowAction label="Reset vault" destructive onClick={() => {}} />
            </Section>
          </>
        )}

        {tab === 'about' && (
          <div className="flex flex-col gap-4">
            <h2 className="text-lg font-bold text-[var(--kv-ink)] tracking-tight">About</h2>
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-[var(--kv-r-sm)] bg-[var(--kv-accent)] flex items-center justify-center">
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="#0A0A0F" strokeWidth="2" strokeLinecap="round">
                  <rect x="3" y="2" width="14" height="16" rx="3" />
                  <circle cx="10" cy="10" r="2.5" />
                </svg>
              </span>
              <div>
                <p className="text-sm font-semibold text-[var(--kv-ink)]">KrazzyVault</p>
                <p className="text-xs text-[var(--kv-ink-2)]">v0.1.0 · Local-first, zero-knowledge</p>
              </div>
            </div>
            <p className="text-xs text-[var(--kv-ink-2)] leading-relaxed max-w-sm">
              All credentials are encrypted on your device with AES-256-GCM. The master password never leaves your machine. Cloud sync uploads only ciphertext — the server cannot decrypt your vault.
            </p>
          </div>
        )}

      </div>
    </div>
  );
}

function Section({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--kv-ink-3)] mb-2">{label}</p>
      <div className="border border-[var(--kv-border)] rounded-[var(--kv-r-lg)] overflow-hidden bg-[var(--kv-surface)]">
        {children}
      </div>
    </div>
  );
}

function RowSelect({ label, value, onClick, className = '' }: { label: string; value: string; onClick: () => void; className?: string }) {
  return (
    <button onClick={onClick} className={['flex items-center justify-between w-full px-4 py-3 hover:bg-[var(--kv-surface-el)] transition-colors text-left', className].join(' ')}>
      <span className="text-sm text-[var(--kv-ink)]">{label}</span>
      <div className="flex items-center gap-2">
        <span className="text-xs text-[var(--kv-ink-2)]">{value}</span>
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" className="text-[var(--kv-ink-3)]"><path d="M4 2l4 4-4 4" /></svg>
      </div>
    </button>
  );
}

function RowAction({ label, onClick, destructive = false, className = '' }: { label: string; onClick: () => void; destructive?: boolean; className?: string }) {
  return (
    <button
      onClick={onClick}
      className={['flex items-center justify-between w-full px-4 py-3 hover:bg-[var(--kv-surface-el)] transition-colors text-left text-sm',
        destructive ? 'text-[var(--kv-danger)]' : 'text-[var(--kv-ink)]',
        className,
      ].join(' ')}
    >
      {label}
    </button>
  );
}
