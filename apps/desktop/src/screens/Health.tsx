import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useVaultStore } from '../lib/store';
import { ipc } from '../lib/ipc';
import { Badge } from '../components/ui';

type BreachResult = { entryId: string; title: string; breached: boolean; count: number };
type HealthKind = 'weak' | 'reused' | 'breached' | 'all';

const RING_R = 40;
const RING_C = 52;
const CIRCUMFERENCE = 2 * Math.PI * RING_R;

export function Health() {
  const { healthReport, loadHealth } = useVaultStore();
  const [filterKind, setFilterKind] = useState<HealthKind>('all');
  const [breachResults, setBreachResults] = useState<BreachResult[]>([]);
  const [checkingBreach, setCheckingBreach] = useState(false);
  const [lastChecked, setLastChecked] = useState<number | null>(null);

  useEffect(() => { loadHealth(); }, []);

  const report = healthReport;
  const score = report?.score ?? 0;
  const strokeDash = (score / 100) * CIRCUMFERENCE;
  const scoreColor = score >= 80 ? 'var(--kv-accent)' : score >= 50 ? 'var(--kv-warning)' : 'var(--kv-danger)';

  async function runHIBPCheck() {
    if (!report) return;
    setCheckingBreach(true);
    const results: BreachResult[] = [];
    for (const issue of report.issues) {
      try {
        const r = await ipc.checkBreach(issue.entryId);
        results.push(r);
      } catch {
        // skip on error
      }
    }
    setBreachResults(results);
    setLastChecked(Date.now());
    setCheckingBreach(false);
  }

  const displayedIssues = report?.issues.filter((i) =>
    filterKind === 'all' ? true : i.kind === filterKind
  ) ?? [];

  const breachedCount = breachResults.filter((r) => r.breached).length;

  return (
    <div className="flex flex-col h-full px-6 py-6 gap-5 overflow-y-auto">
      <h2 className="text-xl font-bold text-[var(--kv-ink)] tracking-tight">Health</h2>

      {/* Score ring */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-[var(--kv-surface)] border border-[var(--kv-border)] rounded-[var(--kv-r-lg)] p-5 flex items-center gap-6"
      >
        <svg width={RING_C * 2} height={RING_C * 2} viewBox={`0 0 ${RING_C * 2} ${RING_C * 2}`} className="flex-shrink-0">
          <circle cx={RING_C} cy={RING_C} r={RING_R} fill="none" stroke="var(--kv-surface-el)" strokeWidth="7" />
          <circle
            cx={RING_C} cy={RING_C} r={RING_R} fill="none"
            stroke={scoreColor} strokeWidth="7"
            strokeDasharray={`${strokeDash} ${CIRCUMFERENCE}`}
            strokeLinecap="round"
            transform={`rotate(-90 ${RING_C} ${RING_C})`}
            style={{ transition: 'stroke-dasharray 0.8s ease' }}
          />
          <text x={RING_C} y={RING_C + 6} textAnchor="middle" fontSize="20" fontWeight="700" fill={scoreColor} fontFamily="var(--kv-font-mono)">
            {score}
          </text>
        </svg>

        <div className="flex flex-col gap-3">
          <p className="text-sm font-medium text-[var(--kv-ink)]">
            {score >= 80 ? 'Vault looks strong' : score >= 50 ? 'A few things to fix' : 'Vault needs attention'}
          </p>
          {/* Breakdown cards — clickable filters */}
          <div className="flex flex-wrap gap-2">
            {[
              { kind: 'all' as HealthKind, label: `${report?.totalEntries ?? 0} Total`, color: 'var(--kv-ink-2)' },
              { kind: 'weak' as HealthKind, label: `${report?.issues.filter((i) => i.kind === 'weak').length ?? 0} Weak`, color: 'var(--kv-warning)' },
              { kind: 'reused' as HealthKind, label: `${report?.issues.filter((i) => i.kind === 'reused').length ?? 0} Reused`, color: 'var(--kv-warning)' },
              { kind: 'breached' as HealthKind, label: `${breachedCount} Breached`, color: 'var(--kv-danger)' },
            ].map(({ kind, label, color }) => (
              <button
                key={kind}
                onClick={() => setFilterKind(kind)}
                className={['text-xs font-mono px-2 py-1 rounded-[var(--kv-r-sm)] border transition-colors',
                  filterKind === kind ? 'border-current' : 'border-transparent bg-[var(--kv-surface-el)]',
                ].join(' ')}
                style={{ color }}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </motion.div>

      {/* Issues list */}
      {displayedIssues.length > 0 && (
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--kv-ink-3)] mb-2">Issues</p>
          <div className="border border-[var(--kv-border)] rounded-[var(--kv-r-lg)] overflow-hidden">
            {displayedIssues.map((issue, i) => {
              const breach = breachResults.find((r) => r.entryId === issue.entryId);
              return (
                <div key={issue.entryId} className={['flex items-center gap-3 px-4 py-3', i < displayedIssues.length - 1 ? 'border-b border-[var(--kv-border)]' : ''].join(' ')}>
                  <span className={['w-1.5 h-1.5 rounded-full flex-shrink-0', issue.kind === 'weak' || issue.kind === 'reused' ? 'bg-[var(--kv-warning)]' : 'bg-[var(--kv-danger)]'].join(' ')} />
                  <span className="flex-1 text-sm text-[var(--kv-ink)] truncate">{issue.title}</span>
                  <Badge variant={issue.kind === 'weak' ? 'warning' : issue.kind === 'reused' ? 'warning' : 'danger'}>
                    {issue.kind}
                  </Badge>
                  {breach?.breached && <Badge variant="danger" dot>Breached {breach.count}×</Badge>}
                  <button
                    onClick={() => { /* navigate to entry */ }}
                    className="text-xs text-[var(--kv-accent)] hover:underline flex-shrink-0"
                  >
                    Fix
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {report?.issues.length === 0 && (
        <div className="flex flex-col items-center gap-3 py-10 text-center">
          <svg width="36" height="36" viewBox="0 0 36 36" fill="none" stroke="var(--kv-accent)" strokeWidth="1.5" strokeLinecap="round">
            <circle cx="18" cy="18" r="14" />
            <path d="M11 18l5 5 9-9" />
          </svg>
          <p className="text-sm font-medium text-[var(--kv-ink)]">All passwords look healthy</p>
        </div>
      )}

      {/* HIBP */}
      <div className="mt-auto border-t border-[var(--kv-border)] pt-4 flex items-center justify-between">
        <p className="text-xs text-[var(--kv-ink-3)]">
          {lastChecked
            ? `Last checked ${new Date(lastChecked).toLocaleTimeString()}`
            : 'Not checked yet'}
        </p>
        <button
          onClick={runHIBPCheck}
          disabled={checkingBreach}
          className="text-xs text-[var(--kv-accent)] hover:underline disabled:opacity-50 transition-colors"
        >
          {checkingBreach ? 'Checking…' : 'Check breaches (HIBP)'}
        </button>
      </div>
    </div>
  );
}
