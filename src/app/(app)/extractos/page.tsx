import { Card, Empty, Label, PageTitle, Row } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { monthLabel } from "@/lib/format";

export const metadata = { title: "Extractos" };

export default async function StatementsPage() {
  const { supabase, profile } = await requireUser();
  const { data } = await supabase.from("movements").select("occurred_on").eq("member_id", profile.id).order("occurred_on", { ascending: false });
  const months = [...new Set((data ?? []).map((r) => r.occurred_on.slice(0, 7)))];
  return (
    <>
      <PageTitle>Extractos</PageTitle>
      <Card>
        <Label>Extractos mensuales en PDF</Label>
        {months.length === 0 ? <Empty>Tu primer extracto aparecerá cuando tengas movimientos.</Empty> : months.map((m) => (
          <Row key={m}>
            <span className="capitalize">{monthLabel(m + "-01")}</span>
            <a href={`/api/extracto?mes=${m}`} target="_blank" className="text-sm font-semibold text-brand border-[1.5px] border-brand rounded-lg px-3 py-1">Descargar PDF</a>
          </Row>
        ))}
      </Card>
    </>
  );
}
