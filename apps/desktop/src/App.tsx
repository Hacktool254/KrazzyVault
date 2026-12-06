import { useEffect, useState } from 'react';
import { ConvexProvider, ConvexReactClient } from 'convex/react';
import { useVaultStore } from './lib/store';
import { ipc } from './lib/ipc';
import { pushVault, pullVault } from './lib/sync';
import { MainLayout } from './components/layout/MainLayout';
import { ConflictModal } from './components/ui';
import { Unlock } from './screens/Unlock';
import { VaultList } from './screens/VaultList';
import { EntryDetail } from './screens/EntryDetail';
import { AddEntry } from './screens/AddEntry';
import { Generator } from './screens/Generator';
import { Health } from './screens/Health';
import { AuditLog } from './screens/AuditLog';
import { Settings } from './screens/Settings';
import { Onboarding } from './screens/Onboarding';
import { useKeyboard } from './hooks/useKeyboard';
import { useIdleLock } from './hooks/useIdleLock';

const convex = new ConvexReactClient(import.meta.env.VITE_CONVEX_URL as string);

export default function App() {
  return (
    <ConvexProvider client={convex}>
      <VaultApp convexClient={convex} />
    </ConvexProvider>
  );
}

function VaultApp({ convexClient }: { convexClient: ConvexReactClient }) {
  const {
    screen, isLocked, setLocked, setScreen,
    syncEnabled, masterPassword, sync, setSyncMeta,
  } = useVaultStore();

  const [conflictVersion, setConflictVersion] = useState<number | null>(null);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [onboardingVaultPath, setOnboardingVaultPath] = useState('');

  // Global keyboard shortcuts (Ctrl+L, Ctrl+K, Ctrl+N, Ctrl+G, Escape)
  useKeyboard();
  // Auto-lock after idle timeout (5 min default)
  useIdleLock();

  // On mount — check vault state; detect first-launch (no vault file)
  useEffect(() => {
    ipc.getVaultStatus().then((status) => {
      if (!status.vaultPath && status.isLocked) {
        // No vault path stored — first launch
        import('@tauri-apps/api/path').then(({ appDataDir }) =>
          appDataDir().then((dir) => {
            const path = `${dir}vault.kvdb`;
            setOnboardingVaultPath(path);
            setShowOnboarding(true);
          })
        );
        return;
      }
      setLocked(status.isLocked);
      if (!status.isLocked) setScreen('vault-list');
    }).catch(() => {
      setLocked(true);
      setScreen('unlock');
    });
  }, []);

  // Auto-pull on unlock if sync is enabled
  useEffect(() => {
    if (isLocked || !syncEnabled || !masterPassword) return;
    handlePull();
  }, [isLocked, syncEnabled]);

  async function handlePull() {
    setSyncMeta({ state: 'syncing' });
    try {
      const remote = await pullVault(convexClient, masterPassword);
      if (!remote) { setSyncMeta({ state: 'idle' }); return; }
      await ipc.importVaultJson(remote.vaultJson);
      setSyncMeta({ state: 'synced', lastSyncedAt: Date.now(), serverVersion: remote.serverVersion });
    } catch (err) {
      setSyncMeta({ state: 'error', errorMsg: String(err) });
    }
  }

  async function handlePush() {
    if (!syncEnabled || !masterPassword) return;
    setSyncMeta({ state: 'syncing' });
    try {
      const vaultJson = await ipc.exportVaultJson();
      const result = await pushVault(convexClient, vaultJson, masterPassword, sync.serverVersion);
      if (result.ok) {
        setSyncMeta({ state: 'synced', lastSyncedAt: Date.now(), serverVersion: result.serverVersion });
      } else if (result.conflict) {
        setSyncMeta({ state: 'conflict', serverVersion: result.serverVersion });
        setConflictVersion(result.serverVersion);
      } else {
        setSyncMeta({ state: 'error', errorMsg: result.error });
      }
    } catch (err) {
      setSyncMeta({ state: 'error', errorMsg: String(err) });
    }
  }

  async function resolveConflictKeepLocal() {
    setConflictVersion(null);
    setSyncMeta({ state: 'syncing' });
    try {
      const vaultJson = await ipc.exportVaultJson();
      const result = await pushVault(convexClient, vaultJson, masterPassword, sync.serverVersion);
      if (result.ok) setSyncMeta({ state: 'synced', lastSyncedAt: Date.now(), serverVersion: result.serverVersion });
      else setSyncMeta({ state: 'error', errorMsg: 'Force push failed' });
    } catch (err) {
      setSyncMeta({ state: 'error', errorMsg: String(err) });
    }
  }

  async function resolveConflictUseServer() {
    setConflictVersion(null);
    await handlePull();
  }

  if (showOnboarding) {
    return (
      <Onboarding
        vaultPath={onboardingVaultPath}
        onComplete={() => { setShowOnboarding(false); setScreen('vault-list'); }}
      />
    );
  }

  if (isLocked || screen === 'unlock') {
    return <Unlock onUnlocked={handlePush} />;
  }

  return (
    <>
      <MainLayout onSyncNow={handlePush}>
        {screen === 'vault-list' && <VaultList />}
        {screen === 'entry-detail' && <EntryDetail />}
        {screen === 'add-entry' && <AddEntry />}
        {screen === 'edit-entry' && <AddEntry />}
        {screen === 'generator' && <Generator />}
        {screen === 'health' && <Health />}
        {screen === 'audit-log' && <AuditLog />}
        {screen === 'settings' && <Settings onSyncNow={handlePush} onPull={handlePull} />}
      </MainLayout>

      {conflictVersion !== null && (
        <ConflictModal
          serverVersion={conflictVersion}
          onKeepLocal={resolveConflictKeepLocal}
          onUseServer={resolveConflictUseServer}
        />
      )}
    </>
  );
}
