import type { MetadataRoute } from "next";

const ICON_SIZES = [48, 72, 96, 128, 144, 192, 256, 384, 512];

/** Web app manifest (M14): installs JobRadar like a real app on Android and computers. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "JobRadar",
    short_name: "JobRadar",
    description:
      "Ton coach emploi en Côte d’Ivoire : CV refait en PDF, offres qui te correspondent, candidatures prêtes.",
    lang: "fr-CI",
    dir: "ltr",
    start_url: "/accueil?source=pwa",
    scope: "/",
    display: "standalone",
    display_override: ["standalone", "minimal-ui"],
    orientation: "portrait",
    // Navy launch screen on Android, like the iPhone launch images.
    background_color: "#081D35",
    theme_color: "#081D35",
    categories: ["business", "productivity"],
    prefer_related_applications: false,
    icons: [
      ...ICON_SIZES.map((size) => ({
        src: `/icons/icon-${size}.png`,
        sizes: `${size}x${size}`,
        type: "image/png",
        purpose: "any" as const,
      })),
      ...[192, 512].map((size) => ({
        src: `/icons/icon-maskable-${size}.png`,
        sizes: `${size}x${size}`,
        type: "image/png",
        purpose: "maskable" as const,
      })),
      {
        src: "/icons/icon-monochrome-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "monochrome" as const,
      },
    ],
    shortcuts: [
      {
        name: "Mes offres",
        short_name: "Offres",
        url: "/offres?source=raccourci",
        icons: [{ src: "/icons/icon-96.png", sizes: "96x96" }],
      },
      {
        name: "Mes candidatures",
        short_name: "Candidatures",
        url: "/candidatures?source=raccourci",
        icons: [{ src: "/icons/icon-96.png", sizes: "96x96" }],
      },
      {
        name: "Demander à Radar",
        short_name: "Radar",
        url: "/radar?source=raccourci",
        icons: [{ src: "/icons/icon-96.png", sizes: "96x96" }],
      },
    ],
    screenshots: [
      {
        src: "/screenshots/accueil-mobile.jpg",
        sizes: "390x844",
        type: "image/jpeg",
        form_factor: "narrow",
        label: "Tes meilleures offres du jour, avec un score sur 100",
      },
      {
        src: "/screenshots/mon-cv-mobile.jpg",
        sizes: "390x844",
        type: "image/jpeg",
        form_factor: "narrow",
        label: "Ton CV refait, prêt à télécharger et à partager",
      },
      {
        src: "/screenshots/offres-ordinateur.jpg",
        sizes: "1440x900",
        type: "image/jpeg",
        form_factor: "wide",
        label: "Les offres de Côte d’Ivoire qui te correspondent",
      },
    ],
  };
}
