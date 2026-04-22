import { buildCertificatePdf } from "@/lib/pdf";
import { getOnChainCertificate } from "@/lib/blockchain";
import { runConvexMutation, runConvexQuery } from "@/lib/convex";

import type {
  CertificateRecord,
  CertificateVerificationResult,
  SessionUser,
  WorkflowState,
} from "@/lib/types";

export type CertificateDraftInput = {
  studentName: string;
  studentId: string;
  studentEmail: string;
  studentWallet: string;
  courseName: string;
  institutionName: string;
  expirationTimestamp?: string | null;
  metadata?: Record<string, unknown>;
};



export async function listCertificates(filters: {
  workflowState?: WorkflowState;
  query?: string;
  actor?: SessionUser | null;
}) {
  return runConvexQuery<
    {
      workflowState?: WorkflowState;
      query?: string;
      actor?: SessionUser | null;
    },
    CertificateRecord[]
  >("certificates:list", {
    workflowState: filters.workflowState,
    query: filters.query,
    actor: filters.actor ?? null,
  });
}

export async function getCertificate(certificateId: string) {
  return runConvexQuery<
    { certificateId: string },
    {
      certificate: CertificateRecord;
      history: Array<{
        id: string;
        certificateId: string;
        fromState: WorkflowState | null;
        toState: WorkflowState;
        actorWallet: string;
        actorRole: string;
        reason: string;
        createdAt: string;
      }>;
      auditLogs: Array<{
        id: string;
        certificateId: string | null;
        action: string;
        actorWallet: string;
        actorRole: string;
        details: Record<string, unknown>;
        createdAt: string;
      }>;
    }
  >("certificates:getDetail", { certificateId });
}

export async function createCertificateDraft(
  input: CertificateDraftInput,
  actor: SessionUser
) {
  return runConvexMutation<
    { input: CertificateDraftInput; actor: SessionUser },
    CertificateRecord
  >("certificates:createDraft", { input, actor });
}

export async function bulkCreateCertificates(
  items: CertificateDraftInput[],
  actor: SessionUser
) {
  return runConvexMutation<
    { items: CertificateDraftInput[]; actor: SessionUser },
    CertificateRecord[]
  >("certificates:bulkCreate", { items, actor });
}

export async function transitionCertificate(
  certificateId: string,
  targetState: WorkflowState,
  actor: SessionUser,
  options: {
    reason?: string;
    issuerWallet?: string;
    blockchainTxHash?: string;
  } = {}
) {
  const certificate = await runConvexMutation<
    {
      certificateId: string;
      targetState: WorkflowState;
      actor: SessionUser;
      reason?: string;
      issuerWallet?: string;
      blockchainTxHash?: string;
    },
    CertificateRecord
  >("certificates:transition", {
    certificateId,
    targetState,
    actor,
    reason: options.reason,
    issuerWallet: options.issuerWallet,
    blockchainTxHash: options.blockchainTxHash,
  });


  return certificate;
}

export async function exportCertificatePdf(certificateId: string) {
  const payload = await runConvexQuery<
    { certificateId: string },
    { certificate: CertificateRecord }
  >("certificates:getPdfPayload", {
    certificateId,
  });

  return buildCertificatePdf(payload.certificate);
}

export async function verifyCertificate(
  certificateId: string,
  certificateHash: string
): Promise<CertificateVerificationResult> {
  const { certificate } = await getCertificate(certificateId);
  const dbHashMatches = certificate.certificateHash === certificateHash;

  try {
    const onChain = await getOnChainCertificate(certificateId);
    const onChainHashMatches =
      onChain.exists && onChain.certificateHash.toLowerCase() === certificateHash.toLowerCase();
    const onChainStatus = onChain.exists ? onChain.status : "NOT_FOUND";
    const isValid =
      certificate.workflowState === "issued" &&
      dbHashMatches &&
      onChainHashMatches &&
      onChainStatus === "ACTIVE";

    return {
      certificateId,
      dbHashMatches,
      onChainHashMatches,
      onChainStatus,
      workflowState: certificate.workflowState,
      isValid,
      message: isValid
        ? "Certificate is valid in Convex and active on-chain"
        : "Certificate verification failed against Convex and/or blockchain status",
    };
  } catch (error) {
    return {
      certificateId,
      dbHashMatches,
      onChainHashMatches: false,
      onChainStatus: "UNAVAILABLE",
      workflowState: certificate.workflowState,
      isValid: false,
      message: error instanceof Error ? error.message : "Blockchain verification is unavailable",
    };
  }
}

export async function getDashboardSummary(actor: SessionUser | null) {
  const certificates = await listCertificates({ actor });

  return {
    total: certificates.length,
    draft: certificates.filter((item) => item.workflowState === "draft").length,
    pending: certificates.filter((item) => item.workflowState === "pending").length,
    issued: certificates.filter((item) => item.workflowState === "issued").length,
    revoked: certificates.filter((item) => item.workflowState === "revoked").length,
    expired: certificates.filter((item) => item.workflowState === "expired").length,
  };
}
