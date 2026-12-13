# JobRadar · Coordination Codex et Claude Code

## 12 décembre 2026 · Lot 0

- **Branche de travail locale** `codex/lot-0-coordination`. Le contenu de départ correspond à `main` sur GitHub (`457fe18`, arbre `13a46ba1`).
- **GitHub** `JobRadar-CI/JobRadar` est accessible en lecture. GitHub le signale public. La création de branche a échoué avec une réponse 403. Aucun changement distant.
- **Branches** `main` et `refonte-v3` étaient visibles. `refonte-v3` est en avance d’un commit (`5719976`), qui correspond à la livraison Codex précédente. Le diff couvre l’interface, l’API de catalogue, le brouillon SQL et un test. Aucune PR ni modification distincte attribuable à Claude Code n’a été repérée dans ce dépôt.
- **Supabase** projet JobRadar actif. Le connecteur n’a listé aucune table dans `public`. Le schéma visible sur la branche V3 reste préparatoire.
- **Vercel** projet existant accessible. La recherche par URL GitHub n’a retourné aucun projet lié au dépôt de l’organisation. Le déploiement de production vérifié est celui déjà en service avant ce lot.
- **Références** ni `CLAUDE.md`, ni `docs/PROGRESS.md` distant, ni le cahier des charges, ni le lot des 13 maquettes n’ont été retrouvés. Les 29 images locales sont des captures de recette V3. Le dossier de travail garde les documents de coordination localement.
- **Contrôles** compilation Next.js réussie, export de démonstration, scénarios de régression et intégrité Git vérifiés sur la base V2 correspondant à `main`.

## Décisions à préserver

1. Interface adaptative sur ordinateur et smartphone. Une largeur de 480 px au maximum peut convenir à un composant, sans limiter l’espace de travail sur ordinateur.
2. La V3 éprouvée utilise un catalogue fictif et un assistant local dépendant du navigateur, avec une aide guidée. Le fournisseur d’IA, la source d’offres réelles et la tarification restent des décisions à valider.
3. L’API de catalogue et le schéma préparatoire de V3 sont distincts d’une intégration de production. Les contrôles réels des droits Supabase doivent se faire dans un environnement isolé.
4. Branches dédiées, revue GitHub, tests ciblés et mise à jour de ce journal avant remise. Aucun déploiement de production, aucune suppression et aucune dépense sans autorisation. Aucun secret dans Git.

## Pilotage proposé · onze lots, de 0 à 10

Ordre provisoire à confronter au cahier des charges et à la numérotation de Claude Code dès réception.

| Lot | Périmètre | Critère de sortie |
| --- | --- | --- |
| 0 | Sources, accès, branches, référentiel des décisions et coordination | Documents et 13 maquettes inventoriés, `AGENTS.md` dérivé de `CLAUDE.md`, base compilée et accès en écriture vérifié. |
| 1 | Design system, navigation et écrans adaptatifs | Maquettes reliées aux écrans, revue ordinateur et smartphone, contrôle clavier et réduction des mouvements. |
| 2 | Catalogue, recherche, filtres et détail | Recherche testée avec données de démonstration, filtres conservés au retour, états vides et erreurs vérifiés. |
| 3 | Supabase, authentification et séparation des données | Tests anon et deux comptes isolés, droits par ligne vérifiés en environnement de test. |
| 4 | Profil candidat, CV et données de préférence | Création, modification et persistance vérifiées pour un compte de test. |
| 5 | Recommandations et compatibilité | Facteurs de score explicables, données manquantes et mode simulé clairement indiqués. |
| 6 | Favoris et suivi des candidatures | Scénarios de sauvegarde, changement de statut et relance vérifiés. |
| 7 | Alertes et filtres enregistrés | Critères, activation, désactivation et fréquence vérifiés avant envoi réel. |
| 8 | Assistant et préparation aux entretiens | Réponse contextualisée vérifiée, avec gestion d’indisponibilité. Décision fournisseur requise pour une intégration réelle. |
| 9 | Abonnement, administration et supervision | Rôles et accès testés. Tarifs et éventuelle facturation soumis à validation. |
| 10 | Recette, performance, accessibilité et préparation de mise en ligne | Tests de bout en bout et prévisualisation revus. Toute promotion en production reste soumise à autorisation. |

