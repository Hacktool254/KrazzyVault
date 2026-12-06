import { useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Fuse from 'fuse.js';
import { useVaultStore } from '../lib/store';
import { EntryMetadata } from '../lib/ipc';
import { Badge } from '../components/ui';
import { domainFromUrl, primaryUrl } from '../lib/utils';

type FilterChip = { id: string; label: string };
const FILTERS: FilterChip[] = [
  { id: 'all', label: 'All' },
  { id: 'favourites', label: 'Favourites' },
  { id: 'work', label: 'Work' },
  { id: 'finance', label: 'Finance' },
  { id: 'social', label: 'Social' },
];

const itemVariants = {
  hidden: { opacity: 0, y: 8 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.02, duration: 0.18, ease: 'easeOut' as const },
  }),
};

export function VaultList() {
  const {
    loadEntries, entries, selectEntry,
    filter, setFilter, searchQuery, setSearch, setScreen,
  } = useVaultStore();

  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => { loadEntries(); }, []);

  // Listen for global Ctrl+K shortcut to focus search
  useEffect(() => {
    function onFocus() { searchRef.current?.focus(); }
    document.addEventListener('kv:focus-search', onFocus);
    return () => document.removeEventListener('kv:focus-search', onFocus);
  }, []);

  // Fuse.js fuzzy search
  const fuse = useRef<Fuse<EntryMetadata>>(new Fuse<EntryMetadata>([], {
    keys: ['title', 'username', 'urls', 'tags'],
    threshold: 0.35,
    includeScore: true,
  }));

  useEffect(() => {
    fuse.current.setCollection(entries);
  }, [entries]);

  const filteredEntries = useCallback((): EntryMetadata[] => {
    let list = entries;

    // Fuse.js fuzzy search
    if (searchQuery.trim()) {
      list = fuse.current.search(searchQuery).map((r) => r.item);
    }

    // Tag/category filter
    if (filter !== 'all') {
      list = list.filter((e) => e.tags?.toLowerCase().includes(filter));
    }

    return list;
  }, [entries, searchQuery, filter]);

  const displayed = filteredEntries();

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="px-6 pt-6 pb-3 border-b border-[var(--kv-border)]">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-[var(--kv-ink)] tracking-tight">Vault</h2>
          <button
            onClick={() => setScreen('add-entry')}
            className="w-8 h-8 rounded-[var(--kv-r)] bg-[var(--kv-accent)] text-[var(--kv-bg)] flex items-center justify-center hover:bg-[var(--kv-accent-dim)] transition-colors"
            title="Add entry (Ctrl+N)"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M7 2v10M2 7h10" />
            </svg>
          </button>
        </div>

        {/* Search bar */}
        <div className="relative mb-3">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--kv-ink-3)]" width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
            <circle cx="6" cy="6" r="4" />
            <path d="M9 9l3 3" />
          </svg>
          <input
            ref={searchRef}
            type="text"
            placeholder="Search vault… (Ctrl+K)"
            value={searchQuery}
            onChange={(e) => setSearch(e.target.value)}
            className={[
              'w-full bg-[var(--kv-surface)] border border-[var(--kv-border)] rounded-[var(--kv-r)]',
              'pl-9 pr-3 py-2 text-sm text-[var(--kv-ink)] placeholder:text-[var(--kv-ink-3)]',
              'focus:outline-none focus:border-[var(--kv-accent)] transition-colors',
            ].join(' ')}
          />
        </div>

        {/* Filter chips */}
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id as any)}
              className={[
                'flex-shrink-0 px-3 py-1 rounded-[var(--kv-r-full)] text-xs font-medium transition-colors',
                filter === f.id
                  ? 'bg-[var(--kv-accent)] text-[var(--kv-bg)]'
                  : 'bg-[var(--kv-surface)] border border-[var(--kv-border)] text-[var(--kv-ink-2)] hover:border-[var(--kv-border-active)]',
              ].join(' ')}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Entry list */}
      <div className="flex-1 overflow-y-auto">
        {displayed.length === 0 ? (
          <EmptyState onAdd={() => setScreen('add-entry')} hasQuery={!!searchQuery} />
        ) : (
          <>
            <div className="flex items-center justify-between px-6 py-2 mt-1">
              <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--kv-ink-3)]">
                {searchQuery ? 'Results' : filter === 'all' ? 'All entries' : filter}
              </span>
              <span className="text-[11px] text-[var(--kv-ink-3)] font-mono">{displayed.length}</span>
            </div>
            <AnimatePresence>
              {displayed.map((entry, i) => (
                <motion.div
                  key={entry.id}
                  custom={i}
                  variants={itemVariants}
                  initial="hidden"
                  animate="visible"
                  exit={{ opacity: 0 }}
                >
                  <EntryRow entry={entry} onSelect={() => selectEntry(entry.id)} />
                </motion.div>
              ))}
            </AnimatePresence>
          </>
        )}
      </div>
    </div>
  );
}

