# Resend · e-mails de l'application et e-mails de connexion

**État au 17/12/2026 : actif en production et sur les aperçus.**

## Documentation officielle

- SDK Node : https://resend.com/docs/send-with-nodejs
- SMTP : https://resend.com/docs/send-with-smtp
- Supabase + SMTP personnalisé : https://supabase.com/docs/guides/auth/auth-smtp

## Variables

| Variable | Où | Valeur |
| --- | --- | --- |
| `RESEND_API_KEY` | Vercel Preview + Production (sensible), `.env.local` | clé Resend (droit d'envoi) |
| `EMAIL_PROVIDER` | Vercel Preview + Production, `.env.local` | `resend` |

Sans `RESEND_API_KEY`, aucun e-mail de l'application n'est envoyé, sans erreur (`lib/notifications/email.ts`).

## Ce qui est branché

1. **E-mails de l'application** (alertes d'offres, rappels de relance) : `lib/notifications/email.ts`, expéditeur `Radar JobRadar <notifications@jobradar-ci.app>`. Un échec ne bloque pas la tâche `/api/cron/notifications`.
2. **E-mails de connexion** (Supabase Auth) : SMTP personnalisé sur les deux projets (dev et production), réglé par `supabase config push` avec un fichier limité aux réglages SMTP, modèles et URL :
   - hôte `smtp.resend.com`, port `465`, utilisateur `resend`, mot de passe = clé Resend, expéditeur `notifications@jobradar-ci.app`, nom « Radar JobRadar » ;
   - modèles « Confirm signup », « Magic Link », « Reset password » : sujet « Ton lien de connexion JobRadar », contenu `supabase/templates/link.html` ;
   - production (depuis le 18/12/2026) : Site URL `https://jobradar-ci.app`, Redirect URLs `https://jobradar-ci.app/**`, `https://admin.jobradar-ci.app/**`, `https://jobradar-iota-five.vercel.app/**` et `https://*-zarclentrepreneur-2170.vercel.app/**`.

Le bouton du modèle pointe vers `{{ .RedirectTo }}&token_hash={{ .TokenHash }}&type=email` : le lien marche même ouvert dans un autre navigateur que celui de l’inscription (`{{ .ConfirmationURL }}` exigeait le même). Après une modification du modèle, le recoller dans le tableau de bord Supabase des deux projets.

Le modèle contient un **lien**, pas un code : l'application envoie un lien de connexion (`signInWithOtp` + `/auth/callback`). L'ancien modèle `code.html` n'affichait qu'un code, que l'application ne sait pas saisir pour l'e-mail.

## Domaine

`jobradar-ci.app` (acheté sur Vercel, DNS posés par Vercel). Vérifié : Resend accepte les envois depuis `notifications@jobradar-ci.app` (test du 17/12). La clé actuelle est limitée à l'envoi : elle ne permet pas de lister les domaines. Le connecteur Resend de Claude doit être reconnecté avec plus de droits pour gérer domaines et clés.

## Tests

- `pnpm test` : `tests/unit/notifications.test.ts` (adaptateur actif, refus, panne réseau, inactif sans clé).
- Envoi réel : inscription sur l'URL de production avec `delivered@resend.dev` (adresse de test Resend), écran « Vérifie ta boîte mail » ; compte supprimé ensuite.

## Coûts à valider

Offre gratuite Resend : 3 000 e-mails par mois, 100 par jour. Au-delà, offre payante (à valider avant).
