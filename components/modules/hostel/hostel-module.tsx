"use client";

import { useActionState, useMemo, useState, useTransition, type ReactNode } from "react";
import {
  AlertTriangle,
  MessageSquare,
  Send,
  ShieldCheck,
  UsersRound,
  Flame,
  Sparkles,
  Check,
  Loader2,
} from "lucide-react";
import {
  addComplaintDiscussionAction,
  addForumReplyAction,
  createForumThreadAction,
  markForumPostAction,
  submitHostelComplaintAction,
  toggleForumUpvoteAction,
  updateComplaintStatusAction,
} from "@/app/actions";
import { usePlatformData } from "@/components/providers/data-provider";
import { useRole } from "@/components/providers/role-provider";
import {
  type Complaint,
  type ComplaintStatus,
  type ForumPost,
  type ForumThread,
} from "@/lib/data-store";
import { formatDate, formatDateTime } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import type { ActionResponse } from "@/app/actions";

const complaintStatuses: Record<ComplaintStatus, { label: string; variant: "default" | "accent" | "outline" | "success" | "warning" | "destructive" }> = {
  open: { label: "Open", variant: "warning" },
  in_progress: { label: "In progress", variant: "accent" },
  resolved: { label: "Resolved", variant: "success" },
};

const complaintCategories: Record<string, string> = {
  electricity: "Electricity",
  water: "Water",
  cleanliness: "Cleanliness",
  mess: "Mess / Dining",
  other: "Other",
};

