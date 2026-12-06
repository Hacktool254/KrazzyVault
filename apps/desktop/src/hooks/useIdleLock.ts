import { useEffect, useRef } from 'react';
import { useVaultStore } from '../lib/store';
import { ipc } from '../lib/ipc';

const IDLE_EVENTS = ['mousedown', 'keydown', 'touchstart', 'wheel'] as const;

/**
 * Auto-lock the vault after a configurable idle timeout.
 * Resets on any user interaction. Default: 5 minutes.
 */
export function useIdleLock(timeoutMs = 5 * 60 * 1000) {
  const { isLocked, setLocked, setScreen } = useVaultStore();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (isLocked) return;

    function reset() {
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        ipc.lockVault().catch(() => {});
        setLocked(true);
        setScreen('unlock');
      }, timeoutMs);
    }

    reset(); // start timer immediately after unlock
    IDLE_EVENTS.forEach((ev) => window.addEventListener(ev, reset, { passive: true }));

    return () => {
      if (timer.current) clearTimeout(timer.current);
      IDLE_EVENTS.forEach((ev) => window.removeEventListener(ev, reset));
    };
  }, [isLocked, timeoutMs]);
}
