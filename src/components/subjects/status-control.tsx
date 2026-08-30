"use client";

import { Check } from "lucide-react";

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { TopicStatus } from "@/lib/db/schema";
import { TOPIC_STATUSES } from "@/lib/validation/subjects";
import { cn } from "@/lib/utils";

const META: Record<TopicStatus, { label: string; dot: string }> = {
  not_started: { label: "Not started", dot: "bg-ink-300" },
  in_progress: { label: "In progress", dot: "bg-warning-600" },
  covered: { label: "Covered", dot: "bg-success-600" },
};

/**
 * The declared-progress control shown on every topic and subtopic row.
 * Opens a small menu of the three states; changing it updates rollups
 * everywhere through the caller.
 */
export function StatusChip({
  status,
  onSelect,
  disabled = false,
}: {
  status: TopicStatus;
  onSelect: (next: TopicStatus) => void;
  disabled?: boolean;
}) {
  return (
    <Popover>
      <PopoverTrigger
        disabled={disabled}
        className={cn(
          "text-2xs text-ink-600 inline-flex h-6 items-center gap-1.5 rounded-xs px-1.5 transition-colors",
          "hover:bg-ink-100 hover:text-ink-900 disabled:pointer-events-none disabled:opacity-50",
        )}
        aria-label={`Status: ${META[status].label}. Change status.`}
      >
        <span aria-hidden className={cn("size-1.5 rounded-full", META[status].dot)} />
        <span className="whitespace-nowrap">{META[status].label}</span>
      </PopoverTrigger>
      <PopoverContent align="end" className="min-w-[160px]">
        <StatusOptions value={status} onSelect={onSelect} />
      </PopoverContent>
    </Popover>
  );
}

/** The same three options, inline — used by the topic drawer. */
export function StatusOptions({
  value,
  onSelect,
}: {
  value: TopicStatus;
  onSelect: (next: TopicStatus) => void;
}) {
  return (
    <div role="group" aria-label="Status" className="space-y-0.5">
      {TOPIC_STATUSES.map((status) => {
        const meta = META[status];
        const active = status === value;
        return (
          <button
            key={status}
            type="button"
            onClick={() => onSelect(status)}
            aria-pressed={active}
            className={cn(
              "flex w-full items-center gap-2.5 rounded-xs px-2.5 py-1.5 text-left text-[13px] transition-colors",
              active
                ? "bg-ink-100 text-ink-950 font-medium"
                : "text-ink-700 hover:bg-ink-100 hover:text-ink-950",
            )}
          >
            <span aria-hidden className={cn("size-1.5 rounded-full", meta.dot)} />
            {meta.label}
            {active && <Check size={13} aria-hidden className="text-ink-600 ml-auto" />}
          </button>
        );
      })}
    </div>
  );
}
