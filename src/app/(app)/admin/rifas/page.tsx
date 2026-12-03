import { RaffleBoard } from "@/components/raffle-board";
import { Card, Empty, Label, Notice, PageTitle, Pill, Row } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { dateLabel, money, pad2, todayBogota } from "@/lib/format";
import { NewRaffleForm, ResultForm } from "./forms";

export const metadata = { title: "Rifas" };

/** Próxima fecha de sorteo: día 16 o último día del mes. */
function nextDrawDate(today: string) {
  const [y, m, d] = today.split("-").map(Number);
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  if (d <= 16) return `${y}-${pad2(m)}-16`;
  if (d <= last) return `${y}-${pad2(m)}-${pad2(last)}`;
  return today;
}

export default async function AdminRafflesPage({ searchParams }: { searchParams: Promise<{ ok?: string }> }) {
  const { ok } = await searchParams;
  const { supabase, profile } = await requireAdmin();
  const [{ data: raffles }, { data: members }] = await Promise.all([
    supabase.from("raffle_summary").select("*").order("draw_date", { ascending: false }).limit(12),
    supabase.from("member_directory").select("id, full_name, color").eq("is_member", true).eq("active", true).order("full_name"),
  ]);
  const current = (raffles ?? []).find((r) => r.status === "abierta");
  const m = members ?? [];
  const quota = m.length ? Math.floor(100 / m.length) : 0;
  const tickets = current ? (await supabase.from("raffle_tickets").select("number, seller_id, buyer_name, paid").eq("raffle_id", current.raffle_id)).data ?? [] : [];
  const bySeller = m.map((x) => ({ ...x, sold: tickets.filter((t) => t.seller_id === x.id).length, unpaid: tickets.filter((t) => t.seller_id === x.id && !t.paid).length }));
  const names = new Map(m.map((x) => [x.id, x.full_name]));

  return (
    <>
      <PageTitle>Rifas</PageTitle>
      {ok && <Notice>{ok}</Notice>}
      {current ? (
        <>
          <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
            <Card tone="gold"><Label>Sorteo</Label><div className="font-display text-lg font-bold">{dateLabel(current.draw_date)}</div></Card>
            <Card><Label>Vendidas</Label><div className="num text-lg">{current.sold} / 100</div></Card>
            <Card><Label>Recaudo</Label><div className="num text-lg">{money(current.collected)}</div></Card>
            <Card><Label>Premio (50%)</Label><div className="num text-lg">{money(current.prize)}</div></Card>
          </div>
          <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr] items-start">
            <Card><Label>Tablero de ventas</Label><RaffleBoard raffleId={current.raffle_id} tickets={tickets} members={m} me={profile.id} mode="admin" open winning={null} /></Card>
            <div className="flex flex-col gap-4">
              <Card><Label>Registrar resultado</Label><ResultForm raffleId={current.raffle_id} /></Card>
              <Card><Label>Ventas por socio</Label>
                {bySeller.map((s) => <Row key={s.id}><span className="flex items-center gap-2"><span className="w-3 h-3 rounded-full" style={{ background: s.color }} />{s.full_name}</span>
                  <span className="text-sm">{s.sold} vendidas{s.unpaid > 0 && <> · <span className="text-warn">{s.unpaid} sin pagar</span></>}</span></Row>)}
              </Card>
            </div>
          </div>
        </>
      ) : (
        <Card><Label>Abrir nueva rifa</Label>
          {m.length === 0 ? <Empty>Primero crea los socios.</Empty> :
            <NewRaffleForm suggested={nextDrawDate(todayBogota())} quota={quota} members={m} leftover={100 - quota * m.length} />}
        </Card>
      )}
      <Card>
        <Label>Historial</Label>
        {(raffles ?? []).filter((r) => r.status !== "abierta").map((r) => (
          <Row key={r.raffle_id}>
            <span>{dateLabel(r.draw_date)} · <b className="num">{r.winning_number === null ? "—" : pad2(r.winning_number)}</b></span>
            <span className="text-sm text-right">{r.winner_seller_id ? <>Vendió {names.get(r.winner_seller_id)} a {r.winner_buyer} · premio {money(r.prize)}</> : <span className="text-muted">Sin ganador</span>}
              <br /><span className="text-muted">recaudo {money(r.collected)}</span></span>
          </Row>
        ))}
        {(raffles ?? []).filter((r) => r.status !== "abierta").length === 0 && <Empty>Aún no hay sorteos cerrados.</Empty>}
        <Pill tone="neutral">Los sobrantes y el cupo se definen al abrir cada rifa</Pill>
      </Card>
    </>
  );
}
