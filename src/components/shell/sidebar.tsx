"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { app } from "@/lib/app-config";
import { navigation, settingsNav } from "@/lib/navigation";
import { cn } from "@/lib/utils";

/**
 * The application sidebar: identity, primary navigation, and system status.
 * Renders on every route; 248px fixed width; the main region scrolls instead.
 */
export function Sidebar({ databaseOk }: { databaseOk: boolean }) {
  const pathname = usePathname();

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
              {section.items.map((item) => {
                const active = pathname === item.href;
                const Icon = item.icon;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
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
                      <Icon
                        size={16}
                        strokeWidth={1.75}
                        aria-hidden
                        className={cn("text-ink-500 shrink-0", active && "text-accent-600")}
                      />
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}

        {/* Settings sits below the loop sections, separated by a rule. */}
        <div className="border-ink-200 mt-6 border-t pt-4">
          <SettingsLink pathname={pathname} />
        </div>
      </nav>

      {/* System status */}
      <div className="border-ink-200 border-t px-5 py-3">
        <p className="text-2xs text-ink-500 flex items-center gap-2">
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

function SettingsLink({ pathname }: { pathname: string }) {
  const active = pathname === settingsNav.href;
  const Icon = settingsNav.icon;
  return (
    <Link
      href={settingsNav.href}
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
      <Icon
        size={16}
        strokeWidth={1.75}
        aria-hidden
        className={cn("text-ink-500 shrink-0", active && "text-accent-600")}
      />
      {settingsNav.label}
    </Link>
  );
}
