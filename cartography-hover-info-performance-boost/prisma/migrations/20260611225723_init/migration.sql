-- CreateTable
CREATE TABLE "region" (
    "id_region" SERIAL NOT NULL,
    "libelle" VARCHAR(100) NOT NULL,

    CONSTRAINT "region_pkey" PRIMARY KEY ("id_region")
);

-- CreateTable
CREATE TABLE "ville" (
    "id_ville" SERIAL NOT NULL,
    "libelle" VARCHAR(100) NOT NULL,
    "id_region" INTEGER NOT NULL,

    CONSTRAINT "ville_pkey" PRIMARY KEY ("id_ville")
);

-- CreateTable
CREATE TABLE "grade" (
    "id_grade" SERIAL NOT NULL,
    "libelle_grade" VARCHAR(80) NOT NULL,
    "prix" DECIMAL(12,2) NOT NULL,

    CONSTRAINT "grade_pkey" PRIMARY KEY ("id_grade")
);

-- CreateTable
CREATE TABLE "fonctionnaire" (
    "id_fonc" SERIAL NOT NULL,
    "nom" VARCHAR(80) NOT NULL,
    "prenom" VARCHAR(80) NOT NULL,
    "tel" VARCHAR(20),
    "mail" VARCHAR(120),
    "date_naiss" DATE,
    "adresse" VARCHAR(255),
    "x" DOUBLE PRECISION,
    "y" DOUBLE PRECISION,
    "id_grade" INTEGER NOT NULL,

    CONSTRAINT "fonctionnaire_pkey" PRIMARY KEY ("id_fonc")
);

-- CreateTable
CREATE TABLE "profil" (
    "id_profil" SERIAL NOT NULL,
    "libelle_profil" VARCHAR(40) NOT NULL,

    CONSTRAINT "profil_pkey" PRIMARY KEY ("id_profil")
);

-- CreateTable
CREATE TABLE "utilisateur" (
    "id_user" SERIAL NOT NULL,
    "id_fonc" INTEGER,
    "username" VARCHAR(60) NOT NULL,
    "psw_hash" VARCHAR(255) NOT NULL,
    "id_profil" INTEGER NOT NULL,
    "last_connexion" TIMESTAMP(3),
    "active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "utilisateur_pkey" PRIMARY KEY ("id_user")
);

-- CreateTable
CREATE TABLE "statut_mission" (
    "id_statut" SERIAL NOT NULL,
    "libelle_statut" VARCHAR(40) NOT NULL,

    CONSTRAINT "statut_mission_pkey" PRIMARY KEY ("id_statut")
);

-- CreateTable
CREATE TABLE "facture" (
    "id_facture" SERIAL NOT NULL,
    "numero" VARCHAR(40) NOT NULL,
    "montant" DECIMAL(12,2) NOT NULL,
    "date_facture" DATE NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "facture_pkey" PRIMARY KEY ("id_facture")
);

-- CreateTable
CREATE TABLE "mission" (
    "id_mission" SERIAL NOT NULL,
    "id_statut" INTEGER NOT NULL,
    "id_facture" INTEGER,
    "created_by" INTEGER NOT NULL,
    "id_fonc" INTEGER NOT NULL,
    "date_creation" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "date_depart" DATE NOT NULL,
    "date_retour" DATE NOT NULL,
    "site" VARCHAR(200),
    "objet" TEXT NOT NULL,
    "date_reponse" DATE,
    "id_ville" INTEGER NOT NULL,
    "motif_refus" TEXT,
    "validated_by" INTEGER,
    "date_validation" TIMESTAMP(3),

    CONSTRAINT "mission_pkey" PRIMARY KEY ("id_mission")
);

