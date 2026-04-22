import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

const workflowState = v.union(
  v.literal("draft"),
  v.literal("pending"),
  v.literal("issued"),
  v.literal("revoked"),
  v.literal("expired")
);

const blockchainStatus = v.union(
  v.literal("pending_anchor"),
  v.literal("anchored"),
  v.literal("revoked"),
  v.literal("expired")
);

const userRole = v.union(
  v.literal("student"),
  v.literal("issuer"),
  v.literal("verifier"),
  v.literal("admin")
);

export default defineSchema({
  certificateSequences: defineTable({
    sequenceYear: v.number(),
    currentValue: v.number(),
    updatedAt: v.string(),
  }).index("by_sequenceYear", ["sequenceYear"]),

  certificateTemplates: defineTable({
    id: v.string(),
    name: v.string(),
    description: v.string(),
    themeColor: v.string(),
    logoUrl: v.string(),
    accentLabel: v.string(),
    isDefault: v.boolean(),
    createdAt: v.string(),
    updatedAt: v.string(),
  })
    .index("by_templateId", ["id"])
    .index("by_name", ["name"])
    .index("by_isDefault", ["isDefault"]),

  certificates: defineTable({
    id: v.string(),
    certificateId: v.string(),
    studentName: v.string(),
    studentId: v.string(),
    studentEmail: v.string(),
    studentWallet: v.string(),
    courseName: v.string(),
    institutionName: v.string(),
    issuerWallet: v.string(),
    workflowState,
    blockchainStatus,
    certificateHash: v.union(v.string(), v.null()),
    issueTimestamp: v.union(v.string(), v.null()),
    expirationTimestamp: v.union(v.string(), v.null()),

    blockchainTxHash: v.string(),
    revocationReason: v.string(),
    metadata: v.any(),
    createdBy: v.string(),
    updatedBy: v.string(),
    createdAt: v.string(),
    updatedAt: v.string(),
  })
    .index("by_docId", ["id"])
    .index("by_certificateId", ["certificateId"])
    .index("by_studentId", ["studentId"])
    .index("by_studentWallet", ["studentWallet"])
    .index("by_issuerWallet", ["issuerWallet"])
    .index("by_workflowState", ["workflowState"]),

  certificateStateHistory: defineTable({
    id: v.string(),
    certificateId: v.string(),
    fromState: v.union(workflowState, v.null()),
    toState: workflowState,
    actorWallet: v.string(),
    actorRole: userRole,
    reason: v.string(),
    createdAt: v.string(),
  }).index("by_certificateId", ["certificateId"]),

  certificateAuditLogs: defineTable({
    id: v.string(),
    certificateId: v.union(v.string(), v.null()),
    action: v.string(),
    actorWallet: v.string(),
    actorRole: userRole,
    details: v.any(),
    createdAt: v.string(),
  }).index("by_certificateId", ["certificateId"]),
});
