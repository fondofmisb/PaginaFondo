"use client";

import { useActionState, useState } from "react";
import { Button, Field, inputCls, Notice } from "@/components/ui";
import { loanPayment, money } from "@/lib/format";
import { requestLoan } from "./actions";

export function LoanSimulator({ rate }: { rate: number }) {
  const [amount, setAmount] = useState(1000000);
  const [n, setN] = useState(6);
  const [state, action, pending] = useActionState(requestLoan, null);
  const pay = amount > 0 && n > 0 ? loanPayment(amount, n, rate) : 0;
  return (
    <form action={action} className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-3">
        <Field label="Monto"><input id="amount" name="amount" type="number" min={10000} step={10000} value={amount} onChange={(e) => setAmount(Number(e.target.value))} className={inputCls} /></Field>
        <Field label="Cuotas (meses)"><input id="installments" name="installments" type="number" min={1} max={60} value={n} onChange={(e) => setN(Number(e.target.value))} className={inputCls} /></Field>
      </div>
      <div className="flex items-end justify-between rounded-xl bg-soft p-3">
        <div className="text-sm text-muted">Cuota aproximada<br /><span className="text-xs">tasa {rate.toFixed(2).replace(".", ",")}% mensual</span></div>
        <div className="text-right"><div className="num text-xl">{money(pay)}</div><div className="text-xs text-muted">intereses totales {money(pay * n - amount)}</div></div>
      </div>
      <Field label="Mensaje para el administrador (opcional)"><textarea id="message" name="message" rows={2} className={inputCls} /></Field>
      {state?.error && <Notice tone="bad">{state.error}</Notice>}
      {state?.ok && <Notice>{state.ok}</Notice>}
      <Button disabled={pending}>Enviar solicitud</Button>
    </form>
  );
}
