import { NextResponse } from "next/server";
import {
  updateMissionStatusInDb,
  deleteMissionInDb,
} from "@/lib/server/missions";
import { getSessionUser } from "@/lib/server/session";
import { hasPermission } from "@/lib/auth-types";
import type { StatutMission } from "@/lib/mock-data";

type Ctx = { params: Promise<{ code: string }> };

export async function PATCH(req: Request, ctx: Ctx) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Non authentifié." }, { status: 401 });
  }
  if (!hasPermission(session.role, "mission.approve")) {
    return NextResponse.json({ error: "Accès refusé." }, { status: 403 });
  }
  const { code } = await ctx.params;
  const body = (await req.json()) as {
    statut?: StatutMission;
    motifRefus?: string;
  };
  if (!body.statut) {
    return NextResponse.json({ error: "Statut manquant." }, { status: 400 });
  }
  if (body.statut === "Refusé") {
    const motif = (body.motifRefus ?? "").trim();
    if (motif.length < 5) {
      return NextResponse.json(
        {
          error: "Le motif de refus doit contenir au moins 5 caractères.",
        },
        { status: 400 },
      );
    }
  }
  const result = await updateMissionStatusInDb(
    decodeURIComponent(code),
    body.statut,
    {
      motifRefus: body.motifRefus,
      validatedByUsername: session.username,
    },
  );
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: Request, ctx: Ctx) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Non authentifié." }, { status: 401 });
  }
  if (!hasPermission(session.role, "mission.delete")) {
    return NextResponse.json({ error: "Accès refusé." }, { status: 403 });
  }
  const { code } = await ctx.params;
  const result = await deleteMissionInDb(decodeURIComponent(code));
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}
