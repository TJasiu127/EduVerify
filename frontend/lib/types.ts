export const WORKFLOW_STATES = ["draft", "pending", "issued", "revoked", "expired"] as const;
export const BLOCKCHAIN_STATUSES = [
  "pending_anchor",
  "anchored",
  "revoked",
  "expired",
] as const;
export const USER_ROLES = ["student", "issuer", "verifier", "admin"] as const;

export type WorkflowState = (typeof WORKFLOW_STATES)[number];
export type BlockchainStatus = (typeof BLOCKCHAIN_STATUSES)[number];
export type UserRole = (typeof USER_ROLES)[number];

export type SessionUser = {
  wallet: string;
  roles: UserRole[];
  primaryRole: UserRole;
};



export type CertificateRecord = {
  id: string;
  certificateId: string;
  studentName: string;
  studentId: string;
  studentEmail: string;
  studentWallet: string;
  courseName: string;
  institutionName: string;
  issuerWallet: string;
  workflowState: WorkflowState;
  blockchainStatus: BlockchainStatus;
  certificateHash: string | null;
  issueTimestamp: string | null;
  expirationTimestamp: string | null;
  blockchainTxHash: string;
  revocationReason: string;
  metadata: Record<string, unknown>;
  createdBy: string;
  updatedBy: string;
  createdAt: string;
  updatedAt: string;
};

export type StateHistoryRecord = {
  id: string;
  certificateId: string;
  fromState: WorkflowState | null;
  toState: WorkflowState;
  actorWallet: string;
  actorRole: UserRole;
  reason: string;
  createdAt: string;
};

export type AuditLogRecord = {
  id: string;
  certificateId: string | null;
  action: string;
  actorWallet: string;
  actorRole: UserRole;
  details: Record<string, unknown>;
  createdAt: string;
};

export type CertificateVerificationResult = {
  certificateId: string;
  dbHashMatches: boolean;
  onChainHashMatches: boolean;
  onChainStatus: string;
  workflowState: WorkflowState;
  isValid: boolean;
  message: string;
};
