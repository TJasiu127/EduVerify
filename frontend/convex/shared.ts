import { mutationGeneric, queryGeneric } from "convex/server";
import { v } from "convex/values";

export const query = queryGeneric;
export const mutation = mutationGeneric;

export const WORKFLOW_STATES = ["draft", "pending", "issued", "revoked", "expired"] as const;
export const USER_ROLES = ["student", "issuer", "verifier", "admin"] as const;

export const workflowStateValidator = v.union(
  v.literal("draft"),
  v.literal("pending"),
  v.literal("issued"),
  v.literal("revoked"),
  v.literal("expired")
);

export const sessionUserValidator = v.object({
  wallet: v.string(),
  roles: v.array(
    v.union(
      v.literal("student"),
      v.literal("issuer"),
      v.literal("verifier"),
      v.literal("admin")
    )
  ),
  primaryRole: v.union(
    v.literal("student"),
    v.literal("issuer"),
    v.literal("verifier"),
    v.literal("admin")
  ),
});

export const nullableSessionUserValidator = v.union(sessionUserValidator, v.null());

const transitions: Record<(typeof WORKFLOW_STATES)[number], Array<(typeof WORKFLOW_STATES)[number]>> = {
  draft: ["pending", "issued", "expired"],
  pending: ["issued", "revoked", "expired"],
  issued: ["revoked", "expired"],
  revoked: [],
  expired: [],
};



export function normalizeWallet(wallet: string) {
  return wallet.trim().toLowerCase();
}

export function assertRole(requiredRoles: string[], actualRoles: string[]) {
  if (!requiredRoles.some((role) => actualRoles.includes(role))) {
    throw new Error(`Operation requires one of the following roles: ${requiredRoles.join(", ")}`);
  }
}

export function assertTransition(
  from: (typeof WORKFLOW_STATES)[number],
  to: (typeof WORKFLOW_STATES)[number]
) {
  if (!transitions[from].includes(to)) {
    throw new Error(`Invalid workflow transition from ${from} to ${to}`);
  }
}

export function sortByCreatedAtDesc<T extends { createdAt: string }>(items: T[]) {
  return [...items].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}



export function stripSystemFields<T extends Record<string, unknown> | null>(doc: T) {
  if (!doc) {
    return null;
  }

  const rest = { ...doc } as Record<string, unknown>;
  delete rest._id;
  delete rest._creationTime;
  return rest as Omit<T, "_id" | "_creationTime">;
}

export async function generateCertificateHash(input: {
  certificateId: string;
  studentName: string;
  studentId: string;
  courseName: string;
  institutionName: string;
  issuerWallet: string;
  issueTimestamp: string;
}) {
  const normalized = [
    input.certificateId.trim(),
    input.studentName.trim(),
    input.studentId.trim(),
    input.courseName.trim(),
    input.institutionName.trim(),
    normalizeWallet(input.issuerWallet),
    input.issueTimestamp.trim(),
  ].join("|");

  const bytes = new TextEncoder().encode(normalized);
  const hashBuffer = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(hashBuffer))
    .map((value) => value.toString(16).padStart(2, "0"))
    .join("");
}
