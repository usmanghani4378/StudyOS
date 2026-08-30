"use client";

import { useEffect, useState } from "react";

import { deleteNodeAction, moveNodeAction, updateNodeAction } from "@/app/(app)/subjects/actions";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { DrawerContent, DrawerRoot } from "@/components/ui/drawer";
import { useStudyLauncher } from "@/components/study/study-launcher";
import { StatusOptions } from "@/components/subjects/status-control";
import type { CurriculumKind, TopicStatus } from "@/lib/db/schema";
import { formatDurationMs } from "@/lib/dates";
import { useAction } from "@/lib/use-action";

export interface DrawerNode {
  id: string;
  kind: CurriculumKind;
  title: string;
  syllabusRef: string | null;
  status: TopicStatus;
  notes: string | null;
}

export interface MoveTargets {
  units: { id: string; title: string }[];
  topics: { id: string; title: string; unitTitle: string }[];
}

/**
 * Detail drawer for a unit, topic, or subtopic. Small edits save
 * immediately (blur/Enter); moving and deleting state their consequences.
 * The "Recorded work" section is honest: it stays empty until later
 * phases attach real sessions, reviews, and practice to this node.
 */
export function NodeDrawer({
  open,
  onOpenChange,
  subjectId,
  node,
  path,
  currentParentId,
  descendantTopics,
  moveTargets,
  topicStudy,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  subjectId: string;
  node: DrawerNode | null;
  /** e.g. "Unit 2 · Thermal Physics" or the subject title for units. */
  path: string;
  /** The node's current parent, so location selects show the truth. */
  currentParentId: string | null;
  descendantTopics: number;
  moveTargets: MoveTargets;
  /** Measured study evidence for this node, when any exists. */
  topicStudy: { ms: number; count: number } | null;
}) {
  const launcher = useStudyLauncher();
  const [ref, setRef] = useState("");
  const [notes, setNotes] = useState("");
  const [confirming, setConfirming] = useState(false);

  const update = useAction(updateNodeAction);
  const move = useAction(moveNodeAction);
  const remove = useAction(deleteNodeAction);

  useEffect(() => {
    if (open && node) {
      setRef(node.syllabusRef ?? "");
      setNotes(node.notes ?? "");
      setConfirming(false);
    }
  }, [open, node]);

  if (!node) return null;

  const kindLabel = node.kind === "unit" ? "Unit" : node.kind === "topic" ? "Topic" : "Subtopic";

  async function commitRef() {
    const next = ref.trim();
    if (next === (node?.syllabusRef ?? "")) return;
    await update.run({ id: node!.id, syllabusRef: next });
  }

  async function commitNotes() {
    const next = notes.trim();
    if (next === (node?.notes ?? "")) return;
    await update.run({ id: node!.id, notes: next });
  }

  async function handleMove(newParentId: string) {
    if (!newParentId) return;
    await move.run({ id: node!.id, newParentId });
  }

  async function handleStatus(status: TopicStatus) {
    await update.run({ id: node!.id, status });
  }

  async function handleDelete() {
    const result = await remove.run(node!.id, subjectId);
    if (result.ok) {
      setConfirming(false);
      onOpenChange(false);
    }
  }

  return (
    <DrawerRoot open={open} onOpenChange={onOpenChange}>
      <DrawerContent
        title={node.title}
        kicker={`${kindLabel} · ${path}`}
        footer={
          node.kind === "unit" ? undefined : (
            <Button
              size="sm"
              variant="ghost"
              className="text-danger-700 hover:bg-danger-50"
              onClick={() => setConfirming(true)}
            >
              Delete {node.kind}…
            </Button>
          )
        }
      >
        <div className="space-y-6">
          {node.kind !== "unit" && (
            <section>
              <h3 className="text-2xs text-ink-500 mb-2 font-medium tracking-[0.08em] uppercase">
                Status
              </h3>
              <StatusOptions value={node.status} onSelect={(status) => void handleStatus(status)} />
            </section>
          )}

          <section>
            <div className="mb-1.5 flex items-baseline justify-between gap-3">
              <h3 className="text-2xs text-ink-500 font-medium tracking-[0.08em] uppercase">
                Syllabus reference
              </h3>
              <span className="text-2xs text-ink-400">Saves on Enter</span>
            </div>
            <input
              value={ref}
              onChange={(event) => setRef(event.target.value)}
              onBlur={() => void commitRef()}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  void commitRef();
                }
              }}
              placeholder="e.g. §3.2 First law of thermodynamics"
              aria-label="Syllabus reference"
              className="border-rule-strong text-ink-950 placeholder:text-ink-400 focus:border-accent-400 bg-paper-raised h-8 w-full rounded-sm border px-2 font-mono text-xs outline-none"
            />
          </section>

          {node.kind !== "unit" && (
            <section>
              <h3 className="text-2xs text-ink-500 mb-1.5 font-medium tracking-[0.08em] uppercase">
                Location
              </h3>
              {node.kind === "topic" ? (
                <select
                  value={currentParentId ?? undefined}
                  onChange={(event) => void handleMove(event.target.value)}
                  aria-label="Unit for this topic"
                  className="border-rule-strong text-ink-900 focus:border-accent-400 bg-paper-raised h-8 w-full rounded-sm border px-2 text-[13px] outline-none"
                >
                  {moveTargets.units.map((unit) => (
                    <option key={unit.id} value={unit.id}>
                      {unit.title}
                    </option>
                  ))}
                </select>
              ) : (
                <select
                  value={currentParentId ?? undefined}
                  onChange={(event) => void handleMove(event.target.value)}
                  aria-label="Topic for this subtopic"
                  className="border-rule-strong text-ink-900 focus:border-accent-400 bg-paper-raised h-8 w-full rounded-sm border px-2 text-[13px] outline-none"
                >
                  {moveTargets.topics.map((topic) => (
                    <option key={topic.id} value={topic.id}>
                      {topic.unitTitle} — {topic.title}
                    </option>
                  ))}
                </select>
              )}
              <p className="text-2xs text-ink-400 mt-1.5">
                Moving places the item at the end of its new group.
              </p>
            </section>
          )}

          <section>
            <div className="mb-1.5 flex items-baseline justify-between gap-3">
              <h3 className="text-2xs text-ink-500 font-medium tracking-[0.08em] uppercase">
                Notes
              </h3>
              <span className="text-2xs text-ink-400">Saves when you click away</span>
            </div>
            <textarea
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              onBlur={() => void commitNotes()}
              rows={5}
              placeholder="Landmarks, derivations to revisit, common exam angles…"
              aria-label="Notes"
              className="border-rule-strong text-ink-900 placeholder:text-ink-400 focus:border-accent-400 bg-paper-raised w-full resize-y rounded-sm border px-2 py-1.5 text-[13px] leading-6 outline-none"
            />
          </section>

          <section>
            <h3 className="text-2xs text-ink-500 mb-2 font-medium tracking-[0.08em] uppercase">
              Recorded work
            </h3>
            {topicStudy && topicStudy.count > 0 ? (
              <div className="border-rule bg-paper-raised rounded-sm border px-3 py-3">
                <p className="tnum text-ink-800 text-[13px]">
                  <span className="text-ink-950 font-medium">
                    {formatDurationMs(topicStudy.ms)}
                  </span>{" "}
                  across {topicStudy.count} {topicStudy.count === 1 ? "session" : "sessions"}
                </p>
                <p className="text-ink-500 text-2xs mt-0.5 leading-5">
                  Reviews and practice accumulate here as those systems are used.
                </p>
              </div>
            ) : (
              <div className="border-rule bg-ink-50 rounded-sm border px-3 py-3">
                <p className="text-ink-700 text-[13px] leading-6">
                  No study sessions recorded for this {node.kind} yet.
                </p>
                <p className="text-ink-500 text-2xs mt-0.5 leading-5">
                  Finishing a session on it adds the first evidence here.
                </p>
              </div>
            )}
            {node.kind !== "unit" && (
              <Button
                size="sm"
                className="mt-3 w-full"
                onClick={() => launcher.open({ subjectId, topicId: node.id })}
              >
                Start studying this {node.kind}
              </Button>
            )}
          </section>

          {(update.error || move.error) && (
            <p className="text-danger-700 text-xs">{update.error ?? move.error}</p>
          )}
        </div>
      </DrawerContent>

      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={`Delete ${node.title}?`}
        body={
          descendantTopics > 0
            ? `This removes the ${node.kind} and ${descendantTopics} ${descendantTopics === 1 ? "item" : "items"} beneath it. This cannot be undone.`
            : `This removes the ${node.kind}. This cannot be undone.`
        }
        confirmLabel={`Delete ${node.kind}`}
        pending={remove.pending}
        onConfirm={() => void handleDelete()}
      />
    </DrawerRoot>
  );
}
