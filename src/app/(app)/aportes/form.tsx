"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Field, inputCls, Notice } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";
import { uploadFile } from "@/lib/upload";

const METHODS = ["Nequi", "Bancolombia", "Daviplata", "Efectivo", "Otro"];

export function ContributionForm({ memberId, defaultAmount, period, retryId }: { memberId: string; defaultAmount: number; period: string; retryId?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: "ok" | "bad"; text: string } | null>(null);
  const [method, setMethod] = useState("Nequi");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const file = form.get("receipt") as File;
    if (!file || !file.size) return setMsg({ tone: "bad", text: "Sube la foto o el PDF del comprobante." });
    setBusy(true); setMsg(null);
    try {
      const receipt_path = await uploadFile("comprobantes", memberId, file);
      const supabase = createClient();
      const row = {
        amount: Number(form.get("amount")),
        paid_on: String(form.get("paid_on")),
        period: String(form.get("period")) + "-01",
        method,
        receipt_path,
      };
      const { error } = retryId
        ? await supabase.from("contributions").update({ ...row, status: "pendiente", review_note: null }).eq("id", retryId)
        : await supabase.from("contributions").insert({ ...row, member_id: memberId });
      if (error) throw new Error("No se pudo registrar el aporte.");
      setMsg({ tone: "ok", text: "Aporte enviado. El administrador lo revisará pronto." });
      (e.target as HTMLFormElement).reset();
      router.refresh();
    } catch (err) {
      setMsg({ tone: "bad", text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-3">
        <Field label="Monto"><input id="amount" name="amount" type="number" min={1} step={1} defaultValue={defaultAmount || ""} required className={inputCls} /></Field>
        <Field label="Mes del aporte"><input id="period" name="period" type="month" defaultValue={period.slice(0, 7)} required className={inputCls} /></Field>
      </div>
      <Field label="Fecha de la transferencia"><input id="paid_on" name="paid_on" type="date" required className={inputCls} /></Field>
      <div className="flex flex-col gap-1 text-sm">
        <span className="font-semibold">Medio de pago</span>
        <div className="flex flex-wrap gap-2">
          {METHODS.map((m) => (
            <button type="button" key={m} onClick={() => setMethod(m)}
              className={`px-3 py-1.5 rounded-lg border text-sm cursor-pointer ${method === m ? "bg-brand-soft border-brand text-brand font-semibold" : "border-line"}`}>{m}</button>
          ))}
        </div>
      </div>
      <Field label="Comprobante de pago" hint="Foto o PDF. Las fotos se comprimen antes de subirlas.">
        <input id="receipt" name="receipt" type="file" accept="image/*,application/pdf" required className={inputCls} />
      </Field>
      {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}
      <Button disabled={busy}>{busy ? "Enviando…" : retryId ? "Reenviar aporte" : "Enviar para validación"}</Button>
    </form>
  );
}
