import { type NextRequest } from "next/server";
import { bulkCreateCertificates } from "@/lib/certificate-service";
import { handleApi, parseJson } from "@/lib/api";
import { bulkCertificatesSchema } from "@/lib/validation";

export async function POST(request: NextRequest) {
  return handleApi(
    request,
    "certificates:bulk",
    async (session) => {
      if (!session) {
        throw new Error("Authentication required");
      }

      const payload = bulkCertificatesSchema.parse(await parseJson(request));
      const certificates = await bulkCreateCertificates(
        payload.certificates.map((item) => ({
          ...item,
          expirationTimestamp: item.expirationTimestamp ?? null,
        })),
        session
      );

      return { certificates, count: certificates.length };
    },
    { requireAuth: true }
  );
}
