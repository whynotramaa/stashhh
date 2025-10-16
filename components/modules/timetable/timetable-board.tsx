"use client";

import { useActionState, useMemo, useState } from "react";
import { useFormStatus } from "react-dom";
import { CalendarDays, MapPin, RefreshCcw, Users, Loader2 } from "lucide-react";
import { recordTimetableChangeAction } from "@/app/actions";
import { usePlatformData } from "@/components/providers/data-provider";
import { useRole } from "@/components/providers/role-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatDate, formatDateTime, formatTimeRange } from "@/lib/utils";
import type { ActionResponse } from "@/app/actions";
import type { TimetableEntry } from "@/lib/data-store";

const dayOrder: Record<string, number> = {
  monday: 0,
  tuesday: 1,
  wednesday: 2,
  thursday: 3,
  friday: 4,
};

function sortByDayAndTime(entries: TimetableEntry[]) {
  return entries.slice().sort((a, b) => {
    const dayDiff = dayOrder[a.dayOfWeek] - dayOrder[b.dayOfWeek];
    if (dayDiff !== 0) return dayDiff;
    return a.startTime.localeCompare(b.startTime);
  });
}

export function TimetableBoard() {
  const { data } = usePlatformData();
  const { profile, role } = useRole();
  const [section, setSection] = useState(() => profile.section ?? data.timetable[0]?.section ?? "CSE-3");
  const [changeState, changeAction] = useActionState<ActionResponse | undefined, FormData>(
    recordTimetableChangeAction,
    undefined,
  );

  const entriesForSection = useMemo(
    () => sortByDayAndTime(data.timetable.filter((entry) => entry.section === section)),
    [data.timetable, section],
  );

  const grouped = useMemo(() => {
    return entriesForSection.reduce<Record<string, TimetableEntry[]>>((acc, entry) => {
      acc[entry.dayOfWeek] = acc[entry.dayOfWeek] ?? [];
      acc[entry.dayOfWeek].push(entry);
      return acc;
    }, {});
  }, [entriesForSection]);

  const updates = data.timetableChanges
    .filter((update) => data.timetable.find((entry) => entry.id === update.entryId)?.section === section)
    .slice(0, 5);

  const isTeacher = role === "teacher" || role === "systemAdmin";

  return (
    <section className="space-y-8">
      <header className="flex flex-col gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-600">
            <CalendarDays className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-xl font-semibold">Live timetable</h2>
            <p className="text-sm text-muted">
              Real-time class schedules with instant updates from faculty.
            </p>
          </div>
        </div>
      </header>

      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList>
          <TabsTrigger value="overview">Schedule</TabsTrigger>
          <TabsTrigger value="updates">Updates</TabsTrigger>
          {isTeacher && <TabsTrigger value="manage">Manage</TabsTrigger>}
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <Card>
            <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle>Section timetable</CardTitle>
                <CardDescription>{section} • {entriesForSection.length} sessions this week</CardDescription>
              </div>
              <div className="flex items-center gap-3">
                <Label className="text-xs uppercase tracking-wide text-muted">Section</Label>
                <Select value={section} onChange={(event) => setSection(event.target.value)} className="w-40">
                  {Array.from(new Set(data.timetable.map((entry) => entry.section))).map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </Select>
              </div>
            </CardHeader>
            <CardContent className="grid gap-4 lg:grid-cols-2">
              {Object.entries(grouped).map(([day, sessions]) => (
                <div key={day} className="space-y-3 rounded-2xl border border-[rgb(var(--border))] p-4 shadow-sm">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold uppercase tracking-wide text-muted">{day}</h3>
                    <Badge variant="outline">{sessions.length} classes</Badge>
                  </div>
                  <div className="space-y-3">
                    {sessions.map((session) => (
                      <div key={session.id} className="rounded-2xl bg-[rgb(var(--surface-muted))] p-3">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-sm font-semibold">{session.courseCode} • {session.courseTitle}</p>
                            <p className="text-xs text-muted">{session.teacherName}</p>
                          </div>
                          {session.isCanceled ? (
                            <Badge variant="destructive">Canceled</Badge>
                          ) : (
                            <Badge variant="accent">{formatTimeRange(session.startTime, session.endTime)}</Badge>
                          )}
                        </div>
                        <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-muted">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3 w-3" /> {session.location}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Users className="h-3 w-3" /> {section}
                          </span>
                          {session.lastUpdatedAt && (
                            <span>Updated {formatDateTime(session.lastUpdatedAt)}</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="updates" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Recent announcements</CardTitle>
              <CardDescription>Stay on top of cancellations, venue switches and reschedules.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {updates.length === 0 ? (
                <p className="text-sm text-muted">No changes recorded for this section yet.</p>
              ) : (
                updates.map((update) => {
                  const entry = data.timetable.find((item) => item.id === update.entryId);
                  if (!entry) return null;
                  return (
                    <div key={update.id} className="rounded-2xl border border-[rgb(var(--border))] bg-white/80 p-4 shadow-sm">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-semibold">{entry.courseCode} • {entry.courseTitle}</p>
                          <p className="text-xs text-muted">{update.updatedBy} • {formatDateTime(update.createdAt)}</p>
                        </div>
                        <Badge variant="outline">{update.changeType}</Badge>
                      </div>
                      <p className="mt-2 text-sm text-slate-700 dark:text-slate-100">{update.message}</p>
                      <div className="mt-2 text-xs text-muted">
                        <p>Effective {formatDate(update.effectiveDate)}</p>
                        {update.metadata?.newLocation && <p>New venue: {update.metadata.newLocation}</p>}
                        {update.metadata?.newStartTime && update.metadata?.newEndTime && (
                          <p>
                            New timings: {formatTimeRange(update.metadata.newStartTime, update.metadata.newEndTime)}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {isTeacher && (
          <TabsContent value="manage">
            <Card>
              <CardHeader>
                <CardTitle>Log a timetable update</CardTitle>
                <CardDescription>
                  Push real-time notifications to all students of your section.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form action={changeAction} className="space-y-4">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <Label htmlFor="entryId">Class</Label>
                      <Select id="entryId" name="entryId" required>
                        {data.timetable.map((entry) => (
                          <option key={entry.id} value={entry.id}>
                            {entry.section} • {entry.courseCode} • {entry.courseTitle}
                          </option>
                        ))}
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="changeType">Update type</Label>
                      <Select id="changeType" name="changeType" defaultValue="venue">
                        <option value="venue">Venue change</option>
                        <option value="rescheduled">Reschedule</option>
                        <option value="canceled">Cancellation</option>
                      </Select>
                    </div>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <Label htmlFor="effectiveDate">Effective date</Label>
                      <Input id="effectiveDate" name="effectiveDate" type="date" required />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="updatedBy">Teacher name</Label>
                      <Input id="updatedBy" name="updatedBy" defaultValue={profile.name} required />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="message">Announcement</Label>
                    <Input
                      id="message"
                      name="message"
                      placeholder="E.g. Moving to Innovation Lab due to maintenance"
                      required
                    />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="space-y-1">
                      <Label htmlFor="newLocation">New location</Label>
                      <Input id="newLocation" name="newLocation" placeholder="LT-5" />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="newStartTime">New start</Label>
                      <Input id="newStartTime" name="newStartTime" type="time" />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="newEndTime">New end</Label>
                      <Input id="newEndTime" name="newEndTime" type="time" />
                    </div>
                  </div>
                  <input type="hidden" name="updatedByRole" value={role} />
                  <PublishButton />
                  {changeState?.error && (
                    <p className="text-sm text-red-500">{changeState.error}</p>
                  )}
                  {changeState?.success && (
                    <p className="text-sm text-emerald-600">{changeState.message}</p>
                  )}
                </form>
              </CardContent>
            </Card>
          </TabsContent>
        )}
      </Tabs>
    </section>
  );
}

function PublishButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" className="w-full" disabled={pending}>
      {pending ? (
        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
      ) : (
        <RefreshCcw className="mr-2 h-4 w-4" />
      )}
      {pending ? "Publishing update" : "Publish update"}
    </Button>
  );
}
