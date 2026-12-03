import { RaffleBoard } from "@/components/raffle-board";
import { Card, Empty, Label, PageTitle, Pill, Row } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { dateLabel, money, pad2 } from "@/lib/format";

export const metadata = { title: "Rifas" };

export default async function RafflesPage() {
  const { supabase, profile } = await requireUser();
  const [{ data: raffles }, { data: members }] = await Promise.all([
    supabase.from("raffle_summary").select("*").order("draw_date", { ascending: false }).limit(12),
    supabase.from("member_directory").select("id, full_name, color").eq("is_member", true).eq("active", true),
  ]);
  const current = (raffles ?? []).find((r) => r.status === "abierta") ?? null;
  const past = (raffles ?? []).filter((r) => r.status !== "abierta");
  let tickets: { number: number; seller_id: string; buyer_name: string; paid: boolean }[] = [];
  let quota = 0, leftover: string | null = null, lottery: string | null = null;
  if (current) {
    const [{ data: t }, { data: r }] = await Promise.all([
      supabase.from("raffle_tickets").select("number, seller_id, buyer_name, paid").eq("raffle_id", current.raffle_id),
      supabase.from("raffles").select("quota_per_member, leftover_seller_id, lottery_name").eq("id", current.raffle_id).single(),
    ]);
    tickets = t ?? []; quota = r?.quota_per_member ?? 0; leftover = r?.leftover_seller_id ?? null; lottery = r?.lottery_name ?? null;
  }
  const mine = tickets.filter((t) => t.seller_id === profile.id).sort((a, b) => a.number - b.number);
  const memberCount = members?.length ?? 0;
  const myQuota = quota + (leftover === profile.id ? Math.max(0, 100 - quota * memberCount) : 0);
  const names = new Map((members ?? []).map((m) => [m.id, m.full_name]));

  return (
    <>
      <PageTitle>Rifas</PageTitle>
      {!current ? <Card><Empty>No hay una rifa abierta. El administrador la configura en los 5 días siguientes al último sorteo.</Empty></Card> : (
        <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr] items-start">
          <Card>
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <Label>Tablero 00–99</Label>
              <span className="text-xs text-muted">gris = libre · color = vendido</span>
            </div>
            <p className="text-sm text-muted">Toca un número libre para registrar la venta. Se pinta con tu color y nadie más lo puede tomar.</p>
            <RaffleBoard raffleId={current.raffle_id} tickets={tickets} members={members ?? []} me={profile.id} mode="socio" open winning={null} />
          </Card>
          <div className="flex flex-col gap-4">
            <Card tone="gold">
              <div className="flex items-center justify-between"><Label>Próximo sorteo</Label><Pill tone="gold">{dateLabel(current.draw_date)}</Pill></div>
              <div className="text-sm">Últimos dos números de {lottery || "la lotería que juegue ese día"}</div>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div>Boleta<div className="num text-lg">{money(current.ticket_price)}</div></div>
                <div>Premio hoy<div className="num text-lg">{money(current.prize)}</div></div>
                <div>Vendidas<div className="num text-lg">{current.sold} / 100</div></div>
                <div>Mi cupo<div className="num text-lg">{mine.length} / {myQuota}</div></div>
              </div>
            </Card>
            <Card>
              <Label>Mis ventas</Label>
              {mine.length === 0 ? <Empty>Todavía no has vendido números.</Empty> : mine.map((t) => (
                <Row key={t.number}><span><b className="num">{pad2(t.number)}</b> · {t.buyer_name}</span><Pill tone={t.paid ? "ok" : "warn"}>{t.paid ? "Pagada" : "Debe"}</Pill></Row>
              ))}
            </Card>
          </div>
        </div>
      )}
      <Card>
        <Label>Resultados</Label>
        {past.length === 0 ? <Empty>Aún no hay sorteos.</Empty> : past.map((r) => (
          <Row key={r.raffle_id}>
            <span>{dateLabel(r.draw_date)} · número <b className="num">{r.winning_number === null ? "—" : pad2(r.winning_number)}</b></span>
            <span className="text-right text-sm">{r.winner_seller_id ? <>Vendió {names.get(r.winner_seller_id) ?? "un socio"}<br /><span className="text-muted">premio {money(r.prize)}</span></> : <span className="text-muted">Sin ganador</span>}</span>
          </Row>
        ))}
      </Card>
    </>
  );
}
