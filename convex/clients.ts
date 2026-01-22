import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";

import type { QueryCtx, MutationCtx } from "./_generated/server";

async function requireAdmin(ctx: QueryCtx | MutationCtx) {
  const userId = await getAuthUserId(ctx);
  if (!userId) {
    throw new Error("Not authenticated");
  }

  const worker = await ctx.db
    .query("workers")
    .withIndex("by_user", (q) => q.eq("userId", userId))
    .first();

  if (!worker || worker.role !== "admin") {
    throw new Error("Access denied: Admin role required");
  }

  return worker;
}

export const getAllClients = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    return await ctx.db.query("clients").collect();
  },
});

export const createClient = mutation({
  args: {
    name: v.string(),
    address: v.string(),
    phone: v.optional(v.string()),
    email: v.optional(v.string()),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    return await ctx.db.insert("clients", {
      name: args.name,
      address: args.address,
      phone: args.phone,
      email: args.email,
      notes: args.notes,
    });
  },
});

export const updateClient = mutation({
  args: {
    clientId: v.id("clients"),
    name: v.string(),
    address: v.string(),
    phone: v.optional(v.string()),
    email: v.optional(v.string()),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    await ctx.db.patch(args.clientId, {
      name: args.name,
      address: args.address,
      phone: args.phone,
      email: args.email,
      notes: args.notes,
    });
  },
});

export const deleteClient = mutation({
  args: {
    clientId: v.id("clients"),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    // Check if client has any appointments
    const appointments = await ctx.db
      .query("appointments")
      .filter((q) => q.eq(q.field("clientId"), args.clientId))
      .collect();

    if (appointments.length > 0) {
      throw new Error("Cannot delete client with existing appointments. Please delete appointments first.");
    }

    await ctx.db.delete(args.clientId);
  },
});
