"use client";

const ProjectDescription = ({ project, headingId }) => {
  const name = project?.name || project?.title || "Untitled Project";
  const description = project?.description?.trim();

  return (
    <section className="p-6">
      <h2
        id={headingId}
        className="pr-10 text-xl font-semibold text-slate-900 dark:text-white"
      >
        {name}
      </h2>

      <p className="mt-4 text-sm leading-6 text-slate-600 dark:text-slate-300">
        {description || "No description"}
      </p>
    </section>
  );
};

export default ProjectDescription;