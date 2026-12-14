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
| Onboarding CV (dépôt, analyse, questions, CV refait, modifier, PDF) | ✅ démo | maquettes 3 à 6 ; 2 modèles seulement → créateur de CV (M3) |
| Tableau de bord, offres, détail, favoris | ✅ démo | maquettes 7 à 9 |
| Préparer une candidature, suivi | ✅ démo | maquettes 10 et 11 |
| Chat Radar | ✅ règles | maquette 12 |
| Page des pass | ⚠️ **vide en production** | maquette 13 non respectée en prod |
| Espace recruteurs | ❌ page « Bientôt » | tout à créer |
| Back-office admin | 🟡 partiel | dans `/admin` du site public ; à passer sur sous-domaine (M10) |
| Application installable | ✅ fait (M14) | manifest complet, icônes, écrans de démarrage iPhone, invite Android, guide iPhone, `/installer` ; reste la vérification sur vrais appareils |
| Hors ligne, notifications push | ✅ | e-mail « bientôt » |
| Profil | 🟡 minimal | nom + ville seulement |

---

## 2. Ordre conseillé

Ordre : **M0 → M14 → M1 → M3 → M2 → M4 → M5 → M10 → M6 → M7 → M8 → M9 → M11 → M12 → M13** (M14 et M3 avancés à la demande du responsable).

| # | Module | Pourquoi à ce rang |
| --- | --- | --- |
| M0 | Corrections et dette visible | rapide, rend la démo crédible |
| M14 | Application installable sur Android et iPhone | demandée explicitement, rapide, utile tout de suite |
| M1 | Page des pass et paywalls (refonte complète) | demandée explicitement, cœur du modèle économique |
| M2 | Profil complet et préférences de recherche | nourrit le matching, les alertes, le recruteur |
| M3 | Créateur de CV : éditeur et 20 modèles haut de gamme | le CV est le produit phare (demande du responsable) |
| M4 | Espace recruteur — partie publique et compte | demandé explicitement |
| M5 | Espace recruteur — offres, candidats, pipeline | suite de M4 |
| M6 | Alertes, recherches enregistrées, centre de notifications | rétention |
| M7 | Coller une offre vue ailleurs (WhatsApp / Facebook) | très utile en Côte d’Ivoire |
| M8 | Préparation d’entretien (module dédié) | valeur du pass mensuel |
| M9 | Radar enrichi (scénarios, actions, mémoire) | prêt pour le vrai modèle |
| M10 | Back-office complet sur sous-domaine + lien de démo + compte admin démo | demandé explicitement ; à avancer juste après M5 si besoin de montrer l’admin |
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

## M3 · Créateur de CV (20 modèles haut de gamme)

**Constat** : le CV refait existe avec 2 modèles PDF (Clair, Moderne) et une page « Modifier un passage ». Le responsable veut **un vrai système de création de CV**, avec **20 modèles avancés** au choix.

### Principe
Un seul contenu structuré (`CvProfile` existant, enrichi) → **20 modèles** qui le mettent en page. Changer de modèle, de couleur ou de police ne change jamais le contenu. Radar continue de proposer les améliorations (rien d’inventé) ; l’utilisateur garde la main sur tout.

