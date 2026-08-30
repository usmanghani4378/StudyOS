import type { ButtonHTMLAttributes } from "react";
import { LoaderCircle } from "lucide-react";

import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "sm" | "xs";

const variants: Record<Variant, string> = {
  primary: "border border-accent-700 bg-accent-600 text-white hover:bg-accent-700",
  secondary: "border border-ink-300 bg-white text-ink-800 hover:bg-ink-50 disabled:text-ink-400",
  ghost:
    "border border-transparent text-ink-600 hover:bg-ink-100 hover:text-ink-900 disabled:text-ink-400",
  danger: "border border-danger-700 bg-danger-600 text-white hover:bg-danger-700",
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

/**
 * Button — the product's only button. Four quiet variants; 4px radius;
 * color-only hover (nothing scales or lifts). Spinner (not text change)
 * communicates pending state.
 */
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
        "inline-flex items-center justify-center gap-1.5 rounded-sm font-medium transition-colors",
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

/** Icon-only button. `label` is mandatory — icon-only controls must be named. */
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
        "text-ink-500 inline-flex size-7 items-center justify-center rounded-sm transition-colors",
        "hover:bg-ink-100 hover:text-ink-800 disabled:pointer-events-none disabled:opacity-40",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}
