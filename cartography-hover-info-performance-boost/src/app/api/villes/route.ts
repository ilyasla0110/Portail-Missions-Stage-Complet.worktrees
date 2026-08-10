import { NextResponse } from "next/server";
import {
  listVillesFromDb,
  addVilleInDb,
  removeVilleInDb,
} from "@/lib/server/referentiels";
import { getSessionUser } from "@/lib/server/session";
import { hasPermission } from "@/lib/auth-types";

export async function GET() {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Non authentifié." }, { status: 401 });
  }
  const villes = await listVillesFromDb();
  return NextResponse.json({ villes });
}

export async function POST(req: Request) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Non authentifié." }, { status: 401 });
  }
  if (!hasPermission(session.role, "referentiels.manage")) {
    return NextResponse.json({ error: "Accès refusé." }, { status: 403 });
  }
  const body = (await req.json()) as { libelle?: string };
  const result = await addVilleInDb(body.libelle ?? "");
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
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
  const libelle = searchParams.get("libelle") ?? "";
  const result = await removeVilleInDb(libelle);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}
