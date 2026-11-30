import { NextResponse } from "next/server";
import { getSessionUser, loadUserProgress } from "@/lib/server-auth";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ user: null, progress: null });
  }
  const progress = loadUserProgress(user.id);
  return NextResponse.json({ user, progress });
}
