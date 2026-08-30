"use client";

import { useEffect, useState } from "react";

/**
 * A minute-resolution clock seeded from the server's render time. Ticks
 * inside the calling component only — the rest of the page does not
 * re-render, and refreshes/revalidations simply reseed it. Used by the
 * Today timetable's now-marker and the Planner's now-line so both read
 * the same kind of time without a fake timer.
 */
export function useMinuteClock(initial: Date): Date {
  const [now, setNow] = useState(initial);

  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(interval);
  }, []);

  return now;
}
