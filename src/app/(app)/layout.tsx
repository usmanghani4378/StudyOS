import { Sidebar } from "@/components/shell/sidebar";
import { readDatabaseStatusSafe } from "@/lib/db/health";

/**
 * The application shell: fixed sidebar plus a scrolling main region.
 * Dynamic rendering throughout — this is a local, per-request application
 * and every page reads live data eventually.
 */
export const dynamic = "force-dynamic";

export default function AppLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const database = readDatabaseStatusSafe();

  return (
    <div className="flex h-dvh overflow-hidden">
      <Sidebar databaseOk={database.ok} />
      <main id="content" className="h-dvh flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-[960px] px-8 py-10">{children}</div>
      </main>
    </div>
  );
}
