import { NextResponse } from "next/server";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const redirect = url.searchParams.get("redirect") ?? "/dashboard/calendrier";
  const clientId = process.env.GOOGLE_OAUTH_CLIENT_ID;
  const redirectUri = process.env.GOOGLE_OAUTH_REDIRECT || `${process.env.NEXT_PUBLIC_APP_BASE_URL ?? "http://localhost:3000"}/api/integrations/google/callback`;
  if (!clientId) return NextResponse.json({ error: "GOOGLE_OAUTH_CLIENT_ID non configuré" }, { status: 500 });

  const scope = encodeURIComponent("https://www.googleapis.com/auth/calendar");
  const state = encodeURIComponent(JSON.stringify({ redirect }));
  const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${clientId}&response_type=code&scope=${scope}&access_type=offline&prompt=consent&state=${state}&redirect_uri=${encodeURIComponent(redirectUri)}`;
  return NextResponse.redirect(authUrl);
}
