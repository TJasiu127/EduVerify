import { v } from "convex/values";
import type {
  AuditLogRecord,
  CertificateRecord,
  StateHistoryRecord,
} from "../lib/types";
import {
  assertRole,
  assertTransition,
  generateCertificateHash,
  mutation,
  normalizeWallet,
  nullableSessionUserValidator,
  query,
  sessionUserValidator,
  sortByCreatedAtDesc,
  stripSystemFields,
  workflowStateValidator,
} from "./shared";

type IndexRange = {
  eq: (field: string, value: unknown) => unknown;
};

type QueryResult<T> = {
  withIndex: (indexName: string, builder: (query: IndexRange) => unknown) => {
    unique: () => Promise<T | null>;
    collect: () => Promise<T[]>;
  };
  collect: () => Promise<T[]>;
};

type StoredCertificate = CertificateRecord & {
  _id: unknown;
  _creationTime: number;
};

type StoredStateHistory = StateHistoryRecord & {
  _id: unknown;
  _creationTime: number;
};

type StoredAuditLog = AuditLogRecord & {
  _id: unknown;
  _creationTime: number;
};

type StoredSequence = {
  _id: unknown;
  _creationTime: number;
  sequenceYear: number;
  currentValue: number;
  updatedAt: string;
};



type ReaderDb = {
  query(tableName: "certificates"): QueryResult<StoredCertificate>;
  query(tableName: "certificateStateHistory"): QueryResult<StoredStateHistory>;
  query(tableName: "certificateAuditLogs"): QueryResult<StoredAuditLog>;
  query(tableName: "certificateSequences"): QueryResult<StoredSequence>;
  query(
    tableName:
      | "certificates"
      | "certificateStateHistory"
      | "certificateAuditLogs"
      | "certificateSequences"
  ): QueryResult<StoredCertificate | StoredStateHistory | StoredAuditLog | StoredSequence>;
};

type WriterDb = ReaderDb & {
  insert: (
    tableName:
      | "certificates"
      | "certificateStateHistory"
      | "certificateAuditLogs"
      | "certificateSequences",
    value: Record<string, unknown>
  ) => Promise<unknown>;
  patch: (id: unknown, value: Record<string, unknown>) => Promise<void>;
};

async function getCertificateDocument(db: ReaderDb, certificateId: string) {
  return await db
    .query("certificates")
    .withIndex("by_certificateId", (q) => q.eq("certificateId", certificateId))
    .unique() as StoredCertificate | null;
}

async function nextCertificateId(db: WriterDb, nowIso: string) {
  const year = new Date(nowIso).getUTCFullYear();
  const existing = await db
    .query("certificateSequences")
    .withIndex("by_sequenceYear", (q) => q.eq("sequenceYear", year))
    .unique() as StoredSequence | null;

  if (!existing) {
    await db.insert("certificateSequences", {
      sequenceYear: year,
      currentValue: 1,
      updatedAt: nowIso,
    });

    return `CERT-${year}-0001`;
  }

  const nextValue = Number(existing.currentValue) + 1;
  await db.patch(existing._id, {
    currentValue: nextValue,
    updatedAt: nowIso,
  });

  return `CERT-${year}-${nextValue.toString().padStart(4, "0")}`;
}

async function logStateTransition(
  db: WriterDb,
  certificateId: string,
  fromState: string | null,
  toState: string,
  actor: { wallet: string; primaryRole: "student" | "issuer" | "verifier" | "admin" },
  reason = "",
  createdAt = new Date().toISOString()
) {
  await db.insert("certificateStateHistory", {
    id: crypto.randomUUID(),
    certificateId,
    fromState,
    toState,
    actorWallet: actor.wallet,
    actorRole: actor.primaryRole,
    reason,
    createdAt,
  });
}

async function logAudit(
  db: WriterDb,
  action: string,
  actor: { wallet: string; primaryRole: "student" | "issuer" | "verifier" | "admin" },
  certificateId: string | null,
  details: Record<string, unknown> = {},
  createdAt = new Date().toISOString()
) {
  await db.insert("certificateAuditLogs", {
    id: crypto.randomUUID(),
    certificateId,
    action,
    actorWallet: actor.wallet,
    actorRole: actor.primaryRole,
    details,
    createdAt,
  });
}

function toCertificate(record: StoredCertificate | null) {
  if (!record) {
    return null;
  }

  return stripSystemFields(record) as CertificateRecord;
}

function textMatch(value: string, queryText: string) {
  return value.toLowerCase().includes(queryText);
}

