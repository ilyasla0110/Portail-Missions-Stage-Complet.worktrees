import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/server/session";
import { validatePhotoUrl } from "@/lib/photo-url";

export async function PUT(req: Request) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Non authentifié." }, { status: 401 });
  }
  let body: { photoUrl?: string };
  try {
    body = (await req.json()) as { photoUrl?: string };
  } catch {
    return NextResponse.json({ error: "Requête invalide." }, { status: 400 });
  }
  const checked = validatePhotoUrl(body.photoUrl ?? "");
  if (!checked.ok) {
    return NextResponse.json({ error: checked.error }, { status: 400 });
  }
  await prisma.utilisateur.update({
    where: { username: session.username },
    data: { photoUrl: checked.value },
  });
  return NextResponse.json({
    user: { ...session, photoUrl: checked.value },
  });
}
