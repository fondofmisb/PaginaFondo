# FMISB · guía para agentes

Este archivo lo leen Codex, Antigravity y Claude Code (`CLAUDE.md` solo lo importa). Es la única fuente de contexto: si una regla cambia, se edita aquí y no en archivos aparte por agente.

## Qué es

Plataforma web de un fondo familiar de ahorro e inversión: aportes con comprobante, saldos, rifas, préstamos, votaciones, extractos en PDF y cierre de mes. Hay dos roles, administrador y socio. **Está publicada y en uso** en https://fmisb.vercel.app.

- Next.js 16 (App Router), React 19, Tailwind 4, TypeScript. Supabase (Postgres, Auth, Storage). Vercel Hobby.
- Interfaz, mensajes, documentación y commits en español. Tablas, funciones y variables en inglés.
- Colores: verde `#0F6B57` y dorado `#C8963E`.

Antes de tocar dinero, rifas, préstamos o votos, lee [docs/reglas-del-fondo.md](docs/reglas-del-fondo.md). Esas reglas las definió el fondo: no las cambies sin que la persona lo pida.

## Reglas de trabajo

1. **No hagas push a `main`.** Cada push a `main` se publica solo en producción. Trabaja en una rama y abre un pull request; la persona decide cuándo unirlo.
2. **Un agente por rama.** Si Codex y Antigravity trabajan a la vez, cada uno va en su propia rama o worktree.
3. **El repositorio es público.** Nunca subas claves, `.env.local`, volcados de la base, ni datos personales (cédulas, teléfonos, correos, comprobantes, contrato).
4. **No uses producción para probar.** `.env.local` apunta a Supabase local. No ejecutes SQL, migraciones ni `scripts/crear-admin.mjs` contra producción sin permiso explícito.
5. **Cuentas del fondo.** GitHub, Supabase y Vercel de este proyecto son los del fondo. No crees recursos en cuentas de otros clientes.

## Cómo está armado

- Las reglas de negocio viven en la base (`supabase/migrations`): repartos, cupos de rifa, cuotas, votos y cierre son funciones y disparadores de Postgres. La pantalla no debe recalcularlas por su cuenta.
- Los cambios de esquema van en una migración **nueva**. Las que ya existen están aplicadas en producción y no se editan. Unir un pull request publica la página, pero no aplica migraciones: hay que avisarle a la persona.
- Toda tabla nueva lleva seguridad por filas (RLS): un socio solo ve lo suyo.
- `src/lib/auth.ts`: `requireUser()` y `requireAdmin()`. Úsalas en cada página y acción del servidor.
- `src/lib/supabase/server.ts` contiene el cliente con llave de servicio, que se salta RLS. Solo en el servidor y después de `requireAdmin()` o en las tareas de `/api/cron`.
- `src/proxy.ts` redirige al login. Reemplaza al antiguo `middleware.ts`.

## Comandos

Node 22. La base local necesita Docker. Instalación paso a paso en [README.md](README.md).

| Para | Comando |
|---|---|
| Instalar | `npm ci` |
| Base local | `npx supabase start` |
| Abrir la página | `npm run dev` (http://localhost:3000) |
| Revisar tipos | `npx tsc --noEmit` |
| Revisar estilo | `npx eslint src` |
| Compilar | `npm run build` |

Antes de abrir un pull request deben pasar tipos, estilo y compilación. `npm run lint` también revisa `tests/e2e.js`, que hoy marca 4 errores conocidos por usar `require()`.

Las pruebas de punta a punta (`tests/reset-local.sh` y `tests/e2e.js`) **borran la base local** y necesitan Bash (en Windows, Git Bash o WSL) y Playwright.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
