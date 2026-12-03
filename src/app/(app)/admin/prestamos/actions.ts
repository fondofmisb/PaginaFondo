"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";

export async function decideLoan(_: unknown, fd: FormData) {
  const { supabase } = await requireAdmin();
  const action = String(fd.get("action"));
  const { error } = await supabase.rpc("loan_decide", {
    p_loan: String(fd.get("loan")),
    p_action: action,
    p_message: String(fd.get("message") ?? ""),
    p_amount: action === "devolver" ? Number(fd.get("amount")) : null,
    p_installments: action === "devolver" ? Number(fd.get("installments")) : null,
    p_rate: action === "devolver" ? Number(fd.get("rate")) : null,
  });
  if (error) return { error: error.message };
  revalidatePath("/admin/prestamos");
  redirect("/admin/prestamos?ok=" + encodeURIComponent(action === "aprobar" ? "Préstamo aprobado y plan de pagos creado." : action === "devolver" ? "Devuelto al socio con los cambios." : "Solicitud negada."));
}

export async function payInstallment(fd: FormData) {
  const { supabase } = await requireAdmin();
  await supabase.rpc("loan_pay_installment", { p_loan: String(fd.get("loan")), p_n: Number(fd.get("n")) });
  revalidatePath("/admin/prestamos");
}
