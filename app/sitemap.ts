import type { MetadataRoute } from "next";

const PUBLIC_PATHS = [
  "/",
  "/recruteurs",
  "/installer",
  "/confidentialite",
  "/cgu",
];

export default function sitemap(): MetadataRoute.Sitemap {
  const base =
    process.env.NEXT_PUBLIC_APP_URL ?? "https://jobradar-iota-five.vercel.app";
  return PUBLIC_PATHS.map((path) => ({
    url: `${base}${path}`,
    changeFrequency: path === "/" ? "weekly" : "monthly",
    priority: path === "/" ? 1 : 0.5,
  }));
}
