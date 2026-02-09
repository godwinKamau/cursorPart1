import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

/**
 * Get all tickets for a project.
 */
export const getByProject = query({
  args: { projectId: v.id("projects") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("tickets")
      .withIndex("by_projectId", (q) => q.eq("projectId", args.projectId))
      .order("desc")
      .collect();
  },
});

/**
 * Get tickets assigned to a specific user (for extension).
 */
export const getByUser = query({
  args: { clerkId: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("tickets")
      .withIndex("by_assignedTo", (q) => q.eq("assignedTo", args.clerkId))
      .order("desc")
      .collect();
  },
});

/**
 * Get non-completed tickets assigned to a specific user (for extension).
 */
export const getActiveByUser = query({
  args: { clerkId: v.string() },
  handler: async (ctx, args) => {
    const tickets = await ctx.db
      .query("tickets")
      .withIndex("by_assignedTo", (q) => q.eq("assignedTo", args.clerkId))
      .order("desc")
      .collect();
    return tickets.filter((t) => t.status !== "completed");
  },
});

/**
 * Get a single ticket by ID.
 */
export const getById = query({
  args: { ticketId: v.id("tickets") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.ticketId);
  },
});

/**
 * Create a new ticket within a project (admin action).
 */
export const create = mutation({
  args: {
    projectId: v.id("projects"),
    title: v.string(),
    description: v.string(),
    priority: v.union(
      v.literal("low"),
      v.literal("medium"),
      v.literal("high")
    ),
    assignedTo: v.optional(v.string()),
    assignedToName: v.optional(v.string()),
    createdBy: v.string(),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    return await ctx.db.insert("tickets", {
      projectId: args.projectId,
      title: args.title,
      description: args.description,
      status: "open",
      priority: args.priority,
      assignedTo: args.assignedTo,
      assignedToName: args.assignedToName,
      createdBy: args.createdBy,
      createdAt: now,
      updatedAt: now,
    });
  },
});

/**
 * Assign a ticket to a user (admin action).
 */
export const assign = mutation({
  args: {
    ticketId: v.id("tickets"),
    assignedTo: v.string(),
    assignedToName: v.string(),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.ticketId, {
      assignedTo: args.assignedTo,
      assignedToName: args.assignedToName,
      updatedAt: Date.now(),
    });
  },
});

/**
 * Update ticket status (user action from extension or dashboard).
 */
export const updateStatus = mutation({
  args: {
    ticketId: v.id("tickets"),
    status: v.union(
      v.literal("open"),
      v.literal("in_progress"),
      v.literal("needs_review"),
      v.literal("needs_assistance"),
      v.literal("completed")
    ),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.ticketId, {
      status: args.status,
      updatedAt: Date.now(),
    });
  },
});

/**
 * Delete a ticket (admin action).
 */
export const remove = mutation({
  args: { ticketId: v.id("tickets") },
  handler: async (ctx, args) => {
    await ctx.db.delete(args.ticketId);
  },
});