### Écrans
1. **Mon CV** (`/profil/cv`, hub) : CV actuel, score, versions (original, refait, adaptés à une offre), partage par lien (expirant, révocable, coordonnées masquables), section « Améliorer encore » (maquettes `m03-mon-cv`, `m03-partage`).
2. **Éditeur** (`/cv/editer`) : 4 onglets **Contenu / Modèle / Style / Aperçu**.
   - *Contenu* : sections **réordonnables** (glisser-déposer au doigt et au clavier), **activables/masquables** : identité, profil, expériences, formations, compétences, langues, certifications, projets, bénévolat, permis, centres d’intérêt, références (« sur demande »), section libre. Chaque élément éditable dans une feuille du bas ; puces réordonnables ; conseils de Radar en ligne (« ajoute un chiffre ») ; enregistrement automatique (indicateur « ✓ Enregistré ») et annulation (Ctrl+Z / bouton).
   - *Modèle* : galerie des 20 modèles avec vignettes **générées à partir du vrai contenu de l’utilisateur**, filtres (ATS ++, avec photo, sobres, créatifs), badge ATS, cadenas sur les modèles réservés aux pass (lus en base).
   - *Style* : couleur principale (palette de 8 + couleur libre vérifiée en contraste AA), 6 paires de polices, taille du texte (3 niveaux), espacement, photo oui/non (ronde ou carrée, recadrage), format A4 ou Lettre, option « Tenir sur une page » (resserre l’espacement puis signale ce qui dépasse).
   - *Aperçu* : rendu **identique au PDF** (même moteur), zoom au pincement, bande de miniatures pour changer de modèle en direct, bouton « Télécharger le PDF ».
3. **Exports** : PDF (principal), copie texte brut (pour les formulaires en ligne), et plus tard Word.

### Les 20 modèles
Maquettes : `../maquettes/cv-modeles/` (A4, contenu fictif d’Aya), planche : `planche-20-modeles-cv.png`, source : `cv-templates.html`.

![Les 20 modèles](../maquettes/cv-modeles/planche-20-modeles-cv.png)

| # | Nom | Mise en page | ATS | Maquette |
| --- | --- | --- | --- | --- |
| 01 | Clair | une colonne classique | ATS ++ | ![](../maquettes/cv-modeles/cv-01-clair.png) |
| 02 | Moderne | bandeau d’en-tête | ATS + | ![](../maquettes/cv-modeles/cv-02-moderne.png) |
| 03 | Abidjan | colonne latérale | ATS + | ![](../maquettes/cv-modeles/cv-03-abidjan.png) |
| 04 | Lagune | titres en marge | ATS ++ | ![](../maquettes/cv-modeles/cv-04-lagune.png) |
| 05 | Plateau | centré, élégant | ATS ++ | ![](../maquettes/cv-modeles/cv-05-plateau.png) |
| 06 | Ébène | colonne latérale | ATS + | ![](../maquettes/cv-modeles/cv-06-ebene.png) |
| 07 | Savane | frise chronologique | ATS + | ![](../maquettes/cv-modeles/cv-07-savane.png) |
| 08 | Atlantique | bandeau d’en-tête | ATS + | ![](../maquettes/cv-modeles/cv-08-atlantique.png) |
| 09 | Baobab | une colonne classique | ATS ++ | ![](../maquettes/cv-modeles/cv-09-baobab.png) |
| 10 | Ivoire | minimaliste aéré | ATS ++ | ![](../maquettes/cv-modeles/cv-10-ivoire.png) |
| 11 | Cacao | colonne latérale | ATS + | ![](../maquettes/cv-modeles/cv-11-cacao.png) |
| 12 | Horizon | titres en marge | ATS + | ![](../maquettes/cv-modeles/cv-12-horizon.png) |
| 13 | Prestige | centré, élégant | ATS ++ | ![](../maquettes/cv-modeles/cv-13-prestige.png) |
| 14 | Chronologie | frise chronologique | ATS + | ![](../maquettes/cv-modeles/cv-14-chronologie.png) |
| 15 | Compact | dense, deux zones | ATS ++ | ![](../maquettes/cv-modeles/cv-15-compact.png) |
| 16 | Créatif | formes et couleurs | ATS + | ![](../maquettes/cv-modeles/cv-16-creatif.png) |
| 17 | Manguier | formes et couleurs | ATS + | ![](../maquettes/cv-modeles/cv-17-manguier.png) |
| 18 | Tech | dense, deux zones | ATS ++ | ![](../maquettes/cv-modeles/cv-18-tech.png) |
| 19 | Académique | minimaliste aéré | ATS ++ | ![](../maquettes/cv-modeles/cv-19-academique.png) |
| 20 | Premier emploi | bandeau d’en-tête | ATS ++ | ![](../maquettes/cv-modeles/cv-20-premier-emploi.png) |