## Reprise avec Claude Code

Indiquer la branche et le dernier commit de ses travaux, puis joindre les références officielles. Après lecture, relever par fichier et section les divergences avec les décisions ci-dessus et en déduire `AGENTS.md`. Reprendre le journal sur une branche distante lorsque l’accès en écriture est rétabli et que la visibilité du dépôt a été confirmée.

## Mise à jour du 12 décembre · Documents retrouvés et décisions

- Visibilité publique confirmée par le responsable. Nouvelle tentative de création de branche refusée par GitHub (403, accès de l’intégration). Le connecteur ne voit aucune installation GitHub avec les droits nécessaires. La coordination reste sur la branche locale dédiée.
- Lecture intégrale du `CLAUDE.md` d’origine et du `PROMPT_CLAUDE_CODE.md` retrouvés sur le poste. `CLAUDE.md` et `AGENTS.md` sont désormais synchronisés, avec la section 0 qui fixe les décisions validées. Le « Plan de structuration complet » cité reste à fournir.
- Une planche mobile contient bien **13 écrans**. Les 13 fichiers PNG distincts et `maquettes.html` restent à confirmer. La planche montre le parcours mobile, sans établir de référence de largeur ordinateur. Le dernier commit de Claude Code reste à identifier.
- Divergences à arbitrer : la limite de 480 px sur ordinateur est écartée. Anthropic et Techmap sont des propositions, et la démonstration utilise actuellement Gemini Nano local et des offres fictives. Les tarifs de la démo, les propositions de la charte et les pass 1 000 / 3 000 FCFA de la planche divergent. Aucun prix réel ni fournisseur n’a été choisi.
- La démo est préservée et bénéficie d’un accès explicite via `/demo`. Un fichier `.env.example` sans valeur et les règles d’exclusion des fichiers locaux sont prêts. Le passage à TypeScript strict, pnpm, ESLint/Prettier, Vitest/Playwright, la CI et les aperçus automatiques restent ouverts.
- La compilation Next.js et le test HTTP local ont réussi : `/demo` redirige vers la démo, qui répond 200. La génération du verrou pnpm hors ligne a été bloquée par une erreur Windows de création de lien symbolique dans le magasin pnpm.

### Plan de référence · Section 17 de CLAUDE.md

Ce plan reprend la numérotation du dossier technique et remplace le tableau provisoire.

| Lot | Livrable |
| --- | --- |
| 0 | Fondations, accès, TypeScript strict, pnpm, outillage de qualité et de tests, CI, prévisualisation et conservation de la démo. |
| 1 | Design system, navigation, accueil et socle PWA. Vérification mobile et ordinateur. |
| 2 | Supabase, migrations, RLS, authentification et profil de base, d’abord en environnement isolé. |
| 3 | Dépôt, extraction et analyse du CV, puis questions ciblées. |
| 4 | CV réécrit avec comparaison avant/après et génération PDF après validation. |
| 5 | Catalogue et pipeline d’offres. Tester d’abord avec un adaptateur factice et faire valider la source avant utilisation réelle. |
| 6 | Matching expliqué, tableau de bord, liste, fiche et favoris. Conserver la démo jusqu’à autorisation explicite. |
| 7 | Assistant Radar, préparation des candidatures et suivi. Utiliser des simulations tant que le fournisseur et les dépenses ne sont pas validés. |
| 8 | Quotas et paiement en mode test sous réserve de validation des tarifs, du prestataire et des frais. |
| 9 | Accès hors ligne et notifications avec consentement. |
| 10 | Administration, sécurité, observabilité et recette. Toute mise en production exige une autorisation explicite. |

### Coordination sur GitHub

