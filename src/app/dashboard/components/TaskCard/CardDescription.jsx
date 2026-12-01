"use client";
import { X } from "lucide-react";
import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { toast } from "react-toastify";

const TASK_TITLE_MAX = 120;
const TASK_DESCRIPTION_MAX = 2000;
const MAX_TAGS = 10;
const MAX_TAG_LENGTH = 30;

const INPUT_CLASS =
  "h-10 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/20 disabled:cursor-not-allowed disabled:opacity-60";

const LABEL_CLASS =
  "block mb-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300";

const formatIsoDateLocal = (date = new Date()) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const addDaysIso = (days) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return formatIsoDateLocal(date);
};

const isValidDateOnly = (value) => {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
};

const getAssignableProjectMembers = (projectId, members = []) => {
  const seen = new Set();
  return members.reduce((acc, member) => {
    if (!member) return acc;
    if (member.state && member.state !== "accepted") return acc;
    if (
      projectId &&
      member.projectId &&
      String(member.projectId) !== String(projectId)
    ) {
      return acc;
    }
    const id = String(member.userId || member.user?._id || member._id || "");
    if (!id || seen.has(id)) return acc;
    seen.add(id);
    acc.push({
      id,
      label:
        member.user?.name ||
        member.user?.email ||
        member.name ||
        member.email ||
        "Project member",
    });
    return acc;
  }, []);
};

const resolveDefaultProjectId = (defaultProjectId, projects = []) => {
  if (
    defaultProjectId &&
    defaultProjectId !== "all" &&
    projects.some((p) => String(p._id) === String(defaultProjectId))
  ) {
    return String(defaultProjectId);
  }
  return projects[0]?._id ? String(projects[0]._id) : "";
};

