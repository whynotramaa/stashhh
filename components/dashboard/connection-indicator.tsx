"use client";

import { useEffect, useState } from "react";
import { Radio } from "lucide-react";
import { usePlatformData } from "@/components/providers/data-provider";
import { cn } from "@/lib/utils";

export function ConnectionIndicator({ className }: { className?: string }) {
  const { connected, lastEventReason, clearEventReason } = usePlatformData();
  const [visibleReason, setVisibleReason] = useState<string | undefined>(lastEventReason);

  useEffect(() => {
    if (!lastEventReason) return;
    setVisibleReason(lastEventReason);
    const timeout = setTimeout(() => {
      setVisibleReason(undefined);
      clearEventReason();
    }, 4000);
    return () => clearTimeout(timeout);
  }, [lastEventReason, clearEventReason]);

  return (
    <div
      className={cn(
        "flex items-center gap-2 rounded-full border border-[rgb(var(--border))] bg-white/60 px-3 py-2 text-xs font-medium text-slate-600 shadow-sm backdrop-blur",
        "dark:bg-[rgb(var(--surface-muted))] dark:text-slate-200",
        className,
      )}
    >
      <span
        className={cn(
          "inline-flex h-2.5 w-2.5 rounded-full",
          connected ? "bg-emerald-500" : "bg-amber-400 animate-pulse",
        )}
      />
      <span className="flex items-center gap-1">
        <Radio className="h-3 w-3" />
        {connected ? "Realtime online" : "Reconnecting"}
      </span>
      {visibleReason && (
        <span className="hidden text-xs font-normal text-slate-500 sm:inline">
          {visibleReason}
        </span>
      )}
    </div>
  );
}
