import { NextResponse } from "next/server";
import { createAuditInDb, listAuditFromDb } from "@/lib/server/audit";
import { getSessionUser } from "@/lib/server/session";
import { canAccessRoute } from "@/lib/auth-types";
import type { ActionType } from "@/lib/audit-store";

export async function GET() {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Non authentifié." }, { status: 401 });
  }
  if (!canAccessRoute(session.role, "/dashboard/journal")) {
    return NextResponse.json({ error: "Accès refusé." }, { status: 403 });
  }
  const actions = await listAuditFromDb();
  return NextResponse.json({ actions });
}

export async function POST(req: Request) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Non authentifié." }, { status: 401 });
  }
  let body: { type?: ActionType; missionId?: string; detail?: string };
  try {
    body = (await req.json()) as {
      type?: ActionType;
      missionId?: string;
      detail?: string;
    };
  } catch {
    return NextResponse.json({ error: "Requête invalide." }, { status: 400 });
  }
  if (!body.type) {
    return NextResponse.json({ error: "Type manquant." }, { status: 400 });
  }
  // Identité toujours prise de la session — jamais du client
  const entry = await createAuditInDb({
    type: body.type,
    userName: session.name,
    userRole: session.role,
    missionId: body.missionId,
    detail: body.detail,
    username: session.username,
  });
  return NextResponse.json({ action: entry });
}
