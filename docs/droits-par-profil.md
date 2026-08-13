# Droits d'accès par profil

## Comptes démo (mot de passe : `demo2024`)

| Email | Profil |
|-------|--------|
| `fonctionnaire@sante.gov.ma` | FONCTIONNAIRE |
| `secretaire@sante.gov.ma` | SECRETAIRE |
| `chef@sante.gov.ma` | CHEF |

## Matrice des droits

| Fonctionnalité | Fonctionnaire | Secrétaire | Chef |
|----------------|:-------------:|:----------:|:----:|
| Connexion | ✓ | ✓ | ✓ |
| Tableau de bord (ses missions) | ✓ | ✓ (global) | ✓ (validations) |
| Nouvelle demande (pour soi) | ✓ | — | — |
| Nouvelle demande (pour un agent) | — | ✓ | — |
| Gestion référentiels | — | ✓ | — |
| Validations approuver/refuser | — | — | ✓ |
| Impression ordre de mission | ✓ | — | — |
| Statistiques personnelles | ✓ | — | — |
| Statistiques globales | — | ✓ | ✓ |
| Notifications accord | ✓ | ✓ | — |

## Pages par profil

- **Fonctionnaire** : `/dashboard`, `/dashboard/missions`, `/dashboard/nouvelle-demande`
- **Secrétaire** : + `/dashboard/gestion`
- **Chef** : `/dashboard`, `/dashboard/validations`, `/dashboard/missions` (pas de création ni gestion)

L'accès aux URLs non autorisées redirige vers `/dashboard`.
