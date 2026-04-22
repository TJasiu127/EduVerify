import type { UserRole, WorkflowState } from "@/lib/types";

const transitions: Record<WorkflowState, WorkflowState[]> = {
  draft: ["pending", "issued", "expired"],
  pending: ["issued", "revoked", "expired"],
  issued: ["revoked", "expired"],
  revoked: [],
  expired: [],
};

export function canTransition(from: WorkflowState, to: WorkflowState) {
  return transitions[from].includes(to);
}

export function assertTransition(from: WorkflowState, to: WorkflowState) {
  if (!canTransition(from, to)) {
    throw new Error(`Invalid workflow transition from ${from} to ${to}`);
  }
}

export function assertRole(requiredRoles: UserRole[], actualRoles: UserRole[]) {
  if (!requiredRoles.some((role) => actualRoles.includes(role))) {
    throw new Error(`Operation requires one of the following roles: ${requiredRoles.join(", ")}`);
  }
}
