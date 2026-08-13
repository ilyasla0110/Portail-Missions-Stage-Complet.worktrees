import { NextResponse } from "next/server";
import { listMissionsFromDb, createMissionInDb } from "@/lib/server/missions";
import { getSessionUser } from "@/lib/server/session";
import type { MissionRow } from "@/lib/mock-data";

export async function GET() {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Non authentifié." }, { status: 401 });
  }
  // Plus de ?purge=1 : aucune suppression automatique via GET
  const missions = await listMissionsFromDb(session);
  return NextResponse.json({ missions, purged: 0 });
}

export async function POST(req: Request) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Non authentifié." }, { status: 401 });
  }
  const body = (await req.json()) as { mission?: MissionRow };
  if (!body.mission) {
    return NextResponse.json({ error: "Mission manquante." }, { status: 400 });
  }
  const result = await createMissionInDb(body.mission, session);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }
  return NextResponse.json({ mission: result.mission });
}
