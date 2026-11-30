import { NextRequest, NextResponse } from "next/server";
import {
  SESSION_COOKIE_NAME,
  createSessionToken,
  createUserAccount,
} from "@/lib/server-auth";
import type { UserProgressState } from "@/lib/types";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      username?: string;
      displayName?: string;
      password?: string;
      initialProgress?: Partial<UserProgressState>;
    };

    const result = createUserAccount({
      username: body.username ?? "",
      displayName: body.displayName,
      password: body.password ?? "",
      initialProgress: body.initialProgress,
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    const token = createSessionToken(result.user.id);
    const response = NextResponse.json({ user: result.user, progress: result.progress });
    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
      secure: request.nextUrl.protocol === "https:",
    });
    return response;
  } catch {
    return NextResponse.json({ error: "Requête invalide." }, { status: 400 });
  }
}
