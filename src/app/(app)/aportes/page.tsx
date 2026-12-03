import { Card, Empty, Label, PageTitle, Pill, Row } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { dateLabel, firstOfMonth, money, monthLabel, todayBogota } from "@/lib/format";
import { signedUrls } from "@/lib/storage";
import { ContributionForm } from "./form";

export const metadata = { title: "Aportes" };

const TONE = { aprobado: "ok", pendiente: "warn", rechazado: "bad" } as const;
const LABEL = { aprobado: "Aprobado", pendiente: "Por validar", rechazado: "Rechazado" } as const;

export default async function ContributionsPage() {
  const { supabase, profile } = await requireUser();
  const [{ data: rows }, { data: settings }] = await Promise.all([
    supabase.from("contributions").select("*").eq("member_id", profile.id).order("period", { ascending: false }),
    supabase.from("settings").select("monthly_contribution").single(),
  ]);
  const list = rows ?? [];
  const urls = await signedUrls(supabase, "comprobantes", list.map((r) => r.receipt_path));
  const rejected = list.find((r) => r.status === "rechazado");

  return (
    <>
      <PageTitle>Aportes</PageTitle>
      <div className="grid gap-4 md:grid-cols-2 items-start">
        <Card>
          <Label>{rejected ? `Reenviar aporte de ${monthLabel(rejected.period)}` : "Registrar aporte"}</Label>
          {rejected && <p className="text-sm text-bad">Motivo del rechazo: {rejected.review_note || "sin motivo"}</p>}
          <ContributionForm memberId={profile.id} defaultAmount={Number(settings?.monthly_contribution ?? 0)}
            period={rejected?.period ?? firstOfMonth(todayBogota())} retryId={rejected?.id} />
        </Card>
        <Card>
          <Label>Mis aportes</Label>
          {list.length === 0 ? <Empty>Todavía no has registrado aportes.</Empty> : (
            <div>{list.map((r) => (
              <Row key={r.id}>
                <div className="min-w-0">
                  <div className="capitalize">{monthLabel(r.period)}</div>
                  <div className="text-xs text-muted">{dateLabel(r.paid_on)} · {r.method}
                    {urls[r.receipt_path] && <> · <a href={urls[r.receipt_path]} target="_blank" rel="noopener" className="text-brand">comprobante</a></>}
                  </div>
                  {r.status === "rechazado" && r.review_note && <div className="text-xs text-bad">{r.review_note}</div>}
                </div>
                <div className="flex flex-col items-end gap-1">
                  <span className="num money">{money(r.amount)}</span>
                  <Pill tone={TONE[r.status as keyof typeof TONE]}>{LABEL[r.status as keyof typeof LABEL]}</Pill>
                </div>
              </Row>
            ))}</div>
          )}
        </Card>
      </div>
    </>
  );
}
