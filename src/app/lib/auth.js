import { getServerSession } from "next-auth";
import { authOptions } from "@/app/lib/authOptions";

export function getServerAuthSession() {
  return getServerSession(authOptions);
}

export async function getAuthenticatedUser() {
  const session = await getServerAuthSession();
  const id = session?.user?._id;

  if (typeof id !== "string" || !id.trim()) {
    return null;
  }

  return {
    id,
    email: typeof session.user.email === "string" ? session.user.email : null,
  };
}