export const list = query({
  args: {
    workflowState: v.optional(workflowStateValidator),
    query: v.optional(v.string()),
    actor: v.optional(nullableSessionUserValidator),
  },
  handler: async (ctx, args) => {
    const actor = args.actor ?? null;
    const workflowState = args.workflowState;
    const queryText = args.query?.trim().toLowerCase();

    const base = workflowState
      ? ((await ctx.db
          .query("certificates")
          .withIndex("by_workflowState", (q) => q.eq("workflowState", workflowState))
          .collect()) as StoredCertificate[])
      : ((await ctx.db.query("certificates").collect()) as StoredCertificate[]);

    const filtered = base.filter((certificate) => {
      if (
        actor &&
        !actor.roles.includes("admin") &&
        !actor.roles.includes("issuer") &&
        certificate.studentWallet !== actor.wallet
      ) {
        return false;
      }

      if (!queryText) {
        return true;
      }

      return (
        textMatch(String(certificate.certificateId), queryText) ||
        textMatch(String(certificate.studentName), queryText) ||
        textMatch(String(certificate.studentId), queryText) ||
        textMatch(String(certificate.courseName), queryText)
      );
    });

    return sortByCreatedAtDesc(filtered.map((certificate) => toCertificate(certificate)!)).slice(0, 200);
  },
});

export const getDetail = query({
  args: {
    certificateId: v.string(),
  },
  handler: async (ctx, { certificateId }) => {
    const certificate = await getCertificateDocument(ctx.db as ReaderDb, certificateId);

    if (!certificate) {
      throw new Error("Certificate not found");
    }

    const history = (await ctx.db
      .query("certificateStateHistory")
      .withIndex("by_certificateId", (q) => q.eq("certificateId", certificateId))
      .collect()) as StoredStateHistory[];
    const auditLogs = (await ctx.db
      .query("certificateAuditLogs")
      .withIndex("by_certificateId", (q) => q.eq("certificateId", certificateId))
      .collect()) as StoredAuditLog[];

    return {
      certificate: toCertificate(certificate),
      history: sortByCreatedAtDesc(history.map((item) => stripSystemFields(item)!)),
      auditLogs: sortByCreatedAtDesc(auditLogs.map((item) => stripSystemFields(item)!)),
    };
  },
});

