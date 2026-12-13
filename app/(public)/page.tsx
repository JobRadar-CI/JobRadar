import { DemoButton } from "@/components/features/demo/DemoButton";
import { ButtonLink } from "@/components/ui/Button";
import { RadarPreview } from "@/components/features/landing/RadarPreview";

export default function HomePage() {
  return (
    <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 pt-8 pb-12 lg:grid-cols-[1.1fr_1fr] lg:gap-16 lg:pt-20 lg:pb-24">
      <section
        aria-labelledby="hero-title"
        className="text-center lg:text-left"
      >
        <p className="text-xs font-bold tracking-[0.2em] text-mint-700 uppercase">
          Détectez votre avenir.
        </p>
        <h1
          id="hero-title"
          className="mt-3 font-display text-[30px] leading-[1.08] font-extrabold tracking-tight text-balance text-navy min-[400px]:text-[32px] sm:text-5xl lg:text-6xl"
        >
          Fini la recherche d’emploi en solo.{" "}
          <span className="block">
            <span className="text-mint-600">Radar</span> t’accompagne.
          </span>
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-base text-navy/80 sm:text-lg lg:mx-0">
          Ton CV refait en PDF, les offres qui te correspondent chaque jour et
          des candidatures prêtes en quelques minutes.
        </p>
        <div className="mt-6 flex justify-center gap-2.5 lg:justify-start">
          <ButtonLink href="/inscription" variant="accent" size="compact">
            Commencer gratuitement
          </ButtonLink>
          <ButtonLink href="/recruteurs" variant="secondary" size="compact">
            Je recrute
          </ButtonLink>
        </div>
        <DemoButton className="mx-auto mt-4 max-w-xs lg:mx-0" />
      </section>
      <div className="mx-auto w-full max-w-md lg:max-w-none">
        <RadarPreview />
      </div>
    </div>
  );
}
