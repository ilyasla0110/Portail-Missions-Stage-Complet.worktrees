# Authentification — recommandation Auth.js

## État actuel

Le portail utilise une **authentification Next.js custom** :

- API Routes (`/api/auth/login`, `/logout`, `/me`, `/photo`)
- Cookie HTTP-only `ms_user`
- Mots de passe hashés SHA-256 en PostgreSQL (`utilisateur.psw_hash`)
- Contrôle d’accès par profil (FONCTIONNAIRE / SECRETAIRE / CHEF)

Cela convient à la **démo / prototype**.

## Recommandation pour la production

Pour un déploiement réel (Ministère), migrer vers **[Auth.js](https://authjs.dev/)** (ex-NextAuth) avec Next.js App Router :

1. Provider **Credentials** branché sur PostgreSQL / Prisma  
2. Session **JWT** ou database session  
3. **`middleware.ts`** pour protéger `/dashboard/*` côté serveur  
4. Hash **bcrypt** / **argon2** (remplacer SHA-256)  
5. Options : SSO institutional, 2FA, rate-limit login  

La logique métier (rôles, permissions `hasPermission`, journal d’audit) reste inchangée : seul le transport de session change.
