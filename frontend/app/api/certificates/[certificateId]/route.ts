import { type NextRequest, NextResponse } from "next/server";
import {
  exportCertificatePdf,
  getCertificate,
  transitionCertificate,
} from "@/lib/certificate-service";
import { handleApi, parseJson } from "@/lib/api";
import { stateTransitionSchema } from "@/lib/validation";

type RouteContext = {
  params: Promise<{ certificateId: string }>;
};

export async function GET(request: NextRequest, context: RouteContext) {
  const { certificateId } = await context.params;
  const format = new URL(request.url).searchParams.get("format");

  if (format === "pdf") {
    try {
      const pdfBytes = await exportCertificatePdf(certificateId);
      return new NextResponse(Buffer.from(pdfBytes), {
        status: 200,
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": `attachment; filename="${certificateId}.pdf"`,
        },
      });
    } catch (error) {
      return NextResponse.json(
        { error: error instanceof Error ? error.message : "Could not export PDF" },
        { status: 400 }
      );
    }
  }

  return handleApi(request, "certificates:get", async () => {
    const detail = await getCertificate(certificateId);
    return detail;
  });
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  const { certificateId } = await context.params;

  return handleApi(
    request,
    "certificates:transition",
    async (session) => {
      if (!session) {
        throw new Error("Authentication required");
      }

      const payload = stateTransitionSchema.parse(await parseJson(request));
      const certificate = await transitionCertificate(certificateId, payload.targetState, session, {
        reason: payload.reason,
        issuerWallet: payload.issuerWallet,
        blockchainTxHash: payload.blockchainTxHash,
      });

      return { certificate };
    },
    { requireAuth: true }
  );
}
