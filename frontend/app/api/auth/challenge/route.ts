import { type NextRequest } from "next/server";
import { handleApi, parseJson } from "@/lib/api";
import { createChallenge } from "@/lib/session";
import { authWalletSchema } from "@/lib/validation";

export async function POST(request: NextRequest) {
  return handleApi(request, "auth:challenge", async () => {
    const payload = authWalletSchema.parse(await parseJson(request));
    const message = await createChallenge(payload.wallet);

    return { wallet: payload.wallet.toLowerCase(), message };
  });
}
