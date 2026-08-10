-- Alignement schéma fonctionnalités (audit, photos, type mission, villes pays…)
-- Déjà appliqué en démo via `prisma db push` ; migration de référence.

ALTER TABLE "ville" ADD COLUMN IF NOT EXISTS "pays" VARCHAR(100) NOT NULL DEFAULT 'Maroc';
ALTER TABLE "ville" ADD COLUMN IF NOT EXISTS "is_seed" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "fonctionnaire" ADD COLUMN IF NOT EXISTS "ppr" VARCHAR(20);
ALTER TABLE "fonctionnaire" ADD COLUMN IF NOT EXISTS "photo_url" TEXT;
ALTER TABLE "fonctionnaire" ADD COLUMN IF NOT EXISTS "is_seed" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "utilisateur" ADD COLUMN IF NOT EXISTS "photo_url" TEXT;
ALTER TABLE "utilisateur" ADD COLUMN IF NOT EXISTS "display_name" VARCHAR(120);
ALTER TABLE "utilisateur" ADD COLUMN IF NOT EXISTS "role_label" VARCHAR(80);

ALTER TABLE "mission" ADD COLUMN IF NOT EXISTS "code_public" VARCHAR(40);
ALTER TABLE "mission" ADD COLUMN IF NOT EXISTS "type_mission" VARCHAR(20) NOT NULL DEFAULT 'NATIONALE';
ALTER TABLE "mission" ADD COLUMN IF NOT EXISTS "pays" VARCHAR(100);
ALTER TABLE "mission" ADD COLUMN IF NOT EXISTS "service" VARCHAR(200);
ALTER TABLE "mission" ADD COLUMN IF NOT EXISTS "is_catalogue" BOOLEAN NOT NULL DEFAULT false;

CREATE TABLE IF NOT EXISTS "audit_log" (
  "id" SERIAL PRIMARY KEY,
  "type" VARCHAR(40) NOT NULL,
  "user_name" VARCHAR(120) NOT NULL,
  "user_role" VARCHAR(40) NOT NULL,
  "mission_code" VARCHAR(40),
  "detail" TEXT,
  "id_user" INTEGER,
  "date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX IF NOT EXISTS "fonctionnaire_ppr_key" ON "fonctionnaire"("ppr");
CREATE UNIQUE INDEX IF NOT EXISTS "mission_code_public_key" ON "mission"("code_public");
CREATE INDEX IF NOT EXISTS "audit_log_date_idx" ON "audit_log"("date");
CREATE INDEX IF NOT EXISTS "audit_log_mission_code_idx" ON "audit_log"("mission_code");
