"use client";
import React from "react";
import Calander from "./Calander";
import TeamMembers from "./TeamMembers";

const DashboardSidebar = ({ projects = [], session }) => {
  return (
    <aside className="w-full lg:w-80 space-y-5">
      <TeamMembers projects={projects} session={session} />
      <Calander />
    </aside>
  );
};

export default DashboardSidebar;
