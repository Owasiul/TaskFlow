"use client";
import {
  Calendar,
  CheckCircle2,
  Clock,
  Edit3,
  Flag,
  FolderKanban,
  MoreVertical,
  RotateCcw,
  Tag,
  Users,
  X,
} from "lucide-react";
import Image from "next/image";
import React, { useEffect, useId, useRef, useState } from "react";
import TaskComments from "./TaskComments";
const PRIORITY_CONFIG = {
  high: {
    badgeClass: "badge-error",
    icon: Flag,
    label: "High",
    textClass: "text-red-700",
  },
  medium: {
    badgeClass: "badge-warning",
    icon: Flag,
    label: "Medium",
    textClass: "text-amber-700",
  },
  low: {
    badgeClass: "badge-success",
    icon: Flag,
    label: "Low",
    textClass: "text-emerald-700",
  },
};

const STATUS_CONFIG = {
  todo: {
    label: "To do",
    badgeClass: "badge-ghost",
    textClass: "text-slate-700",
  },
  in_progress: {
    label: "In progress",
    badgeClass: "badge-info",
    textClass: "text-blue-700",
  },
  done: {
    label: "Completed",
    badgeClass: "badge-success",
    textClass: "text-emerald-700",
  },
};

const formatDisplayDate = (value) => {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? null
    : date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
};

const getDueDateStatus = (value, isCompleted) => {
  if (!value || isCompleted) return null;
  const due = new Date(value);
  if (Number.isNaN(due.getTime())) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  due.setHours(0, 0, 0, 0);
  const days = Math.ceil((due - today) / 86400000);
  if (days < 0) return { text: "Overdue", color: "danger" };
  if (days === 0) return { text: "Today", color: "warning" };
  if (days === 1) return { text: "Tomorrow", color: "primary" };
  return { text: `${days} days left`, color: "default" };
};

const memberUserId = (member) => String(member?.userId || member?.user?._id || "");

const memberDisplayName = (member) =>
  member?.user?.name || member?.user?.email || member?.name || member?.email || null;

const memberPhotoUrl = (member) => member?.user?.photoURL || member?.photoURL || null;

const findAcceptedMember = (userId, projectId, members) => {
  if (!userId) return null;
  return (
    members.find((member) => {
      if (member?.state && member.state !== "accepted") return false;
      if (projectId && member?.projectId && String(member.projectId) !== String(projectId)) {
        return false;
      }
      return memberUserId(member) === String(userId);
    }) ?? null
  );
};

const getProjectMembers = (projectId, members) =>
  members.filter((member) => {
    if (!member) return false;
    if (member.state && member.state !== "accepted") return false;
    if (projectId && member.projectId && String(member.projectId) !== String(projectId)) {
      return false;
    }
    return Boolean(memberUserId(member));
  });

