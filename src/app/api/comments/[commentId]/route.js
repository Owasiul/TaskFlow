import { ObjectId } from "mongodb";
import { getAuthenticatedUser } from "@/app/lib/auth";
import { dbConnect } from "@/app/lib/dbConnect";
import { getAcceptedProjectMember } from "@/app/lib/projectAccess";
import { isValidObjectIdString } from "@/app/lib/validators";

export async function DELETE(_request, { params }) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const { commentId } = await params;
    if (!isValidObjectIdString(commentId)) {
      return Response.json({ error: "A valid commentId is required" }, { status: 400 });
    }

    const comments = dbConnect("comments");
    const comment = await comments.findOne({ _id: new ObjectId(commentId) });
    if (!comment) return Response.json({ error: "Comment not found" }, { status: 404 });

    const access = await getAcceptedProjectMember(comment.projectId.toString(), user.id);
    if (!access) return Response.json({ error: "Comment not found" }, { status: 404 });

    const isAuthor = comment.authorId.toString() === user.id;
    const canModerate = access.membership.role === "owner" || access.membership.role === "admin";
    if (!isAuthor && !canModerate) {
      return Response.json({ error: "Forbidden" }, { status: 403 });
    }

    await comments.deleteOne({ _id: comment._id });
    return Response.json({ success: true });
  } catch (error) {
    console.error("Failed to delete comment:", error);
    return Response.json({ error: "Failed to delete comment" }, { status: 500 });
  }
}
