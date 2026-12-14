import {
  Document,
  Page,
  StyleSheet,
  Text,
  View,
  renderToBuffer,
} from "@react-pdf/renderer";
import { registerCvFonts as registerFonts } from "@/lib/cv/templates/pdf";
import { LEGAL, PENDING } from "@/lib/legal";

const NAVY = "#081D35";
const MUTED = "#53647A";
const MINT = "#0E9F74";

const s = StyleSheet.create({
  page: {
    fontFamily: "Inter",
    fontSize: 11,
    color: NAVY,
    padding: 48,
    lineHeight: 1.5,
  },
  brand: { fontFamily: "Poppins", fontWeight: 700, fontSize: 22 },
  mint: { color: MINT },
  title: {
    fontFamily: "Poppins",
    fontWeight: 700,
    fontSize: 16,
    marginTop: 28,
  },
  muted: { color: MUTED },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 8,
    borderBottom: "1 solid #DFE6EE",
  },
  total: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 12,
    marginTop: 8,
  },
  bold: { fontWeight: 700 },
  footer: { marginTop: 36, fontSize: 9, color: MUTED },
});

export type ReceiptData = {
  number: number;
  paidAt: Date;
  planName: string;
  durationDays: number | null;
  operator: string;
  amountFcfa: number;
  reference: string;
  customer: string | null;
};

export const receiptNumber = (n: number) => `JR-${String(n).padStart(6, "0")}`;

const fcfa = (n: number) =>
  `${n.toLocaleString("fr-FR").replace(/\s/g, " ")} FCFA`;

const date = (d: Date) =>
  d.toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Africa/Abidjan",
  });

export function ReceiptDocument({ r }: { r: ReceiptData }) {
  const lines: [string, string][] = [
    ["Reçu n°", receiptNumber(r.number)],
    ["Date du paiement", date(r.paidAt)],
    ...(r.customer ? ([["Client", r.customer]] as [string, string][]) : []),
    [
      "Formule",
      r.durationDays ? `${r.planName} (${r.durationDays} jours)` : r.planName,
    ],
    ["Payé avec", r.operator],
    ["Référence de la transaction", r.reference],
  ];
  return (
    <Document title={`Reçu ${receiptNumber(r.number)}`} author="JobRadar">
      <Page size="A4" style={s.page}>
        <Text style={s.brand}>
          Job<Text style={s.mint}>Radar</Text>
        </Text>
        <Text style={s.muted}>Détectez votre avenir.</Text>
        <Text style={s.title}>Reçu de paiement</Text>
        <View style={{ marginTop: 12 }}>
          {lines.map(([label, value]) => (
            <View key={label} style={s.row}>
              <Text style={s.muted}>{label}</Text>
              <Text>{value}</Text>
            </View>
          ))}
          <View style={s.total}>
            <Text style={s.bold}>Montant payé</Text>
            <Text style={s.bold}>{fcfa(r.amountFcfa)}</Text>
          </View>
        </View>
        <Text style={{ marginTop: 8 }}>
          Paiement unique par Mobile Money. Aucun prélèvement automatique.
        </Text>
        <Text style={s.footer}>
          Éditeur : {LEGAL.publisher ?? PENDING}
          {LEGAL.address ? ` · ${LEGAL.address}` : ""}
          {LEGAL.contactEmail ? ` · ${LEGAL.contactEmail}` : ""}
        </Text>
      </Page>
    </Document>
  );
}

export async function renderReceiptPdf(r: ReceiptData): Promise<Buffer> {
  registerFonts();
  return renderToBuffer(<ReceiptDocument r={r} />);
}
