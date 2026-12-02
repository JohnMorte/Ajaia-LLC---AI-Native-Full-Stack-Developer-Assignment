/**
 * Pure helpers for version snapshot throttling and presence filtering.
 */
export const AUTO_SNAPSHOT_INTERVAL_MS = 60_000; // at most 1 auto-snapshot per minute
export const PRESENCE_TTL_MS = 20_000; // active if seen in the last 20 seconds

export function shouldCreateAutoSnapshot(lastSnapshotAt: Date | null, now = new Date()): boolean {
  if (!lastSnapshotAt) return true;
  return now.getTime() - lastSnapshotAt.getTime() >= AUTO_SNAPSHOT_INTERVAL_MS;
}

export function isPresenceActive(lastSeenAt: Date, now = new Date()): boolean {
  return now.getTime() - lastSeenAt.getTime() <= PRESENCE_TTL_MS;
}
