import { Sidebar } from "@/components/shell/sidebar";
import { StudyLauncherProvider } from "@/components/study/study-launcher";
import { readDatabaseStatusSafe } from "@/lib/db/health";
import { getActiveSession } from "@/lib/services/sessions";

/**
 * The application shell: fixed sidebar plus a scrolling main region, with
 * the global study launcher mounted once so every surface can start a
 * session. The active session is read here so the whole app knows when
 * studying is running.
 */
export const dynamic = "force-dynamic";

export default function AppLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const database = readDatabaseStatusSafe();
  const active = getActiveSession();

  return (
    <div className="flex h-dvh overflow-hidden">
      <StudyLauncherProvider>
        <Sidebar
          databaseOk={database.ok}
          activeSession={
            active
              ? {
                  id: active.session.id,
                  subjectCode: active.subject?.code ?? null,
                  topicTitle: active.topic?.title ?? null,
                  paused: active.session.status === "paused",
                  startedAt: active.session.startedAt,
                  pausedMs: active.session.pausedMs,
                  lastPausedAt: active.session.lastPausedAt,
                }
              : null
          }
        />
        <main id="content" className="h-dvh min-w-0 flex-1 overflow-y-auto">
          {children}
        </main>
      </StudyLauncherProvider>
    </div>
  );
}
