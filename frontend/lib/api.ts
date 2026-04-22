import { type NextRequest } from "next/server";
import { readSession } from "@/lib/session";
import { applyRateLimit, jsonResponse } from "@/lib/security";
import type { SessionUser } from "@/lib/types";

export async function parseJson<T>(request: NextRequest) {
  try {
    return (await request.json()) as T;
  } catch {
    throw new Error("Invalid JSON payload");
  }
}

export async function requireSession() {
  const session = await readSession();

  if (!session) {
    throw new Error("Authentication required");
  }

  return session;
}

export async function handleApi<T>(
  request: NextRequest,
  scope: string,
  handler: (session: SessionUser | null) => Promise<T>,
  options: { requireAuth?: boolean } = {}
) {
  try {
    applyRateLimit(request, scope);
    const session = await readSession();

    if (options.requireAuth && !session) {
      return jsonResponse({ error: "Authentication required" }, { status: 401 });
    }

    const result = await handler(session);
    return jsonResponse(result);
  } catch (error) {
    return jsonResponse(
      { error: error instanceof Error ? error.message : "Unexpected server error" },
      { status: 400 }
    );
  }
}
