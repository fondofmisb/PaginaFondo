"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function updateProfile(_: unknown, fd: FormData) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const color = String(fd.get("color"));
  const { error } = await supabase.from("profiles").update({
    phone: String(fd.get("phone") ?? "").trim() || null,
    reminders: fd.get("reminders") === "on",
    color: /^#[0-9a-fA-F]{6}$/.test(color) ? color : undefined,
  }).eq("id", data!.claims.sub);
  if (error) return { error: "No se pudo guardar." };
  revalidatePath("/perfil");
  return { ok: "Datos guardados." };
}

export async function changePassword(_: unknown, fd: FormData) {
  const password = String(fd.get("password"));
  if (password.length < 8) return { error: "Mínimo 8 caracteres." };
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  return error ? { error: "No se pudo cambiar la contraseña." } : { ok: "Contraseña actualizada." };
}
