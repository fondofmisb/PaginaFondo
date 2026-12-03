"use client";

import { useActionState, useState } from "react";
import { Button, Field, inputCls, Notice } from "@/components/ui";
import { loanPayment, money } from "@/lib/format";
import { decideLoan } from "./actions";

export function DecideForm({ loan }: { loan: { id: string; amount: number; installments: number; monthly_rate: number } }) {
  const [state, action, pending] = useActionState(decideLoan, null);
  const [a, setA] = useState(loan.amount);
  const [n, setN] = useState(loan.installments);
  const [r, setR] = useState(loan.monthly_rate);
  const changed = a !== loan.amount || n !== loan.installments || r !== loan.monthly_rate;
  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="loan" value={loan.id} />
      <div className="grid grid-cols-3 gap-2">
        <Field label="Monto"><input name="amount" type="number" value={a} onChange={(e) => setA(Number(e.target.value))} className={inputCls} /></Field>
        <Field label="Cuotas"><input name="installments" type="number" min={1} max={60} value={n} onChange={(e) => setN(Number(e.target.value))} className={inputCls} /></Field>
        <Field label="Tasa % mes"><input name="rate" type="number" step="0.0001" value={r} onChange={(e) => setR(Number(e.target.value))} className={inputCls} /></Field>
      </div>
      <div className="text-sm text-muted">Cuota: <span className="num text-ink">{money(loanPayment(a, n, r))}</span></div>
      <Field label="Mensaje para el socio (opcional)"><textarea name="message" rows={2} className={inputCls} /></Field>
      {state?.error && <Notice tone="bad">{state.error}</Notice>}
      {state?.ok && <Notice>{state.ok}</Notice>}
      <div className="grid grid-cols-3 gap-2">
        <Button name="action" value="aprobar" disabled={pending || changed} title={changed ? "Si cambiaste algo, usa Modificar y devolver" : undefined}>Aprobar</Button>
        <Button name="action" value="devolver" variant="outline" disabled={pending || !changed}>Modificar y devolver</Button>
        <Button name="action" value="negar" variant="danger" disabled={pending}>Negar</Button>
      </div>
    </form>
  );
}
