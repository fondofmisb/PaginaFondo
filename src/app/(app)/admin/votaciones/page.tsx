import { revalidatePath } from "next/cache";
import { Button, Card, Empty, Label, PageTitle, Pill } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { dateTimeLabel } from "@/lib/format";
import { NewPollForm } from "./form";

export const metadata = { title: "Votaciones" };

async function closePoll(fd: FormData) {
  "use server";
  const { supabase } = await requireAdmin();
  await supabase.from("polls").update({ status: "cerrada" }).eq("id", String(fd.get("id")));
  revalidatePath("/admin/votaciones");
}

export default async function AdminPollsPage() {
  const { supabase } = await requireAdmin();
  const [{ data: polls }, { data: results }, { data: votes }, { data: members }] = await Promise.all([
    supabase.from("polls").select("*").order("created_at", { ascending: false }),
    supabase.from("poll_results").select("*"),
    supabase.from("poll_votes").select("poll_id, member_id"),
    supabase.from("profiles").select("id, full_name").eq("is_member", true).eq("active", true),
  ]);
  const res = new Map((results ?? []).map((r) => [r.poll_id, r]));
  return (
    <>
      <PageTitle>Votaciones</PageTitle>
      <div className="grid gap-4 lg:grid-cols-[1fr_1.2fr] items-start">
        <Card><Label>Nueva votación</Label><NewPollForm /></Card>
        <div className="flex flex-col gap-4">
          {(polls ?? []).length === 0 && <Card><Empty>No hay votaciones.</Empty></Card>}
          {(polls ?? []).map((p) => {
            const r = res.get(p.id) ?? { yes: 0, no: 0, eligible: 0 };
            const voted = new Set((votes ?? []).filter((v) => v.poll_id === p.id).map((v) => v.member_id));
            const missing = (members ?? []).filter((m) => !voted.has(m.id)).map((m) => m.full_name);
            const open = p.status === "abierta" && p.closes_at > new Date().toISOString();
            return (
              <Card key={p.id}>
                <div className="flex justify-between gap-2"><b>{p.question}</b><Pill tone={open ? "warn" : r.yes > r.eligible / 2 ? "ok" : "bad"}>{open ? "Abierta" : r.yes > r.eligible / 2 ? "Aprobada" : "No aprobada"}</Pill></div>
                <div className="text-sm">Sí <b>{r.yes}</b> · No <b>{r.no}</b> · {r.eligible} socios · cierra {dateTimeLabel(p.closes_at)}</div>
                {open && missing.length > 0 && <div className="text-xs text-muted">Faltan por votar: {missing.join(", ")}</div>}
                {p.status === "abierta" && <form action={closePoll}><input type="hidden" name="id" value={p.id} /><Button variant="ghost" className="text-xs">Cerrar votación ahora</Button></form>}
              </Card>
            );
          })}
        </div>
      </div>
    </>
  );
}
