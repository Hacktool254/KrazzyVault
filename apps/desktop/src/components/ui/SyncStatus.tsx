import { useVaultStore } from '../../lib/store';
import { relativeTime } from '../../lib/utils';

export function SyncStatus() {
  const { sync, syncEnabled } = useVaultStore();
  if (!syncEnabled) return null;

  const { state, lastSyncedAt, errorMsg } = sync;

  const config = {
    idle:     { color: 'var(--kv-ink-3)',   icon: <CloudIcon />,   text: 'Sync ready' },
    syncing:  { color: 'var(--kv-accent)',  icon: <SpinIcon />,    text: 'Syncing…' },
    synced:   { color: 'var(--kv-success)', icon: <CheckIcon />,   text: lastSyncedAt ? `Synced ${relativeTime(new Date(lastSyncedAt).toISOString())}` : 'Synced' },
    conflict: { color: 'var(--kv-warning)', icon: <WarnIcon />,    text: 'Conflict — action needed' },
    error:    { color: 'var(--kv-danger)',  icon: <ErrorIcon />,   text: errorMsg ?? 'Sync error' },
  }[state];

  return (
    <div
      className="flex items-center gap-1.5 px-2 py-1 rounded-[var(--kv-r-sm)]"
      style={{ color: config.color }}
      title={config.text}
    >
      <span className="flex-shrink-0 w-3.5 h-3.5">{config.icon}</span>
      <span className="text-[11px] font-mono truncate max-w-[140px]">{config.text}</span>
    </div>
  );
}

function CloudIcon() {
  return (
    <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
      <path d="M10.5 10.5H3.5a2.5 2.5 0 1 1 .46-4.95A4 4 0 1 1 10.5 10.5z" />
    </svg>
  );
}
function CheckIcon() {
  return (
    <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
      <path d="M11.5 4L6 9.5 2.5 6" />
    </svg>
  );
}
function WarnIcon() {
  return (
    <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
      <path d="M7 2L1.5 12h11L7 2z" />
      <path d="M7 6v3M7 10.5v.5" />
    </svg>
  );
}
function ErrorIcon() {
  return (
    <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
      <circle cx="7" cy="7" r="5.5" />
      <path d="M7 4v3.5M7 9.5v.5" />
    </svg>
  );
}
function SpinIcon() {
  return (
    <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" className="animate-spin">
      <path d="M7 1.5A5.5 5.5 0 1 1 1.5 7" />
    </svg>
  );
}
