import { revalidatePath } from "next/cache";
import { Button, Card, Field, inputCls, Label, PageTitle } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";

export const metadata = { title: "Configuración" };

async function save(fd: FormData) {
  "use server";
  const { supabase } = await requireAdmin();
  await supabase.from("settings").update({
    monthly_contribution: Number(fd.get("monthly_contribution")),
    contribution_due_day: Number(fd.get("contribution_due_day")),
    usura_ea: Number(fd.get("usura_ea")),
    loan_spread_points: Number(fd.get("loan_spread_points")),
    updated_at: new Date().toISOString(),
  }).eq("id", true);
  revalidatePath("/admin/configuracion");
}

export default async function SettingsPage() {
  const { supabase } = await requireAdmin();
  const [{ data: s }, { data: rate }] = await Promise.all([supabase.from("settings").select("*").single(), supabase.rpc("loan_monthly_rate")]);
  return (
    <>
      <PageTitle>Configuración del fondo</PageTitle>
      <Card className="max-w-xl">
        <form action={save} className="flex flex-col gap-3">
          <Label>Aportes</Label>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Aporte mensual (igual para todos)"><input name="monthly_contribution" type="number" min={0} defaultValue={s?.monthly_contribution} className={inputCls} /></Field>
            <Field label="Día límite de pago"><input name="contribution_due_day" type="number" min={1} max={28} defaultValue={s?.contribution_due_day} className={inputCls} /></Field>
          </div>
          <Label>Préstamos</Label>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Tasa de usura E.A. (%)" hint="Actualízala cada mes con la que publica la Superfinanciera"><input name="usura_ea" type="number" step="0.01" defaultValue={s?.usura_ea} className={inputCls} /></Field>
            <Field label="Puntos por debajo"><input name="loan_spread_points" type="number" step="0.01" defaultValue={s?.loan_spread_points} className={inputCls} /></Field>
          </div>
          <p className="text-sm">Tasa mensual de los préstamos nuevos: <b className="num">{Number(rate ?? 0).toFixed(2).replace(".", ",")}%</b> ({(Number(s?.usura_ea) - Number(s?.loan_spread_points)).toFixed(2).replace(".", ",")}% E.A.)</p>
          <Button>Guardar</Button>
        </form>
      </Card>
    </>
  );
}