export const getPdfPayload = query({
  args: {
    certificateId: v.string(),
  },
  handler: async (ctx, { certificateId }) => {
    const certificate = await getCertificateDocument(ctx.db as ReaderDb, certificateId);

    if (!certificate) {
      throw new Error("Certificate not found");
    }

    return {
      certificate: toCertificate(certificate),
      template: {
        id: "template-default",
        name: "Default University",
        description: "Default modern certificate design",
        themeColor: "#06b6d4",
        logoUrl: "",
        accentLabel: "Authentic Academic Credential",
        isDefault: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    };
  },
});

export const createDraft = mutation({
  args: {
    input: v.object({
      studentName: v.string(),
      studentId: v.string(),
      studentEmail: v.string(),
      studentWallet: v.string(),
      courseName: v.string(),
      institutionName: v.string(),
      expirationTimestamp: v.optional(v.union(v.string(), v.null())),
      metadata: v.optional(v.any()),
    }),
    actor: sessionUserValidator,
  },
  handler: async (ctx, { input, actor }) => {
    assertRole(["admin", "issuer"], actor.roles);

    const nowIso = new Date().toISOString();
    const certificateId = await nextCertificateId(ctx.db as WriterDb, nowIso);
    const record = {
      id: crypto.randomUUID(),
      certificateId,
      studentName: input.studentName,
      studentId: input.studentId,
      studentEmail: input.studentEmail,
      studentWallet: normalizeWallet(input.studentWallet),
      courseName: input.courseName,
      institutionName: input.institutionName,
      issuerWallet: "",
      workflowState: "draft" as const,
      blockchainStatus: "pending_anchor" as const,
      certificateHash: null,
      issueTimestamp: null,
      expirationTimestamp: input.expirationTimestamp ?? null,
      blockchainTxHash: "",
      revocationReason: "",
      metadata: input.metadata ?? {},
      createdBy: actor.wallet,
      updatedBy: actor.wallet,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    const documentId = await (ctx.db as WriterDb).insert("certificates", record);
    await logStateTransition(ctx.db as WriterDb, certificateId, null, "draft", actor, "Draft created", nowIso);
    await logAudit(
      ctx.db as WriterDb,
      "certificate.draft_created",
      actor,
      certificateId,
      { studentId: input.studentId },
      nowIso
    );

    return stripSystemFields({
      _id: documentId,
      _creationTime: Date.now(),
      ...record,
    });
  },
});

export const bulkCreate = mutation({
  args: {
    items: v.array(
      v.object({
        studentName: v.string(),
        studentId: v.string(),
        studentEmail: v.string(),
        studentWallet: v.string(),
        courseName: v.string(),
        institutionName: v.string(),
        expirationTimestamp: v.optional(v.union(v.string(), v.null())),
        metadata: v.optional(v.any()),
      })
    ),
    actor: sessionUserValidator,
  },
  handler: async (ctx, { items, actor }) => {
    assertRole(["admin", "issuer"], actor.roles);

    const nowIso = new Date().toISOString();
    const created: Array<Record<string, unknown>> = [];

    for (const item of items) {
      const certificateId = await nextCertificateId(ctx.db as WriterDb, nowIso);
      const record = {
        id: crypto.randomUUID(),
        certificateId,
        studentName: item.studentName,
        studentId: item.studentId,
        studentEmail: item.studentEmail,
        studentWallet: normalizeWallet(item.studentWallet),
        courseName: item.courseName,
        institutionName: item.institutionName,
        issuerWallet: "",
        workflowState: "draft" as const,
        blockchainStatus: "pending_anchor" as const,
        certificateHash: null,
        issueTimestamp: null,
        expirationTimestamp: item.expirationTimestamp ?? null,
        blockchainTxHash: "",
        revocationReason: "",
        metadata: item.metadata ?? {},
        createdBy: actor.wallet,
        updatedBy: actor.wallet,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      const documentId = await (ctx.db as WriterDb).insert("certificates", record);
      await logStateTransition(
        ctx.db as WriterDb,
        certificateId,
        null,
        "draft",
        actor,
        "Bulk draft created",
        nowIso
      );
      await logAudit(
        ctx.db as WriterDb,
        "certificate.bulk_draft_created",
        actor,
        certificateId,
        {},
        nowIso
      );

      created.push(
        stripSystemFields({
          _id: documentId,
          _creationTime: Date.now(),
          ...record,
        })!
      );
    }

    return created;
  },
});

export const transition = mutation({
  args: {
    certificateId: v.string(),
    targetState: workflowStateValidator,
    actor: sessionUserValidator,
    reason: v.optional(v.string()),
    issuerWallet: v.optional(v.string()),
    blockchainTxHash: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    if (args.targetState === "revoked" || args.targetState === "issued" || args.targetState === "pending") {
      assertRole(["admin", "issuer"], args.actor.roles);
    }

    const current = await getCertificateDocument(ctx.db as ReaderDb, args.certificateId);

    if (!current) {
      throw new Error("Certificate not found");
    }

    if (current.workflowState !== args.targetState) {
      assertTransition(current.workflowState, args.targetState);
    }

    const nowIso = new Date().toISOString();
    let certificateHash = current.certificateHash;
    let issueTimestamp = current.issueTimestamp;
    let issuerWallet = current.issuerWallet;
    let blockchainStatus = current.blockchainStatus;
    let revocationReason = current.revocationReason;

    if (args.targetState === "issued") {
      const resolvedIssuerWallet = current.issuerWallet || normalizeWallet(args.issuerWallet ?? args.actor.wallet);
      issuerWallet = resolvedIssuerWallet;
      issueTimestamp = current.issueTimestamp ?? nowIso;
      certificateHash =
        current.certificateHash ??
        (await generateCertificateHash({
          certificateId: current.certificateId,
          studentName: current.studentName,
          studentId: current.studentId,
          courseName: current.courseName,
          institutionName: current.institutionName,
          issuerWallet: resolvedIssuerWallet,
          issueTimestamp,
        }));
        
      if (args.blockchainTxHash) {
        blockchainStatus = "anchored";
      } else if (current.blockchainStatus !== "anchored") {
        blockchainStatus = "pending_anchor";
      }
    }

    if (args.targetState === "revoked") {
      revocationReason = current.revocationReason || (args.reason ?? "Revoked by authorized actor");
      if (args.blockchainTxHash) {
        blockchainStatus = "revoked";
      }
    }

    if (args.targetState === "expired") {
      if (args.blockchainTxHash) {
        blockchainStatus = "expired";
      }
    }

    const updated = {
      workflowState: args.targetState,
      issuerWallet,
      certificateHash,
      issueTimestamp,
      blockchainStatus,
      blockchainTxHash: args.blockchainTxHash ?? current.blockchainTxHash,
      revocationReason,
      updatedBy: args.actor.wallet,
      updatedAt: nowIso,
    };

    await (ctx.db as WriterDb).patch(current._id, updated);
    await logStateTransition(
      ctx.db as WriterDb,
      args.certificateId,
      current.workflowState,
      args.targetState,
      args.actor,
      args.reason ?? "",
      nowIso
    );
    await logAudit(
      ctx.db as WriterDb,
      `certificate.transition.${args.targetState}`,
      args.actor,
      args.certificateId,
      {
        fromState: current.workflowState,
        reason: args.reason ?? "",
        blockchainTxHash: args.blockchainTxHash ?? "",
      },
      nowIso
    );

    return stripSystemFields({
      ...current,
      ...updated,
    });
  },
});
