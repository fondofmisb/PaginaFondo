# Puesta en marcha (producción)

Todas las cuentas a nombre de **fondofmisb@gmail.com** (cláusula décima quinta y Anexo 2).

## 1. Supabase
1. Crear el proyecto `fmisb` (región `sa-east-1`, São Paulo).
2. Aplicar las migraciones de `supabase/migrations` (en orden).
3. **Authentication → Sign In / Providers:** desactivar "Allow new users to sign up".
4. **Authentication → URL Configuration:** Site URL = `https://fmisb.vercel.app` y agregar `https://fmisb.vercel.app/auth/confirm` a Redirect URLs.
5. **Authentication → Emails → Templates:** pegar `supabase/templates/invite.html` (Invite user) y `supabase/templates/recovery.html` (Reset password).
6. **Authentication → Emails → SMTP Settings:** activar SMTP propio con Gmail:
   host `smtp.gmail.com`, puerto `465`, usuario `fondofmisb@gmail.com`, contraseña = contraseña de aplicación de Google (Cuenta de Google → Seguridad → Verificación en 2 pasos → Contraseñas de aplicaciones).
7. Crear el primer administrador: `node --env-file=.env.production.local scripts/crear-admin.mjs "Victor Manuel Sánchez Salazar" manuelle1022@gmail.com`.

## 2. Vercel
1. Importar el repositorio. Variables de entorno:
   `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_SITE_URL`, `CRON_SECRET`, `GMAIL_USER`, `GMAIL_APP_PASSWORD`.
2. `vercel.json` programa dos tareas diarias: mantener Supabase activo (Supabase gratis pausa a los 7 días sin uso) y enviar recordatorios.

## 3. GitHub
- Secreto `SUPABASE_DB_URL` (cadena de conexión "Session pooler" de Supabase) para el respaldo diario. Los respaldos quedan 30 días como artefactos de la acción "Respaldo diario".
- Restaurar un respaldo: `pg_restore --clean --no-owner -d "$SUPABASE_DB_URL" fmisb-AAAA-MM-DD.dump`.

## Límites de los planes gratis (diciembre de 2026)
- Supabase: 500 MB de base de datos, 1 GB de archivos, sin respaldos automáticos (por eso el de GitHub).
- Vercel Hobby: 100 GB de tráfico al mes, uso personal no comercial.
