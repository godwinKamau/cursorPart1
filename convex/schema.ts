import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  users: defineTable({
    clerkId: v.string(),
    name: v.string(),
    email: v.string(),
    imageUrl: v.optional(v.string()),
  }).index("by_clerkId", ["clerkId"]),

  projects: defineTable({
    name: v.string(),
    description: v.optional(v.string()),
    joinCode: v.string(),
    createdBy: v.string(),
    createdAt: v.number(),
  }).index("by_joinCode", ["joinCode"]),

  projectMembers: defineTable({
    projectId: v.id("projects"),
    clerkId: v.string(),
    role: v.union(v.literal("admin"), v.literal("member")),
  })
    .index("by_projectId", ["projectId"])
    .index("by_clerkId", ["clerkId"])
    .index("by_projectId_clerkId", ["projectId", "clerkId"]),

  tickets: defineTable({
    projectId: v.id("projects"),
    title: v.string(),
    description: v.string(),
    status: v.union(
      v.literal("open"),
      v.literal("in_progress"),
      v.literal("needs_review"),
      v.literal("needs_assistance"),
      v.literal("completed")
    ),
    assignedTo: v.optional(v.string()),
    assignedToName: v.optional(v.string()),
    createdBy: v.string(),
    priority: v.union(
      v.literal("low"),
      v.literal("medium"),
      v.literal("high")
    ),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_projectId", ["projectId"])
    .index("by_assignedTo", ["assignedTo"])
    .index("by_status", ["status"])
    .index("by_createdBy", ["createdBy"]),
});
