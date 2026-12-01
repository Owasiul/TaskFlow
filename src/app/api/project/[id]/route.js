import { dbConnect } from "@/app/lib/dbConnect";
import { ObjectId } from "mongodb";

const projectCollection = dbConnect("project");

export async function GET(request, { params }) {
  const { id } = await params;
  const query = { _id: new ObjectId(id) };
  if (!ObjectId.isValid(id)) {
    return Response.json({ message: "Invalid user id" }, { status: 400 });
  }

  const result = await projectCollection.findOne(query);

  if (!result) {
    return Response.json({ message: "project is not found" }, { status: 404 });
  }

  return Response.json(result);
}
