"use server";

import { z } from "zod";
import {
  platformStore,
  type LeaveStatus,
  type MedicineOrderStatus,
  type ComplaintStatus,
  type Role,
} from "@/lib/data-store";
import { randomUUID } from "node:crypto";

export interface ActionResponse<T = undefined> {
  success: boolean;
  message?: string;
  error?: string;
  data?: T;
}

const roleEnum = z.enum([
  "student",
  "teacher",
  "medical",
  "hostelAdmin",
  "moderator",
  "systemAdmin",
]);

const leaveSchema = z.object({
  studentName: z.string().min(2),
  studentId: z.string().min(2),
  contactEmail: z.string().email(),
  reasonCategory: z.enum(["illness", "injury", "mental-health", "other"]),
  reasonDetails: z.string().min(10),
  startDate: z.string(),
  endDate: z.string(),
  documentUrl: z
    .union([z.string().url(), z.string().trim().length(0)])
    .optional()
    .transform((value) => (value ? value.trim() : undefined)),
});

const leaveStatusSchema = z.object({
  leaveId: z.string().uuid(),
  status: z.enum(["pending", "approved", "rejected"]),
  actorName: z.string().min(2),
  actorRole: roleEnum,
  message: z.string().optional(),
});

const medicineOrderSchema = z.object({
  studentName: z.string().min(2),
  studentId: z.string().min(2),
  contactNumber: z.string().min(5),
  items: z
    .array(
      z.object({
        id: z.string().uuid().optional(),
        name: z.string().min(2),
        quantity: z.coerce.number().int().min(1).max(5),
        requiresPrescription: z.coerce.boolean(),
      }),
    )
    .min(1),
  prescriptionUrl: z
    .union([z.string().url(), z.literal("")])
    .optional()
    .transform((value) => (value ? value : undefined)),
  notes: z.string().optional(),
});

const medicineStatusSchema = z.object({
  orderId: z.string().uuid(),
  status: z.enum(["pending", "approved", "ready", "completed", "rejected"]),
  actorName: z.string().min(2),
  actorRole: roleEnum,
  message: z.string().optional(),
});

const complaintSchema = z.object({
  title: z.string().min(4),
  description: z.string().min(10),
  category: z.enum(["electricity", "water", "cleanliness", "mess", "other"]),
  locationHint: z.string().min(3),
  reporterRole: roleEnum,
  reporterName: z.string().min(2),
  isUrgent: z.coerce.boolean(),
});

const complaintStatusSchema = z.object({
  complaintId: z.string().uuid(),
  status: z.enum(["open", "in_progress", "resolved"]),
  actorName: z.string().min(2),
  actorRole: roleEnum,
  message: z.string().optional(),
});

const complaintDiscussionSchema = z.object({
  complaintId: z.string().uuid(),
  authorName: z.string().min(2),
  authorRole: roleEnum,
  message: z.string().min(3),
});

const forumThreadSchema = z.object({
  topic: z.string().min(3),
  description: z.string().min(5),
  tags: z.array(z.string()).default([]),
  createdBy: z.string().min(2),
  createdByRole: roleEnum,
});

const forumReplySchema = z.object({
  threadId: z.string().uuid(),
  message: z.string().min(2),
  authorName: z.string().min(2),
  authorRole: roleEnum,
  parentId: z.string().uuid().optional(),
});

const forumUpvoteSchema = z.object({
  postId: z.string().uuid(),
  actor: z.string().min(2),
});

const forumModerationSchema = z.object({
  postId: z.string().uuid(),
  flagged: z.coerce.boolean(),
  actorRole: roleEnum,
});

const timetableChangeSchema = z.object({
  entryId: z.string().uuid(),
  changeType: z.enum(["canceled", "rescheduled", "venue"]),
  message: z.string().min(5),
  effectiveDate: z.string(),
  updatedBy: z.string().min(2),
  updatedByRole: roleEnum,
  newLocation: z.string().optional(),
  newStartTime: z.string().optional(),
  newEndTime: z.string().optional(),
});

function respond<T>(payload: ActionResponse<T>): ActionResponse<T> {
  return payload;
}

function ensureRole(role: Role, allowed: Role[]) {
  if (!allowed.includes(role)) {
    throw new Error("You do not have permission to perform this action.");
  }
}

