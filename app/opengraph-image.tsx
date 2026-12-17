import { ImageResponse } from "next/og";

export const alt = "JobRadar · Ton coach emploi en Côte d’Ivoire";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Share preview (WhatsApp, Facebook): logo, slogan and a short Radar exchange. */
export default function OpengraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        background: "#081D35",
        color: "#FFFFFF",
        padding: 64,
        fontFamily: "sans-serif",
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", width: 640 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <svg width="72" height="72" viewBox="0 0 64 64">
            <rect width="64" height="64" rx="16" fill="#0F2A4A" />
            <g
              fill="none"
              stroke="#27D9A0"
              strokeWidth="3.5"
              strokeLinecap="round"
            >
              <circle cx="32" cy="32" r="21" />
              <circle cx="32" cy="32" r="13.5" />
              <circle cx="32" cy="32" r="6" />
              <path d="M32 32 L47 17" />
            </g>
            <circle cx="41" cy="23" r="3.6" fill="#FFFFFF" />
          </svg>
          <div style={{ display: "flex", fontSize: 54, fontWeight: 800 }}>
            Job<span style={{ color: "#27D9A0" }}>Radar</span>
          </div>
        </div>
        <div
          style={{
            marginTop: 48,
            fontSize: 24,
            letterSpacing: 6,
            color: "#27D9A0",
            fontWeight: 700,
          }}
        >
          DÉTECTEZ VOTRE AVENIR.
        </div>
        <div
          style={{
            marginTop: 16,
            fontSize: 56,
            fontWeight: 800,
            lineHeight: 1.1,
          }}
        >
          Ton coach emploi en Côte d’Ivoire
        </div>
        <div
          style={{
            marginTop: 24,
            fontSize: 28,
            color: "rgba(255,255,255,0.8)",
          }}
        >
          CV refait en PDF · offres avec score sur 100 · candidatures prêtes
        </div>
      </div>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          gap: 18,
          marginLeft: 40,
          flex: 1,
        }}
      >
        <div
          style={{
            display: "flex",
            background: "#FFFFFF",
            color: "#081D35",
            borderRadius: 24,
            padding: "20px 24px",
            fontSize: 26,
          }}
        >
          Combien de commandes gérais-tu par jour ?
        </div>
        <div
          style={{
            display: "flex",
            alignSelf: "flex-end",
            background: "#2563EB",
            borderRadius: 24,
            padding: "20px 24px",
            fontSize: 26,
          }}
        >
          Environ 150
        </div>
        <div
          style={{
            display: "flex",
            background: "#FFFFFF",
            color: "#081D35",
            borderRadius: 24,
            padding: "20px 24px",
            fontSize: 26,
          }}
        >
          Parfait, je l’ajoute à ton CV.
        </div>
      </div>
    </div>,
    size,
  );
}
