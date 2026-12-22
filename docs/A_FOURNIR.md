# Ce qu’il reste à fournir avant le lancement

Remplace la liste en tête de `PROGRESS.md`. Aucune dépense ni mise en production sans accord.

## Décisions

- [ ] **Source des offres** (bloquant : sans elle le site reste sans offres collectées). Techmap (PR #60) demande un moyen de paiement accepté ; TheirStack interdit l’affichage avec l’offre gratuite.
- [ ] Prix des pass : 1 000 / 3 000 FCFA (en base) ou une autre grille.
- [ ] Budget mensuel pour Anthropic et pour les SMS.
- [x] Phases 2 à 4 fusionnées et déployées (22/12/2026).

## Comptes et clés (à saisir dans Vercel ou Supabase, jamais dans le dépôt ni dans une conversation)

| Service | Variables | Pour quoi |
| --- | --- | --- |
| Anthropic | `ANTHROPIC_API_KEY` | Radar, lecture des CV photo |
| MoneyFusion | `PAYMENT_PROVIDER`, `MONEYFUSION_API_URL`, `PAYMENT_WEBHOOK_SECRET` | vente des pass (`branchements/moneyfusion.md`) |
| Fournisseur SMS ou WhatsApp | réglé dans Supabase, puis `NEXT_PUBLIC_AUTH_PHONE_ENABLED`, `AUTH_PHONE_CHANNEL` | connexion par téléphone (`branchements/telephone.md`) |
| Premier administrateur | une adresse e-mail | `pnpm admin:create` |

Déjà en place : domaine, Supabase, Resend, notifications, tâches planifiées.

## Informations légales (`lib/legal.ts`)

- [ ] Raison sociale, adresse, e-mail de contact de l’éditeur.
- [ ] Déclaration à l’ARTCI (loi n° 2013-450) et son numéro.
- [ ] Relecture des conditions d’utilisation et de la confidentialité par une personne compétente.

## Pour la déclaration ARTCI

| Traitement | Données | Prestataire (hors Côte d’Ivoire) |
| --- | --- | --- |
| Comptes et connexion | nom, e-mail, téléphone, ville | Supabase (UE), Resend, fournisseur SMS à choisir |
| CV et candidatures | CV, parcours, lettres, statuts | Supabase (UE) |
| Assistant Radar et lecture des CV | CV, échanges | Anthropic (États-Unis), dès activation |
| Paiements | nom, numéro Mobile Money, montant, référence | MoneyFusion (pays d’hébergement à demander) |
| Notifications | identifiant technique de l’appareil | Google, Mozilla, Apple |
| Recrutement | entreprise, contact du recruteur, candidatures reçues | Supabase (UE) |
| Hébergement et journaux d’erreurs | données techniques, sans données personnelles | Vercel (Europe et États-Unis) |

## Réglages et vérifications

- [x] Migration de la phase 2 appliquée en production (22/12/2026).
- [ ] Supabase : activer la protection contre les mots de passe divulgués (selon la formule) et un CAPTCHA.
- [ ] GitHub : protéger `main` (CI obligatoire).
- [ ] Parcourir les écrans connectés sur un téléphone réel : inscription, CV, offres, candidature, paiement.
- [ ] Supprimer le compte de test de production une fois la recette finie.
