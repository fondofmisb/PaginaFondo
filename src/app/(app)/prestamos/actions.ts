"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function requestLoan(_: unknown, fd: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.rpc("loan_request", {
    p_amount: Number(fd.get("amount")),
    p_installments: Number(fd.get("installments")),
    p_message: String(fd.get("message") ?? ""),
  });
  if (error) return { error: error.message };
  revalidatePath("/prestamos");
  return { ok: "Solicitud enviada. El administrador te responderá aquí." };
}

export async function respondLoan(fd: FormData) {
  const supabase = await createClient();
  await supabase.rpc("loan_respond", {
    p_loan: String(fd.get("loan")),
    p_accept: fd.get("accept") === "1",
    p_message: String(fd.get("message") ?? ""),
  });
  revalidatePath("/prestamos");
}
