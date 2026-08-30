import type { Metadata } from "next";

import { PageHeader } from "@/components/shell/page-header";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { StudyPreferences } from "@/components/settings/study-preferences";
import { app } from "@/lib/app-config";
import { readDatabaseStatusSafe } from "@/lib/db/health";
import { getDailyTargetMinutes } from "@/lib/services/settings";
import { settingsNav } from "@/lib/navigation";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: settingsNav.label,
};

function Row({
  label,
  value,
  mono = false,
  danger = false,
}: {
  label: string;
  value: string;
  /** Monospace for paths, versions, and identifiers. */
  mono?: boolean;
  danger?: boolean;
}) {
  return (
    <div className="border-ink-100 flex items-baseline justify-between gap-6 border-b px-5 py-3 last:border-b-0">
      <dt className="text-ink-600 shrink-0 text-[13px]">{label}</dt>
      <dd
        className={cn(
          "text-ink-900 min-w-0 truncate text-right text-[13px] font-medium",
          mono && "tnum font-mono text-xs font-normal",
          danger && "text-danger-700",
        )}
      >
        {value}
      </dd>
    </div>
  );
}

export default function SettingsPage() {
  const database = readDatabaseStatusSafe();

  return (
    <div className="mx-auto w-full max-w-[960px] px-8 py-10">
      <PageHeader item={settingsNav} />

      <div className="space-y-6">
        <Panel>
          <PanelHeader title="Study" />
          <StudyPreferences targetMinutes={getDailyTargetMinutes()} />
        </Panel>

        <Panel>
          <PanelHeader title="Application" />
          <dl>
            <Row label="Name" value={app.name} />
            <Row label="Version" value={`v${app.version}`} mono />
            <Row label="Stage" value={app.stage} />
            <Row label="Environment" value={process.env.NODE_ENV ?? "unknown"} mono />
            <Row label="Loop" value={app.philosophy.join(" → ")} />
          </dl>
        </Panel>

        <Panel>
          <PanelHeader title="Database">
            <span
              className={cn(
                "tnum text-2xs font-mono",
                database.ok ? "text-success-700" : "text-danger-700",
              )}
            >
              {database.ok ? "OK" : "ERROR"}
            </span>
          </PanelHeader>
          {database.ok ? (
            <>
              <dl>
                <Row label="Engine" value={`${database.engine} · better-sqlite3`} />
                <Row label="Journal mode" value={database.journalMode} mono />
                <Row label="Migrations applied" value={String(database.migrationCount)} mono />
                <Row label="Location" value={database.filePath} mono />
              </dl>
              <div className="border-ink-200 border-t px-5 py-4">
                <p className="text-2xs text-ink-500 mb-3 font-medium tracking-[0.08em] uppercase">
                  Rows by table
                </p>
                <dl className="grid grid-cols-2 gap-x-8 gap-y-1.5 sm:grid-cols-3">
                  {Object.entries(database.tables).map(([table, count]) => (
                    <div key={table} className="flex items-baseline justify-between gap-3">
                      <dt className="text-ink-600 truncate font-mono text-xs">{table}</dt>
                      <dd className="tnum text-ink-900 text-[13px] font-medium">{count}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </>
          ) : (
            <dl>
              <Row label="Status" value="Unavailable" danger />
              <Row label="Error" value={database.error ?? "Unknown error"} mono />
            </dl>
          )}
        </Panel>

        <Panel>
          <PanelHeader title="Documentation" />
          <dl>
            <Row label="Architecture" value="docs/architecture.md" mono />
            <Row label="Design system" value="docs/design-system.md" mono />
            <Row label="Conventions" value="docs/conventions.md" mono />
            <Row label="Data model" value="docs/data-model.md" mono />
            <Row label="Decisions" value="docs/decisions.md" mono />
            <Row label="Roadmap" value="docs/roadmap.md" mono />
          </dl>
        </Panel>

        <p className="text-ink-500 max-w-[68ch] text-[13px] leading-6">
          StudyOS keeps all data in a single local SQLite file. Nothing is sent anywhere; removing
          the file removes everything.
        </p>
      </div>
    </div>
  );
}
