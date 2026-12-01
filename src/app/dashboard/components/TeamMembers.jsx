"use client";
import React, { useMemo, useState } from "react";
import { Avatar, Button, Modal } from "@heroui/react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Plus, Trash2, X } from "lucide-react";
import { toast } from "react-toastify";

const ROLE_BADGE_CLASSES = {
  owner:
    "bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300",
  admin: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
  member: "bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300",
};

const STATE_BADGE_CLASSES = {
  invited:
    "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
  accepted:
    "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300",
};

const TeamMembers = ({ projects = [], session }) => {
  const userId = session?.user?._id;
  const queryClient = useQueryClient();

  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("member");
  const [submitting, setSubmitting] = useState(false);

  const activeProjectId = useMemo(() => {
    if (
      selectedProjectId &&
      projects.some((p) => String(p._id) === selectedProjectId)
    ) {
      return selectedProjectId;
    }
    return projects.length > 0 ? String(projects[0]._id) : "";
  }, [projects, selectedProjectId]);

  const { data: members = [], isLoading: membersLoading } = useQuery({
    queryKey: ["projectMembers", activeProjectId],
    enabled: !!userId && !!activeProjectId,
    queryFn: async () => {
      const response = await fetch(
        `/api/projectMembers?projectId=${encodeURIComponent(activeProjectId)}`,
      );
      if (!response.ok) {
        return [];
      }
      return response.json();
    },
  });

  const { data: invitations = [] } = useQuery({
    queryKey: ["projectInvitations", userId],
    enabled: !!userId,
    queryFn: async () => {
      const response = await fetch("/api/projectMembers");
      if (!response.ok) {
        return [];
      }
      return response.json();
    },
  });

  const currentMember = members.find((m) => m.userId === userId);
  const activeProject = projects.find((p) => String(p._id) === activeProjectId);
  const canManage =
    activeProject?.ownerId === userId ||
    (currentMember?.state === "accepted" &&
      (currentMember?.role === "owner" || currentMember?.role === "admin"));

  const invalidateMemberQueries = async () => {
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: ["projectMembers", activeProjectId],
      }),
      queryClient.invalidateQueries({
        queryKey: ["projectInvitations", userId],
      }),
      queryClient.invalidateQueries({ queryKey: ["project", userId] }),
    ]);
  };

  const handleInviteSubmit = async (e) => {
    e.preventDefault();
    if (!activeProjectId || !email.trim()) return;

    setSubmitting(true);
    try {
      const response = await fetch("/api/projectMembers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: activeProjectId,
          email: email.trim(),
          role,
          state: "invited",
        }),
      });
      const data = await response.json();

      if (!response.ok) {
        toast.error(data?.error || "Failed to invite member");
        return;
      }

      toast.success("Member invited");
      setEmail("");
      setRole("member");
      setIsInviteOpen(false);
      await invalidateMemberQueries();
    } catch {
      toast.error("Failed to invite member");
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateMember = async (memberId, payload) => {
    try {
      const response = await fetch("/api/projectMembers", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ memberId, ...payload }),
      });
      const data = await response.json();

      if (!response.ok) {
        toast.error(data?.error || "Failed to update member");
        return;
      }

      toast.success(
        payload.state === "accepted" ? "Invitation accepted" : "Member updated",
      );
      await invalidateMemberQueries();
    } catch {
      toast.error("Failed to update member");
    }
  };

  const handleRemoveMember = async (memberId, isDecline = false) => {
    try {
      const response = await fetch(
        `/api/projectMembers?memberId=${encodeURIComponent(memberId)}`,
        { method: "DELETE" },
      );
      const data = await response.json();

      if (!response.ok) {
        toast.error(data?.error || "Failed to remove member");
        return;
      }

      toast.success(isDecline ? "Invitation declined" : "Member removed");
      await invalidateMemberQueries();
    } catch {
      toast.error("Failed to remove member");
    }
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl p-5 shadow-sm border border-gray-200 dark:border-gray-700 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-gray-600 dark:text-gray-400">
          Team Members
        </h3>
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
            {members.length} {members.length === 1 ? "Member" : "Members"}
          </span>
          {canManage && activeProjectId && (
            <Button
              isIconOnly
              size="sm"
              variant="light"
              aria-label="Invite project member"
              onPress={() => setIsInviteOpen(true)}
              className="text-violet-600 dark:text-violet-400"
            >
              <Plus size={16} />
            </Button>
          )}
        </div>
      </div>

      {projects.length > 0 ? (
        <select
          aria-label="Select project"
          value={activeProjectId}
          onChange={(e) => setSelectedProjectId(e.target.value)}
          className="w-full px-3 py-2 text-xs rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-violet-500"
        >
          {projects.map((proj) => (
            <option key={proj._id} value={String(proj._id)}>
              {proj.name || proj.title || "Untitled Project"}
            </option>
          ))}
        </select>
      ) : (
        <p className="text-xs text-gray-500 dark:text-gray-400">
          Create a task/project to manage team members.
        </p>
      )}

      {activeProjectId && (
        <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
          {membersLoading ? (
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Loading members...
            </p>
          ) : members.length === 0 ? (
            <p className="text-xs text-gray-500 dark:text-gray-400">
              No members yet.
            </p>
          ) : (
            members.map((member) => {
              const displayName =
                member.user?.name || member.user?.email || "User";
              const initial = displayName.charAt(0).toUpperCase();

              return (
                <div
                  key={member._id}
                  className="flex items-center justify-between gap-2 p-2 rounded-lg bg-gray-50 dark:bg-gray-900/60"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Avatar size="sm" aria-label={displayName}>
                      {member.user?.photoURL && (
                        <Avatar.Image
                          alt={displayName}
                          src={member.user.photoURL}
                        />
                      )}
                      <Avatar.Fallback>{initial}</Avatar.Fallback>
                    </Avatar>
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-gray-800 dark:text-gray-200 truncate">
                        {displayName}
                      </p>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span
                          className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${ROLE_BADGE_CLASSES[member.role] || ROLE_BADGE_CLASSES.member}`}
                        >
                          {member.role}
                        </span>
                        <span
                          className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${STATE_BADGE_CLASSES[member.state] || STATE_BADGE_CLASSES.invited}`}
                        >
                          {member.state}
                        </span>
                      </div>
                    </div>
                  </div>

                  {canManage && member.role !== "owner" && (
                    <div className="flex items-center gap-1 shrink-0">
                      <select
                        aria-label={`Change role for ${displayName}`}
                        value={member.role}
                        onChange={(e) =>
                          handleUpdateMember(member._id, {
                            role: e.target.value,
                          })
                        }
                        className="text-[11px] px-1.5 py-1 rounded border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200"
                      >
                        <option value="member">member</option>
                        <option value="admin">admin</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => handleRemoveMember(member._id)}
                        aria-label={`Remove ${displayName}`}
                        className="p-1 text-gray-400 hover:text-red-500 transition-colors"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {invitations.length > 0 && (
        <div className="pt-3 border-t border-gray-200 dark:border-gray-700 space-y-2">
          <h4 className="text-xs font-semibold text-gray-600 dark:text-gray-400">
            Pending Invitations ({invitations.length})
          </h4>
          {invitations.map((inv) => (
            <div
              key={inv._id}
              className="flex items-center justify-between gap-2 p-2 rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-200/70 dark:border-amber-800/40"
            >
              <div className="min-w-0">
                <p className="text-xs font-medium text-gray-800 dark:text-gray-200 truncate">
                  {inv.projectTitle || "Project"}
                </p>
                <p className="text-[10px] text-gray-500 dark:text-gray-400">
                  Role: {inv.role}
                </p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    handleUpdateMember(inv._id, { state: "accepted" })
                  }
                  aria-label="Accept invitation"
                  className="p-1.5 rounded bg-emerald-500 hover:bg-emerald-600 text-white transition-colors"
                >
                  <Check size={12} />
                </button>
                <button
                  type="button"
                  onClick={() => handleRemoveMember(inv._id, true)}
                  aria-label="Decline invitation"
                  className="p-1.5 rounded bg-gray-200 hover:bg-red-500 hover:text-white dark:bg-gray-700 text-gray-600 dark:text-gray-300 transition-colors"
                >
                  <X size={12} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal isOpen={isInviteOpen} onOpenChange={setIsInviteOpen}>
        <Modal.Backdrop>
          <Modal.Container size="sm">
            <Modal.Dialog aria-label="Invite project member">
              <Modal.CloseTrigger />
              <Modal.Header className="border-b border-gray-200 dark:border-gray-700">
                Invite Team Member
              </Modal.Header>
              <Modal.Body className="p-4">
                <form onSubmit={handleInviteSubmit} className="space-y-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
                      User Email
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="colleague@example.com"
                      className="px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
                      Role
                    </label>
                    <select
                      value={role}
                      onChange={(e) => setRole(e.target.value)}
                      className="px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500"
                    >
                      <option value="member">Member</option>
                      <option value="admin">Admin</option>
                    </select>
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setIsInviteOpen(false)}
                      className="px-4 py-2 text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="px-4 py-2 text-xs font-medium bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white rounded-lg"
                    >
                      {submitting ? "Inviting..." : "Send Invite"}
                    </button>
                  </div>
                </form>
              </Modal.Body>
            </Modal.Dialog>
          </Modal.Container>
        </Modal.Backdrop>
      </Modal>
    </div>
  );
};

export default TeamMembers;
