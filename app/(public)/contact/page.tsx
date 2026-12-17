import type { Metadata } from "next";
import Link from "next/link";
import { ContactForm } from "@/components/features/help/ContactForm";
import { PageIntro } from "@/components/features/help/PageIntro";
import { CONTACT_TOPICS } from "@/lib/help/content";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Écris à l’équipe JobRadar : question, paiement, offre suspecte.",
};

export default async function ContactPage({
  searchParams,
}: {
  searchParams: Promise<{ sujet?: string }>;
}) {
  const { sujet } = await searchParams;
  const topic = CONTACT_TOPICS.some((t) => t.value === sujet)
    ? sujet
    : undefined;
  return (
    <div className="mx-auto grid max-w-5xl gap-8 px-4 pt-8 pb-16 lg:grid-cols-[1fr_1.2fr]">
      <PageIntro eyebrow="Contact" title="Écris-nous">
        <p>
          Une question, un souci de paiement ou une offre qui te semble louche ?
          L’équipe JobRadar lit chaque message.
        </p>
        <p className="mt-3">
          Avant d’écrire, regarde si la réponse est dans l’
          <Link href="/aide" className="font-semibold text-blue underline">
            aide
          </Link>
          .
        </p>
      </PageIntro>
      <ContactForm defaultTopic={topic} />
    </div>
  );
}
