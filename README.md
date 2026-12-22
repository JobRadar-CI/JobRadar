# JobRadar

PWA pour les chercheurs d’emploi de Côte d’Ivoire : CV amélioré, offres avec score expliqué, aide à la candidature et suivi, accompagnés par l’agent « Radar ». Un espace recruteur et un back-office complètent le service. En ligne : https://jobradar-ci.app

Règles de développement : `CLAUDE.md`. Journal : `docs/PROGRESS.md`. Ce qui reste à fournir : `docs/A_FOURNIR.md`.

## Démarrer

Node.js 24 et pnpm 9.

```sh
pnpm install
cp .env.example .env.local   # remplir avec les valeurs de jobradar-dev
pnpm dev
```

Sans variables, les pages publiques fonctionnent et chaque service absent affiche un message clair.

## Vérifier

```sh
pnpm lint && pnpm typecheck && pnpm format:check && pnpm test
pnpm build && pnpm test:e2e
supabase db start && supabase test db   # règles d’accès (Docker requis)
```

La CI GitHub lance ces contrôles sur chaque pull request.

## Organisation

- `app/` : pages et routes (Next.js, App Router) ; `components/` : interface.
- `lib/` : agent, offres, CV, paiements, sécurité, accès Supabase.
- `supabase/migrations/` : toute modification de la base ; d’abord sur jobradar-dev.
- `docs/branchements/` : mode d’emploi des services externes.
- `tests/` : unitaires (Vitest) et parcours (Playwright).

## Services externes

Les variables sont listées dans `.env.example`. Aucune clé ne doit entrer dans le dépôt, qui est public.
