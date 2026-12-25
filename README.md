# FMISB · Plataforma del fondo

Plataforma web del **Fondo Monetario de Inversiones Sánchez Barón**: aportes con comprobante, saldos, movimientos, rifas, préstamos entre socios, votaciones de inversión, extractos en PDF, cierre de mes y registro de cambios.

- **Página:** Next.js 16 (App Router) + Tailwind 4
- **Base de datos, inicio de sesión y archivos:** Supabase (Postgres con seguridad por filas)
- **Despliegue:** Vercel (plan Hobby)
- **Copias de seguridad:** GitHub Actions, diario

Las reglas del fondo están en [docs/reglas-del-fondo.md](docs/reglas-del-fondo.md) y la puesta en marcha en [docs/puesta-en-marcha.md](docs/puesta-en-marcha.md).

## Trabajar con agentes (T3 Code, Codex, Antigravity, Claude)

El contexto y las reglas para los agentes están en [AGENTS.md](AGENTS.md). `t3.json` deja listos en T3 Code los botones de instalar, abrir la página y revisar el código.

## Desarrollo local

Requiere Node 22 y Docker.

```bash
npm install
npx supabase start            # Supabase local con las migraciones de supabase/migrations
cp .env.example .env.local    # llena con los valores que imprime `npx supabase status`
node --env-file=.env.local scripts/crear-admin.mjs "Nombre" correo@ejemplo.com Clave-Temporal
npm run dev
```

Los correos locales (invitaciones) se ven en Mailpit: http://127.0.0.1:54324

## Pruebas

```bash
# Reglas de la base de datos (repartos, cupos de rifa, préstamos, votos, cierre) en un Postgres limpio:
psql -f supabase/tests/stubs.sql -f supabase/migrations/*.sql -f supabase/tests/escenario.sql

# Prueba de punta a punta con el navegador (Supabase local + npm run dev):
bash tests/reset-local.sh && node tests/e2e.js
```

## Estructura

| Carpeta | Qué hay |
|---|---|
| `supabase/migrations` | Tablas, reglas de reparto, préstamos, rifas, cierre de mes, seguridad por filas y registro de cambios |
| `src/app/(app)` | Pantallas del socio (`/inicio`, `/aportes`, …) |
| `src/app/(app)/admin` | Pantallas del administrador |
| `src/app/api/extracto` | Extracto mensual en PDF |
| `src/app/api/cron` | Tareas diarias: mantener Supabase activo y recordatorios por correo |
| `.github/workflows/respaldo.yml` | Copia de seguridad diaria de la base |
