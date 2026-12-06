import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

export const logEvent = mutation({
  args: {
    event: v.string(),
    entryId: v.optional(v.string()),
  },
  handler: async (ctx, { event, entryId }) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Unauthenticated");
    await ctx.db.insert("auditLog", {
      userId: identity.subject,
      event,
      entryId,
      createdAt: Date.now(),
    });
  },
});

export const getAuditLog = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, { limit }) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [];
    const entries = await ctx.db
      .query("auditLog")
      .withIndex("by_user", (q) => q.eq("userId", identity.subject))
      .order("desc")
      .take(limit ?? 100);
    return entries;
  },
});
