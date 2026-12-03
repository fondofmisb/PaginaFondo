import Link from "next/link";
import { Card, cn, Empty, PageTitle, Row } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { dateLabel, signedMoney } from "@/lib/format";
import { signedUrls } from "@/lib/storage";

export const metadata = { title: "Movimientos" };

const FILTERS = [
  { key: "", label: "Todos" },
  { key: "aporte", label: "Aportes" },
  { key: "ganancias", label: "Ganancias" },
  { key: "otros", label: "Retiros y ajustes" },
];
const KIND_LABEL: Record<string, string> = {
  aporte: "Aporte", rendimiento: "Rendimiento", interes: "Intereses de préstamos", rifa: "Utilidad de rifa",
  gasto: "Gasto del fondo", retiro: "Retiro", ajuste: "Ajuste",
};

export default async function MovementsPage({ searchParams }: { searchParams: Promise<{ tipo?: string }> }) {
  const { tipo = "" } = await searchParams;
  const { supabase, profile } = await requireUser();
  let q = supabase.from("movements").select("id, kind, amount, description, support_path, occurred_on, created_at, contribution_id")
    .eq("member_id", profile.id).order("occurred_on", { ascending: false }).order("created_at", { ascending: false });
  if (tipo === "aporte") q = q.eq("kind", "aporte");
  if (tipo === "ganancias") q = q.in("kind", ["rendimiento", "interes", "rifa", "gasto"]);
  if (tipo === "otros") q = q.in("kind", ["retiro", "ajuste"]);
  const { data } = await q;
  const list = data ?? [];
  const receipts = await signedUrls(supabase, "comprobantes", list.filter((m) => m.contribution_id).map((m) => m.support_path));
  const supports = await signedUrls(supabase, "soportes", list.filter((m) => !m.contribution_id).map((m) => m.support_path));

  return (
    <>
      <PageTitle>Movimientos</PageTitle>
      <div className="flex gap-2 overflow-x-auto pb-1">
        {FILTERS.map((f) => (
          <Link key={f.key} href={f.key ? `?tipo=${f.key}` : "?"}
            className={cn("px-3 py-1.5 rounded-lg border text-sm whitespace-nowrap", tipo === f.key ? "bg-brand-soft border-brand text-brand font-semibold" : "border-line bg-surface")}>
            {f.label}</Link>
        ))}
      </div>
      <Card>
        {list.length === 0 ? <Empty>No hay movimientos con este filtro.</Empty> : list.map((m) => {
          const url = m.support_path && (receipts[m.support_path] || supports[m.support_path]);
          return (
            <Row key={m.id}>
              <div className="min-w-0">
                <div>{m.description}</div>
                <div className="text-xs text-muted">{dateLabel(m.occurred_on)} · {KIND_LABEL[m.kind]}
                  {url && <> · <a href={url} target="_blank" rel="noopener" className="text-brand">ver soporte</a></>}</div>
              </div>
              <span className={cn("num money whitespace-nowrap", Number(m.amount) >= 0 ? "text-ok" : "text-bad")}>{signedMoney(m.amount)}</span>
            </Row>
          );
        })}
      </Card>
    </>
  );
}
