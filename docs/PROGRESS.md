# JobRadar · Coordination Codex et Claude Code

## Simplicité et page d’accueil (23 décembre 2026)

- **Fait** : « Ma recherche » en trois étapes avec métiers à toucher ; départ du CV avec trois choix clairs ; créateur de CV numéroté avec « Étape suivante » ; page d’accueil refaite avec de vraies captures (données d’exemple, signalées comme telles) dans `public/screens/`.
- **À savoir** : les captures sont à refaire quand ces écrans changent. La page d’accueil parle de sources d’offres alors qu’aucune API d’offres n’est branchée.

## Administration, partie 1, et mots de passe (23 décembre 2026)

- **Fait** : menu latéral (tiroir animé sur téléphone), thème sombre, installation comme application, tableau de bord par période (migration `20270110000000_admin_dashboard`), page `/admin-connexion`, mot de passe choisi dans le profil, apparence claire, sombre ou automatique pour tout le site.
- **Décision** : pas de mot de passe par défaut (« 12345678 » demandé) : il donnerait accès aux comptes d’autrui. Chacun choisit le sien.
- **Demandé par le responsable** : chaque correction est mise en ligne dès que ses vérifications sont au vert.
- **Reste** : fiche utilisateur et abonnements, paiements détaillés, paramètres du site, envoi de notifications, annonces programmées, journal filtrable.

## Lecture des CV en PDF (23 décembre 2026)

- **Panne** : en production, tout PDF était annoncé « Texte illisible ». Le déploiement n’embarquait ni le worker PDF ni `@napi-rs/canvas` (`DOMMatrix is not defined`).
- **Corrigé** : `pdf-parse/worker` fournit les deux ; un PDF sans texte (scan) est lu par le modèle, comme une photo.

## Accueil, chat et données fictives (23 décembre 2026)

- **Fait** : page « Merci, ton compte est confirmé » (`/bienvenue`) puis tableau de bord avec « Comment ça marche » ; chat Radar en plein écran façon messagerie (bulles, heures, champ qui grandit) ; exemples fictifs retirés de l’accueil et des formulaires ; 5 comptes de démonstration supprimés de la base de production à la demande du responsable.
- **Reste** : comptes « Compte de test » et « Test Domaine » à supprimer si le responsable le confirme ; la base de développement garde ses données d’essai.

## Mise à jour automatique du site (23 décembre 2026)

