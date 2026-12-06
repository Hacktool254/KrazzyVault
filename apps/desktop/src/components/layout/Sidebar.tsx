import { useVaultStore } from '../../lib/store';

import type { ReactElement } from 'react';

type NavItem = {
  id: 'vault-list' | 'generator' | 'health' | 'settings';
  label: string;
  icon: ReactElement;
};

const navItems: NavItem[] = [
  {
    id: 'vault-list',
    label: 'Vault',
    icon: (
      <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="2" width="14" height="14" rx="3" />
        <circle cx="9" cy="9" r="2.5" />
        <path d="M9 6.5V5M9 13v-1.5M11.5 9H13M5 9h1.5" />
      </svg>
    ),
  },
  {
    id: 'generator',
    label: 'Generator',
    icon: (
      <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 9h2M13 9h2M9 3v2M9 13v2" />
        <circle cx="9" cy="9" r="3" />
        <path d="M4.9 4.9l1.4 1.4M11.7 11.7l1.4 1.4M13.1 4.9l-1.4 1.4M6.3 11.7l-1.4 1.4" />
      </svg>
    ),
  },
  {
    id: 'health',
    label: 'Health',
    icon: (
      <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 2a5 5 0 0 1 4.9 6H15a1 1 0 0 1 .8 1.6l-6 7.4a1 1 0 0 1-1.6 0L2.2 9.6A1 1 0 0 1 3 8h1.1A5 5 0 0 1 9 2z" />
      </svg>
    ),
  },
  {
    id: 'settings',
    label: 'Settings',
    icon: (
      <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="9" cy="9" r="2.5" />
        <path d="M9 1v2M9 15v2M1 9h2M15 9h2M3.2 3.2l1.4 1.4M13.4 13.4l1.4 1.4M3.2 14.8l1.4-1.4M13.4 4.6l1.4-1.4" />
      </svg>
    ),
  },
];

export function Sidebar() {
  const { screen, setScreen, sidebarCollapsed } = useVaultStore();

  return (
    <aside
      className={[
        'flex flex-col h-full bg-[var(--kv-surface)] border-r border-[var(--kv-border)]',
        'transition-[width] duration-200',
        sidebarCollapsed ? 'w-14' : 'w-56',
      ].join(' ')}
    >
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 py-4 border-b border-[var(--kv-border)]">
        <span className="w-7 h-7 flex-shrink-0 rounded-[var(--kv-r-sm)] bg-[var(--kv-accent)] flex items-center justify-center">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="#0A0A0F" strokeWidth="2" strokeLinecap="round">
            <rect x="2" y="1" width="10" height="12" rx="2" />
            <circle cx="7" cy="7" r="1.8" />
          </svg>
        </span>
        {!sidebarCollapsed && (
          <span className="text-[var(--kv-ink)] font-semibold text-sm tracking-tight">
            KrazzyVault
          </span>
        )}
      </div>

      {/* Nav items */}
      <nav className="flex-1 py-2 flex flex-col gap-0.5 px-2">
        {navItems.map((item) => {
          const active = screen === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setScreen(item.id)}
              className={[
                'flex items-center gap-3 px-2.5 py-2 rounded-[var(--kv-r-sm)]',
                'transition-colors duration-100 w-full text-left',
                active
                  ? 'bg-[var(--kv-accent-ghost)] text-[var(--kv-accent)] border-l-2 border-[var(--kv-accent)] pl-2'
                  : 'text-[var(--kv-ink-2)] hover:bg-[var(--kv-surface-el)] hover:text-[var(--kv-ink)] border-l-2 border-transparent',
              ].join(' ')}
              aria-current={active ? 'page' : undefined}
            >
              <span className="flex-shrink-0">{item.icon}</span>
              {!sidebarCollapsed && (
                <span className="text-sm">{item.label}</span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Lock button */}
      <div className="px-2 pb-3 border-t border-[var(--kv-border)] pt-2">
        <button
          onClick={() => setScreen('unlock')}
          className={[
            'flex items-center gap-3 px-2.5 py-2 rounded-[var(--kv-r-sm)] w-full',
            'text-[var(--kv-ink-3)] hover:text-[var(--kv-ink)] hover:bg-[var(--kv-surface-el)]',
            'transition-colors duration-100',
          ].join(' ')}
          title="Lock vault"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="7" width="10" height="8" rx="2" />
            <path d="M5 7V5a3 3 0 0 1 6 0v2" />
          </svg>
          {!sidebarCollapsed && <span className="text-sm">Lock vault</span>}
        </button>
      </div>
    </aside>
  );
}
