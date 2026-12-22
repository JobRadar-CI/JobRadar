# Connexion par téléphone (code à 6 chiffres)

**État : code prêt, inactif.** Sans les réglages ci-dessous, l’inscription se fait par e-mail.

## À faire, dans l’ordre

1. Choisir un fournisseur pris en charge par Supabase Auth (Twilio, Twilio Verify, MessageBird, Vonage, Textlocal) et valider le prix d’un envoi vers la Côte d’Ivoire. Guide officiel : https://supabase.com/docs/guides/auth/phone-login
2. Supabase (**jobradar-dev** d’abord) → Authentication → Providers → Phone : activer, saisir les identifiants du fournisseur, code à 6 chiffres.
3. Activer un CAPTCHA et garder des limites d’envoi basses : chaque code envoyé est payant.
4. Vercel (Preview, puis Production après essai) :
   - `NEXT_PUBLIC_AUTH_PHONE_ENABLED=true`
   - `AUTH_PHONE_CHANNEL` : `sms` (défaut) ou `whatsapp` (Twilio seulement).
5. Essayer avec un vrai numéro ivoirien, puis redéployer la production.

Les identifiants du fournisseur se saisissent dans Supabase, jamais dans le dépôt ni dans Vercel.