- **Fait** : une page ouverte détecte la nouvelle version (`/api/version`, toutes les 2 minutes et au retour sur l'application) et se recharge seule si l'écran n'a pas été touché, sinon au changement d'écran. Les données sont relues au retour après une minute. Le bouton « Mettre à jour » est retiré.

## CV : refonte des 20 modèles (23 décembre 2026)

- **Fait** : moteur de mise en page réécrit (`lib/cv/templates/layout.tsx`). Les 20 modèles gardent leurs noms et leur offre (gratuit ou Pass), mais ont chacun leur structure (une colonne, colonne latérale gauche ou droite, deux colonnes, titres en marge), leur en-tête, leurs titres, leur présentation des postes et des compétences, leurs couleurs et leurs décors. Photo cadrée, pictogrammes, jauges de langues (seulement si le niveau est écrit dans le CV), chiffres clés calculés depuis le CV (Horizon).
- **Vérifié** : un CV d'exemple avec photo tient sur une page dans les 20 modèles ; les tests de relecture par les logiciels de recrutement passent.
- **Ajouté ensuite** : « Remplir moi-même » (CV sans fichier, saisi dans l'éditeur) ; « Rédiger avec Radar » dans l'éditeur (modèle principal, propositions avant/après à cocher, aucun chiffre ni aucune tâche ajoutés, nom et contacts jamais envoyés, consentement IA et quota vérifiés).
- **Reste à faire** : avis du responsable sur les designs ; essai réel de la rédaction par IA (la clé Anthropic n'est pas vérifiée).
- **Non fait** : essai sur l'écran connecté avec une vraie photo ; rien n'est en production.

## Ce qu'ANSELME doit fournir (mis à jour le 19/12/2026)

Production : https://jobradar-ci.app (depuis le 18/12/2026 ; l'ancienne adresse https://jobradar-iota-five.vercel.app reste active). Back-office : https://admin.jobradar-ci.app. Chaque service ci-dessous est déjà branché dans le code et s'active seul dès que ses variables sont posées dans Vercel (Production, et Preview pour essayer d'abord). Sans elles, l'application affiche un message clair et n'invente rien.

| Service | À quoi il sert | Où le créer | Variables Vercel | Ce qui s'active | Coût à valider |
| --- | --- | --- | --- | --- | --- |
| Anthropic | Radar (chat), lecture des CV (texte et photo), enrichissement des offres | https://platform.claude.com (Console, clé API) | `ANTHROPIC_API_KEY` ; facultatif `AI_MODEL_MAIN`, `AI_MODEL_FAST` | Radar sur `/radar`, lecture des CV photo, secteurs et signaux d'arnaque des offres | Opus 5.5 : 4 $ / 20 $ par million de jetons ; Haiku 5.5 : 0,10 $ / 0,50 $. Fixer un budget mensuel dans la Console |
| Techmap (RapidAPI) | Collecte automatique des offres de Côte d'Ivoire | https://rapidapi.com (abonnement à l'API Techmap) | `TECHMAP_API_KEY`, `TECHMAP_API_HOST`, `JOBRADAR_CATALOG_SOURCE` | Collecte toutes les 6 h, puis `pnpm jobs:probe` pour mesurer le volume | Formule RapidAPI selon le volume ; l'adaptateur sera écrit dès l'accès ouvert (documentation lue sur le compte) |
| MoneyFusion | Vente des pass en Mobile Money (Wave, Orange, MTN, Moov, carte) | https://moneyfusion.net (compte marchand, application « API de paiement » validée, IP du serveur autorisée) | `PAYMENT_PROVIDER=moneyfusion`, `MONEYFUSION_API_URL` (le « lien API » de l'application, secret), `PAYMENT_WEBHOOK_SECRET` (32 caractères ou plus, généré) | Paiement sur `/profil/abonnement` (sinon : liste d'attente) | Frais MoneyFusion par transaction (grille sur moneyfusion.net/fees) |
| SMS / WhatsApp | Connexion par code reçu sur le téléphone | Fournisseur pris en charge par Supabase Auth (Twilio, MessageBird, Vonage, Textlocal) | `SMS_PROVIDER`, `SMS_API_KEY`, `NEXT_PUBLIC_AUTH_PHONE_ENABLED=true` ; réglage du fournisseur dans Supabase Auth | Onglet « Téléphone » à l'inscription | Prix par SMS vers la Côte d'Ivoire |
| Embeddings | Matching sémantique profil / offre | Fournisseur à choisir (par exemple Voyage AI) | `EMBEDDINGS_PROVIDER`, `EMBEDDINGS_API_KEY` | Similarité vectorielle (aujourd'hui : calcul local sans service) | Faible (quelques dollars par mois au volume prévu) |
| Sentry | Suivi des erreurs en production | https://sentry.io (projet Next.js) | `SENTRY_DSN` | Remontée des erreurs serveur et navigateur | Formule gratuite suffisante au lancement |
| Premier admin | Accès au back-office | — | une adresse e-mail à me donner | `pnpm admin:create --email <adresse>` | — |
| Éditeur et ARTCI | Pages légales complètes (`lib/legal.ts`) | Déclaration ARTCI (loi n° 2013-450) | raison sociale, adresse, e-mail de contact, numéro de déclaration ARTCI | Mentions légales et confidentialité sans « à compléter » | Frais de déclaration ARTCI |

Actions de ton côté en attente :
- Supprimer `DEMO_ACCOUNT_PASSWORD` des variables Vercel (Production et Preview) : la démo n'existe plus.
- Envoyer `RESTE_A_CONSTRUIRE.md` et les maquettes manquantes (`m06-*`, modules R) pour terminer les points R.

Déjà actif : domaine `jobradar-ci.app` (rattaché le 18/12/2026, connexion par e-mail vérifiée), Supabase (dev et production), Resend (e-mails de connexion et notifications), Web Push (clés VAPID), tâches planifiées (`CRON_SECRET`).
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

| Lot | Périmètre                                                           | Critère de sortie                                                                                                          |
| --- | ------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| 0   | Sources, accès, branches, référentiel des décisions et coordination | Documents et 13 maquettes inventoriés, `AGENTS.md` dérivé de `CLAUDE.md`, base compilée et accès en écriture vérifié.      |
| 1   | Design system, navigation et écrans adaptatifs                      | Maquettes reliées aux écrans, revue ordinateur et smartphone, contrôle clavier et réduction des mouvements.                |
| 2   | Catalogue, recherche, filtres et détail                             | Recherche testée avec données de démonstration, filtres conservés au retour, états vides et erreurs vérifiés.              |
| 3   | Supabase, authentification et séparation des données                | Tests anon et deux comptes isolés, droits par ligne vérifiés en environnement de test.                                     |
| 4   | Profil candidat, CV et données de préférence                        | Création, modification et persistance vérifiées pour un compte de test.                                                    |
| 5   | Recommandations et compatibilité                                    | Facteurs de score explicables, données manquantes et mode simulé clairement indiqués.                                      |
| 6   | Favoris et suivi des candidatures                                   | Scénarios de sauvegarde, changement de statut et relance vérifiés.                                                         |
| 7   | Alertes et filtres enregistrés                                      | Critères, activation, désactivation et fréquence vérifiés avant envoi réel.                                                |
| 8   | Assistant et préparation aux entretiens                             | Réponse contextualisée vérifiée, avec gestion d’indisponibilité. Décision fournisseur requise pour une intégration réelle. |
| 9   | Abonnement, administration et supervision                           | Rôles et accès testés. Tarifs et éventuelle facturation soumis à validation.                                               |
| 10  | Recette, performance, accessibilité et préparation de mise en ligne | Tests de bout en bout et prévisualisation revus. Toute promotion en production reste soumise à autorisation.               |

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

| Lot | Livrable                                                                                                                                      |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| 0   | Fondations, accès, TypeScript strict, pnpm, outillage de qualité et de tests, CI, prévisualisation et conservation de la démo.                |
| 1   | Design system, navigation, accueil et socle PWA. Vérification mobile et ordinateur.                                                           |
| 2   | Supabase, migrations, RLS, authentification et profil de base, d’abord en environnement isolé.                                                |
| 3   | Dépôt, extraction et analyse du CV, puis questions ciblées.                                                                                   |
| 4   | CV réécrit avec comparaison avant/après et génération PDF après validation.                                                                   |
| 5   | Catalogue et pipeline d’offres. Tester d’abord avec un adaptateur factice et faire valider la source avant utilisation réelle.                |
| 6   | Matching expliqué, tableau de bord, liste, fiche et favoris. Conserver la démo jusqu’à autorisation explicite.                                |
| 7   | Assistant Radar, préparation des candidatures et suivi. Utiliser des simulations tant que le fournisseur et les dépenses ne sont pas validés. |
| 8   | Quotas et paiement en mode test sous réserve de validation des tarifs, du prestataire et des frais.                                           |
| 9   | Accès hors ligne et notifications avec consentement.                                                                                          |
| 10  | Administration, sécurité, observabilité et recette. Toute mise en production exige une autorisation explicite.                                |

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

## 13 décembre 2026 · Lot 2 · Supabase et authentification (branche `feat/2-supabase-auth`)

### Fait

- Projet Supabase de développement `jobradar-dev` (réf. `wtyikwaenttgtfkaprwx`, Irlande `eu-west-1`) créé avec accord. La production `JobRadar` (`tutbelavrzxcsvwerddp`) **n’est pas touchée**.
- Migrations dans `supabase/migrations/`, appliquées sur `jobradar-dev` avec `supabase db push` :
  - `20261213000000_initial_schema.sql` : extensions `vector`, `pg_cron`, `pg_net` ; les 15 tables de la §7 plus `plans` (tarifs en base : free, week 1 000 FCFA, month 3 000 FCFA) ; RLS sur toutes les tables ; droits par colonne (un candidat ne peut pas changer son `role`) ; déclencheur qui crée le profil à l’inscription ; bucket privé `cv` (5 Mo ; PDF, DOCX, JPG, PNG) avec politiques `{user_id}/…`.
  - `20261213000100_…` : contrôle admin déplacé dans un schéma `private` (non exposé par l’API) ; consentement IA horodaté dès l’inscription ; fonction `delete_my_account()`.
  - `20261213000200_…` : une seule politique de lecture par rôle sur `plans` (alerte de performance).
- Advisors : une seule alerte restante, voulue. `delete_my_account()` est appelable par un utilisateur connecté, mais ne supprime que son propre compte.
- Types générés : `lib/supabase/database.types.ts` (`pnpm db:types`).
- Tests RLS pgTAP (`supabase/tests/database/rls.test.sql`, 24 assertions) : isolation entre deux utilisateurs, élévation de rôle refusée, catalogue non modifiable, paiement non falsifiable, suppression du compte en cascade. Exécutés sur `jobradar-dev` dans une transaction annulée : **tous verts**. En CI, nouveau job `database` (Supabase local + `supabase test db`).
- Application :
  - clients Supabase (`lib/supabase/`) ;
  - `proxy.ts` (Next 16) qui rafraîchit la session et protège accueil, offres, candidatures, profil, radar, onboarding et admin ;
  - actions serveur validées par zod (`lib/auth/actions.ts`) ;
  - messages d’erreur en français sans fuite technique.
- Écrans :
  - `/inscription`, maquette 2 : nom, e-mail (ou téléphone si activé), consentement obligatoire, étape 1/4 ;
  - `/connexion` et `/auth/callback` (lien e-mail) ;
  - `/profil` : modifier nom et ville, se déconnecter, supprimer le compte avec confirmation, fichiers CV compris ;
  - `/confidentialite` (version courte).
- Variables Vercel **Preview + Development** : URL et clé publiable de `jobradar-dev`. **Production non renseignée** : la production s’affiche, mais la connexion y répond « pas encore ouverte ».
- Région des fonctions Vercel passée de `cdg1` à `dub1` (Dublin, même région que la base).
- Tests : Vitest 29, Playwright 17 (accès protégés, consentement, validation, lien expiré, redirection externe refusée, 390 px sans débordement).

### Décisions

- **Connexion par lien e-mail** pour l’instant. Les modèles d’e-mail en français (`supabase/templates/code.html`, code à 6 chiffres) exigent un SMTP personnalisé sur l’offre gratuite : ils sont prêts mais commentés dans `config.jsonc`.
- **Téléphone (SMS/WhatsApp) derrière un drapeau** `NEXT_PUBLIC_AUTH_PHONE_ENABLED`. L’écran et la vérification du code à 6 chiffres sont prêts ; il manque un fournisseur payant.
- Pas de clé `service_role` dans l’application : la suppression du compte passe par la fonction `delete_my_account()` et la session de l’utilisateur.
- Colonnes `embedding` reportées au lot 5 (fournisseur et dimension inconnus).

### Reste à faire

- Configurer un SMTP (Resend) dans Supabase, puis réactiver les modèles français. En attendant, l’envoi par défaut de Supabase ne livre qu’aux adresses des membres de l’organisation, 2 e-mails par heure.
- Choisir un fournisseur SMS/WhatsApp (Twilio, Vonage, MessageBird…) pour l’OTP téléphone.
- Appliquer les migrations à la production et renseigner les variables Production : **sur accord du responsable**, au moment de la mise en production.

### Questions

- Fournisseur SMS/WhatsApp et budget ?
- Clé Resend pour le SMTP (domaine d’envoi à choisir) ?

## 13 décembre 2026 · Lot 3 · CV : dépôt, lecture, analyse, questions (branche `feat/3-cv-analyse`)

### Fait

- Écrans fidèles aux maquettes 3, 4 et 5, dans un parcours sans barre d’onglets (`app/onboarding/`) :
  - `/onboarding/cv` (maquette 3) : envoi d’un fichier avec vraie barre de progression, bouton « Photo du CV » qui ouvre l’appareil photo, bouton « Depuis WhatsApp », consentement à l’analyse si absent, et « Pas de CV ? » qui démarre 8 questions ;
  - `/onboarding/analyse` (maquette 4) : anneau de score, verdict, points forts, points à améliorer, score visé ;
  - `/onboarding/questions` (maquette 5) : une question à la fois, réponses rapides ou texte libre, « Pourquoi je demande ? », « Passer », réponses enregistrées au fur et à mesure ;
  - `/onboarding/cv-refait` : récapitulatif des réponses, en attendant le CV refait du lot 4.
- Après l’inscription, l’utilisateur arrive directement sur le dépôt du CV.
- `POST /api/cv` (Node) :
  - vérifie la session et le consentement ;
  - refuse plus de 5 Mo ;
  - reconnaît le **vrai type du fichier par son contenu** (PDF, DOCX, JPG, PNG) ;
  - range le fichier dans le bucket privé `cv/{user_id}/` avec la session de l’utilisateur ;
  - extrait le texte (`pdf-parse`, `mammoth`) ;
  - enregistre le profil structuré, le score et l’analyse dans `cv_documents`.
- `lib/cv/` :
  - schéma zod `CvProfile` et `CvAnalysis` ;
  - lecteur de CV français à base de règles (identité, postes, dates, diplômes, compétences, langues) ;
  - score sur 100 avec 7 critères explicites (profil en tête, résultats chiffrés, longueur, dates cohérentes, compétences, coordonnées, lisibilité ATS) ;
  - détection des trous de plus de 6 mois ;
  - **5 à 8 questions ciblées** selon ce qui manque (chiffres par poste, trous, poste visé, outils, langues, disponibilité, ville, salaire).
- Migration `20261214000000_cv_analysis.sql` (colonnes `analysis`, `answers`, `analyzed_at`) appliquée sur `jobradar-dev`. Tests RLS toujours verts.
- Vérifié en local avec un compte de test sur `jobradar-dev` (`radar-test@jobradar-dev.test`) et un vrai CV PDF :
  - envoi, lecture, score 56/100, 6 questions ;
  - réponses enregistrées en base.
- Tests :
  - Vitest : dates, lecture du CV (dont « rien d’inventé »), score, questions, reconnaissance des fichiers ;
  - Playwright : accès protégés, envoi refusé sans session.

### Décisions

- **Adaptateur de démonstration** (`lib/cv/extractor.ts`) : la lecture se fait par règles, sans appel à une IA ni dépense. L’adaptateur Anthropic (sorties structurées, vision pour les photos) se branchera sur la même interface après validation du fournisseur et du budget.
- Les **photos** et les **PDF scannés** sont acceptés et rangés, mais pas encore lus : l’utilisateur passe alors aux 8 questions pour construire son CV.
- Le score et les questions sont calculés par notre code et non par l’IA, ce qui les rend prévisibles et testables. L’IA améliorera plus tard la lecture et la formulation.
- Les réponses sont gardées à part (`cv_documents.answers`) : ce sont les seules informations nouvelles que Radar pourra utiliser pour refaire le CV au lot 4.

### Reste à faire

- Adaptateur Anthropic : lecture plus fine, photos, questions reformulées. **À valider : clé API et budget.**
- Partage direct depuis WhatsApp (Web Share Target), prévu au lot 9 avec le service worker.
- Limitation de débit sur l’envoi : lot 10.
- Advisor Supabase « protection des mots de passe divulgués » : sans objet (connexion sans mot de passe), et réservé aux offres payantes.

### Questions

- Valides-tu l’usage de l’API Anthropic (clé, budget mensuel) pour la vraie lecture des CV ?

## 13 décembre 2026 · Lot 4 · CV refait et PDF (branche `feat/4-cv-refait-pdf`)

### Fait

- `/onboarding/cv-refait` (maquette 6) :
  - score avant/après ;
  - choix du modèle « Clair » ou « Moderne » ;
  - aperçu du CV avec **ce que Radar a ajouté surligné en vert** et pastilles « ✦ Profil ajouté », « ✦ Résultats chiffrés »… qui apparaissent une à une (coupées avec `prefers-reduced-motion`) ;
  - boutons « Télécharger le PDF » et « Modifier un passage ».
- Réécriture `lib/cv/rewrite.ts` : uniquement à partir du CV d’origine et des réponses, sans rien inventer.
  - Les chiffres donnés deviennent la première puce du poste concerné.
  - Les trous expliqués deviennent une ligne datée.
  - Ajouts possibles : premier emploi, diplôme, compétences, langues, poste visé.
  - Le profil en tête est rédigé avec des faits déjà connus.
  - Chaque ajout est listé (`changes[]`) pour être surligné.
  - Les réponses privées (salaire, raison d’une pause…) ne vont jamais sur le CV.
- `lib/cv/improved.ts` : le CV refait est enregistré (`kind = 'improved'`, `based_on` = CV d’origine) et recalculé à chaque visite pour suivre les nouvelles réponses, sauf si l’utilisateur l’a modifié lui-même.
- `/onboarding/cv-refait/modifier` : l’utilisateur corrige chaque passage. Le formulaire est validé par zod côté serveur. « Revenir à la version de Radar » annule ses modifications.
- PDF avec `@react-pdf/renderer` côté serveur (`GET /api/cv/pdf?modele=clair|moderne`) :
  - A4, une colonne, texte sélectionnable, polices Inter et Poppins embarquées ;
  - titres sans espacement de lettres, pour que les logiciels de recrutement (ATS) les lisent ;
  - rangé dans `cv/{user_id}/improved-{id}-{modele}.pdf` puis ouvert par une **URL signée de 10 minutes** ;
  - le PDF est réutilisé tant que le contenu ne change pas.
- Migration `20261214010000_improved_cv.sql` (`based_on` unique, `changes`, `user_edited`) appliquée sur `jobradar-dev`. Tests RLS verts, types régénérés.
- Vérifié en local avec le compte de test :
  - score 56 → 91 ;
  - surlignages et pastilles conformes ;
  - PDF Clair et Moderne téléchargés (environ 18 Ko chacun) ;
  - modification puis retour à la version de Radar.
- Tests :
  - Vitest (63) : réécriture sans invention, PDF relu et reconnu par notre propre lecteur de CV, formulaire de modification ;
  - Playwright (24) : pages protégées, PDF jamais servi à un visiteur.

### Décisions

- **Réécriture de démonstration par règles**, sans IA ni dépense, derrière la même logique que le futur adaptateur Anthropic (`effort: high`).
- La formulation reste sobre : Radar n’ajoute que des faits. Le style plus travaillé viendra avec l’IA.
- Un seul CV refait par CV d’origine (`based_on` unique) : pas d’historique de versions au MVP.
- Les dates d’expérience ne se modifient pas dans « Modifier un passage » : elles viennent du CV ou des réponses.

### Reste à faire

- Adaptateur Anthropic pour une réécriture plus riche. **À valider : clé API et budget.**
- CV adapté à une offre (`kind = 'tailored'`) : lot 7.
- Consultation du dernier CV hors ligne : lot 9.

### Questions

- Le critère « CV refait en moins de 10 minutes depuis l’inscription » est tenu en démonstration. La règle « aucune information inventée sur 10 CV de test » sera vérifiée avec de vrais CV quand l’IA sera branchée. Peux-tu fournir quelques CV anonymisés ?

## 13 décembre 2026 · Lot 5 · Offres : sources et pipeline (branche `feat/5-offres-pipeline`)

### Fait

- Interface commune `JobSourceAdapter` (`lib/jobs/types.ts`) et adaptateurs :
  - `demo` : offres **fictives** d’entreprises inventées, au format d’une API d’emploi, identiques pour un même jour (pour tester le dédoublonnage), dont 2 offres volontairement frauduleuses ;
  - `manual` : schéma zod des offres saisies par un admin (formulaire au lot 10).
- Normalisation (`lib/jobs/normalize.ts`) :
  - titres nettoyés (« (H/F) », « URGENT », majuscules) ;
  - villes ivoiriennes et communes d’Abidjan (« Abidjan · Cocody »), télétravail ;
  - types de contrat ;
  - salaires en FCFA (« 450 000 - 600 000 », « 600k », « 1,5 million ») ;
  - publication jamais dans le futur, **expiration plafonnée à 45 jours**.
- Dédoublonnage : par source et identifiant, puis par empreinte titre + entreprise + ville, dans le lot et contre le catalogue. Une offre déjà connue et inchangée n’est ni réenrichie ni réenregistrée.
- Enrichissement par règles (`lib/jobs/enrich.ts`, futur adaptateur `claude-haiku-5-5`) :
  - métier (12 familles) ;
  - niveau d’expérience ;
  - compétences ;
  - **détection d’arnaque** : frais demandés, promesse irréaliste, contact par numéro personnel seulement, entreprise absente. Ces signaux donnent un score de confiance et le drapeau « offre suspecte ».
- Embeddings : interface `Embedder`, adaptateur de démonstration gratuit (sac de mots haché, 1024 dimensions) choisi par `EMBEDDINGS_PROVIDER`.
- Route `/api/cron/jobs` (Node), protégée par `CRON_SECRET` (comparaison à temps constant) :
  - client « service role » réservé à cette tâche ;
  - ne renvoie que des compteurs ;
  - le résultat de chaque passage est noté sur `job_sources` (`last_run_at`, `last_error`, `last_stats`).
- Sources choisies par `JOBRADAR_CATALOG_SOURCE`. Par défaut `demo` partout sauf en production : **aucune offre fictive ne peut arriver en production**, même par erreur de configuration.
- Migration `20261215000000_jobs_pipeline.sql`, appliquée sur `jobradar-dev` (tests RLS verts, types régénérés) :
  - colonnes `category`, `experience_level`, `scam_signals`, `fingerprint`, `enriched_at` ;
  - `embedding vector(1024)` sur `jobs` et `profiles` ;
  - index HNSW ;
  - **Supabase Cron toutes les 6 heures**, qui appelle la route. L’URL et le secret sont lus dans Vault ; sans eux, rien n’est appelé.
- `pnpm jobs:probe [--source demo] [--days 7]` : nombre d’offres par jour et par ville, sans rien écrire.
- Vérifié sur `jobradar-dev` en lançant la route en local :
  - 1er passage : 48 offres reçues, 18 doublons, 30 enregistrées, 2 suspectes ;
  - 2e passage : 30 inchangées, 0 doublon créé ;
  - appel sans secret : 401.
- Tests :
  - Vitest (84) : normalisation, dédoublonnage, arnaques, embeddings, configuration, secret du cron ;
  - Playwright : route cron fermée sans secret.

### Décisions

- **Dimension 1024** pour les embeddings, taille par défaut des fournisseurs envisagés. Changer de fournisseur demandera seulement de recalculer les vecteurs.
- Les offres expirées ne sont pas supprimées : elles restent liées aux candidatures et aux favoris, et les listes les filtrent (`expires_at > now()`). La purge viendra avec le back-office.
- L’adaptateur Techmap n’est **pas écrit** : CLAUDE.md impose de lire la documentation officielle à jour, et il faut un accès pour la tester.

### Reste à faire

- Adaptateur Techmap, puis `pnpm jobs:probe --source techmap` pour **mesurer le vrai volume ivoirien**. Critère du lot encore ouvert.
- En production, lors de la mise en ligne : variables `SUPABASE_SERVICE_ROLE_KEY`, `CRON_SECRET` et `JOBRADAR_CATALOG_SOURCE` dans Vercel, puis les deux secrets Vault `app_url` et `cron_secret` :
  `select vault.create_secret('<url>', 'app_url'); select vault.create_secret('<secret>', 'cron_secret');`
- Enrichissement par `claude-haiku-5-5` et vrai service d’embeddings : après validation du budget.

### Questions

- Techmap : valides-tu la prise d’un accès RapidAPI (offre et prix à choisir) pour mesurer le volume ivoirien ?
- Service d’embeddings : lequel retenir (par exemple Voyage AI, conseillé par Anthropic) ?

## 13 décembre 2026 · Lot 6 · Matching, liste et détail des offres (branche `feat/6-matching-offres`)

### Fait

- Migration `20261216000000_matching.sql` : fonction `match_jobs(user_id, limit, job_ids)` (similarité vectorielle, RLS appliquée), droits d’écriture de l’utilisateur sur ses propres `job_matches`, calcul nocturne à 2 h via Supabase Cron (`/api/cron/matches`, protégé par `CRON_SECRET`). Migration `…100_matching_upsert.sql` pour l’upsert. Appliquées sur **jobradar-dev** ; tests RLS 29/29 ; advisors sans nouvelle alerte.
- `lib/matching/` : score sur 100 selon CLAUDE.md §10 (similarité 50, ville ou mobilité 20, contrat 10, expérience 10, fraîcheur 10) avec raisons en français (atouts d’abord, points à préparer ensuite) ; profil de matching construit depuis le CV refait ; recalcul des correspondances.
- Écrans : tableau de bord `/accueil` (maquette 7), liste `/offres` avec recherche plein texte et filtres Pour toi / CDI / Abidjan / Moins de 7 jours / Stage / Favoris (maquette 8), détail `/offres/[id]` avec score expliqué, alerte arnaque et conseil de Radar (maquette 9), favoris optimistes, partage.
- Normalisation : « Chargé(e) de recrutement » n’est plus coupé ; le pipeline réenregistre une offre dont le titre nettoyé a changé.
- Tests : Vitest 92, Playwright 27 (dont `/offres/[id]` protégé et `/api/cron/matches` refusé sans secret). Vérifié dans le navigateur avec le compte de test : « Gestionnaire des stocks » à 92/100 pour le CV d’Aya, offre suspecte signalée.

### Décisions

- Les correspondances d’un utilisateur sont recalculées **avec sa propre session** (RLS), au plus une fois par 24 h ou quand son CV change ; la tâche nocturne fait de même pour tous avec le rôle service.
- Sur la liste, le score est calculé **en direct** pour les offres affichées (recherche et filtres compris), pas seulement pour les 50 recommandées.
- Les bornes de similarité (0,06 et 0,36) sont calibrées pour l’embedder de démonstration ; à recalibrer avec le vrai service d’embeddings.
- Les explications rédigées par `claude-haiku-5-5` pour les 10 meilleures offres viendront avec la clé Anthropic ; les raisons actuelles sont calculées sans IA.
- Le bouton principal du détail renvoie vers le site de l’offre ; il deviendra « Préparer ma candidature » au lot 7.

### Reste à faire

- En production : secrets Vault `app_url` et `cron_secret` (voir lot 5) pour activer le calcul nocturne.
- Explications par le petit modèle (après validation du budget IA).

### Questions

- La démo `/demo` (CLAUDE.md §5 et lot 6) : la garde-t-on encore comme référence, ou acceptes-tu sa suppression ? Rien n’est supprimé sans ton accord écrit.

## 13 décembre 2026 · Lot 7 · Agent Radar et candidatures (branche `feat/7-agent-candidatures`)

### Fait

- Migration `20261217000000_applications.sql` : une candidature par offre (`unique (user_id, job_id)`), colonnes `drafts`, `sent_at`, `status_changed_at` (tenue à jour par un déclencheur), un CV adapté par offre. Appliquée sur **jobradar-dev** ; tests RLS 31/31 (dont : personne ne peut écrire dans la conversation d’un autre) ; advisors sans nouvelle alerte.
- Préparation d’une candidature depuis une offre (maquette 10) : CV adapté (mêmes informations, réordonnées selon l’offre, PDF par URL signée de 10 minutes), lettre en 3 versions (standard, courte, formelle), message WhatsApp, e-mail, message de relance et conseils. Tout est construit à partir du CV : rien n’est inventé (une compétence demandée mais absente du CV n’est jamais revendiquée, seulement suggérée « si tu l’as déjà pratiqué »).
- Suivi des candidatures (maquette 11) : filtres Toutes / Envoyées / Entretien / Réponse, statut modifiable instantanément (interface optimiste), rappel de relance 5 jours après l’envoi puis 7 jours après une relance, boutons « Relancer avec Radar » et « S’entraîner à l’entretien ».
- Chat Radar (maquette 12) : route `/api/agent` en streaming (lignes JSON), historique enregistré, réponses rapides, liens internes uniquement, limite de 30 messages par jour (lue dans la table `plans`). Radar sait : chercher des offres, préparer un entretien avec des questions adaptées au métier, simuler l’entretien avec un avis après chaque réponse, conseiller sur la tenue et le salaire (sans inventer de chiffre), préparer et noter une relance, alerter sur les arnaques.
- Outils de l’agent dans `lib/agent/tools.ts` (validés par zod, session de l’utilisateur, journal sans données personnelles) et prompt système dans `lib/agent/system-prompt.ts`, prêts pour le modèle.
- Tests : Vitest 122, Playwright 31. Vérifié dans le navigateur avec le compte de test : préparation, PDF adapté, « J’ai postulé », passage en entretien, simulation, recherche et alerte arnaque par le chat.

### Décisions

- **Radar fonctionne en mode démonstration** (règles, sans IA) tant que la clé Anthropic et le budget ne sont pas validés. Le branchement de `claude-opus-5-5` se fera derrière les mêmes outils et le même flux, après lecture de la documentation à jour et avec une vraie clé pour le tester.
- Radar ne postule jamais : l’utilisateur copie le texte ou ouvre WhatsApp lui-même, puis touche « J’ai postulé ».
- Une candidature par offre : la préparer de nouveau met à jour les brouillons sans changer son statut.
- La limite de messages compte les messages des dernières 24 heures ; les vrais quotas et les pass arrivent au lot 8.

### Reste à faire

- Branchement du modèle Anthropic (après accord sur la clé et le budget).
- Notifications de relance (Web Push, e-mail) : lot 9.

### Questions

- Clé Anthropic et budget mensuel : quand veux-tu activer la vraie IA pour Radar ?

## 13 décembre 2026 · Lot 8 · Quotas et paiement (branche `feat/8-quotas-paiement`)

### Fait

- Migration `20261218000000_quotas_payments.sql`, appliquée sur **jobradar-dev** ; tests RLS 42/42. Les utilisateurs n’écrivent jamais directement dans `usage_counters`, `payments` ni `subscriptions` : tout passe par des fonctions qui vérifient la session.
  - `use_quota` : vérifie puis compte une utilisation en une seule étape (verrou par utilisateur), selon les limites de la table `plans`. Gratuit : 30 messages à Radar par jour, 3 lettres par mois, 1 CV refait, 10 offres recommandées par semaine. Pass : 300 messages par jour, le reste illimité.
  - `start_payment` : crée un paiement « en attente » au prix de la table `plans` (jamais au prix envoyé par le navigateur), 10 tentatives par heure au plus.
  - `activate_payment` et `fail_payment` : réservées au webhook (rôle service). Activation **idempotente** (une notification répétée ne change rien) ; payer avant la fin d’un pass le prolonge.
- Interface `PaymentProvider` (`lib/payments/`) et fournisseur **de démonstration** : une page de paiement de test où l’utilisateur joue l’opérateur (valider ou refuser). Le flux est celui d’un vrai fournisseur : notification signée (HMAC SHA-256) vers `/api/payments/webhook`, vérification de la signature, nouvelle vérification de la transaction, puis activation. Ce fournisseur est refusé en production.
- Écran des offres payantes (maquette 13) `/profil/abonnement` : gratuit (avec ce qui a été utilisé ce mois-ci), Pass 7 jours, Pass Mensuel, choix Wave / Orange / MTN / Moov, messages après paiement (reçu, refusé, en vérification). Lien depuis le profil.
- Limites appliquées proprement : chat Radar (message + bouton « Voir les pass »), préparation d’une nouvelle candidature (renvoie vers les pass avec une explication), nouveau CV refait (message clair à l’envoi), liste « Pour toi » limitée aux 10 meilleures offres avec un encart vers les pass.
- Tests : Vitest (dates des pass, signature, choix du fournisseur, idempotence et vérification du webhook).

### Décisions

- **Pas de vrai paiement** tant que le compte marchand (CinetPay ou autre) n’est pas ouvert et validé. L’adaptateur réel sera écrit depuis la documentation officielle, derrière la même interface.
- Les grilles restent celles de la table `plans` : Gratuit, Pass 7 jours 1 000 FCFA, Pass Mensuel 3 000 FCFA. Les changer ne demande aucun code.
- « 10 offres recommandées par semaine » : en gratuit, le tri « Pour toi » montre les 10 meilleures ; la recherche et les filtres montrent toujours toutes les offres (option simple et réversible).
- Préparer à nouveau une candidature existante ne consomme pas de lettre.
- Si la vérification d’un quota échoue (panne de base), l’action est autorisée et l’incident est journalisé : on ne bloque pas un utilisateur à cause d’une panne.

### Reste à faire

- Adaptateur CinetPay en mode test (après ouverture du compte marchand et lecture de la documentation).
- Variable `PAYMENT_WEBHOOK_SECRET` (et `PAYMENT_PROVIDER`) à créer dans Vercel Preview pour tester le paiement de démonstration en ligne ; production : rien tant qu’un vrai fournisseur n’est pas choisi.
- Rappel avant la fin d’un pass (lot 9, notifications).

### Questions

- Fournisseur Mobile Money : CinetPay ou un autre ? Il faut ouvrir un compte marchand (pièces de l’entreprise) pour obtenir les clés de test.
- Grille définitive : Pass 7 jours / Mensuel (plan) ou Premium 2 000 / Pro 5 000 (charte) ?

## 13 décembre 2026 · Lot 9 · Hors ligne et notifications (branche `feat/9-pwa-notifications`)

### Fait

- Migration `20261219000000_notifications.sql`, appliquée sur **jobradar-dev** ; tests RLS 44/44 (personne ne voit ni n’inscrit l’appareil d’un autre). Table `push_subscriptions`, préférences dans `profiles` (`notify_new_jobs`, `notify_reminders`, `notify_email`), marqueurs `job_matches.notified_at` et `applications.reminded_at`, tâche planifiée toutes les heures de 7 h 15 à 20 h 15 (jamais la nuit).
- Service worker écrit à la main (`public/sw.js`) : fichiers statiques en cache, pages « réseau d’abord » avec repli sur la page `/hors-ligne`. Aucune page connectée n’est mise en cache.
- Hors ligne : les offres gardées et le dernier CV sont copiés dans IndexedDB (route `/api/offline`), rafraîchis à l’ouverture et après chaque favori. La page `/hors-ligne` les affiche sans réseau. Bandeau discret « Tu es hors ligne ». Un favori touché sans réseau est mis en file d’attente et envoyé au retour du réseau. La déconnexion efface la copie et désinscrit l’appareil.
- Notifications Web Push : écran `/profil/notifications` (consentement explicite, test, désactivation, cas iPhone et navigateur bloqué), une notification au plus par type et par passage : nouvelle offre à 90 % et plus, rappel de relance (ouvre Radar sur la bonne candidature).
- E-mails : interface `EmailSender` et expéditeur de démonstration (n’envoie rien) ; l’option e-mail est affichée « bientôt disponible ».
- Vérifié dans un vrai navigateur (Edge) : notification de test reçue ; la tâche planifiée envoie « Nouvelle offre à 92 % pour toi », puis rien au passage suivant ; en mode avion, `/offres` affiche la page hors ligne avec l’offre gardée et le CV ; à la déconnexion, la copie est effacée.
- Tests : Vitest 151, Playwright (page hors ligne, routes protégées, service worker sans cache).

### Décisions

- Dépendance serveur `web-push` (standard du chiffrement Web Push) : rien n’est ajouté au JavaScript envoyé au téléphone.
- Les services de notification (Google, Mozilla, Apple) sont gratuits et sans compte : il suffit d’une paire de clés VAPID.
- Pas de PDF du CV hors ligne : le contenu du CV est lisible, le téléchargement du PDF demande le réseau.
- Une offre ou un rappel déjà examiné est marqué même si la personne a coupé ce type de notification, pour éviter une avalanche quand elle le réactive.

### Reste à faire

- Créer les clés VAPID et les variables `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` dans Vercel (Preview, puis Production avec accord).
- Adaptateur Resend (clé, domaine d’envoi vérifié, lecture de la documentation officielle).
- Mise à jour possible de `web-push` en 4.x (avertissement Node `url.parse` sans effet sur le fonctionnement).

### Questions

- Resend : quel domaine d’envoi (il faut le domaine définitif de JobRadar) ?
- Adresse de contact à déclarer pour les notifications (`VAPID_SUBJECT`, ex. une adresse de contact de JobRadar).

## 13 décembre 2026 · Lot 10 · Back-office, sécurité, observabilité (branche `feat/10-admin-securite-prod`)

### Fait

- Migration `20261220000000_admin_security.sql`, appliquée sur **jobradar-dev** ; tests RLS 49/49 (un candidat ne peut ni ouvrir le tableau de bord, ni lister les utilisateurs, ni écrire dans le journal, ni lire les compteurs de limitation).
- Limitation de débit par personne et par action (`hit_rate_limit`, table privée) : Radar 12 messages/minute, dépôt de CV 10/heure, préparation de candidature 30/heure, export des données 5/heure. S’ajoute aux quotas des formules ; message clair « Doucement… réessaie dans quelques minutes ».
- Journal d’audit : actions des admins, pass payés (formule et montant seulement), suppressions de compte (ligne anonyme).
- Back-office `/admin` (rôle lu en base à chaque requête ; sinon « Page introuvable », sans révéler son existence) : chiffres clés, coûts IA par modèle sur 30 jours, sources d’offres (pause/relance), utilisateurs (sans e-mail, téléphone ni contenu de CV), offres signalées (« Elle est sûre » / « Retirer »), publication d’une offre à la main (même nettoyage, même détection d’arnaque), journal.
- En-têtes de sécurité sur toutes les pages : CSP (scripts et connexions limités à JobRadar et Supabase, pas d’intégration dans un autre site), HSTS en production, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, sans `X-Powered-By`. Exception limitée à `/demo` pour ses polices Google.
- Erreurs serveur : `instrumentation.ts` envoie chaque erreur vers `reportError`, qui retire e-mails, téléphones, identifiants et jetons. Prêt pour Sentry dès que le compte est validé. Écrans « Oups, ça n’a pas marché » (avec Réessayer) et « Page introuvable ».
- Pages légales : `/confidentialite` complète (données, finalités, destinataires et transferts hors du pays pour l’ARTCI, durée, droits) et `/cgu`, liées depuis le pied de page et l’inscription.
- « Télécharger mes données » dans le profil : fichier JSON de tout ce que JobRadar garde sur la personne.
- Vérifié dans le navigateur sur jobradar-dev : tableau de bord, publication d’une offre test détectée comme suspecte, marquée sûre puis retirée, actions visibles dans le journal ; export (2 offres gardées) ; aucune page de l’app ni la démo bloquée par la CSP ; un compte non admin reçoit une 404. Données de test nettoyées (offres expirées, rôle remis à `candidate`).
- Tests : Vitest 158, Playwright 44 (pages légales, en-têtes, 404, export protégé).
- Lighthouse mobile sur la production (après le correctif PR #18) : accueil 95, connexion 99, inscription 90 à 99, confidentialité 99, CGU 97 en performance ; 100 en accessibilité, bonnes pratiques et référencement partout. Le correctif : l’animation d’entrée partait d’une opacité 0, et les écrans de connexion et d’inscription, entièrement animés, n’étaient pas comptés comme affichés.

### Décisions

- Les coordonnées de l’éditeur (raison sociale, adresse, e-mail de contact, numéro de déclaration ARTCI) sont dans `lib/legal.ts` et affichent « communiqué avant l’ouverture au public » tant qu’elles ne sont pas fournies : rien n’est inventé.
- Pas de Sentry tant que le compte et le DSN ne sont pas validés : les erreurs sont lisibles dans les journaux Vercel, sans données personnelles.
- Si la vérification de limitation échoue (base indisponible), l’action est autorisée : mieux vaut un abus ponctuel qu’un blocage de tout le monde.

### Reste à faire (mise en production, avec accord explicite)

- Appliquer les migrations 0 à 10 sur le projet Supabase **production** (vide aujourd’hui), puis advisors et tests RLS.
- Variables d’environnement Vercel **Production** (Supabase prod, `CRON_SECRET`, `PAYMENT_*`, VAPID…), URL de redirection de l’auth, secrets du coffre pour les tâches planifiées.
- Nommer le premier administrateur (requête SQL ciblée, journalisée ici).
- Domaine personnalisé.

### Questions

- Éditeur de JobRadar : raison sociale, adresse, e-mail de contact, numéro de déclaration ARTCI.
- Sentry : créer le compte (offre gratuite) et fournir le DSN ?
- Qui sera le premier administrateur ?

## 13 décembre 2026 · Mise en production · étape 1 : base de données

### Fait (accord du responsable : « Oui, installe »)

- Les 12 migrations (lots 0 à 10) appliquées sur le projet Supabase **production** (`tutbelavrzxcsvwerddp`, Irlande), après un essai à blanc. Aucune donnée fictive (`seed.sql` non chargé).
- Contrôles : 16 tables, toutes avec RLS ; tests RLS 49/49 (dans une transaction annulée) ; espace de stockage `cv` privé ; schéma identique à jobradar-dev (types générés sans aucune différence).
- Les 3 tâches planifiées existent mais ne font rien tant que les secrets `app_url` et `cron_secret` ne sont pas dans le coffre (Vault).
- Advisors : mêmes avertissements que sur dev (fonctions à droits élevés appelables par un utilisateur connecté, toutes vérifiées) + `rls_auto_enable`, fonction d’événement créée par Supabase à la création du projet (active RLS automatiquement sur les nouvelles tables) : pas appelable par l’API, laissée en place.

### Reste à faire (chaque étape avec accord)

- Étape 2 : variables Vercel **Production** (URL et clé publique Supabase prod, clé service, `CRON_SECRET`, VAPID, `PAYMENT_PROVIDER` en démonstration), URL de redirection de l’auth prod, secrets du coffre pour les tâches planifiées.
- Étape 3 : premier administrateur.
- Étape 4 : domaine.

## 13 décembre 2026 · Mise en production · étape 2 : réglages

### Fait (accord du responsable : « Oui, étape 2 »)

- Variables Vercel **Production** : URL et clé publique Supabase prod, `NEXT_PUBLIC_APP_URL`, clé service (secret), `CRON_SECRET` (secret, généré), paire VAPID (générée ; `VAPID_SUBJECT` = URL du site en attendant une adresse de contact). Pas de `PAYMENT_PROVIDER` : la production ne vend rien tant que l’agrégateur n’est pas choisi.
- Coffre (Vault) de la base prod : `app_url` et `cron_secret`, les tâches planifiées sont actives.
- Site redéployé : `/api/offline` et `/api/account/export` répondent 401 (base reliée) au lieu de 503.

### Reste à faire (actions du responsable)

- Supabase prod › Authentication › URL Configuration : Site URL `https://jobradar-iota-five.vercel.app`, Redirect URL `https://jobradar-iota-five.vercel.app/**` (le tableau de bord demande la connexion du responsable).
- Envoi des e-mails de connexion : le service d’e-mail par défaut de Supabase n’envoie qu’aux membres de l’équipe Supabase (environ 2 par heure). Pour ouvrir l’inscription au public, il faut un service d’envoi (SMTP, ex. Resend) avec un domaine vérifié.

## 13 décembre 2026 · « Visiter en démo » (branche `feat/demo-visite`)

### Fait

- Bouton « Visiter en démo, sans compte » sur l’accueil et la page de connexion : ouvre un compte partagé déjà rempli (CV fictif d’Aya Koné, CV refait, ~30 offres recommandées, 2 offres gardées, 2 candidatures dont un entretien). Le mot de passe reste sur le serveur (`DEMO_ACCOUNT_PASSWORD`) ; le bouton n’apparaît pas s’il n’est pas défini.
- Migration `20261221000000_demo_account.sql` (dev ; tests RLS 55/55) : `profiles.is_demo` (non modifiable par l’utilisateur) ; le compte démo ne peut ni payer, ni enregistrer un appareil, ni déposer un fichier CV, ni être supprimé ; `jobs.demo_only` : en production, les offres fictives ne sont visibles et recommandées qu’au compte démo.
- Remise à zéro : `/api/cron/demo?mode=full` chaque nuit à 01 h 30 (avant le calcul des correspondances), `?mode=password` chaque heure (si un visiteur change le mot de passe).
- Bandeau « Mode démo » sur toutes les pages connectées ; pas de bouton de suppression du compte ; dépôt de CV refusé avec un message clair.
- Vérifié en local contre jobradar-dev : création du compte (28 correspondances), clic sur le bouton → tableau de bord rempli, offres, candidatures, CV refait, dépôt refusé (403).

### Limite connue

- Compte partagé : un visiteur voit ce que le précédent a modifié dans la journée.

## 13 décembre 2026 · M0 · Corrections et dette visible (branche `feat/m0-corrections`)

Cahier de la phase « fonctionnalités » ajouté au dépôt : `docs/MODULES_A_CONSTRUIRE.md` (modules M0 à M13).

### Fait

- **B1** : le titre de l’accueil compte exactement les cartes affichées dessous (« 3 offres pour toi aujourd’hui », ou « 3 nouvelles offres pour toi » si aucune n’a été ouverte). Fonction `dashboardHeadline`, testée.
- **B2** : une même offre (même titre + même entreprise) publiée dans plusieurs villes s’affiche en une seule carte : « 2 villes : Abobo, Korhogo », avec le meilleur score. Accueil et liste des offres. La base n’est pas modifiée (`groupSameOffers`, testée).
- **B3** : cloche de notifications sur l’accueil (téléphone et ordinateur) → nouvelle page `/notifications` (état vide pour l’instant ; remplie au module M6). Pastille de non-lues prête dans le composant.
- **B6** : les titres du journal datés du 14 au 20 décembre (dans le futur) sont ramenés au 13 décembre 2026, date réelle des lots 3 à 10. Les noms des fichiers de migration (`20261214…` à `20261221…`) restent tels quels : ils sont déjà appliqués en dev et en production, les renommer casserait l’historique des migrations.
- **B7** : le bouton « Demander à Radar » est masqué sur les écrans qui ont déjà leur action principale en bas (détail d’offre, préparation et suivi d’une candidature, chat, pass, onboarding). Règle `hideFab`, testée.

### B8 · Branches et PR non fusionnées (rien n’est supprimé sans accord)

| Branche                            | PR             | Contenu                                                                                        | Proposition                                                   |
| ---------------------------------- | -------------- | ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| `design/services-premium-20261212` | #5 (brouillon) | page `/services` de Codex (récit en 3 temps « opportunités / candidatures / le prochain pas ») | reprendre les idées dans l’accueil enrichi (M11), puis fermer |
| `feat/1-frontend-foundation`       | #2 (brouillon) | socle front Codex, remplacé par les lots 1 à 10                                                | fermer                                                        |
| `feat/1-public-home-pwa`           | #3 (brouillon) | accueil public Codex, remplacé par le lot 1                                                    | fermer                                                        |
| `refonte-v3`                       | —              | ancienne « V3 » importée avant les lots                                                        | garder comme archive ou supprimer, au choix du responsable    |

### Points ouverts

- Les maquettes des modules (`m00-…` à `m12-…`, `planche-modules.png`) ne sont pas sur ce poste : le cahier les place dans `/mnt/project-files/jobradar/maquettes/modules/`. À déposer dans `docs/design/maquettes/modules/` pour les comparaisons des modules suivants.

## 13 décembre 2026 · M1 · Page des pass et paywalls (branche `feat/m1-pass`)

### Fait

- **`/profil/abonnement` refaite** d’après la maquette 13 : croix « Fermer » qui ramène à l’écran d’origine (`?depuis=`, chemins internes seulement), surtitre, titre, carte Gratuit « Actuel » avec barres d’usage (lettres du mois, messages du jour, CV refaits), cartes des pass (« Le plus choisi », prix en grand, « Ce qui est inclus » dépliable), opérateurs en initiales colorées (aucun logo officiel), bouton « Payer 3 000 FCFA » collé en bas qui suit le choix, tableau comparatif, FAQ (3 questions), et, si un pass est actif, anneau des jours restants + « Prolonger ».
- **Tout texte de formule vient de la base** : `plans.tagline`, `plans.features` (liste libellé / valeur), `plans.highlight`. La page marche avec n’importe quel nombre de formules (grille de prix toujours ouverte). L’ancien résumé écrit en dur (`planSummary`) est supprimé.
- **Écran d’attente** `/profil/abonnement/paiement` : radar animé, montant, opérateur, numéro masqué (si renseigné), minuteur 5 min, « Je n’ai rien reçu », « Changer d’opérateur » ; carte « Paiement de test » pour jouer l’opérateur (fournisseur démo).
- **Écran de résultat** `/profil/abonnement/resultat` : succès (coche, date de fin, « Ce que tu débloques », « Continuer » vers l’écran d’origine), échec (« Réessayer »), en vérification (mise à jour automatique, conseils).
- **Historique** `/profil/abonnement/historique` et **reçu PDF** (`/api/payments/receipt`, `@react-pdf/renderer`, numéro séquentiel `JR-000001` donné au paiement).
- **Fenêtre « pass » (`UpgradeSheet`)** sur les 4 limites gratuites : lettres (détail d’offre), messages (chat Radar), CV refait (dépôt de CV), offres au-delà des 10 meilleures (liste). Après paiement, « Continuer » ramène à l’écran qui l’a ouverte.
- **Production sans fournisseur de paiement** : la page entière s’affiche ; le bouton devient « Me prévenir à l’ouverture » et enregistre l’intérêt dans `payment_waitlist` (formule + opérateur). Le compte démo voit tout mais ne peut ni payer ni s’inscrire (message clair).
- Migration `20261222000000_m1_passes.sql` (dev) ; tests RLS 59/59 (reçu, liste d’attente privée, personne ne peut inscrire quelqu’un d’autre). Le test du compte démo ne dépend plus du compte démo réel de dev.
- Vérifié de bout en bout sur dev (390 px, fournisseur démo) : 3 lettres utilisées → fenêtre « pass » → page des pass → MTN → attente → validé → succès → retour à l’offre → candidature préparée (quota levé) → pass actif → reçu PDF téléchargé.

### Reste / questions

- Grille de prix définitive (Annexe B, question 1) : il suffira de modifier la table `plans` (M10 ajoutera l’écran d’administration).
- La liste d’attente sera visible et exportable dans le back-office au module M10.
- Comparaison côte à côte avec la maquette `m01-*` : à faire quand les maquettes des modules seront dans le dépôt.

## 14 décembre 2026 · M1 en production

- Migration `20261222000000_m1_passes.sql` appliquée en production, PR #21 fusionnée. Page des pass vérifiée en ligne : page complète, « Me prévenir à l’ouverture », compte démo bloqué avec message clair.
- Tests RLS en production : 58/59 au premier passage. Le test « le compte démo voit les offres de démo » comptait toutes les offres fictives (31 en production, où les vraies offres de démo existent) au lieu de vérifier l’offre du test : corrigé (branche `fix/rls-test-demo-offers`). Aucun problème d’accès : les vrais utilisateurs ne voient toujours aucune offre fictive.

## 14 décembre 2026 · M2 · Profil complet et préférences de recherche

**Fait (branche `feat/m2-profil`)**

- `/profil` en sections : en-tête (photo ou initiales, nom, postes visés, profil complété en %), Ma recherche, Mes informations, Mon CV, Mon abonnement, Notifications, Confidentialité, Hors ligne, Aide (renvoie vers Radar en attendant M11), déconnexion. Deux colonnes sur ordinateur.
- `/profil/recherche` : jusqu’à 3 postes (suggestions de métiers), contrats (CDI, CDD, Stage, Freelance, Intérim), ville + mobilité (ma commune / tout Abidjan / toute la Côte d’Ivoire / étranger), télétravail, fourchette de salaire, disponibilité (immédiate, 1 mois, date), niveau d’études, années d’expérience.
- `/profil/informations` : nom, téléphone (+225, E.164), e-mail en lecture seule, ville, photo facultative (réduite à 400 px dans le navigateur, bucket privé `cv`, lien signé 10 min).
- `/profil/confidentialite` : accord pour l’analyse IA (date, retrait = plus aucune nouvelle analyse), visibilité recruteurs (`consent_visibility`, pour M5), export et suppression du compte (déplacés ici).
- Jauge de complétude sur l’accueil sous 80 %. 10 éléments à 10 % (la photo ne compte pas).
- Matching : postes, contrats et mobilité lus depuis le profil ; « ma commune » note moins une autre commune d’Abidjan. Recalcul au plus une fois par minute après une modification (`matches_refreshed_at`, `prefs_updated_at`).
- Validation zod partagée `lib/validation/profile.ts`. Les formulaires gardent la saisie après une erreur.
- Migration `20261223000000_m2_profile.sql` (dev) ; tests RLS 64/64. Compte démo : profil à 90 % (pas de téléphone), modifications refusées avec message clair.
- Vérifié en navigateur sur dev (390 px et 1440 px) : passer la ville d’Abidjan à Bouaké fait bouger 8 scores sur 10.

**Reste / questions**

- Le test « changer la ville fait bouger les scores » tourne en local contre dev (la CI n’a pas de base Supabase) ; couvert aussi en test unitaire.
- Liste des métiers suggérés à enrichir avec le responsable.

## 14 décembre 2026 · M3 · Espace « Mon CV »

**Fait (branche `feat/m3-mon-cv`)**

- `/profil/cv` : carte du CV actuel (score, modèle, date, « Partagé jusqu’au »), aperçu, Télécharger, Modifier un passage, Changer de modèle, Partager, Refaire avec Radar. Deux colonnes sur ordinateur (aperçu à gauche).
- « Améliorer encore » : les critères du score non atteints (`lib/cv/score`), du plus rentable au moins rentable, chacun avec l’action qui corrige (la question de Radar correspondante, ouverte directement, retour sur « Mon CV » ; l’éditeur si le CV a été modifié à la main).
- Versions : original (fichier déposé, ouvert par URL signée 10 min), CV refait, CV adaptés (nommés d’après l’offre), suppression d’un CV adapté avec confirmation.
- Modèles : Clair, Moderne + **Compact** (une page dense, réservé aux pass) + **Premier emploi** (formation en tête). Galerie avec miniature du CV de l’utilisateur. Ligne « Modèles de CV » ajoutée aux formules (`plans.features`).
- Partage : lien aléatoire (43 caractères), valable 7 jours, révocable, e-mail et téléphone masqués par défaut (retirés côté base par `shared_cv`). Page publique `/cv/[token]` non indexée, PDF généré à la volée ; lien inconnu, expiré ou retiré → « Lien expiré ».
- Photo / PDF scanné : écran explicite « On ne lit pas encore les photos », la photo reste dans le compte.
- Migration `20261224000000_m3_cv_space.sql` (dev) ; tests RLS 70/70. Les 4 modèles PDF sont relus par notre lecteur de CV dans `tests/unit/pdf.test.ts`.

**Questions**

- Quels modèles réserver aux pass ? Proposition actuelle : seul « Compact ». Un CV au modèle Compact repasse en Clair au téléchargement si le pass a expiré.
- L’avertissement Supabase « fonction appelable sans compte » sur `shared_cv` est voulu (page publique du lien partagé).

## 14 décembre 2026 · M14 · Application installable (branche `feat/m14-installable`)

**Fait**

- Manifest complet : `id`, `start_url` `/accueil?source=pwa`, `display_override`, portrait, fond et thème navy (écran de démarrage navy sur Android), `fr-CI`, catégories, 3 raccourcis (Mes offres, Mes candidatures, Demander à Radar), 3 captures pour la fenêtre d’installation enrichie d’Android (2 téléphone, 1 ordinateur, prises sur le compte démo, sans le bandeau « Mode démo »).
- Icônes 48 à 512 px, maskable (zone de sécurité 80 %), monochrome (icônes à thème d’Android 13), `apple-icon` 180 px sans transparence, favicon SVG. Toutes générées par `node scripts/pwa-assets.mjs [--screens <url>]`.
- iPhone : plein écran, barre d’état `black-translucent` sur bande navy, titre « JobRadar », 11 écrans de démarrage (iPhone SE à 16 Pro Max), zones sûres en haut et en bas.
- Invite Android maison après une première action utile (CV refait ou première offre gardée), au plus une fois par semaine ; mesure `appinstalled`. Bouton « Installer l’appli » dans Profil, sur la landing et dans le bandeau public.
- Guide iPhone en 3 étapes (Safari) ou « Ouvre cette page dans Safari » (Chrome, Firefox, Facebook… sur iPhone). Page partageable `/installer` qui détecte l’appareil.
- Mode application : bandeaux et boutons d’installation masqués, pas de « tirer pour actualiser », liens externes ouverts dans le navigateur.
- Mises à jour : le nouveau service worker attend ; toast « Nouvelle version disponible · Mettre à jour ». Version du service worker liée au déploiement.
- Badge d’application avec le nombre de notifications non lues (là où c’est pris en charge). Écran Notifications : sur iPhone, explique qu’il faut installer l’appli (iOS 16.4+) avec un bouton vers `/installer`.
- Tests : unitaires (détection d’appareil, règle « une fois par semaine », mises à jour, manifest) ; Playwright (manifest, icônes, captures, `apple-touch-icon`, écrans de démarrage, guide iPhone, mode installé simulé, bandeau fermé une semaine).

**Reste (vérification manuelle par le responsable)**

- Critères « vrais appareils » : installer sur un Android d’entrée de gamme + un milieu de gamme (Chrome) et sur un iPhone iOS 16.4+ (Safari), joindre les captures à la PR.
- Le test e2e « une adresse invalide est signalée sur le champ » a échoué une fois sur la suite complète puis réussi 3 fois sur 3 : à surveiller (instable, sans lien avec M14).

## 14 décembre 2026 · M14 · Application installable (Android et iPhone)

**Contexte** : nouveau cahier reçu (`docs/MODULES_A_CONSTRUIRE.md` mis à jour, `docs/LANDING_PAGE.md` ajouté). Nouvel ordre : M0 → M14 → M1 → M3 → M2 → M4… M0, M1 et M2 sont faits ; le M3 en ligne couvre l’espace « Mon CV » ; le créateur de CV à 20 modèles (nouveau M3) reste à faire.

**Fait (branche `feat/m14-installable`)**

- Manifest complet : `start_url` `/accueil?source=pwa`, `display_override`, écran de démarrage navy, `lang` fr-CI, 3 raccourcis (Mes offres, Mes candidatures, Demander à Radar), 3 captures pour la fenêtre d’installation enrichie d’Android.
- Icônes 48 à 512 px, maskable 192/512 (zone sûre), monochrome (Android 13), icône iPhone 180 px sans transparence, 11 écrans de démarrage iPhone. Tout est produit par `node scripts/pwa-assets.mjs` (et `--screens <url>` pour les captures), à relancer si le logo change.
- iPhone : plein écran, barre d’état `black-translucent` avec bande navy, zones sûres sur les en-têtes collants.
- Invitation (`InstallInvite`) : feuille du bas après une première action utile (CV refait ou offre gardée), jamais dans l’appli installée, au plus une fois par semaine ; Android = fenêtre système, iPhone Safari = guide en 3 étapes.
- Bandeau public : masqué dans l’appli installée, fermé pour 7 jours, iPhone → `/installer`.
- Page partageable `/installer` : détecte Android, iPhone Safari, iPhone autre navigateur (« Ouvre cette page dans Safari »), ordinateur, appli déjà installée. Entrée « Installer l’appli » dans Profil (cachée dans l’appli).
- Mode appli : pas de rebond ni d’actualisation par glissement ; « Nouvelle version disponible · Mettre à jour » après chaque déploiement (le service worker attend l’accord, plus de bascule en pleine action).
- Badge d’icône (`setAppBadge`) branché sur la cloche, prêt pour les non-lues de M6. Écran Notifications : explication iPhone (iOS 16.4+, appli installée) + lien vers `/installer`.
- Correctif M3 : les polices du PDF sont aussi embarquées pour `/cv/[token]/pdf` (lien de CV partagé) sur Vercel.

**Reste (vérification sur vrais appareils, à faire par le responsable)** : Android d’entrée et milieu de gamme, iPhone iOS 16.4+ ; captures à joindre à la PR. `share_target` arrive avec M7.

**Questions** : aucune nouvelle.

## 14 décembre 2026 · M3 · Créateur de CV, partie 1/2 (branche `feat/m3-createur-cv`)

**Découpage** : le créateur de CV est livré en 2 PR. Partie 1 (celle-ci) : 20 modèles, style, sections, aperçu, téléchargement. Partie 2 : saisie de chaque élément dans des feuilles du bas (dont les nouvelles sections), enregistrement par champ avec annulation, glisser-déposer, photo recadrée.

**Fait**

- Base : table `cv_templates` (20 modèles, droits gratuit/Pass, ordre, activation, compteur d’usage), lisible par tous, modifiable par les admins seulement. `cv_documents` reçoit `style`, `section_order`, `hidden_sections`, `custom_sections`, `photo_path` ; `template` est contrôlé par clé étrangère ; « premier » devient « premier-emploi ». Le CV partagé par lien garde son style (sans photo). Tests RLS : 76 (dont 6 nouveaux).
- Un seul moteur de mise en page pour les 20 modèles (`lib/cv/templates/layout.tsx`), rendu en PDF (react-pdf) et à l’écran (HTML en points, mêmes polices) : l’aperçu est ce qui sera téléchargé.
- 9 mises en page : classique, bandeau, colonne latérale (colonne principale lue en premier par les logiciels de recrutement), titres en marge, centrée, frise, minimaliste, dense, formes.
- Gratuits par défaut (lu en base) : Clair, Moderne, Abidjan, Ivoire, Compact, Premier emploi. Les 14 autres demandent un Pass ; un modèle verrouillé peut être essayé en aperçu, le PDF reste en Clair.
- Style : 8 couleurs + couleur libre (assombrie automatiquement si le contraste AA n’est pas atteint), 6 paires de polices libres, taille, espacement, A4 ou Lettre US, photo du profil ronde ou carrée, « Tenir sur une page » (resserre l’espacement puis le texte, sinon prévient).
- Écran `/cv/editer` : onglets Modèle (filtres ATS ++, Avec photo, Sobres, Créatifs), Style, Sections (masquer, monter, descendre), Aperçu ; aperçu en direct à droite sur ordinateur ; enregistrement automatique ; nombre de pages affiché ; « Télécharger en PDF » et « Copier en texte ». Le compte démo peut tout essayer sans enregistrer.
- Schéma du CV : sections facultatives projets, bénévolat, permis, centres d’intérêt, « Références disponibles sur demande », section libre (rendues si remplies).
- Tests : les 20 PDF relus comme par un logiciel de recrutement (une page, texte sélectionnable, accents, expériences retrouvées) ; contenu identique quand le style change ; « Tenir sur une page » ; contraste des couleurs.

**Décisions**

- Aperçu en HTML plutôt qu’avec `pdfjs` (non installé, trop lourd pour le budget JS) : même moteur et mêmes polices, donc même rendu ; le nombre de pages vient du vrai PDF calculé côté serveur.
- Nouvelles dépendances : 6 polices libres `@fontsource` (Montserrat, DM Sans, Playfair Display, Lora, Merriweather, Roboto Slab), chargées seulement sur les écrans de CV.
- Pas d’espacement des lettres dans les titres : il coupe « PROFIL » en « P R O F I L » pour les logiciels de recrutement.

**Questions**

- Les maquettes des 20 modèles citées par le cahier ne sont pas sur ce poste : les modèles suivent la description du cahier et la charte. À comparer quand les maquettes seront disponibles.

## 14 décembre 2026 · M3 · Créateur de CV, partie 2/2 (branche `feat/m3-createur-cv-2`)

**Fait**

- Onglet **Contenu** (premier onglet) : en-tête (nom, poste visé, contact), profil, expériences, formations, compétences, langues, certifications, projets, bénévolat, permis, centres d’intérêt, « Références disponibles sur demande », section libre.
- Chaque élément s’édite dans une feuille du bas (panneau centré sur ordinateur) : champs avec limites du schéma, dates au mois, « J’occupe ce poste actuellement », une réalisation par ligne, étiquettes pour les listes courtes, erreurs simples (date de fin avant le début, année sur 4 chiffres).
- Enregistrement automatique champ par champ (CV marqué « modifié par toi » : Radar ne le réécrit plus) ; bouton **Annuler** pour la dernière modification (contenu, ordre, style ; une saisie dans une feuille = une seule étape) ; suppression annulable.
- **Glisser-déposer** au doigt ou à la souris pour les sections et les éléments (événements pointeur, compatibles Android), avec flèches pour le clavier.
- **Photo recadrée** : choix, déplacement au doigt, zoom, recadrage carré 600 px dans le navigateur, envoyée comme photo de profil ; affichée ronde ou carrée selon le style.
- Le PDF téléchargé depuis l’éditeur reprend exactement ce qui est affiché (contenu et style), y compris sur le compte démo (rien n’est enregistré en démo).

**Décisions**

- Pas de bibliothèque de glisser-déposer : un petit composant maison suffit et ne pèse presque rien.
- Le téléchargement de l’éditeur passe par un formulaire (POST) : pas de fichier stocké, rendu identique à l’aperçu.

## 14 décembre 2026 · Chantier 1 · Offres externes (branche `feat/offre-externe`)

**Fait**

- Onglets « Offres » / « Mes offres externes » en haut de la page Offres (`/offres/externes`).
- Ajout en 2 étapes : coller un lien ou le texte de l’annonce → fiche pré-remplie (poste, entreprise, ville, contrat, salaire, compétences, date limite, contact, texte) → l’utilisateur corrige puis enregistre. Un champ absent de l’annonce reste vide (bordure pointillée et « Pas trouvé dans l’annonce »).
- Liens Facebook, WhatsApp, Instagram, LinkedIn, TikTok, X, Telegram : pas de lecture, message clair qui demande de coller le texte. Page illisible ou trop courte : même message.
- Après l’enregistrement : fiche de l’offre avec score sur 100 et motifs (compétences trouvées ou manquantes, ville, contrat), « Plus tard » (favori), « Préparer ma candidature » (agent Radar, comme pour les autres offres), « Masquer » / « Réafficher », « Supprimer ». Alerte arnaque par les mêmes règles que le catalogue.
- Offre privée : ligne de `jobs` avec `owner_id`. Seul son auteur la lit, même les admins ne la voient pas. Elle n’apparaît jamais dans le catalogue, la recherche, l’agent ou les recommandations (`match_jobs` modifiée). Le compte démo est vidé chaque nuit.
- Sécurité :
  - lecture des liens côté serveur protégée contre le SSRF : http/https et ports 80/443 seulement, pas d’identifiants dans le lien, noms locaux refusés, adresses privées, locales, partagées et réservées refusées au moment de la connexion (le DNS ne peut pas rediriger vers le réseau interne), 3 redirections maximum vérifiées une à une, 600 Ko et 7 s maximum ;
  - le texte de l’annonce est une donnée : extraction par règles, rien n’est exécuté ;
  - quota `external_offers` : 10 par mois en gratuit, 200 par mois avec un pass (garde-fou) ;
  - limite de fréquence : 20 par heure.
- Migrations `20261226000000_external_offers.sql` et `20261226000100_external_offers_policies.sql`, appliquées sur **jobradar-dev uniquement**. Tests RLS : 85/85 (9 nouveaux : chacun ne voit, ne modifie et ne supprime que ses offres ; pas d’offre au nom d’un autre ; rien dans le catalogue).
- Tests : 27 tests unitaires (adresses bloquées, liens refusés, lecture de page, extraction d’une annonce Facebook type, rien d’inventé, frais de dossier jamais lus comme salaire, formulaire) ; e2e : `/offres/externes` exige d’être connecté.
- Vérifié sur la base de test, écran de 375 px : lien Facebook → demande du texte ; texte collé → fiche correcte ; une phrase piège dans l’annonce n’a aucun effet ; score 56 avec motifs ; candidature préparée ; offre absente du catalogue ; « Masquer » marche.

**Décisions**

- Pas de nouvelle table : une offre externe est une ligne privée de `jobs`. Le score, les favoris et la préparation de candidature marchent donc sans copie de code.
- Extraction par règles (adaptateur de démonstration gratuit). Un adaptateur IA (`AI_MODEL_FAST`, sorties structurées, annonce passée comme bloc de données) pourra la remplacer derrière `OfferExtractor`, après accord sur le coût.
- Le quota est compté quand l’annonce est lue, pas à l’enregistrement (c’est l’étape qui coûtera avec l’IA).
- La date limite devient la date de fin de l’offre. Sans date limite, l’offre est suivie 45 jours.

**Reste à faire / questions**

- Brancher l’adaptateur IA d’extraction quand il sera validé (coût par annonce à estimer).
- Les compteurs du tableau de bord admin (« offres actives ») incluent les offres externes : seulement un chiffre, aucun contenu visible.
- Aperçu Vercel : https://jobradar-git-feat-offre-externe-zarclentrepreneur-2170.vercel.app (protégé : il faut être connecté à son compte Vercel). CI verte.

## 14 décembre 2026 · Chantier 2 · Fiche d’offre plus riche (branche `feat/fiche-offre`)

**Fait**

- Carte d’offre de la liste :
  - score mis en avant (anneau de 64 px, mention « match ») ;
  - 2 ou 3 motifs courts tirés des données : « Compétence Sage trouvée » ou « 2 compétences trouvées : … », « Ville proche » / « Dans ta commune » / « Télétravail », « CDI recherché », « Salaire indiqué ».
- Informations de la carte : ancienneté (« il y a 3 j »), type de contrat, ville, salaire **seulement s’il est indiqué** (plus de « Salaire non précisé »). Même règle sur la fiche détaillée et sur la liste hors ligne.
- « Candidat précoce » : offre publiée il y a 72 h au plus **et** moins de 5 candidatures préparées sur JobRadar. Fonction `job_applicant_counts` : elle renvoie un nombre par offre, jamais qui a postulé. Si le comptage échoue, le badge n’est pas affiché (rien n’est supposé). Conseil de Radar adapté sur la fiche.
- Migration `20261227000000_job_applicant_counts.sql`, appliquée sur **jobradar-dev uniquement**. Tests RLS : 2 nouveaux (un nombre seulement ; refusé aux visiteurs).
- Tests :
  - 7 tests unitaires (motifs : seulement des faits, rien quand les données manquent ; salaire ; candidat précoce) ;
  - un test e2e sur `/kit` (score, motifs, badge, salaire absent quand il n’existe pas, rien ne déborde à 360 px).
- Vérifié sur la base de test, à 375 px : motifs corrects, salaire seulement quand l’offre en a un, badge « Candidat précoce » sur une offre de moins d’une heure.

**Décisions**

- « Peu de candidats » = candidatures préparées ou envoyées **sur JobRadar** : c’est la seule donnée réelle dont on dispose. Seuils dans `lib/matching/highlights.ts` (72 h, moins de 5).
- Les motifs courts ne montrent que des points positifs et vérifiables. Les points à surveiller restent sur la fiche détaillée.

**Questions**

- ~~Seuils de « Candidat précoce » à valider~~ : validés par le responsable le 15 décembre 2026 (72 h, moins de 5 candidatures).

**Aperçu**

- Aperçu Vercel : https://jobradar-git-feat-fiche-offre-zarclentrepreneur-2170.vercel.app (protégé : il faut être connecté à son compte Vercel). CI verte.

## 15 décembre 2026 · Chantier 3 · Filtres sauvegardés (branche `feat/filtres-sauvegardes`)

**Fait**

- Dans Offres, dès qu’un métier, une ville, un contrat ou « Moins de 7 jours » est choisi : « Enregistrer ce filtre », avec un nom proposé (« Comptable, Abidjan, CDI ») et modifiable.
- Barre « Mes filtres » sous les filtres rapides : un tap réapplique le filtre ; le filtre actif est surligné.
- Page `/offres/filtres` (« Gérer ») : ouvrir, renommer, supprimer, avec le compteur « 3 sur 5 ».
- Limite : 5 filtres en gratuit, 30 avec un pass. Elle est contrôlée en base par un déclencheur, quel que soit le client. Au-delà, un message propose de supprimer un filtre ou de voir les pass. Deux filtres ne peuvent pas porter le même nom.
- Table `saved_filters` avec RLS (lecture et écriture par le propriétaire seulement). Migration `20261228000000_saved_filters.sql`, appliquée sur **jobradar-dev uniquement**. Tests RLS : 6 nouveaux (5 filtres permis, le 6e refusé en gratuit, permis avec un pass, personne ne lit, renomme ou supprime ceux d’un autre, pas de filtre au nom d’un autre).
- Tests : 3 tests unitaires (valeurs gardées et vérifiées, nom proposé, lien, longueur du nom) ; e2e : `/offres/filtres` exige d’être connecté.
- Vérifié sur la base de test, à 375 px : enregistrer (nom proposé), réappliquer en un tap (filtre surligné), renommer, supprimer.

**Décisions**

- Seuls les filtres de recherche sont gardés (texte, ville, contrat, récence). Le tri et « Favoris » n’en font pas partie.
- Limite dans `plans.limits.saved_filters_max`, modifiable sans toucher au code.

**Questions**

- ~~Limite avec un pass~~ : tranché le 15 décembre 2026 (le responsable m’a laissé choisir) : 5 en gratuit, 30 avec un pass. Assez pour plusieurs métiers et villes ; modifiable dans `plans.limits` sans toucher au code.

**Aperçu**

- Aperçu Vercel : https://jobradar-git-feat-filtres-sauvegardes-zarclentrepreneur-2170.vercel.app (protégé : il faut être connecté à son compte Vercel). CI verte.

## 15 décembre 2026 · Chantier 4 · Propositions de Radar à l'ouverture (branche `feat/radar-suggestions`)

**Fait**

- À l'ouverture de Radar, sous le message d'accueil (ou sous la dernière conversation) : bloc « Par quoi on commence ? » avec 3 ou 4 actions choisies selon le profil :
  - « Voir mes meilleurs matchs » (« 7 offres à 70+ pour toi ») ;
  - « Poser une question sur une offre » : pré-remplit le champ avec « À propos de l'offre « Comptable » chez … : » ; rien n'est envoyé tant que l'utilisateur n'a pas écrit ;
  - « Améliorer mon CV » (seulement si le CV n'est pas encore refait ou a un score sous 80, avec « Score actuel : 62/100 ») ;
  - « Ajuster mes préférences » ;
  - selon la situation : « Préparer mon entretien » (candidature au stade entretien), « Relancer un recruteur » (relance arrivée à échéance) ;
  - sans CV : « Déposer mon CV », « Ajuster mes préférences », « Trouve-moi des offres ».
- Le bloc disparaît dès le premier message. Il n'apparaît pas quand Radar est ouvert sur un sujet précis (relance, entretien, lettre).
- **Aucun appel d'IA pour choisir les actions** : de simples lectures en base (profil, CV, recommandations, candidatures), sous RLS. Les actions « message » sont comprises par les intentions existantes (`lib/agent/intents.ts`), ce qui est vérifié par un test.
- Code : `lib/agent/starters.ts` (choix des actions, fonction pure testée) ; `RadarChat` affiche les actions.
- Tests : 5 tests unitaires (profil type, 3 à 4 actions au plus, sans CV, action CV seulement si utile, intentions reconnues) ; e2e : `/radar` exige d'être connecté (existant).
- Pas de migration.
- Vérifié sur la base de test, à 375 px : 4 actions adaptées au compte, « Poser une question » pré-remplit le champ, « Préparer mon entretien » obtient la réponse habituelle de Radar, rien ne déborde.

**Décisions**

- « Meilleurs matchs » = recommandations à 70 ou plus. CV « à améliorer » = pas encore refait ou score sous 80.
- Une question sur une offre pré-remplit le message au lieu de l'envoyer : l'utilisateur garde la main, et aucun message n'est décompté de son quota sans qu'il l'ait voulu.

**Questions**

- Aucune.

**Aperçu**

- Aperçu Vercel : https://jobradar-git-feat-radar-suggestions-zarclentrepreneur-2170.vercel.app (protégé : il faut être connecté à son compte Vercel). CI verte.

## 15 décembre 2026 · Chantier 5 · Préparer un entretien (branche `feat/entretien`)

**Fait**

- Page `/candidatures/entretien`, accessible depuis Candidatures (« Préparer un entretien »).
- Questions écrites à la main, en français :
  - 9 métiers : commerce, comptabilité, bâtiment, informatique, banque, logistique, santé, hôtellerie-restauration, administration ;
  - 5 questions par métier, plus 6 questions qu'on pose partout ;
  - pour chacune : ce que le recruteur veut savoir et un conseil de réponse.
- Le métier affiché par défaut vient d'une candidature au stade entretien, sinon du métier visé dans le profil, sinon « Questions générales ». On en change en un tap.
- « M'entraîner sur cette question » : l'utilisateur écrit sa réponse, puis « Avoir l'avis de Radar » donne ses points forts et ce qu'il peut améliorer (longueur, « je », chiffre, résultat, pas de critique d'un ancien employeur).
- Quota : 3 avis par mois en gratuit, 60 avec un pass (`plans.limits.interview_feedback_per_month`). Au-delà, un message et « Voir les pass » ; les questions et conseils restent libres. Limite anti-abus : 20 avis par heure. Compteur affiché sur la page et dans « Abonnement ».
- Migration `20261229000000_interview_feedback.sql` (compteur et quota), appliquée sur **jobradar-dev uniquement**. Tests RLS : 3 nouveaux (3 avis en gratuit, le 4e refusé, 60 avec un pass).
- Tests : 6 tests unitaires (métiers demandés présents, questions complètes, métier deviné, avis du coach) ; e2e : la page exige d'être connecté.
- Vérifié sur la base de test, à 375 px : métier deviné (logistique), avis de Radar correct sur une réponse structurée, compteur qui baisse, rien ne déborde. Corrigé ensuite : le métier choisi apparaît en premier dans les puces, et le « ? » ne passe plus seul à la ligne.

**Décisions**

- L'avis passe par une interface `InterviewCoach` (`lib/interview/coach.ts`). En attendant la validation du fournisseur d'IA (CLAUDE.md §0), c'est un adaptateur de démonstration à règles visibles : **aucun appel externe, aucun coût**. Le modèle principal pourra le remplacer sans toucher à la page.
- La migration redéfinit `use_quota` avec le cas `external_offers` du chantier 1. Ainsi, l'ordre de fusion des deux branches n'a pas d'importance.

**Questions**

- ~~Quota des avis~~ : tranché le 15 décembre 2026 (le responsable m’a laissé choisir) : 3 par mois en gratuit, 60 avec un pass. Assez pour essayer gratuitement, et largement assez pour préparer plusieurs entretiens avec un pass ; modifiable dans `plans.limits`.
- ~~Vrai modèle pour l’avis~~ : tranché le 15 décembre 2026 : on garde les règles (aucun coût) tant que le fournisseur d’IA et la dépense ne sont pas validés (CLAUDE.md §0). Le modèle se branchera derrière `InterviewCoach` le moment venu.

**Aperçu**

- Aperçu Vercel : https://jobradar-git-feat-entretien-zarclentrepreneur-2170.vercel.app (protégé : il faut être connecté à son compte Vercel). CI verte.

## 15 décembre 2026 · M4 · Espace recruteur, partie publique et compte (branche `feat/m4-recruteurs`)

**Fait**

- Page publique `/recruteurs` (remplace « Bientôt ») :
  - accroche « Recrutez les bons profils, déjà préparés », 3 avantages, 3 étapes, tarifs, FAQ ;
  - bouton « Publier une offre » vers l'inscription et « J'ai déjà un compte ».
- Inscription recruteur `/recruteurs/inscription` :
  - déconnecté : le même lien de connexion par e-mail que les candidats, sans la case « analyse de mon CV » (remplacée par l'acceptation des conditions) ni la barre d'étapes candidat ;
  - connecté : formulaire « Toi » (nom, téléphone, fonction) puis « L'entreprise » (raison sociale, secteur, taille, ville, site web, RCCM facultatif) ;
  - l'entreprise est créée « En vérification » par la fonction serveur `register_company`. C'est elle seule qui passe le compte en rôle `recruiter`, jamais le navigateur.
- Espace `/recrutement` avec sa propre mise en page : barre du bas sur téléphone, rail latéral sur ordinateur, sans la barre candidat. 5 onglets :
  - Tableau de bord : statut de vérification et « Pour bien démarrer » ;
  - Offres et Candidats : états vides en attendant M5 ;
  - Entreprise : présentation, logo, équipe, invitations ;
  - Compte : nom, téléphone, déconnexion, suppression.
- Un candidat qui ouvre `/recrutement` reçoit une 404. Un recruteur qui ouvre l'espace candidat ou l'onboarding est renvoyé vers `/recrutement`.
- Logo : bucket public `logos` (1 Mo, PNG/JPEG/WebP). Le type est lu dans les octets du fichier. Seuls les membres de l'entreprise peuvent écrire.
- Équipe :
  - le responsable invite un collègue par e-mail. Tant que les e-mails sont simulés, le lien d'invitation (14 jours) s'affiche pour être envoyé à la main ;
  - le collègue crée son compte avec cette adresse et rejoint l'entreprise comme « Membre » ;
  - le responsable peut retirer un membre ou annuler une invitation.
- Page publique `/entreprises/[slug]` pour les entreprises vérifiées : badge « Entreprise vérifiée », secteur, ville, taille, site, présentation, avantages. « Offres ouvertes » est vide jusqu'à M5.
- Fiche d'offre : si le nom de l'entreprise de l'offre correspond exactement à une entreprise vérifiée, la pastille « Entreprise vérifiée » mène à sa page (lien provisoire par le nom jusqu'à `jobs.company_id` en M5).
- Admin : nouvel onglet « Entreprises » (`/admin/entreprises`). La file « À vérifier » permet de vérifier, refuser (motif obligatoire, visible par le recruteur) ou remettre en vérification. Chaque décision est écrite dans le journal d'audit.
- Migrations sur **jobradar-dev uniquement** :
  - `20261230000000_m4_recruiters.sql` : tables `companies`, `company_members` et `company_invitations` avec RLS, fonctions `register_company`, `accept_company_invitation` et `admin_set_company_status`, bucket `logos` ;
  - `20261230000100_m4_company_ownership.sql` : quand le responsable part, le plus ancien membre le devient. Une entreprise sans membre est supprimée. Un membre retiré redevient un compte simple.
- Tests RLS : 24 nouveaux, 120 au total, tous verts sur la base de test. Ils vérifient notamment :
  - un recruteur ne voit pas l'entreprise d'un autre ;
  - il ne peut ni valider sa propre entreprise ni modifier celle d'un autre ;
  - un visiteur ne voit que les entreprises vérifiées ;
  - une invitation ne marche que pour son adresse e-mail ;
  - renommer une entreprise vérifiée la remet en vérification.
- Tests : 6 tests unitaires (formulaire, site web, type d'image) ; 6 tests e2e (page publique, conditions, 404, accès protégé). 304 unitaires et 66 e2e verts.
- Vérifié sur la base de test, à 375 px et sur ordinateur :
  - inscription recruteur, puis statut « En vérification » ;
  - présentation enregistrée ;
  - invitation créée puis acceptée par un second compte ;
  - un compte candidat reçoit une 404 sur `/recrutement` et un message clair sur l'inscription recruteur ;
  - page publique de l'entreprise une fois vérifiée.

**Décisions**

- **Un compte = un rôle** au MVP. Un compte candidat qui a déjà un CV ou une candidature ne peut pas devenir recruteur : il faut une autre adresse e-mail. Un compte tout neuf peut le devenir.
- Un recruteur appartient à une seule entreprise au MVP.
- Tant que l'entreprise est en vérification, le recruteur peut tout préparer. La règle « pas de publication avant vérification » sera appliquée par M5, qui crée les offres.
- Renommer une entreprise vérifiée, ou changer son RCCM, la remet en vérification. Seul un admin change le statut.
- Les membres ne voient pas le nom de leurs collègues (la RLS des profils l'interdit) : ils s'affichent « Collègue » avec leur fonction.
- Les maquettes m04-recruteurs-public et m04-inscription-entreprise sont **introuvables** (ni dans le dépôt ni sur le Bureau, les Documents ou les Téléchargements). Les écrans suivent le design system existant.

**Questions**

- Tarifs recruteurs : la page dit « Créer ton compte est gratuit, les tarifs de publication seront annoncés avant l'ouverture ». Faut-il afficher « Gratuit pendant le lancement » ? C'est au responsable de décider.
- Compte de démonstration recruteur : le compte démo actuel est un candidat (un compte = un rôle). Faut-il un second compte démo « recruteur » rempli ? Proposition : oui, avec M5, quand il y aura des offres et des candidats à montrer.
- Délai de vérification annoncé : « en général sous 2 jours ouvrés ». À confirmer.

**Aperçu**

- Aperçu Vercel : https://jobradar-git-feat-m4-recruteurs-zarclentrepreneur-2170.vercel.app (protégé : il faut être connecté à son compte Vercel). CI verte.

## 15 décembre 2026 · M5 partie 1/2 · Offres des recruteurs (branche `feat/m5-recruteurs-offres`)

M5 est découpé en deux PR, comme M3 :

- partie 1 (celle-ci) : le recruteur crée, soumet et publie ses offres ; validation admin ; page entreprise avec offres ;
- partie 2 : « Postuler via JobRadar », liste des candidats triés par score, fiche candidat, pipeline, messages, compte démo recruteur.

**Fait**

- Création d'offre en 4 étapes (`/recrutement/offres/nouvelle`) :
  - Poste : intitulé, contrat, ville, lieu (sur place, hybride, télétravail) ;
  - Détails : salaire en FCFA (« non précisé » possible mais déconseillé), description, missions, profil recherché, compétences avec suggestions ;
  - Candidature : via JobRadar (recommandé), par e-mail ou par lien, jusqu'à 3 questions aux candidats, date limite (60 jours au plus) ;
  - Aperçu « comme le verra le candidat ».
- **Anti-arnaque** : une offre qui demande de l'argent aux candidats (frais de dossier, de formation, caution…) ne peut pas être publiée. Le contrôle est fait dans l'aperçu, puis à nouveau par la base de données (impossible de le contourner).
- Cycle de vie : brouillon → en validation → publiée ou refusée (avec motif), puis clôturée.
  - Une entreprise vérifiée sans refus dans les 90 derniers jours publie directement. Sinon l'offre passe en validation. L'admin peut couper la publication directe.
  - Modifier une offre publiée d'une entreprise qui n'a plus droit à la publication directe la renvoie en validation. Modifier une offre refusée la remet en brouillon.
- Liste des offres (`/recrutement/offres`) : statut, vues, date limite. Fiche d'une offre : chiffres, motif de refus, actions (publier, retirer de la validation, prolonger de 15 jours, clôturer, dupliquer, supprimer un brouillon).
- Tableau de bord recruteur : offres en ligne, en validation, vues ; étape « Publier ta première offre ».
- Admin `/admin/offres` : file « Offres de recruteurs à valider » (publier, ou refuser avec motif obligatoire) et interrupteur de publication directe. Une offre d'entreprise non vérifiée ne peut pas être publiée. Chaque décision va dans le journal d'audit.
- Côté candidat :
  - l'offre d'une entreprise apparaît dans le catalogue et le matching dès sa publication ;
  - pastille « Entreprise vérifiée » liée par `company_id` (plus par le nom) ;
  - missions, profil recherché et adresse e-mail de candidature affichés ;
  - chaque ouverture par un candidat compte une vue (pas celles des membres de l'entreprise).
- Page publique `/entreprises/[slug]` : liste des offres ouvertes.
- Migration `20261231000000_m5_recruiter_offers.sql` sur **jobradar-dev uniquement** :
  - nouvelles colonnes de `jobs` (entreprise, statut, motif de refus, mode de candidature, lieu, missions, profil, questions, vues…), source « Offres des recruteurs » ;
  - table `app_settings` (réglage `recruiter_auto_publish`) ;
  - fonctions `submit_job`, `recruiter_job_action`, `admin_set_job_status`, `record_job_view` ; `match_jobs` ne propose que les offres publiées ;
  - un recruteur ne peut ni publier à la main, ni toucher aux offres d'une autre entreprise, ni voir leurs brouillons.
- Tests RLS : 22 nouveaux, 143 au total, tous verts sur la base de test. Unitaires : 6 nouveaux (310 verts). E2E : routes recruteur protégées ajoutées (66 + 7 verts).
- Vérifié sur la base de test (375 px et ordinateur) : offre avec frais bloquée dans l'aperçu et par le serveur ; offre corrigée publiée directement ; vue par un candidat avec badge et score ; page entreprise avec l'offre ; refus admin sans motif refusé, puis avec motif ; interrupteur de publication directe.

**Décisions**

- Publication directe activée par défaut pour les entreprises vérifiées sans refus récent (90 jours). Réglable par l'admin.
- Une offre de recruteur dure 30 jours par défaut, 60 au plus ; prolongation de 15 jours.
- Pour tester l'admin sur la base de test, un compte `admin-test@jobradar-dev.test` a été créé (base de test seulement).

**Questions**

- Les maquettes `m05-*` sont introuvables (`docs/maquettes/modules/` n'existe pas). Les écrans suivent le design system.
- Délai annoncé pour la validation d'une offre : « en général sous 1 jour ouvré ». À confirmer.
- Paiement côté recruteur : rien n'est facturé. Un éventuel paiement restera derrière un interrupteur, sur décision du responsable.

**Aperçu**

- Aperçu Vercel : https://jobradar-git-feat-m5-recruteurs-offres-zarclentrepreneur-2170.vercel.app (protégé : il faut être connecté à son compte Vercel). CI verte. PR #35 en brouillon.

## 15 décembre 2026 · M5 partie 2/2 · Candidatures via JobRadar, suivi recruteur, démo (branche `feat/m5-recruteurs-candidats`)

Branche créée à partir de la partie 1 (PR #35). Sa PR vise la branche de la partie 1 et se fusionne après elle.

**Fait**

- **Postuler via JobRadar** (côté candidat) :
  - sur une offre d'entreprise en mode « Via JobRadar », l'écran de préparation propose « Postuler via JobRadar » ;
  - un écran de confirmation montre exactement ce qui sera partagé : CV adapté (ou amélioré), lettre choisie, coordonnées, réponses aux questions de l'offre. Il faut cocher une case d'accord avant d'envoyer ;
  - la base de données fait elle-même une copie de ce qui est partagé. Le recruteur ne lit jamais les tables du candidat ;
  - une seule candidature par offre ; un compte recruteur ou le compte démo candidat ne peut pas postuler.
- **Statut suivi par le recruteur** : l'étape du recruteur est recopiée sur la candidature du candidat (« Envoyée via JobRadar », « Vue par le recruteur », « Présélectionnée », « Entretien proposé » avec date et lieu, « Offre reçue », « Embauche confirmée », « Non retenue »). Les messages du recruteur s'affichent dans la candidature et passent en « lu » à l'ouverture.
- **Côté recruteur** :
  - `/recrutement/candidats` : candidats triés par score (le même que celui vu par le candidat), filtre par offre et par étape. Onglets sur téléphone, colonnes Nouveau → Présélectionné → Entretien → Offre → Embauché → Refusé sur ordinateur ;
  - fiche candidat : score et constats (compétences, ville, expérience, contrat recherché), coordonnées, réponses, lettre, CV en lecture seule ;
  - changement d'étape instantané ; un entretien demande une date et un lieu ;
  - note interne, invisible pour le candidat ;
  - messages avec modèles modifiables : invitation à un entretien (date et lieu remplis), refus poli, présélection, proposition d'embauche, message libre. E-mail simulé (adaptateur de démo) ;
  - tableau de bord : candidatures de la semaine, à traiter, prochain entretien ; nombre de candidatures par offre.
- **Démo recruteur** : bouton « Visiter l'espace recruteur en démo » sur `/recruteurs`. Entreprise fictive « Lagune Distribution (démo) », 2 offres, 5 candidats fictifs à différentes étapes, un message. Remise à zéro chaque nuit par la tâche de démo existante (même mot de passe que la démo candidat, aucune nouvelle variable obligatoire). La base cache cette entreprise et ses offres à tous les vrais utilisateurs. Invitations, logo, fiche entreprise, compte et suppression du compte sont bloqués dans la démo.
- Migrations sur **jobradar-dev uniquement** :
  - `20270101000000_m5_inbound_applications.sql` : table `inbound_applications`, colonnes de suivi sur `applications`, fonction `apply_via_jobradar`, table `recruiter_messages` ;
  - `20270101000100_m5_message_application.sql` : lien message → candidature du candidat ;
  - `20270101000200_m5_recruiter_demo.sql` : `companies.is_demo`, offres de démo cachées, tâche de remise à zéro autorisée.
- Tests RLS : 29 nouveaux, 172 au total, tous verts sur la base de test. Ils vérifient notamment : une autre entreprise ne voit pas la candidature et ne peut pas écrire au candidat ; le candidat ne lit pas le côté recruteur et ne peut pas changer son étape ; le recruteur ne peut pas modifier ce qui a été partagé ; un entretien exige une date ; l'entreprise de démo et ses offres sont invisibles.
- Tests : 8 unitaires (statuts, étapes, date d'entretien, modèles, tri par score, constats recruteur), 318 verts ; e2e 72 verts (route candidats protégée).
- Vérifié sur la base de test (375 px et ordinateur) : démo recruteur ; entretien proposé et message envoyé sur un candidat fictif ; parcours complet avec de vrais comptes de test : le candidat postule via JobRadar → le recruteur le voit trié par score (70, le même que le candidat) → propose un entretien → le candidat voit « Entretien proposé » avec la date et le lieu.

**Décisions**

- Le CV partagé est le CV adapté à l'offre s'il existe, sinon le CV amélioré. Il est affiché en lecture seule ; pas de PDF pour le recruteur au MVP.
- Si le candidat supprime sa candidature ou son compte, la copie partagée disparaît aussi chez le recruteur.
- Les raisons du score sont réécrites pour le recruteur (constats), au lieu des conseils adressés au candidat.

**Questions**

- Recherche de profils (candidats visibles) et paiement côté recruteur : non faits, derrière des décisions du responsable.
- Prévenir le recruteur par e-mail à chaque nouvelle candidature ? Pour l'instant, seulement dans son espace.
- Le candidat ne peut pas encore répondre aux messages du recruteur dans l'app (il a ses coordonnées dans le message). À décider.

**Aperçu**

- Aperçu Vercel : https://jobradar-git-feat-m5-recruteurs-candidats-zarclentrepreneur-2170.vercel.app (protégé : il faut être connecté à son compte Vercel). CI verte. PR #36 en brouillon, empilée sur #35.

## 15 décembre 2026 · M5 en production, correctif démo recruteur (branche `fix/recruiter-demo-error`)

- M5 fusionné dans main (PR #35 puis #36) avec l'accord du responsable. Les 4 migrations M5 sont appliquées en production ; tests RLS verts en production (exécutés puis annulés). Déploiement Vercel réussi.
- En production, le compte démo recruteur est créé par la tâche horaire (xx:45) et rempli par la remise à zéro de nuit (01:30).
- Correctif : quand la démo recruteur est indisponible, le bouton de `/recruteurs` affiche maintenant « La démo recruteur n'est pas disponible pour le moment. Réessaie plus tard. ». Avant, la page revenait sans aucun message. La page reste statique (message renvoyé au formulaire, sans paramètre d'URL). Vérifié en local contre la base de test : message affiché en cas d'échec, démo ouverte quand le compte est prêt. lint, typecheck, 318 tests unitaires, 72 e2e verts.

## 17 décembre 2026 · E-mails réels avec Resend (branche `feat/resend-emails`)

- Paquet `resend` ajouté (SDK officiel, côté serveur uniquement). `lib/notifications/email.ts` : adaptateur `resend` en plus de `demo`, choisi par `EMAIL_PROVIDER=resend` (il faut aussi `RESEND_API_KEY`, sinon aucun e-mail). Expéditeur : `Radar JobRadar <notifications@jobradar-ci.app>`.
- L'adaptateur ne lève jamais d'erreur : un refus de Resend ou une panne réseau renvoie « error ». Les journaux ne contiennent que le code d'erreur, sans adresse, sujet ni clé. La tâche `/api/cron/notifications` continue pour les autres utilisateurs et compte les échecs (`emailErrors`).
- `supabase/config.jsonc` : SMTP personnalisé (smtp.resend.com, port 465, utilisateur `resend`, mot de passe `env(RESEND_API_KEY)`, expéditeur notifications@jobradar-ci.app) et modèles français « Ton code JobRadar » activés. Ce fichier ne sert qu'en local : les projets hébergés se règlent dans le tableau de bord Supabase.
- Tests : sélection de l'adaptateur, expéditeur, refus et panne réseau (319 tests unitaires verts). lint, typecheck et build verts.

**À faire hors code (responsable)**

- Vercel : `RESEND_API_KEY` (sensible) et `EMAIL_PROVIDER=resend`, d'abord en Preview pour tester, en Production seulement au moment de fusionner.
- Supabase, Authentication > Emails > SMTP Settings : hôte smtp.resend.com, port 465, utilisateur `resend`, mot de passe = clé Resend, expéditeur notifications@jobradar-ci.app, nom « Radar JobRadar ». Puis modèles « Confirm signup » et « Magic Link » : sujet « Ton code JobRadar », contenu de `supabase/templates/code.html`. D'abord sur jobradar-dev.

**Point ouvert**

- Envoi réel de test fait le 17/12 depuis le poste local (Resend a accepté l'e-mail, expéditeur notifications@jobradar-ci.app).

## 17 décembre 2026 · Chantier « mise en production complète » (branche `chore/production-kickoff`)

### Inventaire du 17/12

- **Supabase** : `jobradar-dev` (`wtyikwaenttgtfkaprwx`) et `JobRadar` production (`tutbelavrzxcsvwerddp`), Irlande. Les **29 migrations** de `supabase/migrations/` sont appliquées sur les deux projets (`supabase migration list`, local = distant, de `20261213000000` à `20270101000200`). Aucune migration manquante.
- **Vercel** : projet `jobradar`, dernier déploiement de production prêt (fusion de la PR #39). Variables (noms seulement) :
  - Production : `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_APP_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `CRON_SECRET`, `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, `RESEND_API_KEY`, `EMAIL_PROVIDER`, `DEMO_ACCOUNT_PASSWORD` (à retirer avec la démo) ;
  - Preview : `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `DEMO_ACCOUNT_PASSWORD` (à retirer) ;
  - Development : `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
- **Resend** : connecteur sans droits suffisants le 17/12 (domaines et clés illisibles). Domaine `jobradar-ci.app` et clé à vérifier après reconnexion par le responsable.
- **Spécifications** : `docs/LANDING_PAGE.md` et `docs/MODULES_A_CONSTRUIRE.md` présents. `RESTE_A_CONSTRUIRE.md` et les maquettes `landing/`, `modules/`, `reste/` ne sont ni sur le poste ni dans les fichiers du projet : demandées au responsable.

### Accords du responsable (17/12, prompt « mise en production » confirmé par « Oui »)

- appliquer les migrations manquantes en production ;
- modifier les variables Vercel Production et les réglages Auth, Storage et SMTP du Supabase de production ;
- fusionner sur `main` chaque PR dont la CI et l'aperçu Vercel sont verts ;
- créer le compte de test (script, mot de passe lu dans `TEST_ACCOUNT_PASSWORD`, jamais dans le dépôt) ;
- supprimer le mode démo, y compris `/demo`, les comptes démo et leurs données.

Restent soumis à accord : toute dépense, la suppression ou la remise à zéro d'un projet Supabase ou Vercel, l'affichage d'un secret.

### Fait

- `lib/config/services.ts` : pour chaque service externe (Anthropic, Techmap, CinetPay, Resend, SMS, embeddings, Sentry), état actif ou inactif selon la présence des variables, message français à afficher quand il est inactif, liste des variables manquantes. Tests dans `tests/unit/services.test.ts` (les deux états pour chaque service).

### Questions

- Le compte de test `test@gmail.com` avec un mot de passe à 6 chiffres en production est devinable par n'importe qui. Il sera candidat seulement et marqué `is_test`. À supprimer après la recette (`pnpm account:test --delete`) ?
- La mise à jour de la §0 de `CLAUDE.md`/`AGENTS.md` demandée par le prompt n'est pas encore faite (bloquée par le contrôle de sécurité de l'outil, à refaire avec le responsable).

## 17 décembre 2026 · Chantier « mise en production » (prompt PROMPT_PRODUCTION.md)

### Accords écrits du responsable (pour ce chantier)

Ils remplacent, pour ce chantier, les demandes d'autorisation des §0, §17, §18 et §19 de CLAUDE.md :

- appliquer toutes les migrations manquantes sur la base production ;
- modifier les variables Vercel Production et les réglages Auth, Storage et SMTP du Supabase de production ;
- fusionner sur `main` chaque PR dont la CI et l'aperçu Vercel sont verts (la fusion déploie la production) ;
- créer le compte de test `test@gmail.com` (mot de passe lu dans `TEST_ACCOUNT_PASSWORD`, jamais dans le dépôt) ;
- supprimer le mode démo, y compris `/demo`, le compte « Visiter en démo » et ses données.

Restent interdits sans nouvel accord : toute dépense, la suppression ou la remise à zéro d'un projet Supabase ou Vercel, l'affichage d'un secret.

### Inventaire (17/12)

- **Supabase** : `jobradar-dev` (`wtyikwaenttgtfkaprwx`) et production `JobRadar` (`tutbelavrzxcsvwerddp`) ont chacun les **29 migrations** du dépôt (dernière : `20270101000200`). 25 tables, toutes avec RLS. Extensions `vector`, `pg_cron`, `pg_net`. Buckets `cv` (privé) et `logos` (public). 5 tâches planifiées actives (`jobs-pipeline`, `matches-nightly`, `notifications`, `demo-reset`, `demo-password`). Coffre : secrets `app_url` et `cron_secret` présents en production, absents sur dev (les tâches de dev ne font rien).
- **Vercel** : projet `jobradar`, production sur `main` (https://jobradar-iota-five.vercel.app). Variables Production : URL et clé publique Supabase, clé service, `CRON_SECRET`, VAPID (3), `NEXT_PUBLIC_APP_URL`, `RESEND_API_KEY`, `EMAIL_PROVIDER`, `DEMO_ACCOUNT_PASSWORD`. Preview : URL et clé publique Supabase (dev), `DEMO_ACCOUNT_PASSWORD`, et depuis ce jour `RESEND_API_KEY` et `EMAIL_PROVIDER`. Protection des aperçus désactivée depuis le 16/12 (aperçus publics).
- **Resend** : le connecteur refuse (« additional permissions », à reconnecter). La clé de `.env.local` n'a que le droit d'envoi : impossible de lister domaines et clés. Le domaine `jobradar-ci.app` est vérifié (envoi accepté depuis notifications@jobradar-ci.app). Pas de clé `jobradar-prod` créée : la clé existante sert en Preview et Production.
- **Spécifications** : les chemins `/mnt/project-files/jobradar/...` n'existent pas sur ce poste. Présents dans le dépôt : `docs/MODULES_A_CONSTRUIRE.md`, `docs/LANDING_PAGE.md`. **Introuvables** : `RESTE_A_CONSTRUIRE.md` et les maquettes `landing/`, `modules/`, `reste/` (recherche sur tout le profil utilisateur). Les écrans sont construits d'après le texte des spécifications et le design system.

### Étape 1 · Resend (fait)

- SMTP Resend et modèles français réglés sur **dev puis production** par `supabase config push` (fichier réduit à ces réglages ; le diff a été relu avant chaque envoi). La production avait déjà le SMTP (réglé par le responsable) ; il manquait les modèles et les URL : Site URL était encore `http://localhost:3000` et la liste des redirections vide. Corrigé.
- Modèle d'e-mail : **lien** au lieu de code (`supabase/templates/link.html`, sujet « Ton lien de connexion JobRadar »), car l'application envoie un lien de connexion et n'a pas d'écran de saisie de code pour l'e-mail.
- Vercel Preview : `RESEND_API_KEY` (sensible) et `EMAIL_PROVIDER=resend`.
- Contrôle : inscription réelle sur l'URL de production avec `delivered@resend.dev` → « Lien envoyé » (Supabase a remis l'e-mail à Resend) ; même test sur dev. Comptes de test supprimés ensuite. Le clic sur le lien n'a pas pu être testé : pas de boîte de réception accessible (voir Questions).
- Fiche : `docs/branchements/resend.md`.

### Questions

- Test du lien de connexion de bout en bout : à faire par le responsable (s'inscrire avec sa propre adresse sur l'URL de production) ou avec une boîte Resend de réception une fois le connecteur reconnecté.
- `RESTE_A_CONSTRUIRE.md` et les maquettes des modules et de la landing : à déposer dans le dépôt (`docs/`), sinon les écrans suivent le texte des spécifications.

## 17 décembre 2026 · Landing page (branche `feat/landing`)

- Page d'accueil `/` refaite selon `docs/LANDING_PAGE.md`, **sans démo** (décision du 17/12) : en-tête collant avec ancres (ordinateur) et « Mon espace » si connecté, héros (titre sans animation, conversation Radar marquée « Exemple »), bandeau de confiance, 3 étapes, 6 fonctionnalités (mènent à `/inscription`), avant/après marqué « Exemple », tarifs lus dans `plans` (n'importe quel nombre de formules ; message clair si la base ne répond pas), témoignages d'exemple **masqués en production**, recruteurs, FAQ en accordéon natif avec JSON-LD `FAQPage`, appel final, pied de page sans lien « Démo ».
- Textes dans `lib/landing/content.ts`. Page statique, revalidation 1 h ; composants clients minuscules (apparition au défilement, ombre de l'en-tête, détection de connexion par le cookie de session). `opengraph-image`, `sitemap.xml`, `robots.txt` (exclut `/admin`, `/kit`, `/api`, `/recrutement`).
- Les pass mènent à `/inscription?next=/profil/abonnement?plan=…` (formule présélectionnée après l'inscription).
- Captures : `docs/captures/landing/` (390 px et 1440 px). Les maquettes `lp-*` sont introuvables sur ce poste : comparaison faite avec le texte de la spécification.

### Questions

- Témoignages réels : table `testimonials` et gestion dans l'admin à faire avec M10 ; d'ici là la section n'existe pas en production.
- Liens « Contact », « Mentions légales », « Aide » détaillée : ajoutés avec M11 (pas de lien mort d'ici là).

## 17 décembre 2026 · M11 · Site public, aide et confiance (branche `feat/m11-site-public`)

- **`/aide`** : 16 questions en 5 thèmes (compte, CV, offres, paiement, sécurité), recherche instantanée sans réseau (accents ignorés), JSON-LD `FAQPage`. Textes dans `lib/help/content.ts`.
- **`/arnaques`** : guide « Reconnaître une fausse offre » (6 signaux alignés sur la détection existante, que faire, lien vers le contact sujet « arnaque »).
- **`/contact`** : formulaire (nom, e-mail ou numéro, sujet, message) validé par zod, champ piège anti-robots, frein global (30 messages / 10 min). Stocké dans la nouvelle table **`contact_messages`** (migration `20270103000000`) : tout le monde peut écrire, seuls les admins lisent et changent le statut. Supprimé avec le compte de son auteur. Journaux sans contenu.
- **Admin › Messages** (`/admin/messages`) : liste filtrable par statut (nouveau, lu, traité), changement de statut journalisé dans `audit_log`.
- **`/a-propos`** et **`/mentions-legales`** (éditeur lu dans `lib/legal.ts`, « communiqué avant l'ouverture au public » tant qu'il n'est pas rempli ; hébergeurs Vercel et Supabase).
- **Offres publiques indexables** `/emplois/[id]` : seulement les offres publiées d'entreprises **vérifiées** (même règle RLS qu'avant pour les visiteurs), titre, entreprise, ville, contrat, salaire, compétences, appel « Postuler gratuitement » (`/inscription?next=/offres/<id>`). Les pages entreprise y renvoient. Pas de JSON-LD sur ces pages : le texte vient des recruteurs (CLAUDE.md §15).
- Pied de page et en-tête : liens Aide, Arnaques, Contact, À propos, Mentions légales ; la FAQ de l'accueil renvoie vers `/aide`. `sitemap.xml` complété.
- Contrôles : migration appliquée sur **dev**, advisors sans nouvelle alerte, RLS **176/176** (4 nouveaux tests), 319 tests unitaires, 80 tests e2e, typecheck et lint OK, aucun débordement à 390 et 1440 px. Captures : `docs/captures/m11/`.
- Production : la migration sera appliquée après fusion (accord du 17/12).

## 17 décembre 2026 · Compte de test (branche `feat/test-account`)

- `pnpm account:test` (`scripts/create-test-account.ts`) crée ou met à jour le compte de test candidat par l'API admin de Supabase, e-mail confirmé (aucun e-mail envoyé). `pnpm account:test --delete` le supprime avec toutes ses données. Variables, dans l'environnement seulement : URL Supabase, `SUPABASE_SERVICE_ROLE_KEY`, `TEST_ACCOUNT_PASSWORD` (jamais dans le dépôt), `TEST_ACCOUNT_EMAIL` facultative.
- Rôle `candidate`. Migration `20270102000500_test_account_flag.sql` : colonne `profiles.is_test`, que l'utilisateur ne peut pas modifier (test RLS ajouté, 173 verts sur dev) ; les statistiques de l'admin (`admin_overview`) ignorent les comptes de test.
- Le mot de passe demandé est accepté par l'API admin, qui ne passe pas par la politique de mot de passe des inscriptions : la politique du site n'est pas baissée.
- L'application ne connaissait que le lien de connexion. Nouvelle page `/connexion/mot-de-passe` (non indexée, sans lien depuis l'écran principal) pour les comptes créés par l'équipe.
- Créé et vérifié sur jobradar-dev (connexion par mot de passe réussie, e-mail confirmé).

### Questions

- L'adresse du compte de test est une vraie adresse Gmail qui n'appartient pas à JobRadar : aucun e-mail ne doit lui être envoyé. Une adresse sur `jobradar-ci.app` serait plus sûre.
- Mot de passe très faible en production : le compte est un simple candidat, mais n'importe qui peut s'y connecter. À supprimer (`--delete`) après la recette.

## 17 décembre 2026 · M10 partie 1 · Équipe, double vérification, paramètres, témoignages (branche `feat/m10-admin-roles`)

- **Rôles** : `admin` (tout), `moderator`, `support`, `viewer` (migration `20270103000100`). Matrice des sections dans `lib/admin/roles.ts`, vérifiée côté serveur (`requireStaff(section)`) et en base (`private.has_admin_role()`, RLS et fonctions). Support : messages de contact et liste des utilisateurs ; lecture seule : utilisateurs et journal. Le menu ne montre que les sections ouvertes au rôle.
- **Double vérification obligatoire** (TOTP, Supabase MFA) avant toute page du back-office : `/admin-verification` (QR code à scanner la première fois, puis code à 6 chiffres). 5 essais par 15 minutes, puis attente.
- **Équipe** (`/admin/equipe`) : membres, e-mail, état de la double vérification, changement de rôle, ajout par e-mail d'un compte existant, retrait. Un admin ne peut pas changer son propre rôle (il reste toujours au moins un admin). Migration `20270103000200`.
- **Suspension** : bouton Suspendre / Réactiver dans Utilisateurs (admins). Un compte suspendu arrive sur `/compte-suspendu` au lieu de son espace (candidat ou recruteur). Un admin ne peut pas être suspendu.
- **Paramètres** (`/admin/parametres`) : drapeaux `signups_open` et `recruiters_open`, branchés sur les pages d'inscription et vérifiés dans l'action serveur. Si la base ne répond pas, le site reste ouvert.
- **Témoignages** (`/admin/temoignages`) : uniquement de vraies personnes, date d'accord obligatoire, non publiés par défaut. Les témoignages publiés remplacent les exemples sur l'accueil (en production aussi) ; sans témoignage publié, la section reste masquée en production.
- **`pnpm admin:create --email <adresse>`** : désigne le premier admin (crée le compte si besoin, sans mot de passe : connexion par lien, puis double vérification). **Non exécuté en production** : à lancer par le responsable, ou par Claude avec son accord et l'adresse choisie.
- Journal : rôles, suspensions, paramètres, témoignages, messages.
- Contrôles : migrations appliquées sur **dev**, RLS **194/194** (18 nouveaux tests), 324 tests unitaires, 87 tests e2e, typecheck et lint OK.

### Décisions

- Admin sans mot de passe : lien de connexion par e-mail + TOTP (au lieu du mot de passe temporaire de la spécification) : même niveau de sécurité, aucun secret à transmettre.
- Sous-domaine `admin.<domaine>` et projet Vercel de démo admin : en attente du domaine et de l'accord (dépense éventuelle).

### Reste pour M10 (partie 2)

- Modération par le rôle `moderator` (offres, entreprises), tableau de bord pour les rôles non admin (après fusion de #43, qui modifie `admin_overview`), paiements, formules, modèles de CV, contenus, e-mails et push, conformité, état du système, export CSV.
- Test de bout en bout de la double vérification avec un vrai téléphone : demande un admin et une application d'authentification.

## 18 décembre 2026 · M10 partie 2 · Modération, tableau de bord, paiements, formules, modèles, système (branche `feat/m10-admin-part2`)

- **Modération** (migration `20270105000000`) : le rôle `moderator` ouvre Offres et Entreprises (valider ou refuser une entreprise, une offre de recruteur, marquer une offre signalée comme sûre ou la retirer). Vérifié en base par `private.can_moderate()` (RLS et fonctions `admin_set_company_status`, `admin_set_job_status`). Restent réservés aux admins : publication directe, saisie manuelle d'offres, sources.
- **Tableau de bord** pour tous les rôles du back-office : bloc « À traiter » (offres à valider, offres signalées, entreprises à vérifier, messages non lus, avec lien si le rôle ouvre la section), chiffres clés, courbe des inscriptions sur 30 jours (comptes de test exclus). Montants encaissés et coûts IA : admins seulement (renvoyés vides par la base pour les autres rôles).
- **Paiements** (`/admin/paiements`, admins) : 200 derniers, filtre par statut, total encaissé, export CSV. Nom du payeur seulement : ni téléphone, ni e-mail, ni données brutes de l'opérateur.
- **Export CSV des utilisateurs** (admins) : mêmes colonnes que la liste, sans e-mail ni téléphone. Chaque export est journalisé. Fichiers lisibles dans Excel (séparateur « ; », UTF-8), formules neutralisées.
- **Formules** (`/admin/formules`, admins) : nom, prix, durée, accroche, quotas (vide = illimité), avantages affichés, proposée ou non, mise en avant, ordre. La base refuse un gratuit payant ou inactif et un quota inconnu ; chaque modification est journalisée avec l'ancien et le nouveau prix.
- **Modèles de CV** (`/admin/modeles-cv`, admins) : proposé ou masqué, gratuit ou avec un pass, ordre, nombre d'utilisations.
- **Système** (`/admin/systeme`, admins) : tâches planifiées (dernier passage, échec avec message), stockage par dossier (nombre de fichiers, taille), sources d'offres (déplacées depuis le tableau de bord).
- Contrôles : migration appliquée sur **dev**, RLS **194/194** (13 nouveaux tests), advisors sans nouvelle alerte, 338 tests unitaires, 91 tests e2e, typecheck, lint et build OK.
- Numérotation : `20270104000000` est pris par la suppression des colonnes de démo (#48) ; cette migration passe après.

### Reste pour M10 (partie 3)

- Contenus (textes de l'accueil, FAQ), e-mails et notifications, conformité (registre des traitements, demandes d'accès et de suppression), liste d'attente des paiements.
- Sous-domaine admin : en attente du domaine.
- Captures du back-office et test de la double vérification : demandent une session admin réelle (premier passage du responsable).

## 18 décembre 2026 · M10 partie 3 · Liste d'attente, annonces, notifications, conformité (branche `feat/m10-admin-part3`)

- **Liste d'attente des paiements** (`/admin/liste-attente`, admins) : demandes par formule et par moyen de paiement souhaité, liste (nom et ville seulement), export CSV journalisé. Comptes de test exclus.
- **Annonces** (`/admin/annonces`, admins) : bandeau en haut de toutes les pages (site, espace candidat, espace recruteur), vert ou orange, lien facultatif vers une page du site uniquement, durée de 1 à 60 jours, bouton « Arrêter ». Chaque visiteur peut le fermer. Création et arrêt journalisés. Table `announcements` (migration `20270106000000`) : les visiteurs ne lisent que l'annonce en cours.
- **Notifications et e-mails** (`/admin/notifications`, admins) : état des canaux (push, Resend, d'après la présence des clés, jamais leur valeur), nombre d'abonnés et de préférences, alertes et rappels envoyés sur 7 jours. Le back-office n'envoie rien lui-même.
- **Conformité** (`/admin/conformite`, admins) : état de la déclaration ARTCI (lu dans `lib/legal.ts`), registre des traitements (`lib/admin/compliance.ts`, à tenir à jour avec chaque nouveau traitement), transferts hors de Côte d'Ivoire avec leur état (actif ou pas encore), consentements, téléchargements de données et suppressions de comptes sur 30 jours. Le téléchargement des données laisse désormais une ligne anonyme dans le journal (`record_data_export`).
- Correction trouvée par les tests : la suppression d'un compte admin qui avait publié une annonce échouait (déclencheur du journal) ; le journal ne se déclenche plus qu'à la création et à l'arrêt.
- Contrôles : migration appliquée sur **dev**, RLS **206/206** (12 nouveaux tests), 341 tests unitaires, 96 tests e2e, typecheck, lint et build OK.

### Reste pour M10

- Textes de l'accueil et FAQ modifiables depuis le back-office : laissés dans le code pour l'instant (relus en PR, sans risque de texte non validé en ligne).
- Sous-domaine admin : en attente du domaine.
- Captures du back-office et test de la double vérification : à la première connexion du responsable.

## 18 décembre 2026 · M6 partie 1 · Centre de notifications (branche `feat/m6-notifications`)

- Table `notifications` (RLS : lecture, marquage « lu » et suppression de ses propres lignes ; seul `read_at` est modifiable ; liens internes uniquement ; clé `dedupe_key` pour ne jamais doubler). Migration `20270107000000_m6_notifications.sql`, appliquée sur dev.
- La tâche horaire `/api/cron/notifications` écrit d'abord dans le centre, puis envoie le push et l'e-mail : nouvelles offres 90+, relances, **fin de pass à J-2** (une fois par pass, sauf si un pass plus long a été pris), **résumé hebdomadaire** le lundi (« Cette semaine : 4 offres pour toi, 1 relance à faire »). Les notifications de plus de 90 jours sont effacées.
- Message d'un recruteur → notification du candidat (déclencheur). CV ouvert via le lien de partage → « Ton CV a été consulté » (au plus une fois par jour et par CV, pas quand le propriétaire l'ouvre).
- `/notifications` : liste groupée par jour (Aujourd'hui, Hier, date), lu / non lu, « Tout marquer comme lu », ouverture = marquée lue puis redirection vers l'objet. Cloche de l'accueil avec le nombre de non-lues et pastille sur l'icône de l'appli.
- Tests : 6 tests RLS, 5 tests unitaires (regroupement, liens sûrs, J-2, résumé).

## 18 décembre 2026 · M6 partie 2 · Filtres complets, « Pas pour moi », alertes (branche `feat/m6-alerts`)

- **Filtres d'offres** (`lib/matching/offer-filters.ts`, une seule définition pour l'URL, la feuille, les recherches enregistrées et les alertes) : contrat, ville ou commune, salaire minimum, date (24 h / 7 jours / 30 jours), lieu de travail (sur place, hybride, télétravail), niveau, secteur, « masquer les offres suspectes », tri (pertinence, date, salaire). Feuille « Filtres (n) » sur `/offres`, formulaire GET : tout reste dans l'URL et au retour. Une valeur invalide n'annule que sa clé.
- **« Pas pour moi »** sous chaque carte de `/offres` (sauf Favoris) : raison rapide (métier, distance, salaire, contrat, déjà postulé, autre), la carte disparaît tout de suite avec « Annuler ». Colonne `job_matches.dismiss_reason` ; une offre jamais notée reçoit une ligne de correspondance pour garder le choix. Les offres masquées disparaissent aussi de la liste.
- **Alertes** : décision, on étend la table `saved_filters` existante (chantier 3) au lieu de créer `saved_searches` : `alert_frequency` (jamais, chaque heure, chaque jour, chaque semaine), `alert_push`, `alert_email`, `alert_checked_at`. « Enregistrer ce filtre ou créer une alerte » propose la fréquence (par défaut : une fois par jour). `/profil/alertes` règle fréquence et canaux ; lien depuis Profil. La tâche horaire compte les offres arrivées depuis la dernière vérification (jamais les suspectes) et écrit une notification « Alerte « … » : 3 nouvelles offres » (centre, push, e-mail si choisi).
- Migration `20270108000000_m6_alerts.sql` appliquée sur dev. Tests : 3 tests RLS, 7 tests unitaires.

### Questions

- Les maquettes `m06-notifications`, `m06-filtres`, `m06-alertes` ne sont pas dans le dépôt : écrans faits avec le design system, à ajuster quand elles arrivent.

## 18 décembre 2026 · M9 partie 1 · Radar avec l'IA (branche `feat/m9-radar-anthropic`)

- Fait : adaptateur Anthropic de Radar (`lib/agent/anthropic.ts`, SDK officiel `@anthropic-ai/sdk`,) branché derrière `getAgentModel()`. Boucle d'outils (profil, recherche d'offres, candidatures, statut), entrées validées par zod, 6 tours au plus, `stop_reason` vérifié, prompt système et outils en cache, repli serveur en cas de refus, effort `medium`, modèle lu dans `AI_MODEL_MAIN`. Jetons et modèle enregistrés sur chaque réponse. Liens internes vers les offres trouvées. Doc : `docs/branchements/anthropic.md`.
- Décision : API Messages avec une boucle hébergée dans nos routes (pas d'agent géré), car les outils lisent la base avec la session de l'utilisateur (RLS).
- Reste : poser `ANTHROPIC_API_KEY` dans Vercel (à fournir par ANSELME, coût à valider) ; partie 2 : extraction et réécriture du CV et enrichissement des offres par l'IA, avec repli sur les règles.

## 18 décembre 2026 · M9 partie 2 · CV et offres lus par l'IA (branche `feat/m9-ai-cv-jobs`)

- Fait : `lib/ai/structured.ts` (sorties structurées, modèle `AI_MODEL_FAST`, jamais d'erreur levée). Extraction du CV par le modèle, y compris les photos (vision), nettoyée et validée, repli sur les règles. Enrichissement des offres par le modèle fusionné avec les règles (signaux d'arnaque jamais retirés), 100 appels au plus par passage. `maxDuration` 120 s sur `/api/cv` et `/api/cron/jobs`.
- Décision : la réécriture du CV reste par règles tant que des essais réels n'ont pas montré l'absence d'invention.
- Reste : `ANTHROPIC_API_KEY` à poser dans Vercel ; essai réel sur un CV PDF, une photo et une collecte d'offres.

### Reste pour M6 (partie 2)
- `saved_searches` + « Créer une alerte avec ces filtres » + `/profil/alertes` ; feuille de filtres complète sur `/offres` conservée dans l'URL ; « Pas pour moi » avec raison.

## 18 décembre 2026 · M12 · Ordinateur et finitions (branche `feat/m12-desktop`)

- **Offres en deux panneaux** sur ordinateur (≥ 1024 px) : liste à gauche, détail à droite (`/offres?voir=<id>`), sans quitter la liste ; filtres conservés, « Fermer » et « Ouvrir en grand ». Sur téléphone, rien ne change (page `/offres/<id>`). Le détail est devenu un composant partagé (`components/features/jobs/OfferView.tsx`).
- **Candidatures en colonnes** sur ordinateur : À envoyer, Envoyées, Entretien, Réponse, avec le nombre par colonne ; bouton « Liste » pour revenir à la liste filtrée. Sur téléphone, la liste reste.
- **Panneau Radar latéral** sur ordinateur : le bouton « Demander à Radar » ouvre Radar à droite de n'importe quel écran (y compris le détail d'une offre ou d'une candidature), la conversation continue pendant la navigation ; Échap ou « Fermer » le referme, « Plein écran » ouvre `/radar`. Sur téléphone, le bouton ouvre toujours `/radar`.
- Les pages larges (offres, colonnes) utilisent jusqu'à 1440 px ; les autres gardent leur largeur de lecture.
- **Accessibilité** : test automatique axe (WCAG 2.1 A et AA) sur les 12 pages publiques, à 390 et 1440 px ; deux contrastes insuffisants corrigés (`/installer`, `/recruteurs`). Les anneaux de score se lisent déjà « Score 92 sur 100 ».
- Déjà en place avant M12 : toasts après chaque action, états vides avec action, invite d'installation après une première action utile au plus une fois par semaine (M14).
- Contrôles : 343 tests unitaires, 120 tests e2e (dont 24 axe), typecheck, lint et build OK. Nouvelle dépendance de développement : `@axe-core/playwright` (tests uniquement, rien dans le site).

### Reste / questions
- Maquettes `m12-*` absentes du dépôt : réalisé d'après la spécification et la charte.
- Captures des écrans connectés à 1440 px : demandent une session (compte de test) ; à faire avec la recette M13 sur la production.
- Test axe des écrans connectés : couvert par M13.

## 19 décembre 2026 · Paiement MoneyFusion (branche `feat/lot-8-moneyfusion`)

Fait :
- Adaptateur `lib/payments/moneyfusion.ts`, écrit depuis la documentation officielle (https://docs.moneyfusion.net/fr/webapi, lue le 19/12/2026), derrière l'interface `PaymentProvider`. Actif seulement avec `PAYMENT_PROVIDER=moneyfusion` et `MONEYFUSION_API_URL` ; sinon la page des pass garde la liste d'attente.
- Parcours : « Payer » crée le paiement en attente (`start_payment`, prix lu en base), envoie à MoneyFusion le montant, le numéro Mobile Money saisi (prérempli depuis le profil), le nom, notre référence (`personal_Info`), la page de retour `/profil/abonnement/resultat?ref=…` et l'URL de notification `/api/payments/webhook?cle=<PAYMENT_WEBHOOK_SECRET>`, puis redirige vers la page sécurisée MoneyFusion.
- Notification : MoneyFusion ne signe pas ses webhooks. La notification ne sert donc qu'à connaître le jeton (`tokenPay`) ; le statut est redemandé à MoneyFusion (`GET https://pay.moneyfusion.net/paiementNotif/{token}`). Le pass ne s'active que si : statut `paid`, notre référence présente, page de retour sur notre domaine pour cette référence (un autre marchand ne peut pas réutiliser une référence), paiement enregistré chez `moneyfusion`, montant (`Montant` + `frais`) au moins égal au prix du pass. Activation idempotente (`activate_payment`, inchangée). `no paid` reste « en attente » sauf si MoneyFusion annonce la session annulée.
- CSP : `form-action` autorise `https://*.moneyfusion.net` (redirection vers la page de paiement).
- Tests unitaires : champs envoyés, statuts, origine, montant, clé de notification.

Reste à faire / points ouverts :
- **IP autorisées** : la documentation MoneyFusion indique que seules les adresses IP enregistrées peuvent appeler l'API. Les fonctions Vercel (formule Hobby) n'ont pas d'IP fixe (IP statiques : formules Pro/Enterprise, option payante). À confirmer avec MoneyFusion : obligation pour l'API de paiement, ou autorisation par domaine.
- Pas de mode test documenté : premier essai réel avec un petit montant après validation.
- La documentation ne précise ni la devise, ni si `Montant` est net ou brut des frais : à vérifier sur le premier paiement (journal `[payments] outcome=…` dans Vercel).
- Les liens de paiement du tableau de bord MoneyFusion ne sont pas utilisés : ils ne disent pas à JobRadar quel utilisateur a payé, l'API le fait.

## 22 décembre 2026 · Phase 2 · Paiement et comptes (branche `feat/phase-2-paiement-comptes`)

### Fait
- PR 59 (MoneyFusion) relue et reprise dans cette branche. `PAYMENT_WEBHOOK_SECRET` est désormais obligatoire : sans lui, rien n’est vendu et toute notification est refusée.
- Migration `20270109000000_security_hardening.sql`, appliquée sur **jobradar-dev** seulement : contrôles de rôle renforcés, droits d’exécution réduits (dont `rls_auto_enable` s’il existe), une règle d’écriture par action sur `jobs`, 2 index manquants.
- Connexion par téléphone : canal SMS ou WhatsApp réglable (`AUTH_PHONE_CHANNEL`), mode d’emploi `docs/branchements/telephone.md`.
- Paiement : mode d’emploi et variables dans `docs/branchements/moneyfusion.md`.
- Radar : adaptateur Anthropic déjà en place ; **aucune clé**, testé avec des réponses simulées uniquement.

### Reste
- Migration à appliquer en production avant la mise en ligne (accord du responsable).
- Radar : la réponse n’est pas diffusée en direct depuis le modèle, et un échec consomme quand même un message du quota.
- Aucun essai réel : MoneyFusion, SMS, Anthropic.

## 22 décembre 2026 · Phase 3 · Design et fluidité (branche `feat/phase-3-design`)

### Fait
- Textes : les petites tailles de l’échelle passent à 16 px (libellés de la barre d’onglets : 14 px, faute de place). L’aperçu du CV, qui imite la page imprimée, est inchangé.
- Zones tactiles : logo et liens du pied de page portés à 44 px.
- En-tête public ajusté à 360 px (casse normale pour « Connexion » et « S’inscrire »).
- Écrans de chargement et d’erreur (avec « Réessayer ») pour l’espace candidat, l’onboarding et le back-office ; le recruteur les avait déjà. États vides : déjà en place.
- Vérifié sur les pages publiques à 360 et 1440 px (tailles, cibles, débordement) ; aucune nouvelle dépendance.

### Reste
- **Écrans connectés non vérifiés à l’œil** (pas de session de test) : à parcourir sur téléphone avant fusion.
- Liens placés dans une phrase (consentement, « Écris-nous ») laissés à la hauteur du texte.
- Mesure Lighthouse mobile non faite dans cette phase.

## 22 décembre 2026 · Phase 4 · Préparation du lancement (branche `feat/phase-4-lancement`)

### Fait
- Pages légales : confidentialité mise à jour avec les prestataires de paiement, d’e-mails et de SMS. En-têtes de sécurité : déjà en place.
- Limites pour les visiteurs : envoi de code, connexion par mot de passe, contact (en mémoire, par instance).
- Erreurs du navigateur écrites dans les journaux du serveur, sans données personnelles ni service payant (`/api/errors`).
- README réécrit ; liste de ce qui reste à fournir dans `docs/A_FOURNIR.md`.
- Tests : limites, rapport d’erreur, parcours public à 360 px.

### Reste
- **Parcours connectés non testés de bout en bout** : il faut une base de test (Supabase local en CI ou compte de test sur un aperçu).
- Mesure Lighthouse mobile ; découpage des fichiers de plus de 800 lignes ; mise à jour de `CLAUDE.md` (demandée dans le plan initial, à valider).

## 22 décembre 2026 · Mise en production des phases 2 à 4

- Accord du responsable : « fusion publie et deploi ».
- Migration `20270109000000_security_hardening.sql` appliquée en **production** ; fusion des PR #61, #62 et #63 (la #59 est incluse dans la #61). La PR #60 (Techmap) reste ouverte.
- Le compte administrateur doit configurer la double vérification à sa prochaine visite du back-office.
- Les réserves des phases 2 à 4 restent valables : écrans connectés et services externes non essayés en réel.

## Correction · lien de connexion reçu par e-mail (23/12/2026)

- Cause : le lien `{{ .ConfirmationURL }}` (PKCE) ne fonctionne que dans le navigateur qui a fait la demande ; une application mail en ouvre souvent un autre.
- Fait : le modèle `supabase/templates/link.html` envoie un lien `token_hash` vers `/auth/callback`, déjà géré par le code.
- Fait : modèles « Confirm signup » et « Magic Link » mis à jour et relus en production.
- Reste à faire : appliquer le même modèle au projet de développement (accès refusé au jeton utilisé), puis tester un nouveau lien sur un téléphone.

## CV · modèles conseillés (23/12/2026)

- Fait : `lib/cv/templates/recommend.ts` propose 3 modèles selon le métier et l'expérience (règles, sans IA, au plus un modèle payant pour un compte gratuit), affichés sur `/onboarding/cv-refait` avec le CV de la personne.
- Reste à faire : validation visuelle des 20 modèles par le responsable ; test sur un compte connecté ; création d'un CV sans fichier ; rédaction par l'IA.
- Question : quels modèles garder, retoucher ou rendre plus distincts ?

## CV · cadrage automatique de la photo (23/12/2026)

- Fait : au choix d'une photo, le visage est détecté dans le navigateur et le carré est centré dessus (`lib/cv/face.ts`), réglable à la main. La photo n'est pas envoyée pour la détection.
- Dépendance ajoutée : `tracking` 1.1.3 (BSD), environ 250 Ko non compressés, chargée seulement quand une photo est choisie. Bibliothèque ancienne, plus maintenue.
- Reste à faire : essai sur un téléphone avec de vraies photos (visages à peau foncée et contre-jour en priorité).
- En attente de validation : 4 maquettes haut de gamme (Signature, Éditorial, Horizon, Épure) avant de les intégrer au moteur de modèles.
