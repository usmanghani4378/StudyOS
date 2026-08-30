"use client";

import { useState } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ChevronRight, GripVertical, MoreHorizontal, Plus } from "lucide-react";

import { AddNodeForm } from "@/components/subjects/add-node-form";
import { InlineText } from "@/components/subjects/inline-text";
import { StatusChip } from "@/components/subjects/status-control";
import { IconButton } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverItem, PopoverTrigger } from "@/components/ui/popover";
import type { CurriculumKind, TopicStatus } from "@/lib/db/schema";
import type { OutlineTopic, OutlineUnit } from "@/lib/services/curriculum";
import { cn } from "@/lib/utils";

/**
 * Everything a row can ask the outline to do. One hook instance in the
 * outline owns the actions; rows stay presentational and optimistic
 * updates flow through it.
 */
export interface OutlineApi {
  subjectId: string;
  collapsed: ReadonlySet<string>;
  onToggleCollapse(id: string): void;
  onRename(id: string, title: string): void;
  onStatusChange(id: string, status: TopicStatus): void;
  onOpen(id: string): void;
  onAddChild(parentId: string, kind: "topic" | "subtopic"): void;
  onRequestDelete(node: { id: string; kind: CurriculumKind; title: string }): void;
}

/* ---- Unit ---------------------------------------------------------------- */

export function UnitBlock({
  unit,
  ordinal,
  api,
  addTarget,
  onAddTargetChange,
}: {
  unit: OutlineUnit;
  ordinal: number;
  api: OutlineApi;
  addTarget: string | null;
  onAddTargetChange: (target: string | null) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: unit.id,
    data: { parentId: null },
  });

  const collapsed = api.collapsed.has(unit.id);

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn("border-rule border-t first:border-t-0", isDragging && "opacity-60")}
    >
      <div className="group flex min-h-11 items-center gap-1.5 py-1">
        <IconButton
          label={`Reorder ${unit.title}`}
          className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
          {...attributes}
          {...listeners}
        >
          <GripVertical size={13} aria-hidden />
        </IconButton>

        <button
          type="button"
          onClick={() => api.onToggleCollapse(unit.id)}
          aria-expanded={!collapsed}
          aria-label={collapsed ? `Expand ${unit.title}` : `Collapse ${unit.title}`}
          className="text-ink-400 hover:bg-ink-100 hover:text-ink-700 inline-flex size-5 items-center justify-center rounded-xs"
        >
          <ChevronRight
            size={12}
            aria-hidden
            className={cn("transition-transform", !collapsed && "rotate-90")}
          />
        </button>

        <span className="num text-ink-400 w-7 shrink-0 text-right text-sm">
          {String(ordinal).padStart(2, "0")}
        </span>

        <InlineText
          value={unit.title}
          onCommit={(title) => api.onRename(unit.id, title)}
          label={`Rename ${unit.title}`}
          className="text-ink-950 text-[15px] font-medium"
        />
        {unit.syllabusRef && (
          <span className="text-2xs text-ink-400 ml-2 hidden shrink-0 font-mono md:inline">
            {unit.syllabusRef}
          </span>
        )}

        <span className="tnum text-ink-500 ml-auto shrink-0 text-xs">
          {unit.total > 0
            ? `${unit.covered}/${unit.total} covered${unit.inProgress > 0 ? ` · ${unit.inProgress} active` : ""}`
            : "No topics yet"}
        </span>

        <div className="flex shrink-0 items-center opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
          <IconButton label="Add topic" onClick={() => api.onAddChild(unit.id, "topic")}>
            <Plus size={13} aria-hidden />
          </IconButton>
          <RowMenu
            items={[
              { label: "Add topic", onSelect: () => api.onAddChild(unit.id, "topic") },
              { label: "Open details", onSelect: () => api.onOpen(unit.id) },
              {
                label: "Delete unit…",
                onSelect: () =>
                  api.onRequestDelete({ id: unit.id, kind: "unit", title: unit.title }),
                destructive: true,
              },
            ]}
          />
        </div>
      </div>

      {!collapsed && (
        <div className="pb-2 pl-10">
          {unit.topics.map((topic) => (
            <TopicRow key={topic.id} topic={topic} api={api} />
          ))}
          <AddNodeForm
            subjectId={api.subjectId}
            parentId={unit.id}
            kind="topic"
            noun="topic"
            open={addTarget === unit.id}
            onOpenChange={(open) => onAddTargetChange(open ? unit.id : null)}
          />
        </div>
      )}
    </div>
  );
}

/* ---- Topic ---------------------------------------------------------------- */

