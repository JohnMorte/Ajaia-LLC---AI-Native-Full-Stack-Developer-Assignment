import { describe, expect, it } from "vitest";
import { can, getAccessRole, validateShareTarget } from "@/lib/access";

describe("document access control", () => {
  const doc = {
    ownerId: "user_alice",
    shares: [
      { userId: "user_bob", role: "EDITOR" as const },
      { userId: "user_carol", role: "VIEWER" as const },
    ],
  };

  it("identifies owner, editor, viewer, and unauthorized users", () => {
    expect(getAccessRole(doc, "user_alice")).toBe("owner");
    expect(getAccessRole(doc, "user_bob")).toBe("editor");
    expect(getAccessRole(doc, "user_carol")).toBe("viewer");
    expect(getAccessRole(doc, "user_dave")).toBeNull();
  });

  it("enforces per-role action permissions", () => {
    expect(can("owner", "read")).toBe(true);
    expect(can("owner", "edit")).toBe(true);
    expect(can("owner", "delete")).toBe(true);
    expect(can("owner", "share")).toBe(true);

    expect(can("editor", "read")).toBe(true);
    expect(can("editor", "edit")).toBe(true);
    expect(can("editor", "delete")).toBe(false);
    expect(can("editor", "share")).toBe(false);

    expect(can("viewer", "read")).toBe(true);
    expect(can("viewer", "edit")).toBe(false);
    expect(can("viewer", "delete")).toBe(false);
    expect(can("viewer", "share")).toBe(false);

    expect(can(null, "read")).toBe(false);
    expect(can(null, "edit")).toBe(false);
    expect(can(null, "delete")).toBe(false);
    expect(can(null, "share")).toBe(false);
  });

  it("validates share targets against missing, self, and duplicate users", () => {
    expect(
      validateShareTarget({ ownerId: "user_alice", targetUserId: null, alreadySharedWith: [] }),
    ).toMatch(/No user/);

    expect(
      validateShareTarget({ ownerId: "user_alice", targetUserId: "user_alice", alreadySharedWith: [] }),
    ).toMatch(/already own/);

    expect(
      validateShareTarget({
        ownerId: "user_alice",
        targetUserId: "user_bob",
        alreadySharedWith: ["user_bob"],
      }),
    ).toMatch(/already shared/);

    expect(
      validateShareTarget({
        ownerId: "user_alice",
        targetUserId: "user_carol",
        alreadySharedWith: ["user_bob"],
      }),
    ).toBeNull();
  });
});