const TaskCard = ({
  job = {},
  onCompleteChange,
  onUpdateTask,
  onEdit,
  members = [],
}) => {
  const {
    _id = "",
    createdAt,
    createdBy,
    description,
    dueDate,
    isComplete,
    assigneeId,
    photoURL,
    projectId,
    projectName,
    priority,
    status,
    tags,
    title,
    updatedAt,
    deliverables,
  } = job;

  const isCompleted = isComplete === true || status === "done";
  const [isHovered, setIsHovered] = useState(false);
  const [failedImageUrl, setFailedImageUrl] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  const [editTitle, setEditTitle] = useState(title || "");
  const [editDescription, setEditDescription] = useState(description || "");
  const [editStatus, setEditStatus] = useState(
    isCompleted ? "done" : status || "todo"
  );
  const [editPriority, setEditPriority] = useState(
    priority?.toLowerCase() || "medium"
  );
  const [editDueDate, setEditDueDate] = useState(dueDate || "");
  const [editAssigneeId, setEditAssigneeId] = useState(assigneeId || "");
  const [editTagsText, setEditTagsText] = useState((tags || []).join(", "));
  const [formError, setFormError] = useState(null);

  const modalRef = useRef(null);
  const modalHeadingId = useId();

  const syncEditFields = () => {
    setEditTitle(title || "");
    setEditDescription(description || "");
    setEditStatus(isCompleted ? "done" : status || "todo");
    setEditPriority(priority?.toLowerCase() || "medium");
    setEditDueDate(dueDate || "");
    setEditAssigneeId(assigneeId || "");
    setEditTagsText((tags || []).join(", "));
  };

  const assignee = findAcceptedMember(assigneeId, projectId, members);
  const creator = findAcceptedMember(createdBy, projectId, members);
  const projectTeam = getProjectMembers(projectId, members);

  const assigneeName = memberDisplayName(assignee);
  const assigneePhoto = memberPhotoUrl(assignee);
  const assigneeInitial = assigneeName?.charAt(0).toUpperCase() || "?";
  const creatorName = memberDisplayName(creator);
  const creatorPhoto = memberPhotoUrl(creator);
  const creatorInitial = creatorName?.charAt(0).toUpperCase() || "?";

  const priorityKey = priority?.toLowerCase() || "medium";
  const currentPriority = PRIORITY_CONFIG[priorityKey] || PRIORITY_CONFIG.medium;
  const PriorityIcon = currentPriority.icon;

  const statusKey = isCompleted
    ? "done"
    : status && status in STATUS_CONFIG
      ? status
      : "todo";
  const currentStatus = STATUS_CONFIG[statusKey];

  const handleCompleteToggle = (checked) => {
    if (onCompleteChange && _id) {
      onCompleteChange(_id, checked);
    }
  };

  const openDetailsModal = (startInEdit = false) => {
    setFormError(null);
    if (startInEdit) syncEditFields();
    setIsEditing(startInEdit);
    setIsModalOpen(true);
    if (modalRef.current && !modalRef.current.open) {
      modalRef.current.showModal();
    }
  };

  const closeDetailsModal = () => {
    setIsEditing(false);
    setFormError(null);
    setIsModalOpen(false);
    if (modalRef.current?.open) {
      modalRef.current.close();
    }
  };

  useEffect(() => {
    if (!isModalOpen) return;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeDetailsModal();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isModalOpen]);

  const handleEditTrigger = () => {
    if (onEdit) {
      onEdit(job);
      return;
    }
    openDetailsModal(true);
  };

  const beginEditing = () => {
    syncEditFields();
    setFormError(null);
    setIsEditing(true);
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    const trimmedTitle = editTitle.trim();
    if (!trimmedTitle) {
      setFormError("Project task title is required.");
      return;
    }

    const parsedTags = editTagsText
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);

    if (onUpdateTask && _id) {
      const saved = await onUpdateTask(_id, {
        title: trimmedTitle,
        description: editDescription.trim(),
        status: editStatus,
        isComplete: editStatus === "done",
        priority: editPriority,
        dueDate: editDueDate || undefined,
        assigneeId: editAssigneeId || null,
        tags: parsedTags,
      });
      if (!saved) return;
    }

    setFormError(null);
    setIsEditing(false);
  };

  const dueDateStatus = getDueDateStatus(dueDate, isCompleted);
  const formattedDueDate = formatDisplayDate(dueDate);
  const createdDate = formatDisplayDate(createdAt);
  const updatedDate = formatDisplayDate(updatedAt);
  const hasVisibleImage = Boolean(photoURL) && failedImageUrl !== photoURL;

  

  return (
    <>
      <div
        data-testid={`task-card-${_id}`}
        onClick={() => openDetailsModal(false)}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        className={`group w-full cursor-pointer p-4 sm:p-5 shadow-xs border border-slate-200/90 rounded-2xl bg-white transition-all duration-200 hover:shadow-md hover:border-slate-300 ${
          isCompleted ? "opacity-80 bg-slate-50/90" : ""
        }`}
      >
        {/* Header Section */}
        <div className="flex items-start justify-between gap-2 sm:gap-3 mb-2.5 sm:mb-3.5">
          <div className="flex items-center gap-2 sm:gap-2.5 flex-1 min-w-0">
            {/* DaisyUI native checkbox - stops card click */}
            <div
              onClick={(e) => e.stopPropagation()}
              onKeyDown={(e) => e.stopPropagation()}
              className="flex items-center shrink-0"
            >
              <input
                type="checkbox"
                aria-label={`Mark "${title || "task"}" complete`}
                checked={isCompleted}
                onChange={(e) => handleCompleteToggle(e.target.checked)}
                className={`checkbox checkbox-sm rounded-full h-5 w-5 transition-colors ${
                  isCompleted
                    ? "checkbox-success"
                    : "border-2 border-slate-300 hover:border-emerald-500"
                }`}
              />
            </div>

            <div className="flex flex-col gap-1 flex-1 min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span
                  className={`badge badge-sm font-semibold text-[10px] uppercase h-5 px-2 tracking-wider ${currentStatus.badgeClass} ${
                    isCompleted ? "badge-success" : ""
                  }`}
                >
                  {currentStatus.label}
                </span>

                <span
                  className={`badge badge-sm inline-flex items-center gap-1 font-semibold text-[10px] uppercase h-5 px-2 tracking-wider ${currentPriority.badgeClass}`}
                >
                  <PriorityIcon size={11} />
                  {currentPriority.label}
                </span>

                {tags && tags.length > 0 && (
                  <>
                    {tags.slice(0, 1).map((tag, index) => (
                      <span
                        key={index}
                        className="badge badge-sm border-0 text-[10px] uppercase h-5 px-2 bg-slate-100 text-slate-600 font-medium"
                      >
                        {tag}
                      </span>
                    ))}

                    {tags.length > 1 && (
                      <span className="text-[10px] text-slate-500 font-semibold bg-slate-100 px-1.5 py-0.5 rounded-md tabular-nums">
                        +{tags.length - 1}
                      </span>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>

          <div
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => e.stopPropagation()}
            className="shrink-0"
          >
            <button
              type="button"
              aria-label={`Edit ${title || "task"}`}
              onClick={handleEditTrigger}
              className={`btn btn-sm btn-ghost text-slate-600 border border-slate-200/80 h-7 min-h-0 w-7 md:w-auto md:px-3 rounded-lg md:rounded-full text-xs font-medium transition-all duration-150 shrink-0 ${
                isHovered ? "bg-slate-100 border-slate-300 text-slate-900" : ""
              }`}
            >
              <MoreVertical size={14} className="md:hidden" />
              <span className="hidden md:inline">Edit</span>
            </button>
          </div>
        </div>

        {/* Interactive Content Trigger */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            openDetailsModal(false);
          }}
          aria-label={`View details for ${title || "project task"}`}
          className="w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 rounded-lg"
        >
          <div className="mb-3">
            <h3
              className={`text-sm sm:text-base font-semibold tracking-tight text-slate-900 mb-1 transition-colors line-clamp-2 group-hover:text-blue-700 ${
                isCompleted ? "line-through text-slate-400" : ""
              }`}
            >
              {title || "Untitled Project Task"}
            </h3>

            {description && (
              <p
                className={`text-xs sm:text-[13px] text-slate-500 leading-relaxed line-clamp-2 ${
                  isCompleted ? "line-through text-slate-400" : ""
                }`}
              >
                {description}
              </p>
            )}
          </div>

          {hasVisibleImage && (
            <div className="relative w-full h-36 sm:h-40 mb-3 overflow-hidden rounded-xl bg-slate-100 border border-slate-100">
              <img
                src={photoURL}
                alt={title || "Project image"}
                referrerPolicy="no-referrer"
                onError={() => setFailedImageUrl(photoURL)}
                className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
              />
            </div>
          )}
        </button>

        {/* Footer Section */}
        <div className="flex flex-col gap-2 pt-2.5 border-t border-slate-100 text-xs mt-auto">
          <div className="flex w-full flex-col items-start justify-between gap-2 sm:flex-row sm:items-center sm:gap-3">
            {formattedDueDate ? (
              <div
                className={`flex items-center gap-1.5 flex-wrap tabular-nums ${
                  dueDateStatus?.color === "danger"
                    ? "text-red-600 font-semibold"
                    : dueDateStatus?.color === "warning"
                      ? "text-amber-700 font-semibold"
                      : "text-slate-600 font-medium"
                }`}
              >
                <Calendar size={13} className="shrink-0" />
                <span>{formattedDueDate}</span>
                {dueDateStatus && (
                  <span
                    className={`text-[11px] font-semibold ${
                      dueDateStatus.color === "danger"
                        ? "text-red-600"
                        : dueDateStatus.color === "warning"
                          ? "text-amber-600"
                          : dueDateStatus.color === "primary"
                            ? "text-blue-600"
                            : "text-slate-400"
                    }`}
                  >
                    · {dueDateStatus.text}
                  </span>
                )}
              </div>
            ) : (
              <span className="text-slate-400 text-xs">No due date</span>
            )}

            {assigneeName && (
              <div className="flex items-center gap-1.5 min-w-0 text-slate-600">
                <div
                  className="w-6 h-6 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center overflow-hidden shrink-0 text-[10px] font-semibold"
                  aria-label={`Assigned to ${assigneeName}`}
                >
                  {assignee?.photoURL ? (
                    <img
                      alt={assigneeName}
                      src={assignee.photoURL}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span>{assigneeInitial}</span>
                  )}
                </div>
                <span className="text-xs font-medium truncate max-w-32">
                  {assigneeName}
                </span>
              </div>
            )}
          </div>

          {(creatorName || createdDate || updatedDate) && (
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-400 tabular-nums">
              {creatorName && <span>Created by {creatorName}</span>}
              {creatorName && createdDate && <span aria-hidden="true">·</span>}
              {createdDate && <span>Created {createdDate}</span>}
              {updatedDate && updatedDate !== createdDate && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>Updated {updatedDate}</span>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* DaisyUI Project Details Modal */}
      <dialog
        ref={modalRef}
        id={`task-details-modal-${_id}`}
        aria-labelledby={modalHeadingId}
        data-open={isModalOpen ? "true" : "false"}
        onClose={() => {
          setIsModalOpen(false);
          setIsEditing(false);
          setFormError(null);
        }}
        className="modal modal-bottom sm:modal-middle"
      >
        <div className="modal-box max-w-2xl w-full p-0 overflow-hidden bg-white text-slate-900 rounded-t-2xl sm:rounded-2xl shadow-2xl border border-slate-200 max-h-[92vh] flex flex-col">
          {hasVisibleImage ? (
            <div className="relative h-44 sm:h-48 w-full shrink-0 bg-slate-100 overflow-hidden">
              <img
              src={photoURL}
                alt={title || "Project preview"}
                referrerPolicy="no-referrer"
                onError={() => setFailedImageUrl(photoURL)}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/20 to-slate-950/30" />

              <button
                type="button"
                onClick={closeDetailsModal}
                aria-label="Close project details modal"
                className="btn btn-sm btn-circle bg-white/90 hover:bg-white text-slate-900 border-0 shadow-md absolute right-4 top-4"
              >
                <X size={16} />
              </button>

              <div className="absolute bottom-4 left-6 right-6 flex flex-wrap items-center gap-2 text-xs text-white/90">
                <span className="font-medium">
                  {projectName || (projectId ? `Project ${projectId}` : "Project Details")}
                </span>
                <span aria-hidden="true">·</span>
                <span>{currentStatus.label}</span>
                <span aria-hidden="true">·</span>
                <span>{currentPriority.label} Priority</span>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-slate-200 bg-slate-50/70 shrink-0">
              <div className="flex items-center gap-2 text-xs text-slate-600 min-w-0">
                <FolderKanban size={15} className="text-slate-400 shrink-0" />
                <span className="font-medium text-slate-800 truncate">
                  {projectName || (projectId ? `Project ${projectId}` : "Project Details")}
                </span>
                <span aria-hidden="true">·</span>
                <span className={currentStatus.textClass}>{currentStatus.label}</span>
                <span aria-hidden="true">·</span>
                <span className={currentPriority.textClass}>
                  {currentPriority.label} Priority
                </span>
              </div>
              <button
                type="button"
                onClick={closeDetailsModal}
                aria-label="Close project details modal"
                className="btn btn-sm btn-circle btn-ghost text-slate-500 hover:text-slate-900 shrink-0"
              >
                <X size={16} />
              </button>
            </div>
          )}

          <div className="p-6 overflow-y-auto flex-1">
            {isEditing ? (
              <form
                id={`edit-task-form-${_id}`}
                onSubmit={handleSaveEdit}
                className="space-y-4"
              >
                <div>
                  <h3 id={modalHeadingId} className="text-lg font-bold text-slate-900">
                    Edit Project Task
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Update details, schedule, and team assignment.
                  </p>
                </div>

                {formError && (
                  <div role="alert" className="alert alert-error py-2.5 px-3 text-xs rounded-lg">
                    <span>{formError}</span>
                  </div>
                )}

                <div className="form-control w-full">
                  <label
                    htmlFor={`edit-title-${_id}`}
                    className="label py-1 text-xs font-semibold text-slate-700"
                  >
                    Title
                  </label>
                  <input
                    id={`edit-title-${_id}`}
                    type="text"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    placeholder="Enter task title"
                    className="input input-bordered w-full bg-white text-sm text-slate-900"
                  />
                </div>

                <div className="form-control w-full">
                  <label
                    htmlFor={`edit-desc-${_id}`}
                    className="label py-1 text-xs font-semibold text-slate-700"
                  >
                    Description
                  </label>
                  <textarea
                    id={`edit-desc-${_id}`}
                    rows={4}
                    value={editDescription}
                    onChange={(e) => setEditDescription(e.target.value)}
                    placeholder="Describe scope and expected outcomes"
                    className="textarea textarea-bordered w-full bg-white text-sm text-slate-900 leading-relaxed"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="form-control w-full">
                    <label
                      htmlFor={`edit-status-${_id}`}
                      className="label py-1 text-xs font-semibold text-slate-700"
                    >
                      Status
                    </label>
                    <select
                      id={`edit-status-${_id}`}
                      value={editStatus}
                      onChange={(e) => setEditStatus(e.target.value)}
                      className="select select-bordered w-full h-10 bg-white text-sm text-slate-900"
                    >
                      <option value="todo">To do</option>
                      <option value="in_progress">In progress</option>
                      <option value="done">Completed</option>
                    </select>
                  </div>

                  <div className="form-control w-full">
                    <label
                      htmlFor={`edit-priority-${_id}`}
                      className="label py-1 text-xs font-semibold text-slate-700"
                    >
                      Priority
                    </label>
                    <select
                      id={`edit-priority-${_id}`}
                      value={editPriority}
                      onChange={(e) => setEditPriority(e.target.value)}
                      className="select select-bordered w-full h-10 bg-white text-sm text-slate-900"
                    >
                      <option value="high">High</option>
                      <option value="medium">Medium</option>
                      <option value="low">Low</option>
                    </select>
                  </div>

                  <div className="form-control w-full">
                    <label
                      htmlFor={`edit-due-${_id}`}
                      className="label py-1 text-xs font-semibold text-slate-700"
                    >
                      Due Date
                    </label>
                    <input
                      id={`edit-due-${_id}`}
                      type="date"
                      value={editDueDate}
                      onChange={(e) => setEditDueDate(e.target.value)}
                      className="input input-bordered w-full h-10 bg-white text-sm text-slate-900 tabular-nums"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="form-control w-full">
                    <label
                      htmlFor={`edit-assignee-${_id}`}
                      className="label py-1 text-xs font-semibold text-slate-700"
                    >
                      Assignee
                    </label>
                    <select
                      id={`edit-assignee-${_id}`}
                      value={editAssigneeId}
                      onChange={(e) => setEditAssigneeId(e.target.value)}
                      className="select select-bordered w-full h-10 bg-white text-sm text-slate-900"
                    >
                      <option value="">Unassigned</option>
                      {projectTeam.map((member) => (
                        <option key={memberUserId(member)} value={memberUserId(member)}>
                          {memberDisplayName(member)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-control w-full">
                    <label
                      htmlFor={`edit-tags-${_id}`}
                      className="label py-1 text-xs font-semibold text-slate-700"
                    >
                      Tags (comma separated)
                    </label>
                    <input
                      id={`edit-tags-${_id}`}
                      type="text"
                      value={editTagsText}
                      onChange={(e) => setEditTagsText(e.target.value)}
                      placeholder="Design, Accessibility, Q4"
                      className="input input-bordered w-full h-10 bg-white text-sm text-slate-900"
                    />
                  </div>
                </div>
              </form>
            ) : (
              <div className="space-y-4">
                <div>
                  <h3
                    id={modalHeadingId}
                    className={`text-xl sm:text-2xl font-bold tracking-tight text-slate-900 text-balance ${
                      isCompleted ? "line-through text-slate-400" : ""
                    }`}
                  >
                    {title || "Untitled Project Task"}
                  </h3>

                  {description ? (
                    <p className="mt-2.5 text-sm sm:text-[15px] text-slate-600 leading-relaxed whitespace-pre-line">
                      {description}
                    </p>
                  ) : (
                    <p className="mt-2 text-sm text-slate-400 italic">
                      No project description provided yet.
                    </p>
                  )}
                </div>

                <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-y border-slate-200/80 text-sm">
                  <div>
                    <dt className="text-xs text-slate-500 mb-1">Status</dt>
                    <dd className={`font-semibold ${currentStatus.textClass}`}>
                      {currentStatus.label}
                    </dd>
                  </div>

                  <div>
                    <dt className="text-xs text-slate-500 mb-1">Priority</dt>
                    <dd className={`font-semibold inline-flex items-center gap-1.5 ${currentPriority.textClass}`}>
                      <PriorityIcon size={13} />
                      <span>{currentPriority.label}</span>
                    </dd>
                  </div>

                  <div>
                    <dt className="text-xs text-slate-500 mb-1">Due Date</dt>
                    <dd className="font-medium text-slate-900 tabular-nums">
                      {formattedDueDate || "Unscheduled"}
                      {dueDateStatus && (
                        <span
                          className={`block text-[11px] font-semibold mt-0.5 ${
                            dueDateStatus.color === "danger"
                              ? "text-red-600"
                              : dueDateStatus.color === "warning"
                                ? "text-amber-600"
                                : dueDateStatus.color === "primary"
                                  ? "text-blue-600"
                                  : "text-slate-500"
                          }`}
                        >
                          {dueDateStatus.text}
                        </span>
                      )}
                    </dd>
                  </div>

                  <div>
                    <dt className="text-xs text-slate-500 mb-1">Reference</dt>
                    <dd className="font-mono text-xs text-slate-700 tabular-nums">
                      {_id || "N/A"}
                    </dd>
                  </div>
                </dl>

                {deliverables && deliverables.length > 0 && (
                  <div>
                    <h4 className="text-xs font-semibold text-slate-500 mb-2.5">
                      Key Deliverables
                    </h4>
                    <ul className="space-y-2 text-sm text-slate-700">
                      {deliverables.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2.5">
                          <CheckCircle2
                            size={15}
                            className={`mt-0.5 shrink-0 ${
                              isCompleted ? "text-emerald-600" : "text-slate-300"
                            }`}
                          />
                          <span className={isCompleted ? "line-through text-slate-400" : ""}>
                            {item}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {tags && tags.length > 0 && (
                  <div className="flex items-start gap-2.5 text-xs">
                    <Tag size={14} className="text-slate-400 mt-0.5 shrink-0" />
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-slate-600">
                      {tags.map((tag, index) => (
                        <React.Fragment key={`${tag}-${index}`}>
                          <span className="font-medium text-slate-700">{tag}</span>
                          {index < tags.length - 1 && (
                            <span aria-hidden="true" className="text-slate-300">
                              ·
                            </span>
                          )}
                        </React.Fragment>
                      ))}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-200/80">
                  <div>
                    <span className="block text-xs text-slate-500 mb-2">
                      Assigned Owner
                    </span>
                    {assigneeName ? (
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center overflow-hidden shrink-0 text-xs font-semibold">
                          {assigneePhoto ? (
                            <Image
                            width={100}
                            height={100}
                              alt={assigneeName}
                              src={assigneePhoto}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <span>{assigneeInitial}</span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 truncate">
                            {assigneeName}
                          </p>
                          <p className="text-xs text-slate-500 truncate">
                            {assignee?.role || assignee?.user?.email || assignee?.email || "Project member"}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <p className="text-sm text-slate-400">Unassigned</p>
                    )}
                  </div>

                  <div>
                    <span className="block text-xs text-slate-500 mb-2">
                      Created By & Activity
                    </span>
                    {creatorName ? (
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center overflow-hidden shrink-0 text-xs font-semibold">
                          {creatorPhoto ? (
                            <Image
                            height={100}
                            width={100}
                              alt={creatorName}
                              src={creatorPhoto}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <span>{creatorInitial}</span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 truncate">
                            {creatorName}
                          </p>
                          <p className="text-xs text-slate-500 tabular-nums truncate">
                            {createdDate ? `Created ${createdDate}` : "Creator"}
                            {updatedDate && updatedDate !== createdDate
                              ? ` · Updated ${updatedDate}`
                              : ""}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5 text-xs text-slate-500 tabular-nums">
                        <Clock size={13} />
                        <span>
                          {createdDate ? `Created ${createdDate}` : "No timestamp"}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {projectTeam.length > 0 && (
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3 flex-wrap">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <Users size={14} className="text-slate-400" />
                      <span>
                        Project Team ({projectTeam.length} accepted{" "}
                        {projectTeam.length === 1 ? "member" : "members"})
                      </span>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      {projectTeam.map((member) => (
                        <div
                          key={member._id || member.email || member.name}
                          className="flex items-center gap-1.5 text-xs text-slate-700"
                        >
                          <div className="w-5 h-5 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center overflow-hidden shrink-0 text-[9px] font-semibold">
                            {member.photoURL ? (
                              <Image
                              height={100}
                              width={100}
                                alt={member.name || "Member"}
                                src={member.photoURL}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <span>
                                {(member.name || member.email || "?")
                                  .charAt(0)
                                  .toUpperCase()}
                              </span>
                            )}
                          </div>
                          <span className="font-medium">
                            {member.name || member.email}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* DaisyUI Modal Action Bar */}
          <div className="modal-action m-0 px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
            {isEditing ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setFormError(null);
                    setIsEditing(false);
                  }}
                  className="btn btn-sm btn-ghost text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  form={`edit-task-form-${_id}`}
                  className="btn btn-sm btn-primary"
                >
                  Save Changes
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => handleCompleteToggle(!isCompleted)}
                  className={`btn btn-sm gap-1.5 ${
                    isCompleted
                      ? "btn-outline border-slate-300 text-slate-700 hover:bg-slate-200"
                      : "btn-success text-white"
                  }`}
                >
                  {isCompleted ? (
                    <>
                      <RotateCcw size={14} />
                      <span>Reopen Task</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 size={14} />
                      <span>Mark Complete</span>
                    </>
                  )}
                </button>

                <div className="flex items-center gap-2">
                  {onUpdateTask && (
                    <button
                      type="button"
                      onClick={beginEditing}
                      className="btn btn-sm btn-ghost text-slate-700 gap-1.5"
                    >
                      <Edit3 size={14} />
                      <span>Edit</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={closeDetailsModal}
                    className="btn btn-sm btn-neutral"
                  >
                    Close
                  </button>
                </div>
              </>
            )}
          </div>
        </div>

        <form method="dialog" className="modal-backdrop bg-slate-950/45 backdrop-blur-[2px]">
          <button aria-label="Close modal backdrop">close</button>
        </form>
      </dialog>
    </>
  );
};

export default TaskCard;
