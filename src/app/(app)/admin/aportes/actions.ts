"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";

export async function reviewContribution(fd: FormData) {
  const { supabase } = await requireAdmin();
  const approve = fd.get("decision") === "aprobar";
  await supabase.from("contributions").update({
    status: approve ? "aprobado" : "rechazado",
    review_note: approve ? null : String(fd.get("note") ?? "").trim() || "Comprobante no válido",
  }).eq("id", String(fd.get("id")));
  revalidatePath("/admin/aportes");
  revalidatePath("/admin");
}
