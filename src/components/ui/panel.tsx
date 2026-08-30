import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/**
 * Panel — the base surface of the product.
 * White on ink-25, hairline border, 6px radius, no shadow. Elevation is
 * reserved for overlays (see --shadow-overlay); panels never float.
 */
export function Panel({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <section className={cn("border-ink-200 rounded-md border bg-white", className)}>
      {children}
    </section>
  );
}

/**
 * PanelHeader — titled top row of a panel. Uppercase 11px label, hairline
 * bottom rule. Deliberately quiet: panels explain themselves once.
 */
export function PanelHeader({
  title,
  className,
  children,
}: {
  title: string;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <div
      className={cn(
        "border-ink-200 flex items-center justify-between gap-4 border-b px-5 py-3",
        className,
      )}
    >
      <h2 className="text-2xs text-ink-700 font-semibold tracking-[0.08em] uppercase">{title}</h2>
      {children}
    </div>
  );
}
