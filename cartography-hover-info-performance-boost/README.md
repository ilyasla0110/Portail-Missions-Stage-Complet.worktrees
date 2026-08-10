# Portail de Gestion des Missions

Application web — Ministère de la Santé (stage).

## Prérequis

- Node.js 20+
- PostgreSQL (local ou embarqué via `scripts/start-embedded-pg.js`)

## Lancer l'application

```bash
npm install
cp .env.example .env
npm run db:setup
npm run dev
```

`npm run dev` démarre maintenant PostgreSQL embarqué si aucune instance n'est disponible sur `localhost:5432`.

Ouvrir [http://localhost:3000](http://localhost:3000) → redirection vers la page de connexion.

Comptes démo (mot de passe `demo2024`) :

- `fonctionnaire@sante.gov.ma`
- `secretaire@sante.gov.ma`
- `chef@sante.gov.ma`

## Scripts utiles

| Commande | Rôle |
|----------|------|
| `npm run db:setup` | `db push` + seed |
| `npm run dev` | Démarre l'application et, si nécessaire, PostgreSQL embarqué |
| `npm run dev:db` | Démarre uniquement PostgreSQL embarqué |
| `npm run db:migrate` | Appliquer les migrations Prisma |
| `npm run db:seed` | Recharger les données démo |
| `node scripts/start-embedded-pg.js` | Postgres embarqué (user `postgres` / `admin123`) |

## Pages

| URL | Écran |
|-----|--------|
| `/login` | Connexion |
| `/dashboard` | Tableau de bord |
| `/dashboard/nouvelle-demande` | Nouvelle mission |
| `/dashboard/missions` | Liste des missions |
| `/dashboard/gestion` | Référentiels (villes, grades, agents) |

## Stack

- Next.js 15 (App Router)
- Tailwind CSS 4
- Lucide React (icônes)
- PostgreSQL + Prisma (schéma dans `prisma/`)
