import type { ButtonHTMLAttributes } from "react";
import { LoaderCircle } from "lucide-react";

import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "accent";
type Size = "sm" | "xs";

/**
 * Action hierarchy (Academic Ledger):
 *
 *   primary    ink-filled — the strongest action on a surface, used rarely
 *   secondary  paper-raised with a rule border — the everyday control
 *   ghost      text-only — tertiary actions inside dense rows
 *   danger     semantic red — destructive actions, always confirmed
 *   accent     the single sanctioned filled-blue control: Focus's Finish.
 *              Nowhere else — blue marks links/active/selection, not buttons.
 *
 * Radius 2px; hover changes color only — nothing scales or lifts.
 */
const variants: Record<Variant, string> = {
  primary: "border border-ink-900 bg-ink-900 text-paper hover:bg-ink-800",
  secondary:
    "border border-rule bg-paper-raised text-ink-800 hover:border-rule-strong hover:bg-ink-50 disabled:text-ink-400",
  ghost:
    "border border-transparent text-ink-600 hover:bg-ink-100 hover:text-ink-900 disabled:text-ink-400",
  danger: "border border-danger-700 bg-danger-600 text-white hover:bg-danger-700",
  accent: "border border-accent-700 bg-accent-600 text-white hover:bg-accent-700",
};

const sizes: Record<Size, string> = {
  sm: "h-8 px-3 text-[13px]",
  xs: "h-7 px-2.5 text-xs",
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  /** Shows a spinner and blocks interaction while an action runs. */
  loading?: boolean;
}

export function Button({
  variant = "secondary",
  size = "sm",
  loading = false,
  className,
  children,
  disabled,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={cn(
        "inline-flex items-center justify-center gap-1.5 rounded-xs font-medium transition-colors",
        "disabled:pointer-events-none disabled:opacity-60",
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    >
      {loading && <LoaderCircle size={14} className="animate-spin" aria-hidden />}
      {children}
    </button>
  );
}

/**
 * Icon-only button. `label` is mandatory — icon-only controls must be named.
 * Compact utility action: quiet by default, square-ish (2px).
 */
export function IconButton({
  label,
  className,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn(
        "text-ink-500 inline-flex size-7 items-center justify-center rounded-xs transition-colors",
        "hover:bg-ink-100 hover:text-ink-800 disabled:pointer-events-none disabled:opacity-40",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}
