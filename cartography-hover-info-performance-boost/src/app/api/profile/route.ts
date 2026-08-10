import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/server/session";

type EmployeePayload = {
  ppr?: string;
  grade?: string;
  prenom?: string;
  nom?: string;
  mail?: string;
  tel?: string;
  dateNaiss?: string;
  adresse?: string;
};

type ProfilePayload = {
  displayName?: string;
  employee?: EmployeePayload;
};

function normalizeOptional(value?: string): string | null {
  const trimmed = (value ?? "").trim();
  return trimmed ? trimmed : null;
}

export async function PUT(req: Request) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Non authentifié." }, { status: 401 });
  }

  let body: ProfilePayload;
  try {
    body = (await req.json()) as ProfilePayload;
  } catch {
    return NextResponse.json({ error: "Requête invalide." }, { status: 400 });
  }

  const hasDisplayName = body.displayName !== undefined;
  const hasEmployee = body.employee !== undefined;
  if (!hasDisplayName && !hasEmployee) {
    return NextResponse.json({ error: "Aucune modification fournie." }, { status: 400 });
  }

  const account = await prisma.utilisateur.findUnique({
    where: { username: session.username.toLowerCase() },
    include: { fonctionnaire: true },
  });
  if (!account) {
    return NextResponse.json({ error: "Utilisateur introuvable." }, { status: 404 });
  }

  try {
    if (hasDisplayName) {
      const displayName = (body.displayName ?? "").trim();
      if (!displayName) {
        return NextResponse.json({ error: "Nom invalide." }, { status: 400 });
      }
      await prisma.utilisateur.update({
        where: { username: session.username.toLowerCase() },
        data: { displayName },
      });
    }

    if (hasEmployee) {
      if (!account.fonctionnaire) {
        return NextResponse.json(
          { error: "Aucun dossier employé lié à ce compte." },
          { status: 400 },
        );
      }

      const employee = body.employee as EmployeePayload;
      const prenom = (employee.prenom ?? "").trim();
      const nom = (employee.nom ?? "").trim();
      const ppr = (employee.ppr ?? "").trim().replace(/\s/g, "");
      const gradeLabel = (employee.grade ?? "").trim();
      const mail = normalizeOptional(employee.mail);
      const tel = normalizeOptional(employee.tel);
      const adresse = normalizeOptional(employee.adresse);
      const dateNaissRaw = (employee.dateNaiss ?? "").trim();

      if (!prenom) {
        return NextResponse.json({ error: "Le prénom est obligatoire." }, { status: 400 });
      }
      if (!nom) {
        return NextResponse.json({ error: "Le nom est obligatoire." }, { status: 400 });
      }
      if (!ppr || !/^\d{5,8}$/.test(ppr)) {
        return NextResponse.json(
          { error: "Le PPR doit contenir entre 5 et 8 chiffres." },
          { status: 400 },
        );
      }
      if (!gradeLabel) {
        return NextResponse.json({ error: "Le grade est obligatoire." }, { status: 400 });
      }
      if (mail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) {
        return NextResponse.json({ error: "Adresse e-mail invalide." }, { status: 400 });
      }

      const grade = await prisma.grade.findFirst({
        where: { libelleGrade: { equals: gradeLabel, mode: "insensitive" } },
      });
      if (!grade) {
        return NextResponse.json(
          { error: "Grade introuvable. Choisissez un grade existant." },
          { status: 400 },
        );
      }

      const dateNaiss = dateNaissRaw ? new Date(`${dateNaissRaw}T00:00:00`) : null;
      if (dateNaissRaw && Number.isNaN(dateNaiss?.getTime())) {
        return NextResponse.json({ error: "Date de naissance invalide." }, { status: 400 });
      }

      await prisma.fonctionnaire.update({
        where: { idFonc: account.fonctionnaire.idFonc },
        data: {
          prenom,
          nom,
          ppr,
          idGrade: grade.idGrade,
          mail,
          tel,
          adresse,
          dateNaiss,
        },
      });
    }
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return NextResponse.json(
        { error: "Le PPR ou l'adresse e-mail existe déjà." },
        { status: 400 },
      );
    }
    throw error;
  }

  return NextResponse.json({ ok: true });
}
