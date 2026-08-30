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
 * The application shell: identity, primary navigation, the study context
 * (the running session survives navigation by design), and utilities.
 * Hierarchy comes from spacing, type, and hairline rules — nav items are
 * not boxed. Blue appears only as the active-nav marker.
 *
 * Today owns the primary "Start studying" action; the shell carries a
 * quiet secondary affordance when idle and a live instrument readout
 * (code · topic · clock) that routes to Focus while a session runs.
 * Below `lg` the shell collapses to an icon rail — structure over squeeze.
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

  return (
    <aside className="border-rule bg-paper-deep flex h-dvh w-16 shrink-0 flex-col border-r lg:w-[248px]">
      {/* Identity */}
      <div className="hidden px-5 pt-5 pb-1 lg:block">
        <div className="flex items-baseline justify-between">
          <span className="text-ink-950 text-[15px] font-semibold tracking-tight">{app.name}</span>
          <span className="num text-2xs text-ink-500">v{app.version}</span>
        </div>
        <p className="text-2xs text-ink-500 mt-0.5">Academic operating system</p>
      </div>
      <div className="flex h-14 items-center justify-center lg:hidden">
        <span className="text-ink-950 text-[15px] font-semibold tracking-tight">S</span>
      </div>

      {/* Primary navigation */}
      <nav aria-label="Primary" className="flex-1 overflow-y-auto px-2 pb-4 lg:px-2.5">
        {navigation.map((section, index) => (
          <div key={section.title} className={cn("pt-5", index > 0 && "border-rule mt-5 border-t")}>
            <p className="text-2xs text-ink-500 hidden px-3 pb-1.5 font-medium lg:block">
              {section.title}
            </p>
            <ul>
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
      </nav>

      {/* Study context + utilities */}
      <div className="border-rule border-t px-2 pt-3 pb-3 lg:px-2.5">
        {activeSession ? <ActiveReadout session={activeSession} /> : <IdleStart />}

        <ul className="mt-3">
          <NavItem
            itemHref={settingsNav.href}
            label={settingsNav.label}
            icon={<settingsNav.icon size={16} strokeWidth={1.75} />}
            pathname={pathname}
          />
        </ul>

        <p className="text-2xs text-ink-500 mt-3 hidden items-center justify-center gap-2 px-2 lg:flex">
          <span
            aria-hidden
            className={cn("status-dot", databaseOk ? "bg-success-600" : "bg-danger-600")}
          />
          <span className="num">SQLite · {databaseOk ? "connected" : "unavailable"}</span>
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
        title={label}
        className={cn(
          "relative flex h-8 items-center gap-2.5 px-3 text-[13px] transition-colors",
          "justify-center lg:justify-start",
          active ? "text-accent-700 font-medium" : "text-ink-600 hover:text-ink-950",
        )}
      >
        {active && (
          <span
            aria-hidden
            className="bg-accent-600 absolute top-1/2 left-0 h-4 w-[2px] -translate-y-1/2"
          />
        )}
        <span
          aria-hidden
          className={cn("text-ink-500 shrink-0 transition-colors", active && "text-accent-600")}
        >
          {icon}
        </span>
        <span className="hidden lg:inline" aria-hidden>
          {label}
        </span>
        <span className="sr-only">{label}</span>
      </Link>
    </li>
  );
}

/**
 * Idle shell: a quiet secondary affordance. Today's page owns the primary
 * Start action; this one is for when the student is elsewhere in the app.
 */
function IdleStart() {
  const launcher = useStudyLauncher();
  return (
    <button
      type="button"
      onClick={() => launcher.open()}
      aria-label="Start studying"
      className={cn(
        "border-rule bg-paper-raised text-ink-800 hover:border-rule-strong hover:bg-ink-50",
        "mx-auto flex h-8 items-center justify-center gap-2 rounded-xs border text-[13px] font-medium transition-colors",
        "w-11 lg:w-full lg:px-3",
      )}
    >
      <Play size={13} aria-hidden className="hidden lg:block" />
      <span className="hidden lg:inline">Start studying</span>
      <Play size={13} aria-hidden className="lg:hidden" />
    </button>
  );
}

/**
 * Running shell: the session as a live instrument readout. Computed from
 * server timestamps — the same math Focus uses, so the clocks never
 * disagree. The whole block routes to Focus.
 */
function ActiveReadout({ session }: { session: ActiveSessionSummary }) {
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
      aria-label={`${session.paused ? "Paused" : "Studying"} ${session.subjectCode ?? "study session"} — open Focus Mode`}
      className="border-rule bg-paper-raised hover:border-rule-strong mx-auto flex w-11 flex-col items-center gap-1 rounded-xs border px-1 py-2 transition-colors lg:w-full lg:items-stretch lg:gap-0 lg:px-3 lg:py-2.5"
    >
      {/* Status: dot + label on lg, lone dot on the icon rail */}
      <span className="hidden items-center gap-2 lg:flex">
        <span
          aria-hidden
          className={cn(
            "status-dot transition-colors",
            session.paused ? "bg-warning-600" : "bg-success-600",
          )}
        />
        <span className="text-2xs text-ink-600">{session.paused ? "Paused" : "Studying"}</span>
      </span>
      <span
        aria-hidden
        className={cn(
          "status-dot transition-colors lg:hidden",
          session.paused ? "bg-warning-600" : "bg-success-600",
        )}
      />

      {/* The clock — same math as Focus, so the two can never disagree */}
      <span className="num text-2xs text-ink-950 mt-1 lg:mt-0 lg:text-sm">
        {formatClockMs(elapsed)}
      </span>

      <span className="text-ink-600 hidden min-w-0 truncate text-left text-[13px] lg:mt-1 lg:block">
        <span className="text-ink-900 font-medium">{session.subjectCode ?? "Study"}</span>
        {session.topicTitle && <span className="ml-1.5">· {session.topicTitle}</span>}
      </span>
    </Link>
  );
}
