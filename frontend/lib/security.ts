import { createHmac, timingSafeEqual } from "node:crypto";
import sanitizeHtml from "sanitize-html";
import { type NextRequest, NextResponse } from "next/server";
import { getAllowedOrigin, getRateLimitConfig, getRequiredEnv } from "@/lib/config";

const rateLimitStore = new Map<string, { count: number; resetAt: number }>();

export function sanitizeText(value: string) {
  return sanitizeHtml(value, { allowedTags: [], allowedAttributes: {} }).trim();
}

export function sanitizeOptionalText(value?: string | null) {
  return sanitizeText(value ?? "");
}

export function createCorsHeaders() {
  return {
    "Access-Control-Allow-Origin": getAllowedOrigin(),
    "Access-Control-Allow-Methods": "GET,POST,PATCH,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Allow-Credentials": "true",
  };
}

export function jsonResponse(body: unknown, init?: ResponseInit) {
  return NextResponse.json(body, {
    ...init,
    headers: {
      ...createCorsHeaders(),
      ...(init?.headers ?? {}),
    },
  });
}

export function optionsResponse() {
  return new NextResponse(null, {
    status: 204,
    headers: createCorsHeaders(),
  });
}

export function applyRateLimit(request: NextRequest, scope: string) {
  const { maxRequests, windowMs } = getRateLimitConfig();
  const key = `${scope}:${request.headers.get("x-forwarded-for") ?? "local"}`;
  const now = Date.now();
  const current = rateLimitStore.get(key);

  if (!current || now > current.resetAt) {
    rateLimitStore.set(key, { count: 1, resetAt: now + windowMs });
    return;
  }

  if (current.count >= maxRequests) {
    throw new Error("Rate limit exceeded. Please retry later.");
  }

  current.count += 1;
  rateLimitStore.set(key, current);
}

export function signValue(value: string) {
  return createHmac("sha256", getRequiredEnv("SESSION_SECRET")).update(value).digest("hex");
}

export function verifySignedValue(value: string, signature: string) {
  const expected = signValue(value);
  return timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
}
