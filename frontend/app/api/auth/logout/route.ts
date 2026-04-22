import { type NextRequest } from "next/server";
import { handleApi } from "@/lib/api";
import { clearSession } from "@/lib/session";

export async function POST(request: NextRequest) {
  return handleApi(request, "auth:logout", async () => {
    await clearSession();
    return { success: true };
  });
}
