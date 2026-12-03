"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";

export async function saveInvestment(fd: FormData) {
  const { supabase } = await requireAdmin();
  const id = String(fd.get("id") ?? "");
  const row = {
    name: String(fd.get("name")).trim(),
    kind: String(fd.get("kind")),
    amount: Number(fd.get("amount")),
    rate_ea: fd.get("rate_ea") ? Number(fd.get("rate_ea")) : null,
    start_on: String(fd.get("start_on")),
    end_on: fd.get("end_on") ? String(fd.get("end_on")) : null,
    active: fd.get("active") !== "off",
  };
  if (id) await supabase.from("investments").update(row).eq("id", id);
  else await supabase.from("investments").insert(row);
  revalidatePath("/admin/inversiones");
}

export async function closeInvestment(fd: FormData) {
  const { supabase } = await requireAdmin();
  await supabase.from("investments").update({ active: false }).eq("id", String(fd.get("id")));
  revalidatePath("/admin/inversiones");
}
