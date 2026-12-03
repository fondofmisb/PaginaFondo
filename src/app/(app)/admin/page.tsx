import Link from "next/link";
import { AreaChart, Donut } from "@/components/charts";
import { Card, Label, memberStatus, PageTitle, Pill, Row } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { firstOfMonth, money, todayBogota } from "@/lib/format";

export const metadata = { title: "Resumen" };

export default async function AdminHome() {
  const { supabase } = await requireAdmin();
  const today = todayBogota();
  const month = firstOfMonth(today);
  const [{ data: ov }, { data: hist }, { data: balances }, { data: contribs }, { data: settings }, pendingLoans, openPolls, { data: raffles }, { data: summary }] = await Promise.all([
    supabase.rpc("fund_overview").single<{ total: number; loans_outstanding: number; invested: number; cash: number; members: number }>(),
    supabase.rpc("fund_history", { p_months: 12 }),
    supabase.from("member_balances").select("*"),
    supabase.from("contributions").select("member_id, status, amount, period").eq("period", month),
    supabase.from("settings").select("*").single(),
    supabase.from("loans").select("id", { count: "exact", head: true }).eq("status", "solicitado"),
    supabase.from("polls").select("id", { count: "exact", head: true }).eq("status", "abierta"),
    supabase.from("raffle_summary").select("collected, draw_date").gte("draw_date", month),
    supabase.rpc("month_summary", { p_month: month }).single<{ net_profit: number; platform_bonus: number }>(),
  ]);
  const { data: profiles } = await supabase.from("profiles").select("id, full_name, is_member, active").eq("is_member", true).eq("active", true).order("full_name");
  const bal = new Map((balances ?? []).map((b) => [b.member_id, Number(b.balance)]));
  const byMember = new Map<string, "aprobado" | "pendiente" | "rechazado">();
  (contribs ?? []).forEach((c) => { if (byMember.get(c.member_id) !== "aprobado") byMember.set(c.member_id, c.status); });
  const statuses = (profiles ?? []).map((p) => ({ ...p, st: memberStatus(byMember.get(p.id) ?? null, settings?.contribution_due_day ?? 5, today) }));
  const late = statuses.filter((s) => s.st.tone === "bad").length;
  const pending = (contribs ?? []).filter((c) => c.status === "pendiente").length;
  const approvedThisMonth = (contribs ?? []).filter((c) => c.status === "aprobado");
  const raffleMonth = (raffles ?? []).filter((r) => r.draw_date.slice(0, 7) === month.slice(0, 7)).reduce((a, r) => a + Number(r.collected), 0);
  const h = hist ?? [];
  const MES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

  return (
    <>
      <PageTitle>Resumen del fondo</PageTitle>
      <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
        <Card tone="brand"><Label>Total del fondo</Label><div className="num money text-xl">{money(ov?.total)}</div><div className="text-xs text-muted">{ov?.members ?? 0} socios activos</div></Card>
        <Card><Label>Aportes del mes</Label><div className="num money text-xl">{money(approvedThisMonth.reduce((a, c) => a + Number(c.amount), 0))}</div><div className="text-xs text-muted">{approvedThisMonth.length} de {statuses.length} socios</div></Card>
        <Card><Label>Recaudo de rifas</Label><div className="num money text-xl">{money(raffleMonth)}</div><div className="text-xs text-muted">este mes</div></Card>
        <Card><Label>Ganancia neta del mes</Label><div className="num money text-xl">{money(summary?.net_profit)}</div><div className="text-xs text-muted">bonificación plataforma {money(summary?.platform_bonus)}</div></Card>
      </div>
      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <Card><Label>Crecimiento del fondo</Label><AreaChart points={h.map((x: { total: number }) => Number(x.total))} labels={h.map((x: { month: string }) => MES[Number(x.month.slice(5, 7)) - 1])} height={140} /></Card>
        <Card><Label>Dónde está la plata</Label>
          <Donut parts={[{ label: "Inversiones", value: Number(ov?.invested ?? 0) }, { label: "Préstamos", value: Number(ov?.loans_outstanding ?? 0) }, { label: "Cuenta", value: Number(ov?.cash ?? 0) }]} />
        </Card>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <Label>Pendientes</Label>
          <Row><Link href="/admin/aportes" className="text-brand">Aportes por validar</Link><Pill tone={pending ? "warn" : "ok"}>{pending}</Pill></Row>
          <Row><span>Socios atrasados</span><Pill tone={late ? "bad" : "ok"}>{late}</Pill></Row>
          <Row><Link href="/admin/prestamos" className="text-brand">Solicitudes de préstamo</Link><Pill tone={pendingLoans.count ? "warn" : "ok"}>{pendingLoans.count ?? 0}</Pill></Row>
          <Row><Link href="/admin/votaciones" className="text-brand">Votaciones abiertas</Link><Pill>{openPolls.count ?? 0}</Pill></Row>
        </Card>
        <Card>
          <Label>Socios este mes</Label>
          <div className="overflow-x-auto"><table className="w-full text-sm">
            <thead className="text-xs text-muted text-left"><tr><th className="py-1">Socio</th><th className="text-right">Saldo</th><th className="text-right">Estado</th></tr></thead>
            <tbody>{statuses.map((s) => (
              <tr key={s.id} className="border-t border-soft"><td className="py-2">{s.full_name}</td><td className="num money text-right">{money(bal.get(s.id))}</td><td className="text-right"><Pill tone={s.st.tone}>{s.st.label}</Pill></td></tr>
            ))}</tbody>
          </table></div>
        </Card>
      </div>
    </>
  );
}
