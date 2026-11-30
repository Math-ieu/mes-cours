import { NextResponse } from "next/server";
import { getSessionUser, loadUserProgress } from "@/lib/server-auth";

export const runtime = "nodejs";

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ user: null, progress: null });
    }
    const progress = await loadUserProgress(user.id);
    return NextResponse.json({ user, progress });
  } catch (err) {
    console.error("[api/auth/me] error:", err);
    return NextResponse.json({ user: null, progress: null });
  }
}
