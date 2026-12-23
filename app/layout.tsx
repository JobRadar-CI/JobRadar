import "./globals.css";
import type { Metadata, Viewport } from "next";
import { Inter, Poppins } from "next/font/google";
import type { ReactNode } from "react";
import { ToastProvider } from "@/components/ui/Toast";
import { ServiceWorkerRegister } from "@/components/features/pwa/ServiceWorkerRegister";
import { InstallCapture } from "@/components/features/pwa/install-store";
import { THEME_SCRIPT } from "@/lib/ui/theme";
import { appleStartupImages } from "@/lib/pwa/install";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});
const poppins = Poppins({
  subsets: ["latin"],
  weight: ["700", "800", "900"],
  variable: "--font-poppins",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "JobRadar · Détectez votre avenir.",
    template: "%s · JobRadar",
  },
  description:
    "Ton coach emploi IA en Côte d’Ivoire : CV refait en PDF, offres qui te correspondent et candidatures prêtes en quelques minutes.",
  applicationName: "JobRadar",
  // iPhone: full screen, white status-bar text over the navy band, launch images per model.
  appleWebApp: {
    capable: true,
    title: "JobRadar",
    statusBarStyle: "black-translucent",
    startupImage: appleStartupImages(),
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#081D35",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="fr"
      className={`${inter.variable} ${poppins.variable}`}
      // The theme script sets data-theme before React starts.
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <ToastProvider>{children}</ToastProvider>
        <ServiceWorkerRegister />
        <InstallCapture />
      </body>
    </html>
  );
}
