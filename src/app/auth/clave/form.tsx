"use client";

import { useActionState } from "react";
import { Button, Field, inputCls, Notice } from "@/components/ui";
import { setPassword } from "../../login/actions";

export function PasswordForm({ needsConsent }: { needsConsent: boolean }) {
  const [state, action, pending] = useActionState(setPassword, null);
  return (
    <form action={action} className="flex flex-col gap-4">
      <Field label="Nueva contraseña" hint="Mínimo 8 caracteres">
        <input id="password" name="password" type="password" required minLength={8} autoComplete="new-password" className={inputCls} />
      </Field>
      <Field label="Repite la contraseña">
        <input id="confirm" name="confirm" type="password" required autoComplete="new-password" className={inputCls} />
      </Field>
      {needsConsent && (
        <label className="flex gap-2 text-sm items-start">
          <input id="consent" name="consent" type="checkbox" required className="mt-1" />
          <span>
            Autorizo al administrador del FMISB a tratar mis datos personales (nombre, cédula, contacto, aportes y saldos)
            solo para la gestión del fondo, conforme a la Ley 1581 de 2012.
          </span>
        </label>
      )}
      {state?.error && <Notice tone="bad">{state.error}</Notice>}
      <Button disabled={pending}>Guardar y entrar</Button>
    </form>
  );
}
