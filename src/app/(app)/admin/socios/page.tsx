import { Button, Card, Empty, inputCls, Label, Notice, PageTitle, Pill } from "@/components/ui";
import { requireAdmin, type Profile } from "@/lib/auth";
import { money } from "@/lib/format";
import { resendInvite, updateMember } from "./actions";
import { CreateMemberForm } from "./create-form";

export const metadata = { title: "Socios" };

export default async function MembersPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const { ok, error } = await searchParams;
  const { supabase } = await requireAdmin();
  const [{ data: profiles }, { data: balances }] = await Promise.all([
    supabase.from("profiles").select("*").order("active", { ascending: false }).order("full_name"),
    supabase.from("member_balances").select("member_id, balance"),
  ]);
  const bal = new Map((balances ?? []).map((b) => [b.member_id, Number(b.balance)]));
  const list = (profiles ?? []) as Profile[];
  return (
    <>
      <PageTitle>Socios ({list.filter((p) => p.active && p.is_member).length})</PageTitle>
      {ok && <Notice>{ok}</Notice>}
      {error && <Notice tone="bad">{error}</Notice>}
      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr] items-start">
        <div className="flex flex-col gap-3">
          {list.length === 0 && <Card><Empty>Aún no hay socios.</Empty></Card>}
          {list.map((p) => (
            <Card key={p.id}>
              <details>
                <summary className="flex items-center justify-between gap-2 cursor-pointer list-none">
                  <span className="flex items-center gap-2 min-w-0">
                    <span className="w-3 h-3 rounded-full shrink-0" style={{ background: p.color }} />
                    <span className="truncate font-semibold">{p.full_name}</span>
                    {p.role === "admin" && <Pill tone="gold">Admin</Pill>}
                  </span>
                  <span className="flex items-center gap-2">
                    {p.is_member && <span className="num money text-sm">{money(bal.get(p.id))}</span>}
                    {!p.active ? <Pill tone="bad">Inactivo</Pill> : !p.data_consent_at ? <Pill tone="warn">Invitado</Pill> : <Pill tone="ok">Activo</Pill>}
                  </span>
                </summary>
                <form action={updateMember} className="grid gap-2 sm:grid-cols-2 mt-3">
                  <input type="hidden" name="id" value={p.id} />
                  <input name="full_name" defaultValue={p.full_name} aria-label="Nombre" className={inputCls} />
                  <input name="cedula" defaultValue={p.cedula ?? ""} placeholder="Cédula" aria-label="Cédula" className={inputCls} />
                  <input name="phone" defaultValue={p.phone ?? ""} placeholder="Celular" aria-label="Celular" className={inputCls} />
                  <select name="role" defaultValue={p.role} aria-label="Rol" className={inputCls}><option value="socio">Socio</option><option value="admin">Administrador</option></select>
                  <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="is_member" defaultChecked={p.is_member} /> Es socio (aporta y vota)</label>
                  <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="active" defaultChecked={p.active} /> Cuenta activa</label>
                  <div className="text-xs text-muted sm:col-span-2">{p.email}</div>
                  <Button variant="outline" className="sm:col-span-2">Guardar cambios</Button>
                </form>
                {!p.data_consent_at && (
                  <form action={resendInvite} className="mt-2"><input type="hidden" name="email" value={p.email} /><Button variant="ghost" className="text-xs">Reenviar invitación</Button></form>
                )}
              </details>
            </Card>
          ))}
        </div>
        <Card><Label>Crear socio</Label><CreateMemberForm /></Card>
      </div>
    </>
  );
}
