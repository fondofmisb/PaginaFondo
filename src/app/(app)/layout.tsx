import { LogOut } from "lucide-react";
import Link from "next/link";
import { HideMoneyToggle } from "@/components/hide-money";
import { Sidebar, TabBar } from "@/components/nav";
import { Logo } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { logout } from "../login/actions";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { supabase, profile } = await requireUser();
  const isAdmin = profile.role === "admin";
  let pending = 0;
  if (isAdmin) {
    const { count } = await supabase.from("contributions").select("id", { count: "exact", head: true }).eq("status", "pendiente");
    pending = count ?? 0;
  }
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[240px_1fr]">
      <aside className="hidden lg:flex flex-col gap-4 border-r border-line bg-surface px-3 py-5 sticky top-0 h-dvh overflow-y-auto">
        <Link href={profile.is_member ? "/inicio" : "/admin"} className="flex items-center gap-2 px-2">
          <Logo size={32} />
          <span className="font-display font-bold text-lg">FMISB</span>
        </Link>
        <Sidebar isAdmin={isAdmin} isMember={profile.is_member} pending={pending} />
        <form action={logout} className="mt-auto">
          <button className="flex items-center gap-2 px-3 py-2 text-sm text-muted hover:text-ink cursor-pointer"><LogOut size={16} /> Salir</button>
        </form>
      </aside>
      <div className="min-w-0">
        <header className="sticky top-0 z-10 bg-bg/90 backdrop-blur border-b border-line lg:border-0"
          style={{ paddingTop: "env(safe-area-inset-top)" }}>
          <div className="mx-auto max-w-5xl flex items-center justify-between gap-2 px-4 py-2.5">
            <Link href="/inicio" className="flex items-center gap-2 lg:hidden"><Logo size={28} /><span className="font-display font-bold">FMISB</span></Link>
            <span className="hidden lg:block text-sm text-muted">Hola, {profile.full_name.split(" ")[0]}</span>
            <HideMoneyToggle />
          </div>
        </header>
        <main className="mx-auto max-w-5xl px-4 pt-4 pb-28 lg:pb-10 flex flex-col gap-4">{children}</main>
      </div>
      <TabBar isMember={profile.is_member} />
    </div>
  );
}
