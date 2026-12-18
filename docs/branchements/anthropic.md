# Anthropic · Radar avec l'IA

**État au 18/12/2026 : code prêt, inactif tant que `ANTHROPIC_API_KEY` n'est pas posée dans Vercel.** Sans clé, l'écran Radar affiche « Radar arrive très bientôt » et rien n'est compté ni enregistré.

## Documentation officielle

- Documentation de l'API (SDK TypeScript, outils, mise en cache) : https://platform.claude.com/docs
- Refus et repli automatique : https://platform.claude.com/docs/en/build-with-claude/refusals-and-fallback

## Variables

| Variable | Où | Valeur |
| --- | --- | --- |
| `ANTHROPIC_API_KEY` | Vercel Preview + Production (sensible), `.env.local` | clé de la Console Anthropic (organisation de JobRadar) |
| `AI_MODEL_MAIN` | Vercel, `.env.local` (facultatif) | `claude-opus-5-5` par défaut |
| `AI_MODEL_FAST` | Vercel, `.env.local` (facultatif) | `claude-haiku-5-5`, pour l'enrichissement des offres et l'extraction (lot suivant) |

## Ce qui est branché

- `lib/agent/anthropic.ts` : boucle d'outils côté serveur, appelée par `app/api/agent/route.ts` (runtime Node, `maxDuration` 120 s).
  - Outils : `get_profile`, `search_jobs`, `list_applications`, `get_application`, `track_application`. Chaque entrée est validée par zod et lue avec la session de l'utilisateur (RLS). Une entrée invalide ou un outil inconnu renvoie une erreur au modèle, jamais une action.
  - Au plus 6 tours d'outils par message ; ensuite un message poli.
  - Réflexion adaptative (par défaut sur ce modèle), effort `medium`.
  - Prompt système et outils stables, mis en cache (`cache_control`).
  - `stop_reason` vérifié avant toute utilisation : refus, réponse coupée, contexte plein donnent une phrase en français.
  - Repli côté serveur en cas de refus (`fallbacks: "default"`, bêta `server-side-fallback-2026-07-01`).
  - Historique : les 20 derniers messages de la conversation. Le contexte d'ouverture (relance, entretien, lettre, candidature) est passé comme note avant le message.
  - Jetons d'entrée et de sortie et modèle enregistrés sur chaque réponse (`messages.input_tokens`, `output_tokens`, `model`).
- Quotas inchangés : vérifiés avant l'appel (30 messages par jour en gratuit, 300 avec un pass) et limitation de débit.
- Sécurité : le contenu des offres, CV et messages est une donnée ; le prompt système et une règle d'outils le rappellent. `track_application` ne sert que si l'utilisateur dit lui-même ce qui s'est passé.

## Tests

- `pnpm test` : `tests/unit/agent-anthropic.test.ts` (texte et jetons, refus, réponse coupée, entrée d'outil invalide, outil inconnu, limite de tours, historique, contexte, choix du modèle). Aucun appel réseau : la requête est simulée.
- Essai réel : après la pose de la clé, ouvrir `/radar` sur l'aperçu et demander « Trouve-moi un CDI à Abidjan ».

## Coûts à valider

Tarif public au 18/12/2026 : `claude-opus-5-5` 4 $ / 20 $ par million de jetons (entrée / sortie), lectures de cache 0,20 $. Un message de chat coûte typiquement quelques milliers de jetons d'entrée (prompt en cache) et quelques centaines en sortie. Le plafond de 300 messages par jour du pass limite l'abus. À valider par ANSELME avant la pose de la clé.
