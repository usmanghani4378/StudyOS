/**
 * Pure session time math — safe for client and server alike. The elapsed
 * clock is always COMPUTED from timestamps (never accumulated), so this
 * module has no imports and no side effects. Server services re-export it;
 * client components import it directly without touching the database.
 */

import type { SessionStatus } from "@/lib/db/schema";

export interface ElapsedSource {
  startedAt: Date | null;
  endedAt: Date | null;
  pausedMs: number;
  lastPausedAt: Date | null;
  status: SessionStatus;
}

/**
 * Elapsed study time in ms. For an active session it grows with `now`;
 * for a paused session it is frozen at lastPausedAt; for a completed one
 * it is fixed at endedAt. Refreshes, throttling, and sleep cannot corrupt
 * it because nothing is accumulated client-side.
 */
export function elapsedMsOf(session: ElapsedSource, now: Date = new Date()): number {
  if (!session.startedAt) return 0;
  const reference =
    session.status === "paused" && session.lastPausedAt
      ? session.lastPausedAt
      : (session.endedAt ?? now);
  return Math.max(0, reference.getTime() - session.startedAt.getTime() - session.pausedMs);
}

/** "01:24:37" / "24:37" — the Focus Mode readout. */
export function formatClockMs(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const mm = String(minutes).padStart(2, "0");
  const ss = String(seconds).padStart(2, "0");
  return hours > 0 ? `${String(hours).padStart(2, "0")}:${mm}:${ss}` : `${mm}:${ss}`;
}
