import { EventEmitter } from "node:events";
import { randomUUID } from "node:crypto";
import { moderateContent, type ModerationReport } from "./moderation";

export type Role =
  | "student"
  | "teacher"
  | "medical"
  | "hostelAdmin"
  | "moderator"
  | "systemAdmin";

export type LeaveStatus = "pending" | "approved" | "rejected";
export type MedicineOrderStatus =
  | "pending"
  | "approved"
  | "ready"
  | "completed"
  | "rejected";
export type ComplaintStatus = "open" | "in_progress" | "resolved";
export type ComplaintCategory =
  | "electricity"
  | "water"
  | "cleanliness"
  | "mess"
  | "other";
export type TimetableChangeType = "canceled" | "rescheduled" | "venue";

export interface TimelineEntry {
  id: string;
  status: string;
  actor: string;
  actorRole: Role | "system";
  message?: string;
  at: string;
}

export interface LeaveRequest {
  id: string;
  studentName: string;
  studentId: string;
  contactEmail: string;
  reasonCategory: "illness" | "injury" | "mental-health" | "other";
  reasonDetails: string;
  startDate: string;
  endDate: string;
  documentUrl?: string;
  status: LeaveStatus;
  statusHistory: TimelineEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface MedicineOrderItem {
  id: string;
  name: string;
  quantity: number;
  requiresPrescription: boolean;
}

export interface MedicineOrder {
  id: string;
  studentName: string;
  studentId: string;
  contactNumber: string;
  items: MedicineOrderItem[];
  prescriptionUrl?: string;
  notes?: string;
  status: MedicineOrderStatus;
  statusHistory: TimelineEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface ComplaintDiscussion {
  id: string;
  authorName: string;
  authorRole: Role;
  message: string;
  createdAt: string;
}

export interface Complaint {
  id: string;
  title: string;
  description: string;
  category: ComplaintCategory;
  locationHint: string;
  reporterRole: Role;
  reporterName: string;
  isUrgent: boolean;
  status: ComplaintStatus;
  statusHistory: TimelineEntry[];
  discussion: ComplaintDiscussion[];
  createdAt: string;
  updatedAt: string;
}

export interface ForumPost {
  id: string;
  threadId: string;
  authorName: string;
  authorRole: Role;
  content: string;
  createdAt: string;
  parentId?: string;
  upvotes: number;
  upvotedBy: string[];
  moderation?: ModerationReport;
  flaggedByModerator?: boolean;
}

export interface ForumThread {
  id: string;
  topic: string;
  description: string;
  tags: string[];
  createdBy: string;
  createdByRole: Role;
  createdAt: string;
  posts: ForumPost[];
  lastUpdatedAt: string;
}

export interface TimetableEntry {
  id: string;
  section: string;
  courseCode: string;
  courseTitle: string;
  teacherName: string;
  dayOfWeek: "monday" | "tuesday" | "wednesday" | "thursday" | "friday";
  startTime: string;
  endTime: string;
  location: string;
  isCanceled?: boolean;
  lastUpdatedAt?: string;
}

export interface TimetableChangeMetadata {
  newLocation?: string;
  newStartTime?: string;
  newEndTime?: string;
  note?: string;
}

export interface TimetableChange {
  id: string;
  entryId: string;
  changeType: TimetableChangeType;
  message: string;
  effectiveDate: string;
  updatedBy: string;
  updatedByRole: Role;
  createdAt: string;
  metadata?: TimetableChangeMetadata;
}

export interface PlatformNotification {
  id: string;
  audience: Role | "all" | "students" | "staff";
  category: "medical" | "hostel" | "timetable" | "system";
  title: string;
  body: string;
  createdAt: string;
}

export interface PlatformSnapshot {
  leaves: LeaveRequest[];
  medicineOrders: MedicineOrder[];
  complaints: Complaint[];
  forumThreads: ForumThread[];
  timetable: TimetableEntry[];
  timetableChanges: TimetableChange[];
  notifications: PlatformNotification[];
}

export interface PlatformEvent {
  type: "snapshot";
  payload: PlatformSnapshot;
  reason?: string;
}

type LeaveInput = Omit<
  LeaveRequest,
  | "id"
  | "status"
  | "statusHistory"
  | "createdAt"
  | "updatedAt"
  | "documentUrl"
> & {
  documentUrl?: string;
};

type MedicineOrderInput = Omit<
  MedicineOrder,
  "id" | "status" | "statusHistory" | "createdAt" | "updatedAt"
>;

type ComplaintInput = Omit<
  Complaint,
  "id" | "status" | "statusHistory" | "discussion" | "createdAt" | "updatedAt"
>;

type ForumThreadInput = Pick<
  ForumThread,
  "topic" | "description" | "tags" | "createdBy" | "createdByRole"
>;

type ForumReplyInput = {
  threadId: string;
  message: string;
  authorName: string;
  authorRole: Role;
  parentId?: string;
};

type TimetableChangeInput = {
  entryId: string;
  changeType: TimetableChangeType;
  message: string;
  effectiveDate: string;
  updatedBy: string;
  updatedByRole: Role;
  metadata?: TimetableChangeMetadata;
};

type NotificationInput = Omit<PlatformNotification, "id" | "createdAt"> & {
  createdAt?: string;
};

function withTimestampHistory(
  status: string,
  actor: string,
  actorRole: Role | "system",
  message?: string,
): TimelineEntry {
  return {
    id: randomUUID(),
    status,
    actor,
    actorRole,
    message,
    at: new Date().toISOString(),
  };
}

class PlatformStore {
  private leaves: LeaveRequest[] = [];
  private medicineOrders: MedicineOrder[] = [];
  private complaints: Complaint[] = [];
  private forumThreads: ForumThread[] = [];
  private timetable: TimetableEntry[] = [];
  private timetableChanges: TimetableChange[] = [];
  private notifications: PlatformNotification[] = [];
  private emitter: EventEmitter;

