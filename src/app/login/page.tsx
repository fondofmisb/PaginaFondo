import { Logo, Notice } from "@/components/ui";
import { LoginForm } from "./form";

export const metadata = { title: "Entrar" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <main className="min-h-dvh grid place-items-center px-4 py-10">
      <div className="w-full max-w-sm flex flex-col gap-6">
        <div className="flex items-center gap-3">
          <Logo size={48} />
          <div>
            <div className="font-display text-2xl font-bold">FMISB</div>
            <div className="text-sm text-muted">Fondo Monetario de Inversiones Sánchez Barón</div>
          </div>
        </div>
        <div className="bg-surface border border-line rounded-2xl p-5 flex flex-col gap-4">
          {error === "inactivo" && <Notice tone="bad">Tu cuenta está desactivada. Habla con el administrador.</Notice>}
          {error === "enlace" && <Notice tone="bad">El enlace venció o ya se usó. Pide uno nuevo.</Notice>}
          <LoginForm />
        </div>
      </div>
    </main>
  );
}
