import { Document, Image, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { logoImage } from "./fonts";

type Row = { label: string; value: number };
export type ReportPdfData = {
  client: string;
  domain: string;
  monthLabel: string;
  prevLabel: string;
  stats: { visitors: number; pageviews: number; actions: number; daily: { day: string; visitors: number; actions: number }[]; pages: Row[]; referrers: Row[]; devices: Row[]; labels: Row[] };
  prev: { visitors: number; pageviews: number; actions: number };
  company: { name: string; email: string | null; phone: string | null };
};

const INK = "#1c1a24";
const MUTED = "#5d5966";
const LINE = "#e4e0da";
const BLUE = "#257de0";
const FLAME = "#e0157f";

const s = StyleSheet.create({
  page: { fontFamily: "Inter", fontSize: 9.5, color: INK, paddingTop: 30, paddingBottom: 40, paddingHorizontal: 44, lineHeight: 1.4 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  logo: { width: 150 },
  tagline: { fontSize: 6.5, letterSpacing: 1.1, color: MUTED, marginTop: 4, width: 190 },
  docTitle: { fontSize: 15, fontWeight: 300, letterSpacing: 1, textAlign: "right", marginTop: 6, lineHeight: 1.25 },
  docSub: { fontSize: 9, color: MUTED, textAlign: "right", marginTop: 4 },
  client: { marginTop: 22, fontSize: 13, fontWeight: 700 },
  domain: { color: MUTED, marginTop: 2 },
  summary: { marginTop: 12, fontSize: 10.5, lineHeight: 1.5 },
  kpis: { flexDirection: "row", gap: 10, marginTop: 16 },
  kpi: { flex: 1, borderWidth: 1, borderColor: LINE, borderRadius: 6, padding: 10 },
  kpiLabel: { fontSize: 7, letterSpacing: 1, color: MUTED, fontWeight: 600 },
  kpiValue: { fontSize: 18, fontWeight: 700, marginTop: 5, lineHeight: 1.2 },
  kpiHint: { fontSize: 7.5, color: MUTED, marginTop: 3, lineHeight: 1.3 },
  h2: { fontSize: 10.5, fontWeight: 700, marginTop: 18, marginBottom: 8 },
  chart: { height: 90, flexDirection: "row", alignItems: "flex-end", gap: 1.5, borderBottomWidth: 1, borderBottomColor: INK },
  axis: { flexDirection: "row", justifyContent: "space-between", marginTop: 3, fontSize: 7, color: MUTED },
  cols: { flexDirection: "row", gap: 22 },
  col: { flex: 1 },
  row: { flexDirection: "row", alignItems: "center", paddingVertical: 3.5, borderBottomWidth: 0.5, borderBottomColor: LINE },
  rowLabel: { width: 110, paddingRight: 6 },
  barTrack: { flex: 1, height: 6, marginRight: 6 },
  rowValue: { width: 34, textAlign: "right", fontWeight: 600 },
  empty: { color: MUTED, fontStyle: "italic" },
  note: { marginTop: 18, fontSize: 7.5, color: MUTED, lineHeight: 1.45 },
  footer: { position: "absolute", bottom: 20, left: 44, right: 44, flexDirection: "row", justifyContent: "space-between", fontSize: 7, color: MUTED },
});

const n = (v: number) => v.toLocaleString("en-PH");
function change(now: number, before: number, prevLabel: string) {
  if (!before) return now ? `new vs ${prevLabel}` : `same as ${prevLabel}`;
  const pct = Math.round(((now - before) / before) * 100);
  return `${pct >= 0 ? "+" : "−"}${Math.abs(pct)}% vs ${prevLabel}`;
}

function Bars({ rows, color, empty }: { rows: Row[]; color: string; empty: string }) {
  const max = Math.max(0, ...rows.map((r) => r.value));
  if (!rows.length || !max) return <Text style={s.empty}>{empty}</Text>;
  return (
    <View>
      {rows.slice(0, 8).map((r) => (
        <View key={r.label} style={s.row} wrap={false}>
          <Text style={s.rowLabel}>{r.label.length > 34 ? `${r.label.slice(0, 33)}…` : r.label}</Text>
          <View style={s.barTrack}><View style={{ width: `${Math.max(2, (r.value / max) * 100)}%`, height: 6, backgroundColor: color, borderRadius: 1 }} /></View>
          <Text style={s.rowValue}>{n(r.value)}</Text>
        </View>
      ))}
    </View>
  );
}

export function ReportPdf({ r }: { r: ReportPdfData }) {
  const st = r.stats;
  const max = Math.max(1, ...st.daily.map((d) => d.visitors));
  const rate = st.visitors ? `${((st.actions / st.visitors) * 100).toFixed(1)}%` : "—";
  const lower = (t: string) => (/^(Messenger|WhatsApp|Viber)/.test(t) ? t : t.toLowerCase());
  const top = st.labels.slice(0, 3).map((l) => `${n(l.value)} ${lower(l.label)}`);
  const summary = st.visitors
    ? `${n(st.visitors)} ${st.visitors === 1 ? "person" : "people"} visited your website in ${r.monthLabel}` +
      (st.actions ? `, and visitors reached out ${n(st.actions)} ${st.actions === 1 ? "time" : "times"}${top.length ? ` (${top.join(", ")})` : ""}.` : ".")
    : `No visits were recorded in ${r.monthLabel}.`;
  const first = st.daily[0]?.day;
  const last = st.daily.at(-1)?.day;
  const dayLabel = (d?: string) => (d ? new Date(`${d}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" }) : "");
  const contact = [r.company.email, r.company.phone].filter(Boolean).join(" · ");

  return (
    <Document title={`${r.client} · Website report · ${r.monthLabel}`} author={r.company.name}>
      <Page size="A4" style={s.page}>
        <View style={s.header}>
          <View>
            {/* eslint-disable-next-line jsx-a11y/alt-text -- react-pdf Image has no alt */}
            <Image src={logoImage()} style={s.logo} />
            <Text style={s.tagline}>DIGITAL GROWTH & IT SOLUTIONS · IGNITING YOUR LOCAL BUSINESS.</Text>
          </View>
          <View>
            <Text style={s.docTitle}>WEBSITE TRAFFIC &{"\n"}INQUIRY REPORT</Text>
            <Text style={s.docSub}>{r.monthLabel}</Text>
          </View>
        </View>

        <Text style={s.client}>{r.client}</Text>
        <Text style={s.domain}>{r.domain}</Text>
        <Text style={s.summary}>{summary}</Text>

        <View style={s.kpis}>
          {[
            ["VISITORS", n(st.visitors), change(st.visitors, r.prev.visitors, r.prevLabel)],
            ["PAGE VIEWS", n(st.pageviews), change(st.pageviews, r.prev.pageviews, r.prevLabel)],
            ["INQUIRIES", n(st.actions), change(st.actions, r.prev.actions, r.prevLabel)],
            ["INQUIRY RATE", rate, "inquiries per visitor"],
          ].map(([label, value, hint], i) => (
            <View key={label} style={[s.kpi, i === 2 ? { borderColor: FLAME } : {}]}>
              <Text style={s.kpiLabel}>{label}</Text>
              <Text style={[s.kpiValue, i === 2 ? { color: FLAME } : {}]}>{value}</Text>
              <Text style={s.kpiHint}>{hint}</Text>
            </View>
          ))}
        </View>

        <Text style={s.h2}>Visitors per day</Text>
        <View style={s.chart}>
          {st.daily.map((d) => (
            <View key={d.day} style={{ flex: 1, height: `${d.visitors ? Math.max(3, (d.visitors / max) * 100) : 0}%`, backgroundColor: BLUE, borderTopLeftRadius: 1.5, borderTopRightRadius: 1.5 }} />
          ))}
        </View>
        <View style={s.axis}>
          <Text>{dayLabel(first)}</Text>
          <Text>Busiest day: {n(max === 1 && !st.visitors ? 0 : max)} visitors</Text>
          <Text>{dayLabel(last)}</Text>
        </View>

        <View style={s.cols}>
          <View style={s.col}>
            <Text style={s.h2}>How visitors contacted you</Text>
            <Bars rows={st.labels} color={FLAME} empty="No calls, chats or form sends this month." />
          </View>
          <View style={s.col}>
            <Text style={s.h2}>Where visitors came from</Text>
            <Bars rows={st.referrers} color={BLUE} empty="No visits this month." />
          </View>
        </View>
        <View style={s.cols}>
          <View style={s.col}>
            <Text style={s.h2}>Most viewed pages</Text>
            <Bars rows={st.pages} color={BLUE} empty="No visits this month." />
          </View>
          <View style={s.col}>
            <Text style={s.h2}>Devices</Text>
            <Bars rows={st.devices} color={BLUE} empty="No visits this month." />
          </View>
        </View>

        <Text style={s.note}>
          How this is counted: a visitor is one person on one day, counted without cookies or personal data. Inquiries are taps on
          your phone number, email, Messenger, WhatsApp or Viber links, map directions, and form sends. “Direct” means the visitor
          typed your address or came from an app that does not share its source.
        </Text>

        <View style={s.footer} fixed>
          <Text>Prepared by {r.company.name}</Text>
          <Text>{contact}</Text>
        </View>
      </Page>
    </Document>
  );
}
