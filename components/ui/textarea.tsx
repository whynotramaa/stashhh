"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export type TextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement>;

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, ...props }, ref) => {
    return (
      <textarea
        ref={ref}
        className={cn(
          "ring-focus min-h-[120px] w-full rounded-2xl border bg-white/70 p-4 text-sm leading-relaxed shadow-inner transition",
          "focus-visible:border-[rgb(var(--accent))] focus-visible:bg-white",
          "dark:bg-[rgb(var(--surface-muted))] dark:text-[rgb(var(--foreground))]",
          className,
        )}
        {...props}
      />
    );
  },
);
Textarea.displayName = "Textarea";
