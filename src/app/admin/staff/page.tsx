"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Trash2,
  UserPlus,
} from "lucide-react";
import type { Profile, StaffInvite, StaffPermissions } from "@/types/database";
import { useAuth } from "@/components/providers/AuthProvider";
import { AccessDenied } from "@/components/admin/AccessDenied";

const PERM_LABELS: { key: keyof StaffPermissions; label: string }[] = [
  { key: "can_manage_complaints", label: "Manage Complaints" },
  { key: "can_manage_products", label: "Manage Products" },
  { key: "can_moderate_reviews", label: "Manage Reviews" },
];

export default function AdminStaffPage() {
  const { profile } = useAuth();
  const isSuperAdmin = profile?.role === "super_admin";

  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [invites, setInvites] = useState<StaffInvite[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Add staff form
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [fullName, setFullName] = useState("");
  const [perms, setPerms] = useState<StaffPermissions>({
    can_manage_complaints: true,
    can_manage_products: false,
    can_moderate_reviews: false,
  });
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    if (!isSuperAdmin) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/admin/staff", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed loading team.");
      setProfiles(data.profiles ?? []);
      setInvites(data.invites ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load staff.");
    } finally {
      setLoading(false);
    }
  }, [isSuperAdmin]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (profile && !isSuperAdmin) {
    return (
      <AccessDenied
        title="Super Admin Only"
        message="Staff management and permission assignment are restricted exclusively to Super Admins."
      />
    );
  }

  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/staff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          phone: phone.trim(),
          full_name: fullName.trim(),
          permissions: perms,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not add staff.");

      setNotice(data.message || "Staff member added.");
      setEmail("");
      setPhone("");
      setFullName("");
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Add staff failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const toggleStaffPermission = async (
    member: Profile,
    key: keyof StaffPermissions
  ) => {
    if (member.role === "super_admin") return;
    const nextPerms: StaffPermissions = {
      ...member.permissions,
      [key]: !member.permissions?.[key],
    };

    setProfiles((prev) =>
      prev.map((p) =>
        p.id === member.id ? { ...p, permissions: nextPerms } : p
      )
    );

    const res = await fetch(`/api/admin/staff/${member.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ permissions: nextPerms }),
    });
    if (!res.ok) {
      loadData();
    }
  };

  const handleDemote = async (member: Profile) => {
    if (
      !window.confirm(
        `Remove staff privileges for ${member.full_name || member.email || member.phone}?`
      )
    )
      return;
    const res = await fetch(`/api/admin/staff/${member.id}?type=profile`, {
      method: "DELETE",
    });
    if (res.ok) loadData();
  };

  const handleDeleteInvite = async (inviteId: string) => {
    const res = await fetch(`/api/admin/staff/${inviteId}?type=invite`, {
      method: "DELETE",
    });
    if (res.ok) {
      setInvites((prev) => prev.filter((i) => i.id !== inviteId));
    }
  };

  const teamMembers = profiles.filter(
    (p) => p.role === "super_admin" || p.role === "staff"
  );

  return (
    <div className="space-y-8">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#9f5236]">
          Role-Based Access Control
        </p>
        <h1 className="font-display mt-1 text-4xl font-semibold text-[#1a1917]">
          Staff Manager
        </h1>
        <p className="mt-1 text-sm text-[#6e6a63]">
          Add staff by email or phone and toggle individual module permissions. Staff cannot access Payment Settings or Staff Management.
        </p>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="h-4 w-4" /> {error}
        </div>
      )}
      {notice && (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <CheckCircle2 className="h-4 w-4" /> {notice}
        </div>
      )}

      {/* Add Staff Form */}
      <form
        onSubmit={handleAddStaff}
        className="rounded-3xl border border-[#e6e0d6] bg-white p-6 space-y-5"
      >
        <div className="flex items-center gap-2 border-b border-[#f1ece4] pb-3">
          <UserPlus className="h-5 w-5 text-[#9f5236]" />
          <h2 className="font-display text-2xl font-semibold text-[#1a1917]">
            Add or Invite Staff Member
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-semibold">Full Name</label>
            <input
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Neha Kapoor"
              className="w-full rounded-xl border border-[#dfd8cc] px-4 py-2.5 text-sm focus:border-[#9f5236] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">
              Email Address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="staff@example.com"
              className="w-full rounded-xl border border-[#dfd8cc] px-4 py-2.5 text-sm focus:border-[#9f5236] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">
              Phone Number (with +91)
            </label>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+919876543210"
              className="w-full rounded-xl border border-[#dfd8cc] px-4 py-2.5 text-sm focus:border-[#9f5236] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <p className="mb-2 text-xs font-semibold text-[#1a1917]">
            Allowed Modules
          </p>
          <div className="flex flex-wrap gap-4">
            {PERM_LABELS.map(({ key, label }) => (
              <label
                key={key}
                className="flex cursor-pointer items-center gap-2 rounded-xl border border-[#e6e0d6] bg-[#faf8f5] px-3.5 py-2 text-xs font-medium text-[#1a1917]"
              >
                <input
                  type="checkbox"
                  checked={perms[key]}
                  onChange={() =>
                    setPerms((prev) => ({ ...prev, [key]: !prev[key] }))
                  }
                  className="h-4 w-4 accent-[#9f5236]"
                />
                {label}
              </label>
            ))}
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-full bg-[#1a1917] px-7 py-2.5 text-xs font-semibold text-white hover:bg-[#9f5236] disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            Grant Staff Access
          </button>
        </div>
      </form>

      {/* Active Team */}
      <section className="overflow-hidden rounded-3xl border border-[#e6e0d6] bg-white">
        <div className="border-b border-[#f1ece4] px-6 py-4">
          <h2 className="font-display text-2xl font-semibold text-[#1a1917]">
            Active Team ({teamMembers.length})
          </h2>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-12 text-sm text-[#6e6a63]">
            <Loader2 className="h-5 w-5 animate-spin" /> Loading team...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#faf8f5] uppercase tracking-wider text-[#6e6a63]">
                <tr>
                  <th className="px-6 py-3">Member</th>
                  <th className="px-6 py-3">Role</th>
                  <th className="px-6 py-3">Permissions</th>
                  <th className="px-6 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f1ece4]">
                {teamMembers.map((m) => (
                  <tr key={m.id}>
                    <td className="px-6 py-4">
                      <p className="font-semibold text-[#1a1917]">
                        {m.full_name || "Unnamed"}
                      </p>
                      <p className="text-[11px] text-[#6e6a63]">
                        {m.email || m.phone}
                      </p>
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={
                          m.role === "super_admin"
                            ? "rounded-full bg-[#9f5236]/15 px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#9f5236]"
                            : "rounded-full bg-[#efeae1] px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#4f4b45]"
                        }
                      >
                        {m.role.replace("_", " ")}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      {m.role === "super_admin" ? (
                        <span className="text-[11px] font-medium text-[#1e6b52]">
                          Full Unchecked Access
                        </span>
                      ) : (
                        <div className="flex flex-wrap gap-3">
                          {PERM_LABELS.map(({ key, label }) => (
                            <label
                              key={key}
                              className="flex cursor-pointer items-center gap-1.5 text-[11px] font-medium"
                            >
                              <input
                                type="checkbox"
                                checked={Boolean(m.permissions?.[key])}
                                onChange={() => toggleStaffPermission(m, key)}
                                className="h-3.5 w-3.5 accent-[#1e6b52]"
                              />
                              {label}
                            </label>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right">
                      {m.role !== "super_admin" && (
                        <button
                          type="button"
                          onClick={() => handleDemote(m)}
                          className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
                        >
                          Revoke
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Pending Invites */}
      {invites.length > 0 && (
        <section className="overflow-hidden rounded-3xl border border-[#e6e0d6] bg-white">
          <div className="border-b border-[#f1ece4] px-6 py-4">
            <h2 className="font-display text-2xl font-semibold text-[#1a1917]">
              Pending Staff Invites ({invites.length})
            </h2>
          </div>
          <div className="divide-y divide-[#f1ece4]">
            {invites.map((inv) => (
              <div
                key={inv.id}
                className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 text-xs"
              >
                <div>
                  <p className="font-semibold text-[#1a1917]">
                    {inv.full_name || inv.email || inv.phone}
                  </p>
                  <p className="text-[11px] text-[#6e6a63]">
                    {[inv.email, inv.phone].filter(Boolean).join(" • ")} — Auto-applied on first signup
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteInvite(inv.id)}
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Cancel Invite
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