  constructor(emitter: EventEmitter) {
    this.emitter = emitter;
    this.bootstrap();
  }

  private bootstrap() {
    const now = new Date();
    const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const twoDaysAgo = new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000);

    const initialLeave: LeaveRequest = {
      id: randomUUID(),
      studentName: "Aarav Mehta",
      studentId: "STU1201",
      contactEmail: "aarav.mehta@university.edu",
      reasonCategory: "illness",
      reasonDetails: "High fever and doctor advised two days rest.",
      startDate: twoDaysAgo.toISOString().slice(0, 10),
      endDate: yesterday.toISOString().slice(0, 10),
      documentUrl: "https://example.com/medical-note.pdf",
      status: "pending",
      statusHistory: [
        {
          id: randomUUID(),
          status: "pending",
          actor: "Aarav Mehta",
          actorRole: "student",
          message: "Leave request submitted",
          at: twoDaysAgo.toISOString(),
        },
      ],
      createdAt: twoDaysAgo.toISOString(),
      updatedAt: twoDaysAgo.toISOString(),
    };

    const approvedLeave: LeaveRequest = {
      id: randomUUID(),
      studentName: "Mira Das",
      studentId: "STU1187",
      contactEmail: "mira.das@university.edu",
      reasonCategory: "mental-health",
      reasonDetails:
        "Consultation scheduled with campus counselor - requires afternoon off.",
      startDate: now.toISOString().slice(0, 10),
      endDate: now.toISOString().slice(0, 10),
      status: "approved",
      statusHistory: [
        {
          id: randomUUID(),
          status: "pending",
          actor: "Mira Das",
          actorRole: "student",
          message: "Submitted via campus portal",
          at: yesterday.toISOString(),
        },
        {
          id: randomUUID(),
          status: "approved",
          actor: "Dr. Rohan Gupta",
          actorRole: "medical",
          message: "Approved for afternoon rest",
          at: now.toISOString(),
        },
      ],
      createdAt: yesterday.toISOString(),
      updatedAt: now.toISOString(),
    };

    this.leaves = [initialLeave, approvedLeave];

    const medicineOrder: MedicineOrder = {
      id: randomUUID(),
      studentName: "Ishita Verma",
      studentId: "STU1045",
      contactNumber: "+91-9876543210",
      items: [
        {
          id: randomUUID(),
          name: "Paracetamol 500mg",
          quantity: 2,
          requiresPrescription: false,
        },
        {
          id: randomUUID(),
          name: "Vitamin C tablets",
          quantity: 1,
          requiresPrescription: false,
        },
      ],
      status: "approved",
      statusHistory: [
        withTimestampHistory("pending", "Ishita Verma", "student", "Order placed"),
        withTimestampHistory(
          "approved",
          "Nurse Priya",
          "medical",
          "Ready for pickup before 6 PM",
        ),
      ],
      createdAt: yesterday.toISOString(),
      updatedAt: now.toISOString(),
    };

