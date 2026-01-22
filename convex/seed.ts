import { mutation } from "./_generated/server";
import { v } from "convex/values";

// This is a one-time setup function to create the first admin code
// Call this function from the Convex dashboard to bootstrap your first admin user
export const createFirstAdminCode = mutation({
  args: {
    code: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    // Check if any admin codes already exist
    const existingCodes = await ctx.db.query("adminCodes").collect();
    
    if (existingCodes.length > 0) {
      throw new Error("Admin codes already exist. Use the admin panel to create new codes.");
    }

    // Use provided code or generate a default one
    const adminCode = args.code || "ADMIN2024";

    // Create the first admin code
    const codeId = await ctx.db.insert("adminCodes", {
      code: adminCode,
      isActive: true,
    });

    return {
      codeId,
      code: adminCode,
      message: `First admin code created: ${adminCode}`,
    };
  },
});
