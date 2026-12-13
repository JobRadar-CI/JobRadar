import { Card } from "@/components/ui/Card";
import { RadarMark } from "@/components/ui/Logo";

const STAGGER_MS = 260;

/** Sample conversation shown on the public home page (maquette 1). */
export function RadarPreview() {
  return (
    <Card
      role="group"
      className="w-full p-4 shadow-sm"
      aria-label="Exemple de conversation avec Radar"
    >
      <div className="flex items-center gap-2 border-b border-line pb-3">
        <RadarMark size={30} />
        <p className="flex-1 font-bold">Radar</p>
        <span className="inline-flex min-h-7 items-center gap-1.5 rounded-full bg-blue-50 px-3 text-sm font-semibold text-blue">
          <span aria-hidden="true" className="size-2 rounded-full bg-blue" />
          en ligne
        </span>
      </div>
      <ol className="flex flex-col gap-3 pt-4">
        <li
          className="max-w-[88%] animate-rise rounded-card rounded-tl-md border border-line bg-white px-4 py-3"
          style={{ animationDelay: `${STAGGER_MS}ms` }}
        >
          J’ai lu ton CV, Aya. Ton expérience en logistique est solide, mais on
          ne voit pas tes résultats. Combien de commandes gérais-tu par
          jour&nbsp;?
        </li>
        <li
          className="max-w-[88%] animate-rise self-end rounded-card rounded-br-md bg-blue px-4 py-3 text-white"
          style={{ animationDelay: `${STAGGER_MS * 2}ms` }}
        >
          Environ 150, sur 3 entrepôts
        </li>
        <li
          className="max-w-[88%] animate-rise rounded-card rounded-tl-md border border-line bg-white px-4 py-3"
          style={{ animationDelay: `${STAGGER_MS * 3}ms` }}
        >
          Parfait. Ton CV passe de <strong>58</strong> à <strong>86/100</strong>
          .
        </li>
      </ol>
    </Card>
  );
}
