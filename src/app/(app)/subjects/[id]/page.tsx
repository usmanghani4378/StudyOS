import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { SubjectWorkspace } from "@/components/subjects/subject-workspace";
import { getSubjectWorkspace } from "@/lib/services/curriculum";
import { getSubjectById } from "@/lib/services/subjects";
import { readSubjectStudyStats } from "@/lib/services/sessions";

export const metadata: Metadata = {
  title: "Subject",
};

/**
 * The subject workspace: the syllabus outline with declared progress.
 * Server-rendered from live data; unknown ids land on not-found.
 */
export default async function SubjectWorkspacePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const subject = getSubjectById(id);
  if (!subject) notFound();

  const { units, totals } = getSubjectWorkspace(subject);
  const study = readSubjectStudyStats(subject.id);

  return (
    <SubjectWorkspace
      subject={subject}
      units={units}
      totals={totals}
      study={{
        totalMs: study.totalMs,
        sessionsCount: study.sessionsCount,
        byTopic: [...study.byTopic.entries()],
      }}
    />
  );
}
