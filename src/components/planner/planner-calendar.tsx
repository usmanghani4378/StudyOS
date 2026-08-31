"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import FullCalendar from "@fullcalendar/react";
import timeGridPlugin from "@fullcalendar/timegrid";
import interactionPlugin from "@fullcalendar/interaction";
import type { DateSelectArg, EventChangeArg, EventClickArg, EventInput } from "@fullcalendar/core";

import { readBlocksAction, updateBlockAction } from "@/lib/actions/study";
import type { BlockView } from "@/lib/services/sessions";
import { useAction } from "@/lib/use-action";

/**
 * The planner calendar: @fullcalendar/timegrid rendering study blocks from
 * the existing session state. Dragging a planned block reschedules it and
 * resizing changes its planned duration — both through the existing
 * updateBlock action (the Edit dialog's path); a rejected action reverts
 * the visual move. Running, completed, and cancelled blocks render as
 * read-only evidence. Flat colors only — no shadows, no gradients.
 */

const EVENT_MINUTES = { MIN: 5, MAX: 480 } as const;

export interface PlannerCalendarProps {
  initialBlocks: BlockView[];
  initialDate: string; // yyyy-mm-dd
  onEditBlock: (block: BlockView) => void;
  onCreateAt: (start: Date) => void;
}

export function PlannerCalendar({
  initialBlocks,
  initialDate,
  onEditBlock,
  onCreateAt,
}: PlannerCalendarProps) {
  const calendarRef = useRef<InstanceType<typeof FullCalendar> | null>(null);
  const rangeRef = useRef<{ start: string; end: string } | null>(null);
  const blocksRef = useRef<BlockView[]>(initialBlocks);
  const [events, setEvents] = useState<EventInput[]>(() => toEvents(initialBlocks));
  const update = useAction(updateBlockAction);

  const refresh = useCallback(async () => {
    const range = rangeRef.current;
    if (!range) return;
    const blocks = await readBlocksAction(
      new Date(range.start).getTime(),
      new Date(range.end).getTime(),
    );
    blocksRef.current = blocks;
    setEvents(toEvents(blocks));
  }, []);

  /* Follow calendar navigation: fetch the visible window from the server. */
  const handleDates = useCallback(
    (arg: { startStr: string; endStr: string }) => {
      rangeRef.current = { start: arg.startStr, end: arg.endStr };
      void refresh();
    },
    [refresh],
  );

  /* Keep in sync after edits made elsewhere (dialog) while mounted: seed
     from the server payload, then re-read whatever range is visible. */
  useEffect(() => {
    blocksRef.current = initialBlocks;
    setEvents(toEvents(initialBlocks));
    void refresh();
  }, [initialBlocks, refresh]);

  async function commitChange(info: EventChangeArg, minutes: number | null) {
    const start = info.event.start;
    if (!start) {
      info.revert();
      return;
    }
    const payload =
      minutes === null
        ? { id: String(info.event.id), scheduledAt: start.getTime() }
        : { id: String(info.event.id), plannedMinutes: minutes };
    const result = await update.run(payload);
    if (!result.ok) {
      info.revert();
      return;
    }
    await refresh();
  }

  const handleDrop = (info: EventChangeArg) => void commitChange(info, null);

  const handleResize = (info: EventChangeArg) => {
    const start = info.event.start;
    if (!start) {
      info.revert();
      return;
    }
    const end = info.event.end ?? start;
    const minutes = Math.min(
      EVENT_MINUTES.MAX,
      Math.max(EVENT_MINUTES.MIN, Math.round((end.getTime() - start.getTime()) / 60_000)),
    );
    void commitChange(info, minutes);
  };

  const handleClick = (info: EventClickArg) => {
    info.jsEvent.preventDefault();
    const block = blocksRef.current.find((b) => b.id === info.event.id);
    if (block && block.status === "planned") onEditBlock(block);
  };

  const handleSelect = (info: DateSelectArg) => {
    onCreateAt(info.start);
    calendarRef.current?.getApi().unselect();
  };

  return (
    <div className="studyos-calendar h-[640px] min-[1100px]:h-[720px]">
      <FullCalendar
        ref={calendarRef}
        plugins={[timeGridPlugin, interactionPlugin]}
        initialView="timeGridWeek"
        initialDate={initialDate}
        headerToolbar={{
          left: "prev,next today",
          center: "title",
          right: "timeGridWeek,timeGridDay",
        }}
        height="100%"
        allDaySlot={false}
        slotDuration="00:30:00"
        slotLabelInterval="01:00"
        slotMinTime="05:00:00"
        slotMaxTime="24:00:00"
        scrollTime="07:00:00"
        nowIndicator
        selectable
        selectMirror={false}
        select={handleSelect}
        unselectAuto
        events={events}
        eventClick={handleClick}
        eventDrop={handleDrop}
        eventResize={handleResize}
        datesSet={handleDates}
        dayHeaderFormat={{ weekday: "short", day: "numeric" }}
        titleFormat={{ year: "numeric", month: "long" }}
        slotLabelFormat={{ hour: "2-digit", minute: "2-digit", hour12: false }}
        buttonText={{ today: "Today", timeGridWeek: "Week", timeGridDay: "Day" }}
        eventTimeFormat={{ hour: "2-digit", minute: "2-digit", hour12: false }}
      />
    </div>
  );
}

/** BlockView[] -> flat FullCalendar events; only planned blocks are editable. */
function toEvents(blocks: BlockView[]): EventInput[] {
  return blocks.map((block) => {
    const start = block.scheduledAt;
    const minutes =
      block.plannedMinutes ??
      (block.actualMs !== null ? Math.max(15, Math.round(block.actualMs / 60_000)) : 30);
    const end = new Date(start.getTime() + minutes * 60_000);
    const code = block.subject?.code ?? "STUDY";
    const title = block.topic ? `${code} · ${block.topic.title}` : code;

    const accent = `var(--color-subject-${block.subject?.accent ?? "slate"})`;
    switch (block.status) {
      case "planned":
        return {
          id: block.id,
          title,
          start,
          end,
          startEditable: true,
          durationEditable: true,
          backgroundColor: "var(--color-paper-raised)",
          borderColor: accent,
          textColor: "var(--color-ink-800)",
        };
      case "active":
      case "paused":
        return {
          id: block.id,
          title: `${title} · ${block.status === "paused" ? "Paused" : "Running"}`,
          start,
          end,
          backgroundColor: "var(--color-accent-100)",
          borderColor: "var(--color-accent-600)",
          textColor: "var(--color-accent-800)",
        };
      case "completed":
        return {
          id: block.id,
          title,
          start,
          end,
          backgroundColor: "var(--color-ink-50)",
          borderColor: "var(--color-rule-strong)",
          textColor: "var(--color-ink-500)",
        };
      case "cancelled":
        return {
          id: block.id,
          title: `${title} · cancelled`,
          start,
          end,
          backgroundColor: "var(--color-ink-25)",
          borderColor: "var(--color-rule)",
          textColor: "var(--color-ink-400)",
        };
    }
  });
}
