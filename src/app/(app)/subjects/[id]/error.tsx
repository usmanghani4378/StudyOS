"use client";

import { Button } from "@/components/ui/button";

/**
 * Route-level error boundary for the workspace. States what happened
 * without noise and offers the one useful action: try again.
 */
export default function WorkspaceError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto w-full max-w-[720px] px-10 py-16">
      <p className="text-2xs text-ink-500 font-medium tracking-[0.08em] uppercase">
        Something broke
      </p>
      <h1 className="text-ink-950 mt-1.5 text-xl font-semibold tracking-tight">
        The workspace could not load
      </h1>
      <p className="text-ink-600 mt-1.5 max-w-[56ch] text-sm leading-6">
        The outline data failed to render. Your data is safe — this is a display failure, not a
        loss.
      </p>
      {error.digest && <p className="tnum text-2xs text-ink-400 mt-3 font-mono">{error.digest}</p>}
      <div className="mt-6">
        <Button size="sm" variant="primary" onClick={reset}>
          Try again
        </Button>
      </div>
    </div>
  );
}
