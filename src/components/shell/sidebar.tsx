"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Play } from "lucide-react";

import { app } from "@/lib/app-config";
import { navigation, settingsNav } from "@/lib/navigation";
import { useStudyLauncher } from "@/components/study/study-launcher";
import { formatClockMs, useElapsed } from "@/components/study/use-elapsed";
import { cn } from "@/lib/utils";

/**
 * The application sidebar: identity, primary navigation, the global study
 * action, and system status. The active session, when one runs, is a quiet
 * live chip at the bottom — the session survives navigation by design.
 */
export interface ActiveSessionSummary {
  id: string;
  subjectCode: string | null;
  topicTitle: string | null;
  paused: boolean;
  startedAt: Date | null;
  pausedMs: number;
  lastPausedAt: Date | null;
}

export function Sidebar({
  databaseOk,
  activeSession,
}: {
  databaseOk: boolean;
  activeSession: ActiveSessionSummary | null;
}) {
  const pathname = usePathname();
  const launcher = useStudyLauncher();

  return (
    <aside className="border-ink-200 bg-ink-25 flex h-dvh w-[248px] shrink-0 flex-col border-r">
      {/* Identity */}
      <div className="px-5 pt-5 pb-2">
        <div className="flex items-baseline justify-between">
          <span className="text-ink-950 text-[15px] font-semibold tracking-tight">{app.name}</span>
          <span className="tnum text-2xs text-ink-500 font-mono">v{app.version}</span>
        </div>
        <p className="text-2xs text-ink-500 mt-0.5">Academic operating system</p>
      </div>

      {/* Primary navigation */}
      <nav aria-label="Primary" className="flex-1 overflow-y-auto px-2.5 pb-4">
        {navigation.map((section) => (
          <div key={section.title} className="pt-6 first:pt-5">
            <p className="text-2xs text-ink-500 px-2.5 pb-1.5 font-medium tracking-[0.08em] uppercase">
              {section.title}
            </p>
            <ul className="space-y-px">
              {section.items.map((item) => (
                <NavItem
                  key={item.href}
                  itemHref={item.href}
                  label={item.label}
                  icon={<item.icon size={16} strokeWidth={1.75} />}
                  pathname={pathname}
                />
              ))}
            </ul>
          </div>
        ))}

        <div className="border-ink-200 mt-6 border-t pt-4">
          <NavItem
            itemHref={settingsNav.href}
            label={settingsNav.label}
            icon={<settingsNav.icon size={16} strokeWidth={1.75} />}
            pathname={pathname}
          />
        </div>
      </nav>

      {/* Study status + quick start */}
      <div className="border-ink-200 border-t px-3 py-3">
        {activeSession ? (
          <ActiveChip session={activeSession} />
        ) : (
          <button
            type="button"
            onClick={() => launcher.open()}
            className="border-accent-700 bg-accent-600 hover:bg-accent-700 flex h-9 w-full items-center justify-center gap-2 rounded-sm border text-[13px] font-medium text-white transition-colors"
          >
            <Play size={13} aria-hidden />
            Start studying
          </button>
        )}
        <p className="text-2xs text-ink-500 mt-2.5 flex items-center justify-center gap-2 px-2">
          <span
            aria-hidden
            className={cn("size-1.5 rounded-full", databaseOk ? "bg-success-600" : "bg-danger-600")}
          />
          <span className="tnum">SQLite · local · {databaseOk ? "connected" : "unavailable"}</span>
        </p>
      </div>
    </aside>
  );
}

function NavItem({
  itemHref,
  label,
  icon,
  pathname,
}: {
  itemHref: string;
  label: string;
  icon: React.ReactNode;
  pathname: string;
}) {
  const active = pathname === itemHref;
  return (
    <li>
      <Link
        href={itemHref}
        aria-current={active ? "page" : undefined}
        className={cn(
          "text-ink-600 relative flex h-8 items-center gap-2.5 rounded-md px-2.5 text-[13px] transition-colors",
          "hover:bg-ink-100 hover:text-ink-900",
          active && "bg-ink-100 text-ink-950 font-medium",
        )}
      >
        {active && (
          <span
            aria-hidden
            className="bg-accent-600 absolute top-1/2 left-0 h-4 w-[3px] -translate-y-1/2 rounded-full"
          />
        )}
        <span aria-hidden className={cn("text-ink-500 shrink-0", active && "text-accent-600")}>
          {icon}
        </span>
        {label}
      </Link>
    </li>
  );
}

/**
 * Live, computed from the session's server timestamps — the same math Focus
 * Mode uses, so the two clocks can never disagree.
 */
function ActiveChip({ session }: { session: ActiveSessionSummary }) {
  const elapsed = useElapsed({
    startedAt: session.startedAt,
    endedAt: null,
    pausedMs: session.pausedMs,
    lastPausedAt: session.lastPausedAt,
    status: session.paused ? "paused" : "active",
  });

  return (
    <Link
      href="/focus"
      className="border-ink-200 hover:bg-ink-50 flex h-9 items-center justify-between gap-2 rounded-sm border bg-white px-2.5 transition-colors"
      aria-label={`Active session — ${session.subjectCode ?? "Study"}. Return to Focus Mode.`}
    >
      <span className="flex min-w-0 items-center gap-2">
        <span
          aria-hidden
          className={cn(
            "size-1.5 shrink-0 rounded-full",
            session.paused ? "bg-warning-600" : "bg-success-600",
          )}
        />
        <span className="text-2xs text-ink-700 truncate">
          {session.paused ? "Paused" : "Studying"} · {session.subjectCode ?? "Study"}
        </span>
      </span>
      <span className="tnum text-2xs text-ink-700 shrink-0 font-mono">
        {formatClockMs(elapsed)}
      </span>
    </Link>
  );
}
