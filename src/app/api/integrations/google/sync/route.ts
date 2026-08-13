import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/server/session";
import { prisma } from "@/lib/db";

type GoogleCalendarEventBody = {
  summary: string;
  description: string;
  location?: string;
  start?: { date: string };
  end?: { date: string };
};

async function getAccessToken(refreshToken: string) {
  const params = new URLSearchParams();
  params.set("client_id", process.env.GOOGLE_OAUTH_CLIENT_ID ?? "");
  params.set("client_secret", process.env.GOOGLE_OAUTH_CLIENT_SECRET ?? "");
  params.set("refresh_token", refreshToken);
  params.set("grant_type", "refresh_token");

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: params.toString(),
  });
  if (!res.ok) throw new Error(`Échec refresh token: ${await res.text()}`);
  const body = (await res.json()) as { access_token?: string };
  if (!body.access_token) {
    throw new Error("Jeton Google invalide.");
  }
  return body.access_token;
}

export async function POST() {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Non authentifié." }, { status: 401 });
  }

  const dbUser = await prisma.utilisateur.findUnique({
    where: { username: session.username.toLowerCase() },
  });
  if (!dbUser) {
    return NextResponse.json({ error: "Utilisateur introuvable." }, { status: 404 });
  }
  if (dbUser.idFonc == null) {
    return NextResponse.json({ error: "Fonctionnaire introuvable." }, { status: 404 });
  }

  const tokenRow = await prisma.googleCalendarToken.findUnique({
    where: { idUser: dbUser.idUser },
  });
  if (!tokenRow) {
    return NextResponse.json(
      { error: "Pas de compte Google connecté." },
      { status: 400 },
    );
  }

  try {
    const accessToken = await getAccessToken(tokenRow.refreshToken);
    const missions = await prisma.mission.findMany({
      where: { idFonc: dbUser.idFonc },
      include: { statut: true, ville: true },
    });

    for (const mission of missions) {
      const start = mission.dateDepart
        ? new Date(mission.dateDepart).toISOString().split("T")[0]
        : null;
      const end = mission.dateRetour
        ? new Date(mission.dateRetour).toISOString().split("T")[0]
        : null;
      const statutLabel = mission.statut?.libelleStatut ?? "";
      const location = mission.ville?.libelle ?? undefined;
      const event: GoogleCalendarEventBody = {
        summary: mission.objet,
        description: `Mission ${mission.codePublic ?? ""} — Statut: ${statutLabel}`,
        location,
      };
      if (start && end) {
        event.start = { date: start };
        event.end = { date: end };
      }

      const response = await fetch(
        "https://www.googleapis.com/calendar/v3/calendars/primary/events",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(event),
        },
      );
      if (!response.ok) {
        throw new Error(`Échec synchronisation Google: ${await response.text()}`);
      }
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erreur de synchronisation." },
      { status: 500 },
    );
  }
}
