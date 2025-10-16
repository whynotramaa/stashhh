import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-wide",
  {
    variants: {
      variant: {
        default:
          "border-transparent bg-[rgb(var(--surface-elevated))] text-[rgb(var(--foreground))]",
        accent:
          "border-transparent bg-[rgb(var(--accent))] text-[rgb(var(--accent-foreground))]",
        outline:
          "border-[rgb(var(--border))] text-[rgb(var(--foreground))]",
        success: "border-transparent bg-emerald-500/90 text-white",
        warning: "border-transparent bg-amber-400/90 text-slate-900",
        destructive: "border-transparent bg-red-500/90 text-white",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}
