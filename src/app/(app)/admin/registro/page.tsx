import { Card, Empty, PageTitle } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { dateTimeLabel } from "@/lib/format";

export const metadata = { title: "Registro de cambios" };

const TABLE: Record<string, string> = {
  profiles: "Socio", settings: "Configuración", contributions: "Aporte", fund_transactions: "Movimiento del fondo", investments: "Inversión",
  raffles: "Rifa", raffle_tickets: "Boleta", loans: "Préstamo", loan_installments: "Cuota", polls: "Votación", month_closings: "Cierre de mes",
};
const ACTION: Record<string, string> = { insert: "creó", update: "cambió", delete: "borró" };

function diff(o: Record<string, unknown> | null, n: Record<string, unknown> | null) {
  if (!o || !n) return "";
  return Object.keys(n).filter((k) => JSON.stringify(o[k]) !== JSON.stringify(n[k]) && !["reviewed_at", "created_at"].includes(k))
    .map((k) => `${k}: ${String(o[k] ?? "—")} → ${String(n[k] ?? "—")}`).join(" · ");
}

export default async function AuditPage({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  const page = Math.max(0, Number((await searchParams).p ?? 0));
  const { supabase } = await requireAdmin();
  const [{ data }, { data: people }] = await Promise.all([
    supabase.from("audit_log").select("*").order("at", { ascending: false }).range(page * 50, page * 50 + 49),
    supabase.from("profiles").select("id, full_name"),
  ]);
  const name = new Map((people ?? []).map((p) => [p.id, p.full_name]));
  return (
    <>
      <PageTitle>Registro de cambios</PageTitle>
      <Card>
        {(data ?? []).length === 0 ? <Empty>Sin cambios registrados.</Empty> : (
          <div className="overflow-x-auto"><table className="w-full text-sm">
            <thead className="text-xs text-muted text-left"><tr><th className="py-1">Cuándo</th><th>Quién</th><th>Qué</th><th>Detalle</th></tr></thead>
            <tbody>{(data ?? []).map((a) => (
              <tr key={a.id} className="border-t border-soft align-top">
                <td className="py-2 whitespace-nowrap pr-3">{dateTimeLabel(a.at)}</td>
                <td className="pr-3 whitespace-nowrap">{a.actor_id ? name.get(a.actor_id) ?? "—" : "Sistema"}</td>
                <td className="pr-3 whitespace-nowrap">{ACTION[a.action]} {TABLE[a.table_name] ?? a.table_name}</td>
                <td className="text-xs text-muted break-all">{a.action === "update" ? diff(a.old_data, a.new_data) : (a.new_data?.description ?? a.new_data?.full_name ?? a.new_data?.question ?? "")}</td>
              </tr>))}</tbody></table></div>
        )}
        <div className="flex justify-between text-sm">
          {page > 0 ? <a href={`?p=${page - 1}`} className="text-brand">← Más recientes</a> : <span />}
          {(data ?? []).length === 50 && <a href={`?p=${page + 1}`} className="text-brand">Más antiguos →</a>}
        </div>
      </Card>
    </>
  );
}
