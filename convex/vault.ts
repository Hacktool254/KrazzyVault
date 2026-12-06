import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

// Pull the latest encrypted vault blob for the authenticated user.
export const getVault = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;
    return await ctx.db
      .query("vaultSync")
      .withIndex("by_user", (q) => q.eq("userId", identity.subject))
      .unique();
  },
});

// Push an updated encrypted vault blob. Uses optimistic version check to
// prevent accidental overwrites if two devices sync simultaneously.
export const pushVault = mutation({
  args: {
    encryptedBlob: v.string(),
    nonce: v.string(),
    expectedVersion: v.number(), // must match current blobVersion, or 0 for first push
  },
  handler: async (ctx, { encryptedBlob, nonce, expectedVersion }) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Unauthenticated");

    const existing = await ctx.db
      .query("vaultSync")
      .withIndex("by_user", (q) => q.eq("userId", identity.subject))
      .unique();

    const currentVersion = existing?.blobVersion ?? 0;
    if (currentVersion !== expectedVersion) {
      return { success: false, conflict: true, serverVersion: currentVersion };
    }

    const newVersion = currentVersion + 1;
    if (existing) {
      await ctx.db.patch(existing._id, {
        encryptedBlob,
        nonce,
        blobVersion: newVersion,
        updatedAt: Date.now(),
      });
    } else {
      await ctx.db.insert("vaultSync", {
        userId: identity.subject,
        encryptedBlob,
        nonce,
        blobVersion: newVersion,
        updatedAt: Date.now(),
      });
    }

    return { success: true, conflict: false, serverVersion: newVersion };
  },
});
