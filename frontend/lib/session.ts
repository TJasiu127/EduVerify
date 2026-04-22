import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { verifyMessage } from "ethers";
import {
  getAdminWallets,
  getIssuerWallets,
  getVerifierWallets,
} from "@/lib/config";
import { signValue, verifySignedValue } from "@/lib/security";
import type { SessionUser, UserRole } from "@/lib/types";

const SESSION_COOKIE = "edv_session";
const CHALLENGE_COOKIE = "edv_auth_challenge";

type ChallengePayload = {
  wallet: string;
  nonce: string;
  issuedAt: string;
};

function serialize<T>(payload: T) {
  return Buffer.from(JSON.stringify(payload)).toString("base64url");
}

function deserialize<T>(value: string) {
  return JSON.parse(Buffer.from(value, "base64url").toString("utf8")) as T;
}

function encodeSignedPayload<T>(payload: T) {
  const value = serialize(payload);
  return `${value}.${signValue(value)}`;
}

function decodeSignedPayload<T>(input: string): T | null {
  const [value, signature] = input.split(".");

  if (!value || !signature || !verifySignedValue(value, signature)) {
    return null;
  }

  return deserialize<T>(value);
}

function resolveRoles(wallet: string): UserRole[] {
  const normalized = wallet.toLowerCase();
  const roles = new Set<UserRole>(["student", "verifier"]);

  if (getVerifierWallets().includes(normalized)) {
    roles.add("verifier");
  }

  if (getIssuerWallets().includes(normalized) || getAdminWallets().includes(normalized)) {
    roles.add("issuer");
  }

  if (getAdminWallets().includes(normalized)) {
    roles.add("admin");
  }

  return [...roles];
}

export function buildAuthMessage(payload: ChallengePayload) {
  return [
    "EduVerifyChain authentication",
    `Wallet: ${payload.wallet}`,
    `Nonce: ${payload.nonce}`,
    `IssuedAt: ${payload.issuedAt}`,
  ].join("\n");
}

export async function createChallenge(wallet: string) {
  const payload: ChallengePayload = {
    wallet: wallet.toLowerCase(),
    nonce: randomUUID(),
    issuedAt: new Date().toISOString(),
  };
  const cookieStore = await cookies();

  cookieStore.set(CHALLENGE_COOKIE, encodeSignedPayload(payload), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 5,
  });

  return buildAuthMessage(payload);
}

export async function createSession(wallet: string, signature: string) {
  const cookieStore = await cookies();
  const challengeCookie = cookieStore.get(CHALLENGE_COOKIE)?.value;
  const challenge = challengeCookie ? decodeSignedPayload<ChallengePayload>(challengeCookie) : null;

  if (!challenge || challenge.wallet !== wallet.toLowerCase()) {
    throw new Error("Missing or expired authentication challenge");
  }

  const signedWallet = verifyMessage(buildAuthMessage(challenge), signature).toLowerCase();

  if (signedWallet !== wallet.toLowerCase()) {
    throw new Error("Wallet signature did not match the requested account");
  }

  const roles = resolveRoles(wallet);
  const session: SessionUser = {
    wallet: wallet.toLowerCase(),
    roles,
    primaryRole: roles.includes("admin")
      ? "admin"
      : roles.includes("issuer")
        ? "issuer"
        : roles.includes("verifier")
          ? "verifier"
          : "student",
  };

  cookieStore.set(SESSION_COOKIE, encodeSignedPayload(session), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 8,
  });
  cookieStore.set(CHALLENGE_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });

  return session;
}

export async function readSession() {
  const cookieStore = await cookies();
  const value = cookieStore.get(SESSION_COOKIE)?.value;

  if (!value) {
    return null;
  }

  return decodeSignedPayload<SessionUser>(value);
}

export async function clearSession() {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}
