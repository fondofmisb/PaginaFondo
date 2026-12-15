"use client";

import { useActionState } from "react";
import { Button, Field, inputCls, Notice } from "@/components/ui";
import { PasswordInput } from "@/components/password-input";
import { changePassword, updateProfile } from "./actions";
import type { Profile } from "@/lib/auth";

export function ProfileForm({ p }: { p: Profile }) {
  const [state, action, pending] = useActionState(updateProfile, null);
  return (
    <form action={action} className="flex flex-col gap-3">
      <Field label="Nombre"><input value={p.full_name} disabled className={inputCls} /></Field>
      <Field label="Correo" hint="Para cambiarlo habla con el administrador."><input value={p.email} disabled className={inputCls} /></Field>
      <Field label="Celular"><input id="phone" name="phone" defaultValue={p.phone ?? ""} inputMode="tel" className={inputCls} /></Field>
      <Field label="Mi color en el tablero de la rifa"><input id="color" name="color" type="color" defaultValue={p.color} className="h-11 w-20 rounded-lg border border-line" /></Field>
      <label className="flex items-center gap-2 text-sm"><input id="reminders" name="reminders" type="checkbox" defaultChecked={p.reminders} /> Recibir recordatorios de aportes y sorteos por correo</label>
      {state?.error && <Notice tone="bad">{state.error}</Notice>}
      {state?.ok && <Notice>{state.ok}</Notice>}
      <Button disabled={pending}>Guardar</Button>
    </form>
  );
}

export function PasswordForm() {
  const [state, action, pending] = useActionState(changePassword, null);
  return (
    <form action={action} className="flex flex-col gap-3">
      <Field label="Nueva contraseña"><PasswordInput id="new-password" name="password" minLength={8} required autoComplete="new-password" /></Field>
      {state?.error && <Notice tone="bad">{state.error}</Notice>}
      {state?.ok && <Notice>{state.ok}</Notice>}
      <Button variant="outline" disabled={pending}>Cambiar contraseña</Button>
    </form>
  );
}
