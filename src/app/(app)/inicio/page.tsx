import { redirect } from "next/navigation";
import { AreaChart, Donut } from "@/components/charts";
import { Card, Label, LinkButton, memberStatus, Pill, Row, Empty } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { dateLabel, firstOfMonth, money, signedMoney, todayBogota } from "@/lib/format";

export const metadata = { title: "Inicio" };

export default async function HomePage() {
  const { supabase, profile } = await requireUser();
  if (!profile.is_member) redirect("/admin");
  const today = todayBogota();
  const month = firstOfMonth(today);

  const [{ data: movs }, { data: current }, { data: settings }, { data: overview }, { data: raffle }] = await Promise.all([
    supabase.from("movements").select("amount, kind, description, occurred_on").eq("member_id", profile.id).order("occurred_on", { ascending: false }),
    supabase.from("contributions").select("status").eq("member_id", profile.id).eq("period", month).order("created_at", { ascending: false }).limit(1).maybeSingle(),
    supabase.from("settings").select("monthly_contribution, contribution_due_day").single(),
    supabase.rpc("fund_overview").single<{ total: number; loans_outstanding: number; invested: number; cash: number; members: number }>(),
    supabase.from("raffles").select("draw_date, ticket_price").eq("status", "abierta").order("draw_date").limit(1).maybeSingle(),
  ]);

  const list = movs ?? [];
  const balance = list.reduce((s, m) => s + Number(m.amount), 0);
  const thisMonthEarnings = list
    .filter((m) => m.occurred_on >= month && ["rendimiento", "interes", "rifa", "gasto"].includes(m.kind))
    .reduce((s, m) => s + Number(m.amount), 0);
  const status = memberStatus(current?.status ?? null, settings?.contribution_due_day ?? 5, today);

  // Saldo al cierre de cada uno de los últimos 12 meses
  const months: string[] = [];
  const d = new Date(month + "T12:00:00");
  for (let i = 11; i >= 0; i--) {
    const x = new Date(d.getFullYear(), d.getMonth() - i, 1);
    months.push(`${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}`);
  }
  const series = months.map((m) => list.filter((x) => x.occurred_on.slice(0, 7) <= m).reduce((s, x) => s + Number(x.amount), 0));
  const labels = months.map((m) => ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"][Number(m.slice(5)) - 1]);

  const dueDate = `${month.slice(0, 8)}${String(settings?.contribution_due_day ?? 5).padStart(2, "0")}`;

  return (
    <>
      <div>
        <div className="text-sm text-muted">Hola,</div>
        <h1 className="font-display text-2xl font-bold">{profile.full_name}</h1>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card tone="brand">
          <Label>Mi saldo en el fondo</Label>
          <div className="num money text-3xl font-medium tracking-tight">{money(balance)}</div>
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <Pill tone={status.tone}>{status.label}</Pill>
            {thisMonthEarnings !== 0 && <span className="text-xs text-muted"><span className="money">{signedMoney(thisMonthEarnings)}</span> de ganancias este mes</span>}
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between"><Label>Aporte de este mes</Label><Pill tone={status.tone}>{status.label}</Pill></div>
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div>
              <div className="num text-xl">{money(settings?.monthly_contribution)}</div>
              <div className="text-xs text-muted">Fecha límite: {dateLabel(dueDate)}</div>
            </div>
            {current?.status !== "aprobado" && current?.status !== "pendiente" && <LinkButton href="/aportes">Registrar aporte</LinkButton>}
          </div>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <div className="flex items-center justify-between"><Label>Crecimiento de mi saldo</Label><span className="text-xs text-muted">12 meses</span></div>
          <AreaChart points={series} labels={labels} />
        </Card>
        <Card>
          <div className="flex items-center justify-between"><Label>Dónde está la plata del fondo</Label><span className="num money text-sm">{money(overview?.total)}</span></div>
          <Donut parts={[
            { label: "Inversiones", value: Number(overview?.invested ?? 0) },
            { label: "Préstamos", value: Number(overview?.loans_outstanding ?? 0) },
            { label: "Cuenta", value: Number(overview?.cash ?? 0) },
          ]} />
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <div className="flex items-center justify-between"><Label>Últimos movimientos</Label><a href="/movimientos" className="text-sm text-brand">Ver todos</a></div>
          {list.length === 0 ? <Empty>Aún no tienes movimientos. Aparecerán cuando se apruebe tu primer aporte.</Empty> :
            <div>{list.slice(0, 5).map((m, i) => (
              <Row key={i}><span className="min-w-0 truncate">{m.description}</span>
                <span className={`num money whitespace-nowrap ${Number(m.amount) >= 0 ? "text-ok" : "text-bad"}`}>{signedMoney(m.amount)}</span></Row>
            ))}</div>}
        </Card>
        {raffle && (
          <Card tone="gold">
            <Label>Próximo sorteo</Label>
            <div className="font-display text-xl font-bold">{dateLabel(raffle.draw_date)}</div>
            <div className="text-sm">Boleta a {money(raffle.ticket_price)} · premio del 50% de lo recaudado</div>
            <LinkButton href="/rifas" variant="outline">Ver tablero</LinkButton>
          </Card>
        )}
      </div>
    </>
  );
}
