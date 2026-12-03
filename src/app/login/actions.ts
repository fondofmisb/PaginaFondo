"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function login(_: unknown, formData: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: String(formData.get("email")).trim().toLowerCase(),
    password: String(formData.get("password")),
  });
  if (error) return { error: "Correo o contraseña incorrectos." };
  redirect("/inicio");
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

export async function sendReset(_: unknown, formData: FormData) {
  const supabase = await createClient();
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "";
  await supabase.auth.resetPasswordForEmail(String(formData.get("email")).trim().toLowerCase(), {
    redirectTo: `${site}/auth/confirm?next=/auth/clave`,
  });
  // Misma respuesta exista o no el correo, para no revelar quién es socio.
  return { ok: "Si el correo está registrado, te llegará un enlace para crear una nueva contraseña." };
}

export async function setPassword(_: unknown, formData: FormData) {
  const password = String(formData.get("password"));
  if (password.length < 8) return { error: "La contraseña debe tener al menos 8 caracteres." };
  if (password !== String(formData.get("confirm"))) return { error: "Las contraseñas no coinciden." };
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: "No se pudo guardar. Abre de nuevo el enlace del correo." };
  const consent = formData.get("consent");
  if (consent) {
    const { data } = await supabase.auth.getClaims();
    await supabase.from("profiles").update({ data_consent_at: new Date().toISOString() }).eq("id", data!.claims.sub);
  }
  redirect("/inicio");
}
