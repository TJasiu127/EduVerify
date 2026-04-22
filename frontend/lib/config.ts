type EnvKey =
  | "NEXT_PUBLIC_CONVEX_URL"
  | "SESSION_SECRET"
  | "EDUVERIFY_ALLOWED_ORIGIN"
  | "EDUVERIFY_ADMIN_WALLETS"
  | "EDUVERIFY_ISSUER_WALLETS"
  | "EDUVERIFY_VERIFIER_WALLETS"
  | "EDUVERIFY_RPC_URL"
  | "EDUVERIFY_APP_URL"
  | "EDUVERIFY_RATE_LIMIT_MAX"
  | "EDUVERIFY_RATE_LIMIT_WINDOW_MS"
  | "EDUVERIFY_CONTRACT_ADDRESS"
  | "EDUVERIFY_SMTP_HOST"
  | "EDUVERIFY_SMTP_PORT"
  | "EDUVERIFY_SMTP_USER"
  | "EDUVERIFY_SMTP_PASS"
  | "EDUVERIFY_SMTP_FROM";

function readEnv(key: EnvKey) {
  return process.env[key];
}

export function getRequiredEnv(key: EnvKey) {
  const value = readEnv(key);

  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }

  return value;
}

export function getOptionalEnv(key: EnvKey, fallback = "") {
  return readEnv(key) ?? fallback;
}

export function getAllowedOrigin() {
  return getOptionalEnv("EDUVERIFY_ALLOWED_ORIGIN", "http://localhost:3000");
}

function getWalletList(key: Extract<EnvKey, `${string}_WALLETS`>) {
  const raw = getOptionalEnv(key);

  return raw
    .split(",")
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);
}

export function getAdminWallets() {
  return getWalletList("EDUVERIFY_ADMIN_WALLETS");
}

export function getIssuerWallets() {
  return getWalletList("EDUVERIFY_ISSUER_WALLETS");
}

export function getVerifierWallets() {
  return getWalletList("EDUVERIFY_VERIFIER_WALLETS");
}

export function getRpcUrl() {
  return getOptionalEnv("EDUVERIFY_RPC_URL", "http://127.0.0.1:8545");
}

export function getAppUrl() {
  return getOptionalEnv("EDUVERIFY_APP_URL", "http://localhost:3000");
}

export function getConvexUrl() {
  return getRequiredEnv("NEXT_PUBLIC_CONVEX_URL");
}

export function getRateLimitConfig() {
  const windowMs = Number.parseInt(getOptionalEnv("EDUVERIFY_RATE_LIMIT_WINDOW_MS", "60000"), 10);
  const maxRequests = Number.parseInt(getOptionalEnv("EDUVERIFY_RATE_LIMIT_MAX", "60"), 10);

  return {
    windowMs: Number.isFinite(windowMs) ? windowMs : 60000,
    maxRequests: Number.isFinite(maxRequests) ? maxRequests : 60,
  };
}

export function getContractAddress() {
  return getOptionalEnv("EDUVERIFY_CONTRACT_ADDRESS");
}