    const pendingOrder: MedicineOrder = {
      id: randomUUID(),
      studentName: "Karan Shah",
      studentId: "STU1023",
      contactNumber: "+91-9998877766",
      items: [
        {
          id: randomUUID(),
          name: "Antacid Gel",
          quantity: 1,
          requiresPrescription: false,
        },
      ],
      notes: "Need before tonight",
      status: "pending",
      statusHistory: [
        withTimestampHistory("pending", "Karan Shah", "student", "Order placed"),
      ],
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    };

    this.medicineOrders = [medicineOrder, pendingOrder];

    const complaintOne: Complaint = {
      id: randomUUID(),
      title: "Water leakage in Block B",
      description:
        "Continuous leakage near the pantry causing slippery floor. Needs urgent fix.",
      category: "water",
      locationHint: "Block B, Floor 3, Pantry",
      reporterRole: "student",
      reporterName: "Sana Iyer",
      isUrgent: true,
      status: "in_progress",
      statusHistory: [
        withTimestampHistory("open", "Sana Iyer", "student", "Reported from app"),
        withTimestampHistory(
          "in_progress",
          "Hostel Admin A.K",
          "hostelAdmin",
          "Plumber assigned and visiting at 5 PM",
        ),
      ],
      discussion: [
        {
          id: randomUUID(),
          authorName: "Hostel Admin A.K",
          authorRole: "hostelAdmin",
          message: "Maintenance team has been notified and dispatched.",
          createdAt: yesterday.toISOString(),
        },
        {
          id: randomUUID(),
          authorName: "Sana Iyer",
          authorRole: "student",
          message: "Thank you! Please ensure the floor is dried after repair.",
          createdAt: now.toISOString(),
        },
      ],
      createdAt: yesterday.toISOString(),
      updatedAt: now.toISOString(),
    };

    const complaintTwo: Complaint = {
      id: randomUUID(),
      title: "Gym cleanliness concern",
      description:
        "No cleaning in the gym for two days. Equipment is dusty and floor is sticky.",
      category: "cleanliness",
      locationHint: "Recreation center, basement level",
      reporterRole: "student",
      reporterName: "Ravi Kumar",
      isUrgent: false,
      status: "open",
      statusHistory: [
        withTimestampHistory(
          "open",
          "Ravi Kumar",
          "student",
          "Submitted via campus portal",
        ),
      ],
      discussion: [],
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    };

    this.complaints = [complaintOne, complaintTwo];

    const thread: ForumThread = {
      id: randomUUID(),
      topic: "Suggestions for Hostel Common Room",
      description:
        "Share ideas to make the common room more engaging and student friendly.",
      tags: ["hostel", "community", "ideas"],
      createdBy: "Priya Patel",
      createdByRole: "student",
      createdAt: twoDaysAgo.toISOString(),
      lastUpdatedAt: now.toISOString(),
      posts: [],
    };

    const initialPostReport = moderateContent(
      "Could we add a weekly movie night? Also, bean bags would be great!",
    );

    thread.posts.push({
      id: randomUUID(),
      threadId: thread.id,
      authorName: "Priya Patel",
      authorRole: "student",
      content:
        "Could we add a weekly movie night? Also, bean bags would be great!",
      createdAt: twoDaysAgo.toISOString(),
      upvotes: 8,
      upvotedBy: ["Aarav", "Sana", "Ishita", "Ravi"],
      moderation: initialPostReport,
    });

    const replyReport = moderateContent(
      "Love the idea. Maybe also install better wifi routers?",
    );

    thread.posts.push({
      id: randomUUID(),
      threadId: thread.id,
      authorName: "Hostel Admin A.K",
      authorRole: "hostelAdmin",
      content: "Love the idea. Maybe also install better wifi routers?",
      createdAt: yesterday.toISOString(),
      upvotes: 3,
      upvotedBy: ["Priya"],
      parentId: thread.posts[0].id,
      moderation: replyReport,
    });

    this.forumThreads = [thread];

    const timetableEntryOne: TimetableEntry = {
      id: randomUUID(),
      section: "CSE-3",
      courseCode: "CS201",
      courseTitle: "Data Structures",
      teacherName: "Prof. Neha Sharma",
      dayOfWeek: "monday",
      startTime: "09:00",
      endTime: "10:30",
      location: "LT-2",
      lastUpdatedAt: twoDaysAgo.toISOString(),
    };