**ATS ++** : une colonne ou titres en marge, ordre de lecture linéaire, idéal pour les grandes entreprises et les plateformes en ligne. **ATS +** : mise en page riche (colonne latérale, frise, formes), lisible par les ATS grâce à un ordre de lecture correct dans le PDF, mais l’éditeur affiche le conseil « Pour une candidature en ligne, préfère un modèle ATS ++ ». Cela complète la règle de `CLAUDE.md` §11 (« pas de colonnes complexes ») : les modèles à colonnes restent proposés, avec cet avertissement ; le choix par défaut est toujours ATS ++. **Décision à confirmer par le responsable.**

### Règles techniques
- **Un seul moteur** pour l’aperçu et le PDF : chaque modèle est un composant `@react-pdf/renderer` (`lib/cv/templates/<slug>.tsx`) décrit par un **manifeste** (`id`, nom, mise en page, ATS, photo, polices, couleurs par défaut, gratuit/pass). L’aperçu écran utilise le rendu PDF (canvas via `pdfjs` chargé à la demande) ou un rendu HTML **testé pixel près** contre le PDF : choisir l’option la plus simple qui tient le budget JS.
- **Polices** : uniquement des polices libres (OFL) embarquées et sous-ensemblées : Poppins, Inter, Lora, Playfair Display, Montserrat, Raleway, Merriweather, DM Sans, Work Sans, Nunito, Roboto Slab, Source Serif 4, Space Grotesk, Libre Baskerville, Manrope, Outfit.
- **Texte sélectionnable**, liens cliquables (e-mail, téléphone), métadonnées PDF (titre, auteur), poids < 300 Ko sans photo, < 600 Ko avec photo.
- **Débordement** : coupure de page propre (jamais au milieu d’une puce), en-tête répété en page 2 pour les modèles à colonne latérale.
- **Photo** : facultative, recadrée côté client, stockée dans le bucket privé `cv`, jamais envoyée à un tiers ; désactivée par défaut (pratique RH à confirmer).
- **Accès aux modèles** : les modèles gratuits (par défaut : Clair, Moderne, Abidjan, Ivoire, Compact, Premier emploi) et réservés aux pass sont **lus dans la table `cv_templates`** ; aucun modèle en dur côté droits.
- **Vignettes** : générées côté serveur à la volée (PNG, mises en cache par hash du contenu + modèle + style).

### Données
- Table `cv_templates` : id, slug, name, layout, ats_level, has_photo, default_style jsonb, tier (`free`/`pass`), active, sort, usage_count.
- `cv_documents` : ajouter `template_id`, `style jsonb` (couleur, police, taille, espacement, photo, format), `section_order text[]`, `hidden_sections text[]`, `custom_sections jsonb`, `photo_path`, `share_token`, `share_expires_at`, `share_hide_contact`, `title`.
- `CvProfile` (zod) : ajouter certifications, projets, bénévolat, permis, centres d’intérêt, section libre.

### Simulation
Rien d’externe : génération PDF locale. Les conseils de Radar restent par règles jusqu’au branchement de l’IA.

### Critères de fin
- [ ] Les 20 modèles produisent un PDF A4 conforme à leur maquette (capture du PDF jointe à la PR à côté de la maquette).
- [ ] Changer de modèle, de couleur ou de police en direct ne modifie jamais le contenu (test).
- [ ] Réordonner et masquer des sections fonctionne au doigt et au clavier.
- [ ] Chaque PDF est relu par notre lecteur de CV (`lib/cv/extractor.ts`) et retrouve nom, postes, dates et compétences (test ATS automatisé sur les 20 modèles).
- [ ] « Tenir sur une page » fonctionne avec le contenu démo sur les 20 modèles.
- [ ] Modèles réservés aux pass : cadenas + paywall (M1) ; droits lus en base.
- [ ] Budget JS respecté sur l’éditeur (moteur d’aperçu chargé à la demande).

