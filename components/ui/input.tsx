"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export type InputProps = React.InputHTMLAttributes<HTMLInputElement>;

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type = "text", ...props }, ref) => {
    return (
      <input
        ref={ref}
        type={type}
        className={cn(
          "ring-focus h-11 w-full rounded-2xl border bg-white/70 px-4 text-sm shadow-inner transition focus-visible:border-[rgb(var(--accent))] focus-visible:bg-white",
          "dark:bg-[rgb(var(--surface-muted))] dark:text-[rgb(var(--foreground))]",
          className,
        )}
        {...props}
      />
    );
  },
);
Input.displayName = "Input";
