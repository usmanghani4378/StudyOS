import { SubjectIndex, type IndexSubject } from "@/components/subjects/subject-index";
import { listSubjectsWithProgress } from "@/lib/services/subjects";

/**
 * The Subjects split view: a dense index pane on the left, the selected
 * subject's workspace on the right. The layout owns the index so both
 * /subjects and /subjects/[id] share it; selection follows the route.
 */
export const dynamic = "force-dynamic";

export default function SubjectsLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const { active, archived } = listSubjectsWithProgress();

  const subjects: IndexSubject[] = [...active, ...archived].map(({ subject, progress }) => ({
    id: subject.id,
    code: subject.code,
    title: subject.title,
    accent: subject.accent,
    covered: progress.covered,
    total: progress.total,
    archived: subject.status === "archived" || undefined,
  }));

  return (
    <div className="flex h-full">
      <div className="border-rule bg-paper-raised w-[300px] shrink-0 border-r">
        <SubjectIndex subjects={subjects} />
      </div>
      <div className="min-w-0 flex-1 overflow-y-auto">{children}</div>
    </div>
  );
}
