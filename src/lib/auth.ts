import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type Profile = {
  id: string;
  full_name: string;
  cedula: string | null;
  phone: string | null;
  email: string;
  role: "admin" | "socio";
  is_member: boolean;
  active: boolean;
  color: string;
  reminders: boolean;
  data_consent_at: string | null;
};

/** Devuelve el usuario y su perfil, o manda al login. */
export async function requireUser() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/login");
  const { data: profile } = await supabase.from("profiles").select("*").eq("id", data.claims.sub).single<Profile>();
  if (!profile || !profile.active) redirect("/login?error=inactivo");
  return { supabase, profile };
}

export async function requireAdmin() {
  const ctx = await requireUser();
  if (ctx.profile.role !== "admin") redirect("/inicio");
  return ctx;
}
