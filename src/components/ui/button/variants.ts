/**
 * Shared Obsidian button styling for <Button> and <LinkButton>.
 *
 * Uses 2px outer radius, min-h-* with vertical padding and leading-tight
 * (never rigid fixed heights that clip wrapped labels), and AA-verified contrast.
 */
import { cn } from "@/lib/cn";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "ghost"
  | "destructive"
  | "secondary-destructive"
  | "outline";
export type ButtonSize = "xs" | "sm" | "base" | "lg";
export type ButtonShape = "base" | "square" | "circle";

export const buttonBase =
  "group inline-flex max-w-full shrink-0 cursor-pointer select-none items-center justify-center rounded-[2px] border font-medium leading-tight text-center no-underline transition-colors duration-[140ms] focus-visible:outline-1 focus-visible:outline-accent focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50";

export const buttonVariantClasses: Record<ButtonVariant, string> = {
  primary:
    "border-foreground-strong bg-foreground-strong text-well hover:border-accent hover:bg-accent hover:text-well",
  secondary:
    "border-line-strong bg-surface text-foreground hover:border-foreground-strong hover:bg-surface-2 hover:text-foreground-strong",
  ghost:
    "border-transparent bg-transparent text-muted hover:bg-surface hover:text-foreground-strong",
  destructive:
    "border-danger-border bg-danger-soft text-danger hover:border-danger hover:bg-danger hover:text-well",
  "secondary-destructive":
    "border-line bg-transparent text-danger hover:border-danger-border hover:bg-danger-soft",
  outline:
    "border-line bg-transparent text-foreground hover:border-line-strong hover:bg-surface hover:text-foreground-strong",
};

// Rectangular sizing (shape="base") with min-h-* overflow protection.
export const buttonSizeText: Record<ButtonSize, string> = {
  xs: "min-h-6 gap-1 px-2 py-1 text-xs",
  sm: "min-h-7 gap-1.5 px-2.5 py-1 text-xs",
  base: "min-h-8 gap-1.5 px-3 py-1.5 text-base",
  lg: "min-h-10 gap-2 px-4 py-2 text-md",
};

// Compact square sizing (no pill radius).
export const buttonSizeCompact: Record<ButtonSize, string> = {
  xs: "min-h-7 min-w-7",
  sm: "min-h-8 min-w-8",
  base: "min-h-9 min-w-9",
  lg: "min-h-10 min-w-10",
};

export const buttonIconSize: Record<ButtonSize, string> = {
  xs: "h-3.5 w-3.5",
  sm: "h-3.5 w-3.5",
  base: "h-4 w-4",
  lg: "h-[1.125rem] w-[1.125rem]",
};

export interface ButtonVariantsOptions {
  variant?: ButtonVariant;
  size?: ButtonSize;
  shape?: ButtonShape;
}

/** Compose base + variant + size/shape classes for a button-shaped element. */
export function buttonVariants({
  variant = "secondary",
  size = "base",
  shape = "base",
}: ButtonVariantsOptions = {}): string {
  const dims =
    shape === "base"
      ? buttonSizeText[size]
      : cn(buttonSizeCompact[size], "p-0");
  return cn(buttonBase, buttonVariantClasses[variant], dims);
}
