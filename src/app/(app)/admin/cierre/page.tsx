import { revalidatePath } from "next/cache";
import { Button, Card, Label, PageTitle, Pill, Row } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { dateTimeLabel, firstOfMonth, money, monthLabel, todayBogota } from "@/lib/format";

export const metadata = { title: "Cierre de mes" };

async function closeMonth(fd: FormData) {
  "use server";
  const { supabase } = await requireAdmin();
  await supabase.rpc("close_month", { p_month: String(fd.get("month")) });
  revalidatePath("/admin/cierre");
}

type Summary = { investment_returns: number; loan_interest: number; raffle_profit: number; costs: number; net_profit: number; platform_bonus: number };

export default async function ClosingPage({ searchParams }: { searchParams: Promise<{ mes?: string }> }) {
  const { mes } = await searchParams;
  const { supabase } = await requireAdmin();
  const month = mes && /^\d{4}-\d{2}$/.test(mes) ? `${mes}-01` : firstOfMonth(todayBogota());
  const next = new Date(Date.UTC(+month.slice(0, 4), +month.slice(5, 7), 1)).toISOString().slice(0, 10);
  const [{ data: s }, { data: closings }, pending, { data: lateInst }, { data: raffles }, { data: settings }] = await Promise.all([
    supabase.rpc("month_summary", { p_month: month }).single<Summary>(),
    supabase.from("month_closings").select("*").order("month", { ascending: false }),
    supabase.from("contributions").select("id", { count: "exact", head: true }).eq("status", "pendiente").lt("period", next),
    supabase.from("loan_installments").select("loan_id").is("paid_on", null).lt("due_on", next),
    supabase.from("raffles").select("status").gte("draw_date", month).lt("draw_date", next),
    supabase.from("settings").select("platform_bonus_pct").single(),
  ]);
  const closed = (closings ?? []).find((c) => c.month === month);
  const openRaffles = (raffles ?? []).filter((r) => r.status === "abierta").length;
  const bonusPct = Number(settings?.platform_bonus_pct ?? 3);

  return (
    <>
      <PageTitle action={<form className="flex gap-2"><input type="month" name="mes" defaultValue={month.slice(0, 7)} className="rounded-lg border border-line px-2 py-1 text-sm bg-surface" /><Button variant="outline" className="!py-1">Ver</Button></form>}>
        Cierre de <span className="capitalize">{monthLabel(month)}</span>
      </PageTitle>
      <div className="grid gap-4 lg:grid-cols-2 items-start">
        <Card>
          <Label>Ganancia neta del mes (cláusula novena)</Label>
          <Row><span>Rendimientos de inversiones</span><span className="num text-ok">{money(s?.investment_returns)}</span></Row>
          <Row><span>Intereses recibidos de préstamos</span><span className="num text-ok">{money(s?.loan_interest)}</span></Row>
          <Row><span>Utilidad de rifas (recaudo − premio)</span><span className="num text-ok">{money(s?.raffle_profit)}</span></Row>
          <Row><span>Costos, comisiones, impuestos y pérdidas</span><span className="num text-bad">−{money(s?.costs)}</span></Row>
          <Row className="font-semibold"><span>Ganancia neta</span><span className="num">{money(s?.net_profit)}</span></Row>
          <Row><span>Bonificación plataforma ({bonusPct}%)</span><span className="num">{money(s?.platform_bonus)}</span></Row>
          <p className="text-xs text-muted">No incluye aportes ni capital devuelto de préstamos. Si la ganancia es cero o negativa no hay bonificación, y las pérdidas no se descuentan de meses siguientes.</p>
          <p className="text-xs text-muted">Reparto: rendimientos e intereses según el saldo de cada socio; utilidad de rifas en partes iguales.</p>
        </Card>
        <Card tone={closed ? "brand" : undefined}>
          {closed ? (
            <>
              <Label>Mes cerrado</Label>
              <p className="text-sm">Cerrado el {dateTimeLabel(closed.closed_at)}. Ganancia neta {money(closed.net_profit)}, bonificación {money(closed.platform_bonus)}.</p>
              <p className="text-sm text-muted">Los extractos de este mes ya quedan fijos. No se pueden registrar más movimientos con fecha de este mes.</p>
            </>
          ) : (
            <>
              <Label>Antes de cerrar</Label>
              <Row><span>Aportes por validar</span><Pill tone={pending.count ? "warn" : "ok"}>{pending.count ?? 0}</Pill></Row>
              <Row><span>Rifas sin resultado</span><Pill tone={openRaffles ? "warn" : "ok"}>{openRaffles}</Pill></Row>
              <Row><span>Cuotas de préstamo vencidas sin pagar</span><Pill tone={lateInst?.length ? "bad" : "ok"}>{lateInst?.length ?? 0}</Pill></Row>
              <form action={closeMonth}><input type="hidden" name="month" value={month} /><Button className="w-full">Cerrar mes</Button></form>
              <p className="text-xs text-muted">Al cerrar, el mes queda bloqueado y el reporte sirve para liquidar la bonificación.</p>
            </>
          )}
        </Card>
      </div>
      <Card>
        <Label>Cierres anteriores</Label>
        {(closings ?? []).map((c) => <Row key={c.month}><span className="capitalize">{monthLabel(c.month)}</span><span className="text-sm">neta <span className="num">{money(c.net_profit)}</span> · bonificación <span className="num">{money(c.platform_bonus)}</span></span></Row>)}
        {(closings ?? []).length === 0 && <p className="text-sm text-muted">Aún no hay meses cerrados.</p>}
      </Card>
    </>
  );
}
