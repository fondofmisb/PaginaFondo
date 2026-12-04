"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { createServiceClient } from "@/lib/supabase/server";

const PALETTE = ["#0F6B57", "#C8963E", "#4F6BB5", "#B5524F", "#7A5BB5", "#2F8F9D", "#8C6D1F", "#5B8C3A", "#B5487E", "#3E5F75", "#A0522D", "#4A7C59"];

export async function createMember(_: unknown, fd: FormData) {
  await requireAdmin();
  const email = String(fd.get("email")).trim().toLowerCase();
  const full_name = String(fd.get("full_name")).trim();
  if (!email || !full_name) return { error: "Nombre y correo son obligatorios." };
  const admin = createServiceClient();
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "";
  const { data, error } = await admin.auth.admin.inviteUserByEmail(email, { redirectTo: `${site}/auth/confirm?next=/auth/clave` });
  if (error) return { error: error.message.includes("already") ? "Ya existe un usuario con ese correo." : "No se pudo enviar la invitación: " + error.message };
  const { count } = await admin.from("profiles").select("id", { count: "exact", head: true });
  const { error: e2 } = await admin.from("profiles").insert({
    id: data.user.id, email, full_name,
    cedula: String(fd.get("cedula") ?? "").trim() || null,
    phone: String(fd.get("phone") ?? "").trim() || null,
    role: fd.get("role") === "admin" ? "admin" : "socio",
    is_member: fd.get("is_member") !== "off",
    color: PALETTE[(count ?? 0) % PALETTE.length],
  });
  if (e2) {
    await admin.auth.admin.deleteUser(data.user.id);
    return { error: e2.message.includes("cedula") ? "Esa cédula ya está registrada." : "No se pudo crear el socio." };
  }
  revalidatePath("/admin/socios");
  return { ok: `Listo. Le llegó a ${email} un correo para crear su contraseña.` };
}

export async function updateMember(fd: FormData) {
  const { supabase } = await requireAdmin();
  await supabase.from("profiles").update({
    full_name: String(fd.get("full_name")).trim(),
    cedula: String(fd.get("cedula") ?? "").trim() || null,
    phone: String(fd.get("phone") ?? "").trim() || null,
    role: fd.get("role") === "admin" ? "admin" : "socio",
    is_member: fd.get("is_member") === "on",
    active: fd.get("active") === "on",
  }).eq("id", String(fd.get("id")));
  revalidatePath("/admin/socios");
}

export async function resendInvite(fd: FormData) {
  await requireAdmin();
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "";
  const email = String(fd.get("email"));
  const { error } = await createServiceClient().auth.admin.inviteUserByEmail(email, { redirectTo: `${site}/auth/confirm?next=/auth/clave` });
  if (error) redirect("/admin/socios?error=" + encodeURIComponent("No se pudo reenviar la invitación: " + error.message));
  redirect("/admin/socios?ok=" + encodeURIComponent(`Invitación reenviada a ${email}. Solo sirve el enlace del correo más reciente.`));
}
