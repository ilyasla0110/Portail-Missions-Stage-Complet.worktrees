import { NextResponse } from "next/server";
import { listGradesFromDb, updateGradeInDb } from "@/lib/server/referentiels";
import { getSessionUser } from "@/lib/server/session";
import { hasPermission } from "@/lib/auth-types";

export async function GET() {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Non authentifié." }, { status: 401 });
  }
  const grades = await listGradesFromDb();
  return NextResponse.json({ grades });
}

export async function PATCH(req: Request) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Non authentifié." }, { status: 401 });
  }
  if (!hasPermission(session.role, "referentiels.manage")) {
    return NextResponse.json({ error: "Accès refusé." }, { status: 403 });
  }
  const body = (await req.json()) as { id?: number; prix?: string };
  if (!body.id || !body.prix) {
    return NextResponse.json({ error: "Paramètres manquants." }, { status: 400 });
  }
  const result = await updateGradeInDb(body.id, body.prix);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}