    const timetableEntryTwo: TimetableEntry = {
      id: randomUUID(),
      section: "CSE-3",
      courseCode: "CS245",
      courseTitle: "Database Systems",
      teacherName: "Prof. Ajay Varma",
      dayOfWeek: "tuesday",
      startTime: "11:00",
      endTime: "12:30",
      location: "Lab-5",
      lastUpdatedAt: yesterday.toISOString(),
    };

    const timetableEntryThree: TimetableEntry = {
      id: randomUUID(),
      section: "ECE-2",
      courseCode: "EC210",
      courseTitle: "Signals & Systems",
      teacherName: "Dr. Kavya Iyer",
      dayOfWeek: "monday",
      startTime: "13:30",
      endTime: "15:00",
      location: "LT-4",
      lastUpdatedAt: twoDaysAgo.toISOString(),
    };

    this.timetable = [
      timetableEntryOne,
      timetableEntryTwo,
      timetableEntryThree,
    ];

    const timetableChange: TimetableChange = {
      id: randomUUID(),
      entryId: timetableEntryTwo.id,
      changeType: "venue",
      message: "DB Systems lab shifted to Innovation Lab",
      effectiveDate: now.toISOString().slice(0, 10),
      updatedBy: "Prof. Ajay Varma",
      updatedByRole: "teacher",
      createdAt: now.toISOString(),
      metadata: { newLocation: "Innovation Lab" },
    };

    timetableEntryTwo.location = "Innovation Lab";
    timetableEntryTwo.lastUpdatedAt = now.toISOString();

    this.timetableChanges = [timetableChange];

    this.notifications = [
      {
        id: randomUUID(),
        audience: "students",
        category: "timetable",
        title: "DB Systems venue updated",
        body: "Tomorrow's DB Systems lab will happen in Innovation Lab.",
        createdAt: now.toISOString(),
      },
      {
        id: randomUUID(),
        audience: "medical",
        category: "medical",
        title: "New leave request",
        body: "Aarav Mehta has requested medical leave awaiting review.",
        createdAt: now.toISOString(),
      },
    ];
  }

  getSnapshot(): PlatformSnapshot {
    return structuredClone({
      leaves: this.leaves,
      medicineOrders: this.medicineOrders,
      complaints: this.complaints,
      forumThreads: this.forumThreads,
      timetable: this.timetable,
      timetableChanges: this.timetableChanges,
      notifications: this.notifications,
    });
  }

  private notify(reason: string) {
    const snapshot = this.getSnapshot();
    const event: PlatformEvent = { type: "snapshot", payload: snapshot, reason };
    this.emitter.emit("event", event);
  }

  private pushNotification(input: NotificationInput) {
    const notification: PlatformNotification = {
      id: randomUUID(),
      createdAt: input.createdAt ?? new Date().toISOString(),
      ...input,
    };

    this.notifications.unshift(notification);
    if (this.notifications.length > 20) {
      this.notifications = this.notifications.slice(0, 20);
    }
  }

  createLeave(payload: LeaveInput) {
    const timestamp = new Date().toISOString();
    const entry: LeaveRequest = {
      id: randomUUID(),
      ...payload,
      status: "pending",
      statusHistory: [
        withTimestampHistory(
          "pending",
          payload.studentName,
          "student",
          "Leave submitted",
        ),
      ],
      createdAt: timestamp,
      updatedAt: timestamp,
    };

    this.leaves.unshift(entry);
    this.pushNotification({
      audience: "medical",
      category: "medical",
      title: "New medical leave",
      body: `${payload.studentName} submitted a medical leave request.`,
    });
    this.notify("Medical leave submitted");
    return entry;
  }

  updateLeaveStatus(
    id: string,
    status: LeaveStatus,
    actorName: string,
    actorRole: Role,
    message?: string,
  ) {
    const leave = this.leaves.find((item) => item.id === id);
    if (!leave) {
      throw new Error("Leave request not found");
    }

    leave.status = status;
    const timelineEntry = withTimestampHistory(status, actorName, actorRole, message);
    leave.statusHistory.push(timelineEntry);
    leave.updatedAt = timelineEntry.at;

    if (status === "approved") {
      this.pushNotification({
        audience: "students",
        category: "medical",
        title: "Medical leave approved",
        body: `${leave.studentName}'s leave has been approved by ${actorName}.`,
      });
    }

    if (status === "rejected") {
      this.pushNotification({
        audience: "students",
        category: "medical",
        title: "Medical leave update",
        body: `${leave.studentName}'s leave was rejected. ${message ?? ""}`.trim(),
      });
    }

    this.notify("Medical leave status updated");
    return leave;
  }

