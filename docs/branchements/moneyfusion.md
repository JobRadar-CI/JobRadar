# Paiement Mobile Money · MoneyFusion

**État : code prêt, inactif.** Tant que les trois variables ne sont pas posées, la page des pass garde la liste d’attente.

Documentation officielle : https://docs.moneyfusion.net/fr/webapi

## Variables Vercel

| Variable | Valeur |
| --- | --- |
| `PAYMENT_PROVIDER` | `moneyfusion` |
| `MONEYFUSION_API_URL` | le « lien API » de votre application MoneyFusion (à traiter comme un secret) |
| `PAYMENT_WEBHOOK_SECRET` | **obligatoire** : 32 caractères aléatoires ou plus |
| `NEXT_PUBLIC_APP_URL` | adresse du site (déjà posée en Production) |
| `SUPABASE_SERVICE_ROLE_KEY` | déjà posée en Production ; à ajouter en Preview pour essayer |

## Avant d’ouvrir la vente

- MoneyFusion ne documente pas de mode test : faire un vrai paiement d’un petit montant sur un aperçu.
- MoneyFusion n’accepte que des adresses IP enregistrées, et Vercel n’a pas d’adresse fixe sur l’offre actuelle : à régler avec MoneyFusion avant la mise en vente.