### Maquettes du résultat attendu

- `m03-mon-cv` : ![m03-mon-cv](../maquettes/modules/m03-mon-cv.png)
- `m03-editeur` : ![m03-editeur](../maquettes/modules/m03-editeur.png)
- `m03-modeles-galerie` : ![m03-modeles-galerie](../maquettes/modules/m03-modeles-galerie.png)
- `m03-style` : ![m03-style](../maquettes/modules/m03-style.png)
- `m03-apercu` : ![m03-apercu](../maquettes/modules/m03-apercu.png)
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

## M10 · Back-office complet sur sous-domaine

**Constat** : un back-office partiel existe dans `/admin` (tableau de bord, utilisateurs, offres signalées, publication manuelle, sources, journal, coûts IA). Le responsable veut **l’admin complète, avec toutes les interfaces et fonctions**, sur un **sous-domaine dédié**, publiée sur Vercel avec un **lien de démo** en attendant le domaine, et un **compte admin par défaut**.

### Hébergement
- **Cible** : `admin.<domaine>` (ex. `admin.jobradar.ci` quand le domaine sera choisi).
- **Même application Next.js**, routage par hôte dans `proxy.ts` : une requête sur l’hôte admin est réécrite vers `app/admin/*` ; sur l’hôte public, `/admin` répond 404. Cookies de session séparés (domaine exact, `SameSite=Strict`), CSP plus stricte, `noindex`.
- **En attendant le domaine : lien de démo** = un **second projet Vercel** relié au même dépôt (ex. `jobradar-admin-demo.vercel.app`), variable `APP_SURFACE=admin`, pointé sur **la base `jobradar-dev` avec des données fictives**, jamais sur la base de production. La création de ce projet Vercel et de son domaine se fait **avec l’accord du responsable** (CLAUDE.md §19).
- Disposition **ordinateur d’abord** (1280 px et plus), utilisable sur tablette ; sur téléphone, lecture et actions simples seulement.

### Compte admin par défaut
- **Démo** : `admin@demo.jobradar.test`, créé par le script `pnpm admin:seed-demo` sur `jobradar-dev` uniquement. Mot de passe lu dans la variable `ADMIN_DEMO_PASSWORD` (Vercel, environnement de démo), **jamais dans le dépôt**, affiché seulement sur l’écran de connexion de la démo. Données remises à zéro chaque nuit (comme le compte « Visiter en démo »). Actions sensibles (vrais e-mails, suppression définitive) désactivées en démo.
- **Production** : `pnpm admin:create --email <adresse>` (exécuté par le responsable, avec accord) crée le premier admin avec un mot de passe temporaire à **changer à la première connexion** et **double vérification (TOTP, Supabase MFA) obligatoire** avant tout accès. Aucun compte par défaut n’existe en production.
- Connexion admin : e-mail + mot de passe + code TOTP ; 5 essais puis blocage 15 min ; journalisée.

### Rôles
`admin` (tout), `moderator` (modération, signalements), `support` (tickets, fiches utilisateurs en lecture), `viewer` (lecture seule, statistiques). Droits vérifiés côté serveur et en RLS (`private.has_admin_role(role)`).