function EntryRow({ entry, onSelect }: { entry: EntryMetadata; onSelect: () => void }) {
  const url = primaryUrl(entry.urls);
  const domain = url ? domainFromUrl(url) : entry.title;
  const tags = entry.tags?.split(',').map((t) => t.trim()) ?? [];
  const isWeak = tags.includes('weak');
  const isBreached = tags.includes('breached');

  return (
    <button
      onClick={onSelect}
      className="flex items-center gap-3 w-full px-6 py-3 text-left border-b border-[var(--kv-border)] transition-colors duration-75 hover:bg-[var(--kv-surface-el)] group"
    >
      {/* Favicon / icon */}
      <span className="w-8 h-8 rounded-[var(--kv-r-sm)] bg-[var(--kv-surface-el)] flex items-center justify-center flex-shrink-0 border border-[var(--kv-border)] overflow-hidden">
        {url ? (
          <img
            src={`https://www.google.com/s2/favicons?domain=${url}&sz=32`}
            alt=""
            className="w-4 h-4"
            onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
          />
        ) : (
          <span className="text-xs font-bold text-[var(--kv-ink-3)]">
            {entry.title.charAt(0).toUpperCase()}
          </span>
        )}
      </span>

      {/* Name + username */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-[var(--kv-ink)] truncate">{domain || entry.title}</p>
        {entry.username && (
          <p className="text-xs text-[var(--kv-ink-2)] truncate">{entry.username}</p>
        )}
      </div>

      {/* Status badges */}
      <div className="flex items-center gap-2 flex-shrink-0">
        {isBreached && <Badge variant="danger" dot>Breached</Badge>}
        {isWeak && !isBreached && <Badge variant="warning" dot>Weak</Badge>}
        <svg className="text-[var(--kv-ink-3)] opacity-0 group-hover:opacity-100 transition-opacity" width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
          <path d="M5 3l4 4-4 4" />
        </svg>
      </div>
    </button>
  );
}

function EmptyState({ onAdd, hasQuery }: { onAdd: () => void; hasQuery: boolean }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col items-center justify-center h-64 gap-4 px-8 text-center"
    >
      <svg width="40" height="40" viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="1.2" className="text-[var(--kv-ink-3)]">
        <rect x="6" y="6" width="28" height="28" rx="6" />
        {hasQuery
          ? <path d="M13 20h14M13 14h14M13 26h8" />
          : <path d="M13 20h14M20 13v14" />}
      </svg>
      <div>
        <p className="text-sm font-medium text-[var(--kv-ink)]">
          {hasQuery ? 'No matching entries' : 'No entries yet'}
        </p>
        <p className="text-xs text-[var(--kv-ink-2)] mt-1">
          {hasQuery ? 'Try a different search term.' : 'Add your first credential to get started.'}
        </p>
      </div>
      {!hasQuery && (
        <button onClick={onAdd} className="text-xs text-[var(--kv-accent)] hover:underline transition-colors">
          Add entry (Ctrl+N)
        </button>
      )}
    </motion.div>
  );
}
