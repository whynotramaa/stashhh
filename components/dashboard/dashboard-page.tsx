"use client";

import type { PlatformSnapshot } from "@/lib/data-store";
import { PlatformDataProvider } from "@/components/providers/data-provider";
import { AppShell } from "@/components/layout/app-shell";

export function DashboardPage({ initialData }: { initialData: PlatformSnapshot }) {
  return (
    <PlatformDataProvider initialData={initialData}>
      <AppShell />
    </PlatformDataProvider>
  );
}
