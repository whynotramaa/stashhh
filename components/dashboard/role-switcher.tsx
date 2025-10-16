"use client";

import { useEffect, useMemo, useState } from "react";
import { User2 } from "lucide-react";
import { useRole } from "@/components/providers/role-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { cn } from "@/lib/utils";

const ROLE_LABELS: Record<string, string> = {
  student: "Student",
  teacher: "Teacher / Faculty",
  medical: "Medical Staff",
  hostelAdmin: "Hostel Admin",
  moderator: "Moderator AI",
  systemAdmin: "System Admin",
};

export function RoleSwitcher({ className }: { className?: string }) {
  const { role, setRole, profile, updateProfile } = useRole();
  const [editing, setEditing] = useState(false);
  const [formState, setFormState] = useState({
    name: profile.name,
    email: profile.email ?? "",
    section: profile.section ?? "",
  });

  useEffect(() => {
    setFormState({
      name: profile.name,
      email: profile.email ?? "",
      section: profile.section ?? "",
    });
  }, [profile]);

  const roleOptions = useMemo(
    () =>
      Object.entries(ROLE_LABELS).map(([value, label]) => (
        <option value={value} key={value}>
          {label}
        </option>
      )),
    [],
  );

  const handleProfileSave = () => {
    updateProfile({
      name: formState.name || "Guest",
      email: formState.email || undefined,
      section: formState.section || undefined,
    });
    setEditing(false);
  };

  return (
    <div
      className={cn(
        "flex flex-col gap-3 rounded-3xl bg-white/70 p-4 shadow-sm backdrop-blur dark:bg-[rgb(var(--surface-muted))]",
        className,
      )}
    >
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[rgb(var(--surface-elevated))] text-[rgb(var(--accent))]">
          <User2 className="h-5 w-5" />
        </div>
        <div className="flex flex-1 flex-col">
          <span className="text-xs uppercase tracking-wide text-muted">Active role</span>
          <Select
            value={role}
            onChange={(event) => setRole(event.target.value as typeof role)}
            className="mt-1 bg-white/90"
          >
            {roleOptions}
          </Select>
        </div>
      </div>
      <div className="space-y-2 text-sm">
        <div className="flex items-center justify-between">
          <span className="font-medium text-slate-700 dark:text-slate-100">
            {profile.name}
          </span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setEditing((prev) => !prev)}
            className="text-xs"
          >
            {editing ? "Cancel" : "Edit"}
          </Button>
        </div>
        {profile.email && (
          <p className="text-xs text-muted">{profile.email}</p>
        )}
        {profile.section && (
          <p className="text-xs text-muted">Section: {profile.section}</p>
        )}
      </div>
      {editing && (
        <div className="space-y-3 rounded-2xl border border-dashed border-[rgb(var(--border))] p-3">
          <div className="space-y-1">
            <Label htmlFor="profile-name">Display name</Label>
            <Input
              id="profile-name"
              value={formState.name}
              onChange={(event) =>
                setFormState((prev) => ({ ...prev, name: event.target.value }))
              }
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="profile-email">Email</Label>
            <Input
              id="profile-email"
              type="email"
              value={formState.email}
              onChange={(event) =>
                setFormState((prev) => ({ ...prev, email: event.target.value }))
              }
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="profile-section">Section / Hostel</Label>
            <Input
              id="profile-section"
              value={formState.section}
              onChange={(event) =>
                setFormState((prev) => ({ ...prev, section: event.target.value }))
              }
            />
          </div>
          <Button onClick={handleProfileSave} className="w-full">
            Save profile
          </Button>
        </div>
      )}
    </div>
  );
}
