"use client";

import * as RadixPopover from "@radix-ui/react-popover";
import type { ReactNode } from "react";

/**
 * Small anchored popover for row menus and the status control. Radix
 * handles positioning, Esc, outside-click, and aria attributes.
 */

export const Popover = RadixPopover.Root;
export const PopoverTrigger = RadixPopover.Trigger;

export function PopoverContent({
  children,
  align = "start",
  className,
}: {
  children: ReactNode;
  align?: "start" | "center" | "end";
  className?: string;
}) {
  return (
    <RadixPopover.Portal>
      <RadixPopover.Content
        align={align}
        sideOffset={6}
        className={
          "border-rule shadow-overlay animate-overlay-in bg-paper-raised z-50 min-w-[180px] rounded-md border p-1 " +
          (className ?? "")
        }
      >
        {children}
      </RadixPopover.Content>
    </RadixPopover.Portal>
  );
}

/** One row inside a popover menu. */
export function PopoverItem({
  children,
  onSelect,
  destructive = false,
  disabled = false,
}: {
  children: ReactNode;
  onSelect: () => void;
  destructive?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onSelect}
      className={
        "flex w-full items-center gap-2 rounded-sm px-2.5 py-1.5 text-left text-[13px] transition-colors " +
        (destructive
          ? "text-danger-700 hover:bg-danger-50"
          : "text-ink-700 hover:bg-ink-100 hover:text-ink-950") +
        " disabled:pointer-events-none disabled:opacity-40"
      }
    >
      {children}
    </button>
  );
}
