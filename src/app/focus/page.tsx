import type { Metadata } from "next";
import Link from "next/link";

import { FocusScreen } from "@/components/focus/focus-screen";
import { getActiveSession } from "@/lib/services/sessions";

export const metadata: Metadata = {
  title: "Focus",
};

export const dynamic = "force-dynamic";

/**
 * Focus Mode lives outside the app shell on purpose: no navigation, no
 * sidebar — the session is the whole screen. The active session is server
 * truth; a refresh resumes exactly where the timestamps say it is.
 */
export default function FocusPage() {
  const active = getActiveSession();

  if (!active) {
    return (
      <main className="bg-ink-25 flex h-dvh items-center justify-center px-8">
        <div className="max-w-[420px] text-center">
          <p className="text-2xs text-ink-500 font-mono tracking-[0.08em] uppercase">
            No active session
          </p>
          <p className="text-ink-700 mt-2 text-sm leading-6">
            Nothing is running right now. Start a session from Today, a task, a topic, or the
            planner.
          </p>
          <Link
            href="/today"
            className="text-accent-700 decoration-accent-300 hover:text-accent-800 mt-5 inline-block text-sm font-medium underline underline-offset-4"
          >
            Go to Today
          </Link>
        </div>
      </main>
    );
  }

  return <FocusScreen view={active} />;
}
