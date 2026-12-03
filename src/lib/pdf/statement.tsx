import { Document, Page, StyleSheet, Text, View, Svg, Rect, Circle } from "@react-pdf/renderer";
import { dateLabel, money, monthLabel, signedMoney } from "@/lib/format";
import { MOVEMENT_KIND } from "@/lib/labels";

const s = StyleSheet.create({
  page: { padding: 40, fontSize: 10, fontFamily: "Helvetica", color: "#18221F" },
  head: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 20 },
  brand: { flexDirection: "row", alignItems: "center", gap: 8 },
  title: { fontSize: 16, fontFamily: "Helvetica-Bold" },
  muted: { color: "#5E6B67" },
  boxes: { flexDirection: "row", gap: 8, marginBottom: 16 },
  box: { flex: 1, borderWidth: 1, borderColor: "#D5DCD9", borderRadius: 6, padding: 8 },
  boxHl: { flex: 1, borderWidth: 1, borderColor: "#0F6B57", backgroundColor: "#DCEFE9", borderRadius: 6, padding: 8 },
  label: { fontSize: 7, color: "#5E6B67", textTransform: "uppercase", marginBottom: 3 },
  big: { fontSize: 13, fontFamily: "Helvetica-Bold" },
  row: { flexDirection: "row", borderBottomWidth: 0.5, borderBottomColor: "#E8EDEB", paddingVertical: 5 },
  th: { flexDirection: "row", borderBottomWidth: 1, borderBottomColor: "#D5DCD9", paddingBottom: 4, fontSize: 8, color: "#5E6B67" },
  c1: { width: 70 }, c2: { flex: 1 }, c3: { width: 90 }, c4: { width: 80, textAlign: "right" },
  foot: { position: "absolute", bottom: 30, left: 40, right: 40, fontSize: 7, color: "#5E6B67", borderTopWidth: 0.5, borderTopColor: "#D5DCD9", paddingTop: 6 },
});

export type StatementData = {
  member: { full_name: string; cedula: string | null };
  month: string;
  opening: number;
  movements: { occurred_on: string; kind: string; description: string; amount: number }[];
  loans: { amount: number; outstanding: number; next_due: string | null }[];
  fundTotal: number;
};

export function Statement({ d }: { d: StatementData }) {
  const sum = (k: string[]) => d.movements.filter((m) => k.includes(m.kind)).reduce((a, m) => a + Number(m.amount), 0);
  const closing = d.opening + d.movements.reduce((a, m) => a + Number(m.amount), 0);
  const share = d.fundTotal > 0 ? (closing / d.fundTotal) * 100 : 0;
  return (
    <Document title={`Extracto ${monthLabel(d.month)} - ${d.member.full_name}`} author="FMISB">
      <Page size="LETTER" style={s.page}>
        <View style={s.head}>
          <View style={s.brand}>
            <Svg width={28} height={28} viewBox="0 0 64 64">
              <Rect width={64} height={64} rx={16} fill="#0F6B57" />
              <Rect x={14} y={36} width={9} height={14} rx={2} fill="#FFFFFF" />
              <Rect x={27.5} y={28} width={9} height={22} rx={2} fill="#FFFFFF" />
              <Rect x={41} y={20} width={9} height={30} rx={2} fill="#FFFFFF" />
              <Circle cx={45.5} cy={13} r={5} fill="#C8963E" />
            </Svg>
            <View><Text style={s.title}>FMISB</Text><Text style={s.muted}>Fondo Monetario de Inversiones Sánchez Barón</Text></View>
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <Text style={{ fontFamily: "Helvetica-Bold" }}>Extracto de {monthLabel(d.month)}</Text>
            <Text style={s.muted}>{d.member.full_name}{d.member.cedula ? ` · C.C. ${d.member.cedula}` : ""}</Text>
          </View>
        </View>

        <View style={s.boxes}>
          <View style={s.box}><Text style={s.label}>Saldo inicial</Text><Text style={s.big}>{money(d.opening)}</Text></View>
          <View style={s.box}><Text style={s.label}>Aportes</Text><Text style={s.big}>{money(sum(["aporte"]))}</Text></View>
          <View style={s.box}><Text style={s.label}>Ganancias del mes</Text><Text style={s.big}>{signedMoney(sum(["rendimiento", "interes", "rifa", "gasto"]))}</Text></View>
          <View style={s.boxHl}><Text style={s.label}>Saldo final</Text><Text style={s.big}>{money(closing)}</Text></View>
        </View>
        <Text style={[s.muted, { marginBottom: 12 }]}>Tu participación en el fondo: {share.toFixed(2).replace(".", ",")}% de {money(d.fundTotal)}.</Text>

        <Text style={{ fontFamily: "Helvetica-Bold", marginBottom: 6 }}>Movimientos</Text>
        <View style={s.th}><Text style={s.c1}>Fecha</Text><Text style={s.c2}>Descripción</Text><Text style={s.c3}>Tipo</Text><Text style={s.c4}>Valor</Text></View>
        {d.movements.length === 0 && <Text style={[s.muted, { paddingVertical: 6 }]}>Sin movimientos este mes.</Text>}
        {d.movements.map((m, i) => (
          <View key={i} style={s.row}>
            <Text style={s.c1}>{dateLabel(m.occurred_on)}</Text><Text style={s.c2}>{m.description}</Text>
            <Text style={s.c3}>{MOVEMENT_KIND[m.kind]}</Text><Text style={s.c4}>{signedMoney(m.amount)}</Text>
          </View>
        ))}

        {d.loans.length > 0 && (
          <>
            <Text style={{ fontFamily: "Helvetica-Bold", marginTop: 16, marginBottom: 6 }}>Préstamos activos</Text>
            {d.loans.map((l, i) => (
              <View key={i} style={s.row}>
                <Text style={s.c2}>Préstamo de {money(l.amount)}</Text>
                <Text style={s.c3}>Saldo {money(l.outstanding)}</Text>
                <Text style={[s.c4, { width: 120 }]}>{l.next_due ? `Próxima cuota ${dateLabel(l.next_due)}` : ""}</Text>
              </View>
            ))}
          </>
        )}
        <Text style={s.foot}>
          Documento informativo generado por la plataforma del FMISB, fondo familiar de carácter informal. No es un extracto bancario ni certifica rendimientos futuros.
        </Text>
      </Page>
    </Document>
  );
}
