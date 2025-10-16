"use client";

import { useActionState, useMemo, useState, useTransition } from "react";
import {
  Stethoscope,
  Pill,
  ClipboardList,
  Check,
  X,
  Loader2,
  Plus,
} from "lucide-react";
import {
  submitMedicalLeaveAction,
  updateMedicalLeaveStatusAction,
  createMedicineOrderAction,
  updateMedicineOrderStatusAction,
} from "@/app/actions";
import { usePlatformData } from "@/components/providers/data-provider";
import { useRole } from "@/components/providers/role-provider";
import {
  type LeaveRequest,
  type MedicineOrder,
  type Role,
} from "@/lib/data-store";
import { formatDate, formatDateTime } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Table, TBody, TD, THead, TRow, TCell } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import type { ActionResponse } from "@/app/actions";

const reasonLabels: Record<string, string> = {
  illness: "Illness",
  injury: "Injury",
  "mental-health": "Mental Health",
  other: "Other",
};

const orderStatusTone: Record<string, { label: string; variant: "default" | "accent" | "outline" | "success" | "warning" | "destructive" }> = {
  pending: { label: "Pending", variant: "warning" },
  approved: { label: "Approved", variant: "accent" },
  ready: { label: "Ready", variant: "success" },
  completed: { label: "Completed", variant: "default" },
  rejected: { label: "Rejected", variant: "destructive" },
};

const leaveStatusTone: Record<string, { label: string; variant: "default" | "accent" | "outline" | "success" | "warning" | "destructive" }> = {
  pending: { label: "Pending", variant: "warning" },
  approved: { label: "Approved", variant: "success" },
  rejected: { label: "Rejected", variant: "destructive" },
};

interface MedicineItemDraft {
  id: string;
  name: string;
  quantity: number;
  requiresPrescription: boolean;
}

