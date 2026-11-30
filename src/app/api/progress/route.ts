import { NextRequest, NextResponse } from "next/server";
import { getSessionUser, saveUserProgress } from "@/lib/server-auth";
import type { UserProgressState } from "@/lib/types";

export async function PUT(request: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Authentification requise." }, { status: 401 });
  }
  try {
    const body = (await request.json()) as Partial<UserProgressState>;
    const saved = saveUserProgress(user.id, body as UserProgressState);
    return NextResponse.json({ progress: saved });
  } catch {
    return NextResponse.json({ error: "Données de progression invalides." }, { status: 400 });
  }
}
