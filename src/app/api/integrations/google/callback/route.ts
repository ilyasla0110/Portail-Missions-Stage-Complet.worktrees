import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/server/session";

type TokenResponse = {
  refresh_token?: string;
  scope?: string;
};

type RedirectState = {
  redirect?: string;
};

async function exchangeCode(code: string, redirectUri: string) {
  const params = new URLSearchParams();
  params.set("code", code);
  params.set("client_id", process.env.GOOGLE_OAUTH_CLIENT_ID ?? "");
  params.set("client_secret", process.env.GOOGLE_OAUTH_CLIENT_SECRET ?? "");
  params.set("redirect_uri", redirectUri);
  params.set("grant_type", "authorization_code");

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: params.toString(),
  });
  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`Échec échange code: ${txt}`);
  }
  return (await res.json()) as TokenResponse;
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const redirectState = state
    ? (JSON.parse(decodeURIComponent(state)) as RedirectState)
    : { redirect: "/dashboard/calendrier" };
  const redirectPath = redirectState.redirect ?? "/dashboard/calendrier";

  if (!code) return NextResponse.redirect(new URL(redirectPath, req.url));

  const redirectUri =
    process.env.GOOGLE_OAUTH_REDIRECT ||
    `${process.env.NEXT_PUBLIC_APP_BASE_URL ?? "http://localhost:3000"}/api/integrations/google/callback`;

  try {
    const tokenResp = await exchangeCode(code, redirectUri);
    const refreshToken = tokenResp.refresh_token as string | undefined;
    const scope = tokenResp.scope as string | undefined;

    const session = await getSessionUser();
    if (!session) {
      return NextResponse.redirect(new URL(redirectPath, req.url));
    }

    const dbUser = await prisma.utilisateur.findUnique({
      where: { username: session.username.toLowerCase() },
    });
    if (!dbUser) return NextResponse.redirect(new URL(redirectPath, req.url));

    if (refreshToken) {
      await prisma.googleCalendarToken.upsert({
        where: { idUser: dbUser.idUser },
        update: { refreshToken, scope },
        create: { idUser: dbUser.idUser, refreshToken, scope },
      });
    }

    return NextResponse.redirect(new URL(`${redirectPath}?google_connected=1`, req.url));
  } catch (err) {
    console.error(err);
    return NextResponse.redirect(new URL(`${redirectPath}?google_error=1`, req.url));
  }
}
