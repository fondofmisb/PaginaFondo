import clsx from "clsx";
import Link from "next/link";

export const cn = clsx;

export function Card({ className, children, tone }: { className?: string; children: React.ReactNode; tone?: "brand" | "gold" | "dashed" }) {
  return (
    <section
      className={cn(
        "rounded-2xl border p-4 flex flex-col gap-3 min-w-0",
        tone === "brand" ? "bg-brand-soft border-brand" : tone === "gold" ? "bg-gold-soft border-gold" : "bg-surface border-line",
        tone === "dashed" && "border-dashed",
        className,
      )}
    >
      {children}
    </section>
  );
}

export function Label({ children }: { children: React.ReactNode }) {
  return <div className="text-[0.72rem] uppercase tracking-wider text-muted">{children}</div>;
}

export function PageTitle({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 flex-wrap">
      <h1 className="font-display text-2xl font-bold tracking-tight text-balance">{children}</h1>
      {action}
    </div>
  );
}

type Tone = "ok" | "warn" | "bad" | "neutral" | "gold";
export function Pill({ tone = "neutral", children }: { tone?: Tone; children: React.ReactNode }) {
  const map: Record<Tone, string> = {
    ok: "bg-ok/15 text-ok",
    warn: "bg-warn/15 text-warn",
    bad: "bg-bad/15 text-bad",
    gold: "bg-gold-soft text-gold",
    neutral: "bg-soft text-muted",
  };
  return <span className={cn("num text-[0.7rem] px-2 py-0.5 rounded-full whitespace-nowrap", map[tone])}>{children}</span>;
}

export function Button({
  children, variant = "primary", className, ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "outline" | "danger" | "ghost" }) {
  return (
    <button
      {...props}
      className={cn(
        "rounded-xl px-4 py-2.5 text-sm font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer",
        variant === "primary" && "bg-brand text-surface hover:brightness-110",
        variant === "outline" && "border-[1.5px] border-brand text-brand hover:bg-brand-soft",
        variant === "danger" && "border-[1.5px] border-bad text-bad hover:bg-bad/10",
        variant === "ghost" && "text-muted hover:bg-soft",
        className,
      )}
    >
      {children}
    </button>
  );
}

export function LinkButton({ href, children, variant = "primary" }: { href: string; children: React.ReactNode; variant?: "primary" | "outline" }) {
  return (
    <Link
      href={href}
      className={cn(
        "rounded-xl px-4 py-2.5 text-sm font-semibold text-center inline-block",
        variant === "primary" ? "bg-brand text-surface" : "border-[1.5px] border-brand text-brand",
      )}
    >
      {children}
    </Link>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1 text-sm min-w-0">
      <span className="font-semibold">{label}</span>
      {children}
      {hint && <span className="text-xs text-muted">{hint}</span>}
    </label>
  );
}

export const inputCls =
  "w-full rounded-xl border-[1.5px] border-line bg-surface px-3 py-2.5 text-sm text-ink placeholder:text-muted focus:border-brand outline-none";

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="text-sm text-muted py-4 text-center">{children}</p>;
}

export function Notice({ tone = "ok", children }: { tone?: "ok" | "bad"; children: React.ReactNode }) {
  return (
    <p role="status" className={cn("rounded-xl px-3 py-2 text-sm", tone === "ok" ? "bg-ok/15 text-ok" : "bg-bad/15 text-bad")}>
      {children}
    </p>
  );
}

export function Row({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("flex items-center justify-between gap-3 py-2.5 border-b border-soft last:border-0 text-sm", className)}>{children}</div>;
}

export function Logo({ size = 40 }: { size?: number }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true">
      <rect width="64" height="64" rx="16" fill="#0F6B57" />
      <rect x="14" y="36" width="9" height="14" rx="2" fill="#fff" />
      <rect x="27.5" y="28" width="9" height="22" rx="2" fill="#fff" />
      <rect x="41" y="20" width="9" height="30" rx="2" fill="#fff" />
      <circle cx="45.5" cy="13" r="5" fill="#C8963E" />
    </svg>
  );
}

/** Estado del socio: al día / pendiente / atrasado según el aporte del mes. */
export function memberStatus(hasCurrent: "aprobado" | "pendiente" | "rechazado" | null, dueDay: number, today: string) {
  const day = Number(today.slice(8, 10));
  if (hasCurrent === "aprobado") return { tone: "ok" as const, label: "Al día" };
  if (hasCurrent === "pendiente") return { tone: "warn" as const, label: "Por validar" };
  if (day > dueDay) return { tone: "bad" as const, label: "Atrasado" };
  return { tone: "warn" as const, label: "Pendiente" };
}
