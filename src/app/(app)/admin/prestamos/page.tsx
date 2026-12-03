import { Button, Card, Empty, Label, Notice, PageTitle, Pill } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { dateLabel, dateTimeLabel, money } from "@/lib/format";
import { LOAN_ACTION, LOAN_STATUS } from "@/lib/labels";
import { payInstallment } from "./actions";
import { DecideForm } from "./decide";

export const metadata = { title: "Préstamos" };

export default async function AdminLoansPage({ searchParams }: { searchParams: Promise<{ ok?: string }> }) {
  const { ok } = await searchParams;
  const { supabase } = await requireAdmin();
  const [{ data: loans }, { data: ov }, { data: rate }] = await Promise.all([
    supabase.from("loans").select("*, member:member_id(full_name), loan_installments(*), loan_events(*)").order("created_at", { ascending: false }),
    supabase.rpc("fund_overview").single<{ cash: number }>(),
    supabase.rpc("loan_monthly_rate"),
  ]);
  const list = loans ?? [];
  const requests = list.filter((l) => l.status === "solicitado" || l.status === "devuelto");
  const active = list.filter((l) => l.status === "aprobado");
  const history = list.filter((l) => !["solicitado", "devuelto", "aprobado"].includes(l.status));

  return (
    <>
      <PageTitle>Préstamos</PageTitle>
      {ok && <Notice>{ok}</Notice>}
      <p className="text-sm text-muted">Disponible en cuenta: <span className="num money text-ink">{money(ov?.cash)}</span> · Tasa vigente: {Number(rate ?? 0).toFixed(2).replace(".", ",")}% mensual (usura − 5 puntos)</p>
      <div className="grid gap-4 lg:grid-cols-2 items-start">
        <div className="flex flex-col gap-4">
          <h2 className="font-display font-bold">Solicitudes</h2>
          {requests.length === 0 && <Card><Empty>No hay solicitudes pendientes.</Empty></Card>}
          {requests.map((l) => {
            const st = LOAN_STATUS[l.status as keyof typeof LOAN_STATUS];
            const events = [...(l.loan_events ?? [])].sort((a, b) => a.created_at.localeCompare(b.created_at));
            return (
              <Card key={l.id}>
                <div className="flex items-center justify-between"><b>{l.member?.full_name}</b><Pill tone={st.tone}>{st.label}</Pill></div>
                <div className="text-sm">Pidió {money(l.requested_amount)} a {l.requested_installments} cuotas</div>
                {events.map((e) => e.message && <div key={e.id} className="text-sm rounded-lg bg-soft px-3 py-2"><div className="text-xs text-muted">{LOAN_ACTION[e.action]} · {dateTimeLabel(e.created_at)}</div>{e.message}</div>)}
                {l.status === "solicitado" ? <DecideForm loan={{ id: l.id, amount: Number(l.amount), installments: l.installments, monthly_rate: Number(l.monthly_rate) }} />
                  : <div className="text-sm text-muted">Esperando que el socio acepte {money(l.amount)} a {l.installments} cuotas.</div>}
              </Card>
            );
          })}
        </div>
        <div className="flex flex-col gap-4">
          <h2 className="font-display font-bold">Activos</h2>
          {active.length === 0 && <Card><Empty>No hay préstamos activos.</Empty></Card>}
          {active.map((l) => {
            const inst = [...(l.loan_installments ?? [])].sort((a, b) => a.n - b.n);
            const today = new Date().toISOString().slice(0, 10);
            return (
              <Card key={l.id}>
                <div className="flex items-center justify-between"><b>{l.member?.full_name}</b><span className="num">{money(l.amount)}</span></div>
                <div className="text-xs text-muted">{l.installments} cuotas · {Number(l.monthly_rate).toFixed(2).replace(".", ",")}% mes · desde {dateLabel(l.disbursed_on)}</div>
                <div className="overflow-x-auto"><table className="w-full text-sm">
                  <tbody>{inst.map((i) => (
                    <tr key={i.n} className="border-t border-soft">
                      <td className="py-1.5">{i.n}</td><td>{dateLabel(i.due_on)}</td><td className="num text-right">{money(i.payment)}</td>
                      <td className="text-right">{i.paid_on ? <Pill tone="ok">Pagada</Pill> : (
                        <form action={payInstallment} className="inline"><input type="hidden" name="loan" value={l.id} /><input type="hidden" name="n" value={i.n} />
                          <Button variant={i.due_on < today ? "danger" : "outline"} className="!px-2 !py-1 text-xs">{i.due_on < today ? "Atrasada · registrar pago" : "Registrar pago"}</Button></form>)}</td>
                    </tr>))}</tbody></table></div>
              </Card>
            );
          })}
          {history.length > 0 && <Card><Label>Historial</Label>{history.map((l) => (
            <div key={l.id} className="flex justify-between text-sm py-1"><span>{l.member?.full_name} · {money(l.amount)}</span><Pill tone={LOAN_STATUS[l.status as keyof typeof LOAN_STATUS].tone}>{LOAN_STATUS[l.status as keyof typeof LOAN_STATUS].label}</Pill></div>))}</Card>}
        </div>
      </div>
    </>
  );
}
