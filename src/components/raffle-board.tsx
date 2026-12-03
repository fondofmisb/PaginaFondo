"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button, cn, inputCls, Notice } from "./ui";

export type Ticket = { number: number; seller_id: string; buyer_name: string; paid: boolean };
export type Member = { id: string; full_name: string; color: string };

/**
 * Tablero 00–99. Los números libres están en gris; al registrar una venta se pinta con el color del socio.
 * mode "socio": toma números para sí mismo. mode "admin": puede registrar a nombre de cualquier socio.
 */
export function RaffleBoard({
  raffleId, tickets, members, me, mode, open, winning,
}: {
  raffleId: string; tickets: Ticket[]; members: Member[]; me: string; mode: "socio" | "admin"; open: boolean; winning: number | null;
}) {
  const router = useRouter();
  const [sel, setSel] = useState<number | null>(null);
  const [buyer, setBuyer] = useState("");
  const [seller, setSeller] = useState(me);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const byNum = new Map(tickets.map((t) => [t.number, t]));
  const color = (id: string) => members.find((m) => m.id === id)?.color ?? "#888";
  const name = (id: string) => members.find((m) => m.id === id)?.full_name ?? "Socio";
  const current = sel === null ? null : byNum.get(sel) ?? null;
  const canEdit = current && (mode === "admin" || current.seller_id === me);

  async function run(fn: () => PromiseLike<{ error: { message: string } | null }>) {
    setBusy(true); setErr(null);
    const { error } = await fn();
    setBusy(false);
    if (error) {
      setErr(error.message.includes("duplicate") ? "Otro socio acaba de tomar ese número." : error.message);
      router.refresh();
      return;
    }
    setSel(null); setBuyer(""); router.refresh();
  }
  const supabase = createClient();

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-10 gap-1" role="grid" aria-label="Tablero de números">
        {Array.from({ length: 100 }, (_, n) => {
          const t = byNum.get(n);
          return (
            <button key={n} type="button" onClick={() => { setSel(n); setErr(null); }}
              aria-label={`Número ${String(n).padStart(2, "0")}${t ? `, vendido por ${name(t.seller_id)}` : ", libre"}`}
              className={cn("num text-xs py-2 rounded-md cursor-pointer transition",
                !t && "bg-soft text-muted hover:bg-brand-soft",
                sel === n && "ring-2 ring-ink",
                winning === n && "ring-2 ring-gold font-bold")}
              style={t ? { background: t.seller_id === me ? color(me) : color(t.seller_id) + "CC", color: "#fff" } : undefined}>
              {String(n).padStart(2, "0")}
            </button>
          );
        })}
      </div>

      {sel !== null && (
        <div className="rounded-xl border border-line p-3 flex flex-col gap-2">
          <div className="font-semibold">Número {String(sel).padStart(2, "0")}</div>
          {current ? (
            <>
              <div className="text-sm">Vendido por <b>{name(current.seller_id)}</b>{(mode === "admin" || current.seller_id === me) && <> a <b>{current.buyer_name}</b></>}
                {" · "}{current.paid ? "pagado" : "pendiente de pago"}</div>
              {canEdit && open && (
                <div className="flex gap-2 flex-wrap">
                  <Button variant="outline" disabled={busy}
                    onClick={() => run(() => supabase.from("raffle_tickets").update({ paid: !current.paid }).eq("raffle_id", raffleId).eq("number", sel))}>
                    {current.paid ? "Marcar como no pagado" : "Marcar como pagado"}</Button>
                  <Button variant="danger" disabled={busy}
                    onClick={() => run(() => supabase.from("raffle_tickets").delete().eq("raffle_id", raffleId).eq("number", sel))}>Liberar número</Button>
                </div>
              )}
            </>
          ) : open ? (
            <form className="flex flex-col gap-2" onSubmit={(e) => {
              e.preventDefault();
              if (!buyer.trim()) return setErr("Escribe el nombre del comprador.");
              run(() => supabase.from("raffle_tickets").insert({ raffle_id: raffleId, number: sel, seller_id: mode === "admin" ? seller : me, buyer_name: buyer.trim() }));
            }}>
              {mode === "admin" && (
                <select id="seller" value={seller} onChange={(e) => setSeller(e.target.value)} className={inputCls} aria-label="Socio que vende">
                  {members.map((m) => <option key={m.id} value={m.id}>{m.full_name}</option>)}
                </select>
              )}
              <input id="buyer" value={buyer} onChange={(e) => setBuyer(e.target.value)} placeholder="Nombre del comprador" className={inputCls} />
              <Button disabled={busy}>Registrar venta</Button>
            </form>
          ) : <div className="text-sm text-muted">Número libre. La rifa ya no recibe ventas.</div>}
          {err && <Notice tone="bad">{err}</Notice>}
        </div>
      )}
    </div>
  );
}
