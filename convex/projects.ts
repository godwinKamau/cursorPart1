import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

/**
 * Generate a random 8-character alphanumeric join code.
 */
function generateJoinCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no ambiguous chars
  let code = "";
  for (let i = 0; i < 8; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

/**
 * Create a new project. The creator is automatically added as an admin.
 */
export const create = mutation({
  args: {
    name: v.string(),
    description: v.optional(v.string()),
    clerkId: v.string(),
  },
  handler: async (ctx, args) => {
    const joinCode = generateJoinCode();
    const projectId = await ctx.db.insert("projects", {
      name: args.name,
      description: args.description,
      joinCode,
      createdBy: args.clerkId,
      createdAt: Date.now(),
    });

    // Add creator as admin member
    await ctx.db.insert("projectMembers", {
      projectId,
      clerkId: args.clerkId,
      role: "admin",
    });

    return projectId;
  },
});

/**
 * Get all projects a user belongs to.
 */
export const getByUser = query({
  args: { clerkId: v.string() },
  handler: async (ctx, args) => {
    const memberships = await ctx.db
      .query("projectMembers")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", args.clerkId))
      .collect();

    const projects = await Promise.all(
      memberships.map(async (m) => {
        const project = await ctx.db.get(m.projectId);
        return project ? { ...project, myRole: m.role } : null;
      })
    );

    return projects.filter(Boolean);
  },
});

/**
 * Get a single project by ID.
 */
export const getById = query({
  args: { projectId: v.id("projects") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.projectId);
  },
});

/**
 * Join a project using a join code.
 */
export const join = mutation({
  args: {
    joinCode: v.string(),
    clerkId: v.string(),
  },
  handler: async (ctx, args) => {
    const project = await ctx.db
      .query("projects")
      .withIndex("by_joinCode", (q) => q.eq("joinCode", args.joinCode.toUpperCase()))
      .unique();

    if (!project) {
      throw new Error("Invalid join code. Please check and try again.");
    }

    // Check if already a member
    const existing = await ctx.db
      .query("projectMembers")
      .withIndex("by_projectId_clerkId", (q) =>
        q.eq("projectId", project._id).eq("clerkId", args.clerkId)
      )
      .unique();

    if (existing) {
      throw new Error("You are already a member of this project.");
    }

    await ctx.db.insert("projectMembers", {
      projectId: project._id,
      clerkId: args.clerkId,
      role: "member",
    });

    return project._id;
  },
});

/**
 * Regenerate the join code for a project (admin only).
 */
export const regenerateJoinCode = mutation({
  args: {
    projectId: v.id("projects"),
    clerkId: v.string(),
  },
  handler: async (ctx, args) => {
    // Verify caller is admin
    const membership = await ctx.db
      .query("projectMembers")
      .withIndex("by_projectId_clerkId", (q) =>
        q.eq("projectId", args.projectId).eq("clerkId", args.clerkId)
      )
      .unique();

    if (!membership || membership.role !== "admin") {
      throw new Error("Only project admins can regenerate the join code.");
    }

    const newCode = generateJoinCode();
    await ctx.db.patch(args.projectId, { joinCode: newCode });
    return newCode;
  },
});

/**
 * Get all members of a project, with user info.
 */
export const getMembers = query({
  args: { projectId: v.id("projects") },
  handler: async (ctx, args) => {
    const members = await ctx.db
      .query("projectMembers")
      .withIndex("by_projectId", (q) => q.eq("projectId", args.projectId))
      .collect();

    const withUserInfo = await Promise.all(
      members.map(async (m) => {
        const user = await ctx.db
          .query("users")
          .withIndex("by_clerkId", (q) => q.eq("clerkId", m.clerkId))
          .unique();
        return {
          _id: m._id,
          clerkId: m.clerkId,
          role: m.role,
          name: user?.name ?? "Unknown",
          email: user?.email ?? "",
          imageUrl: user?.imageUrl,
        };
      })
    );

    return withUserInfo;
  },
});

/**
 * Get the current user's membership in a project.
 */
export const getMyMembership = query({
  args: {
    projectId: v.id("projects"),
    clerkId: v.string(),
  },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("projectMembers")
      .withIndex("by_projectId_clerkId", (q) =>
        q.eq("projectId", args.projectId).eq("clerkId", args.clerkId)
      )
      .unique();
  },
});

/**
 * Update a member's role (admin only).
 */
export const updateMemberRole = mutation({
  args: {
    projectId: v.id("projects"),
    callerClerkId: v.string(),
    targetClerkId: v.string(),
    newRole: v.union(v.literal("admin"), v.literal("member")),
  },
  handler: async (ctx, args) => {
    // Verify caller is admin
    const callerMembership = await ctx.db
      .query("projectMembers")
      .withIndex("by_projectId_clerkId", (q) =>
        q.eq("projectId", args.projectId).eq("clerkId", args.callerClerkId)
      )
      .unique();

    if (!callerMembership || callerMembership.role !== "admin") {
      throw new Error("Only project admins can change member roles.");
    }

    // Find target membership
    const targetMembership = await ctx.db
      .query("projectMembers")
      .withIndex("by_projectId_clerkId", (q) =>
        q.eq("projectId", args.projectId).eq("clerkId", args.targetClerkId)
      )
      .unique();

    if (!targetMembership) {
      throw new Error("User is not a member of this project.");
    }

    await ctx.db.patch(targetMembership._id, { role: args.newRole });
  },
});

/**
 * Remove a member from a project (admin only).
 */
export const removeMember = mutation({
  args: {
    projectId: v.id("projects"),
    callerClerkId: v.string(),
    targetClerkId: v.string(),
  },
  handler: async (ctx, args) => {
    // Verify caller is admin
    const callerMembership = await ctx.db
      .query("projectMembers")
      .withIndex("by_projectId_clerkId", (q) =>
        q.eq("projectId", args.projectId).eq("clerkId", args.callerClerkId)
      )
      .unique();

    if (!callerMembership || callerMembership.role !== "admin") {
      throw new Error("Only project admins can remove members.");
    }

    // Cannot remove yourself
    if (args.callerClerkId === args.targetClerkId) {
      throw new Error("You cannot remove yourself from the project.");
    }

    const targetMembership = await ctx.db
      .query("projectMembers")
      .withIndex("by_projectId_clerkId", (q) =>
        q.eq("projectId", args.projectId).eq("clerkId", args.targetClerkId)
      )
      .unique();

    if (!targetMembership) {
      throw new Error("User is not a member of this project.");
    }

    await ctx.db.delete(targetMembership._id);
  },
});
