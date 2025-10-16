"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export type SelectProps = React.SelectHTMLAttributes<HTMLSelectElement>;

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, children, ...props }, ref) => {
    return (
      <select
        ref={ref}
        className={cn(
          "ring-focus h-11 w-full rounded-2xl border bg-white/80 px-4 text-sm shadow-inner transition",
          "focus-visible:border-[rgb(var(--accent))] focus-visible:bg-white",
          "dark:bg-[rgb(var(--surface-muted))] dark:text-[rgb(var(--foreground))]",
          className,
        )}
        {...props}
      >
        {children}
      </select>
    );
  },
);
Select.displayName = "Select";
