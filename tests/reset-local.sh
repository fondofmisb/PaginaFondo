cd "$(dirname "$0")/.." && SUPABASE_INTERNAL_IMAGE_REGISTRY=docker.io npx supabase@2 db reset >/tmp/reset.log 2>&1 || { tail -5 /tmp/reset.log; exit 1; }
curl -s -X DELETE http://127.0.0.1:54324/api/v1/messages >/dev/null
node --env-file=.env.local scripts/crear-admin.mjs "Victor Manuel Sánchez" victor@prueba.local Clave-Prueba-2026
