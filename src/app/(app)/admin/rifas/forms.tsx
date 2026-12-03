"use client";

import { useActionState } from "react";
import { Button, Field, inputCls, Notice } from "@/components/ui";
import { createRaffle, registerResult } from "./actions";

export function NewRaffleForm({ suggested, quota, members, leftover }: { suggested: string; quota: number; members: { id: string; full_name: string }[]; leftover: number }) {
  const [state, action, pending] = useActionState(createRaffle, null);
  return (
    <form action={action} className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-3">
        <Field label="Fecha del sorteo" hint="Día 16 o último día del mes"><input name="draw_date" type="date" defaultValue={suggested} required className={inputCls} /></Field>
        <Field label="Valor de la boleta"><input name="ticket_price" type="number" min={1} step={500} required className={inputCls} /></Field>
        <Field label="Cupo por socio" hint={`100 ÷ socios = ${quota}`}><input name="quota" type="number" min={1} max={100} defaultValue={quota} required className={inputCls} /></Field>
        <Field label="Lotería (opcional)"><input name="lottery_name" placeholder="La que juegue ese día" className={inputCls} /></Field>
      </div>
      <Field label={`Quién vende los sobrantes (${leftover})`}>
        <select name="leftover" className={inputCls}><option value="">Nadie</option>{members.map((m) => <option key={m.id} value={m.id}>{m.full_name}</option>)}</select>
      </Field>
      <p className="text-xs text-muted">El premio es el 50% de lo recaudado y se calcula solo.</p>
      {state?.error && <Notice tone="bad">{state.error}</Notice>}
      {state?.ok && <Notice>{state.ok}</Notice>}
      <Button disabled={pending}>Abrir rifa</Button>
    </form>
  );
}

export function ResultForm({ raffleId }: { raffleId: string }) {
  const [state, action, pending] = useActionState(registerResult, null);
  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="raffle" value={raffleId} />
      <div className="grid grid-cols-2 gap-3">
        <Field label="Número de la lotería" hint="Se toman los dos últimos"><input name="lottery_result" inputMode="numeric" required placeholder="4341" className={inputCls} /></Field>
        <Field label="Lotería"><input name="lottery_name" placeholder="Ej.: Lotería de Bogotá" className={inputCls} /></Field>
      </div>
      {state?.error && <Notice tone="bad">{state.error}</Notice>}
      {state?.ok && <Notice>{state.ok}</Notice>}
      <Button disabled={pending}>Confirmar resultado y cerrar</Button>
    </form>
  );
}
