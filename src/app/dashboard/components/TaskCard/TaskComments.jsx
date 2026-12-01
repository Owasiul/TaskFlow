"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";

const memberUserId = (member) => String(member?.userId || member?.user?._id || "");

const memberDisplayName = (member) =>
  member?.user?.name || member?.user?.email || member?.name || member?.email || null;

const formatCommentTime = (value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
};

const TaskComments = ({ taskId, members = [], enabled = false }) => {
  const { data: session } = useSession();
  const queryClient = useQueryClient();
  const userId = session?.user?._id ? String(session.user._id) : "";
  const [draft, setDraft] = useState("");
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const {
    data: comments = [],
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["comments", taskId],
    enabled: enabled && !!taskId,
    queryFn: async () => {
      const response = await fetch(`/api/comments?taskId=${encodeURIComponent(taskId)}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data?.error || "Failed to load comments");
      return data;
    },
  });

  const currentMember = members.find((member) => memberUserId(member) === userId);
  const canModerate = currentMember?.role === "owner" || currentMember?.role === "admin";

  const authorName = (authorId) => {
    const member = members.find((item) => memberUserId(item) === String(authorId));
    if (member) return memberDisplayName(member) || "Member";
    if (String(authorId) === userId) return session?.user?.name || "You";
    return "Member";
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const body = draft.trim();
    if (!body || submitting) return;

    setSubmitting(true);
    setError(null);
    try {
      const response = await fetch("/api/comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ taskId, body }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data?.error || "Failed to add comment");
        return;
      }
      setDraft("");
      await queryClient.invalidateQueries({ queryKey: ["comments", taskId] });
    } catch {
      setError("Failed to add comment");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (commentId) => {
    setError(null);
    try {
      const response = await fetch(`/api/comments/${commentId}`, { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) {
        setError(data?.error || "Failed to delete comment");
        return;
      }
      await queryClient.invalidateQueries({ queryKey: ["comments", taskId] });
    } catch {
      setError("Failed to delete comment");
    }
  };

  return (
    <section className="pt-4 border-t border-slate-200/80 space-y-3" aria-labelledby={`comments-heading-${taskId}`}>
      <h4 id={`comments-heading-${taskId}`} className="text-xs font-semibold text-slate-500">
        Comments {comments.length > 0 ? `(${comments.length})` : ""}
      </h4>

      {isLoading ? (
        <p className="text-sm text-slate-400">Loading comments...</p>
      ) : isError ? (
        <p role="alert" className="text-sm text-red-600">
          Comments could not be loaded.
        </p>
      ) : comments.length === 0 ? (
        <p className="text-sm text-slate-400">No comments yet.</p>
      ) : (
        <ul className="space-y-2.5 max-h-52 overflow-y-auto pr-1">
          {comments.map((comment) => {
            const name = authorName(comment.authorId);
            const canDelete = canModerate || String(comment.authorId) === userId;
            return (
              <li key={comment._id} className="flex items-start gap-2">
                <div
                  className="w-7 h-7 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center shrink-0 text-[10px] font-semibold"
                  aria-hidden="true"
                >
                  {name.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline gap-2">
                    <p className="text-xs font-semibold text-slate-800 truncate">{name}</p>
                    <time className="text-[11px] text-slate-400 tabular-nums shrink-0" dateTime={comment.createdAt}>
                      {formatCommentTime(comment.createdAt)}
                    </time>
                  </div>
                  <p className="text-sm text-slate-700 whitespace-pre-line break-words">{comment.body}</p>
                </div>
                {canDelete && (
                  <button
                    type="button"
                    onClick={() => handleDelete(comment._id)}
                    aria-label={`Delete comment by ${name}`}
                    className="btn btn-ghost btn-xs btn-square text-slate-400 hover:text-red-600 shrink-0"
                  >
                    <Trash2 size={13} />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <form onSubmit={handleSubmit} className="space-y-2">
        <label htmlFor={`comment-body-${taskId}`} className="text-xs font-semibold text-slate-700">
          Add a comment
        </label>
        <textarea
          id={`comment-body-${taskId}`}
          value={draft}
          maxLength={2000}
          rows={3}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Write a note for the assignee"
          className="textarea textarea-bordered w-full bg-white text-sm text-slate-900 leading-relaxed"
        />
        {error && (
          <p role="alert" className="text-xs text-red-600">
            {error}
          </p>
        )}
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting || !draft.trim()}
            className="btn btn-sm btn-primary"
          >
            {submitting ? "Posting..." : "Post comment"}
          </button>
        </div>
      </form>
    </section>
  );
};

export default TaskComments;
