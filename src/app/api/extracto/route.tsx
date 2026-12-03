import { renderToBuffer } from "@react-pdf/renderer";
import { NextResponse, type NextRequest } from "next/server";
import { Statement, type StatementData } from "@/lib/pdf/statement";
import { createClient } from "@/lib/supabase/server";

/** GET /api/extracto?mes=2027-01[&socio=<id>] — PDF del extracto. La seguridad por filas limita a cada socio a lo suyo. */
export async function GET(req: NextRequest) {
  const mes = req.nextUrl.searchParams.get("mes") ?? "";
  if (!/^\d{4}-\d{2}$/.test(mes)) return NextResponse.json({ error: "Mes inválido" }, { status: 400 });
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) return NextResponse.json({ error: "Sin sesión" }, { status: 401 });
  const memberId = req.nextUrl.searchParams.get("socio") ?? auth.claims.sub;

  const start = `${mes}-01`;
  const [y, m] = mes.split("-").map(Number);
  const end = new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 10);

  const { data: member } = await supabase.from("profiles").select("full_name, cedula").eq("id", memberId).single();
  if (!member) return NextResponse.json({ error: "No autorizado" }, { status: 403 });

  const [{ data: before }, { data: movs }, { data: loans }, { data: hist }] = await Promise.all([
    supabase.from("movements").select("amount").eq("member_id", memberId).lt("occurred_on", start),
    supabase.from("movements").select("occurred_on, kind, description, amount").eq("member_id", memberId)
      .gte("occurred_on", start).lt("occurred_on", end).order("occurred_on"),
    supabase.from("loans").select("amount, loan_installments(principal, due_on, paid_on)").eq("member_id", memberId).eq("status", "aprobado"),
    supabase.rpc("fund_history", { p_months: 36 }),
  ]);

  const data: StatementData = {
    member,
    month: start,
    opening: (before ?? []).reduce((a, r) => a + Number(r.amount), 0),
    movements: (movs ?? []).map((r) => ({ ...r, amount: Number(r.amount) })),
    loans: (loans ?? []).map((l) => {
      const unpaid = (l.loan_installments ?? []).filter((i) => !i.paid_on).sort((a, b) => a.due_on.localeCompare(b.due_on));
      return { amount: Number(l.amount), outstanding: unpaid.reduce((a, i) => a + Number(i.principal), 0), next_due: unpaid[0]?.due_on ?? null };
    }),
    fundTotal: Number((hist ?? []).find((h: { month: string; total: number }) => h.month === start)?.total ?? 0),
  };
  const pdf = await renderToBuffer(<Statement d={data} />);
  const name = `extracto-${mes}-${member.full_name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.pdf`;
  return new NextResponse(new Uint8Array(pdf), {
    headers: { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="${name}"` },
  });
}