-- CreateTable
CREATE TABLE "historique_statut" (
    "id" SERIAL NOT NULL,
    "id_mission" INTEGER NOT NULL,
    "id_statut" INTEGER NOT NULL,
    "id_user" INTEGER NOT NULL,
    "commentaire" TEXT,
    "date_changement" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "historique_statut_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notification" (
    "id" SERIAL NOT NULL,
    "id_user" INTEGER NOT NULL,
    "id_mission" INTEGER,
    "message" VARCHAR(500) NOT NULL,
    "lu" BOOLEAN NOT NULL DEFAULT false,
    "date_envoi" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notification_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "fonctionnaire_mail_key" ON "fonctionnaire"("mail");

-- CreateIndex
CREATE UNIQUE INDEX "profil_libelle_profil_key" ON "profil"("libelle_profil");

-- CreateIndex
CREATE UNIQUE INDEX "utilisateur_id_fonc_key" ON "utilisateur"("id_fonc");

-- CreateIndex
CREATE UNIQUE INDEX "utilisateur_username_key" ON "utilisateur"("username");

-- CreateIndex
CREATE UNIQUE INDEX "statut_mission_libelle_statut_key" ON "statut_mission"("libelle_statut");

-- CreateIndex
CREATE UNIQUE INDEX "facture_numero_key" ON "facture"("numero");

-- CreateIndex
CREATE UNIQUE INDEX "mission_id_facture_key" ON "mission"("id_facture");

-- CreateIndex
CREATE INDEX "mission_id_fonc_date_creation_idx" ON "mission"("id_fonc", "date_creation");

-- CreateIndex
CREATE INDEX "mission_id_statut_idx" ON "mission"("id_statut");

-- CreateIndex
CREATE INDEX "mission_date_depart_date_retour_idx" ON "mission"("date_depart", "date_retour");

-- CreateIndex
CREATE INDEX "notification_id_user_lu_idx" ON "notification"("id_user", "lu");

-- AddForeignKey
ALTER TABLE "ville" ADD CONSTRAINT "ville_id_region_fkey" FOREIGN KEY ("id_region") REFERENCES "region"("id_region") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fonctionnaire" ADD CONSTRAINT "fonctionnaire_id_grade_fkey" FOREIGN KEY ("id_grade") REFERENCES "grade"("id_grade") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "utilisateur" ADD CONSTRAINT "utilisateur_id_fonc_fkey" FOREIGN KEY ("id_fonc") REFERENCES "fonctionnaire"("id_fonc") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "utilisateur" ADD CONSTRAINT "utilisateur_id_profil_fkey" FOREIGN KEY ("id_profil") REFERENCES "profil"("id_profil") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mission" ADD CONSTRAINT "mission_id_statut_fkey" FOREIGN KEY ("id_statut") REFERENCES "statut_mission"("id_statut") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mission" ADD CONSTRAINT "mission_id_facture_fkey" FOREIGN KEY ("id_facture") REFERENCES "facture"("id_facture") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mission" ADD CONSTRAINT "mission_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "utilisateur"("id_user") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mission" ADD CONSTRAINT "mission_validated_by_fkey" FOREIGN KEY ("validated_by") REFERENCES "utilisateur"("id_user") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mission" ADD CONSTRAINT "mission_id_fonc_fkey" FOREIGN KEY ("id_fonc") REFERENCES "fonctionnaire"("id_fonc") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mission" ADD CONSTRAINT "mission_id_ville_fkey" FOREIGN KEY ("id_ville") REFERENCES "ville"("id_ville") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "historique_statut" ADD CONSTRAINT "historique_statut_id_mission_fkey" FOREIGN KEY ("id_mission") REFERENCES "mission"("id_mission") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "historique_statut" ADD CONSTRAINT "historique_statut_id_statut_fkey" FOREIGN KEY ("id_statut") REFERENCES "statut_mission"("id_statut") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "historique_statut" ADD CONSTRAINT "historique_statut_id_user_fkey" FOREIGN KEY ("id_user") REFERENCES "utilisateur"("id_user") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notification" ADD CONSTRAINT "notification_id_user_fkey" FOREIGN KEY ("id_user") REFERENCES "utilisateur"("id_user") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notification" ADD CONSTRAINT "notification_id_mission_fkey" FOREIGN KEY ("id_mission") REFERENCES "mission"("id_mission") ON DELETE SET NULL ON UPDATE CASCADE;