export const NewTaskModal = ({
  isOpen = false,
  onClose,
  projects = [],
  members = [],
  defaultProjectId = "",
  onCreateTask,
}) => {
  const dialogRef = useRef(null);
  const titleInputRef = useRef(null);
  const baseId = useId();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [priority, setPriority] = useState("medium");
  const [status, setStatus] = useState("todo");
  const [dueDate, setDueDate] = useState(() => addDaysIso(5));
  const [assigneeId, setAssigneeId] = useState("");
  const [tagsText, setTagsText] = useState("");
  const [error, setError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const projectId = useMemo(() => {
    if (
      selectedProjectId &&
      projects.some((p) => String(p._id) === String(selectedProjectId))
    ) {
      return String(selectedProjectId);
    }
    return resolveDefaultProjectId(defaultProjectId, projects);
  }, [selectedProjectId, defaultProjectId, projects]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen && !dialog.open) {
      dialog.showModal();
      requestAnimationFrame(() => titleInputRef.current?.focus());
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  const projectTeam = useMemo(
    () => getAssignableProjectMembers(projectId, members),
    [projectId, members]
  );

  const handleProjectChange = (nextProjectId) => {
    setSelectedProjectId(nextProjectId);
    const nextTeam = getAssignableProjectMembers(nextProjectId, members);
    if (assigneeId && !nextTeam.some((member) => member.id === assigneeId)) {
      setAssigneeId("");
    }
    if (error) setError(null);
  };

  const resetForm = () => {
    setTitle("");
    setDescription("");
    setSelectedProjectId("");
    setPriority("medium");
    setStatus("todo");
    setDueDate(addDaysIso(5));
    setAssigneeId("");
    setTagsText("");
    setError(null);
  };

  const handleClose = () => {
    if (isSubmitting) return;
    setSelectedProjectId("");
    setError(null);
    onClose?.();
  };

  const validateFields = () => {
    if (!projectId) return "Create or select a project before adding tasks.";

    const trimmedTitle = title.trim();
    if (!trimmedTitle) return "Please enter a task title before creating.";
    if (trimmedTitle.length > TASK_TITLE_MAX) {
      return `Title must be at most ${TASK_TITLE_MAX} characters.`;
    }
    if (description.trim().length > TASK_DESCRIPTION_MAX) {
      return `Description must be at most ${TASK_DESCRIPTION_MAX} characters.`;
    }
    if (!isValidDateOnly(dueDate)) return "Please choose a valid due date.";

    const parsedTags = tagsText
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean);

    if (parsedTags.length > MAX_TAGS) {
      return `You can add at most ${MAX_TAGS} tags.`;
    }
    if (parsedTags.some((tag) => tag.length > MAX_TAG_LENGTH)) {
      return `Each tag must be at most ${MAX_TAG_LENGTH} characters.`;
    }
    return null;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    const validationError = validateFields();
    if (validationError) {
      setError(validationError);
      return;
    }

    const parsedTags = tagsText
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean);

    const payload = {
      title: title.trim(),
      description: description.trim(),
      projectId,
      status,
      priority,
      dueDate,
      assigneeId: assigneeId || null,
      tags: parsedTags,
      photoURL: null,
    };

    setIsSubmitting(true);
    setError(null);
    try {
      if (onCreateTask) {
        const created = await onCreateTask(payload);
        if (created === false) return;
      } else {
        const response = await fetch("/api/tasks", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
          const message = data?.error || "Failed to create task.";
          setError(message);
          toast.error(message);
          return;
        }
        toast.success("Task created");
      }

      resetForm();
      onClose?.();
    } catch (err) {
      const message = err?.message || "Failed to create task.";
      setError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const titleId = `${baseId}-modal-title`;
  const errorId = `${baseId}-error`;
  const hasProjects = projects.length > 0;

  return (
    <dialog
      ref={dialogRef}
      onCancel={(e) => {
        if (isSubmitting) {
          e.preventDefault();
        }
      }}
      onClose={handleClose}
      aria-labelledby={titleId}
      className="modal modal-bottom sm:modal-middle"
    >
      <div className="modal-box max-w-xl w-full bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-t-xl sm:rounded-xl border border-slate-200 dark:border-slate-700 p-0 overflow-hidden shadow-xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900">
          <div>
            <h3
              id={titleId}
              className="text-base font-semibold text-slate-900 dark:text-white"
            >
              Create Project Task
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Add details, schedule, and an accepted team assignee.
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            disabled={isSubmitting}
            aria-label="Close new task modal"
            className="btn btn-sm btn-circle btn-ghost text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4" noValidate>
          {error && (
            <div
              id={errorId}
              role="alert"
              className="alert alert-error py-2.5 px-3 text-xs rounded-lg"
            >
              <span>{error}</span>
            </div>
          )}

          {!hasProjects && (
            <div
              role="status"
              className="rounded-lg border border-amber-200 dark:border-amber-800/60 bg-amber-50 dark:bg-amber-950/30 px-3 py-2.5 text-xs text-amber-800 dark:text-amber-200"
            >
              No projects available yet. Create a project first to add tasks.
            </div>
          )}

          <div>
            <div className="flex items-center justify-between">
              <label htmlFor={`${baseId}-title`} className={LABEL_CLASS}>
                Task Title <span className="text-red-500">*</span>
              </label>
              <span className="text-[11px] text-slate-400 tabular-nums">
                {title.trim().length}/{TASK_TITLE_MAX}
              </span>
            </div>
            <input
              ref={titleInputRef}
              id={`${baseId}-title`}
              type="text"
              required
              maxLength={TASK_TITLE_MAX}
              value={title}
              aria-invalid={Boolean(error && !title.trim())}
              aria-describedby={error ? errorId : undefined}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError(null);
              }}
              placeholder="e.g., Design System Refresh"
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label htmlFor={`${baseId}-description`} className={LABEL_CLASS}>
              Description
            </label>
            <textarea
              id={`${baseId}-description`}
              rows={3}
              maxLength={TASK_DESCRIPTION_MAX}
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Outline milestones, deliverables, and review criteria"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/20 resize-y"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor={`${baseId}-project`} className={LABEL_CLASS}>
                Project <span className="text-red-500">*</span>
              </label>
              <select
                id={`${baseId}-project`}
                value={projectId}
                disabled={!hasProjects}
                onChange={(e) => handleProjectChange(e.target.value)}
                className={INPUT_CLASS}
              >
                {!hasProjects && <option value="">No projects</option>}
                {projects.map((project) => (
                  <option key={project._id} value={String(project._id)}>
                    {project.name || project.title || "Untitled Project"}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor={`${baseId}-assignee`} className={LABEL_CLASS}>
                Assignee
              </label>
              <select
                id={`${baseId}-assignee`}
                value={assigneeId}
                disabled={!hasProjects}
                onChange={(e) => setAssigneeId(e.target.value)}
                className={INPUT_CLASS}
              >
                <option value="">Unassigned</option>
                {projectTeam.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor={`${baseId}-status`} className={LABEL_CLASS}>
                Status
              </label>
              <select
                id={`${baseId}-status`}
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className={INPUT_CLASS}
              >
                <option value="todo">To do</option>
                <option value="in_progress">In progress</option>
                <option value="done">Completed</option>
              </select>
            </div>

            <div>
              <label htmlFor={`${baseId}-priority`} className={LABEL_CLASS}>
                Priority
              </label>
              <select
                id={`${baseId}-priority`}
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className={INPUT_CLASS}
              >
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>

            <div>
              <label htmlFor={`${baseId}-due`} className={LABEL_CLASS}>
                Due Date <span className="text-red-500">*</span>
              </label>
              <input
                id={`${baseId}-due`}
                type="date"
                required
                value={dueDate}
                onChange={(e) => {
                  setDueDate(e.target.value);
                  if (error) setError(null);
                }}
                className={`${INPUT_CLASS} tabular-nums`}
              />
            </div>
          </div>

          <div>
            <label htmlFor={`${baseId}-tags`} className={LABEL_CLASS}>
              Tags (comma separated)
            </label>
            <input
              id={`${baseId}-tags`}
              type="text"
              value={tagsText}
              onChange={(e) => {
                setTagsText(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Frontend, Design, Sprint 12"
              className={INPUT_CLASS}
            />
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              Up to {MAX_TAGS} tags, max {MAX_TAG_LENGTH} characters each.
            </p>
          </div>

          <div className="modal-action pt-4 border-t border-slate-200 dark:border-slate-800 mt-4">
            <button
              type="button"
              onClick={handleClose}
              disabled={isSubmitting}
              className="px-4 py-2 text-xs font-medium rounded-lg text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!hasProjects || isSubmitting}
              className="px-4 py-2 text-xs font-medium rounded-lg bg-violet-600 hover:bg-violet-700 disabled:opacity-50 disabled:cursor-not-allowed text-white transition-colors"
            >
              {isSubmitting ? "Creating..." : "Create Task"}
            </button>
          </div>
        </form>
      </div>

      <form
        method="dialog"
        className="modal-backdrop bg-slate-950/50 backdrop-blur-[2px]"
      >
        <button aria-label="Close new task modal backdrop">close</button>
      </form>
    </dialog>
  );
};

export default NewTaskModal;
