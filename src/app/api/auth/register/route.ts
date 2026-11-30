import { NextRequest, NextResponse } from "next/server";
import {
  SESSION_COOKIE_NAME,
  StorageConfigError,
  createSessionToken,
  createUserAccount,
} from "@/lib/server-auth";
import type { UserProgressState } from "@/lib/types";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  let body: {
    username?: string;
    displayName?: string;
    password?: string;
    initialProgress?: Partial<UserProgressState>;
  };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Corps de requête JSON invalide." }, { status: 400 });
  }

  try {
    const result = await createUserAccount({
      username: body.username ?? "",
      displayName: body.displayName,
      password: body.password ?? "",
      initialProgress: body.initialProgress,
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    const token = createSessionToken(result.user.id);
    const isHttps =
      request.nextUrl.protocol === "https:" ||
      request.headers.get("x-forwarded-proto") === "https";

    const response = NextResponse.json({ user: result.user, progress: result.progress });
    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
      secure: isHttps,
    });
    return response;
  } catch (err) {
    console.error("[api/auth/register] error:", err);
    if (err instanceof StorageConfigError) {
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    return NextResponse.json(
      { error: "Erreur serveur lors de la création du compte. Vérifiez la connexion PostgreSQL." },
      { status: 500 }
    );
  }
}
