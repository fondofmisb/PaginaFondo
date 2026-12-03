import Link from "next/link";
import { Button, Card, cn, Empty, inputCls, PageTitle, Pill } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { dateLabel, money, monthLabel } from "@/lib/format";
import { CONTRIB_STATUS } from "@/lib/labels";
import { signedUrls } from "@/lib/storage";
import { reviewContribution } from "./actions";

export const metadata = { title: "Validar aportes" };

export default async function ReviewPage({ searchParams }: { searchParams: Promise<{ estado?: string }> }) {
  const { estado = "pendiente" } = await searchParams;
  const { supabase } = await requireAdmin();
  const { data } = await supabase.from("contributions").select("*, member:member_id(full_name)")
    .eq("status", estado).order("created_at", { ascending: estado === "pendiente" }).limit(100);
  const list = data ?? [];
  const urls = await signedUrls(supabase, "comprobantes", list.map((c) => c.receipt_path));
  const tabs = [["pendiente", "Por validar"], ["aprobado", "Aprobados"], ["rechazado", "Rechazados"]];

  return (
    <>
      <PageTitle>Validar aportes</PageTitle>
      <div className="flex gap-2">{tabs.map(([k, l]) => (
        <Link key={k} href={`?estado=${k}`} className={cn("px-3 py-1.5 rounded-lg border text-sm", estado === k ? "bg-brand-soft border-brand text-brand font-semibold" : "border-line bg-surface")}>{l}</Link>
      ))}</div>
      {list.length === 0 && <Card><Empty>No hay aportes en esta lista.</Empty></Card>}
      <div className="grid gap-4 md:grid-cols-2">
        {list.map((c) => {
          const url = urls[c.receipt_path];
          const st = CONTRIB_STATUS[c.status as keyof typeof CONTRIB_STATUS];
          return (
            <Card key={c.id}>
              <div className="flex items-center justify-between gap-2"><b>{c.member?.full_name}</b><Pill tone={st.tone}>{st.label}</Pill></div>
              <div className="flex items-baseline justify-between"><span className="num text-xl">{money(c.amount)}</span><span className="text-sm text-muted capitalize">{monthLabel(c.period)}</span></div>
              <div className="text-xs text-muted">Pagado el {dateLabel(c.paid_on)} por {c.method}</div>
              {url ? (c.receipt_path.endsWith(".pdf")
                ? <a href={url} target="_blank" rel="noopener" className="text-brand text-sm">Abrir comprobante (PDF)</a>
                /* eslint-disable-next-line @next/next/no-img-element */
                : <a href={url} target="_blank" rel="noopener"><img src={url} alt={`Comprobante de ${c.member?.full_name}`} className="rounded-xl max-h-80 w-full object-contain bg-soft" /></a>)
                : <div className="text-sm text-muted">Sin comprobante</div>}
              {c.review_note && <div className="text-sm text-bad">Motivo: {c.review_note}</div>}
              {c.status === "pendiente" && (
                <form action={reviewContribution} className="flex flex-col gap-2">
                  <input type="hidden" name="id" value={c.id} />
                  <input name="note" placeholder="Motivo si se rechaza (opcional)" className={inputCls} />
                  <div className="grid grid-cols-2 gap-2">
                    <Button name="decision" value="aprobar">Aprobar</Button>
                    <Button name="decision" value="rechazar" variant="danger">Rechazar</Button>
                  </div>
                </form>
              )}
              {c.status === "aprobado" && (
                <form action={reviewContribution}><input type="hidden" name="id" value={c.id} />
                  <input type="hidden" name="note" value="Revertido por el administrador" />
                  <Button name="decision" value="rechazar" variant="ghost" className="text-xs">Revertir aprobación</Button></form>
              )}
            </Card>
          );
        })}
      </div>
    </>
  );
}
