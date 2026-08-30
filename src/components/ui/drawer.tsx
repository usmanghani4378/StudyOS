"use client";

import * as RadixDialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import type { ReactNode } from "react";

/**
 * Contextual right-side drawer (Radix Dialog underneath: focus trap,
 * Esc to close, aria-modal). Used for topic and subject detail editing —
 * progressive disclosure without leaving the outline.
 */

export const DrawerRoot = RadixDialog.Root;
export const DrawerClose = RadixDialog.Close;

export function DrawerContent({
  title,
  kicker,
  children,
  footer,
}: {
  title: string;
  /** Quiet label above the title, e.g. "Topic in Thermal Physics". */
  kicker?: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <RadixDialog.Portal>
      <RadixDialog.Overlay className="bg-ink-950/20 animate-fade-in fixed inset-0 z-40" />
      <RadixDialog.Content className="border-rule shadow-overlay animate-drawer-in bg-paper-raised fixed inset-y-0 right-0 z-50 flex w-[400px] max-w-[calc(100vw-48px)] flex-col overflow-y-auto border-l">
        <div className="border-rule flex items-start justify-between gap-4 border-b px-6 pt-5 pb-4">
          <div className="min-w-0">
            {kicker && <p className="section-label mb-1 truncate">{kicker}</p>}
            <RadixDialog.Title className="text-ink-950 truncate text-sm font-semibold">
              {title}
            </RadixDialog.Title>
          </div>
          <RadixDialog.Close
            aria-label="Close"
            className="text-ink-500 hover:bg-ink-100 hover:text-ink-800 mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-xs"
          >
            <X size={14} aria-hidden />
          </RadixDialog.Close>
        </div>

        <div className="px-6 py-5">{children}</div>

        {footer && <div className="border-rule border-t px-6 py-4">{footer}</div>}

        <RadixDialog.Description className="sr-only">Details and settings</RadixDialog.Description>
      </RadixDialog.Content>
    </RadixDialog.Portal>
  );
}
