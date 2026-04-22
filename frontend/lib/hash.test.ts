import { describe, expect, it } from "vitest";
import { generateCertificateHash } from "@/lib/hash";

describe("generateCertificateHash", () => {
  it("creates a deterministic sha256 digest from normalized values", () => {
    const hash = generateCertificateHash({
      certificateId: "CERT-2026-0001",
      studentName: "Alice Tan",
      studentId: "STU-1001",
      courseName: "Computer Science",
      institutionName: "EduVerify University",
      issuerWallet: "0xAbCdEf0000000000000000000000000000000001",
      issueTimestamp: "2026-04-15T12:00:00.000Z",
    });

    expect(hash).toHaveLength(64);
    expect(hash).toBe("f376c311a23539f953d6dde03bada4be4818b4a3897bb1d6de1fb8add631ac96");
  });

  it("changes the digest when any input changes", () => {
    const first = generateCertificateHash({
      certificateId: "CERT-2026-0001",
      studentName: "Alice Tan",
      studentId: "STU-1001",
      courseName: "Computer Science",
      institutionName: "EduVerify University",
      issuerWallet: "0x0000000000000000000000000000000000000001",
      issueTimestamp: "2026-04-15T12:00:00.000Z",
    });
    const second = generateCertificateHash({
      certificateId: "CERT-2026-0001",
      studentName: "Alice Tan",
      studentId: "STU-1001",
      courseName: "Blockchain",
      institutionName: "EduVerify University",
      issuerWallet: "0x0000000000000000000000000000000000000001",
      issueTimestamp: "2026-04-15T12:00:00.000Z",
    });

    expect(first).not.toBe(second);
  });
});
