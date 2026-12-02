import { describe, expect, it } from "vitest";
import { createSessionToken, verifySessionToken } from "@/lib/session";

describe("signed session tokens", () => {
  const secret = "test-secret-at-least-16-characters";

  it("round-trips a valid token", () => {
    const token = createSessionToken("user_alice", secret);
    expect(verifySessionToken(token, secret)).toBe("user_alice");
  });

  it("rejects tampered tokens and wrong secrets", () => {
    const token = createSessionToken("user_alice", secret);
    expect(verifySessionToken(token.replace("user_alice", "user_bob"), secret)).toBeNull();
    expect(verifySessionToken(token, "different-secret-16-chars")).toBeNull();
    expect(verifySessionToken("malformed", secret)).toBeNull();
    expect(verifySessionToken(undefined, secret)).toBeNull();
  });
});
