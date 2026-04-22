import { describe, expect, it } from "vitest";
import {
  authWalletSchema,
  bulkCertificatesSchema,
  certificateDraftSchema,
  stateTransitionSchema,
  templateSchema,
  verifySchema,
} from "@/lib/validation";

describe("validation schemas", () => {
  const validDraft = {
    studentName: "Alice Tan",
    studentId: "STU-1001",
    studentEmail: "alice@example.edu",
    studentWallet: "0x0000000000000000000000000000000000000001",
    courseName: "Computer Science",
    institutionName: "EduVerify University",
    templateId: "template-default",
    expirationTimestamp: "2027-01-01T00:00:00.000Z",
    metadata: { honours: true },
  };

  it("parses and sanitizes certificate drafts", () => {
    const parsed = certificateDraftSchema.parse({
      ...validDraft,
      studentName: "  <b>Alice Tan</b>  ",
    });

    expect(parsed.studentName).toBe("Alice Tan");
    expect(parsed.metadata).toEqual({ honours: true });
  });

  it("accepts optional empty email and empty expiration timestamp", () => {
    const parsed = certificateDraftSchema.parse({
      ...validDraft,
      studentEmail: "",
      expirationTimestamp: "",
    });

    expect(parsed.studentEmail).toBe("");
    expect(parsed.expirationTimestamp).toBeUndefined();
  });

  it("validates bulk payloads and template input", () => {
    const bulk = bulkCertificatesSchema.parse({ certificates: [validDraft] });
    expect(bulk.certificates).toHaveLength(1);

    const template = templateSchema.parse({
      name: "Distinction",
      description: "Premium design",
      themeColor: "#06b6d4",
      logoUrl: "",
      accentLabel: "Verified",
      isDefault: false,
    });
    expect(template.themeColor).toBe("#06b6d4");
    expect(template.logoUrl).toBe("");
  });

  it("rejects invalid verification and wallet input", () => {
    expect(() => verifySchema.parse({ certificateHash: "short" })).toThrow();
    expect(() => authWalletSchema.parse({ wallet: "not-a-wallet" })).toThrow();
  });

  it("accepts valid transition payloads", () => {
    const transition = stateTransitionSchema.parse({
      targetState: "issued",
      issuerWallet: "0x0000000000000000000000000000000000000001",
      blockchainTxHash:
        "0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
    });

    expect(transition.targetState).toBe("issued");
  });
});
