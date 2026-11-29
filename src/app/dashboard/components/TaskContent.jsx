"use client";
import React, { useState } from "react";
import TaskCard from "./TaskCard/TaskCard";
import Masonry from "react-masonry-css";

const TaskContent = ({
  projects = [],
  activeProjectId,
  onProjectChange,
  onCreateProject,
  tasks = [],
  onCompleteChange,
}) => {
  const [isProjectDialogOpen, setIsProjectDialogOpen] = useState(false);
  const [projectName, setProjectName] = useState("");
  const [projectDescription, setProjectDescription] = useState("");
  const [isCreatingProject, setIsCreatingProject] = useState(false);
  const breakpointColumnsObj = {
    default: 3,
    1100: 3,
    700: 2,
    500: 1,
  };

  const handleProjectSubmit = async (event) => {
    event.preventDefault();
    setIsCreatingProject(true);
    try {
      const created = await onCreateProject({
        name: projectName,
        description: projectDescription,
      });
      if (created) {
        setProjectName("");
        setProjectDescription("");
        setIsProjectDialogOpen(false);
      }
    } finally {
      setIsCreatingProject(false);
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
          Recent Tasks
        </h2>
        {/* <Link
          href="/dashboard/allTask"
          className="text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline"
        >
          View all
        </Link> */}
      </div>
      <Masonry
        breakpointCols={breakpointColumnsObj}
        className="flex w-auto -ml-5"
        columnClassName="pl-5 bg-clip-padding flex flex-col gap-5"
      >
        {projects &&
          projects.map((projectJob) => {
            return <TaskCard key={projectJob._id} job={projectJob} />;
          })}
      </Masonry>
    </div>
  );
};

export default TaskContent;