### Interfaces et fonctions (toutes)
| Section | Fonctions |
| --- | --- |
| Tableau de bord | chiffres clés, inscriptions 30 j, entonnoir, éléments à traiter, coûts IA |
| Utilisateurs | liste filtrable, fiche (profil, CV en lecture après action journalisée, candidatures, paiements, appareils), suspendre, réactiver, réinitialiser les quotas, supprimer (avec confirmation), exporter CSV sans données sensibles |
| Recruteurs et entreprises | file de vérification, valider/refuser avec motif, suspendre, membres |
| Offres | catalogue complet, recherche, édition, expiration, publication manuelle, sources (pause/relance, dernier passage) |
| Modération | offres recruteurs, offres signalées, offres collées signalées, entreprises ; aperçu, signaux d’arnaque, décision motivée |
| Paiements | liste, détail, remboursement manuel noté, liste d’attente, export |
| Formules et quotas | prix, durées, quotas, avantages affichés, mise en avant, aperçu de la page des pass, publication journalisée |
| Modèles de CV | activer/désactiver les 20 modèles, gratuit ou pass, ordre, taux d’utilisation |
| Contenus | textes de la landing, FAQ, conseils, fiches métiers, témoignages (avec accord), questions d’entretien, modèles de messages recruteur |
| E-mails et push | aperçu des modèles, boîte d’envoi (démo), campagne push ciblée (segment, aperçu, envoi programmé, avec confirmation) |
| Support | tickets, réponses, statuts |
| Conformité | registre des traitements, conservation, demandes des personnes (R13 de `RESTE_A_CONSTRUIRE.md`) |
| État du système | tâches planifiées, erreurs, stockage (R15) |
| Journal d’audit | toutes les actions admin, filtrable, exportable |
| Équipe et rôles | inviter, changer de rôle, retirer, état MFA |
| Paramètres | drapeaux de fonctionnalités (téléphone, Google, recruteurs, paiement, maintenance, parrainage, inscriptions) |

### Critères de fin
- [ ] Le lien de démo admin fonctionne sur Vercel avec le compte démo, sur des données fictives, et la base de production n’est jamais lisible depuis ce projet.
- [ ] Sur l’hôte public, toute URL `/admin` répond 404 ; sur l’hôte admin, toute page exige session + rôle + MFA (tests e2e).
- [ ] Chaque section du tableau ci-dessus existe et chaque action écrit dans `audit_log`.
- [ ] Un `moderator` ne voit ni paiements, ni formules, ni équipe ; un `viewer` ne peut rien modifier (tests).
- [ ] Aucun mot de passe ni secret dans le dépôt (vérification CI).
- [ ] `pnpm admin:create` documenté dans `docs/PROGRESS.md`, non exécuté en production sans accord.

### Maquettes du résultat attendu (ordinateur, 1440 × 900)

- `m10-admin-connexion` : ![](../maquettes/modules/m10-admin-connexion.png)
- `m10-admin-tableau-de-bord` : ![](../maquettes/modules/m10-admin-tableau-de-bord.png)
- `m10-admin-utilisateurs` : ![](../maquettes/modules/m10-admin-utilisateurs.png)
- `m10-admin-moderation` : ![](../maquettes/modules/m10-admin-moderation.png)
- `m10-admin-paiements` : ![](../maquettes/modules/m10-admin-paiements.png)
- `m10-admin-formules` : ![](../maquettes/modules/m10-admin-formules.png)
- `m10-admin-modeles-cv` : ![](../maquettes/modules/m10-admin-modeles-cv.png)
- `m10-admin-parametres` : ![](../maquettes/modules/m10-admin-parametres.png)
- Version téléphone (lecture, actions simples) : ![](../maquettes/modules/m10-admin-verification.png)

---

## M11 · Site public, aide et confiance

- **Accueil (landing page)** : spécification complète et maquettes dans [`LANDING_PAGE.md`](LANDING_PAGE.md) (fichier séparé). Résumé : ajouter sous le premier écran (sans alourdir le premier chargement, budget 200 Ko JS) : « Comment ça marche » en 3 étapes, exemples avant/après de CV, chiffres (masqués tant qu’ils ne sont pas réels), témoignages (section vide tant qu’il n’y en a pas de vrais, **jamais de faux témoignage**), tarifs résumés, FAQ, bandeau recruteurs. Reprendre les bonnes idées de la page `/services` de la branche `design/services-premium-20261212` (Codex) en respectant la charte.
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

## M14 · Application installable sur Android et iPhone

