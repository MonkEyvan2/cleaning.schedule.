import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { authTables } from "@convex-dev/auth/server";

const applicationTables = {
  workers: defineTable({
    userId: v.id("users"),
    email: v.optional(v.string()),
    name: v.string(),
    phone: v.optional(v.string()),
    role: v.optional(v.union(v.literal("admin"), v.literal("worker"))),
    isActive: v.boolean(),
  })
    .index("by_user", ["userId"])
    .index("by_email", ["email"]),

  clients: defineTable({
    name: v.string(),
    address: v.string(),
    phone: v.optional(v.string()),
    email: v.optional(v.string()),
    notes: v.optional(v.string()),
  }),

  appointments: defineTable({
    clientId: v.id("clients"),
    workerId: v.id("workers"),
    date: v.string(), // YYYY-MM-DD format
    startTime: v.string(), // HH:MM format
    endTime: v.string(), // HH:MM format
    status: v.union(v.literal("scheduled"), v.literal("completed"), v.literal("cancelled")),
    notes: v.optional(v.string()),
  })
    .index("by_worker", ["workerId"])
    .index("by_date", ["date"])
    .index("by_worker_and_date", ["workerId", "date"]),

  adminCodes: defineTable({
    code: v.string(),
    isActive: v.boolean(),
    createdBy: v.optional(v.id("users")),
    usedBy: v.optional(v.id("users")),
    usedAt: v.optional(v.number()),
  }).index("by_code", ["code"]),
};

export default defineSchema({
  ...authTables,
  ...applicationTables,
});
