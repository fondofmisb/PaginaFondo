// Crea el primer administrador. Uso:
//   node --env-file=.env.local scripts/crear-admin.mjs "Nombre Completo" correo@ejemplo.com [contraseña-temporal]
// Si no das contraseña, se envía una invitación por correo.
import { createClient } from "@supabase/supabase-js";

const [name, email, password] = process.argv.slice(2);
if (!name || !email) { console.error('Uso: node --env-file=.env.local scripts/crear-admin.mjs "Nombre" correo [clave]'); process.exit(1); }
const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const site = process.env.NEXT_PUBLIC_SITE_URL ?? "";
const { data, error } = password
  ? await sb.auth.admin.createUser({ email, password, email_confirm: true })
  : await sb.auth.admin.inviteUserByEmail(email, { redirectTo: `${site}/auth/confirm?next=/auth/clave` });
if (error) { console.error("No se pudo crear el usuario:", error.message); process.exit(1); }
const { error: e2 } = await sb.from("profiles").insert({ id: data.user.id, full_name: name, email, role: "admin", is_member: true, color: "#0F6B57" });
if (e2) { console.error("Usuario creado pero falló el perfil:", e2.message); process.exit(1); }
console.log(`Administrador creado: ${name} <${email}>${password ? "" : " (invitación enviada)"}`);
