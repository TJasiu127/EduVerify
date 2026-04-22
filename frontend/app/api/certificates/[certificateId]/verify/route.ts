import { type NextRequest } from "next/server";
import { handleApi, parseJson } from "@/lib/api";
import { verifyCertificate } from "@/lib/certificate-service";
import { verifySchema } from "@/lib/validation";

type RouteContext = {
  params: Promise<{ certificateId: string }>;
};

export async function POST(request: NextRequest, context: RouteContext) {
  const { certificateId } = await context.params;

  return handleApi(request, "certificates:verify", async () => {
    const payload = verifySchema.parse(await parseJson(request));
    const verification = await verifyCertificate(certificateId, payload.certificateHash);
    return { verification };
  });
}
