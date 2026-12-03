"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Button, Field, inputCls, Notice } from "@/components/ui";
import { sendReset } from "../login/actions";

export default function RecoverPage() {
  const [state, action, pending] = useActionState(sendReset, null);
  return (
    <main className="min-h-dvh grid place-items-center px-4 py-10">
      <form action={action} className="w-full max-w-sm bg-surface border border-line rounded-2xl p-5 flex flex-col gap-4">
        <h1 className="font-display text-xl font-bold">Recuperar contraseña</h1>
        <Field label="Correo">
          <input id="email" name="email" type="email" required className={inputCls} />
        </Field>
        {state?.ok && <Notice>{state.ok}</Notice>}
        <Button disabled={pending}>Enviar enlace</Button>
        <Link href="/login" className="text-sm text-brand text-center">Volver</Link>
      </form>
    </main>
  );
}
