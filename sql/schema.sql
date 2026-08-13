-- DDL PostgreSQL — Gestion des ordres de mission
-- Généré à partir du sujet (PAGE 2) + extensions métier (PAGE 1)

CREATE TABLE region (
    id_region   SERIAL PRIMARY KEY,
    libelle     VARCHAR(100) NOT NULL
);

CREATE TABLE ville (
    id_ville    SERIAL PRIMARY KEY,
    libelle     VARCHAR(100) NOT NULL,
    id_region   INT NOT NULL REFERENCES region(id_region)
);

CREATE TABLE grade (
    id_grade        SERIAL PRIMARY KEY,
    libelle_grade   VARCHAR(80) NOT NULL,
    prix            NUMERIC(12, 2) NOT NULL
);

CREATE TABLE fonctionnaire (
    id_fonc     SERIAL PRIMARY KEY,
    nom         VARCHAR(80) NOT NULL,
    prenom      VARCHAR(80) NOT NULL,
    tel         VARCHAR(20),
    mail        VARCHAR(120) UNIQUE,
    date_naiss  DATE,
    adresse     VARCHAR(255),
    x           DOUBLE PRECISION,
    y           DOUBLE PRECISION,
    id_grade    INT NOT NULL REFERENCES grade(id_grade)
);

CREATE TABLE profil (
    id_profil       SERIAL PRIMARY KEY,
    libelle_profil  VARCHAR(40) NOT NULL UNIQUE
);

CREATE TABLE utilisateur (
    id_user         SERIAL PRIMARY KEY,
    id_fonc         INT UNIQUE REFERENCES fonctionnaire(id_fonc),
    username        VARCHAR(60) NOT NULL UNIQUE,
    psw_hash        VARCHAR(255) NOT NULL,
    id_profil       INT NOT NULL REFERENCES profil(id_profil),
    last_connexion  TIMESTAMP,
    active          BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE statut_mission (
    id_statut       SERIAL PRIMARY KEY,
    libelle_statut  VARCHAR(40) NOT NULL UNIQUE
);

CREATE TABLE facture (
    id_facture      SERIAL PRIMARY KEY,
    numero          VARCHAR(40) NOT NULL UNIQUE,
    montant         NUMERIC(12, 2) NOT NULL,
    date_facture    DATE NOT NULL DEFAULT CURRENT_DATE
);

CREATE TABLE mission (
    id_mission      SERIAL PRIMARY KEY,
    id_statut       INT NOT NULL REFERENCES statut_mission(id_statut),
    id_facture      INT UNIQUE REFERENCES facture(id_facture),
    created_by      INT NOT NULL REFERENCES utilisateur(id_user),
    id_fonc         INT NOT NULL REFERENCES fonctionnaire(id_fonc),
    date_creation   TIMESTAMP NOT NULL DEFAULT NOW(),
    date_depart     DATE NOT NULL,
    date_retour     DATE NOT NULL,
    site            VARCHAR(200),
    objet           TEXT NOT NULL,
    date_reponse    DATE,
    id_ville        INT NOT NULL REFERENCES ville(id_ville),
    motif_refus     TEXT,
    validated_by    INT REFERENCES utilisateur(id_user),
    date_validation TIMESTAMP,
    CONSTRAINT chk_dates CHECK (date_retour >= date_depart)
);

CREATE TABLE historique_statut (
    id              SERIAL PRIMARY KEY,
    id_mission      INT NOT NULL REFERENCES mission(id_mission) ON DELETE CASCADE,
    id_statut       INT NOT NULL REFERENCES statut_mission(id_statut),
    id_user         INT NOT NULL REFERENCES utilisateur(id_user),
    commentaire     TEXT,
    date_changement TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE notification (
    id          SERIAL PRIMARY KEY,
    id_user     INT NOT NULL REFERENCES utilisateur(id_user) ON DELETE CASCADE,
    id_mission  INT REFERENCES mission(id_mission) ON DELETE SET NULL,
    message     VARCHAR(500) NOT NULL,
    lu          BOOLEAN NOT NULL DEFAULT FALSE,
    date_envoi  TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_mission_fonc_date ON mission(id_fonc, date_creation);
CREATE INDEX idx_mission_statut ON mission(id_statut);
CREATE INDEX idx_mission_periode ON mission(date_depart, date_retour);
CREATE INDEX idx_notification_user ON notification(id_user, lu);

-- Données initiales (référentiels)
INSERT INTO profil (libelle_profil) VALUES
    ('FONCTIONNAIRE'),
    ('SECRETAIRE'),
    ('CHEF');

INSERT INTO statut_mission (libelle_statut) VALUES
    ('BROUILLON'),
    ('EN_ATTENTE'),
    ('APPROUVEE'),
    ('REFUSEE'),
    ('ANNULEE');
