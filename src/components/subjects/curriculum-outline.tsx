"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";

import {
  deleteNodeAction,
  reorderNodesAction,
  updateNodeAction,
} from "@/app/(app)/subjects/actions";
import { AddNodeForm } from "@/components/subjects/add-node-form";
import { UnitBlock, type OutlineApi } from "@/components/subjects/outline-rows";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import type { CurriculumKind, TopicStatus } from "@/lib/db/schema";
import type { OutlineUnit } from "@/lib/services/curriculum";
import { useAction } from "@/lib/use-action";

/**
 * The syllabus outline: a living document, not a table. Holds a local
 * mirror of the server tree, applies every change optimistically, then
 * confirms through server actions. Rollups and coverage follow each
 * change without a page reload.
 */
export function CurriculumOutline({
  subjectId,
  units: serverUnits,
  onOpenNode,
}: {
  subjectId: string;
  units: OutlineUnit[];
  onOpenNode: (id: string) => void;
}) {
  const router = useRouter();
  const [units, setUnits] = useState(serverUnits);
  const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(new Set());
  const [addTarget, setAddTarget] = useState<string | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<{
    id: string;
    kind: CurriculumKind;
    title: string;
    count: number;
  } | null>(null);

  const rename = useAction(updateNodeAction);
  const status = useAction(updateNodeAction);
  const reorder = useAction(reorderNodesAction);
  const remove = useAction(deleteNodeAction);

  /* Mirror follows server truth; optimistic changes lead it. */
  useEffect(() => {
    setUnits(serverUnits);
  }, [serverUnits]);

  /* Collapse state persists per subject, locally. */
  useEffect(() => {
    try {
      const raw = localStorage.getItem(`studyos.outline.${subjectId}.collapsed`);
      if (raw) setCollapsed(new Set(JSON.parse(raw) as string[]));
    } catch {
      // Local state only; a malformed key is irrelevant.
    }
  }, [subjectId]);

  const toggleCollapse = useCallback(
    (id: string) => {
      setCollapsed((previous) => {
        const next = new Set(previous);
        if (next.has(id)) {
          next.delete(id);
        } else {
          next.add(id);
        }
        try {
          localStorage.setItem(`studyos.outline.${subjectId}.collapsed`, JSON.stringify([...next]));
        } catch {
          // Storage may be unavailable; collapse still works for the session.
        }
        return next;
      });
    },
    [subjectId],
  );

  /* ---- Tree helpers -------------------------------------------------------- */

  function parentGroupOf(id: string): "root" | string | undefined {
    for (const unit of units) {
      if (unit.id === id) return "root";
      for (const topic of unit.topics) {
        if (topic.id === id) return unit.id;
        for (const leaf of topic.subtopics) {
          if (leaf.id === id) return topic.id;
        }
      }
    }
    return undefined;
  }

  function siblingIdsOf(parent: "root" | string): string[] {
    if (parent === "root") return units.map((unit) => unit.id);
    for (const unit of units) {
      if (unit.id === parent) return unit.topics.map((topic) => topic.id);
      for (const topic of unit.topics) {
        if (topic.id === parent) return topic.subtopics.map((leaf) => leaf.id);
      }
    }
    return [];
  }

  function descendantCountOf(id: string): number {
    for (const unit of units) {
      if (unit.id === id) {
        return unit.topics.reduce((sum, t) => sum + 1 + t.subtopics.length, 0);
      }
      for (const topic of unit.topics) {
        if (topic.id === id) return topic.subtopics.length;
      }
    }
    return 0;
  }

  /* ---- Optimistic mutations -------------------------------------------------- */

  function mutate(mutator: (draft: OutlineUnit[]) => void) {
    setUnits((previous) => {
      const draft = structuredClone(previous);
      mutator(draft);
      return draft;
    });
  }

  function recomputeUnit(unit: OutlineUnit) {
    const covered =
      unit.topics.filter((t) => t.status === "covered").length +
      unit.topics.reduce(
        (sum, t) => sum + t.subtopics.filter((s) => s.status === "covered").length,
        0,
      );
    const inProgress =
      unit.topics.filter((t) => t.status === "in_progress").length +
      unit.topics.reduce(
        (sum, t) => sum + t.subtopics.filter((s) => s.status === "in_progress").length,
        0,
      );
    unit.covered = covered;
    unit.inProgress = inProgress;
    unit.total = unit.topics.reduce((sum, t) => sum + 1 + t.subtopics.length, 0);
  }

  function visit(
    draft: OutlineUnit[],
    id: string,
    visitFn: (node: { title?: string; status?: TopicStatus; subtopics?: unknown }) => void,
  ): boolean {
    for (const unit of draft) {
      if (unit.id === id) {
        visitFn(unit);
        recomputeUnit(unit);
        return true;
      }
      for (const topic of unit.topics) {
        if (topic.id === id) {
          visitFn(topic);
          recomputeUnit(unit);
          return true;
        }
        for (const leaf of topic.subtopics) {
          if (leaf.id === id) {
            visitFn(leaf);
            recomputeUnit(unit);
            return true;
          }
        }
      }
    }
    return false;
  }

  const api: OutlineApi = useMemo(
    () => ({
      subjectId,
      collapsed,
      onToggleCollapse: toggleCollapse,
      onRename: (id, title) => {
        mutate((draft) => {
          visit(draft, id, (node) => {
            node.title = title;
          });
        });
        void rename.run({ id, title });
      },
      onStatusChange: (id, nextStatus) => {
        mutate((draft) => {
          visit(draft, id, (node) => {
            node.status = nextStatus;
          });
        });
        void status.run({ id, status: nextStatus });
      },
      onOpen: onOpenNode,
      onAddChild: (parentId) => setAddTarget(parentId),
      onRequestDelete: (node) =>
        setConfirmTarget({
          id: node.id,
          kind: node.kind,
          title: node.title,
          count: descendantCountOf(node.id),
        }),
    }),
    // `descendantCountOf` and `visit` close over `units`, listed above via `units`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [subjectId, collapsed, toggleCollapse, rename, status, onOpenNode, units],
  );

  /* ---- Drag reorder ----------------------------------------------------------- */

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const activeId = String(active.id);
    const overId = String(over.id);
    const group = parentGroupOf(activeId);
    if (!group || group !== parentGroupOf(overId)) return;

    const siblings = siblingIdsOf(group);
    const from = siblings.indexOf(activeId);
    const to = siblings.indexOf(overId);
    if (from === -1 || to === -1) return;

    const ordered = arrayMove(siblings, from, to);

    mutate((draft) => {
      if (group === "root") {
        const moved = draft.splice(from, 1)[0];
        if (moved) draft.splice(to, 0, moved);
        return;
      }
      for (const unit of draft) {
        if (unit.id === group) {
          const moved = unit.topics.splice(from, 1)[0];
          if (moved) unit.topics.splice(to, 0, moved);
          return;
        }
        for (const topic of unit.topics) {
          if (topic.id === group) {
            const moved = topic.subtopics.splice(from, 1)[0];
            if (moved) topic.subtopics.splice(to, 0, moved);
            return;
          }
        }
      }
    });

    void reorder.run({
      subjectId,
      parentId: group === "root" ? null : group,
      orderedIds: ordered,
    });
  }

  async function handleDelete() {
    if (!confirmTarget) return;
    const target = confirmTarget;

    mutate((draft) => {
      const removeUnit = (index: number) => draft.splice(index, 1)[0];
      if (parentGroupOf(target.id) === "root") {
        const index = draft.findIndex((unit) => unit.id === target.id);
        if (index !== -1) removeUnit(index);
        return;
      }
      for (const unit of draft) {
        const topicIndex = unit.topics.findIndex((topic) => topic.id === target.id);
        if (topicIndex !== -1) {
          unit.topics.splice(topicIndex, 1);
          recomputeUnit(unit);
          return;
        }
        const leafIndex = unit.topics.findIndex((topic) =>
          topic.subtopics.some((leaf) => leaf.id === target.id),
        );
        if (leafIndex !== -1) {
          const topic = unit.topics[leafIndex];
          if (topic) {
            topic.subtopics = topic.subtopics.filter((leaf) => leaf.id !== target.id);
            recomputeUnit(unit);
          }
        }
      }
    });

    setConfirmTarget(null);
    const result = await remove.run(target.id, subjectId);
    if (!result.ok) router.refresh();
  }

  const actionError = rename.error ?? status.error ?? reorder.error ?? remove.error ?? null;

  const unitIds = useMemo(() => units.map((unit) => unit.id), [units]);

  if (units.length === 0) {
    return (
      <div className="border-rule bg-paper-raised rounded-md border px-6 py-14 text-center">
        <h3 className="text-ink-950 text-sm font-semibold">Build the syllabus</h3>
        <p className="text-ink-600 mx-auto mt-1.5 max-w-[46ch] text-[13px] leading-6">
          Start with a unit — a chapter or module. Topics nest inside units; subtopics inside
          topics. Progress is marked on topics as you cover them.
        </p>
        <div className="mt-6">
          <AddNodeForm
            subjectId={subjectId}
            parentId={null}
            kind="unit"
            noun="unit"
            open={addTarget === "root"}
            onOpenChange={(open) => setAddTarget(open ? "root" : null)}
          />
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="border-rule bg-paper-raised rounded-md border px-4 py-2">
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={unitIds} strategy={verticalListSortingStrategy}>
            {units.map((unit, index) => (
              <UnitBlock
                key={unit.id}
                unit={unit}
                ordinal={index + 1}
                api={api}
                addTarget={addTarget}
                onAddTargetChange={setAddTarget}
              />
            ))}
          </SortableContext>
        </DndContext>

        <div className="border-ink-100 mt-1 border-t pt-1">
          <AddNodeForm
            subjectId={subjectId}
            parentId={null}
            kind="unit"
            noun="unit"
            open={addTarget === "root"}
            onOpenChange={(open) => setAddTarget(open ? "root" : null)}
          />
        </div>
      </div>

      {actionError && (
        <p className="text-danger-700 mt-3 text-xs" role="alert">
          {actionError}
        </p>
      )}

      <ConfirmDialog
        open={confirmTarget !== null}
        onOpenChange={(open) => !open && setConfirmTarget(null)}
        title={`Delete ${confirmTarget?.title ?? ""}?`}
        body={
          confirmTarget && confirmTarget.count > 0
            ? `This removes the ${confirmTarget.kind} and ${confirmTarget.count} ${confirmTarget.count === 1 ? "item" : "items"} beneath it. This cannot be undone.`
            : `This removes the ${confirmTarget?.kind ?? "item"}. This cannot be undone.`
        }
        confirmLabel={`Delete ${confirmTarget?.kind ?? "item"}`}
        pending={remove.pending}
        onConfirm={() => void handleDelete()}
      />
    </>
  );
}
