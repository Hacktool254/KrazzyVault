import { invoke } from '@tauri-apps/api/core';

// ─── Types matching Rust IPC types ───────────────────────────────────────────

export interface VaultStatus {
  isLocked: boolean;
  vaultPath: string | null;
}

export interface EntryMetadata {
  id: string;
  title: string;
  urls: string | null;
  username: string | null;
  tags: string | null;
  folderId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface EntryDetail {
  id: string;
  title: string;
  urls: string | null;
  username: string | null;
  password: string;
  notes: string | null;
  totpSecret: string | null;
  tags: string | null;
  folderId: string | null;
}

export interface CreateEntryRequest {
  title: string;
  urls: string | null;
  username: string | null;
  password: string;
  notes: string | null;
  totpSecret: string | null;
  folderId: string | null;
  tags: string | null;
}

export interface PasswordOptions {
  length: number;
  uppercase: boolean;
  lowercase: boolean;
  digits: boolean;
  symbols: boolean;
  excludeAmbiguous: boolean;
  customChars: string | null;
}

export interface PassphraseOptions {
  wordCount: number;
  separator: string;
  capitalize: boolean;
}

export interface HealthIssue {
  entryId: string;
  title: string;
  kind: 'weak' | 'reused' | 'breached';
}

export interface HealthReport {
  totalEntries: number;
  issueCount: number;
  score: number;
  issues: HealthIssue[];
}

export interface AuditLog {
  id: string;
  event: string;
  eventType?: string;       // Rust sends event_type camelCase
  entryId: string | null;
  createdAt: string;
  timestamp?: string;       // Rust column name
  description?: string;
}

// ─── Vault lifecycle ─────────────────────────────────────────────────────────

export const ipc = {
  getVaultStatus: () =>
    invoke<VaultStatus>('get_vault_status'),

  unlockVault: (password: string, vaultPath: string) =>
    invoke<boolean>('unlock_vault', { password, vaultPath }),

  lockVault: () =>
    invoke<boolean>('lock_vault'),

  // ─── Entries ───────────────────────────────────────────────────────────────

  listEntries: () =>
    invoke<EntryMetadata[]>('list_entries'),

  getEntryDetail: (id: string) =>
    invoke<EntryDetail>('get_entry_detail', { id }),

  createEntry: (req: CreateEntryRequest) =>
    invoke<string>('create_entry', { req }),

  updateEntry: (id: string, req: CreateEntryRequest) =>
    invoke<void>('update_entry', { id, req }),

  deleteEntry: (id: string) =>
    invoke<void>('delete_entry', { id }),

  // ─── Generator ─────────────────────────────────────────────────────────────

  generatePassword: (opts: PasswordOptions) =>
    invoke<string>('generate_password', { opts }),

  generatePassphrase: (opts: PassphraseOptions) =>
    invoke<string>('generate_passphrase', { opts }),

  // ─── TOTP ──────────────────────────────────────────────────────────────────

  getTotpCode: (secret: string) =>
    invoke<string>('get_totp_code', { secret }),

  // ─── Security ──────────────────────────────────────────────────────────────

  getHealthReport: () =>
    invoke<HealthReport>('get_health_report'),

  getAuditLogs: () =>
    invoke<AuditLog[]>('get_audit_logs'),

  // ─── Import / Export ───────────────────────────────────────────────────────

  exportVaultJson: () =>
    invoke<string>('export_vault_json'),

  importVaultJson: (jsonData: string) =>
    invoke<number>('import_vault_json', { jsonData }),

  // ─── Settings ──────────────────────────────────────────────────────────────

  getSetting: (key: string) =>
    invoke<string | null>('get_setting', { key }),

  setSetting: (key: string, value: string) =>
    invoke<void>('set_setting', { key, value }),

  // ─── Native host registration ──────────────────────────────────────────────

  registerNativeHost: (extensionId: string) =>
    invoke<void>('register_native_host', { extensionId }),

  // ─── Breach check ──────────────────────────────────────────────────────────

  checkBreach: (entryId: string) =>
    invoke<{ entryId: string; title: string; breached: boolean; count: number }>('check_breach', { entryId }),

  // ─── Format-specific imports ───────────────────────────────────────────────

  importBitwarden: (jsonData: string) =>
    invoke<number>('import_bitwarden', { jsonData }),

  importLastpass: (csvData: string) =>
    invoke<number>('import_lastpass', { csvData }),

  import1Password: (csvData: string) =>
    invoke<number>('import_1password', { csvData }),
};
