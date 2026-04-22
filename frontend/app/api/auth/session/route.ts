import { type NextRequest } from "next/server";
import { handleApi, parseJson } from "@/lib/api";
import { createSession, readSession } from "@/lib/session";
import { authSessionSchema } from "@/lib/validation";

export async function GET(request: NextRequest) {
  return handleApi(request, "auth:session:get", async () => {
    const session = await readSession();
    return { session };
  });
}

export async function POST(request: NextRequest) {
  return handleApi(request, "auth:session:create", async () => {
    const payload = authSessionSchema.parse(await parseJson(request));
    const session = await createSession(payload.wallet, payload.signature);

    return { session };
  });
}
