import { create } from 'zustand';
import { ipc, EntryMetadata, EntryDetail, HealthReport } from './ipc';

// ─── Sync types ───────────────────────────────────────────────────────────────
type SyncState = 'idle' | 'syncing' | 'synced' | 'conflict' | 'error';

interface SyncMeta {
  state: SyncState;
  lastSyncedAt: number | null;  // unix ms
  serverVersion: number;
  errorMsg: string | null;
}

// ─── Types ───────────────────────────────────────────────────────────────────

type Screen =
  | 'unlock'
  | 'vault-list'
  | 'entry-detail'
  | 'add-entry'
  | 'edit-entry'
  | 'generator'
  | 'health'
  | 'audit-log'
  | 'settings';

type VaultFilter = 'all' | 'favourites' | 'work' | 'finance' | 'social';

interface VaultStore {
  // ─── Navigation ──────────────────────────────────────────────────────────
  screen: Screen;
  setScreen: (s: Screen) => void;

  // ─── Vault lock state ────────────────────────────────────────────────────
  isLocked: boolean;
  vaultPath: string;
  setLocked: (locked: boolean) => void;
  setVaultPath: (path: string) => void;

  // ─── Entries ─────────────────────────────────────────────────────────────
  entries: EntryMetadata[];
  selectedEntryId: string | null;
  activeDetail: EntryDetail | null;
  filter: VaultFilter;
  searchQuery: string;

  loadEntries: () => Promise<void>;
  selectEntry: (id: string) => Promise<void>;
  clearSelection: () => void;
  setFilter: (f: VaultFilter) => void;
  setSearch: (q: string) => void;

  // ─── Derived: filtered entries ───────────────────────────────────────────
  filteredEntries: () => EntryMetadata[];

  // ─── Health ──────────────────────────────────────────────────────────────
  healthReport: HealthReport | null;
  loadHealth: () => Promise<void>;

  // ─── UI state ────────────────────────────────────────────────────────────
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (v: boolean) => void;

  // ─── Clipboard helper ────────────────────────────────────────────────────
  copiedFieldId: string | null;
  copyToClipboard: (value: string, fieldId: string) => void;

  // ─── Sync ────────────────────────────────────────────────────────────────
  syncEnabled: boolean;
  masterPassword: string;   // held in memory only, never persisted
  sync: SyncMeta;
  setSyncEnabled: (v: boolean) => void;
  setMasterPassword: (pw: string) => void;
  setSyncMeta: (meta: Partial<SyncMeta>) => void;
}

// ─── Store ───────────────────────────────────────────────────────────────────

export const useVaultStore = create<VaultStore>((set, get) => ({
  // Navigation
  screen: 'unlock',
  setScreen: (screen) => set({ screen }),

  // Lock state
  isLocked: true,
  vaultPath: '',
  setLocked: (isLocked) => set({ isLocked }),
  setVaultPath: (vaultPath) => set({ vaultPath }),

  // Entries
  entries: [],
  selectedEntryId: null,
  activeDetail: null,
  filter: 'all',
  searchQuery: '',

  loadEntries: async () => {
    const entries = await ipc.listEntries();
    set({ entries });
  },

  selectEntry: async (id) => {
    set({ selectedEntryId: id, screen: 'entry-detail' });
    const detail = await ipc.getEntryDetail(id);
    set({ activeDetail: detail });
  },

  clearSelection: () => set({ selectedEntryId: null, activeDetail: null, screen: 'vault-list' }),

  setFilter: (filter) => set({ filter }),
  setSearch: (searchQuery) => set({ searchQuery }),

  filteredEntries: () => {
    const { entries, filter, searchQuery } = get();
    let list = entries;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (e) =>
          e.title.toLowerCase().includes(q) ||
          e.username?.toLowerCase().includes(q) ||
          e.urls?.toLowerCase().includes(q) ||
          e.tags?.toLowerCase().includes(q)
      );
    }

    if (filter === 'all') return list;
    return list.filter((e) => e.tags?.toLowerCase().includes(filter));
  },

  // Health
  healthReport: null,
  loadHealth: async () => {
    const healthReport = await ipc.getHealthReport();
    set({ healthReport });
  },

  // UI
  sidebarCollapsed: false,
  setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),

  // Clipboard — auto-clears after 1.5s
  copiedFieldId: null,
  copyToClipboard: (value, fieldId) => {
    navigator.clipboard.writeText(value);
    set({ copiedFieldId: fieldId });
    setTimeout(() => {
      if (get().copiedFieldId === fieldId) set({ copiedFieldId: null });
    }, 1500);
  },

  // Sync
  syncEnabled: false,
  masterPassword: '',
  sync: {
    state: 'idle',
    lastSyncedAt: null,
    serverVersion: 0,
    errorMsg: null,
  },
  setSyncEnabled: (syncEnabled) => set({ syncEnabled }),
  setMasterPassword: (masterPassword) => set({ masterPassword }),
  setSyncMeta: (meta) => set((s) => ({ sync: { ...s.sync, ...meta } })),
}));
