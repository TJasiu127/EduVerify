import { describe, expect, it } from "vitest";
import { assertRole, assertTransition, canTransition } from "@/lib/workflow";

describe("workflow", () => {
  it("allows valid workflow transitions", () => {
    expect(canTransition("draft", "pending")).toBe(true);
    expect(canTransition("pending", "issued")).toBe(true);
    expect(canTransition("issued", "revoked")).toBe(true);
  });

  it("rejects invalid workflow transitions", () => {
    expect(canTransition("revoked", "issued")).toBe(false);
    expect(() => assertTransition("expired", "issued")).toThrow(
      "Invalid workflow transition from expired to issued"
    );
  });

  it("does not throw for valid transitions", () => {
    expect(() => assertTransition("pending", "revoked")).not.toThrow();
  });

  it("enforces role checks", () => {
    expect(() => assertRole(["admin", "issuer"], ["student", "verifier"])).toThrow(
      "Operation requires one of the following roles: admin, issuer"
    );
    expect(() => assertRole(["verifier"], ["student", "verifier"])).not.toThrow();
  });
});