- Accès en écriture confirmé par la création et la mise à jour de `codex/lot-0-coordination` dans le dépôt de l’organisation.
- [PR brouillon #1](https://github.com/JobRadar-CI/JobRadar/pull/1) ouverte pour la revue croisée. Le commit distant `757e339` reprend à l’identique l’arbre local de `ef7d045` avec `main` pour parent.
- Le lot 0 reste en cours. Génération du verrou pnpm hors ligne non vérifiée, outillage CI à terminer, aperçu automatique de PR à établir, fichiers individuels des maquettes et dernier commit de Claude Code à recevoir. Le lot 1 reste en attente de ces prérequis.
- Reprise Claude Code : vérifier les changements de la PR et signaler tout chevauchement dans ce journal avant de démarrer un autre lot. Aucune fusion, promotion ou modification des connexions de production.

### Fondations vérifiées pour la revue

- pnpm 9.15.9 déclaré et verrou généré. Les points d’entrée Next.js sont en TypeScript strict. Le JavaScript du prototype reste isolé pour préserver la démo.
- ESLint, Prettier, Vitest et Playwright sont configurés. Lint, vérification TypeScript, régression de la démo, compilation et deux scénarios navigateur locaux à 390 et 1440 px sont passés.
- Le workflow de PR emploie un runner standard du dépôt public, en lecture et sans secrets. Le lien automatique GitHub–Vercel reste distinct de la prévisualisation manuelle, sans changement de configuration du projet en production.
- Aucune autre branche Claude Code trouvée au contrôle des références distantes. La référence du collaborateur et les fichiers individuels des maquettes restent à recevoir. Revoir le conflit potentiel sur le layout entre la V3 existante et la migration TypeScript avant toute fusion.

## 13 décembre 2026 · Reprise par Claude Code (lot 0)

### Inventaire

- **GitHub** `JobRadar-CI/JobRadar`, accès en écriture via `gh` (compte du responsable). Branches distantes : `main` (`457fe18`), `codex/lot-0-coordination`, `feat/1-frontend-foundation`, `feat/1-public-home-pwa`, `design/services-premium-20261212`, `refonte-v3`. PR ouvertes : #1 (lot 0, CI `checks` verte, fusionnable), #2, #3 et #5 en brouillon. Aucune ressource supprimée ni réinitialisée.
- **Vercel** CLI installée, session non connectée sur le poste : inventaire du projet et liaison GitHub à faire après `vercel login`. Aucun contrôle Vercel n’apparaît sur la PR #1 : le dépôt de l’organisation n’est pas encore relié à un projet Vercel.
- **Supabase** CLI non encore installée sur le poste (prévue en dépendance de développement au lot 2). Inventaire des projets à faire après connexion.
- **Maquettes** toujours absentes du dépôt. Le responsable doit les fournir ; les écrans sans maquette seront dérivés des maquettes existantes et signalés pour validation.

### Contrôles locaux sur `codex/lot-0-coordination`

- `pnpm install --frozen-lockfile`, `lint`, `typecheck`, `test` et `build` réussis avec pnpm 9.15.9 (version du projet), sous Windows.
- pnpm 12 installé globalement sur le poste ne peut pas basculer automatiquement vers 9.15.9 (erreur de chemin Windows) et applique une règle `minimumReleaseAge` qui refuse `caniuse-lite@1.0.30001833` (publié le 12/12). Contournement local : `npx pnpm@9.15.9 …`. Règle de sécurité non désactivée.

### Reste à faire pour clore le lot 0

1. Connexion Vercel (`vercel login`, action humaine), puis liaison du projet au dépôt et aperçu de PR vert.
2. Connexion Supabase et inventaire des projets.
3. Fusion de la PR #1 sur `main` : autorisation explicite requise (§0 de `CLAUDE.md`).

### Vercel (13/12)

- Compte `zarclentrepreneur-2170` (plan Hobby). Projet historique `jobradar-v1-demo-7f2c` conservé tel quel (démo statique, non relié à Git, région `iad1`).
- Nouveau projet **`jobradar`** créé (préréglage Next.js), relié à `JobRadar-CI/JobRadar`, branche de production `main`. Connexion GitHub du compte Vercel et application Vercel installées sur l’organisation par le responsable.
- Fonctions placées à Paris (`cdg1`) via `vercel.json`.
- PR #1 fusionnée sur `main` le 13/12 avec l’accord du responsable.

### Maquettes (13/12)

- Planche des 13 écrans fournie par le responsable, découpée en `docs/design/maquettes/s01…s13` (390 × 844) avec la galerie `maquettes.html`.
- Les écrans sans maquette (connexion, profil, filtres, détail de candidature, pages légales, états, admin, versions ordinateur) sont dérivés de la planche ; liste dans `docs/design/maquettes/README.md`, validation au fil des PR.
- La planche (s13) montre Gratuit / Pass 7 jours 1 000 FCFA / Pass Mensuel 3 000 FCFA, cohérent avec les valeurs provisoires du §12. Grille définitive toujours à confirmer.

## 13 décembre 2026 · Lot 1 · Design system et squelette (branche `feat/1-design-system`)

### Fait

- Tailwind CSS v4 + tokens §6 (`app/globals.css`), polices Poppins (700–900) et Inter via `next/font`.
- Logo radar en SVG clair et sombre (`public/brand/`), favicon, icône Apple, icônes PWA 192/512 + maskable.
- Primitives `components/ui/` : `Button`/`ButtonLink` (taille `compact` pour deux pilules côte à côte), `Card`, `Chip`, `ScoreRing` (remplissage animé), `Input`, `OtpInput`, `TabBar`, `Fab`, `Stepper`, `Skeleton`, `Toast`, `EmptyState`. Inventaire visuel sur `/kit` (non indexé).
- Accueil public fidèle à la maquette 1 : bandeau d’installation (`beforeinstallprompt` Android, instructions iPhone), en-tête, accroche, deux actions, conversation Radar en cascade. Mise en page deux colonnes sur ordinateur.
- Layouts `(public)` et `(app)` : barre d’onglets en bas sur téléphone, rail latéral dès 1024 px, bouton « Demander à Radar ». Pages d’attente pour inscription, connexion, recruteurs, accueil, offres, candidatures, profil, radar.
- Manifest (`app/manifest.ts`) et service worker minimal (`public/sw.js`, enregistré en production). Le cache hors ligne arrive au lot 9.
- Animations CSS 150–250 ms, transitions de page (glissement + View Transitions entre documents), toutes neutralisées par `prefers-reduced-motion`.
- Tests : Vitest (score, manifeste), Playwright 390 px (accroche, cibles 44 px, absence de défilement horizontal, manifeste, réduction des animations, barre d’onglets).
- `/` sert désormais le nouvel accueil ; la démo reste sur `/demo`. Le composant `Prototype` (ancienne démo sur `/`) est retiré.

### Décisions

- Petit texte vert : nouveau token `--color-mint-700` (#0B7F5D, 5:1 sur blanc) car `--mint-600` n’atteint que 3,4:1 (AA impossible sous 24 px). `--mint-600` reste utilisé pour les grands titres (« Radar »).
- Corps de texte gardé à 16 px (accessibilité) même si la maquette est plus dense.
- Les PR #2 et #3 de Codex sont remplacées par ce lot : le commit « landing et PWA » de la PR #3 est vide sur GitHub (le travail est resté dans la copie locale de Codex). Leur fermeture est à décider par le responsable.

### Reste à faire

- Vérifier l’installation sur un vrai téléphone Android et mesurer le JS du premier chargement (budget 200 Ko) sur l’aperçu Vercel.

### Questions

- Le brief du 13/12 demande de fusionner chaque lot une fois vert et de déployer en production, alors que la §0 de `CLAUDE.md` exige une autorisation explicite pour toute fusion qui touche la production. Tant que la §0 n’est pas modifiée, chaque fusion sur `main` est soumise au responsable.
