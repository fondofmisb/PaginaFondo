import { Button, Card, Empty, Label, PageTitle, Pill } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { dateTimeLabel } from "@/lib/format";
import { signedUrls } from "@/lib/storage";
import { vote } from "./actions";

export const metadata = { title: "Votaciones" };

export default async function PollsPage() {
  const { supabase, profile } = await requireUser();
  const [{ data: polls }, { data: results }, { data: mine }] = await Promise.all([
    supabase.from("polls").select("*").order("created_at", { ascending: false }),
    supabase.from("poll_results").select("*"),
    supabase.from("poll_votes").select("poll_id, choice").eq("member_id", profile.id),
  ]);
  const res = new Map((results ?? []).map((r) => [r.poll_id, r]));
  const myVote = new Map((mine ?? []).map((v) => [v.poll_id, v.choice]));
  const imgs = await signedUrls(supabase, "votaciones", (polls ?? []).map((p) => p.image_path));
  const now = new Date().toISOString();

  return (
    <>
      <PageTitle>Votaciones</PageTitle>
      {(polls ?? []).length === 0 && <Card><Empty>No hay votaciones todavía.</Empty></Card>}
      <div className="grid gap-4 md:grid-cols-2 items-start">
        {(polls ?? []).map((p) => {
          const r = res.get(p.id) ?? { yes: 0, no: 0, eligible: 0 };
          const open = p.status === "abierta" && p.closes_at > now;
          const voted = myVote.has(p.id);
          const total = r.yes + r.no;
          const img = p.image_path ? imgs[p.image_path] : p.image_url;
          const approved = r.yes > r.eligible / 2;
          return (
            <Card key={p.id} tone={open ? "brand" : undefined}>
              <div className="flex items-center justify-between gap-2">
                <Label>{open ? "Abierta" : "Cerrada"}</Label>
                {open ? <Pill tone="warn">Cierra {dateTimeLabel(p.closes_at)}</Pill> : <Pill tone={approved ? "ok" : "bad"}>{approved ? "Aprobada" : "No aprobada"} {r.yes}–{r.no}</Pill>}
              </div>
              <div className="font-semibold">{p.question}</div>
              {p.description && <p className="text-sm whitespace-pre-line">{p.description}</p>}
              {img && (
                // eslint-disable-next-line @next/next/no-img-element -- imágenes externas por enlace
                <img src={img} alt="Imagen de la propuesta" className="rounded-xl max-h-64 object-cover w-full" />
              )}
              {p.link_url && <a href={p.link_url} target="_blank" rel="noopener noreferrer" className="text-sm text-brand underline break-all">Ver más información</a>}
              {open && profile.is_member && !voted && (
                <form action={vote} className="grid grid-cols-2 gap-2">
                  <input type="hidden" name="poll" value={p.id} />
                  <Button name="choice" value="si">Sí</Button>
                  <Button name="choice" value="no" variant="outline">No</Button>
                </form>
              )}
              {voted && <div className="text-sm">Votaste <b>{myVote.get(p.id) ? "Sí" : "No"}</b>.</div>}
              <div className="flex flex-col gap-1">
                <div className="h-2 rounded bg-soft overflow-hidden flex">
                  <div className="h-full bg-brand" style={{ width: `${r.eligible ? (r.yes / r.eligible) * 100 : 0}%` }} />
                  <div className="h-full bg-bad" style={{ width: `${r.eligible ? (r.no / r.eligible) * 100 : 0}%` }} />
                </div>
                <div className="text-xs text-muted">{total} de {r.eligible} socios han votado · se aprueba con más de la mitad de los socios</div>
              </div>
            </Card>
          );
        })}
      </div>
    </>
  );
}
