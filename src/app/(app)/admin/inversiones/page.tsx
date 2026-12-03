import { Button, Card, Empty, Field, inputCls, Label, PageTitle, Pill, Row } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { dateLabel, money, todayBogota } from "@/lib/format";
import { closeInvestment, saveInvestment } from "./actions";

export const metadata = { title: "Inversiones" };
const KIND: Record<string, string> = { cdt: "CDT", acciones: "Acciones", cuenta: "Cuenta de ahorros", otro: "Otro" };

export default async function InvestmentsPage() {
  const { supabase } = await requireAdmin();
  const { data } = await supabase.from("investments").select("*").order("active", { ascending: false }).order("start_on", { ascending: false });
  return (
    <>
      <PageTitle>Inversiones</PageTitle>
      <p className="text-sm text-muted max-w-prose">Registra dónde está invertida la plata. Sirve para la gráfica “dónde está la plata”. Los rendimientos se registran en Movimientos para que se repartan.</p>
      <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr] items-start">
        <Card>
          <Label>Inversiones</Label>
          {(data ?? []).length === 0 ? <Empty>No hay inversiones registradas.</Empty> : (data ?? []).map((i) => (
            <Row key={i.id}>
              <div className="min-w-0"><div>{i.name} <span className="text-xs text-muted">· {KIND[i.kind]}</span></div>
                <div className="text-xs text-muted">{dateLabel(i.start_on)}{i.end_on && <> → {dateLabel(i.end_on)}</>}{i.rate_ea && <> · {i.rate_ea}% E.A.</>}</div></div>
              <div className="flex flex-col items-end gap-1"><span className="num money">{money(i.amount)}</span>
                {i.active ? <form action={closeInvestment}><input type="hidden" name="id" value={i.id} /><button className="text-xs text-muted underline cursor-pointer">Marcar terminada</button></form> : <Pill>Terminada</Pill>}</div>
            </Row>
          ))}
        </Card>
        <Card>
          <Label>Nueva inversión</Label>
          <form action={saveInvestment} className="flex flex-col gap-3">
            <Field label="Nombre"><input name="name" required placeholder="CDT Banco X 6 meses" className={inputCls} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Tipo"><select name="kind" className={inputCls}><option value="cdt">CDT</option><option value="acciones">Acciones</option><option value="otro">Otro</option></select></Field>
              <Field label="Monto"><input name="amount" type="number" min={0} required className={inputCls} /></Field>
              <Field label="Tasa E.A. (%)"><input name="rate_ea" type="number" step="0.01" className={inputCls} /></Field>
              <Field label="Inicio"><input name="start_on" type="date" defaultValue={todayBogota()} required className={inputCls} /></Field>
              <Field label="Vence"><input name="end_on" type="date" className={inputCls} /></Field>
            </div>
            <Button>Guardar</Button>
          </form>
        </Card>
      </div>
    </>
  );
}