**Objectif** : JobRadar s’installe depuis le navigateur et apparaît **comme une vraie application** : icône sur l’écran d’accueil, ouverture plein écran sans barre d’adresse, écran de démarrage, fonctionnement hors ligne. Sans store (PWA, CLAUDE.md §1 et §14).

### Ce qui existe
Manifest (`app/manifest.ts`), icônes 192/512 + maskable, service worker écrit à la main, bandeau d’installation (`beforeinstallprompt`) et instructions iPhone simples.

### À construire
1. **Manifest complet** : `name` « JobRadar », `short_name` « JobRadar », `id` `/`, `start_url` `/accueil?source=pwa`, `scope` `/`, `display` `standalone` (+ `display_override` `["standalone","minimal-ui"]`), `orientation` `portrait`, `theme_color` `#081D35`, `background_color` `#081D35` (splash navy), `lang` `fr-CI`, `categories` `["business","productivity"]`, **raccourcis** (Mes offres, Mes candidatures, Demander à Radar), **captures d’écran** (`screenshots`, formats `narrow` et `wide`) pour la fenêtre d’installation enrichie d’Android, `share_target` (M7).
2. **Icônes** : 48, 72, 96, 128, 144, 192, 256, 384, 512 px ; versions **maskable** (zone de sécurité 80 %) ; **monochrome** (Android 13 thème) ; favicon SVG ; **`apple-touch-icon` 180 px** sans transparence.
3. **iPhone (Safari)** : `apple-mobile-web-app-capable`, `apple-mobile-web-app-status-bar-style` `black-translucent`, `apple-mobile-web-app-title` « JobRadar », **images de démarrage** (`apple-touch-startup-image`) pour les tailles d’iPhone courantes (générées par script), zones sûres (`env(safe-area-inset-*)`) dans les barres du haut et du bas.
4. **Invite d’installation Android** : feuille maison (maquette `m14-android-invite`) déclenchée par `beforeinstallprompt` **après une première action utile** (CV refait ou 1re offre gardée), jamais plus d’une fois par semaine ; bouton « Installer l’appli » aussi dans Profil et sur la landing. Mesure `appinstalled`.
5. **Guide iPhone** : détection Safari iOS non installé → carte en 3 étapes pointant vers le bouton Partager (maquette `m14-iphone-guide`) ; si Chrome/Firefox iOS → « Ouvre cette page dans Safari ».
6. **Mode application** : détection `display-mode: standalone` → masquer les bandeaux d’installation, liens externes ouverts dans le navigateur, bouton retour interne visible partout (pas de bouton retour système sur iPhone), pas de « pull-to-refresh » parasite.
7. **Mises à jour** : nouvelle version du service worker → toast « Nouvelle version disponible · Mettre à jour ».
8. **Badge d’application** (`navigator.setAppBadge`) avec le nombre de notifications non lues (M6), là où c’est pris en charge.
9. **Notifications** : sur iPhone, Web Push seulement une fois l’app installée (iOS 16.4+) : l’écran Notifications l’explique.
10. Page **`/installer`** (lien partageable sur WhatsApp) qui détecte l’appareil et montre la bonne méthode.

### Critères de fin (tests sur vrais appareils, captures jointes à la PR)
- [ ] **Android** (Chrome, un téléphone d’entrée de gamme + un milieu de gamme) : invite d’installation, icône sur l’écran d’accueil, ouverture plein écran, écran de démarrage navy, raccourcis par appui long, fonctionnement en mode avion.
- [ ] **iPhone** (Safari, iOS 16.4+) : guide affiché, ajout à l’écran d’accueil, icône nette sans bord blanc, plein écran, barre d’état lisible, zones sûres respectées, notifications après installation.
- [ ] Lighthouse : critères « installable » au vert ; manifest valide (pas d’avertissement dans les outils du navigateur).
- [ ] Le bandeau n’apparaît jamais dans l’app installée.
- [ ] Tests Playwright : manifest, icônes présentes et aux bonnes tailles, `apple-touch-icon`, comportement en `display-mode: standalone` simulé.

