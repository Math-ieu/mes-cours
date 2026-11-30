import { NextRequest, NextResponse } from "next/server";
import { StorageConfigError, getSessionUser, saveUserProgress } from "@/lib/server-auth";
import type { UserProgressState } from "@/lib/types";

export const runtime = "nodejs";

export async function PUT(request: NextRequest) {
  let body: Partial<UserProgressState>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Données de progression JSON invalides." }, { status: 400 });
  }

  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Authentification requise." }, { status: 401 });
    }
    const saved = await saveUserProgress(user.id, body as UserProgressState);
    return NextResponse.json({ progress: saved });
  } catch (err) {
    console.error("[api/progress] error:", err);
    if (err instanceof StorageConfigError) {
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    return NextResponse.json(
      { error: "Erreur serveur lors de la sauvegarde de la progression." },
      { status: 500 }
    );
  }
}
