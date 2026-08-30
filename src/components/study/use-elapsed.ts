"use client";

import { useEffect, useState } from "react";

import { elapsedMsOf, type ElapsedSource } from "@/lib/study/time";

/**
 * Live display of a session's elapsed time. The value is always computed
 * from server timestamps (elapsedMsOf); this hook only re-renders once per
 * second. The clock is a view, not a counter — refreshes and throttling
 * cannot corrupt the recorded duration.
 */
export function useElapsed(session: ElapsedSource): number {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);

  return elapsedMsOf(session, new Date(now));
}

export { formatClockMs } from "@/lib/study/time";
