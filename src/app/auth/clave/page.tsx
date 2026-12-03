import { requireUser } from "@/lib/auth";
import { PasswordForm } from "./form";

export const metadata = { title: "Crear contraseña" };

export default async function SetPasswordPage() {
  const { profile } = await requireUser();
  return (
    <main className="min-h-dvh grid place-items-center px-4 py-10">
      <div className="w-full max-w-sm bg-surface border border-line rounded-2xl p-5 flex flex-col gap-4">
        <h1 className="font-display text-xl font-bold">Hola, {profile.full_name.split(" ")[0]}</h1>
        <p className="text-sm text-muted">Crea tu contraseña para entrar al fondo.</p>
        <PasswordForm needsConsent={!profile.data_consent_at} />
      </div>
    </main>
  );
}