export async function submitMedicalLeaveAction(
  prevState: ActionResponse | undefined,
  formData: FormData,
): Promise<ActionResponse> {
  const parsed = leaveSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    const issue = parsed.error.issues.at(0)?.message ?? "Invalid form submission";
    return respond({ success: false, error: issue });
  }

  try {
    platformStore.createLeave({
      ...parsed.data,
      documentUrl: parsed.data.documentUrl || undefined,
    });
    return respond({ success: true, message: "Medical leave submitted" });
  } catch (error) {
    return respond({
      success: false,
      error: error instanceof Error ? error.message : "Unable to create leave",
    });
  }
}

export async function updateMedicalLeaveStatusAction(
  prevState: ActionResponse | undefined,
  formData: FormData,
): Promise<ActionResponse> {
  const parsed = leaveStatusSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return respond({ success: false, error: "Invalid status payload" });
  }

  try {
    ensureRole(parsed.data.actorRole, ["medical", "systemAdmin"]);
    platformStore.updateLeaveStatus(
      parsed.data.leaveId,
      parsed.data.status as LeaveStatus,
      parsed.data.actorName,
      parsed.data.actorRole,
      parsed.data.message,
    );
    return respond({ success: true, message: "Leave status updated" });
  } catch (error) {
    return respond({
      success: false,
      error: error instanceof Error ? error.message : "Unable to update status",
    });
  }
}

export async function createMedicineOrderAction(
  prevState: ActionResponse | undefined,
  formData: FormData,
): Promise<ActionResponse> {
  const payload = Object.fromEntries(formData.entries());

  let items: unknown = [];
  if (typeof payload.items === "string") {
    try {
      items = JSON.parse(payload.items) as unknown;
    } catch (error) {
      return respond({ success: false, error: "Invalid items payload" });
    }
  }

  const parsed = medicineOrderSchema.safeParse({
    ...payload,
    items,
  });

  if (!parsed.success) {
    return respond({ success: false, error: parsed.error.issues.at(0)?.message });
  }

  try {
    platformStore.createMedicineOrder({
      ...parsed.data,
      items: parsed.data.items.map((item) => ({
        ...item,
        id: item.id ?? randomUUID(),
      })),
    });
    return respond({ success: true, message: "Medicine order submitted" });
  } catch (error) {
    return respond({
      success: false,
      error: error instanceof Error ? error.message : "Unable to create order",
    });
  }
}

export async function updateMedicineOrderStatusAction(
  prevState: ActionResponse | undefined,
  formData: FormData,
): Promise<ActionResponse> {
  const parsed = medicineStatusSchema.safeParse(
    Object.fromEntries(formData.entries()),
  );

  if (!parsed.success) {
    return respond({ success: false, error: "Invalid status update" });
  }

  try {
    ensureRole(parsed.data.actorRole, ["medical", "systemAdmin"]);
    platformStore.updateMedicineOrderStatus(
      parsed.data.orderId,
      parsed.data.status as MedicineOrderStatus,
      parsed.data.actorName,
      parsed.data.actorRole,
      parsed.data.message,
    );
    return respond({ success: true, message: "Order status updated" });
  } catch (error) {
    return respond({
      success: false,
      error: error instanceof Error ? error.message : "Unable to update order",
    });
  }
}

export async function submitHostelComplaintAction(
  prevState: ActionResponse | undefined,
  formData: FormData,
): Promise<ActionResponse> {
  const parsed = complaintSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return respond({ success: false, error: "Invalid complaint data" });
  }

  try {
    platformStore.createComplaint(parsed.data);
    return respond({ success: true, message: "Complaint submitted" });
  } catch (error) {
    return respond({
      success: false,
      error: error instanceof Error ? error.message : "Unable to submit complaint",
    });
  }
}

export async function updateComplaintStatusAction(
  prevState: ActionResponse | undefined,
  formData: FormData,
): Promise<ActionResponse> {
  const parsed = complaintStatusSchema.safeParse(
    Object.fromEntries(formData.entries()),
  );

  if (!parsed.success) {
    return respond({ success: false, error: "Invalid complaint status" });
  }

  try {
    ensureRole(parsed.data.actorRole, ["hostelAdmin", "systemAdmin"]);
    platformStore.updateComplaintStatus(
      parsed.data.complaintId,
      parsed.data.status as ComplaintStatus,
      parsed.data.actorName,
      parsed.data.actorRole,
      parsed.data.message,
    );
    return respond({ success: true, message: "Complaint status updated" });
  } catch (error) {
    return respond({
      success: false,
      error: error instanceof Error ? error.message : "Unable to update complaint",
    });
  }
}

