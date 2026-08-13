import { PrismaClient } from "@prisma/client";
import {
  agentsFoncMock,
  missionsMock,
  villesMock,
} from "../src/lib/mock-data";
import { hashPassword } from "../src/lib/password";

const prisma = new PrismaClient();

function parseIso(s: string): Date {
  return new Date(`${s}T00:00:00.000Z`);
}

async function main() {
  const profils = ["FONCTIONNAIRE", "SECRETAIRE", "CHEF"] as const;
  for (const libelle of profils) {
    await prisma.profil.upsert({
      where: { libelleProfil: libelle },
      update: {},
      create: { libelleProfil: libelle },
    });
  }

  const statuts = [
    "BROUILLON",
    "EN_ATTENTE",
    "APPROUVEE",
    "REFUSEE",
    "ANNULEE",
  ] as const;
  for (const libelle of statuts) {
    await prisma.statutMission.upsert({
      where: { libelleStatut: libelle },
      update: {},
      create: { libelleStatut: libelle },
    });
  }

  const grades = [
    { libelleGrade: "Grade A — Cadre supérieur", prix: 450 },
    { libelleGrade: "Grade B — Cadre", prix: 320 },
    { libelleGrade: "Grade C — Agent", prix: 220 },
    { libelleGrade: "Médecin Spécialiste", prix: 450 },
    { libelleGrade: "Infirmier", prix: 220 },
    { libelleGrade: "Secrétaire", prix: 220 },
  ];
  for (const g of grades) {
    await prisma.grade.upsert({
      where: { libelleGrade: g.libelleGrade },
      update: { prix: g.prix },
      create: { libelleGrade: g.libelleGrade, prix: g.prix },
    });
  }

  let region = await prisma.region.findFirst();
  if (!region) {
    region = await prisma.region.create({ data: { libelle: "National" } });
  }

  for (const libelle of villesMock) {
    await prisma.ville.upsert({
      where: { libelle_pays: { libelle, pays: "Maroc" } },
      update: { isSeed: true, pays: "Maroc" },
      create: {
        libelle,
        idRegion: region.idRegion,
        isSeed: true,
        pays: "Maroc",
      },
    });
  }

  const extraCities = [
    "Al Hoceima",
    "Chefchaouen",
    "Nador",
    "Oujda",
    "Tétouan",
    "Laâyoune",
    "Dakhla",
    "Safi",
    "Béni Mellal",
    "Khouribga",
  ];
  for (const libelle of extraCities) {
    await prisma.ville.upsert({
      where: { libelle_pays: { libelle, pays: "Maroc" } },
      update: { isSeed: true, pays: "Maroc" },
      create: {
        libelle,
        idRegion: region.idRegion,
        isSeed: true,
        pays: "Maroc",
      },
    });
  }

  // Genève = ville étrangère (mission OMS catalogue) — hors référentiel Maroc
  let regionEtranger = await prisma.region.findFirst({
    where: { libelle: "Étranger" },
  });
  if (!regionEtranger) {
    regionEtranger = await prisma.region.create({
      data: { libelle: "Étranger" },
    });
  }
  await prisma.ville.upsert({
    where: { libelle_pays: { libelle: "Genève", pays: "Suisse" } },
    update: {
      isSeed: true,
      pays: "Suisse",
      idRegion: regionEtranger.idRegion,
    },
    create: {
      libelle: "Genève",
      idRegion: regionEtranger.idRegion,
      isSeed: true,
      pays: "Suisse",
    },
  });

  for (const a of agentsFoncMock) {
    const grade = await prisma.grade.findUnique({
      where: { libelleGrade: a.grade },
    });
    if (!grade) continue;
    const existing = await prisma.fonctionnaire.findUnique({
      where: { ppr: a.ppr },
    });
    if (existing) {
      await prisma.fonctionnaire.update({
        where: { ppr: a.ppr },
        data: {
          nom: a.nom,
          prenom: "-",
          photoUrl: a.photoUrl,
          idGrade: grade.idGrade,
          isSeed: true,
        },
      });
    } else {
      await prisma.fonctionnaire.create({
        data: {
          nom: a.nom,
          prenom: "-",
          ppr: a.ppr,
          photoUrl: a.photoUrl,
          idGrade: grade.idGrade,
          isSeed: true,
        },
      });
    }

    const gradeRows = await prisma.grade.findMany({
      orderBy: { idGrade: "asc" },
    });
    const extraAgents = [
      {
        nom: "BARCHACH",
        prenom: "El Mahdi",
        ppr: "456781",
        tel: "0611000101",
        mail: "elmahdi.barchach@sante.gov.ma",
        adresse: "Rabat",
      },
      {
        nom: "AIT LAHCEN",
        prenom: "Hind",
        ppr: "456782",
        tel: "0611000102",
        mail: "hind.aitlahcen@sante.gov.ma",
        adresse: "Casablanca",
      },
      {
        nom: "EL MANSOURI",
        prenom: "Yassine",
        ppr: "456783",
        tel: "0611000103",
        mail: "yassine.elmansouri@sante.gov.ma",
        adresse: "Fès",
      },
      {
        nom: "BENKIRANE",
        prenom: "Salma",
        ppr: "456784",
        tel: "0611000104",
        mail: "salma.benkirane@sante.gov.ma",
        adresse: "Marrakech",
      },
      {
        nom: "AZIZI",
        prenom: "Rachid",
        ppr: "456785",
        tel: "0611000105",
        mail: "rachid.azizi@sante.gov.ma",
        adresse: "Tanger",
      },
      {
        nom: "LAKHDAR",
        prenom: "Nadia",
        ppr: "456786",
        tel: "0611000106",
        mail: "nadia.lakhdar@sante.gov.ma",
        adresse: "Oujda",
      },
    ] as const;
    for (let i = 0; i < extraAgents.length; i += 1) {
      const a = extraAgents[i];
      const grade = gradeRows[i % Math.max(1, gradeRows.length)];
      if (!grade) continue;
      await prisma.fonctionnaire.upsert({
        where: { ppr: a.ppr },
        update: {
          nom: a.nom,
          prenom: a.prenom,
          tel: a.tel,
          mail: a.mail,
          adresse: a.adresse,
          idGrade: grade.idGrade,
          isSeed: true,
        },
        create: {
          nom: a.nom,
          prenom: a.prenom,
          ppr: a.ppr,
          tel: a.tel,
          mail: a.mail,
          adresse: a.adresse,
          idGrade: grade.idGrade,
          isSeed: true,
        },
      });
    }
  }

  const ahmed = await prisma.fonctionnaire.findUnique({
    where: { ppr: "123456" },
  });
  const zahra = await prisma.fonctionnaire.findUnique({
    where: { ppr: "234567" },
  });

  const profilF = await prisma.profil.findUniqueOrThrow({
    where: { libelleProfil: "FONCTIONNAIRE" },
  });
  const profilS = await prisma.profil.findUniqueOrThrow({
    where: { libelleProfil: "SECRETAIRE" },
  });
  const profilC = await prisma.profil.findUniqueOrThrow({
    where: { libelleProfil: "CHEF" },
  });

  const demoPass = hashPassword("demo2024");

  const users = [
    {
      username: "fonctionnaire@sante.gov.ma",
      idProfil: profilF.idProfil,
      idFonc: ahmed?.idFonc,
      displayName: "Dr. Ahmed Alaoui",
      roleLabel: "Médecin Spécialiste",
      photoUrl:
        "https://api.dicebear.com/9.x/notionists/svg?seed=AhmedAlaoui&backgroundColor=b6e3f4",
    },
    {
      username: "secretaire@sante.gov.ma",
      idProfil: profilS.idProfil,
      idFonc: zahra?.idFonc,
      displayName: "Mme. Zahra Benali",
      roleLabel: "Secrétaire administrative",
      photoUrl:
        "https://api.dicebear.com/9.x/notionists/svg?seed=ZahraBenali&backgroundColor=c0aede",
    },
    {
      username: "chef@sante.gov.ma",
      idProfil: profilC.idProfil,
      idFonc: null as number | null | undefined,
      displayName: "M. Hassan Berrada",
      roleLabel: "Chef de service",
      photoUrl:
        "https://api.dicebear.com/9.x/notionists/svg?seed=HassanBerrada&backgroundColor=d1d4f9",
    },
  ];

  for (const u of users) {
    await prisma.utilisateur.upsert({
      where: { username: u.username },
      update: {
        pswHash: demoPass,
        idProfil: u.idProfil,
        idFonc: u.idFonc ?? null,
        displayName: u.displayName,
        roleLabel: u.roleLabel,
        photoUrl: u.photoUrl,
        active: true,
      },
      create: {
        username: u.username,
        pswHash: demoPass,
        idProfil: u.idProfil,
        idFonc: u.idFonc ?? null,
        displayName: u.displayName,
        roleLabel: u.roleLabel,
        photoUrl: u.photoUrl,
        active: true,
      },
    });
  }

  const secretaire = await prisma.utilisateur.findUniqueOrThrow({
    where: { username: "secretaire@sante.gov.ma" },
  });
  const chef = await prisma.utilisateur.findUniqueOrThrow({
    where: { username: "chef@sante.gov.ma" },
  });
  const fonctionnaireUser = await prisma.utilisateur.findUniqueOrThrow({
    where: { username: "fonctionnaire@sante.gov.ma" },
  });

  const statutMap = Object.fromEntries(
    (
      await prisma.statutMission.findMany()
    ).map((s) => [s.libelleStatut, s.idStatut]),
  );

  const UI_TO_DB: Record<string, string> = {
    "En attente": "EN_ATTENTE",
    Approuvé: "APPROUVEE",
    Refusé: "REFUSEE",
  };

  if (!ahmed) throw new Error("Agent Ahmed manquant");

  for (const m of missionsMock) {
    const paysVille = m.pays ?? "Maroc";
    const ville = await prisma.ville.findUnique({
      where: { libelle_pays: { libelle: m.ville, pays: paysVille } },
    });
    if (!ville) continue;
    const idStatut = statutMap[UI_TO_DB[m.statut]];
    if (!idStatut) continue;

    await prisma.mission.upsert({
      where: { codePublic: m.id },
      update: {
        objet: m.objet,
        site: m.site,
        service: m.service ?? m.destination,
        typeMission: m.typeMission ?? "NATIONALE",
        pays: m.pays ?? "Maroc",
        motifRefus: m.motifRefus ?? null,
        idStatut,
        idVille: ville.idVille,
        dateDepart: parseIso(m.dateDepart!),
        dateRetour: parseIso(m.dateRetour!),
        isCatalogue: true,
        idFonc: ahmed.idFonc,
      },
      create: {
        codePublic: m.id,
        objet: m.objet,
        site: m.site,
        service: m.service ?? m.destination,
        typeMission: m.typeMission ?? "NATIONALE",
        pays: m.pays ?? "Maroc",
        motifRefus: m.motifRefus ?? null,
        idStatut,
        idVille: ville.idVille,
        dateDepart: parseIso(m.dateDepart!),
        dateRetour: parseIso(m.dateRetour!),
        isCatalogue: true,
        createdBy: secretaire.idUser,
        idFonc: ahmed.idFonc,
        validatedBy:
          m.statut === "Approuvé" || m.statut === "Refusé"
            ? chef.idUser
            : null,
        dateValidation:
          m.statut === "Approuvé" || m.statut === "Refusé"
            ? new Date()
            : null,
      },
    });
  }

  const allSeedAgents = await prisma.fonctionnaire.findMany({
    where: { isSeed: true },
    orderBy: { idFonc: "asc" },
  });
  const allMoroccoCities = await prisma.ville.findMany({
    where: { pays: "Maroc" },
    orderBy: { idVille: "asc" },
  });
  const statuses = await prisma.statutMission.findMany();
  const byLabel = new Map(statuses.map((s) => [s.libelleStatut, s.idStatut]));
  const waiting = byLabel.get("EN_ATTENTE");
  const approved = byLabel.get("APPROUVEE");
  const refused = byLabel.get("REFUSEE");
  if (!waiting || !approved || !refused) {
    throw new Error("Statuts requis manquants (EN_ATTENTE/APPROUVEE/REFUSEE)");
  }

  const bulkMissions = Array.from({ length: 30 }).map((_, idx) => {
    const city = allMoroccoCities[idx % Math.max(1, allMoroccoCities.length)];
    const agent = allSeedAgents[idx % Math.max(1, allSeedAgents.length)];
    const y = 2025 + Math.floor(idx / 20);
    const month = (idx % 12) + 1;
    const day = ((idx * 2) % 24) + 1;
    const start = new Date(Date.UTC(y, month - 1, day));
    const end = new Date(start);
    end.setUTCDate(start.getUTCDate() + 2);
    const statusId =
      idx % 5 === 0 ? refused : idx % 3 === 0 ? waiting : approved;
    const code = `#MO-${y}-${String(7000 + idx)}`;
    return {
      code,
      city,
      agent,
      start,
      end,
      statusId,
      refusedReason:
        statusId === refused
          ? "Dossier incomplet (pièces justificatives manquantes)."
          : null,
      destination: `Mission terrain ${city?.libelle ?? "Maroc"}`,
    };
  });

  for (const m of bulkMissions) {
    if (!m.city || !m.agent) continue;
    await prisma.mission.upsert({
      where: { codePublic: m.code },
      update: {
        objet: `Inspection et suivi — ${m.city.libelle}`,
        site: m.city.libelle,
        service: "Direction régionale",
        typeMission: "NATIONALE",
        pays: "Maroc",
        motifRefus: m.refusedReason,
        idStatut: m.statusId,
        idVille: m.city.idVille,
        dateDepart: m.start,
        dateRetour: m.end,
        isCatalogue: true,
        idFonc: m.agent.idFonc,
      },
      create: {
        codePublic: m.code,
        objet: `Inspection et suivi — ${m.city.libelle}`,
        site: m.city.libelle,
        service: "Direction régionale",
        typeMission: "NATIONALE",
        pays: "Maroc",
        motifRefus: m.refusedReason,
        idStatut: m.statusId,
        idVille: m.city.idVille,
        dateDepart: m.start,
        dateRetour: m.end,
        isCatalogue: true,
        createdBy: secretaire.idUser,
        idFonc: m.agent.idFonc,
        validatedBy: m.statusId === waiting ? null : chef.idUser,
        dateValidation: m.statusId === waiting ? null : m.end,
      },
    });
  }

  const missionRows = await prisma.mission.findMany({
    orderBy: { dateCreation: "desc" },
    take: 12,
  });
  const notificationPayload = missionRows.map((mission, idx) => ({
    idUser: idx % 2 === 0 ? fonctionnaireUser.idUser : chef.idUser,
    idMission: mission.idMission,
    message:
      idx % 2 === 0
        ? `Mission ${mission.codePublic} mise à jour (${idx % 3 === 0 ? "Approuvée" : "En attente"}).`
        : `Nouvelle demande ${mission.codePublic} reçue pour validation.`,
    lu: idx % 3 === 0,
  }));
  for (const item of notificationPayload) {
    const existing = await prisma.notification.findFirst({
      where: {
        idUser: item.idUser,
        idMission: item.idMission,
        message: item.message,
      },
    });
    if (!existing) {
      await prisma.notification.create({
        data: {
          idUser: item.idUser,
          idMission: item.idMission,
          message: item.message,
          lu: item.lu,
        },
      });
    }
  }

  const auditSamples = missionRows.slice(0, 10).map((m, idx) => ({
    type: idx % 2 === 0 ? "CREATION" : "APPROBATION",
    userName: idx % 2 === 0 ? "Mme. Zahra Benali" : "M. Hassan Berrada",
    userRole: idx % 2 === 0 ? "SECRETAIRE" : "CHEF",
    missionCode: m.codePublic,
    detail:
      idx % 2 === 0
        ? "Demande saisie depuis le portail."
        : "Demande validée après revue.",
    idUser: idx % 2 === 0 ? secretaire.idUser : chef.idUser,
  }));
  for (const row of auditSamples) {
    const existing = await prisma.auditLog.findFirst({
      where: {
        type: row.type,
        missionCode: row.missionCode,
        userName: row.userName,
      },
    });
    if (!existing) {
      await prisma.auditLog.create({ data: row });
    }
  }

  console.log(
    "Seed OK — base enrichie: villes, agents, missions, notifications, audit logs.",
  );
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