export function HostelModule() {
  const { data } = usePlatformData();
  const { profile, role } = useRole();

  const [complaintState, complaintAction] = useActionState<
    ActionResponse | undefined,
    FormData
  >(submitHostelComplaintAction, undefined);

  const [threadState, threadAction] = useActionState<ActionResponse | undefined, FormData>(
    createForumThreadAction,
    undefined,
  );

  const [isUpdating, startTransition] = useTransition();
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const [replyMessage, setReplyMessage] = useState<Record<string, string>>({});

  const pendingComplaints = useMemo(
    () => data.complaints.filter((complaint) => complaint.status !== "resolved"),
    [data.complaints],
  );

  const flaggedPosts = useMemo(() => {
    return data.forumThreads
      .flatMap((thread) => thread.posts)
      .filter((post) => post.moderation?.flagged || post.flaggedByModerator);
  }, [data.forumThreads]);

  const handleComplaintStatus = (
    complaint: Complaint,
    status: ComplaintStatus,
  ) => {
    const formData = new FormData();
    formData.set("complaintId", complaint.id);
    formData.set("status", status);
    formData.set("actorName", profile.name);
    formData.set("actorRole", role);
    startTransition(async () => {
      await updateComplaintStatusAction(undefined, formData);
    });
  };

  const handleComplaintResponse = (complaint: Complaint, message: string) => {
    const formData = new FormData();
    formData.set("complaintId", complaint.id);
    formData.set("authorName", profile.name);
    formData.set("authorRole", role);
    formData.set("message", message);
    startTransition(async () => {
      await addComplaintDiscussionAction(undefined, formData);
    });
  };

  const handleAddReply = (thread: ForumThread) => {
    const message = replyMessage[thread.id]?.trim();
    if (!message) return;

    const formData = new FormData();
    formData.set("threadId", thread.id);
    formData.set("message", message);
    formData.set("authorName", profile.name);
    formData.set("authorRole", role);

    startTransition(async () => {
      await addForumReplyAction(undefined, formData);
      setReplyMessage((prev) => ({ ...prev, [thread.id]: "" }));
      setActiveThreadId(thread.id);
    });
  };

  const handleToggleUpvote = async (post: ForumPost) => {
    await toggleForumUpvoteAction({ postId: post.id, actor: profile.name });
  };

  const handleModerationToggle = async (post: ForumPost, flagged: boolean) => {
    await markForumPostAction({ postId: post.id, flagged, actorRole: role });
  };

  const canManageComplaints = role === "hostelAdmin" || role === "systemAdmin";
  const canPostThreads = role !== "moderator";
  const canModerate = role === "moderator" || role === "systemAdmin";

  return (
    <section className="space-y-8">
      <header className="flex flex-col gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-100 text-orange-500">
            <MessageSquare className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-xl font-semibold">Hostel complaints & community forum</h2>
            <p className="text-sm text-muted">
              Report hostel issues, collaborate on fixes, and keep discussions respectful with AI-powered moderation.
            </p>
          </div>
        </div>
      </header>

      <Tabs defaultValue="complaints" className="space-y-6">
        <TabsList>
          <TabsTrigger value="complaints">Complaints</TabsTrigger>
          <TabsTrigger value="forum">Forum</TabsTrigger>
          {canModerate && <TabsTrigger value="moderation">Flagged posts</TabsTrigger>}
        </TabsList>

        <TabsContent value="complaints" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
            <Card>
              <CardHeader>
                <CardTitle>Report a hostel issue</CardTitle>
                <CardDescription>
                  Submissions are tracked with transparent status updates and admin responses.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form action={complaintAction} className="space-y-4">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <Label htmlFor="complaint-title">Issue title</Label>
                      <Input id="complaint-title" name="title" placeholder="Water leakage in Block B" required />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="complaint-category">Category</Label>
                      <Select id="complaint-category" name="category" defaultValue="water">
                        {Object.entries(complaintCategories).map(([value, label]) => (
                          <option key={value} value={value}>
                            {label}
                          </option>
                        ))}
                      </Select>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="description">Describe the problem</Label>
                    <Textarea
                      id="description"
                      name="description"
                      placeholder="Explain the issue, when it occurs and how it's impacting residents."
                      required
                    />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <Label htmlFor="locationHint">Location / room</Label>
                      <Input id="locationHint" name="locationHint" placeholder="Block B, room 312" required />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="isUrgent">Urgency</Label>
                      <Select id="isUrgent" name="isUrgent" defaultValue="false">
                        <option value="false">Normal</option>
                        <option value="true">Urgent</option>
                      </Select>
                    </div>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <Label htmlFor="reporterName">Your name</Label>
                      <Input
                        id="reporterName"
                        name="reporterName"
                        defaultValue={profile.name}
                        required
                      />
                    </div>
                    <input type="hidden" name="reporterRole" value={role} />
                  </div>
                  <Button type="submit" className="w-full">
                    Submit hostel complaint
                  </Button>
                  {complaintState?.error && (
                    <p className="text-sm text-red-500">{complaintState.error}</p>
                  )}
                  {complaintState?.success && (
                    <p className="text-sm text-emerald-600">{complaintState.message}</p>
                  )}
                </form>
              </CardContent>
            </Card>

            <div className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Live queue</CardTitle>
                  <CardDescription>Complaints requiring attention from administrators.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {pendingComplaints.length === 0 ? (
                    <p className="text-sm text-muted">No pending complaints right now.</p>
                  ) : (
                    pendingComplaints.map((complaint) => (
                      <div
                        key={complaint.id}
                        className="space-y-3 rounded-2xl border border-[rgb(var(--border))] p-4 shadow-sm"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <h4 className="text-sm font-semibold">{complaint.title}</h4>
                            <p className="text-xs text-muted">
                              {complaintCategories[complaint.category]} • {complaint.locationHint}
                            </p>
                          </div>
                          <Badge variant={complaintStatuses[complaint.status].variant}>
                            {complaintStatuses[complaint.status].label}
                          </Badge>
                        </div>
                        <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-200">
                          {complaint.description}
                        </p>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
                          <span>Reported {formatDateTime(complaint.createdAt)}</span>
                          {complaint.isUrgent && (
                            <Badge variant="destructive" className="text-[10px]">
                              Urgent
                            </Badge>
                          )}
                        </div>
                        <div className="space-y-2 text-xs text-muted">
                          {complaint.statusHistory.map((entry) => (
                            <div key={entry.id} className="rounded-xl bg-[rgb(var(--surface-muted))] px-3 py-2">
                              <div className="flex items-center justify-between">
                                <span className="font-medium text-slate-700 dark:text-slate-100">
                                  {entry.status}
                                </span>
                                <span>{formatDateTime(entry.at)}</span>
                              </div>
                              {entry.message && <p className="mt-1">{entry.message}</p>}
                            </div>
                          ))}
                        </div>
                        {canManageComplaints && (
                          <div className="flex flex-wrap items-center gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleComplaintStatus(complaint, "in_progress")}
                              disabled={isUpdating}
                            >
                              <Loader2
                                className={`mr-1.5 h-3.5 w-3.5 ${
                                  isUpdating ? "animate-spin" : "hidden"
                                }`}
                              />
                              In progress
                            </Button>
                            <Button
                              size="sm"
                              className="bg-emerald-500 hover:bg-emerald-600"
                              onClick={() => handleComplaintStatus(complaint, "resolved")}
                              disabled={isUpdating}
                            >
                              <Check className="mr-1.5 h-3.5 w-3.5" /> Resolve
                            </Button>
                          </div>
                        )}
                        {canManageComplaints && (
                          <form
                            onSubmit={(event) => {
                              event.preventDefault();
                              const form = event.currentTarget;
                              const message = new FormData(form).get("note")?.toString() ?? "";
                              if (!message) return;
                              handleComplaintResponse(complaint, message);
                              form.reset();
                            }}
                            className="space-y-2"
                          >
                            <Textarea name="note" placeholder="Add internal note or update" />
                            <Button type="submit" size="sm" variant="ghost">
                              <Send className="mr-1.5 h-3.5 w-3.5" /> Post update
                            </Button>
                          </form>
                        )}
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Issue analytics</CardTitle>
                  <CardDescription>Quick snapshot of hostel health.</CardDescription>
                </CardHeader>
                <CardContent className="grid gap-3">
                  <StatsRow
                    icon={<AlertTriangle className="h-4 w-4 text-amber-500" />}
                    label="Open complaints"
                    value={pendingComplaints.length}
                  />
                  <StatsRow
                    icon={<ShieldCheck className="h-4 w-4 text-emerald-500" />}
                    label="Resolved this week"
                    value={data.complaints.filter((item) => item.status === "resolved").length}
                  />
                  <StatsRow
                    icon={<UsersRound className="h-4 w-4 text-indigo-500" />}
                    label="Active threads"
                    value={data.forumThreads.length}
                  />
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="forum" className="space-y-6">
          {canPostThreads && (
            <Card>
              <CardHeader>
                <CardTitle>Start a community thread</CardTitle>
                <CardDescription>
                  Share updates, organize events or gather feedback from hostel peers.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form action={threadAction} className="space-y-4">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <Label htmlFor="thread-topic">Topic</Label>
                      <Input id="thread-topic" name="topic" placeholder="Weekly movie night" required />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="thread-tags">Tags</Label>
                      <Input id="thread-tags" name="tags" placeholder="events, fun" />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="thread-description">What do you want to discuss?</Label>
                    <Textarea
                      id="thread-description"
                      name="description"
                      placeholder="Describe your idea or question. Moderation happens automatically."
                      required
                    />
                  </div>
                  <input type="hidden" name="createdBy" value={profile.name} />
                  <input type="hidden" name="createdByRole" value={role} />
                  <Button type="submit" className="w-full">
                    Create thread
                  </Button>
                  {threadState?.error && (
                    <p className="text-sm text-red-500">{threadState.error}</p>
                  )}
                  {threadState?.success && (
                    <p className="text-sm text-emerald-600">{threadState.message}</p>
                  )}
                </form>
              </CardContent>
            </Card>
          )}

          <div className="grid gap-6 lg:grid-cols-2">
            {data.forumThreads.map((thread) => (
              <Card key={thread.id} className="flex flex-col">
                <CardHeader>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <CardTitle>{thread.topic}</CardTitle>
                      <CardDescription>
                        Started by {thread.createdBy} • {formatDateTime(thread.createdAt)}
                      </CardDescription>
                    </div>
                    <Badge variant="outline">{thread.posts.length} replies</Badge>
                  </div>
                  <div className="flex flex-wrap gap-2 text-xs">
                    {thread.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full bg-[rgb(var(--surface-muted))] px-3 py-1 text-muted"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                </CardHeader>
                <CardContent className="flex flex-1 flex-col gap-3">
                  {thread.posts.map((post) => (
                    <article
                      key={post.id}
                      className="rounded-2xl border border-[rgb(var(--border))] p-4 shadow-sm"
                    >
                      <div className="flex items-center justify-between text-xs text-muted">
                        <span>
                          {post.authorName} • {post.authorRole}
                        </span>
                        <span>{formatDateTime(post.createdAt)}</span>
                      </div>
                      <p className="mt-2 text-sm text-slate-700 dark:text-slate-100">
                        {post.content}
                      </p>
                      <div className="mt-3 flex items-center gap-3 text-xs text-muted">
                        <button
                          type="button"
                          className="inline-flex items-center gap-1 rounded-full bg-[rgb(var(--surface-muted))] px-3 py-1"
                          onClick={() => handleToggleUpvote(post)}
                        >
                          <Sparkles className="h-3 w-3" /> {post.upvotes} cheers
                        </button>
                        {post.moderation?.flagged && (
                          <Badge variant="destructive">Auto-flagged</Badge>
                        )}
                      </div>
                    </article>
                  ))}

                  <div className="rounded-2xl border border-dashed border-[rgb(var(--border))] p-3">
                    <Textarea
                      placeholder="Share your reply"
                      value={replyMessage[thread.id] ?? ""}
                      onChange={(event) =>
                        setReplyMessage((prev) => ({ ...prev, [thread.id]: event.target.value }))
                      }
                    />
                    <Button
                      className="mt-2"
                      onClick={() => handleAddReply(thread)}
                      disabled={isUpdating && activeThreadId === thread.id}
                    >
                      {isUpdating && activeThreadId === thread.id ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      ) : (
                        <Send className="mr-2 h-4 w-4" />
                      )}
                      Post reply
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {canModerate && (
          <TabsContent value="moderation" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Flagged content</CardTitle>
                <CardDescription>
                  AI automatically flags risky content. Review and mark as safe or keep flagged.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {flaggedPosts.length === 0 ? (
                  <p className="text-sm text-muted">No flagged content at the moment.</p>
                ) : (
                  flaggedPosts.map((post) => (
                    <div
                      key={post.id}
                      className="space-y-3 rounded-2xl border border-[rgb(var(--border))] bg-red-50/70 p-4 dark:bg-red-950/30"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-red-600">
                          {post.authorName} • {formatDateTime(post.createdAt)}
                        </span>
                        <Badge variant="destructive">Flagged</Badge>
                      </div>
                      <p className="text-sm text-red-700 dark:text-red-200">{post.content}</p>
                      <ul className="text-xs text-red-600">
                        {post.moderation?.reasons.map((reason) => (
                          <li key={reason}>• {reason}</li>
                        ))}
                      </ul>
                      <div className="flex flex-wrap gap-2">
                        <Button size="sm" variant="destructive" onClick={() => handleModerationToggle(post, true)}>
                          Keep flagged
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => handleModerationToggle(post, false)}>
                          Mark safe
                        </Button>
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </TabsContent>
        )}
      </Tabs>
    </section>
  );
}

function StatsRow({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: number;
}) {
  return (
    <div className="flex items-center justify-between rounded-2xl border border-[rgb(var(--border))] bg-white/70 px-4 py-3 shadow-sm">
      <div className="flex items-center gap-3">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[rgb(var(--surface-muted))]">
          {icon}
        </span>
        <span className="text-sm text-muted">{label}</span>
      </div>
      <span className="text-lg font-semibold text-slate-800 dark:text-slate-100">{value}</span>
    </div>
  );
}
