import type { Metadata } from "next";
import {
  BeforeAfter,
  Faq,
  Features,
  FinalCta,
  Hero,
  Pricing,
  RecruitersCta,
  Steps,
  Testimonials,
  TrustStrip,
} from "@/components/features/landing/HomeSections";
import { SEO } from "@/lib/landing/content";
import { getPublicPlans } from "@/lib/landing/plans";
import { getPublishedTestimonials } from "@/lib/landing/testimonials";

// Static page, prices refreshed every hour (LANDING_PAGE §3).
export const revalidate = 3600;

export const metadata: Metadata = {
  title: { absolute: SEO.title },
  description: SEO.description,
  alternates: { canonical: "/", languages: { "fr-CI": "/" } },
  openGraph: {
    title: SEO.title,
    description: SEO.description,
    type: "website",
    locale: "fr_CI",
    siteName: "JobRadar",
  },
  twitter: { card: "summary_large_image" },
};

/** Example testimonials outside production only; real ones (back-office, with consent) everywhere. */
const showExampleTestimonials = process.env.VERCEL_ENV !== "production";

export default async function HomePage() {
  const [plans, testimonials] = await Promise.all([
    getPublicPlans(),
    getPublishedTestimonials(),
  ]);
  const appUrl = process.env.NEXT_PUBLIC_APP_URL;
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: "JobRadar",
      ...(appUrl ? { url: appUrl } : {}),
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: "JobRadar",
      inLanguage: "fr-CI",
      ...(appUrl ? { url: appUrl } : {}),
    },
  ];
  return (
    <>
      <Hero />
      <TrustStrip />
      <Steps />
      <Features />
      <BeforeAfter />
      <Pricing plans={plans} />
      <Testimonials
        real={testimonials}
        showExamples={showExampleTestimonials}
      />
      <RecruitersCta />
      <Faq />
      <FinalCta />
      <script
        type="application/ld+json"
        // Static data written here (never external content), "<" escaped.
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
    </>
  );
}
