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
import type { Subject } from "@/lib/db/schema";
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
    <div className="mx-auto w-full max-w-[880px] px-5 pb-16 sm:px-10">
      <header className="pt-8">
        <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
          <div className="min-w-0">
            <p className="num text-ink-500 text-xs tracking-wide">
              {subject.code}
              {subject.status === "archived" && <span className="text-ink-400"> · archived</span>}
            </p>
            <h1 className="text-ink-950 mt-1 text-xl font-semibold tracking-tight">
              {subject.title}
            </h1>
            <p className="num text-ink-600 mt-1.5 text-[13px]">
              {totals.units} {plural(totals.units, "unit")} · {totals.topics}{" "}
              {plural(totals.topics, "topic")}
              {totals.subtopics > 0 && (
                <>
                  {" "}
                  · {totals.subtopics} {plural(totals.subtopics, "subtopic")}
                </>
              )}
              {study.sessionsCount > 0 && (
                <span className="text-ink-500"> · {formatDurationMs(study.totalMs)} studied</span>
              )}
            </p>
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
          <p className="border-rule text-ink-600 mt-4 max-w-[72ch] border-l-2 pl-3 text-[13px] leading-6">
            {subject.notes}
          </p>
        )}

        {totals.total > 0 && (
          <div className="mt-5">
            <div className="flex items-baseline justify-between gap-4">
              <span className="section-label">Coverage</span>
              <p className="num text-xs">
                <span className="text-ink-950 font-medium">
                  {totals.covered}/{totals.total} covered
                </span>
                {totals.inProgress > 0 && (
                  <span className="text-ink-500"> · {totals.inProgress} in progress</span>
                )}
                <span className="text-ink-500"> · {coverage}%</span>
              </p>
            </div>
            <span
              role="progressbar"
              aria-label="Topic coverage"
              aria-valuemin={0}
              aria-valuemax={totals.total}
              aria-valuenow={totals.covered}
              className="bg-rule mt-2 block h-[2px] w-full"
            >
              <span
                aria-hidden
                className="bg-ink-900 block h-full transition-[width] duration-500 ease-out"
                style={{ width: `${coverage}%` }}
              />
            </span>
          </div>
        )}

        {subject.status === "archived" && (
          <div className="section-rule mt-6 flex items-center justify-between gap-4 pt-3">
            <p className="text-ink-600 flex items-center gap-2 text-[13px]">
              <Archive size={14} aria-hidden className="text-ink-500" />
              Archived — this subject stays out of planning and review.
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

        <div className="section-rule mt-6" />
      </header>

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
