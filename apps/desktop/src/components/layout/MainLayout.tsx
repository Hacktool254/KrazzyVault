import { ReactNode } from 'react';
import { Sidebar } from './Sidebar';
import { SyncStatus } from '../ui/SyncStatus';
import { useVaultStore } from '../../lib/store';

interface MainLayoutProps {
  children: ReactNode;
  onSyncNow?: () => void;
}

export function MainLayout({ children, onSyncNow }: MainLayoutProps) {
  const { setSidebarCollapsed, sidebarCollapsed, syncEnabled } = useVaultStore();

  return (
    <div className="flex h-screen overflow-hidden bg-[var(--kv-bg)]">
      <Sidebar />

      {/* Collapse toggle */}
      <button
        onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
        className="absolute top-4 z-10 w-5 h-5 rounded-full bg-[var(--kv-surface-el)] border border-[var(--kv-border)] flex items-center justify-center text-[var(--kv-ink-3)] hover:text-[var(--kv-ink)] transition-colors"
        title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        style={{ left: sidebarCollapsed ? 46 : 214 }}
      >
        <svg width="8" height="8" viewBox="0 0 8 8" fill="none" stroke="currentColor" strokeWidth="1.5">
          {sidebarCollapsed
            ? <path d="M2 2l4 2-4 2" />
            : <path d="M6 2L2 4l4 2" />}
        </svg>
      </button>

      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Sync status bar — only visible when sync enabled */}
        {syncEnabled && (
          <div className="flex items-center justify-between px-4 py-1.5 border-b border-[var(--kv-border)] bg-[var(--kv-surface)]">
            <SyncStatus />
            <button
              onClick={onSyncNow}
              className="text-[11px] text-[var(--kv-ink-3)] hover:text-[var(--kv-accent)] transition-colors font-mono"
            >
              Sync now
            </button>
          </div>
        )}
        <main className="flex-1 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
