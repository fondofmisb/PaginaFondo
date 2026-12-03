import { Card, Empty, Label, PageTitle, Row } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { dateLabel, signedMoney } from "@/lib/format";
import { signedUrls } from "@/lib/storage";
import { FundTxForm } from "./form";

export const metadata = { title: "Movimientos del fondo" };
const DIST: Record<string, string> = { saldo: "según saldo", iguales: "partes iguales", socio: "un socio", ninguno: "sin reparto" };

export default async function FundTxPage() {
  const { supabase } = await requireAdmin();
  const [{ data: txs }, { data: balances }] = await Promise.all([
    supabase.from("fund_transactions").select("*").order("occurred_on", { ascending: false }).order("created_at", { ascending: false }).limit(60),
    supabase.from("member_balances").select("member_id, full_name, balance"),
  ]);
  const { data: active } = await supabase.from("profiles").select("id").eq("active", true).eq("is_member", true);
  const activeIds = new Set((active ?? []).map((a) => a.id));
  const members = (balances ?? []).filter((b) => activeIds.has(b.member_id)).map((b) => ({ id: b.member_id, full_name: b.full_name, balance: Number(b.balance) }));
  const urls = await signedUrls(supabase, "soportes", (txs ?? []).map((t) => t.support_path));
  return (
    <>
      <PageTitle>Movimientos del fondo</PageTitle>
      <div className="grid gap-4 lg:grid-cols-[1fr_1.2fr] items-start">
        <Card><Label>Registrar movimiento</Label><FundTxForm members={members} /></Card>
        <Card>
          <Label>Últimos movimientos</Label>
          {(txs ?? []).length === 0 ? <Empty>Sin movimientos todavía.</Empty> : (txs ?? []).map((t) => (
            <Row key={t.id}>
              <div className="min-w-0"><div>{t.description}</div>
                <div className="text-xs text-muted">{dateLabel(t.occurred_on)} · {DIST[t.distribution]}
                  {t.support_path && urls[t.support_path] && <> · <a href={urls[t.support_path]} target="_blank" rel="noopener" className="text-brand">soporte</a></>}</div></div>
              <span className={`num money whitespace-nowrap ${Number(t.amount) >= 0 ? "text-ok" : "text-bad"}`}>{signedMoney(t.amount)}</span>
            </Row>
          ))}
        </Card>
      </div>
    </>
  );
}
