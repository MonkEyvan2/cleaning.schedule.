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

export const getMyAppointments = query({
  args: {
    date: v.optional(v.string()),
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
      return [];
    }

    let appointments;

    if (args.date) {
      appointments = await ctx.db
        .query("appointments")
        .withIndex("by_worker_and_date", (q) => 
          q.eq("workerId", worker._id).eq("date", args.date!)
        )
        .collect();
    } else {
      appointments = await ctx.db
        .query("appointments")
        .withIndex("by_worker", (q) => q.eq("workerId", worker._id))
        .collect();
    }

    // Get client and worker details for each appointment
    const appointmentsWithDetails = await Promise.all(
      appointments.map(async (appointment) => {
        const client = await ctx.db.get(appointment.clientId);
        const appointmentWorker = await ctx.db.get(appointment.workerId);
        
        return {
          ...appointment,
          client,
          worker: appointmentWorker,
        };
      })
    );

    return appointmentsWithDetails.sort((a, b) => {
      if (a.date !== b.date) {
        return a.date.localeCompare(b.date);
      }
      return a.startTime.localeCompare(b.startTime);
    });
  },
});

export const getAllAppointments = query({
  args: {
    date: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    let appointments;

    if (args.date) {
      appointments = await ctx.db
        .query("appointments")
        .withIndex("by_date", (q) => q.eq("date", args.date!))
        .collect();
    } else {
      appointments = await ctx.db.query("appointments").collect();
    }

    // Get client and worker details for each appointment
    const appointmentsWithDetails = await Promise.all(
      appointments.map(async (appointment) => {
        const client = await ctx.db.get(appointment.clientId);
        const worker = await ctx.db.get(appointment.workerId);
        
        return {
          ...appointment,
          client,
          worker,
        };
      })
    );

    return appointmentsWithDetails.sort((a, b) => {
      if (a.date !== b.date) {
        return a.date.localeCompare(b.date);
      }
      return a.startTime.localeCompare(b.startTime);
    });
  },
});

export const createAppointment = mutation({
  args: {
    clientId: v.id("clients"),
    workerId: v.id("workers"),
    date: v.string(),
    startTime: v.string(),
    endTime: v.string(),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    return await ctx.db.insert("appointments", {
      clientId: args.clientId,
      workerId: args.workerId,
      date: args.date,
      startTime: args.startTime,
      endTime: args.endTime,
      status: "scheduled",
      notes: args.notes,
    });
  },
});

export const updateAppointment = mutation({
  args: {
    appointmentId: v.id("appointments"),
    clientId: v.optional(v.id("clients")),
    workerId: v.optional(v.id("workers")),
    date: v.optional(v.string()),
    startTime: v.optional(v.string()),
    endTime: v.optional(v.string()),
    status: v.optional(v.union(v.literal("scheduled"), v.literal("completed"), v.literal("cancelled"))),
    notes: v.optional(v.string()),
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

    // Get the appointment to check permissions
    const appointment = await ctx.db.get(args.appointmentId);
    if (!appointment) {
      throw new Error("Appointment not found");
    }

    // Workers can only update status of their own appointments
    // Admins can update any appointment
    if (worker.role === "worker") {
      if (appointment.workerId !== worker._id) {
        throw new Error("Access denied: Can only update your own appointments");
      }
      // Workers can only update status
      if (args.clientId || args.workerId || args.date || args.startTime || args.endTime) {
        throw new Error("Access denied: Workers can only update appointment status");
      }
    }

    const { appointmentId, ...updates } = args;
    const filteredUpdates = Object.fromEntries(
      Object.entries(updates).filter(([_, value]) => value !== undefined)
    );

    await ctx.db.patch(appointmentId, filteredUpdates);
  },
});

export const deleteAppointment = mutation({
  args: {
    appointmentId: v.id("appointments"),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    await ctx.db.delete(args.appointmentId);
  },
});
