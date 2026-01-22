import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";

export const getCurrentWorker = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return null;
    }

    const worker = await ctx.db
      .query("workers")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();

    return worker;
  },
});

export const createWorkerProfile = mutation({
  args: {
    name: v.string(),
    phone: v.optional(v.string()),
    role: v.optional(v.union(v.literal("admin"), v.literal("worker"))),
    adminCode: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    // Get user's email from auth
    const user = await ctx.db.get(userId);
    if (!user || !user.email) {
      throw new Error("User email not found");
    }

    // Check if worker profile already exists
    const existingWorker = await ctx.db
      .query("workers")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();

    if (existingWorker) {
      throw new Error("Worker profile already exists");
    }

    // Check if email is already used by another worker
    const existingEmailWorker = await ctx.db
      .query("workers")
      .withIndex("by_email", (q) => q.eq("email", user.email!))
      .first();

    if (existingEmailWorker) {
      throw new Error("This email is already associated with another worker profile");
    }

    let finalRole = args.role || "worker";

    // If trying to register as admin, validate the admin code
    if (args.role === "admin") {
      if (!args.adminCode) {
        throw new Error("Admin code is required for admin registration");
      }

      const adminCodeRecord = await ctx.db
        .query("adminCodes")
        .withIndex("by_code", (q) => q.eq("code", args.adminCode!))
        .first();

      if (!adminCodeRecord || !adminCodeRecord.isActive) {
        throw new Error("Invalid or inactive admin code");
      }

      // Mark the admin code as used
      await ctx.db.patch(adminCodeRecord._id, {
        isActive: false,
        usedBy: userId,
        usedAt: Date.now(),
      });

      finalRole = "admin";
    }

    return await ctx.db.insert("workers", {
      userId,
      email: user.email!,
      name: args.name,
      phone: args.phone,
      role: finalRole,
      isActive: true,
    });
  },
});

export const updateWorkerProfile = mutation({
  args: {
    name: v.string(),
    phone: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    const worker = await ctx.db
      .query("workers")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();

    if (!worker) {
      throw new Error("Worker profile not found");
    }

    await ctx.db.patch(worker._id, {
      name: args.name,
      phone: args.phone,
    });
  },
});

export const getAllWorkers = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    // Check if current user is admin
    const currentWorker = await ctx.db
      .query("workers")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();

    if (!currentWorker || currentWorker.role !== "admin") {
      throw new Error("Access denied: Admin role required");
    }

    return await ctx.db.query("workers").filter((q) => q.eq(q.field("isActive"), true)).collect();
  },
});

// Admin-only function to create a new worker
export const createWorker = mutation({
  args: {
    name: v.string(),
    email: v.string(),
    phone: v.optional(v.string()),
    role: v.union(v.literal("admin"), v.literal("worker")),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    // Check if current user is admin
    const currentWorker = await ctx.db
      .query("workers")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();

    if (!currentWorker || currentWorker.role !== "admin") {
      throw new Error("Access denied: Admin role required");
    }

    // Check if email is already used
    const existingWorker = await ctx.db
      .query("workers")
      .withIndex("by_email", (q) => q.eq("email", args.email))
      .first();

    if (existingWorker) {
      throw new Error("This email is already associated with a worker profile");
    }

    // Create a placeholder user ID (this worker will need to sign up with this email)
    return await ctx.db.insert("workers", {
      userId: "" as any, // Will be updated when they actually sign up
      email: args.email,
      name: args.name,
      phone: args.phone,
      role: args.role,
      isActive: true,
    });
  },
});

// Admin-only function to update a worker
export const updateWorker = mutation({
  args: {
    workerId: v.id("workers"),
    name: v.string(),
    email: v.string(),
    phone: v.optional(v.string()),
    role: v.union(v.literal("admin"), v.literal("worker")),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    // Check if current user is admin
    const currentWorker = await ctx.db
      .query("workers")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();

    if (!currentWorker || currentWorker.role !== "admin") {
      throw new Error("Access denied: Admin role required");
    }

    // Check if email is already used by another worker
    const existingWorker = await ctx.db
      .query("workers")
      .withIndex("by_email", (q) => q.eq("email", args.email))
      .first();

    if (existingWorker && existingWorker._id !== args.workerId) {
      throw new Error("This email is already associated with another worker profile");
    }

    await ctx.db.patch(args.workerId, {
      name: args.name,
      email: args.email,
      phone: args.phone,
      role: args.role,
    });
  },
});

// Admin-only function to delete a worker
export const deleteWorker = mutation({
  args: {
    workerId: v.id("workers"),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    // Check if current user is admin
    const currentWorker = await ctx.db
      .query("workers")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();

    if (!currentWorker || currentWorker.role !== "admin") {
      throw new Error("Access denied: Admin role required");
    }

    // Don't allow deleting yourself
    if (args.workerId === currentWorker._id) {
      throw new Error("Cannot delete your own worker profile");
    }

    // Check if worker has any appointments
    const appointments = await ctx.db
      .query("appointments")
      .withIndex("by_worker", (q) => q.eq("workerId", args.workerId))
      .collect();

    if (appointments.length > 0) {
      throw new Error("Cannot delete worker with existing appointments. Please reassign or delete appointments first.");
    }

    await ctx.db.delete(args.workerId);
  },
});

// Admin-only function to create admin codes
export const createAdminCode = mutation({
  args: {
    code: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    // Check if current user is admin
    const currentWorker = await ctx.db
      .query("workers")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();

    if (!currentWorker || currentWorker.role !== "admin") {
      throw new Error("Access denied: Admin role required");
    }

    // Check if code already exists
    const existingCode = await ctx.db
      .query("adminCodes")
      .withIndex("by_code", (q) => q.eq("code", args.code))
      .first();

    if (existingCode) {
      throw new Error("Admin code already exists");
    }

    return await ctx.db.insert("adminCodes", {
      code: args.code,
      isActive: true,
      createdBy: userId,
    });
  },
});

// Admin-only function to list admin codes
export const getAdminCodes = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    // Check if current user is admin
    const currentWorker = await ctx.db
      .query("workers")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();

    if (!currentWorker || currentWorker.role !== "admin") {
      throw new Error("Access denied: Admin role required");
    }

    const codes = await ctx.db.query("adminCodes").collect();
    
    // Get user details for codes that have been used
    const codesWithDetails = await Promise.all(
      codes.map(async (code) => {
        let usedByUser = null;
        let createdByUser = null;
        
        if (code.usedBy) {
          const user = await ctx.db.get(code.usedBy);
          usedByUser = user ? { email: user.email } : null;
        }
        
        if (code.createdBy) {
          const user = await ctx.db.get(code.createdBy);
          createdByUser = user ? { email: user.email } : null;
        }
        
        return {
          ...code,
          usedByUser,
          createdByUser,
        };
      })
    );

    return codesWithDetails.sort((a, b) => b._creationTime - a._creationTime);
  },
});
