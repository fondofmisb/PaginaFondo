"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home, Wallet, Ticket, HandCoins, Menu, ListOrdered, Vote, FileText, User, LayoutDashboard,
  CheckSquare, Users, ArrowLeftRight, CalendarCheck, History, Settings, PiggyBank,
} from "lucide-react";
import { cn } from "./ui";

const member = [
  { href: "/inicio", label: "Inicio", icon: Home },
  { href: "/aportes", label: "Aportes", icon: Wallet },
  { href: "/movimientos", label: "Movimientos", icon: ListOrdered },
  { href: "/rifas", label: "Rifas", icon: Ticket },
  { href: "/prestamos", label: "Préstamos", icon: HandCoins },
  { href: "/votaciones", label: "Votaciones", icon: Vote },
  { href: "/extractos", label: "Extractos", icon: FileText },
  { href: "/perfil", label: "Mi perfil", icon: User },
];
export const adminLinks = [
  { href: "/admin", label: "Resumen", icon: LayoutDashboard },
  { href: "/admin/aportes", label: "Validar aportes", icon: CheckSquare },
  { href: "/admin/socios", label: "Socios", icon: Users },
  { href: "/admin/movimientos", label: "Movimientos", icon: ArrowLeftRight },
  { href: "/admin/inversiones", label: "Inversiones", icon: PiggyBank },
  { href: "/admin/rifas", label: "Rifas", icon: Ticket },
  { href: "/admin/prestamos", label: "Préstamos", icon: HandCoins },
  { href: "/admin/votaciones", label: "Votaciones", icon: Vote },
  { href: "/admin/cierre", label: "Cierre de mes", icon: CalendarCheck },
  { href: "/admin/registro", label: "Registro de cambios", icon: History },
  { href: "/admin/configuracion", label: "Configuración", icon: Settings },
];

const isOn = (path: string, href: string) => (href === "/admin" ? path === "/admin" : path === href || path.startsWith(href + "/"));

export function Sidebar({ isAdmin, isMember, pending }: { isAdmin: boolean; isMember: boolean; pending: number }) {
  const path = usePathname();
  const item = (l: { href: string; label: string; icon: typeof Home }) => (
    <Link key={l.href} href={l.href}
      className={cn("flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm", isOn(path, l.href) ? "bg-brand-soft text-brand font-semibold" : "text-muted hover:bg-soft")}>
      <l.icon size={17} aria-hidden="true" />
      <span className="flex-1">{l.label}</span>
      {l.href === "/admin/aportes" && pending > 0 && <span className="num text-[0.7rem] bg-warn/20 text-warn rounded-full px-1.5">{pending}</span>}
    </Link>
  );
  return (
    <nav className="flex flex-col gap-0.5">
      {isMember && member.map(item)}
      {isAdmin && (
        <>
          <div className="mt-4 mb-1 px-3 text-[0.68rem] uppercase tracking-wider text-muted">Administración</div>
          {adminLinks.map(item)}
        </>
      )}
    </nav>
  );
}

export function TabBar({ isMember }: { isMember: boolean }) {
  const path = usePathname();
  const tabs = isMember
    ? [member[0], member[1], member[3], member[4], { href: "/mas", label: "Más", icon: Menu }]
    : [adminLinks[0], adminLinks[1], adminLinks[5], adminLinks[6], { href: "/mas", label: "Más", icon: Menu }];
  return (
    <nav className="lg:hidden fixed bottom-0 inset-x-0 z-20 bg-surface border-t border-line grid grid-cols-5"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
      {tabs.map((t) => (
        <Link key={t.href} href={t.href}
          className={cn("flex flex-col items-center gap-0.5 py-2 text-[0.68rem]", isOn(path, t.href) ? "text-brand font-semibold" : "text-muted")}>
          <t.icon size={20} aria-hidden="true" />
          {t.label}
        </Link>
      ))}
    </nav>
  );
}

export function MoreMenu({ isAdmin, isMember }: { isAdmin: boolean; isMember: boolean }) {
  const links = [...(isMember ? member : []), ...(isAdmin ? adminLinks : [])];
  return (
    <div className="grid grid-cols-2 gap-2">
      {links.map((l) => (
        <Link key={l.href} href={l.href} className="flex items-center gap-2 rounded-xl border border-line bg-surface p-3 text-sm">
          <l.icon size={18} aria-hidden="true" className="text-brand" />
          {l.label}
        </Link>
      ))}
    </div>
  );
}
