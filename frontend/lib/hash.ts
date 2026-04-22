import { createHash } from "node:crypto";

type HashInput = {
  certificateId: string;
  studentName: string;
  studentId: string;
  courseName: string;
  institutionName: string;
  issuerWallet: string;
  issueTimestamp: string;
};

export function generateCertificateHash(input: HashInput) {
  const normalized = [
    input.certificateId.trim(),
    input.studentName.trim(),
    input.studentId.trim(),
    input.courseName.trim(),
    input.institutionName.trim(),
    input.issuerWallet.trim().toLowerCase(),
    input.issueTimestamp.trim(),
  ].join("|");

  return createHash("sha256").update(normalized).digest("hex");
}
