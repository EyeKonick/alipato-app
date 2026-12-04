import { Document, Image, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { formatPeso } from "../format";
import { quoteTotals, type LineItem } from "../types";
import { logoImage } from "./fonts";

export type QuotePdfData = {
  number: string;
  quote_date: string;
  valid_until: string | null;
  payment_terms: string;
  project_description: string | null;
  client_name: string;
  attn: string;
  items: LineItem[];
  company: { email: string | null; phone: string | null; name: string };
};

const usDate = (d: string) => {
  const [y, m, day] = d.split("-");
  return `${m}/${day}/${y}`;
};

const s = StyleSheet.create({
  page: { fontFamily: "Inter", fontSize: 9.5, color: "#1c1a24", paddingTop: 30, paddingBottom: 36, paddingHorizontal: 44, lineHeight: 1.45 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  logo: { width: 160 },
  tagline: { fontSize: 6.5, letterSpacing: 1.1, color: "#5d5966", marginTop: 4, width: 190 },
  docTitle: { fontSize: 22, fontWeight: 300, letterSpacing: 2, marginTop: 14 },
  meta: { marginTop: 16 },
  client: { marginTop: 10 },
  bold: { fontWeight: 700 },
  descRow: { flexDirection: "row", marginTop: 14 },
  descLabel: { width: 130, fontWeight: 600 },
  descText: { flex: 1 },
  table: { marginTop: 16 },
  th: { flexDirection: "row", borderBottomWidth: 1.5, borderBottomColor: "#1c1a24", paddingBottom: 6, paddingHorizontal: 8, fontWeight: 600 },
  tr: { flexDirection: "row", paddingVertical: 8, paddingHorizontal: 8, borderBottomWidth: 0.75, borderBottomColor: "#c9c5d1" },
  cDesc: { flex: 1, paddingRight: 12 },
  cQty: { width: 50, textAlign: "center" },
  cPrice: { width: 85, textAlign: "center" },
  cTotal: { width: 75, textAlign: "center" },
  itemTitle: { fontWeight: 600, fontSize: 10.5 },
  itemSub: { fontSize: 7, letterSpacing: 1, color: "#5d5966", marginTop: 1 },
  bulletRow: { flexDirection: "row", marginTop: 1, fontSize: 8.5, lineHeight: 1.35 },
  bulletDot: { width: 10 },
  small: { fontSize: 8, color: "#5d5966" },
  tableEnd: { borderTopWidth: 1.5, borderTopColor: "#1c1a24" },
  totals: { alignSelf: "flex-end", width: 250, marginTop: 10 },
  totalRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 3, paddingHorizontal: 2 },
  dueRow: { flexDirection: "row", justifyContent: "space-between", marginTop: 4 },
  dueBox: { backgroundColor: "#1c1a24", color: "#ffffff", fontWeight: 700, paddingVertical: 3, paddingHorizontal: 14, minWidth: 80, textAlign: "center" },
  footer: { flexDirection: "row", marginTop: 14, gap: 24 },
  footLeft: { flex: 1 },
  para: { marginBottom: 10 },
  signBox: { width: 200, height: 46, borderWidth: 1, borderStyle: "dashed", borderColor: "#9c98a6", padding: 8, fontSize: 6.5, letterSpacing: 1, color: "#5d5966" },
  signCaption: { width: 200, textAlign: "center", fontSize: 7.5, fontStyle: "italic", color: "#5d5966", marginTop: 6 },
});

export function QuotePdf({ q }: { q: QuotePdfData }) {
  const t = quoteTotals(q.items, q.payment_terms);
  const split = q.payment_terms === "split_50_50";
  const contact = [q.company.email, q.company.phone, "Facebook: Alipato"].filter(Boolean).join(" / ");
  const monthlyNote = t.monthly > 0 ? ` Monthly retainer is ${formatPeso(t.monthly)}/month.` : "";
  const terms = split
    ? `50% (${formatPeso(t.dueNow)}) of the project fee is due upon approval, prior to project kickoff; the remaining 50% (${formatPeso(t.final)}) is due upon deployment.${monthlyNote}`
    : `100% of the ${formatPeso(t.oneTime)} ${t.monthly > 0 ? "setup fee" : "project fee"} is due upon approval, prior to project kickoff.${monthlyNote}`;

  return (
    <Document title={`${q.number} · ${q.client_name}`} author={q.company.name}>
      <Page size="A4" style={s.page}>
        <View style={s.header}>
          <View>
            {/* eslint-disable-next-line jsx-a11y/alt-text -- react-pdf Image has no alt */}
            <Image src={logoImage()} style={s.logo} />
            <Text style={s.tagline}>DIGITAL GROWTH & IT SOLUTIONS · IGNITING YOUR LOCAL BUSINESS.</Text>
          </View>
          <Text style={s.docTitle}>QUOTATION</Text>
        </View>

        <View style={s.meta}>
          <Text>Quotation No.: {q.number}</Text>
          <Text>Date: {usDate(q.quote_date)}</Text>
          {q.valid_until && <Text>Valid Until: {usDate(q.valid_until)}</Text>}
        </View>

        <View style={s.client}>
          <Text style={s.bold}>{q.client_name}</Text>
          <Text>Attn: {q.attn}</Text>
        </View>

        {q.project_description && (
          <View style={s.descRow}>
            <Text style={s.descLabel}>Project Description</Text>
            <Text style={s.descText}>{q.project_description}</Text>
          </View>
        )}

        <View style={s.table}>
          <View style={s.th}>
            <Text style={s.cDesc}>Description</Text>
            <Text style={s.cQty}>Qty</Text>
            <Text style={s.cPrice}>Price</Text>
            <Text style={s.cTotal}>Total</Text>
          </View>
          {q.items.map((it, i) => {
            const monthly = it.billing === "monthly";
            return (
              <View key={i} style={s.tr} wrap={false}>
                <View style={s.cDesc}>
                  <Text style={s.itemTitle}>{it.title}</Text>
                  {it.subtitle ? <Text style={s.itemSub}>{it.subtitle.toUpperCase()}</Text> : null}
                  {it.bullets.map((b, k) => (
                    <View key={k} style={s.bulletRow}>
                      <Text style={s.bulletDot}>•</Text>
                      <Text style={{ flex: 1 }}>{b}</Text>
                    </View>
                  ))}
                </View>
                <Text style={s.cQty}>{it.qty}</Text>
                <View style={s.cPrice}>
                  <Text>{formatPeso(it.unit_price)}</Text>
                  <Text style={s.small}>{monthly ? "per month" : "one-time"}</Text>
                </View>
                <View style={s.cTotal}>
                  <Text>{formatPeso(it.qty * it.unit_price)}</Text>
                  {monthly && <Text style={s.small}>/month</Text>}
                </View>
              </View>
            );
          })}
          <View style={s.tableEnd} />
        </View>

        <View style={s.totals} wrap={false}>
          <TotalRow
            label={split ? "Total Project Fee" : t.monthly > 0 ? "Setup Fee" : "Project Fee"}
            value={formatPeso(t.oneTime)}
          />
          {t.monthly > 0 && <TotalRow label="Monthly Retainer" value={`${formatPeso(t.monthly)}/month`} />}
          <View style={s.dueRow}>
            <Text style={[s.bold, { paddingVertical: 3, paddingHorizontal: 2 }]}>
              {split ? "Initial 50% Due Upon Approval" : "Total Due Upon Approval"}
            </Text>
            <Text style={s.dueBox}>{formatPeso(t.dueNow)}</Text>
          </View>
          {split && <TotalRow label="Final 50% Upon Deployment" value={formatPeso(t.final)} />}
        </View>

        <View style={s.footer} wrap={false}>
          <View style={s.footLeft}>
            <Text style={s.para}><Text style={s.bold}>Payment terms: </Text>{terms}</Text>
            <Text style={[s.para, { fontStyle: "italic" }]}>
              If you have any questions concerning this quotation, please contact{" "}
              <Text style={s.bold}>Alipato Digital Growth</Text> at {contact}.
            </Text>
            <Text style={s.bold}>Thank you for your business!</Text>
          </View>
          <View>
            <Text style={s.signBox}>SIGN HERE ELECTRONICALLY</Text>
            <Text style={s.signCaption}>E-signature · printed name · date & time</Text>
          </View>
        </View>
      </Page>
    </Document>
  );
}

function TotalRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={s.totalRow}>
      <Text style={s.bold}>{label}</Text>
      <Text>{value}</Text>
    </View>
  );
}