function TopicRow({ topic, api }: { topic: OutlineTopic; api: OutlineApi }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: topic.id,
    data: { parentId: null },
  });

  const collapsed = api.collapsed.has(topic.id);
  const hasChildren = topic.subtopics.length > 0;

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(isDragging && "opacity-60")}
    >
      <div className="group flex h-9 items-center gap-1.5">
        <IconButton
          label={`Reorder ${topic.title}`}
          className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
          {...attributes}
          {...listeners}
        >
          <GripVertical size={13} aria-hidden />
        </IconButton>

        {hasChildren ? (
          <button
            type="button"
            onClick={() => api.onToggleCollapse(topic.id)}
            aria-expanded={!collapsed}
            aria-label={collapsed ? `Expand ${topic.title}` : `Collapse ${topic.title}`}
            className="text-ink-400 hover:bg-ink-100 hover:text-ink-700 inline-flex size-5 items-center justify-center rounded-xs"
          >
            <ChevronRight
              size={12}
              aria-hidden
              className={cn("transition-transform", !collapsed && "rotate-90")}
            />
          </button>
        ) : (
          <span className="w-5 shrink-0" aria-hidden />
        )}

        <button
          type="button"
          onClick={() => api.onOpen(topic.id)}
          aria-label={`Open ${topic.title}`}
          title="Open details"
          className="border-rule-strong hover:border-accent-500 hover:bg-accent-50 size-2.5 shrink-0 rounded-full border transition-colors"
        />

        <InlineText
          value={topic.title}
          onCommit={(title) => api.onRename(topic.id, title)}
          label={`Rename ${topic.title}`}
          className="text-ink-900 text-[13px]"
        />
        {topic.syllabusRef && (
          <span className="text-2xs text-ink-400 ml-2 hidden shrink-0 font-mono md:inline">
            {topic.syllabusRef}
          </span>
        )}

        <StatusChip
          status={topic.status}
          onSelect={(status) => api.onStatusChange(topic.id, status)}
        />

        <div className="flex shrink-0 items-center opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
          <IconButton label="Add subtopic" onClick={() => api.onAddChild(topic.id, "subtopic")}>
            <Plus size={13} aria-hidden />
          </IconButton>
          <RowMenu
            items={[
              {
                label: "Add subtopic",
                onSelect: () => api.onAddChild(topic.id, "subtopic"),
              },
              { label: "Open details", onSelect: () => api.onOpen(topic.id) },
              {
                label: "Delete topic…",
                onSelect: () =>
                  api.onRequestDelete({ id: topic.id, kind: "topic", title: topic.title }),
                destructive: true,
              },
            ]}
          />
        </div>
      </div>

      {!collapsed && hasChildren && (
        <div className="pb-1 pl-10">
          {topic.subtopics.map((leaf) => (
            <SubtopicRow key={leaf.id} leaf={leaf} api={api} />
          ))}
        </div>
      )}
    </div>
  );
}

/* ---- Subtopic -------------------------------------------------------------- */

function SubtopicRow({
  leaf,
  api,
}: {
  leaf: { id: string; title: string; syllabusRef: string | null; status: TopicStatus };
  api: OutlineApi;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: leaf.id,
    data: { parentId: null },
  });

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn("group flex h-8 items-center gap-1.5", isDragging && "opacity-60")}
    >
      <IconButton
        label={`Reorder ${leaf.title}`}
        className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
        {...attributes}
        {...listeners}
      >
        <GripVertical size={13} aria-hidden />
      </IconButton>

      <span className="w-5 shrink-0" aria-hidden />

      <button
        type="button"
        onClick={() => api.onOpen(leaf.id)}
        aria-label={`Open ${leaf.title}`}
        title="Open details"
        className="bg-ink-300 hover:bg-accent-500 size-1.5 shrink-0 rounded-full transition-colors"
      />

      <InlineText
        value={leaf.title}
        onCommit={(title) => api.onRename(leaf.id, title)}
        label={`Rename ${leaf.title}`}
        className="text-ink-700 text-[13px]"
      />
      {leaf.syllabusRef && (
        <span className="text-2xs text-ink-400 ml-2 hidden shrink-0 font-mono md:inline">
          {leaf.syllabusRef}
        </span>
      )}

      <StatusChip status={leaf.status} onSelect={(status) => api.onStatusChange(leaf.id, status)} />

      <div className="flex shrink-0 items-center opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
        <RowMenu
          items={[
            { label: "Open details", onSelect: () => api.onOpen(leaf.id) },
            {
              label: "Delete subtopic…",
              onSelect: () =>
                api.onRequestDelete({ id: leaf.id, kind: "subtopic", title: leaf.title }),
              destructive: true,
            },
          ]}
        />
      </div>
    </div>
  );
}

/* ---- Row menu --------------------------------------------------------------- */

function RowMenu({
  items,
}: {
  items: { label: string; onSelect: () => void; destructive?: boolean }[];
}) {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <IconButton label="Row actions">
          <MoreHorizontal size={13} aria-hidden />
        </IconButton>
      </PopoverTrigger>
      <PopoverContent align="end">
        {items.map((item) => (
          <PopoverItem
            key={item.label}
            destructive={item.destructive}
            onSelect={() => {
              setOpen(false);
              item.onSelect();
            }}
          >
            {item.label}
          </PopoverItem>
        ))}
      </PopoverContent>
    </Popover>
  );
}
