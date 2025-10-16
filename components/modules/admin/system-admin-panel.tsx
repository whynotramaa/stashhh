"use client";

import { Shield, Activity, BellRing, Database } from "lucide-react";
import { usePlatformData } from "@/components/providers/data-provider";
import { useRole } from "@/components/providers/role-provider";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TBody, TD, THead, TRow, TCell } from "@/components/ui/table";
import { formatDateTime } from "@/lib/utils";

export function SystemAdminPanel() {
  const { data } = usePlatformData();
  const { profile } = useRole();

  const metrics = [
    {
      label: "Total medical leaves",
      value: data.leaves.length,
      icon: <Activity className="h-4 w-4 text-indigo-500" />,
    },
    {
      label: "Active hostel complaints",
      value: data.complaints.filter((item) => item.status !== "resolved").length,
      icon: <Shield className="h-4 w-4 text-emerald-500" />,
    },
    {
      label: "Forum posts",
      value: data.forumThreads.reduce((count, thread) => count + thread.posts.length, 0),
      icon: <Database className="h-4 w-4 text-amber-500" />,
    },
    {
      label: "Timetable updates",
      value: data.timetableChanges.length,
      icon: <BellRing className="h-4 w-4 text-rose-500" />,
    },
  ];

  return (
    <section className="space-y-6">
      <header className="space-y-2">
        <h2 className="text-xl font-semibold">System overview</h2>
        <p className="text-sm text-muted">
          Hello {profile.name}, monitor overall campus platform health and audit critical tracks.
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map((metric) => (
          <div
            key={metric.label}
            className="flex items-center justify-between rounded-2xl border border-[rgb(var(--border))] bg-white/80 p-4 shadow-sm"
          >
            <div>
              <p className="text-xs uppercase tracking-wide text-muted">{metric.label}</p>
              <p className="mt-2 text-2xl font-semibold text-slate-800 dark:text-slate-100">
                {metric.value}
              </p>
            </div>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[rgb(var(--surface-muted))]">
              {metric.icon}
            </span>
          </div>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Realtime notifications feed</CardTitle>
          <CardDescription>Last 10 alerts issued across modules.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {data.notifications.slice(0, 10).map((note) => (
            <div
              key={note.id}
              className="flex items-start justify-between gap-4 rounded-2xl border border-[rgb(var(--border))] bg-white/70 p-4 shadow-sm"
            >
              <div>
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="capitalize">
                    {note.category}
                  </Badge>
                  <span className="text-xs text-muted">{note.audience}</span>
                </div>
                <p className="mt-2 text-sm font-semibold text-slate-700 dark:text-slate-100">
                  {note.title}
                </p>
                <p className="text-xs text-muted">{note.body}</p>
              </div>
              <p className="text-xs text-muted">{formatDateTime(note.createdAt)}</p>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Timetable change audit</CardTitle>
          <CardDescription>Traceability for compliance and SLAs.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <THead>
              <TRow className="bg-transparent shadow-none">
                <TCell>Course</TCell>
                <TCell>Change</TCell>
                <TCell>Effective</TCell>
                <TCell>Updated by</TCell>
              </TRow>
            </THead>
            <TBody>
              {data.timetableChanges.slice(0, 8).map((change) => {
                const entry = data.timetable.find((item) => item.id === change.entryId);
                if (!entry) return null;
                return (
                  <TRow key={change.id}>
                    <TD>
                      <p className="font-semibold">{entry.courseCode}</p>
                      <p className="text-xs text-muted">{entry.courseTitle}</p>
                    </TD>
                    <TD className="text-sm text-muted">{change.message}</TD>
                    <TD className="text-xs text-muted">{formatDateTime(change.createdAt)}</TD>
                    <TD className="text-xs text-muted">
                      {change.updatedBy}
                      <span className="ml-1 rounded-full bg-[rgb(var(--surface-muted))] px-2 py-0.5 text-[10px] uppercase">
                        {change.updatedByRole}
                      </span>
                    </TD>
                  </TRow>
                );
              })}
            </TBody>
          </Table>
        </CardContent>
      </Card>
    </section>
  );
}