export function MedicalCenter({ mode }: { mode: "student" | "staff" }) {
  const { data } = usePlatformData();
  const { profile, role } = useRole();
  const [leaveState, leaveAction] = useActionState<ActionResponse | undefined, FormData>(
    submitMedicalLeaveAction,
    undefined,
  );
  const [orderState, orderAction] = useActionState<ActionResponse | undefined, FormData>(
    createMedicineOrderAction,
    undefined,
  );

  const [items, setItems] = useState<MedicineItemDraft[]>([
    {
      id: crypto.randomUUID(),
      name: "Paracetamol 500mg",
      quantity: 1,
      requiresPrescription: false,
    },
  ]);
  const [medicineProcessingId, setMedicineProcessingId] = useState<string | null>(null);
  const [leaveProcessingId, setLeaveProcessingId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const myLeaves = useMemo(() => {
    const base = data.leaves.filter((leave) =>
      leave.studentName.toLowerCase().includes(profile.name.toLowerCase()),
    );
    return base.length > 0 ? base : data.leaves.slice(0, 3);
  }, [data.leaves, profile.name]);

  const myOrders = useMemo(() => {
    const base = data.medicineOrders.filter((order) =>
      order.studentName.toLowerCase().includes(profile.name.toLowerCase()),
    );
    return base.length > 0 ? base : data.medicineOrders.slice(0, 3);
  }, [data.medicineOrders, profile.name]);

  const pendingLeaves = data.leaves.filter((leave) => leave.status === "pending");
  const pendingOrders = data.medicineOrders.filter((order) => order.status === "pending");

  const staffName = profile.name || "Medical Staff";

  const renderTimeline = (entries: LeaveRequest["statusHistory"]) => (
    <ul className="space-y-2 text-xs">
      {entries
        .slice()
        .reverse()
        .map((history) => (
          <li
            key={history.id}
            className="rounded-xl bg-[rgb(var(--surface-muted))] p-3 text-[11px] text-slate-600 dark:bg-[rgb(var(--surface-elevated))] dark:text-slate-200"
          >
            <div className="flex items-center justify-between">
              <span className="font-medium text-slate-700 dark:text-slate-100">
                {history.status}
              </span>
              <span>{formatDateTime(history.at)}</span>
            </div>
            {history.message && <p className="mt-1 text-xs">{history.message}</p>}
          </li>
        ))}
    </ul>
  );

  const handleLeaveStatus = (
    leave: LeaveRequest,
    status: "approved" | "rejected",
  ) => {
    const formData = new FormData();
    formData.set("leaveId", leave.id);
    formData.set("status", status);
    formData.set("actorName", staffName);
    formData.set("actorRole", role);
    if (status === "rejected") {
      formData.set("message", "Please visit the medical center for clarification.");
    }

    setLeaveProcessingId(leave.id);
    startTransition(async () => {
      await updateMedicalLeaveStatusAction(undefined, formData);
      setLeaveProcessingId(null);
    });
  };

  const handleOrderStatus = (
    order: MedicineOrder,
    status: "approved" | "ready" | "completed" | "rejected",
  ) => {
    const formData = new FormData();
    formData.set("orderId", order.id);
    formData.set("status", status);
    formData.set("actorName", staffName);
    formData.set("actorRole", role);
    if (status === "rejected") {
      formData.set("message", "Prescription needed.");
    }

    setMedicineProcessingId(order.id);
    startTransition(async () => {
      await updateMedicineOrderStatusAction(undefined, formData);
      setMedicineProcessingId(null);
    });
  };

  const addItemRow = () => {
    setItems((current) => [
      ...current,
      {
        id: crypto.randomUUID(),
        name: "",
        quantity: 1,
        requiresPrescription: false,
      },
    ]);
  };

  const removeItemRow = (id: string) => {
    setItems((current) => (current.length > 1 ? current.filter((item) => item.id !== id) : current));
  };

  const serializedItems = JSON.stringify(
    items.map((item) => ({
      ...item,
      requiresPrescription: Boolean(item.requiresPrescription),
    })),
  );

  return (
    <section className="space-y-8">
      <header className="flex flex-col gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[rgb(var(--accent))]/10 text-[rgb(var(--accent))]">
            <Stethoscope className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-xl font-semibold">Medical Center</h2>
            <p className="text-sm text-muted">
              {mode === "student"
                ? "Submit medical leaves, order medicines, and track approvals."
                : "Manage incoming leave requests and medicine orders in real time."}
            </p>
          </div>
        </div>
      </header>

      {mode === "student" ? (
        <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <Card className="lg:col-span-1">
            <CardHeader>
              <CardTitle>Medical leave application</CardTitle>
              <CardDescription>
                Your request reaches campus medical staff instantly for action.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form action={leaveAction} className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label htmlFor="studentName">Student name</Label>
                    <Input
                      id="studentName"
                      name="studentName"
                      defaultValue={profile.name}
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="studentId">Student ID</Label>
                    <Input id="studentId" name="studentId" placeholder="STU1234" required />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="contactEmail">Contact email</Label>
                    <Input
                      id="contactEmail"
                      name="contactEmail"
                      type="email"
                      placeholder="you@campus.edu"
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="reasonCategory">Reason category</Label>
                    <Select id="reasonCategory" name="reasonCategory" defaultValue="illness">
                      {Object.entries(reasonLabels).map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </Select>
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label htmlFor="startDate">Start date</Label>
                    <Input id="startDate" name="startDate" type="date" required />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="endDate">End date</Label>
                    <Input id="endDate" name="endDate" type="date" required />
                  </div>
                </div>
                <div className="space-y-1">
                  <Label htmlFor="reasonDetails">Describe symptoms / doctor advice</Label>
                  <Textarea
                    id="reasonDetails"
                    name="reasonDetails"
                    placeholder="Share any diagnosis, doctor notes or medication prescribed."
                    required
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="documentUrl">Doctor note (drive link)</Label>
                  <Input
                    id="documentUrl"
                    name="documentUrl"
                    type="url"
                    placeholder="https://"
                  />
                </div>
                <Button type="submit" className="w-full">
                  Submit leave request
                </Button>
                {leaveState?.error && (
                  <p className="text-sm text-red-500">{leaveState.error}</p>
                )}
                {leaveState?.success && (
                  <p className="text-sm text-emerald-600">{leaveState.message}</p>
                )}
              </form>
            </CardContent>
          </Card>

          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Recent submissions</CardTitle>
                <CardDescription>Latest updates for your medical requests.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {myLeaves.map((leave) => (
                  <div
                    key={leave.id}
                    className="rounded-2xl border border-[rgb(var(--border))] p-4 shadow-sm"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-semibold">{leave.reasonDetails.slice(0, 60)}...</p>
                        <p className="text-xs text-muted">
                          {formatDate(leave.startDate)} → {formatDate(leave.endDate)}
                        </p>
                      </div>
                      <Badge variant={leaveStatusTone[leave.status].variant}>
                        {leaveStatusTone[leave.status].label}
                      </Badge>
                    </div>
                    <div className="mt-3 space-y-1 text-xs text-muted">
                      <p>
                        Last update {formatDateTime(leave.updatedAt)} by {
                          leave.statusHistory.at(-1)?.actor
                        }
                      </p>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Medicine orders</CardTitle>
                <CardDescription>Track progress and pickup readiness.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {myOrders.map((order) => (
                  <div
                    key={order.id}
                    className="rounded-2xl border border-[rgb(var(--border))] p-4 shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold">{order.items[0]?.name}</p>
                        <p className="text-xs text-muted">
                          {order.items.map((item) => `${item.name} × ${item.quantity}`).join(", ")}
                        </p>
                      </div>
                      <Badge variant={orderStatusTone[order.status].variant}>
                        {orderStatusTone[order.status].label}
                      </Badge>
                    </div>
                    <div className="mt-3 space-y-1 text-xs text-muted">
                      <p>Last activity {formatDateTime(order.updatedAt)}</p>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Pending leave approvals</CardTitle>
                  <CardDescription>
                    Review and act on leave submissions waiting for attention.
                  </CardDescription>
                </div>
                <ClipboardList className="h-6 w-6 text-[rgb(var(--accent))]" />
              </div>
            </CardHeader>
            <CardContent>
              {pendingLeaves.length === 0 ? (
                <p className="text-sm text-muted">No pending leave requests 🎉</p>
              ) : (
                <Table>
                  <THead>
                    <TRow className="bg-transparent shadow-none">
                      <TCell>Name</TCell>
                      <TCell>Dates</TCell>
                      <TCell>Reason</TCell>
                      <TCell className="text-right">Actions</TCell>
                    </TRow>
                  </THead>
                  <TBody>
                    {pendingLeaves.map((leave) => (
                      <TRow key={leave.id}>
                        <TD className="font-medium">
                          <div>{leave.studentName}</div>
                          <div className="text-xs text-muted">{leave.studentId}</div>
                        </TD>
                        <TD className="text-xs">
                          {formatDate(leave.startDate)} → {formatDate(leave.endDate)}
                        </TD>
                        <TD className="text-xs capitalize">
                          {reasonLabels[leave.reasonCategory]}
                        </TD>
                        <TD className="flex items-center justify-end gap-2 text-xs">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleLeaveStatus(leave, "rejected")}
                            disabled={isPending && leaveProcessingId === leave.id}
                          >
                            {isPending && leaveProcessingId === leave.id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <X className="h-3.5 w-3.5" />
                            )}
                            Reject
                          </Button>
                          <Button
                            size="sm"
                            onClick={() => handleLeaveStatus(leave, "approved")}
                            disabled={isPending && leaveProcessingId === leave.id}
                          >
                            {isPending && leaveProcessingId === leave.id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Check className="h-3.5 w-3.5" />
                            )}
                            Approve
                          </Button>
                        </TD>
                      </TRow>
                    ))}
                  </TBody>
                </Table>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Order processing queue</CardTitle>
                  <CardDescription>
                    Verify prescriptions, approve orders and mark pickups.
                  </CardDescription>
                </div>
                <Pill className="h-6 w-6 text-[rgb(var(--accent))]" />
              </div>
            </CardHeader>
            <CardContent>
              {pendingOrders.length === 0 ? (
                <p className="text-sm text-muted">No pending medicine orders.</p>
              ) : (
                <Table>
                  <THead>
                    <TRow className="bg-transparent shadow-none">
                      <TCell>Student</TCell>
                      <TCell>Items</TCell>
                      <TCell>Status</TCell>
                      <TCell className="text-right">Action</TCell>
                    </TRow>
                  </THead>
                  <TBody>
                    {pendingOrders.map((order) => (
                      <TRow key={order.id}>
                        <TD className="font-medium">
                          <div>{order.studentName}</div>
                          <div className="text-xs text-muted">{order.contactNumber}</div>
                        </TD>
                        <TD className="text-xs">
                          {order.items.map((item) => `${item.name} (${item.quantity})`).join(", ")}
                        </TD>
                        <TD>
                          <Badge variant={orderStatusTone[order.status].variant}>
                            {orderStatusTone[order.status].label}
                          </Badge>
                        </TD>
                        <TD className="flex items-center justify-end gap-2 text-xs">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleOrderStatus(order, "rejected")}
                            disabled={isPending && medicineProcessingId === order.id}
                          >
                            {isPending && medicineProcessingId === order.id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <X className="h-3.5 w-3.5" />
                            )}
                            Reject
                          </Button>
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => handleOrderStatus(order, "approved")}
                            disabled={isPending && medicineProcessingId === order.id}
                          >
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            onClick={() => handleOrderStatus(order, "ready")}
                            disabled={isPending && medicineProcessingId === order.id}
                          >
                            {isPending && medicineProcessingId === order.id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Check className="h-3.5 w-3.5" />
                            )}
                            Ready
                          </Button>
                        </TD>
                      </TRow>
                    ))}
                  </TBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Order medicines (students)</CardTitle>
          <CardDescription>
            Add medicines, specify quantities and upload prescription links if needed.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form action={orderAction} className="space-y-4">
            <input type="hidden" name="items" value={serializedItems} />
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1">
                <Label htmlFor="order-student-name">Full name</Label>
                <Input
                  id="order-student-name"
                  name="studentName"
                  defaultValue={profile.name}
                  required
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="order-student-id">Student ID</Label>
                <Input id="order-student-id" name="studentId" placeholder="STU1234" required />
              </div>
              <div className="space-y-1">
                <Label htmlFor="contactNumber">Contact number</Label>
                <Input
                  id="contactNumber"
                  name="contactNumber"
                  placeholder="+91-"
                  required
                />
              </div>
            </div>

            <div className="space-y-3">
              <Label className="text-sm font-semibold">Medicine items</Label>
              {items.map((item, index) => (
                <div
                  key={item.id}
                  className="grid gap-3 rounded-2xl border border-[rgb(var(--border))] p-3 sm:grid-cols-[2fr_1fr_1fr_auto]"
                >
                  <Input
                    placeholder="Medicine name"
                    value={item.name}
                    onChange={(event) =>
                      setItems((current) =>
                        current.map((entry) =>
                          entry.id === item.id
                            ? { ...entry, name: event.target.value }
                            : entry,
                        ),
                      )
                    }
                    required
                  />
                  <Input
                    type="number"
                    min={1}
                    max={5}
                    value={item.quantity}
                    onChange={(event) =>
                      setItems((current) =>
                        current.map((entry) =>
                          entry.id === item.id
                            ? { ...entry, quantity: Number(event.target.value) }
                            : entry,
                        ),
                      )
                    }
                    required
                  />
                  <Select
                    value={item.requiresPrescription ? "yes" : "no"}
                    onChange={(event) =>
                      setItems((current) =>
                        current.map((entry) =>
                          entry.id === item.id
                            ? { ...entry, requiresPrescription: event.target.value === "yes" }
                            : entry,
                        ),
                      )
                    }
                  >
                    <option value="no">OTC</option>
                    <option value="yes">Needs prescription</option>
                  </Select>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => removeItemRow(item.id)}
                    disabled={items.length === 1}
                    aria-label="Remove item"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ))}
              <Button type="button" variant="outline" onClick={addItemRow} className="w-full">
                <Plus className="mr-2 h-4 w-4" /> Add another medicine
              </Button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="prescriptionUrl">Prescription URL (optional)</Label>
                <Input id="prescriptionUrl" name="prescriptionUrl" type="url" placeholder="https://" />
              </div>
              <div className="space-y-1">
                <Label htmlFor="notes">Special notes</Label>
                <Input id="notes" name="notes" placeholder="Delivery or pickup preference" />
              </div>
            </div>
            <Button type="submit" className="w-full">
              Submit medicine order
            </Button>
            {orderState?.error && <p className="text-sm text-red-500">{orderState.error}</p>}
            {orderState?.success && (
              <p className="text-sm text-emerald-600">{orderState.message}</p>
            )}
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Audit timeline</CardTitle>
          <CardDescription>
            Transparent log of actions performed on medical requests and orders.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          {data.leaves.slice(0, 4).map((leave) => (
            <div
              key={leave.id}
              className="rounded-2xl border border-[rgb(var(--border))] p-4 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold">{leave.studentName}</p>
                  <p className="text-xs text-muted">Leave request</p>
                </div>
                <Badge variant={leaveStatusTone[leave.status].variant}>
                  {leaveStatusTone[leave.status].label}
                </Badge>
              </div>
              <div className="mt-3 space-y-2 text-xs text-muted">
                {renderTimeline(leave.statusHistory)}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </section>
  );
}
