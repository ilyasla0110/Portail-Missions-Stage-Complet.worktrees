import { NextResponse } from "next/server";
import {
  listAgentsFromDb,
  addAgentInDb,
  removeAgentInDb,
} from "@/lib/server/referentiels";
import { getSessionUser } from "@/lib/server/session";
import { hasPermission } from "@/lib/auth-types";

export async function GET() {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Non authentifié." }, { status: 401 });
  }
  const agents = await listAgentsFromDb();
  // Photos / noms pour les tableaux : OK pour tous ; PPR réservé secrétaire
  if (!hasPermission(session.role, "referentiels.manage")) {
    return NextResponse.json({
      agents: agents.map((a) => ({ ...a, ppr: "" })),
    });
  }
  return NextResponse.json({ agents });
}

export async function POST(req: Request) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Non authentifié." }, { status: 401 });
  }
  if (!hasPermission(session.role, "referentiels.manage")) {
    return NextResponse.json({ error: "Accès refusé." }, { status: 403 });
  }
  const body = (await req.json()) as {
    nom?: string;
    ppr?: string;
    grade?: string;
    photoUrl?: string;
  };
  const result = await addAgentInDb({
    nom: body.nom ?? "",
    ppr: body.ppr ?? "",
    grade: body.grade ?? "",
    photoUrl: body.photoUrl,
  });
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }
  return NextResponse.json({
    agent: result.agent,
    loginHint: result.loginHint,
  });
}

export async function DELETE(req: Request) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Non authentifié." }, { status: 401 });
  }
  if (!hasPermission(session.role, "referentiels.manage")) {
    return NextResponse.json({ error: "Accès refusé." }, { status: 403 });
  }
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id") ?? "";
  const result = await removeAgentInDb(id);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}