### Maquettes du résultat attendu

- `m14-android-invite` : ![](../maquettes/modules/m14-android-invite.png)
- `m14-iphone-guide` : ![](../maquettes/modules/m14-iphone-guide.png)
- `m14-ecran-accueil` : ![](../maquettes/modules/m14-ecran-accueil.png)
- `m14-splash` : ![](../maquettes/modules/m14-splash.png)

---

## M13 · Recette globale

- Scénarios Playwright complets (390 × 844) :
  1. candidat : inscription → CV → questions → CV refait → profil de recherche → offres → préparer → postuler via JobRadar → entretien simulé → statut ;
  2. recruteur : inscription → entreprise → offre → validation admin → candidats → entretien ;
  3. paiement démo : quota atteint → pass → quota levé → reçu ;
  4. hors ligne : offres gardées et CV en mode avion ;
  5. offre collée frauduleuse signalée ;
  6. admin sur le lien de démo : connexion + MFA, modération d’une offre, changement d’un prix, publication journalisée ;
  7. installation : manifest et comportement standalone (Playwright) + vérification manuelle sur un Android et un iPhone ;
  8. créateur de CV : les 20 modèles exportés en PDF et relus par le lecteur de CV.
- Jeu de données démo cohérent (candidat + recruteur) et remise à zéro nocturne testée.
- Mise à jour de `docs/PROGRESS.md` : liste exacte de ce qu’il restera à brancher (Anthropic, Techmap, CinetPay, Resend, SMS, Sentry) avec, pour chacun, l’interface déjà prête, les variables d’environnement et le test à lancer après branchement.


### Maquettes du résultat attendu

Pas de nouvel écran : la recette réutilise toutes les maquettes ci-dessus. Les captures Playwright de la recette (390 px et 1440 px) sont jointes à la PR et comparées aux maquettes.

---

## Annexe A · Récapitulatif des nouvelles tables et colonnes

| Module | Tables | Colonnes ajoutées |
| --- | --- | --- |
| M1 | `payment_waitlist` | `plans.features/highlight/sort/active`, `payments.receipt_number` |
| M3 | `cv_templates` | `cv_documents.template_id/style/section_order/hidden_sections/custom_sections/photo_path/share_token/share_expires_at/share_hide_contact/title` |
| M4 | `companies`, `company_members` | — |
| M5 | `recruiter_messages` | `jobs.company_id/status/rejection_reason/apply_mode/views_count/questions`, `applications.channel/recruiter_status/recruiter_notes/shared_cv_document_id/shared_at` |
| M6 | `notifications`, `saved_searches` | — |
| M8 | `interview_questions`, `interview_sessions` | `applications.interview_at/interview_place/interview_kind` |
| M10 | `admin_roles` (ou colonne de rôle étendue), `feature_flags`, `push_campaigns` | `profiles.role` + `moderator`/`support`/`viewer` |
| M11 | `contact_messages`, `faq_entries` | — |

Chaque migration : RLS activée, tests pgTAP ajoutés, advisors sans nouvelle alerte, types régénérés (`pnpm db:types`), appliquée d’abord sur `jobradar-dev`.

## Annexe B · Questions ouvertes pour le responsable (ne bloquent pas le développement)

- Modèles de CV à colonnes (ATS +) proposés avec avertissement, défaut ATS ++ : d’accord ? Quels modèles gratuits ?
- Accord pour créer le projet Vercel de démo admin (`jobradar-admin-demo`) ?

1. Grille de prix définitive (Pass 7 j / Mensuel ou Premium / Pro) et tarifs recruteurs.
2. Un compte peut-il être à la fois candidat et recruteur ? (proposition MVP : non)
3. Les offres recruteurs sont-elles publiées directement après vérification de l’entreprise, ou toujours modérées ?
4. Garde-t-on l’ancienne démo `/demo` ? (aucune suppression sans accord écrit)
5. Fermeture des PR brouillons #2, #3, #5 et des branches non fusionnées.
