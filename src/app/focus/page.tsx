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
      <main className="bg-paper flex h-dvh flex-col">
        <header className="flex items-baseline justify-between px-6 pt-5 sm:px-8">
          <p className="text-ink-400 text-xs font-medium">Focus</p>
        </header>
        <div className="flex flex-1 flex-col items-center justify-center px-6 pb-16 text-center">
          <div className="max-w-[420px]">
            <p className="section-label">No active session</p>
            <p className="text-ink-600 mt-3 text-sm leading-7">
              Nothing is running right now. Start a session from Today, a task, a topic, or the
              planner.
            </p>
            <Link
              href="/today"
              className="text-accent-700 decoration-accent-300 hover:text-accent-800 mt-6 inline-block text-sm font-medium underline underline-offset-4"
            >
              Go to Today
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return <FocusScreen view={active} />;
}
