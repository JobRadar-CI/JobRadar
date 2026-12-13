# JobRadar · Modules à construire (phase « fonctionnalités »)

![Planche des maquettes](../maquettes/modules/planche-modules.png)

> Cahier de construction pour Claude Code (et Codex). À lire **après** `CLAUDE.md` / `AGENTS.md` et `docs/PROGRESS.md`.
> Établi le 13 décembre 2026 à partir du site en production (https://jobradar-iota-five.vercel.app), du dépôt `JobRadar-CI/JobRadar` (`main` = `6a80f5e`, PR #1 à #19 fusionnées) et des 13 maquettes.

---

## 0. Règles de cette phase

**Objectif** : construire tous les modules et toutes les fonctionnalités de la plateforme, de bout en bout, **sans brancher de service externe payant**. Les vraies API (Anthropic, Techmap, CinetPay, Resend, SMS, Sentry) seront branchées plus tard, après validation par le responsable.

1. **Tout passe par une interface + un adaptateur de démonstration.** Chaque fonction qui dépendra plus tard d’un service externe est écrite derrière une interface (`PaymentProvider`, `CvExtractor`, `JobSourceAdapter`, `Embedder`, `EmailSender`, `AgentModel`, `SmsSender`…). L’adaptateur de démo est déterministe, gratuit, testable. Le jour du branchement, on n’écrit qu’un nouvel adaptateur.
2. **Aucune dépense, aucune clé, aucun compte tiers** à créer pendant cette phase.
3. **Rien n’est inventé** sur le CV de l’utilisateur (règle d’or de `CLAUDE.md` §9), même en démo.
4. **Un module = une branche = une PR** (`feat/m<N>-<sujet>`), avec la checklist « Critères de fin » du module copiée dans la description. CI verte (`lint`, `typecheck`, `test`, `build`, Playwright) et aperçu Vercel vert.
5. **Production** : la fusion sur `main` déploie en production → accord explicite du responsable à chaque fusion (§0 de `CLAUDE.md`). Les migrations passent d’abord sur `jobradar-dev`.
6. **Le compte « Visiter en démo »** doit montrer chaque nouveau module rempli (mettre à jour `lib/demo/` et la remise à zéro nocturne `/api/cron/demo`).
7. Mobile d’abord (390 px), puis version ordinateur qui exploite la largeur (rail latéral, deux panneaux), jamais une colonne de 480 px centrée.
8. Chaque écran prévoit ses **4 états** : chargement (squelette), vide (message + action), erreur (phrase simple + « Réessayer »), hors ligne.
9. Mettre à jour `docs/PROGRESS.md` à la fin de chaque module (fait / décisions / reste / questions). **Dater avec la date réelle du jour** (le journal actuel contient des dates du 14 au 20 décembre, dans le futur : à corriger au module M0).

10. **Maquettes obligatoires.** Chaque écran nouveau ou refait a sa maquette PNG (390 × 844, version ordinateur 1440 × 900 quand elle compte), à la charte JobRadar, rangée dans `docs/design/maquettes/modules/` (copie de `/mnt/project-files/jobradar/maquettes/modules/`), nommée `m<NN>-<ecran>.png`. Source modifiable : `modules.html`. Vue d'ensemble : `planche-modules.png`. La PR d'un module joint une capture réelle de chaque écran à côté de sa maquette. Toute future spécification suit la même règle.

### Ce qui reste simulé pendant toute la phase

| Domaine | Aujourd’hui | Pendant cette phase | Plus tard (après accord) |
| --- | --- | --- | --- |
| IA Radar / CV | règles (`lib/cv`, `lib/agent`) | règles enrichies, réponses scénarisées | Anthropic `claude-opus-5-5` / `claude-haiku-5-5` |
| Lecture photo / PDF scanné | refusée → 8 questions | idem + écran clair | vision du modèle |
| Offres | adaptateur `demo` (fictif) | `demo` + offres recruteurs (M5) + offres collées (M7) | Techmap |
| Paiement | fournisseur `demo` refusé en prod | parcours complet ; en prod = liste d’attente | CinetPay |
| E-mails | `EmailSender` démo (n’envoie rien) | boîte d’envoi visible dans l’admin | Resend |
| Connexion | lien e-mail Supabase (envoi limité) | idem + bouton démo | SMTP Resend, OTP SMS/WhatsApp |
| Embeddings | sac de mots haché 1024 dim. | idem | fournisseur à choisir |

---

## 1. Bilan : ce qui existe déjà

| Domaine | État | Remarque |
| --- | --- | --- |
| Accueil public, inscription, connexion, CGU, confidentialité | ✅ | fidèle maquettes 1 et 2 |
| Onboarding CV (dépôt, analyse, questions, CV refait, modifier, PDF) | ✅ démo | maquettes 3 à 6 |
| Tableau de bord, offres, détail, favoris | ✅ démo | maquettes 7 à 9 |
| Préparer une candidature, suivi | ✅ démo | maquettes 10 et 11 |
| Chat Radar | ✅ règles | maquette 12 |
| Page des pass | ⚠️ **vide en production** | maquette 13 non respectée en prod |
| Espace recruteurs | ❌ page « Bientôt » | tout à créer |
| Back-office admin | 🟡 partiel | tableau de bord, utilisateurs, offres signalées, journal |
| Hors ligne, notifications push | ✅ | e-mail « bientôt » |
| Profil | 🟡 minimal | nom + ville seulement |

---

## 2. Ordre conseillé

| # | Module | Pourquoi à ce rang |
| --- | --- | --- |
| M0 | Corrections et dette visible | rapide, rend la démo crédible |
| M1 | Page des pass et paywalls (refonte complète) | demandée explicitement, cœur du modèle économique |
| M2 | Profil complet et préférences de recherche | nourrit le matching, les alertes, le recruteur |
| M3 | Espace « Mon CV » (versions, modèles, partage) | le CV est le produit phare |
| M4 | Espace recruteur — partie publique et compte | demandé explicitement |
| M5 | Espace recruteur — offres, candidats, pipeline | suite de M4 |
| M6 | Alertes, recherches enregistrées, centre de notifications | rétention |
| M7 | Coller une offre vue ailleurs (WhatsApp / Facebook) | très utile en Côte d’Ivoire |
| M8 | Préparation d’entretien (module dédié) | valeur du pass mensuel |
| M9 | Radar enrichi (scénarios, actions, mémoire) | prêt pour le vrai modèle |
| M10 | Back-office complet | piloter recruteurs, paiements, contenu |
| M11 | Site public : pages marketing, aide, FAQ, contact | conversion et confiance |
| M12 | Versions ordinateur et finitions UX | qualité perçue |
| M13 | Recette globale du parcours | avant le branchement des API |

---

## M0 · Corrections et dette visible

### Bugs constatés en production

| # | Où | Constat | Correction attendue |
| --- | --- | --- | --- |
| B1 | `/accueil` | Titre « 2 nouvelles offres pour toi » mais 3 cartes affichées | Un seul calcul partagé : le titre compte les offres réellement listées dans « Les meilleures du jour », ou bien le titre dit « X nouvelles offres » (non vues) et la liste porte un autre intitulé. Test unitaire sur la fonction. |
| B2 | `/accueil`, `/offres` | « Gestionnaire des stocks — Savane Distribution » apparaît deux fois (Abobo 92, Korhogo 74) : ressemble à un doublon | Regrouper visuellement les offres même titre + même entreprise : une carte avec « 2 villes : Abobo, Korhogo », le score de la meilleure. Le dédoublonnage en base reste inchangé. |
| B3 | `/accueil` | Pas de cloche de notifications (présente maquette 7) | Ajouter la cloche → centre de notifications (M6). Pastille avec le nombre de non lues. |
| B4 | `/profil/abonnement` | En production : seulement « Le paiement par Mobile Money arrive très bientôt » | Refonte M1. |
| B5 | `/recruteurs` | Page « Bientôt » | Modules M4 et M5. |
| B6 | `docs/PROGRESS.md` | Dates du 14 au 20 décembre (futur) | Remplacer par les vraies dates (toutes le 13/12) ou par « lot N » sans date. |
| B7 | Bouton « Demander à Radar » | Recouvre le bas des cartes et le bouton « Préparer ma candidature » sur le détail d’offre | Ajouter une marge basse égale à hauteur de la barre + bouton flottant ; masquer le bouton flottant sur les écrans qui ont déjà une action principale en bas (détail d’offre, préparation, chat). |
| B8 | Branches | `design/services-premium-20261212`, `feat/1-frontend-foundation`, `feat/1-public-home-pwa`, `refonte-v3` non fusionnées ; PR brouillons #2, #3, #5 | Lister dans PROGRESS.md, récupérer les idées utiles de la page `/services` (Codex) pour M11, proposer au responsable de fermer le reste (rien n’est supprimé sans accord). |

### Critères de fin
- [ ] B1, B2, B3 (cloche visible, même vide), B6, B7 corrigés avec tests.
- [ ] B8 documenté.


### Maquettes du résultat attendu

- `m00-accueil-corrige` : ![m00-accueil-corrige](../maquettes/modules/m00-accueil-corrige.png)

---

## M1 · Page des pass et paywalls (refonte complète)

**Constat** : en production la page est vide ; en préproduction le choix existe mais reste loin de la maquette 13. Le responsable la juge « vraiment nulle » : on **recrée tout**.

### Écrans
1. **`/profil/abonnement`** (maquette 13, fidèlement) :
   - croix de fermeture (retour à l’écran d’origine, paramètre `?depuis=`) ;
   - surtitre « JOBRADAR PREMIUM », titre « Passe à la vitesse supérieure », sous-titre ;
   - **carte Gratuit** avec pastille « Actuel » et ce qui a été utilisé (barres de progression : offres de la semaine, lettres du mois, messages du jour, CV refaits) ;
   - **carte Pass 7 jours** et **carte Pass Mensuel** (pastille « Le plus choisi », bordure navy quand sélectionnée), prix en gros Poppins, liste de ce qui est inclus (dépliable) ;
   - bloc **comparatif** « Gratuit / 7 jours / Mensuel » (tableau à coches, lisible à 390 px) ;
   - **« Payer avec »** : Wave, Orange Money, MTN MoMo, Moov Money (logos SVG neutres ou initiales colorées, pas de logo officiel sans autorisation) ;
   - bouton principal collant en bas « Payer 3 000 FCFA » (montant qui suit la sélection) ;
   - mention « Sans abonnement : rien n’est prélevé automatiquement » ;
   - FAQ courte (3 questions : « Comment je paie ? », « Et si le paiement échoue ? », « Je peux prolonger ? »).
   - Si un pass est actif : bandeau « Ton pass est actif jusqu’au … », jours restants (anneau), bouton « Prolonger ».
2. **`/profil/abonnement/paiement`** : écran d’attente « Valide le paiement sur ton téléphone » avec radar animé, numéro masqué, minuteur, « Je n’ai rien reçu », « Changer d’opérateur ».
3. **Résultat** : succès (coche animée, date de fin, « Ce que tu débloques », bouton « Continuer » vers l’action qui avait déclenché le paywall), échec (raison simple + « Réessayer »), en vérification.
4. **Historique des paiements** `/profil/abonnement/historique` : liste (date, formule, opérateur, montant, statut), reçu téléchargeable en PDF (`@react-pdf/renderer`, déjà présent).
5. **Paywalls contextuels** (feuille du bas réutilisable `UpgradeSheet`) : déclenchés par le quota atteint (chat, lettre, CV refait, 11e offre « Pour toi »), avec le message propre au contexte, les deux pass et « Plus tard ».

### Données
- Table `plans` existante : ajouter `features jsonb` (liste affichée), `highlight bool`, `sort int`, `active bool`. Tout texte de formule vient de la base (pas en dur).
- Table `payments` existante ; ajouter `receipt_number` (séquentiel) pour le reçu.
- **Grille non tranchée** (Pass 7 j / Mensuel 1 000 / 3 000 FCFA vs Premium 2 000 / Pro 5 000 de la charte) : garder la grille actuelle en base, la page doit fonctionner avec **n’importe quel nombre de formules**.

### Simulation
- Hors production : fournisseur `demo` existant (l’utilisateur joue l’opérateur).
- **En production, tant qu’aucun fournisseur n’est branché** : toute la page s’affiche normalement ; le bouton devient « Me prévenir à l’ouverture » → enregistre l’intérêt (`payment_waitlist` : user_id, plan, operator, created_at) et affiche un toast. Le compte démo voit la page complète en mode démo.

### Critères de fin
- [ ] À 390 px, la page ressemble à la maquette 13 (comparaison côte à côte dans la PR).
- [ ] Parcours complet testé en Playwright avec le fournisseur démo : choix → attente → succès → pass actif → quota levé.
- [ ] En production simulée (`PAYMENT_PROVIDER` absent) : page complète + liste d’attente, aucun texte « arrive très bientôt » seul.
- [ ] Les 4 paywalls renvoient au bon endroit après paiement.
- [ ] Reçu PDF téléchargeable.


### Maquettes du résultat attendu

- `m01-pass` : ![m01-pass](../maquettes/modules/m01-pass.png)
- `m01-paiement-attente` : ![m01-paiement-attente](../maquettes/modules/m01-paiement-attente.png)
- `m01-paiement-succes` : ![m01-paiement-succes](../maquettes/modules/m01-paiement-succes.png)
- `m01-paywall` : ![m01-paywall](../maquettes/modules/m01-paywall.png)
- `m01-historique` : ![m01-historique](../maquettes/modules/m01-historique.png)

---

## M2 · Profil complet et préférences de recherche

**Constat** : le profil ne gère que le nom et la ville. Les colonnes de `profiles` (`target_role`, `education_level`, `years_experience`, `salary_expectation_fcfa`, `mobility`, `availability`, `phone`, `consent_visibility`) ne sont pas éditables.

### Écrans
- **`/profil`** réorganisé en sections : en-tête (avatar à initiales, nom, poste visé, complétude du profil en %), « Ma recherche », « Mes informations », « Mon CV », « Mon abonnement », « Notifications », « Confidentialité », « Hors ligne », « Aide », déconnexion.
- **`/profil/recherche`** : poste(s) visé(s) (jusqu’à 3, saisie avec suggestions de métiers), contrats souhaités (CDI, CDD, stage, freelance, intérim), villes + mobilité (ma commune / tout Abidjan / toute la Côte d’Ivoire / étranger), télétravail, salaire attendu (FCFA, fourchette), disponibilité (immédiate, 1 mois, date), niveau d’études, années d’expérience.
- **`/profil/informations`** : nom, téléphone (+225, 10 chiffres, E.164), e-mail (lecture seule), ville/commune, photo (optionnelle, bucket privé).
- **`/profil/confidentialite`** : consentement IA (date, retrait possible = arrêt des analyses), visibilité auprès des recruteurs (`consent_visibility`, utilisée par M5), télécharger mes données (existe), supprimer mon compte (existe).
- **Jauge de complétude** sur l’accueil tant que < 80 % : « Complète ta recherche pour des offres plus justes » (action principale).

### Règles
- Toute modification recalcule les correspondances (`lib/matching`) au plus une fois par minute.
- Les préférences pèsent dans le score (ville/mobilité 20, contrat 10, expérience 10) : vérifier qu’elles sont lues depuis le profil et non plus seulement depuis le CV.
- Validation zod partagée (`lib/validation/profile.ts`).

### Critères de fin
- [ ] Chaque champ de `profiles` listé ci-dessus est modifiable et persiste (test RLS : personne d’autre ne le lit).
- [ ] Changer la ville fait bouger les scores dans `/offres` (test e2e).
- [ ] Compte démo : profil complet à 90 %.


### Maquettes du résultat attendu

- `m02-profil` : ![m02-profil](../maquettes/modules/m02-profil.png)
- `m02-ma-recherche` : ![m02-ma-recherche](../maquettes/modules/m02-ma-recherche.png)

---

## M3 · Espace « Mon CV »

**Constat** : le lien « Mon CV » renvoie à l’onboarding. Pas de page dédiée, pas de gestion des versions, pas de nouveau dépôt simple.

### Écrans
- **`/profil/cv`** : carte du CV actuel (score, modèle, date), aperçu, boutons « Télécharger », « Modifier un passage », « Changer de modèle », « Refaire mon CV avec Radar » (nouveau dépôt), « Partager ».
- **Versions** : liste original / refait / adaptés à une offre (avec nom de l’offre), ouverture de chacune, suppression d’un CV adapté.
- **Galerie de modèles** : Clair, Moderne + 1 ou 2 nouveaux (ex. « Compact » une page dense, « Premier emploi » formation en tête). Aperçu miniature, modèles premium marqués (le choix est lu dans `plans.features`).
- **Section « Améliorer encore »** : liste des critères du score non atteints (déjà calculés par `lib/cv/score`) avec l’action qui corrige (ex. « Ajoute un chiffre à ton poste chez … » → ouvre la question correspondante).
- **Partage par lien** : lien signé, expirant (7 jours), révocable, page publique en lecture seule `/cv/[token]` (sans e-mail ni téléphone si l’utilisateur le décoche).
- **Parcours sans CV** (« Pas de CV ? ») : vérifier qu’il produit bien un CV complet et téléchargeable, avec un écran de fin propre.
- **Photo / PDF scanné** : écran explicite « On ne lit pas encore les photos : réponds à 8 questions » (pas une erreur), avec la photo gardée pour plus tard.

### Données
- `cv_documents` : ajouter `share_token`, `share_expires_at`, `share_hide_contact`, `title`.

### Critères de fin
- [ ] Depuis le profil on retrouve, télécharge, modifie et partage son CV sans repasser par l’onboarding.
- [ ] Lien de partage expiré ou révoqué → page « Lien expiré ».
- [ ] Nouveaux modèles PDF compatibles ATS (texte sélectionnable, relu par notre lecteur de CV dans un test).


### Maquettes du résultat attendu

- `m03-mon-cv` : ![m03-mon-cv](../maquettes/modules/m03-mon-cv.png)
- `m03-partage` : ![m03-partage](../maquettes/modules/m03-partage.png)

---

## M4 · Espace recruteur — partie publique et compte

**Constat** : `/recruteurs` est une page « Bientôt ». Le rôle `recruiter` existe dans `profiles.role` mais rien ne l’utilise. La charte prévoit une offre « Recruit ».

### Écrans
- **`/recruteurs`** (page publique) : accroche (« Recrutez les bons profils, déjà préparés »), 3 bénéfices (candidats avec CV refait et score, tri automatique, offres vérifiées anti-arnaque), comment ça marche en 3 étapes, tarifs recruteurs (lus en base, avec « Gratuit pendant le lancement » si le responsable le décide), FAQ, CTA « Publier une offre ».
- **Inscription recruteur** `/recruteurs/inscription` : nom, e-mail pro, téléphone, **entreprise** (raison sociale, secteur, taille, ville, site web, RCCM facultatif), fonction. Même mécanisme de connexion par lien e-mail.
- **Vérification de l’entreprise** : statut `pending` → `verified` / `rejected` par un admin (M10). Tant que `pending`, le recruteur peut préparer des offres mais pas les publier.
- **Espace recruteur** `/recrutement/*` (layout distinct, sans la barre candidat) : rail latéral sur ordinateur (usage principal), barre du bas sur mobile : Tableau de bord, Offres, Candidats, Entreprise, Compte.
- **Profil entreprise** `/recrutement/entreprise` : logo (bucket public `logos`), description, avantages, membres de l’équipe (invitation par e-mail, rôles `owner`/`member`).
- **Page publique entreprise** `/entreprises/[slug]` : présentation + offres ouvertes, badge « Entreprise vérifiée ». Lien depuis le détail d’offre.

### Données (nouvelle migration)
- `companies` : name, slug unique, sector, size, city, website, rccm, description, logo_path, status (`pending`/`verified`/`rejected`), verified_at, verified_by.
- `company_members` : company_id, user_id, role (`owner`/`member`), unique (company_id, user_id).
- RLS : un membre lit/modifie son entreprise ; tout le monde lit les entreprises `verified` ; seuls admins changent `status`.
- `profiles.role` = `recruiter` posé à l’inscription recruteur (par fonction serveur, jamais par le client).

### Critères de fin
- [ ] Un recruteur s’inscrit, crée son entreprise, voit son statut « en vérification ».
- [ ] Un candidat ne peut pas ouvrir `/recrutement/*` (404) et inversement l’espace candidat reste accessible au recruteur seulement s’il a aussi un profil candidat (décision simple : un compte = un rôle au MVP, noter dans PROGRESS).
- [ ] Tests RLS : un recruteur ne voit pas l’entreprise d’un autre.


### Maquettes du résultat attendu

- `m04-recruteurs-public` : ![m04-recruteurs-public](../maquettes/modules/m04-recruteurs-public.png)
- `m04-inscription-entreprise` : ![m04-inscription-entreprise](../maquettes/modules/m04-inscription-entreprise.png)

---

## M5 · Espace recruteur — offres, candidats, pipeline

### Écrans
- **Tableau de bord** : offres actives, vues, candidatures reçues cette semaine, à traiter, prochain entretien.
- **Créer / modifier une offre** (assistant en 4 étapes) : poste, contrat, ville/télétravail, salaire (fourchette FCFA, « non précisé » permis mais déconseillé), description, missions, profil recherché, compétences (suggestions), date limite, mode de candidature (via JobRadar, e-mail, lien). Aperçu « comme le verra le candidat ». La **détection d’arnaque** existante (`lib/jobs/enrich.ts`) s’applique : une offre qui demande des frais est bloquée avec l’explication.
- **Modération** : offre `draft` → `submitted` → `published` (admin, M10) / `rejected` (motif). Entreprise vérifiée + historique propre → publication directe (règle configurable).
- **Liste des offres** : statut, vues, candidatures, actions (dupliquer, clôturer, prolonger).
- **Candidats d’une offre** : liste triée par score de correspondance (réutiliser `lib/matching` dans l’autre sens), filtres (score, ville, expérience, statut), fiche candidat avec CV refait (lecture), lettre, réponses aux questions de l’offre.
- **Pipeline** (colonnes sur ordinateur, onglets sur mobile) : Nouveau → Présélectionné → Entretien → Offre → Embauché / Refusé. Changement de statut optimiste, note interne, **message type** au candidat (refus poli, invitation à l’entretien avec date/lieu).
- **Côté candidat** : nouveau mode de candidature « Postuler via JobRadar » dans la préparation (maquette 10) : envoie le CV adapté + lettre au recruteur, avec confirmation explicite (« Radar ne postule jamais à ta place » : c’est l’utilisateur qui appuie). Le statut de la candidature côté candidat suit le pipeline du recruteur (« Vue par le recruteur », « Entretien proposé »…).
- **Recherche de profils** (option, derrière un drapeau) : seulement les candidats `consent_visibility = true`, sans coordonnées tant que le candidat n’a pas accepté une prise de contact.

### Données
- `jobs` : ajouter `company_id` (nullable), `status` (`draft`/`submitted`/`published`/`rejected`/`closed`), `rejection_reason`, `apply_mode`, `views_count`, `questions jsonb`. Nouvelle source `job_sources.kind = 'recruiter'`.
- `job_applications_inbound` (ou réutiliser `applications` avec `channel = 'jobradar'`) : recruiter_status, recruiter_notes, shared_cv_document_id, shared_at.
- `recruiter_messages` : application_id, sender_id, body, template, read_at.
- RLS : le recruteur lit uniquement les candidatures **envoyées à ses offres** et uniquement les documents explicitement partagés.

### Simulation
- Messages au candidat : affichés dans l’app (notifications M6) ; l’e-mail passe par `EmailSender` démo.
- Paiement recruteur : même `PaymentProvider`, formule « Recruit » en base, paywall sur la 2e offre active si le responsable le décide (drapeau).

### Critères de fin
- [ ] Parcours e2e : recruteur publie → admin valide → candidat voit l’offre avec badge « Entreprise vérifiée » → postule via JobRadar → recruteur le voit trié par score → l’invite en entretien → le candidat voit « Entretien proposé ».
- [ ] Une offre demandant des frais ne peut pas être publiée.
- [ ] Tests RLS de bout en bout sur les nouveaux accès.
- [ ] Compte démo recruteur (bouton « Visiter l’espace recruteur en démo »), remis à zéro la nuit.


### Maquettes du résultat attendu

- `m05-recruteur-tableau-de-bord` : ![m05-recruteur-tableau-de-bord](../maquettes/modules/m05-recruteur-tableau-de-bord.png)
- `m05-nouvelle-offre` : ![m05-nouvelle-offre](../maquettes/modules/m05-nouvelle-offre.png)
- `m05-candidats` : ![m05-candidats](../maquettes/modules/m05-candidats.png)
- `m05-fiche-candidat` : ![m05-fiche-candidat](../maquettes/modules/m05-fiche-candidat.png)
- `m05-candidat-statut` : ![m05-candidat-statut](../maquettes/modules/m05-candidat-statut.png)

---

## M6 · Alertes, recherches enregistrées, centre de notifications

### Écrans
- **Cloche** (accueil, rail ordinateur) → **`/notifications`** : liste groupée par jour (nouvelle offre ≥ 90, relance à faire, message d’un recruteur, pass qui expire, CV consulté via lien partagé), lu / non lu, « Tout marquer comme lu », lien vers l’objet.
- **Recherches enregistrées** : depuis `/offres`, « Créer une alerte avec ces filtres » → nom, fréquence (immédiate / quotidienne / hebdo), canaux (push, e-mail plus tard). Gestion dans `/profil/alertes`.
- **Filtres d’offres complets** (`/offres`) : feuille « Filtres » avec contrat, ville/commune, salaire minimum, date, télétravail, niveau, secteur, « masquer les offres suspectes », tri (pertinence, date, salaire). Filtres conservés dans l’URL et au retour.
- **Offres masquées** : « Pas pour moi » sur une carte (raison rapide), `job_matches.dismissed_at` déjà présent.
- **Rappel de fin de pass** (J-2) et **résumé hebdomadaire** (notification) : « Cette semaine : 4 offres, 1 relance à faire ».

### Données
- `notifications` : user_id, kind, title, body, url, read_at, created_at (RLS perso). Les tâches planifiées existantes écrivent ici en plus du push.
- `saved_searches` : user_id, name, filters jsonb, frequency, channels, last_sent_at.

### Critères de fin
- [ ] Toute notification push a son entrée dans `/notifications`.
- [ ] Une alerte enregistrée produit une notification à la prochaine tâche planifiée (test avec le cron en local).
- [ ] Pastille de non-lus juste après lecture (optimiste).


### Maquettes du résultat attendu

- `m06-notifications` : ![m06-notifications](../maquettes/modules/m06-notifications.png)
- `m06-filtres` : ![m06-filtres](../maquettes/modules/m06-filtres.png)
- `m06-alertes` : ![m06-alertes](../maquettes/modules/m06-alertes.png)

---

## M7 · Coller une offre vue ailleurs

Prévu en « phase 2 » par `CLAUDE.md` §10 (`user_shared.ts`). En Côte d’Ivoire beaucoup d’offres circulent sur WhatsApp et Facebook.

### Écrans
- Bouton « J’ai vu une offre ailleurs » (offres, chat, Web Share Target : partager un texte depuis WhatsApp vers JobRadar).
- **`/offres/ajouter`** : zone de texte (ou capture, gardée pour plus tard), « Analyser » → fiche pré-remplie (titre, entreprise, ville, contrat, salaire, contact) éditable → score de correspondance + **verdict de confiance** (signaux d’arnaque existants : frais, promesse irréaliste, numéro personnel seul, entreprise absente).
- L’offre est **privée** à l’utilisateur (pas dans le catalogue public) ; il peut ensuite la préparer comme une offre normale (maquette 10) et la suivre.
- « Signaler à JobRadar » si elle est frauduleuse → file de modération admin.

### Simulation
- Extraction par règles (réutiliser `lib/jobs/normalize.ts` + `enrich.ts`) ; plus tard `claude-haiku-5-5` en sorties structurées.

### Critères de fin
- [ ] Un texte d’offre WhatsApp typique (10 exemples fictifs en fixtures) donne une fiche correcte à ≥ 80 % des champs.
- [ ] Une offre demandant des frais est signalée en rouge.
- [ ] Le partage depuis une autre app ouvre l’écran (manifest `share_target`).


### Maquettes du résultat attendu

- `m07-coller-offre` : ![m07-coller-offre](../maquettes/modules/m07-coller-offre.png)
- `m07-verdict` : ![m07-verdict](../maquettes/modules/m07-verdict.png)

---

## M8 · Préparation d’entretien

**Constat** : la simulation existe seulement dans le chat. Le pass mensuel promet « simulation d’entretien + suivi » : il faut un module visible.

### Écrans
- **`/candidatures/[id]/entretien`** (accès depuis « S’entraîner à l’entretien ») :
  - fiche « L’entreprise » (ce qu’on sait de l’offre, conseils de recherche, sans inventer de faits sur l’entreprise),
  - « Questions probables » par métier (banque de questions en base, par famille de métier existante dans `enrich.ts`),
  - « Mes réponses » : l’utilisateur prépare ses réponses (méthode situation-action-résultat guidée), sauvegardées,
  - **Simulation** : questions une par une, réponse écrite (vocal plus tard), avis après chaque réponse (règles : longueur, chiffre présent, exemple concret), note finale et points à travailler,
  - « Le jour J » : checklist (tenue, documents, trajet, heure d’arrivée), ajout à l’agenda (fichier `.ics`).
- Date / lieu / type de l’entretien saisis sur la candidature → rappel la veille (M6).
- Après l’entretien : « Comment ça s’est passé ? » → message de remerciement préparé.

### Données
- `interview_questions` (catégorie, question, conseil, niveau), `interview_sessions` (application_id, answers jsonb, score, created_at), colonnes `applications.interview_at`, `interview_place`, `interview_kind`.

### Critères de fin
- [ ] Une simulation complète (5 questions) produit un avis et une note, sauvegardés et revus plus tard.
- [ ] Rappel la veille + fichier `.ics` valide.
- [ ] Réservé au pass mensuel si `plans.features` le dit (paywall M1), sinon 1 simulation gratuite.


### Maquettes du résultat attendu

- `m08-entretien` : ![m08-entretien](../maquettes/modules/m08-entretien.png)
- `m08-simulation` : ![m08-simulation](../maquettes/modules/m08-simulation.png)

---

## M9 · Radar enrichi (prêt pour le vrai modèle)

### À construire
- **Interface `AgentModel`** (`lib/agent/model.ts`) : `respond({ system, messages, tools, stream })`. Adaptateur `rules` (actuel, déplacé derrière l’interface) ; l’adaptateur Anthropic viendra plus tard.
- **Branchement réel des outils** du §9 (`get_profile`, `update_profile`, `search_jobs`, `score_job`, `generate_cv_pdf`, `draft_cover_letter`, `track_application`) dans le moteur de règles, avec **cartes d’action** dans le chat : carte d’offre (ouvrir, garder), carte CV (télécharger), carte candidature (mettre à jour le statut), toujours avec confirmation de l’utilisateur avant une écriture.
- **Contextes** : chat général, chat lié à une offre, chat lié à une candidature (le contexte s’affiche en haut, `conversations.context`).
- **Historique** : liste des conversations, nouvelle conversation, suppression.
- Indicateur « Radar écrit… », réponses streamées mot à mot (vérifier sur réseau lent), réessai propre en cas de coupure.
- **Suggestions de démarrage** selon l’état (pas de CV → « Refaire mon CV » ; candidature à relancer → « Relancer Banque … »).
- Garde-fous testés : contenu d’offre ou de CV contenant des consignes → ignoré (tests avec fixtures d’injection).

### Critères de fin
- [ ] Le moteur de règles passe par `AgentModel` ; changer d’adaptateur = une variable d’environnement.
- [ ] Chaque outil a un test et une carte d’action.
- [ ] Aucune écriture sans confirmation (test e2e).


### Maquettes du résultat attendu

- `m09-radar-actions` : ![m09-radar-actions](../maquettes/modules/m09-radar-actions.png)

---

## M10 · Back-office complet

**Existant** : tableau de bord, utilisateurs, offres signalées, publication manuelle, sources, journal, coûts IA.

### À ajouter
- **Recruteurs et entreprises** : file de vérification (documents, site, téléphone), valider / refuser avec motif, suspendre.
- **Modération des offres recruteurs** (M5) et des offres signalées par les candidats (M7).
- **Paiements** : liste filtrable, détail (sans données sensibles), remboursement manuel noté, liste d’attente (M1) avec export CSV.
- **Formules** : modifier `plans` (prix, quotas, textes, ordre, mise en avant) avec aperçu de la page des pass et journalisation.
- **Contenu** : questions d’entretien (M8), FAQ (M11), modèles de messages recruteur.
- **E-mails** : « boîte d’envoi » de l’`EmailSender` démo (ce qui serait parti), pour vérifier les textes avant Resend.
- **Statistiques** : inscrits par jour, CV refaits, candidatures préparées, taux d’activation (inscription → CV refait), passes, offres par ville.
- Rôles : `admin` complet et `moderator` (modération seulement).

### Critères de fin
- [ ] Toutes les actions admin écrivent dans `audit_log`.
- [ ] Un `moderator` ne voit ni paiements ni formules (tests).


### Maquettes du résultat attendu

- `m10-admin-verification` : ![m10-admin-verification](../maquettes/modules/m10-admin-verification.png)

---

## M11 · Site public, aide et confiance

- **Accueil** : ajouter sous le premier écran (sans alourdir le premier chargement, budget 200 Ko JS) : « Comment ça marche » en 3 étapes, exemples avant/après de CV, chiffres (masqués tant qu’ils ne sont pas réels), témoignages (section vide tant qu’il n’y en a pas de vrais, **jamais de faux témoignage**), tarifs résumés, FAQ, bandeau recruteurs. Reprendre les bonnes idées de la page `/services` de la branche `design/services-premium-20261212` (Codex) en respectant la charte.
- **`/aide`** : FAQ par thème (compte, CV, offres, paiement, sécurité/arnaques), recherche.
- **`/contact`** : formulaire (stocké en base `contact_messages`, visible dans l’admin), WhatsApp de contact quand il existera.
- **`/arnaques`** : guide « Reconnaître une fausse offre » (contenu lié aux signaux déjà détectés).
- **`/a-propos`** et **mentions légales** (éditeur « communiqué avant l’ouverture au public » tant que `lib/legal.ts` n’est pas rempli).
- SEO : métadonnées, Open Graph, `sitemap.xml`, `robots.txt`, pages d’offres publiques indexables (titre, ville, entreprise) avec CTA d’inscription.

### Critères de fin
- [ ] Lighthouse mobile ≥ 85 performance, ≥ 95 accessibilité sur chaque nouvelle page.
- [ ] Aucun contenu fictif présenté comme réel.


### Maquettes du résultat attendu

- `m11-accueil-sections` : ![m11-accueil-sections](../maquettes/modules/m11-accueil-sections.png)
- `m11-aide` : ![m11-aide](../maquettes/modules/m11-aide.png)

---

## M12 · Versions ordinateur et finitions UX

- **Offres sur ordinateur** : deux panneaux (liste à gauche, détail à droite) sans quitter la liste.
- **Candidatures sur ordinateur** : vue colonnes (kanban) en plus de la liste.
- **Chat Radar sur ordinateur** : panneau latéral ouvrable depuis n’importe quel écran.
- Transitions de pages (View Transitions) vérifiées sur Android d’entrée de gamme (throttling CPU ×4 + 3G) ; aucune animation qui bloque.
- États vides illustrés et cohérents partout (« Pas encore d’offre ? Complète ton profil »).
- Toasts de confirmation après chaque action (garder, statut, copie, sauvegarde).
- Accessibilité : parcours complet au clavier, lecteurs d’écran sur les anneaux de score (« 92 sur 100 »), contrastes AA vérifiés par test automatique (axe).
- Bandeau d’installation PWA : ne s’affiche qu’après une première action utile, jamais deux fois par semaine.

### Critères de fin
- [ ] Captures 390 px et 1440 px de chaque écran jointes à la PR.
- [ ] Test axe sans violation sérieuse sur toutes les routes.


### Maquettes du résultat attendu

- `m12-offres-ordinateur` : ![m12-offres-ordinateur](../maquettes/modules/m12-offres-ordinateur.png)
- `m12-candidatures-ordinateur` : ![m12-candidatures-ordinateur](../maquettes/modules/m12-candidatures-ordinateur.png)

---

## M13 · Recette globale

- Scénarios Playwright complets (390 × 844) :
  1. candidat : inscription → CV → questions → CV refait → profil de recherche → offres → préparer → postuler via JobRadar → entretien simulé → statut ;
  2. recruteur : inscription → entreprise → offre → validation admin → candidats → entretien ;
  3. paiement démo : quota atteint → pass → quota levé → reçu ;
  4. hors ligne : offres gardées et CV en mode avion ;
  5. offre collée frauduleuse signalée.
- Jeu de données démo cohérent (candidat + recruteur) et remise à zéro nocturne testée.
- Mise à jour de `docs/PROGRESS.md` : liste exacte de ce qu’il restera à brancher (Anthropic, Techmap, CinetPay, Resend, SMS, Sentry) avec, pour chacun, l’interface déjà prête, les variables d’environnement et le test à lancer après branchement.


### Maquettes du résultat attendu

Pas de nouvel écran : la recette réutilise toutes les maquettes ci-dessus. Les captures Playwright de la recette (390 px et 1440 px) sont jointes à la PR et comparées aux maquettes.

---

## Annexe A · Récapitulatif des nouvelles tables et colonnes

| Module | Tables | Colonnes ajoutées |
| --- | --- | --- |
| M1 | `payment_waitlist` | `plans.features/highlight/sort/active`, `payments.receipt_number` |
| M3 | — | `cv_documents.share_token/share_expires_at/share_hide_contact/title` |
| M4 | `companies`, `company_members` | — |
| M5 | `recruiter_messages` | `jobs.company_id/status/rejection_reason/apply_mode/views_count/questions`, `applications.channel/recruiter_status/recruiter_notes/shared_cv_document_id/shared_at` |
| M6 | `notifications`, `saved_searches` | — |
| M8 | `interview_questions`, `interview_sessions` | `applications.interview_at/interview_place/interview_kind` |
| M11 | `contact_messages`, `faq_entries` | — |

Chaque migration : RLS activée, tests pgTAP ajoutés, advisors sans nouvelle alerte, types régénérés (`pnpm db:types`), appliquée d’abord sur `jobradar-dev`.

## Annexe B · Questions ouvertes pour le responsable (ne bloquent pas le développement)

1. Grille de prix définitive (Pass 7 j / Mensuel ou Premium / Pro) et tarifs recruteurs.
2. Un compte peut-il être à la fois candidat et recruteur ? (proposition MVP : non)
3. Les offres recruteurs sont-elles publiées directement après vérification de l’entreprise, ou toujours modérées ?
4. Garde-t-on l’ancienne démo `/demo` ? (aucune suppression sans accord écrit)
5. Fermeture des PR brouillons #2, #3, #5 et des branches non fusionnées.
