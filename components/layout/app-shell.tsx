"use client";

import { GraduationCap, Stethoscope, MessageCircle, Clock } from "lucide-react";
import type { ReactNode } from "react";
import { useRole } from "@/components/providers/role-provider";
import { usePlatformData } from "@/components/providers/data-provider";
import { RoleSwitcher } from "@/components/dashboard/role-switcher";
import { ConnectionIndicator } from "@/components/dashboard/connection-indicator";
import { MedicalCenter } from "@/components/modules/medical/medical-center";
import { HostelModule } from "@/components/modules/hostel/hostel-module";
import { TimetableBoard } from "@/components/modules/timetable/timetable-board";
import { SystemAdminPanel } from "@/components/modules/admin/system-admin-panel";
import { Badge } from "@/components/ui/badge";
import { cn, formatDateTime } from "@/lib/utils";
import type { Role } from "@/lib/data-store";

const ROLE_TAGLINES: Record<Role, string> = {
  student: "Stay ahead with proactive campus updates tailored for students.",
  teacher: "Control timetable updates and keep your classes informed instantly.",
  medical: "Manage medical requests efficiently with transparent workflows.",
  hostelAdmin: "Streamline hostel operations with collaborative issue tracking.",
  moderator: "Keep conversations civil with AI-augmented moderation tools.",
  systemAdmin: "Observe, audit, and steer every campus module from one console.",
};

export function AppShell() {
  const { role, profile } = useRole();
  const { data, connected } = usePlatformData();

  return (
    <div className="min-h-screen bg-gradient-to-br from-white via-[rgb(var(--surface-muted))] to-white pb-16 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
      <div className="mx-auto flex max-w-7xl flex-col gap-10 px-6 py-10">
        <header className="grid gap-6 lg:grid-cols-[1fr_320px]">
          <div className="gradient-border rounded-3xl bg-white/70 p-8 shadow-xl backdrop-blur dark:bg-slate-900/60">
            <Badge variant="outline" className="mb-4">Campus Nexus</Badge>
            <h1 className="text-3xl font-semibold text-slate-900 dark:text-slate-50">
              Unified campus command center
            </h1>
            <p className="mt-3 max-w-xl text-sm text-muted">
              {ROLE_TAGLINES[role]}
            </p>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <SummaryPill
                icon={<Stethoscope className="h-5 w-5" />}
                label="Medical leaves"
                value={data.leaves.length}
                tone="indigo"
              />
              <SummaryPill
                icon={<MessageCircle className="h-5 w-5" />}
                label="Active complaints"
                value={data.complaints.filter((item) => item.status !== "resolved").length}
                tone="amber"
              />
              <SummaryPill
                icon={<Clock className="h-5 w-5" />}
                label="Timetable updates"
                value={data.timetableChanges.length}
                tone="emerald"
              />
              <SummaryPill
                icon={<GraduationCap className="h-5 w-5" />}
                label="Forum posts"
                value={data.forumThreads.reduce((count, thread) => count + thread.posts.length, 0)}
                tone="violet"
              />
            </div>
            <p className="mt-6 text-xs text-muted">
              Last sync {formatDateTime(new Date())} • Connection {connected ? "healthy" : "degraded"}
            </p>
          </div>
          <div className="flex flex-col gap-4">
            <RoleSwitcher className="flex-1" />
            <ConnectionIndicator />
          </div>
        </header>

        <main className="space-y-12">
          {renderRoleSections(role)}
        </main>
      </div>
    </div>
  );
}

function renderRoleSections(role: Role) {
  switch (role) {
    case "student":
      return (
        <div className="space-y-12">
          <TimetableBoard />
          <MedicalCenter mode="student" />
          <HostelModule />
        </div>
      );
    case "teacher":
      return (
        <div className="space-y-12">
          <TimetableBoard />
          <HostelModule />
        </div>
      );
    case "medical":
      return (
        <div className="space-y-12">
          <MedicalCenter mode="staff" />
          <HostelModule />
        </div>
      );
    case "hostelAdmin":
      return (
        <div className="space-y-12">
          <HostelModule />
          <TimetableBoard />
        </div>
      );
    case "moderator":
      return (
        <div className="space-y-12">
          <HostelModule />
        </div>
      );
    case "systemAdmin":
      return (
        <div className="space-y-12">
          <SystemAdminPanel />
          <TimetableBoard />
          <MedicalCenter mode="staff" />
          <HostelModule />
        </div>
      );
    default:
      return null;
  }
}

function SummaryPill({
  icon,
  label,
  value,
  tone,
}: {
  icon: ReactNode;
  label: string;
  value: number;
  tone: "indigo" | "amber" | "emerald" | "violet";
}) {
  const toneStyles: Record<string, string> = {
    indigo: "bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-200",
    amber: "bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-200",
    emerald: "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-200",
    violet: "bg-violet-50 text-violet-600 dark:bg-violet-500/10 dark:text-violet-200",
  };

  return (
    <div className="flex items-center justify-between rounded-2xl border border-[rgb(var(--border))] bg-white/70 px-4 py-3 shadow-sm">
      <div>
        <p className="text-xs uppercase tracking-wide text-muted">{label}</p>
        <p className="mt-2 text-xl font-semibold text-slate-800 dark:text-slate-100">{value}</p>
      </div>
      <span className={cn("flex h-10 w-10 items-center justify-center rounded-xl", toneStyles[tone])}>
        {icon}
      </span>
    </div>
  );
}
