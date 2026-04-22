import { z } from "zod";
import { sanitizeOptionalText, sanitizeText } from "@/lib/security";

const walletSchema = z.string().regex(/^0x[a-fA-F0-9]{40}$/, "Invalid wallet address");
const isoDateSchema = z.preprocess((val) => {
  if (typeof val !== "string") return undefined;
  const s = val.trim();
  if (s === "") return undefined;
  const ddmmyyyy = /^(\d{2})-(\d{2})-(\d{4})$/;
  const m = ddmmyyyy.exec(s);
  if (m) {
    const [, dd, mm, yyyy] = m;
    const dt = new Date(Date.UTC(Number(yyyy), Number(mm) - 1, Number(dd)));
    return dt.toISOString();
  }
  return s;
}, z.string().datetime().optional());

export const templateSchema = z.object({
  name: z.string().min(2).max(80).transform(sanitizeText),
  description: z.string().max(200).optional().default("").transform(sanitizeOptionalText),
  themeColor: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Theme color must be a hex value"),
  logoUrl: z.string().url().optional().or(z.literal("")).transform((value) => value || ""),
  accentLabel: z.string().min(2).max(40).transform(sanitizeText),
  isDefault: z.boolean().optional().default(false),
});

export const certificateDraftSchema = z.object({
  studentName: z.string().min(2).max(100).transform(sanitizeText),
  studentId: z.string().min(2).max(50).transform(sanitizeText),
  studentEmail: z.string().email().optional().or(z.literal("")).transform((value) => value || ""),
  studentWallet: walletSchema,
  courseName: z.string().min(2).max(120).transform(sanitizeText),
  institutionName: z.string().min(2).max(120).transform(sanitizeText),
  templateId: z.string().min(1).max(120).optional(),
  expirationTimestamp: isoDateSchema,
  metadata: z.record(z.string(), z.unknown()).optional().default({}),
});

export const bulkCertificatesSchema = z.object({
  certificates: z.array(certificateDraftSchema).min(1).max(100),
});

export const stateTransitionSchema = z.object({
  targetState: z.enum(["draft", "pending", "issued", "revoked", "expired"]),
  reason: z.string().max(200).optional().default("").transform(sanitizeOptionalText),
  issuerWallet: walletSchema.optional(),
  blockchainTxHash: z.string().regex(/^0x[a-fA-F0-9]{64}$/, "Invalid transaction hash").optional(),
});

export const verifySchema = z.object({
  certificateHash: z.string().length(64, "Certificate hash must be a SHA-256 hex digest"),
});

export const authWalletSchema = z.object({
  wallet: walletSchema,
});

export const authSessionSchema = z.object({
  wallet: walletSchema,
  signature: z.string().min(10),
});