  createMedicineOrder(payload: MedicineOrderInput) {
    const timestamp = new Date().toISOString();
    const order: MedicineOrder = {
      id: randomUUID(),
      ...payload,
      status: "pending",
      statusHistory: [
        withTimestampHistory(
          "pending",
          payload.studentName,
          "student",
          "Medicine order submitted",
        ),
      ],
      createdAt: timestamp,
      updatedAt: timestamp,
    };

    this.medicineOrders.unshift(order);
    this.pushNotification({
      audience: "medical",
      category: "medical",
      title: "New medicine order",
      body: `${payload.studentName} placed an order requiring review.`,
    });
    this.notify("Medicine order created");
    return order;
  }

  updateMedicineOrderStatus(
    id: string,
    status: MedicineOrderStatus,
    actorName: string,
    actorRole: Role,
    message?: string,
  ) {
    const order = this.medicineOrders.find((item) => item.id === id);
    if (!order) {
      throw new Error("Medicine order not found");
    }

    order.status = status;
    const timelineEntry = withTimestampHistory(status, actorName, actorRole, message);
    order.statusHistory.push(timelineEntry);
    order.updatedAt = timelineEntry.at;

    if (status === "ready") {
      this.pushNotification({
        audience: "students",
        category: "medical",
        title: "Medicine order ready",
        body: `${order.studentName}, your order is ready for pickup.`,
      });
    }

    if (status === "rejected") {
      this.pushNotification({
        audience: "students",
        category: "medical",
        title: "Medicine order update",
        body: `${order.studentName}'s medicine order was rejected. ${
          message ?? ""
        }`.trim(),
      });
    }

    if (status === "completed") {
      this.pushNotification({
        audience: "medical",
        category: "medical",
        title: "Order fulfilled",
        body: `${order.studentName}'s medicine order marked as picked up.`,
      });
    }

    this.notify("Medicine order status updated");
    return order;
  }

  createComplaint(payload: ComplaintInput) {
    const timestamp = new Date().toISOString();
    const complaint: Complaint = {
      id: randomUUID(),
      ...payload,
      status: "open",
      statusHistory: [
        withTimestampHistory("open", payload.reporterName, payload.reporterRole),
      ],
      discussion: [],
      createdAt: timestamp,
      updatedAt: timestamp,
    };

    this.complaints.unshift(complaint);
    this.pushNotification({
      audience: "hostelAdmin",
      category: "hostel",
      title: "New hostel complaint",
      body: `${payload.title} reported by ${payload.reporterName}.`,
    });

    this.notify("Complaint raised");
    return complaint;
  }

  updateComplaintStatus(
    id: string,
    status: ComplaintStatus,
    actorName: string,
    actorRole: Role,
    message?: string,
  ) {
    const complaint = this.complaints.find((item) => item.id === id);
    if (!complaint) {
      throw new Error("Complaint not found");
    }

    complaint.status = status;
    const timelineEntry = withTimestampHistory(status, actorName, actorRole, message);
    complaint.statusHistory.push(timelineEntry);
    complaint.updatedAt = timelineEntry.at;

    if (status === "in_progress") {
      this.pushNotification({
        audience: "students",
        category: "hostel",
        title: "Hostel complaint being resolved",
        body: `${complaint.title} is now in progress.`,
      });
    }

    if (status === "resolved") {
      this.pushNotification({
        audience: "students",
        category: "hostel",
        title: "Hostel complaint resolved",
        body: `${complaint.title} marked resolved by ${actorName}.`,
      });
    }

    this.notify("Complaint status updated");
    return complaint;
  }

  addComplaintDiscussion(
    id: string,
    discussion: ComplaintDiscussion,
  ) {
    const complaint = this.complaints.find((item) => item.id === id);
    if (!complaint) {
      throw new Error("Complaint not found");
    }

    complaint.discussion.push(discussion);
    complaint.updatedAt = discussion.createdAt;
    this.notify("Complaint discussion updated");
    return complaint;
  }

