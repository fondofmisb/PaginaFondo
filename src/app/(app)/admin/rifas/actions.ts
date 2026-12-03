"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { dateLabel } from "@/lib/format";

export async function createRaffle(_: unknown, fd: FormData) {
  const { supabase } = await requireAdmin();
  const { error } = await supabase.from("raffles").insert({
    draw_date: String(fd.get("draw_date")),
    ticket_price: Number(fd.get("ticket_price")),
    quota_per_member: Number(fd.get("quota")),
    leftover_seller_id: String(fd.get("leftover") ?? "") || null,
    lottery_name: String(fd.get("lottery_name") ?? "").trim() || null,
  });
  if (error) return { error: error.message.includes("duplicate") ? "Ya hay una rifa para esa fecha." : error.message };
  revalidatePath("/admin/rifas");
  redirect("/admin/rifas?ok=" + encodeURIComponent("Rifa abierta. Los socios ya pueden registrar ventas."));
}

/** Registra el número de la lotería, cierra la rifa y reparte la utilidad (recaudo − premio) en partes iguales. */
export async function registerResult(_: unknown, fd: FormData) {
  const { supabase } = await requireAdmin();
  const id = String(fd.get("raffle"));
  const result = String(fd.get("lottery_result")).replace(/\D/g, "");
  if (result.length < 2) return { error: "Escribe el número completo que jugó la lotería." };
  const winning = Number(result.slice(-2));
  const { error } = await supabase.from("raffles").update({
    lottery_result: result, winning_number: winning, status: "cerrada",
    lottery_name: String(fd.get("lottery_name") ?? "").trim() || undefined,
  }).eq("id", id).eq("status", "abierta");
  if (error) return { error: error.message };
  const { data: s } = await supabase.from("raffle_summary").select("*").eq("raffle_id", id).single();
  const profit = Number(s?.collected ?? 0) - (s?.winner_seller_id ? Number(s?.prize ?? 0) : 0);
  if (profit > 0) {
    const { error: e2 } = await supabase.from("fund_transactions").insert({
      kind: "rifa", amount: profit, distribution: "iguales",
      description: `Utilidad rifa del ${dateLabel(s!.draw_date)}`, occurred_on: s!.draw_date,
    });
    if (e2) return { error: "Resultado guardado, pero no se pudo repartir la utilidad: " + e2.message };
  }
  revalidatePath("/admin/rifas");
  redirect("/admin/rifas?ok=" + encodeURIComponent(s?.winner_seller_id ? `Ganó el ${String(winning).padStart(2, "0")}. Utilidad repartida en partes iguales.` : `Salió el ${String(winning).padStart(2, "0")}, que no se vendió. Todo el recaudo queda como utilidad.`));
}
