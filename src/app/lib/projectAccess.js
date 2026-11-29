import { ObjectId } from "mongodb";
import { dbConnect } from "@/app/lib/dbConnect";
import { isValidObjectIdString } from "@/app/lib/validators";

export async function getAcceptedProjectMember(projectId, userId) {
  if (!isValidObjectIdString(projectId) || !isValidObjectIdString(userId)) {
    return null;
  }

  const projectObjectId = new ObjectId(projectId);
  const project = await dbConnect("project").findOne({ _id: projectObjectId });
  if (!project) return null;

  if (project.ownerId === userId) {
    return { project, membership: { role: "owner", state: "accepted" } };
  }

  const membership = await dbConnect("projectMembers").findOne({
    projectId: projectObjectId,
    userId: new ObjectId(userId),
    state: "accepted",
  });

  return membership ? { project, membership } : null;
}

export async function isAcceptedProjectMember(projectId, userId) {
  return Boolean(await getAcceptedProjectMember(projectId, userId));
}
