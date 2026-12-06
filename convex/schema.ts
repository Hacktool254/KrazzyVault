import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  // One row per user — stores the encrypted vault blob for cloud sync.
  // The blob is encrypted client-side before upload; Convex never sees plaintext.
  vaultSync: defineTable({
    userId: v.string(),                   // Clerk / Convex auth user ID
    encryptedBlob: v.string(),            // Base64 AES-256-GCM ciphertext
    nonce: v.string(),                    // Base64 nonce used for this blob
    blobVersion: v.number(),             // Monotonic version for conflict detection
    updatedAt: v.number(),               // Unix ms timestamp
  }).index("by_user", ["userId"]),

  // Audit log — optional, stores event types only (no plaintext credentials).
  auditLog: defineTable({
    userId: v.string(),
    event: v.string(),                    // "unlock" | "copy" | "add" | "edit" | "delete" | "sync"
    entryId: v.optional(v.string()),      // UUID of the affected vault entry (opaque)
    createdAt: v.number(),
  }).index("by_user", ["userId"]),
});
