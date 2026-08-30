"use client";

import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";

import type { ActionResult } from "@/lib/services/result";

/**
 * Runs a server action from a client component with honest pending and
 * error states. On success the route data is refreshed so every view that
 * depends on it (rollups, counts, the index pane) updates without a
 * navigation.
 *
 * Returns the result so callers can react (e.g. navigate to a new subject).
 */
export function useAction<Args extends unknown[], T = undefined>(
  action: (...args: Args) => Promise<ActionResult<T>>,
) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = useCallback(
    async (...args: Args): Promise<ActionResult<T>> => {
      setError(null);
      setPending(true);
      try {
        const result = await action(...args);
        if (result.ok) {
          router.refresh();
        } else {
          setError(result.error);
        }
        return result;
      } catch {
        const fallback = {
          ok: false as const,
          error: "Something went wrong. Try again.",
        };
        setError(fallback.error);
        return fallback;
      } finally {
        setPending(false);
      }
    },
    [action, router],
  );

  const clearError = useCallback(() => setError(null), []);

  return { run, pending, error, clearError };
}
