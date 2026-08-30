import { Sidebar } from "@/components/shell/sidebar";
import { readDatabaseStatusSafe } from "@/lib/db/health";

/**
 * The application shell: fixed sidebar plus a scrolling main region.
 * Pages own their own composition and measure — this layout imposes
 * nothing beyond the shell, so an index page and a full-bleed workspace
 * can coexist (see docs/design-system.md, "Composition varies").
 */
export const dynamic = "force-dynamic";

export default function AppLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const database = readDatabaseStatusSafe();

  return (
    <div className="flex h-dvh overflow-hidden">
      <Sidebar databaseOk={database.ok} />
      <main id="content" className="h-dvh min-w-0 flex-1 overflow-y-auto">
        {children}
      </main>
    </div>
  );
}
