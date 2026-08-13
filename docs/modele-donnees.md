# Modélisation — Gestion des ordres de mission

## Vue d'ensemble

Application web (Next.js + PostgreSQL) pour la gestion des demandes d'ordre de mission, avec trois profils : **Fonctionnaire**, **Secrétaire**, **Chef**.

```mermaid
erDiagram
    REGION ||--o{ VILLE : contient
    GRADE ||--o{ FONCTIONNAIRE : possede
    FONCTIONNAIRE ||--o| UTILISATEUR : lie_a
    PROFIL ||--o{ UTILISATEUR : definit
    UTILISATEUR ||--o{ MISSION : cree
    STATUT_MISSION ||--o{ MISSION : a
    VILLE ||--o{ MISSION : destination
    FACTURE ||--o| MISSION : facture
    MISSION ||--o{ HISTORIQUE_STATUT : trace
    UTILISATEUR ||--o{ NOTIFICATION : recoit

    REGION {
        int id_region PK
        string libelle
    }
    VILLE {
        int id_ville PK
        string libelle
        int id_region FK
    }
    GRADE {
        int id_grade PK
        string libelle_grade
        decimal prix
    }
    FONCTIONNAIRE {
        int id_fonc PK
        string nom
        string prenom
        string tel
        string mail
        date date_naiss
        string adresse
        float x
        float y
        int id_grade FK
    }
    PROFIL {
        int id_profil PK
        string libelle_profil
    }
    UTILISATEUR {
        int id_user PK
        int id_fonc FK
        string username
        string psw_hash
        int id_profil FK
        datetime last_connexion
        boolean active
    }
    STATUT_MISSION {
        int id_statut PK
        string libelle_statut
    }
    FACTURE {
        int id_facture PK
        string numero
        decimal montant
        date date_facture
    }
    MISSION {
        int id_mission PK
        int id_statut FK
        int id_facture FK
        int created_by FK
        datetime date_creation
        date date_depart
        date date_retour
        string site
        string objet
        date date_reponse
        int id_ville FK
        string motif_refus
        int validated_by FK
        datetime date_validation
    }
```

## Tables (PAGE 2 + extensions métier)

### Référentiels

| Table | Colonnes | Notes |
|-------|----------|-------|
| **region** | `id_region`, `libelle` | Note manuscrite : libellé (pas « région » en doublon) |
| **ville** | `id_ville`, `libelle`, `id_region` | Liée à une région |
| **grade** | `id_grade`, `libelle_grade`, `prix` | Indemnités / calcul statistiques |
| **profil** | `id_profil`, `libelle_profil` | Valeurs : `FONCTIONNAIRE`, `SECRETAIRE`, `CHEF` |
| **statut_mission** | `id_statut`, `libelle_statut` | Ex. : `BROUILLON`, `EN_ATTENTE`, `APPROUVEE`, `REFUSEE`, `ANNULEE` |

### Acteurs

| Table | Colonnes | Notes |
|-------|----------|-------|
| **fonctionnaire** | `id_fonc`, `nom`, `prenom`, `tel`, `mail`, `date_naiss`, `adresse`, `x`, `y`, **`id_grade`** | FK grade (note manuscrite) |
| **utilisateur** | `id_user`, **`id_fonc`**, `username`, `psw_hash`, **`id_profil`**, `last_connexion`, `active` | `active` : O/N → booléen ; mot de passe hashé (jamais en clair) |

Un fonctionnaire peut exister sans compte ; un compte secrétaire/chef peut être lié à un fonctionnaire ou `id_fonc` nullable selon politique RH (ici : **obligatoire** pour traçabilité, secrétaire = compte dédié).

### Missions

| Table | Colonnes | Notes |
|-------|----------|-------|
| **mission** | `id_mission`, **`id_statut`**, **`id_facture`**, **`created_by`** (FK user), `date_creation`, `date_depart`, `date_retour`, `site`, `objet`, `date_reponse`, **`id_ville`** | Corrections manuscrites : statut FK, retour (pas arrivée), ville FK, créateur user |
| **facture** | `id_facture`, `numero`, `montant`, `date_facture` | Référencée par mission (FK_Facture) — table absente du sujet mais nécessaire |
| **historique_statut** | `id`, `id_mission`, `id_statut`, `id_user`, `commentaire`, `date_changement` | Traçabilité approbation / refus (motif chef) |
| **notification** | `id`, `id_user`, `id_mission`, `message`, `lu`, `date_envoi` | Accord de demande → notification fonctionnaire |

### Champs métier ajoutés (fonctionnalités PAGE 1)

| Champ | Table | Pourquoi |
|-------|-------|----------|
| `motif_refus` | mission | Chef refuse avec motif |
| `validated_by`, `date_validation` | mission | Qui a approuvé/refusé et quand |
| `id_fonc` (bénéficiaire) | mission | Secrétaire crée pour un fonctionnaire choisi |
| `nb_journees` (calculé) | vue / requête | `date_retour - date_depart + 1` pour statistiques |

## Relations clés

```
region (1) ──< ville (N)
grade (1) ──< fonctionnaire (N)
fonctionnaire (1) ──< utilisateur (0..1)
profil (1) ──< utilisateur (N)
utilisateur (1) ──< mission.created_by (N)
utilisateur (1) ──< mission.validated_by (N)
statut_mission (1) ──< mission (N)
ville (1) ──< mission (N)
facture (0..1) ── mission (0..1)
fonctionnaire (1) ──< mission.id_fonc (N)   [bénéficiaire]
```

## Droits par profil (rappel CSFD)

| Profil | Droits principaux |
|--------|-------------------|
| **FONCTIONNAIRE** | Créer/consulter ses demandes, statut, stats perso, impression, notifications |
| **SECRETAIRE** | Créer pour un fonctionnaire, référentiels (CRUD), stats globales |
| **CHEF** | Consulter file d'attente, approuver/refuser + motif, stats |

## Statuts suggérés (workflow)

1. `BROUILLON` — brouillon fonctionnaire/secrétaire  
2. `EN_ATTENTE` — soumise, en attente chef  
3. `APPROUVEE` — validée → notification + facture possible  
4. `REFUSEE` — refusée avec `motif_refus`  
5. `ANNULEE` — annulation administrative  

## Index recommandés

- `mission(id_fonc, date_creation)` — liste par fonctionnaire  
- `mission(id_statut)` — file chef  
- `mission(date_depart, date_retour)` — filtres statistiques période  
- `utilisateur(username)` UNIQUE  
- `fonctionnaire(mail)` UNIQUE (optionnel)

## Prochaines étapes (projet)

1. ~~CSFD~~ — fait (fonctionnalités PAGE 1)  
2. **Modélisation** — ce document + `prisma/schema.prisma`  
3. Maquettes interfaces  
4. Développement Next.js (App Router) + API + auth par profil  
