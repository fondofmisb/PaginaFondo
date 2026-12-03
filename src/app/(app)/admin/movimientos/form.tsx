"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Button, Field, inputCls, Notice } from "@/components/ui";
import { money, todayBogota } from "@/lib/format";
import { createClient } from "@/lib/supabase/client";
import { uploadFile } from "@/lib/upload";

const KINDS = [
  { k: "rendimiento", label: "Rendimiento de inversión", dist: "saldo", sign: 1 },
  { k: "rifa", label: "Utilidad de rifa", dist: "iguales", sign: 1 },
  { k: "interes", label: "Intereses (manual)", dist: "saldo", sign: 1 },
  { k: "gasto", label: "Gasto, comisión o impuesto", dist: "saldo", sign: -1 },
  { k: "retiro", label: "Retiro de un socio", dist: "socio", sign: -1 },
  { k: "ajuste", label: "Ajuste", dist: "socio", sign: 1 },
] as const;

export function FundTxForm({ members }: { members: { id: string; full_name: string; balance: number }[] }) {
  const router = useRouter();
  const [kind, setKind] = useState<(typeof KINDS)[number]["k"]>("rendimiento");
  const def = KINDS.find((x) => x.k === kind)!;
  const [dist, setDist] = useState<string>(def.dist);
  const [amount, setAmount] = useState(0);
  const [member, setMember] = useState(members[0]?.id ?? "");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: "ok" | "bad"; text: string } | null>(null);
  const signed = kind === "ajuste" ? amount : Math.abs(amount) * def.sign;

  const preview = useMemo(() => {
    const pos = members.map((m) => ({ ...m, b: Math.max(m.balance, 0) }));
    const total = pos.reduce((a, m) => a + m.b, 0);
    if (dist === "saldo") return pos.map((m) => ({ name: m.full_name, v: total ? (signed * m.b) / total : 0 }));
    if (dist === "iguales") return pos.map((m) => ({ name: m.full_name, v: signed / (pos.length || 1) }));
    return [];
  }, [members, dist, signed]);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setBusy(true); setMsg(null);
    try {
      const file = fd.get("support") as File;
      const support_path = file && file.size ? await uploadFile("soportes", "fondo", file) : null;
      const { error } = await createClient().from("fund_transactions").insert({
        kind, amount: signed, distribution: dist, member_id: dist === "socio" ? member : null,
        description: String(fd.get("description")).trim(), occurred_on: String(fd.get("occurred_on")), support_path,
      });
      if (error) throw new Error(error.message);
      setMsg({ tone: "ok", text: "Movimiento guardado y repartido." });
      (e.target as HTMLFormElement).reset(); setAmount(0);
      router.refresh();
    } catch (err) {
      setMsg({ tone: "bad", text: (err as Error).message });
    } finally { setBusy(false); }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <Field label="Tipo">
        <select id="kind" value={kind} onChange={(e) => { const k = e.target.value as typeof kind; setKind(k); setDist(KINDS.find((x) => x.k === k)!.dist); }} className={inputCls}>
          {KINDS.map((x) => <option key={x.k} value={x.k}>{x.label}</option>)}
        </select>
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Monto" hint={kind === "ajuste" ? "Negativo para restar" : def.sign < 0 ? "Se registra como salida" : undefined}>
          <input id="amount" type="number" step="1" required value={amount || ""} onChange={(e) => setAmount(Number(e.target.value))} className={inputCls} />
        </Field>
        <Field label="Fecha"><input id="occurred_on" name="occurred_on" type="date" defaultValue={todayBogota()} required className={inputCls} /></Field>
      </div>
      <Field label="Reparto">
        <select id="dist" value={dist} onChange={(e) => setDist(e.target.value)} className={inputCls}>
          <option value="saldo">Según el saldo de cada socio</option>
          <option value="iguales">Partes iguales</option>
          <option value="socio">Un solo socio</option>
          <option value="ninguno">No se reparte</option>
        </select>
      </Field>
      {dist === "socio" && (
        <Field label="Socio"><select id="member" value={member} onChange={(e) => setMember(e.target.value)} className={inputCls}>
          {members.map((m) => <option key={m.id} value={m.id}>{m.full_name}</option>)}</select></Field>
      )}
      <Field label="Descripción"><input id="description" name="description" required placeholder="Ej.: Rendimiento CDT Banco X enero" className={inputCls} /></Field>
      <Field label="Soporte (foto o PDF)"><input id="support" name="support" type="file" accept="image/*,application/pdf" className={inputCls} /></Field>
      {preview.length > 0 && signed !== 0 && (
        <div className="rounded-xl bg-soft p-3 text-sm">
          <div className="text-xs text-muted mb-1">Vista previa del reparto</div>
          {preview.map((p) => <div key={p.name} className="flex justify-between"><span>{p.name}</span><span className="num">{money(p.v)}</span></div>)}
        </div>
      )}
      {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}
      <Button disabled={busy}>Guardar movimiento</Button>
    </form>
  );
}
