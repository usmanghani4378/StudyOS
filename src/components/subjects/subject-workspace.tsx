"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Archive, Play } from "lucide-react";

import { setSubjectArchivedAction } from "@/app/(app)/subjects/actions";
import { useStudyLauncher } from "@/components/study/study-launcher";
import { CurriculumOutline } from "@/components/subjects/curriculum-outline";
import { NodeDrawer, type DrawerNode, type MoveTargets } from "@/components/subjects/node-drawer";
import { SubjectDrawer } from "@/components/subjects/subject-drawer";
import { Button } from "@/components/ui/button";
import type { Subject, SubjectAccent } from "@/lib/db/schema";
import type { OutlineUnit } from "@/lib/services/curriculum";
import { formatDurationMs } from "@/lib/dates";
import { useAction } from "@/lib/use-action";

/**
 * The subject workspace — answers "Where am I in this subject?": the
 * syllabus outline plus honest, student-declared coverage. Header states
 * the whole; the outline states the parts.
 */
export interface TopicStudyEntry {
  ms: number;
  count: number;
}

export function SubjectWorkspace({
  subject,
  units,
  totals,
  study,
}: {
  subject: Subject;
  units: OutlineUnit[];
  totals: {
    units: number;
    topics: number;
    subtopics: number;
    total: number;
    covered: number;
    inProgress: number;
  };
  study: {
    totalMs: number;
    sessionsCount: number;
    byTopic: [string, { title: string; ms: number; count: number }][];
  };
}) {
  const router = useRouter();
  const launcher = useStudyLauncher();
  const topicStudy = new Map(study.byTopic.map(([id, entry]) => [id, entry]));
  const [openNodeId, setOpenNodeId] = useState<string | null>(null);
  const [subjectDrawerOpen, setSubjectDrawerOpen] = useState(false);
  const archive = useAction(setSubjectArchivedAction);

  /* Close the drawer if its node disappears (deleted, moved by refresh). */
  useEffect(() => {
    if (openNodeId && !findNode(units, openNodeId)) {
      setOpenNodeId(null);
    }
  }, [units, openNodeId]);

  const drawer = useMemo(() => {
    if (!openNodeId) return null;
    return locate(units, openNodeId);
  }, [units, openNodeId]);

  const moveTargets: MoveTargets = useMemo(
    () => ({
      units: units.map((unit) => ({ id: unit.id, title: unit.title })),
      topics: units.flatMap((unit) =>
        unit.topics.map((topic) => ({
          id: topic.id,
          title: topic.title,
          unitTitle: unit.title,
        })),
      ),
    }),
    [units],
  );

  const coverage = totals.total > 0 ? Math.round((totals.covered / totals.total) * 100) : 0;

  return (
    <div className="mx-auto w-full max-w-[1060px] px-10 pb-16">
      <header className="pt-8 pb-6">
        <p className="text-2xs text-ink-500 font-medium tracking-[0.08em] uppercase">Subjects</p>
        <div className="mt-1.5 flex items-start justify-between gap-6">
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
              <h1 className="text-ink-950 text-xl font-semibold tracking-tight">{subject.title}</h1>
              <span className="text-ink-500 font-mono text-xs tracking-wide uppercase">
                {subject.code}
              </span>
              {subject.status === "archived" && (
                <span className="bg-ink-100 text-2xs text-ink-600 rounded-sm px-1.5 py-0.5">
                  Archived
                </span>
              )}
            </div>

            <p className="tnum text-ink-600 mt-1.5 text-[13px]">
              {totals.units} {plural(totals.units, "unit")} · {totals.topics}{" "}
              {plural(totals.topics, "topic")} · {totals.subtopics}{" "}
              {plural(totals.subtopics, "subtopic")}
              {study.sessionsCount > 0 && (
                <span className="text-ink-500"> · {formatDurationMs(study.totalMs)} studied</span>
              )}
            </p>

            {totals.total > 0 && (
              <div className="mt-3.5 flex items-center gap-3">
                <span aria-hidden className="bg-ink-200 h-[3px] w-44 overflow-hidden rounded-sm">
                  <span
                    className={`block h-full ${accentFill(subject.accent)}`}
                    style={{ width: `${coverage}%` }}
                  />
                </span>
                <span className="tnum text-ink-600 text-xs">
                  {totals.covered}/{totals.total} covered
                  {totals.inProgress > 0 ? ` · ${totals.inProgress} in progress` : ""}
                </span>
              </div>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Button
              size="sm"
              variant="primary"
              onClick={() => launcher.open({ subjectId: subject.id })}
            >
              <Play size={13} aria-hidden /> Start studying
            </Button>
            <Button size="sm" onClick={() => setSubjectDrawerOpen(true)}>
              Edit subject
            </Button>
          </div>
        </div>

        {subject.notes && (
          <p className="border-ink-200 text-ink-600 mt-4 max-w-[72ch] border-l-2 pl-3 text-[13px] leading-6">
            {subject.notes}
          </p>
        )}
      </header>

      {subject.status === "archived" && (
        <div className="border-ink-200 bg-ink-50 mb-5 flex items-center justify-between gap-4 rounded-md border px-4 py-2.5">
          <p className="text-ink-700 flex items-center gap-2 text-[13px]">
            <Archive size={14} aria-hidden className="text-ink-500" />
            This subject is archived — it stays out of planning and review.
          </p>
          <Button
            size="xs"
            loading={archive.pending}
            onClick={() => void archive.run(subject.id, false)}
          >
            Restore
          </Button>
        </div>
      )}

      <CurriculumOutline subjectId={subject.id} units={units} onOpenNode={setOpenNodeId} />

      <NodeDrawer
        open={drawer !== null}
        onOpenChange={(open) => {
          if (!open) setOpenNodeId(null);
        }}
        subjectId={subject.id}
        node={drawer?.node ?? null}
        path={drawer?.path ?? ""}
        currentParentId={drawer?.parentId ?? null}
        descendantTopics={drawer?.descendantTopics ?? 0}
        moveTargets={moveTargets}
        topicStudy={topicStudy.get(openNodeId ?? "") ?? null}
      />

      <SubjectDrawer
        subject={subject}
        topicCount={totals.total}
        open={subjectDrawerOpen}
        onOpenChange={setSubjectDrawerOpen}
        onDeleted={() => router.push("/subjects")}
      />
    </div>
  );
}

interface Located {
  node: DrawerNode;
  path: string;
  parentId: string | null;
  descendantTopics: number;
}

function findNode(units: OutlineUnit[], id: string): boolean {
  return locate(units, id) !== null;
}

function locate(units: OutlineUnit[], id: string): Located | null {
  for (const unit of units) {
    if (unit.id === id) {
      return {
        node: {
          id: unit.id,
          kind: "unit",
          title: unit.title,
          syllabusRef: unit.syllabusRef,
          status: "not_started",
          notes: unit.notes,
        },
        path: "Top level",
        parentId: null,
        descendantTopics: unit.topics.reduce((sum, t) => sum + 1 + t.subtopics.length, 0),
      };
    }
    for (const topic of unit.topics) {
      if (topic.id === id) {
        return {
          node: {
            id: topic.id,
            kind: "topic",
            title: topic.title,
            syllabusRef: topic.syllabusRef,
            status: topic.status,
            notes: topic.notes,
          },
          path: unit.title,
          parentId: unit.id,
          descendantTopics: topic.subtopics.length,
        };
      }
      for (const leaf of topic.subtopics) {
        if (leaf.id === id) {
          return {
            node: {
              id: leaf.id,
              kind: "subtopic",
              title: leaf.title,
              syllabusRef: leaf.syllabusRef,
              status: leaf.status,
              notes: leaf.notes,
            },
            path: `${unit.title} · ${topic.title}`,
            parentId: topic.id,
            descendantTopics: 0,
          };
        }
      }
    }
  }
  return null;
}

function plural(count: number, word: string): string {
  return count === 1 ? word : `${word}s`;
}

function accentFill(accent: SubjectAccent): string {
  switch (accent) {
    case "slate":
      return "bg-subject-slate";
    case "blue":
      return "bg-subject-blue";
    case "green":
      return "bg-subject-green";
    case "plum":
      return "bg-subject-plum";
    case "rust":
      return "bg-subject-rust";
  }
}
