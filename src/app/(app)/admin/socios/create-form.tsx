"use client";

import { useActionState } from "react";
import { Button, Field, inputCls, Notice } from "@/components/ui";
import { createMember } from "./actions";

export function CreateMemberForm() {
  const [state, action, pending] = useActionState(createMember, null);
  return (
    <form action={action} className="flex flex-col gap-3">
      <Field label="Nombre completo"><input id="full_name" name="full_name" required className={inputCls} /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Cédula"><input id="cedula" name="cedula" inputMode="numeric" className={inputCls} /></Field>
        <Field label="Celular"><input id="phone" name="phone" inputMode="tel" className={inputCls} /></Field>
      </div>
      <Field label="Correo" hint="Le llega la invitación para crear su contraseña y aceptar el tratamiento de datos."><input id="email" name="email" type="email" required className={inputCls} /></Field>
      <Field label="Rol">
        <select id="role" name="role" className={inputCls}><option value="socio">Socio</option><option value="admin">Administrador</option></select>
      </Field>
      {state?.error && <Notice tone="bad">{state.error}</Notice>}
      {state?.ok && <Notice>{state.ok}</Notice>}
      <Button disabled={pending}>{pending ? "Creando…" : "Crear y enviar invitación"}</Button>
    </form>
  );
}