  createForumThread(payload: ForumThreadInput) {
    const timestamp = new Date().toISOString();
    const thread: ForumThread = {
      id: randomUUID(),
      ...payload,
      createdAt: timestamp,
      lastUpdatedAt: timestamp,
      posts: [],
    };

    const report = moderateContent(payload.description);
    const primaryPost: ForumPost = {
      id: randomUUID(),
      threadId: thread.id,
      authorName: payload.createdBy,
      authorRole: payload.createdByRole,
      content: payload.description,
      createdAt: timestamp,
      upvotes: 0,
      upvotedBy: [],
      moderation: report,
    };

    thread.posts.push(primaryPost);
    this.forumThreads.unshift(thread);

    if (report.flagged) {
      this.pushNotification({
        audience: "moderator",
        category: "hostel",
        title: "Forum post flagged",
        body: `${payload.createdBy} posted content requiring review.`,
      });
    }

    this.notify("Forum thread created");
    return thread;
  }

  addForumReply(payload: ForumReplyInput) {
    const thread = this.forumThreads.find((item) => item.id === payload.threadId);
    if (!thread) {
      throw new Error("Forum thread not found");
    }

    const timestamp = new Date().toISOString();
    const report = moderateContent(payload.message);
    const reply: ForumPost = {
      id: randomUUID(),
      threadId: thread.id,
      authorName: payload.authorName,
      authorRole: payload.authorRole,
      content: payload.message,
      createdAt: timestamp,
      parentId: payload.parentId,
      upvotes: 0,
      upvotedBy: [],
      moderation: report,
    };

    thread.posts.push(reply);
    thread.lastUpdatedAt = timestamp;

    if (report.flagged) {
      this.pushNotification({
        audience: "moderator",
        category: "hostel",
        title: "Forum reply flagged",
        body: `${payload.authorName}'s reply needs moderation.",
      });
    }

    this.notify("Forum reply added");
    return reply;
  }

  togglePostUpvote(postId: string, actor: string) {
    for (const thread of this.forumThreads) {
      const post = thread.posts.find((p) => p.id === postId);
      if (post) {
        if (post.upvotedBy.includes(actor)) {
          post.upvotedBy = post.upvotedBy.filter((name) => name !== actor);
          post.upvotes = Math.max(post.upvotes - 1, 0);
        } else {
          post.upvotedBy.push(actor);
          post.upvotes += 1;
        }
        this.notify("Forum post upvote toggled");
        return post;
      }
    }
    throw new Error("Post not found");
  }

  markPostFlagged(postId: string, flagged: boolean) {
    for (const thread of this.forumThreads) {
      const post = thread.posts.find((p) => p.id === postId);
      if (post) {
        post.flaggedByModerator = flagged;
        this.notify("Forum post moderation updated");
        return post;
      }
    }
    throw new Error("Post not found");
  }

  recordTimetableChange(payload: TimetableChangeInput) {
    const entry = this.timetable.find((item) => item.id === payload.entryId);
    if (!entry) {
      throw new Error("Timetable entry not found");
    }

    const timestamp = new Date().toISOString();
    entry.lastUpdatedAt = timestamp;

    if (payload.changeType === "canceled") {
      entry.isCanceled = true;
    }

    if (payload.changeType === "venue" && payload.metadata?.newLocation) {
      entry.location = payload.metadata.newLocation;
    }

    if (
      payload.changeType === "rescheduled" &&
      payload.metadata?.newStartTime &&
      payload.metadata?.newEndTime
    ) {
      entry.startTime = payload.metadata.newStartTime;
      entry.endTime = payload.metadata.newEndTime;
      entry.isCanceled = false;
    }

    const change: TimetableChange = {
      id: randomUUID(),
      entryId: payload.entryId,
      changeType: payload.changeType,
      message: payload.message,
      effectiveDate: payload.effectiveDate,
      updatedBy: payload.updatedBy,
      updatedByRole: payload.updatedByRole,
      createdAt: timestamp,
      metadata: payload.metadata,
    };

    this.timetableChanges.unshift(change);
    this.pushNotification({
      audience: "students",
      category: "timetable",
      title: "Timetable updated",
      body: `${entry.courseCode} update from ${payload.updatedBy}.`,
    });

    this.notify("Timetable updated");
    return change;
  }
}

interface GlobalStore {
  platformStore?: PlatformStore;
  realtimeEmitter?: EventEmitter;
}

const globalStore = globalThis as GlobalStore;

export const realtimeEmitter =
  globalStore.realtimeEmitter ?? new EventEmitter({ captureRejections: true });
if (!globalStore.realtimeEmitter) {
  globalStore.realtimeEmitter = realtimeEmitter;
}

export const platformStore =
  globalStore.platformStore ?? new PlatformStore(realtimeEmitter);
if (!globalStore.platformStore) {
  globalStore.platformStore = platformStore;
}
