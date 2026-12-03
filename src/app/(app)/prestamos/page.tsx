import { Button, Card, Empty, inputCls, Label, PageTitle, Pill } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { dateLabel, dateTimeLabel, money } from "@/lib/format";
import { LOAN_ACTION as ACTION_LABEL, LOAN_STATUS } from "@/lib/labels";
import { respondLoan } from "./actions";
import { LoanSimulator } from "./simulator";

export const metadata = { title: "Préstamos" };

export default async function LoansPage() {
  const { supabase, profile } = await requireUser();
  const [{ data: loans }, { data: rate }] = await Promise.all([
    supabase.from("loans").select("*, loan_installments(*), loan_events(*)").eq("member_id", profile.id).order("created_at", { ascending: false }),
    supabase.rpc("loan_monthly_rate"),
  ]);
  const list = loans ?? [];

  return (
    <>
      <PageTitle>Préstamos</PageTitle>
      <div className="grid gap-4 lg:grid-cols-2 items-start">
        <div className="flex flex-col gap-4">
          {list.length === 0 && <Card><Empty>No tienes préstamos ni solicitudes.</Empty></Card>}
          {list.map((l) => {
            const st = LOAN_STATUS[l.status as keyof typeof LOAN_STATUS];
            const inst = [...(l.loan_installments ?? [])].sort((a, b) => a.n - b.n);
            const paid = inst.filter((i) => i.paid_on).length;
            const next = inst.find((i) => !i.paid_on);
            const events = [...(l.loan_events ?? [])].sort((a, b) => a.created_at.localeCompare(b.created_at));
            return (
              <Card key={l.id}>
                <div className="flex items-center justify-between gap-2"><Label>Préstamo de {money(l.amount)}</Label><Pill tone={st.tone}>{st.label}</Pill></div>
                <div className="text-sm text-muted">{l.installments} cuotas · {Number(l.monthly_rate).toFixed(2).replace(".", ",")}% mensual
                  {(l.amount !== l.requested_amount || l.installments !== l.requested_installments) && <> · pediste {money(l.requested_amount)} a {l.requested_installments}</>}</div>
                {inst.length > 0 && (
                  <>
                    <div className="h-2 rounded bg-soft overflow-hidden"><div className="h-full bg-brand" style={{ width: `${(paid / inst.length) * 100}%` }} /></div>
                    <div className="text-xs text-muted">{paid} de {inst.length} cuotas pagadas{next && <> · próxima {dateLabel(next.due_on)} por <span className="money">{money(next.payment)}</span></>}</div>
                    <details><summary className="text-sm text-brand cursor-pointer">Plan de pagos</summary>
                      <div className="overflow-x-auto"><table className="w-full text-sm mt-2"><thead className="text-xs text-muted text-left"><tr><th>#</th><th>Fecha</th><th className="text-right">Cuota</th><th className="text-right">Interés</th><th></th></tr></thead>
                        <tbody>{inst.map((i) => (
                          <tr key={i.n} className="border-t border-soft"><td className="py-1.5">{i.n}</td><td>{dateLabel(i.due_on)}</td><td className="num text-right">{money(i.payment)}</td><td className="num text-right">{money(i.interest)}</td>
                            <td className="text-right">{i.paid_on ? <Pill tone="ok">Pagada</Pill> : null}</td></tr>
                        ))}</tbody></table></div>
                    </details>
                  </>
                )}
                <div className="flex flex-col gap-1.5">
                  {events.map((e) => (
                    <div key={e.id} className="text-sm rounded-lg bg-soft px-3 py-2">
                      <div className="text-xs text-muted">{ACTION_LABEL[e.action] ?? e.action} · {e.actor_id === profile.id ? "Tú" : "Administrador"} · {dateTimeLabel(e.created_at)}</div>
                      {e.message && <div>{e.message}</div>}
                    </div>
                  ))}
                </div>
                {l.status === "devuelto" && (
                  <form action={respondLoan} className="flex flex-col gap-2">
                    <input type="hidden" name="loan" value={l.id} />
                    <textarea name="message" rows={2} placeholder="Mensaje (opcional)" className={inputCls} />
                    <div className="grid grid-cols-2 gap-2">
                      <Button name="accept" value="1">Aceptar cambios</Button>
                      <Button name="accept" value="0" variant="outline">Cancelar solicitud</Button>
                    </div>
                  </form>
                )}
              </Card>
            );
          })}
        </div>
        <Card>
          <Label>Simulador y solicitud</Label>
          <LoanSimulator rate={Number(rate ?? 0)} />
        </Card>
      </div>
    </>
  );
}
