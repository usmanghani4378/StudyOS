import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/**
 * Surface vocabulary (Academic Ledger). The page is a structured document:
 *
 *   Section    rule-separated region on the paper field — the DEFAULT way
 *              to lay out a page. No box, no fill.
 *   Module     enclosure for genuinely important content (the active
 *              session instrument, dense tables that must read as units).
 *              paper-raised, rule border, 6px radius, no shadow.
 *   DataTable  square-cornered dense rows divided by hairlines.
 * */

export function Section({
  label,
  action,
  children,
  className,
}: {
  /** Rail label shown above the content (sentence case, 12px). */
  label?: string;
  /** Optional quiet action on the rule line (link or control). */
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("section-rule pt-5", className)}>
      {(label || action) && (
        <div className="mb-3 flex items-baseline justify-between gap-4">
          {label && <h2 className="section-label">{label}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Module({
  label,
  action,
  children,
  className,
}: {
  label?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("border-rule bg-paper-raised rounded-md border", className)}>
      {(label || action) && (
        <div className="border-rule flex items-center justify-between gap-4 border-b px-5 py-3">
          {label && <h2 className="section-label">{label}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function DataTable({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn(className)}>{children}</div>;
}
