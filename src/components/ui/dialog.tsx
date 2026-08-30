"use client";

import * as RadixDialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/**
 * Centered modal dialog for confirmations. Radix provides focus trap,
 * Esc handling, and aria wiring; styling is ours alone.
 */

export const Dialog = RadixDialog.Root;
export const DialogTrigger = RadixDialog.Trigger;
export const DialogClose = RadixDialog.Close;

export function DialogContent({
  title,
  description,
  children,
  className,
}: {
  title: string;
  description?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <RadixDialog.Portal>
      <RadixDialog.Overlay className="bg-ink-950/25 animate-fade-in fixed inset-0 z-40" />
      <RadixDialog.Content
        className={cn(
          "fixed top-1/2 left-1/2 z-50 w-[calc(100vw-32px)] max-w-[440px] -translate-x-1/2 -translate-y-1/2",
          "border-rule shadow-overlay animate-overlay-in bg-paper-raised rounded-lg border p-6",
          className,
        )}
      >
        <div className="flex items-start justify-between gap-4 pr-6">
          <div>
            <RadixDialog.Title className="text-ink-950 text-sm font-semibold">
              {title}
            </RadixDialog.Title>
            {description && (
              <RadixDialog.Description className="text-ink-600 mt-1.5 text-[13px] leading-6">
                {description}
              </RadixDialog.Description>
            )}
          </div>
          <RadixDialog.Close
            aria-label="Close"
            className="text-ink-500 hover:bg-ink-100 hover:text-ink-800 mt-0.5 inline-flex size-6 items-center justify-center rounded-xs"
          >
            <X size={14} aria-hidden />
          </RadixDialog.Close>
        </div>
        <div className="mt-4">{children}</div>
      </RadixDialog.Content>
    </RadixDialog.Portal>
  );
}
