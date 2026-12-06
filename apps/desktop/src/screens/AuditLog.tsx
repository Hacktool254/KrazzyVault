import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ipc, AuditLog as AuditLogEntry } from '../lib/ipc';
import { relativeTime } from '../lib/utils';

const EVENT_COLORS: Record<string, string> = {
  CREATE: 'var(--kv-success)',
  UPDATE: 'var(--kv-accent)',
  DELETE: 'var(--kv-danger)',
  VIEW: 'var(--kv-ink-2)',
  UNLOCK: 'var(--kv-warning)',
};

export function AuditLog() {
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('ALL');

  useEffect(() => {
    ipc.getAuditLogs().then((l) => { setLogs(l); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  const eventTypes = ['ALL', ...Array.from(new Set(logs.map((l) => l.event)))];
  const displayed = filter === 'ALL' ? logs : logs.filter((l) => l.event === filter);

  return (
    <div className="flex flex-col h-full px-6 py-6 gap-5">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-[var(--kv-ink)] tracking-tight">Audit Log</h2>
        <span className="text-xs font-mono text-[var(--kv-ink-3)]">{displayed.length} events</span>
      </div>

      {/* Filter chips */}
      <div className="flex gap-2 flex-wrap">
        {eventTypes.map((t) => (
          <button
            key={t}
            onClick={() => setFilter(t)}
            className={['px-3 py-1 rounded-[var(--kv-r-full)] text-xs font-mono transition-colors',
              filter === t ? 'bg-[var(--kv-accent)] text-[var(--kv-bg)]' : 'bg-[var(--kv-surface)] border border-[var(--kv-border)] text-[var(--kv-ink-2)] hover:border-[var(--kv-border-active)]',
            ].join(' ')}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Log list */}
      <div className="flex-1 overflow-y-auto border border-[var(--kv-border)] rounded-[var(--kv-r-lg)] overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-32 text-xs text-[var(--kv-ink-3)]">Loading…</div>
        ) : displayed.length === 0 ? (
          <div className="flex items-center justify-center h-32 text-xs text-[var(--kv-ink-3)]">No audit events yet</div>
        ) : (
          displayed.map((log, i) => (
            <motion.div
              key={log.id}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: i * 0.01 }}
              className={['flex items-start gap-3 px-4 py-3', i < displayed.length - 1 ? 'border-b border-[var(--kv-border)]' : ''].join(' ')}
            >
              <span
                className="w-2 h-2 rounded-full flex-shrink-0 mt-1.5"
                style={{ backgroundColor: EVENT_COLORS[log.event] ?? 'var(--kv-ink-3)' }}
              />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-mono" style={{ color: EVENT_COLORS[log.event] ?? 'var(--kv-ink-2)' }}>
                  {log.event}
                </p>
                <p className="text-xs text-[var(--kv-ink)] truncate mt-0.5">
                  {(log as any).description ?? log.entryId ?? '—'}
                </p>
              </div>
              <span className="text-[11px] font-mono text-[var(--kv-ink-3)] flex-shrink-0">
                {relativeTime((log as any).timestamp ?? log.createdAt ?? new Date().toISOString())}
              </span>
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
}
