import { type NextRequest } from "next/server";
import {
  createCertificateDraft,
  getDashboardSummary,
  listCertificates,
} from "@/lib/certificate-service";
import { handleApi, parseJson } from "@/lib/api";
import { certificateDraftSchema } from "@/lib/validation";

export async function GET(request: NextRequest) {
  return handleApi(request, "certificates:list", async (session) => {
    const { searchParams } = new URL(request.url);
    const workflowState = searchParams.get("workflowState") ?? undefined;
    const query = searchParams.get("query") ?? undefined;
    const certificates = await listCertificates({
      workflowState:
        workflowState && ["draft", "pending", "issued", "revoked", "expired"].includes(workflowState)
          ? (workflowState as "draft" | "pending" | "issued" | "revoked" | "expired")
          : undefined,
      query,
      actor: session,
    });
    const summary = await getDashboardSummary(session);

    return { certificates, summary };
  });
}

export async function POST(request: NextRequest) {
  return handleApi(
    request,
    "certificates:create",
    async (session) => {
      if (!session) {
        throw new Error("Authentication required");
      }

      const payload = certificateDraftSchema.parse(await parseJson(request));
      const certificate = await createCertificateDraft(
        {
          ...payload,
          expirationTimestamp: payload.expirationTimestamp ?? null,
        },
        session
      );

      return { certificate };
    },
    { requireAuth: true }
  );
}
