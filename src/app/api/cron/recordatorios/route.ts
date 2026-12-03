import { NextResponse, type NextRequest } from "next/server";
import { dateLabel, firstOfMonth, money, todayBogota } from "@/lib/format";
import { layout, mailer } from "@/lib/mail";
import { createServiceClient } from "@/lib/supabase/server";

/**
 * Tarea diaria (Vercel Cron, 8 a. m. Bogotá):
 * - 3 días antes de la fecha límite: recuerda el aporte a quien no lo ha registrado.
 * - El día después de la fecha límite: avisa a quien sigue sin aportar.
 * - El día antes de un sorteo: recuerda la rifa a todos.
 */
export async function GET(req: NextRequest) {
  if (req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }
  const t = mailer();
  if (!t) return NextResponse.json({ ok: false, reason: "Falta configurar GMAIL_USER y GMAIL_APP_PASSWORD" });
  const db = createServiceClient();
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "";
  const today = todayBogota();
  const day = Number(today.slice(8, 10));
  const month = firstOfMonth(today);
  const tomorrow = new Date(Date.parse(today + "T12:00:00Z") + 86400000).toISOString().slice(0, 10);

  const [{ data: settings }, { data: members }, { data: contribs }, { data: raffle }] = await Promise.all([
    db.from("settings").select("*").single(),
    db.from("profiles").select("id, full_name, email, reminders").eq("active", true).eq("is_member", true),
    db.from("contributions").select("member_id, status").eq("period", month).in("status", ["pendiente", "aprobado"]),
    db.from("raffles").select("draw_date, ticket_price").eq("status", "abierta").eq("draw_date", tomorrow).maybeSingle(),
  ]);
  const due = settings?.contribution_due_day ?? 5;
  const paid = new Set((contribs ?? []).map((c) => c.member_id));
  const targets = (members ?? []).filter((m) => m.reminders);
  const sent: string[] = [];
  const send = async (to: string, subject: string, html: string) => {
    await t.sendMail({ from: `FMISB <${process.env.GMAIL_USER}>`, to, subject, html });
    sent.push(`${subject} → ${to}`);
  };

  for (const m of targets) {
    const name = m.full_name.split(" ")[0];
    if (!paid.has(m.id) && day === due - 3) {
      await send(m.email, "Recordatorio de aporte del FMISB", layout(`Hola, ${name}`,
        `<p>Tu aporte de este mes (${money(settings?.monthly_contribution)}) vence el ${dateLabel(month.slice(0, 8) + String(due).padStart(2, "0"))}.</p>`,
        { href: `${site}/aportes`, label: "Registrar aporte" }));
    }
    if (!paid.has(m.id) && day === due + 1) {
      await send(m.email, "Tu aporte del FMISB está pendiente", layout(`Hola, ${name}`,
        `<p>Aún no vemos tu aporte de este mes. Regístralo con el comprobante para quedar al día.</p>`,
        { href: `${site}/aportes`, label: "Registrar aporte" }));
    }
    if (raffle) {
      await send(m.email, "Mañana es el sorteo de la rifa", layout(`Hola, ${name}`,
        `<p>Mañana, ${dateLabel(raffle.draw_date)}, se juega la rifa del fondo. Registra hoy las boletas que vendiste.</p>`,
        { href: `${site}/rifas`, label: "Ver tablero" }));
    }
  }
  return NextResponse.json({ ok: true, sent: sent.length });
}
