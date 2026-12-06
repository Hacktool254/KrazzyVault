import { z } from "zod";

// ─── Vault Entry ────────────────────────────────────────────────────────────

export const CustomFieldSchema = z.object({
  id: z.string().uuid(),
  label: z.string(),
  type: z.enum(["text", "hidden", "date", "url"]),
  value: z.string(),
});

export const VaultEntrySchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  urls: z.array(z.string()),
  username: z.string(),
  password: z.string(),
  totp: z.string().optional(),            // Base32 TOTP secret
  notes: z.string(),
  tags: z.array(z.string()),
  folderId: z.string().uuid().nullable(),
  customFields: z.array(CustomFieldSchema),
  passwordHistory: z.array(z.object({
    password: z.string(),
    changedAt: z.number(),
  })),
  favourite: z.boolean(),
  createdAt: z.number(),
  updatedAt: z.number(),
});

export type VaultEntry = z.infer<typeof VaultEntrySchema>;
export type CustomField = z.infer<typeof CustomFieldSchema>;

// ─── Folder ──────────────────────────────────────────────────────────────────

export const FolderSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  parentId: z.string().uuid().nullable(),
  createdAt: z.number(),
});

export type Folder = z.infer<typeof FolderSchema>;

// ─── Vault (decrypted in-memory) ─────────────────────────────────────────────

export const VaultSchema = z.object({
  version: z.number(),                    // Schema version for migration
  entries: z.array(VaultEntrySchema),
  folders: z.array(FolderSchema),
});

export type Vault = z.infer<typeof VaultSchema>;

// ─── Sync payload ────────────────────────────────────────────────────────────

export type SyncPushResult =
  | { success: true; conflict: false; serverVersion: number }
  | { success: false; conflict: true; serverVersion: number };

// ─── Password health ─────────────────────────────────────────────────────────

export type PasswordHealth = {
  entryId: string;
  name: string;
  weak: boolean;
  reused: boolean;
  breached: boolean;
  score: number;                          // 0–100
};
