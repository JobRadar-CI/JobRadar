import type { Metadata } from "next";

export const metadata: Metadata = { title: "Confidentialité" };

/** Short plain-French privacy notice. The full legal text comes with lot 10. */
export default function PrivacyPage() {
  return (
    <article className="mx-auto flex max-w-2xl flex-col gap-4 px-4 py-8 text-navy">
      <p className="text-xs font-bold tracking-[0.14em] text-mint-700 uppercase">
        Confidentialité
      </p>
      <h1 className="font-display text-3xl font-extrabold">
        Tes données, en clair
      </h1>
      <p>
        JobRadar utilise ton nom, ton contact et ton CV uniquement pour t’aider
        à trouver un emploi : améliorer ton CV, te proposer des offres et
        préparer tes candidatures.
      </p>
      <h2 className="font-display text-xl font-bold">Analyse par l’IA</h2>
      <p>
        Ton CV est analysé par Radar, notre assistant d’intelligence
        artificielle, seulement si tu l’acceptes. Radar n’invente rien et ne
        postule jamais à ta place.
      </p>
      <h2 className="font-display text-xl font-bold">Où sont tes données ?</h2>
      <p>
        Elles sont hébergées par nos prestataires techniques (Vercel, Supabase
        en Irlande, Anthropic pour l’analyse IA). Elles ne sont jamais vendues.
      </p>
      <h2 className="font-display text-xl font-bold">Tes droits</h2>
      <p>
        Tu peux modifier ton profil à tout moment et supprimer ton compte en un
        clic depuis la page Profil : toutes tes données et tes fichiers sont
        alors effacés.
      </p>
      <p className="text-sm text-muted">
        La version complète de cette politique sera publiée avant l’ouverture au
        public.
      </p>
    </article>
  );
}