export async function addComplaintDiscussionAction(
  prevState: ActionResponse | undefined,
  formData: FormData,
): Promise<ActionResponse> {
  const parsed = complaintDiscussionSchema.safeParse(
    Object.fromEntries(formData.entries()),
  );

  if (!parsed.success) {
    return respond({ success: false, error: "Invalid message" });
  }

  try {
    platformStore.addComplaintDiscussion(parsed.data.complaintId, {
      id: randomUUID(),
      authorName: parsed.data.authorName,
      authorRole: parsed.data.authorRole,
      message: parsed.data.message,
      createdAt: new Date().toISOString(),
    });
    return respond({ success: true, message: "Response added" });
  } catch (error) {
    return respond({
      success: false,
      error: error instanceof Error ? error.message : "Unable to add response",
    });
  }
}

export async function createForumThreadAction(
  prevState: ActionResponse | undefined,
  formData: FormData,
): Promise<ActionResponse> {
  const payload = Object.fromEntries(formData.entries());
  let tags: string[] = [];
  if (typeof payload.tags === "string" && payload.tags.length > 0) {
    tags = payload.tags.split(",").map((tag) => tag.trim()).filter(Boolean);
  }

  const parsed = forumThreadSchema.safeParse({ ...payload, tags });

  if (!parsed.success) {
    return respond({ success: false, error: "Invalid thread data" });
  }

  try {
    platformStore.createForumThread(parsed.data);
    return respond({ success: true, message: "Thread created" });
  } catch (error) {
    return respond({
      success: false,
      error: error instanceof Error ? error.message : "Unable to create thread",
    });
  }
}

export async function addForumReplyAction(
  prevState: ActionResponse | undefined,
  formData: FormData,
): Promise<ActionResponse> {
  const parsed = forumReplySchema.safeParse(Object.fromEntries(formData.entries()));

  if (!parsed.success) {
    return respond({ success: false, error: "Invalid reply data" });
  }

  try {
    platformStore.addForumReply(parsed.data);
    return respond({ success: true, message: "Reply added" });
  } catch (error) {
    return respond({
      success: false,
      error: error instanceof Error ? error.message : "Unable to add reply",
    });
  }
}

export async function toggleForumUpvoteAction(
  input: z.infer<typeof forumUpvoteSchema>,
): Promise<ActionResponse> {
  const parsed = forumUpvoteSchema.safeParse(input);
  if (!parsed.success) {
    return respond({ success: false, error: "Invalid vote request" });
  }

  try {
    platformStore.togglePostUpvote(parsed.data.postId, parsed.data.actor);
    return respond({ success: true });
  } catch (error) {
    return respond({
      success: false,
      error: error instanceof Error ? error.message : "Unable to update vote",
    });
  }
}

export async function markForumPostAction(
  input: z.infer<typeof forumModerationSchema>,
): Promise<ActionResponse> {
  const parsed = forumModerationSchema.safeParse(input);
  if (!parsed.success) {
    return respond({ success: false, error: "Invalid moderation request" });
  }

  try {
    ensureRole(parsed.data.actorRole as Role, ["moderator", "systemAdmin"]);
    platformStore.markPostFlagged(parsed.data.postId, parsed.data.flagged);
    return respond({ success: true, message: "Moderation updated" });
  } catch (error) {
    return respond({
      success: false,
      error: error instanceof Error
        ? error.message
        : "Unable to update moderation",
    });
  }
}

export async function recordTimetableChangeAction(
  prevState: ActionResponse | undefined,
  formData: FormData,
): Promise<ActionResponse> {
  const parsed = timetableChangeSchema.safeParse(
    Object.fromEntries(formData.entries()),
  );

  if (!parsed.success) {
    return respond({ success: false, error: "Invalid timetable update" });
  }

  try {
    ensureRole(parsed.data.updatedByRole, ["teacher", "systemAdmin"]);
    platformStore.recordTimetableChange({
      entryId: parsed.data.entryId,
      changeType: parsed.data.changeType,
      message: parsed.data.message,
      effectiveDate: parsed.data.effectiveDate,
      updatedBy: parsed.data.updatedBy,
      updatedByRole: parsed.data.updatedByRole,
      metadata: {
        newLocation: parsed.data.newLocation,
        newStartTime: parsed.data.newStartTime,
        newEndTime: parsed.data.newEndTime,
      },
    });
    return respond({ success: true, message: "Timetable updated" });
  } catch (error) {
    return respond({
      success: false,
      error: error instanceof Error ? error.message : "Unable to update timetable",
    });
  }
}
