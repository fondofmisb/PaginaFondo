"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Button, Field, inputCls, Notice } from "@/components/ui";
import { login } from "./actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(login, null);
  return (
    <form action={action} className="flex flex-col gap-4">
      <Field label="Correo">
        <input id="email" name="email" type="email" required autoComplete="email" className={inputCls} />
      </Field>
      <Field label="Contraseña">
        <input id="password" name="password" type="password" required autoComplete="current-password" className={inputCls} />
      </Field>
      {state?.error && <Notice tone="bad">{state.error}</Notice>}
      <Button disabled={pending}>{pending ? "Entrando…" : "Entrar"}</Button>
      <Link href="/recuperar" className="text-sm text-brand text-center">Olvidé mi contraseña</Link>
    </form>
  );
}
