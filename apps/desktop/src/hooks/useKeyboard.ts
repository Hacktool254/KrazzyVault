import { useEffect } from 'react';
import { useVaultStore } from '../lib/store';
import { ipc } from '../lib/ipc';

/**
 * Global keyboard shortcuts per devrules §2.10:
 * Ctrl+L  — lock vault
 * Ctrl+K  — focus search
 * Ctrl+N  — new entry
 * Ctrl+G  — generator
 * Escape  — close modals / deselect
 */
export function useKeyboard() {
  const { setScreen, setLocked, clearSelection, screen } = useVaultStore();

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const ctrl = e.ctrlKey || e.metaKey;

      if (ctrl && e.key === 'l') {
        e.preventDefault();
        ipc.lockVault().catch(() => {});
        setLocked(true);
        setScreen('unlock');
        return;
      }

      if (ctrl && e.key === 'k') {
        e.preventDefault();
        // Dispatch a custom event that VaultList search bar listens to
        document.dispatchEvent(new CustomEvent('kv:focus-search'));
        if (screen !== 'vault-list') setScreen('vault-list');
        return;
      }

      if (ctrl && e.key === 'n') {
        e.preventDefault();
        setScreen('add-entry');
        return;
      }

      if (ctrl && e.key === 'g') {
        e.preventDefault();
        setScreen('generator');
        return;
      }

      if (e.key === 'Escape') {
        if (screen === 'entry-detail' || screen === 'add-entry' || screen === 'edit-entry') {
          clearSelection();
        }
        return;
      }
    }

    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [screen]);
}
