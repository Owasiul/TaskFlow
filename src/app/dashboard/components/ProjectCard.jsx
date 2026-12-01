"use client";
import { Card, Chip } from "@heroui/react";
import { FolderKanban } from "lucide-react";

const ProjectCard = ({ project, isActive = false, onSelect }) => {
  const name = project.name || project.title || "Untitled Project";
  const description = project.description?.trim();

  return (
    <Card
      role="button"
      tabIndex={0}
      aria-pressed={isActive}
      onClick={onSelect}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onSelect?.();
        }
      }}
      className={`group w-full p-5 cursor-pointer rounded-2xl border transition-all duration-300 hover:shadow-md hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 ${
        isActive
          ? "border-violet-500 ring-2 ring-violet-200 dark:ring-violet-900/50 bg-violet-50/60 dark:bg-violet-950/20"
          : "border-default-100 bg-surface"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="p-2.5 rounded-xl bg-violet-100 text-violet-600 dark:bg-violet-900/40 dark:text-violet-300">
          <FolderKanban size={20} />
        </div>
        {isActive && (
          <Chip
            size="sm"
            variant="flat"
            color="secondary"
            className="text-[10px] font-semibold uppercase tracking-wider"
          >
            Active
          </Chip>
        )}
      </div>

      <h3 className="mt-4 text-base font-semibold text-gray-900 dark:text-white line-clamp-1">
        {name}
      </h3>

      <p className="mt-1 text-xs text-gray-500 dark:text-gray-400 leading-relaxed line-clamp-2 min-h-8">
        {description || "No description"}
      </p>

      <div className="mt-4 pt-3 border-t border-default-100/80 flex items-center justify-between text-[11px] font-medium text-gray-500 dark:text-gray-400">
        <span>{isActive ? "Showing tasks below" : "Click to view tasks"}</span>
        <span
          className={
            isActive ? "text-violet-600 dark:text-violet-400" : "text-default-400"
          }
        >
          {isActive ? "Selected" : "Open"}
        </span>
      </div>
    </Card>
  );
};

export default ProjectCard;
