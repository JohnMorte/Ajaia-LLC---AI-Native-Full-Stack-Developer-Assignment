import { describe, expect, it } from "vitest";
import {
  AUTO_SNAPSHOT_INTERVAL_MS,
  isPresenceActive,
  PRESENCE_TTL_MS,
  shouldCreateAutoSnapshot,
} from "@/lib/collaboration";

describe("collaboration helpers", () => {
  it("throttles automatic version snapshots to once per interval", () => {
    const now = new Date("2026-12-02T12:00:00Z");
    expect(shouldCreateAutoSnapshot(null, now)).toBe(true);
    expect(shouldCreateAutoSnapshot(new Date(now.getTime() - AUTO_SNAPSHOT_INTERVAL_MS + 1000), now)).toBe(false);
    expect(shouldCreateAutoSnapshot(new Date(now.getTime() - AUTO_SNAPSHOT_INTERVAL_MS), now)).toBe(true);
  });

  it("checks active presence within TTL window", () => {
    const now = new Date("2026-12-02T12:00:00Z");
    expect(isPresenceActive(new Date(now.getTime() - 5_000), now)).toBe(true);
    expect(isPresenceActive(new Date(now.getTime() - PRESENCE_TTL_MS), now)).toBe(true);
    expect(isPresenceActive(new Date(now.getTime() - PRESENCE_TTL_MS - 1), now)).toBe(false);
  });
});
