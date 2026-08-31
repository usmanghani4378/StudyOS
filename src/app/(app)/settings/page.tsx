import type { Metadata } from "next";
import type { ReactNode } from "react";

import { PageHeader } from "@/components/shell/page-header";
import { TargetSetting } from "@/components/settings/target-setting";
import { app } from "@/lib/app-config";
import { readDatabaseStatusSafe } from "@/lib/db/health";
import { getDailyTargetMinutes } from "@/lib/services/settings";
import { settingsNav } from "@/lib/navigation";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: settingsNav.label,
};

/**
 * Settings as definition tables: label, value, and — where a value can be
 * changed — one quiet control, on shared rule-separated rows. No card per
 * section; the page reads like the reference sheet it is.
 */

function SettingsSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="section-rule pt-5">
      <h2 className="section-label mb-1">{title}</h2>
      {children}
    </section>
  );
}

function Row({
  label,
  children,
  mono = false,
}: {
  label: string;
  /** Value, or value + its quiet control. */
  children: ReactNode;
  /** Mono for paths, versions, identifiers. */
  mono?: boolean;
}) {
  return (
    <div className="border-rule grid grid-cols-1 gap-1 border-b py-2.5 last:border-b-0 sm:grid-cols-[10rem_minmax(0,1fr)] sm:items-baseline sm:gap-6">
      <dt className="text-ink-600 text-[13px]">{label}</dt>
      <dd
        className={cn(
          "flex min-w-0 items-baseline justify-end gap-3 sm:justify-start",
          mono && "num text-ink-800 text-xs",
        )}
      >
        {children}
      </dd>
    </div>
  );
}

function Value({ children, mono = false }: { children: ReactNode; mono?: boolean }) {
  return (
    <span className={cn("text-ink-950 truncate text-[13px] font-medium", mono && "num text-xs")}>
      {children}
    </span>
  );
}

export default function SettingsPage() {
  const database = readDatabaseStatusSafe();

  return (
    <div className="mx-auto w-full max-w-[720px] px-5 py-10 sm:px-8">
      <PageHeader item={settingsNav} />

      <div className="mt-2 space-y-8">
        <SettingsSection title="Study">
          <dl>
            <Row label="Daily target">
              <TargetSetting targetMinutes={getDailyTargetMinutes()} />
            </Row>
          </dl>
          <p className="text-ink-500 mt-2.5 text-xs leading-5">
            Today measures studied time against this target.
          </p>
        </SettingsSection>

        <SettingsSection title="Application">
          <dl>
            <Row label="Name">
              <Value>{app.name}</Value>
            </Row>
            <Row label="Version" mono>
              <Value mono>v{app.version}</Value>
            </Row>
            <Row label="Stage">
              <Value>{app.stage}</Value>
            </Row>
            <Row label="Environment" mono>
              <Value mono>{process.env.NODE_ENV ?? "unknown"}</Value>
            </Row>
            <Row label="Loop">
              <Value>{app.philosophy.join(" → ")}</Value>
            </Row>
          </dl>
        </SettingsSection>

        <SettingsSection title="Database">
          <dl>
            {database.ok ? (
              <>
                <Row label="Status">
                  <span className="flex items-center gap-2">
                    <span aria-hidden className="bg-success-600 status-dot" />
                    <span className="text-success-700 text-[13px] font-medium">Connected</span>
                  </span>
                </Row>
                <Row label="Engine">
                  <Value>{`${database.engine} · better-sqlite3`}</Value>
                </Row>
                <Row label="Journal mode" mono>
                  <Value mono>{database.journalMode}</Value>
                </Row>
                <Row label="Migrations applied" mono>
                  <Value mono>{database.migrationCount}</Value>
                </Row>
                <Row label="Location" mono>
                  <Value mono>{database.filePath}</Value>
                </Row>
              </>
            ) : (
              <>
                <Row label="Status">
                  <span className="flex items-center gap-2">
                    <span aria-hidden className="bg-danger-600 status-dot" />
                    <span className="text-danger-700 text-[13px] font-medium">Unavailable</span>
                  </span>
                </Row>
                <Row label="Error" mono>
                  <Value mono>{database.error ?? "Unknown error"}</Value>
                </Row>
              </>
            )}
          </dl>

          {database.ok && (
            <div className="border-rule mt-3 border-t pt-3">
              <p className="section-label mb-2">Rows by table</p>
              <dl className="grid grid-cols-2 gap-x-8 gap-y-1.5 sm:grid-cols-3">
                {Object.entries(database.tables).map(([table, count]) => (
                  <div key={table} className="flex items-baseline justify-between gap-3">
                    <dt className="num text-ink-500 truncate text-xs">{table}</dt>
                    <dd className="num text-ink-900 text-[13px] font-medium">{count}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </SettingsSection>

        <SettingsSection title="Documentation">
          <dl>
            <Row label="Architecture" mono>
              <Value mono>docs/architecture.md</Value>
            </Row>
            <Row label="Design system" mono>
              <Value mono>docs/design-system.md</Value>
            </Row>
            <Row label="Conventions" mono>
              <Value mono>docs/conventions.md</Value>
            </Row>
            <Row label="Data model" mono>
              <Value mono>docs/data-model.md</Value>
            </Row>
            <Row label="Decisions" mono>
              <Value mono>docs/decisions.md</Value>
            </Row>
            <Row label="Roadmap" mono>
              <Value mono>docs/roadmap.md</Value>
            </Row>
          </dl>
        </SettingsSection>

        <p className="section-rule text-ink-500 pt-5 text-[13px] leading-6">
          StudyOS keeps all data in a single local SQLite file; removing the file removes
          everything. The tutor is the single exception: questions sent to it travel to
          Google&apos;s Gemini API under your own key ({`GEMINI_API_KEY`}), and its conversations
          are never stored.
        </p>
      </div>
    </div>
  );
}
