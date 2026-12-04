import { Document, Image, Page, StyleSheet, Text, View, type Styles } from "@react-pdf/renderer";
import { boldRuns, type Section } from "../agreement-template";
import { formatPeso } from "../format";
import { logoImage } from "./fonts";

export type AgreementPdfData = {
  title: string;
  client_name: string;
  client_rep_name: string | null;
  client_rep_position: string | null;
  alipato_rep_name: string | null;
  alipato_rep_position: string | null;
  agreement_date: string;
  quote_date: string | null;
  total_project_fee: number;
  monthly_retainer: number;
  payment_terms: string;
  sections: Section[];
  website: string;
  signed: boolean;
};

const longDate = (d: string) =>
  new Date(`${d}T00:00:00Z`).toLocaleDateString("en-US", { month: "long", day: "2-digit", year: "numeric", timeZone: "UTC" });

const s = StyleSheet.create({
  page: { fontFamily: "Inter", fontSize: 8.1, color: "#1c1a24", paddingTop: 24, paddingBottom: 36, paddingHorizontal: 40, lineHeight: 1.32 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", borderBottomWidth: 1.5, borderBottomColor: "#1c1a24", paddingBottom: 8 },
  logo: { width: 112 },
  tag: { fontSize: 7, color: "#5d5966", marginTop: 2 },
  site: { fontSize: 8, color: "#5d5966", marginTop: 6 },
  h1: { fontSize: 15, fontWeight: 700, marginTop: 10, lineHeight: 1.25 },
  h2: { fontSize: 9.5, fontWeight: 700, marginTop: 2, lineHeight: 1.25 },
  box: { borderWidth: 0.75, borderColor: "#1c1a24", marginTop: 8, paddingHorizontal: 8, paddingVertical: 4 },
  boxRow: { flexDirection: "row", paddingVertical: 2.5, borderBottomWidth: 0.5, borderBottomColor: "#9c98a6" },
  boxCell: { flex: 1, flexDirection: "row" },
  label: { fontWeight: 700, marginRight: 4 },
  under: { textDecoration: "underline" },
  section: { marginTop: 6 },
  sectionHead: { flexDirection: "row", alignItems: "center", marginBottom: 2 },
  bar: { width: 2.5, height: 10, backgroundColor: "#1c1a24", marginRight: 5 },
  sectionTitle: { fontSize: 9, fontWeight: 700 },
  para: { marginBottom: 1.5 },
  approval: { marginTop: 8, borderWidth: 0.75, borderColor: "#1c1a24", borderLeftWidth: 3, padding: 7 },
  sigs: { flexDirection: "row", gap: 24, marginTop: 10 },
  sigCol: { flex: 1 },
  sigHead: { fontWeight: 700, fontSize: 8.1, marginBottom: 16 },
  sigLine: { borderTopWidth: 0.75, borderTopColor: "#1c1a24", paddingTop: 2, fontSize: 7.5, color: "#5d5966" },
  sigRow: { flexDirection: "row", borderBottomWidth: 0.75, borderBottomColor: "#1c1a24", paddingVertical: 3 },
  footer: { position: "absolute", bottom: 14, left: 40, right: 40, flexDirection: "row", justifyContent: "space-between", fontSize: 7, color: "#5d5966", borderTopWidth: 0.5, borderTopColor: "#9c98a6", paddingTop: 4 },
});

function Rich({ text, style }: { text: string; style?: Styles[string] }) {
  return (
    <Text style={style}>
      {boldRuns(text).map((r, i) => (r.bold ? <Text key={i} style={{ fontWeight: 700 }}>{r.text}</Text> : r.text))}
    </Text>
  );
}

export function AgreementPdf({ a }: { a: AgreementPdfData }) {
  const split = a.payment_terms === "split_50_50";
  const half = Math.round(a.total_project_fee * 50) / 100;
  const firstPayment = split ? half : a.total_project_fee;
  const sigDate = a.signed ? longDate(a.agreement_date) : "";

  return (
    <Document title={`${a.client_name} · Service Agreement`} author="Alipato">
      <Page size="A4" style={s.page}>
        <View style={s.header}>
          <View>
            {/* eslint-disable-next-line jsx-a11y/alt-text -- react-pdf Image has no alt */}
            <Image src={logoImage()} style={s.logo} />
            <Text style={s.tag}>Digital Growth & IT Solutions</Text>
          </View>
          <Text style={s.site}>{a.website}</Text>
        </View>

        <Text style={s.h1}>Custom Website Development & Service Agreement</Text>
        <Text style={s.h2}>{a.title}</Text>

        <View style={s.box}>
          <View style={s.boxRow}><Text style={s.label}>Client / Company</Text><Text style={s.under}>{a.client_name}</Text></View>
          <View style={s.boxRow}><Text style={s.label}>Contact Representative</Text><Text style={s.under}>{a.client_rep_name ?? ""}</Text></View>
          <View style={s.boxRow}>
            <View style={s.boxCell}><Text style={s.label}>Agreement Date</Text><Text style={s.under}>{longDate(a.agreement_date)}</Text></View>
            <View style={s.boxCell}><Text style={s.label}>Quotation Date</Text><Text>{a.quote_date ? longDate(a.quote_date) : "—"}</Text></View>
          </View>
          <View style={[s.boxRow, split ? {} : { borderBottomWidth: 0 }]}>
            <View style={s.boxCell}><Text style={s.label}>Total Project Fee</Text><Text>{formatPeso(a.total_project_fee)}</Text></View>
            <View style={s.boxCell}><Text style={s.label}>Monthly Retainer</Text><Text>{a.monthly_retainer > 0 ? `${formatPeso(a.monthly_retainer)}/month` : "None"}</Text></View>
          </View>
          {split && (
            <View style={[s.boxRow, { borderBottomWidth: 0 }]}>
              <View style={s.boxCell}><Text style={s.label}>Initial 50%</Text><Text>{formatPeso(half)}</Text></View>
              <View style={s.boxCell}><Text style={s.label}>Final 50%</Text><Text>{formatPeso(a.total_project_fee - half)}</Text></View>
            </View>
          )}
        </View>

        {a.sections.map((sec, i) => (
          <View key={i} style={s.section} wrap={false}>
            <View style={s.sectionHead}>
              <View style={s.bar} />
              <Text style={s.sectionTitle}>{String(i + 1).padStart(2, "0")} / {sec.heading}</Text>
            </View>
            {sec.body.split("\n").filter(Boolean).map((p, k) => <Rich key={k} text={p} style={s.para} />)}
          </View>
        ))}

        <View style={s.approval} wrap={false}>
          <Text style={{ fontWeight: 700, fontSize: 9.2, marginBottom: 2 }}>Fast Digital Approval</Text>
          <Text>
            By signing below or replying &ldquo;AGREED&rdquo; via email or Messenger after receiving this agreement, an authorized representative
            confirms acceptance of these terms, subject to applicable law. Project work starts upon receipt of the {formatPeso(firstPayment)}{" "}
            {split ? "down payment" : "payment"}.
          </Text>
        </View>

        <View style={s.sigs} wrap={false}>
          {[
            { head: "CLIENT / AUTHORIZED REPRESENTATIVE", name: a.client_rep_name, pos: a.client_rep_position },
            { head: "ALIPATO REPRESENTATIVE", name: a.alipato_rep_name, pos: a.alipato_rep_position },
          ].map((p) => (
            <View key={p.head} style={s.sigCol}>
              <Text style={s.sigHead}>{p.head}</Text>
              <Text style={s.sigLine}>Signature</Text>
              <View style={s.sigRow}><Text style={s.label}>Printed Name</Text><Text style={s.under}>{p.name ?? ""}</Text></View>
              <View style={s.sigRow}><Text style={s.label}>Position</Text><Text style={s.under}>{p.pos ?? ""}</Text></View>
              <View style={s.sigRow}><Text style={s.label}>Date</Text><Text style={s.under}>{sigDate}</Text></View>
            </View>
          ))}
        </View>

        <View style={s.footer} fixed>
          <Text>ALIPATO / SERVICE AGREEMENT</Text>
          <Text render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`} />
        </View>
      </Page>
    </Document>
  );
}
